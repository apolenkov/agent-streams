// Plays the steps of steps.js on the picture from draw.js: the ball rolls along the arrows, the block
// lights up, its badge and the words of the feed change, the buttons move the show. What a block says in a
// tip is live-tips.js. It opens from the disk, so it is a plain script.
{
  const { blocks } = globalThis.STORY;
  const steps = globalThis.STEPS;
  const { HARNESSES } = globalThis.LOOKS;
  const { element, byId, put, wireTip } = globalThis.TIPS;
  const {
    badges,
    ball,
    boxOf,
    calm,
    errands,
    messages,
    middleOf,
    PANELS,
    placeBall,
    pointAt,
    shape,
    stages,
    svg,
    wayTo,
    WIDTH,
    wrap,
  } = globalThis.DRAW;
  const INK = globalThis.COLORS.ink;
  const RED = globalThis.COLORS.red;
  const GREEN = globalThis.COLORS.green;
  const BROWN = globalThis.COLORS.brown;
  const AMBER = globalThis.COLORS.amber;
  // Slow by default: a step has to be read. Milliseconds.
  const SLOW = { name: "Speed: slow", rest: 5000, base: 1800, perPoint: 22, most: 10_000 };
  const USUAL = { name: "Speed: usual", rest: 3200, base: 1000, perPoint: 11, most: 5500 };

  /**
   * The color of a step's words and its ball: red for a mistake, green for success, and the
   * plain color otherwise. A badge takes its color from the state, not from the tone.
   * @param {{ tone?: string }} toned
   * @param {string} plain
   * @returns {string}
   */
  const toneColor = ({ tone }, plain) => {
    if (tone === undefined) return plain;
    return tone === "bad" ? RED : GREEN;
  };
  /** @param {string} state @returns {string} */
  const stateColor = (state) => {
    if (/error|fix/u.test(state)) return RED;
    if (/wait|swap/u.test(state)) return BROWN;
    return /working|logging/u.test(state) ? INK : GREEN;
  };

  const LETTER = 8.6;
  const PLATE = { height: 26, margin: 22, inset: 8, base: 18 };
  /** @param {string} id @param {string} state */
  const badge = (id, state) => {
    const [x, y, width, height] = boxOf(id);
    const wide = state.length * LETTER + PLATE.margin;
    // Arrows come to the lower edge of these two.
    const line = id === "work" || id === "opus" ? y : y + height;
    const right = x + width - PLATE.inset;
    const top = line - PLATE.height / 2;
    const plate = `${right - wide} ${top} ${wide} ${PLATE.height}`;
    shape(`rect.plate ${plate}`, badges, { rx: "13", fill: stateColor(state) });
    shape(`text.state ${right - wide / 2} ${top + PLATE.base}`, badges, { text: state });
  };
  const FADES = ["1", "0.75", "0.5"];
  const ROWS = ["696", "740", "784"];
  /** @param {Step} step @param {number} age */
  const message = (step, age) => {
    const [who, what] = step.says;
    const color = toneColor(step, INK);
    const fade = { class: age === 0 ? "fresh" : "", opacity: FADES[age], color };
    const line = shape("g", messages, fade);
    shape(`rect.card 176 ${ROWS[age]} 568 38`, line, { rx: "10" });
    const words = shape(`text.saying 192 ${ROWS[age]}`, line, { dy: "25" });
    shape("tspan", words, { fill: color, text: `${who}: ` });
    shape("tspan", words, { text: what });
    const row = put(byId("feed"), "div");
    put(row, "b", `${who}: `).style.color = color;
    row.append(what);
  };
  /** Badges and messages are counted from the start of the part for every step. @param {number} last */
  const talk = (last) => {
    [badges, messages, byId("feed")].forEach((place) => {
      place.replaceChildren();
    });
    const past = steps.slice(0, last + 1);
    const states = new Map(
      past.map((step, index) => [step.at, step.state?.[index === past.length - 1 ? 0 : 1]]),
    );
    states.forEach((state, id) => {
      if (state !== undefined) badge(id, state);
    });
    past
      .slice(-ROWS.length)
      .reverse()
      .forEach((step, age) => {
        message(step, age);
      });
  };

  /** The scrolling keeps this share of the distance on every frame; the block lights up near the end of the way. */
  const GLIDE = 0.09;
  const ARRIVING = 0.82;
  /** While it plays, the page keeps the ball in sight, once the reader has scrolled down to the scheme. */
  const SIGHT = 110;
  /** @param {number} y @param {number} share */
  const followDown = (y, share) => {
    const { top, bottom, height } = svg.getBoundingClientRect();
    if (!show.playing || top > innerHeight / 2 || bottom < innerHeight / 2) return;
    const { y: from, height: whole } = svg.viewBox.baseVal;
    const seen = top + ((y - from) / whole) * height;
    globalThis.scrollBy(0, (seen - Math.max(SIGHT, Math.min(innerHeight - SIGHT, seen))) * share);
  };
  /** On a narrow screen the scheme scrolls after the ball. @param {Point} at @param {number} share */
  const follow = ([x, y], share) => {
    const room = wrap.scrollWidth - wrap.clientWidth;
    if (room <= 0) return;
    const wanted = (x / WIDTH) * wrap.scrollWidth - wrap.clientWidth / 2;
    wrap.scrollLeft += (Math.max(0, Math.min(room, wanted)) - wrap.scrollLeft) * share;
    followDown(y, share);
  };

  const asked = Number(location.hash.slice(1));
  const start = steps[asked - 1] === undefined ? 0 : asked - 1;
  /** @param {number} index @returns {Step} */
  const stepAt = (index) => {
    const step = steps[index];
    if (step === undefined) throw new Error(`no step ${index}`);
    return step;
  };
  const show = {
    index: start,
    playing: !calm && steps[asked - 1] === undefined,
    speed: SLOW,
    timer: 0,
    frame: 0,
    ball: middleOf(stepAt(start).at),
  };

  /** @param {number} index @returns {boolean} */
  const isLast = (index) => index === steps.length - 1;
  /** @param {Step} step */
  const caption = (step) => {
    byId("num").textContent = `${show.index + 1} of ${steps.length}`;
    byId("cap").textContent = step.title;
    const note = put(byId("cap"), "small", step.note);
    if (step.soon) put(note, "em", "rolling out");
    const block = blocks.find(({ id }) => id === step.at);
    const by = step.by ?? block?.by;
    /** @type {Harness[]} */
    const both = [by, step.by === undefined ? block?.beside : undefined].filter(
      (one) => one !== undefined,
    );
    byId("by").hidden = by === undefined;
    element("sign").setAttribute("href", `#sign-${by ?? "main"}`);
    byId("harness").textContent = both.map((one) => HARNESSES[one]).join(" and ");
    /** @type {NodeListOf<HTMLElement>} */
    const cards = document.querySelectorAll("[data-by]");
    cards.forEach((card) => {
      card.classList.toggle(
        "lit",
        both.some((one) => one === card.dataset.by),
      );
    });
    byId("now").className = `now ${step.tone ?? ""}`;
    ball.setAttribute("fill", toneColor(step, AMBER));
  };
  /** @param {Step} step */
  const light = (step) => {
    [step.at, ...(step.also ?? [])].forEach((id) => {
      element(id).classList.add(step.tone === "bad" ? "onbad" : "on");
    });
    talk(show.index);
  };
  /** @param {Point} to */
  const land = (to) => {
    show.ball = to;
    placeBall(() => to);
    follow(to, 1);
    if (!show.playing) return;
    // The show ends with a stop: the reader decides whether to look again.
    if (isLast(show.index)) {
      setPlaying(false);
      return;
    }
    show.timer = setTimeout(() => {
      move(show.index + 1, true);
    }, show.speed.rest);
  };
  /** @param {Step} step @param {Point} to */
  const roll = (step, to) => {
    const way = wayTo(show.ball, step.via ?? "", to);
    const { base, perPoint, most } = show.speed;
    const duration = Math.min(most, base + way.length * perPoint);
    const began = performance.now();
    const seen = { lit: false };
    /** @param {number} now */
    const draw = (now) => {
      const share = Math.max(0, Math.min(1, (now - began) / duration));
      const position = ((1 - Math.cos(Math.PI * share)) / 2) * (way.length - 1);
      placeBall((behind) => pointAt(way, position - behind));
      show.ball = pointAt(way, position);
      follow(show.ball, GLIDE);
      if (!seen.lit && share > ARRIVING) {
        seen.lit = true;
        light(step);
      }
      if (share < 1) show.frame = requestAnimationFrame(draw);
      else land(to);
    };
    show.frame = requestAnimationFrame(draw);
  };
  /** @param {number} index @param {boolean} rolling */
  function move(index, rolling) {
    clearTimeout(show.timer);
    cancelAnimationFrame(show.frame);
    document.querySelectorAll(".on, .onbad").forEach((lit) => {
      lit.classList.remove("on", "onbad");
    });
    show.index = (index + steps.length) % steps.length;
    const step = stepAt(show.index);
    const to = middleOf(step.at);
    caption(step);
    nameStages(show.index);
    errands.setAttribute("visibility", step.errands ? "visible" : "hidden");
    if (rolling && !calm && step.via !== undefined) {
      talk(show.index - 1);
      roll(step, to);
      return;
    }
    follow(to, 1);
    light(step);
    land(to);
  }
  /**
   * The other themes go on beside the task of the scheme, without any movement.
   * @param {number} index
   */
  function nameStages(index) {
    stages.forEach(({ own, word }) => {
      if (own === undefined) return;
      word.replaceChildren(own[Math.floor((index / steps.length) * own.length)] ?? "");
    });
  }
  /** @param {boolean} playing */
  const setPlaying = (playing) => {
    show.playing = playing;
    byId("play").textContent = playing ? "Pause" : "Play";
    if (playing) svg.unpauseAnimations();
    else svg.pauseAnimations();
  };
  /** @param {string} id @param {() => void} action */
  const onClick = (id, action) => {
    byId(id).addEventListener("click", action);
  };
  onClick("play", () => {
    setPlaying(!show.playing);
    if (show.playing && isLast(show.index)) move(show.index + 1, false);
    else move(show.index, false);
  });
  onClick("next", () => {
    setPlaying(false);
    move(show.index + 1, true);
  });
  onClick("prev", () => {
    setPlaying(false);
    move(show.index - 1, false);
  });
  onClick("speed", () => {
    show.speed = show.speed === SLOW ? USUAL : SLOW;
    byId("speed").textContent = show.speed.name;
  });
  byId("speed").textContent = show.speed.name;

  // Every block and the panel of the windows can tell what it is for: the tips come from live-tips.js.
  const themesPanel = PANELS.find(({ id }) => id === "themes");
  if (themesPanel !== undefined && themesPanel.title !== undefined) {
    const titled = { id: themesPanel.id, title: themesPanel.title };
    [...blocks, titled].forEach(wireTip);
  } else {
    blocks.forEach(wireTip);
  }

  setPlaying(show.playing);
  move(show.index, false);
}
