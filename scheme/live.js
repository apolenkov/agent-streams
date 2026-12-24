// Draws the scheme of story.js, plays its steps and shows notes.js. It opens from the disk, so it is a plain script.
const { blocks, arrows, labels, windows, steps } = globalThis.STORY;
const { SIGNS, HARNESSES } = globalThis.LOOKS;
const INK = "#233645";
const RED = "#d6102a";
const GREEN = "#2e7d5b";
const AMBER = "#e0a100";
const BROWN = "#8a5a00";
const GREY = "#8496a1";
const HEADS = { path: INK, err: RED, msg: GREY, gain: GREEN };
/** The width of the drawing and the distance between two points of the way of the ball. */
const WIDTH = 1600;
const STRIDE = 4;
// Slow by default: a step has to be read. Milliseconds.
const SLOW = { name: "Скорость: медленно", rest: 5000, base: 1800, perPoint: 22, most: 10_000 };
const USUAL = { name: "Скорость: обычно", rest: 3200, base: 1000, perPoint: 11, most: 5500 };

const byId = (id) => document.querySelector(`#${id}`);
const numbers = (text) => text.split(" ").map(Number);
/** An SVG element from a line such as "rect.box 10 20 30 40": the numbers are x, y, width and height. */
const shape = (line, parent, more = {}) => {
  const [name, ...sizes] = line.split(" ");
  const [tag, kind = ""] = name.split(".");
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  const { text, ...attributes } = more;
  const [x, y, width, height] = sizes;
  const all = { class: kind, x, y, width, height, ...attributes };
  Object.entries(all)
    .filter(([, value]) => value !== undefined)
    .forEach(([key, value]) => {
      element.setAttribute(key, value);
    });
  if (text !== undefined) element.textContent = text;
  parent.append(element);
  return element;
};
const put = (parent, name, content = "") => {
  const element = document.createElement(name);
  element.textContent = content;
  parent.append(element);
  return element;
};

const svg = byId("scheme");
const wrap = byId("wrap");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// The drawing from the back to the front: panels, arrows, the ball, blocks, badges and messages.
const HEAD = { markerWidth: "14", markerHeight: "12", refX: "11", refY: "6", orient: "auto" };
const defs = shape("defs", svg);
Object.entries(HEADS).forEach(([kind, fill]) => {
  const head = { ...HEAD, id: `head-${kind}`, markerUnits: "userSpaceOnUse" };
  shape("path", shape("marker", defs, head), { d: "M0 0 14 6 0 12z", fill });
});
Object.entries(SIGNS).forEach(([kind, paths]) => {
  const sign = shape("symbol", defs, { id: `sign-${kind}`, viewBox: "0 0 32 32" });
  paths.forEach((path) => {
    shape("path", sign, path);
  });
});

const PANELS = [
  { id: "all", at: "800 30 770 790", title: "Внутри каждого окна", name: "1185 70" },
  { id: "themes", at: "280 500 480 166", title: "Несколько тем идут сразу", name: "520 534" },
  { id: "talk", at: "160 684 600 152" },
];
PANELS.forEach(({ id, at, title, name }) => {
  const panel = shape("g.panel", svg, { id });
  shape(`rect.box ${at}`, panel, { rx: "16" });
  if (title !== undefined) shape(`text.t ${name}`, panel, { text: title });
});
const ways = shape("g", svg);
const drawArrow = ({ id, d, kind = "path" }) => {
  const look = { id: `go-${id}`, d, "marker-end": `url(#head-${kind})` };
  shape(`path.${kind}`, ways, look);
};
arrows.forEach(drawArrow);
labels.forEach(({ id, at, text, kind = "" }) => {
  const look = { id, class: `lab ${kind}`, "text-anchor": "middle", text };
  shape(`text ${at}`, ways, look);
});
const errands = shape("g", svg);
const ball = shape("g", svg);
const LINE_HEIGHT = 23;
const SIGN_LIFT = 12;
const SIGN_STEP = 34;
/** From the middle of a block up to the base line of its title. */
const TITLE_RISE = 5;
const boxes = shape("g", svg);
/** The marks at the lower corner: the number of a check and the eye of what holds only on attention. */
const MARK = 34;
const MARK_DROP = 6;
const marks = (group, { check, eye }, [x, base]) => {
  [check, eye ? "!" : undefined]
    .filter((mark) => mark !== undefined)
    .forEach((mark, index) => {
      const center = x + MARK * index;
      const look = mark === check ? "check" : "eye";
      shape("circle", group, { class: look, cx: center, cy: base, r: "15" });
      shape("text", group, { class: `${look}-text`, x: center, y: base + MARK_DROP, text: mark });
    });
};
const drawBlock = (block) => {
  const { id, at, title, lines, kind = "", by, beside, guard, soon } = block;
  const group = shape("g", boxes, { id, class: soon ? `${kind} soon` : kind });
  const [x, y, width, height] = numbers(at);
  shape(`rect.box ${at}`, group, { rx: "14" });
  // The harness that does the work, the one that does it too, then the program that stops an error here.
  [by, beside, guard ? "program" : undefined]
    .filter((sign) => sign !== undefined)
    .forEach((sign, index) => {
      const shift = `translate(${SIGN_STEP * index - SIGN_LIFT} -${SIGN_LIFT})`;
      shape(`use ${x} ${y} 32 32`, group, { href: `#sign-${sign}`, transform: shift });
    });
  marks(group, block, [x + SIGN_LIFT, y + height]);
  const center = x + width / 2;
  const first = y + height / 2 - (lines.length * LINE_HEIGHT) / 2 + TITLE_RISE;
  shape(`text.t ${center} ${first}`, group, { text: title });
  lines.forEach((line, index) => {
    const base = first + (index + 1) * LINE_HEIGHT + TITLE_RISE;
    shape(`text.s ${center} ${base}`, group, { text: line });
  });
};
blocks.forEach(drawBlock);
byId("later").hidden = blocks.every(({ soon }) => !soon);
const badges = shape("g", svg);
const messages = shape("g", svg);

const CHIPS = ["300 548", "530 548", "300 586", "530 586", "300 624"];
const stages = windows.map(({ name, color, stages: own }, index) => {
  const chip = shape("g", byId("themes"), {
    transform: `translate(${CHIPS[index].replace(" ", ",")})`,
  });
  shape("rect.chip 0 0 212 32", chip, { rx: "16" });
  shape("circle", chip, { cx: "18", cy: "16", r: "7", fill: color });
  const words = shape("text.chipname 32 22", chip, { text: `${name} · ` });
  return { own, word: shape("tspan", words, { text: "на схеме" }) };
});
/** The other themes go on beside the task of the scheme, without any movement. */
const nameStages = (index) => {
  stages.forEach(({ own, word }) => {
    if (own === undefined) return;
    word.replaceChildren(own[Math.floor((index / steps.length) * own.length)]);
  });
};

const boxOf = (id) => numbers(blocks.find((block) => block.id === id).at);
/** Where the ball stops: the middle of a block; the panel of all windows is entered at its edge. */
const middleOf = (id) => {
  if (id === "all") return numbers("815 155");
  if (id === "themes") return numbers("342 516");
  const [x, y, width, height] = boxOf(id);
  return [x + width / 2, y + height / 2];
};
const toneColor = ({ tone }, plain) => {
  if (tone === undefined) return plain;
  return tone === "bad" ? RED : GREEN;
};
const stateColor = (state) => {
  if (/ошибка|исправ/u.test(state)) return RED;
  if (/ждёт|меняет|памятк/u.test(state)) return BROWN;
  return /идёт|записывает/u.test(state) ? INK : GREEN;
};

const LETTER = 8.6;
const PLATE = { height: 26, margin: 22, inset: 8, base: 18 };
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
/** Badges and messages are counted from the start of the part for every step. */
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

// The ball with a tail goes under the blocks: into a block and out along the next arrow.
const TAIL = ["3 .1", "5 .19", "7 .28", "9 .37", "11 .46", "13 .55", "16 1"];
const tail = TAIL.map((look) => {
  const [r, opacity] = look.split(" ");
  return shape("circle", ball, { r, opacity });
});
const placeBall = (at) => {
  tail.forEach((circle, index) => {
    const [x, y] = at((tail.length - 1 - index) * 2);
    circle.setAttribute("cx", x);
    circle.setAttribute("cy", y);
  });
};
const straight = ([x1, y1], [x2, y2]) => {
  const count = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / STRIDE));
  return Array.from({ length: count }, (_, index) => [
    x1 + ((x2 - x1) * index) / count,
    y1 + ((y2 - y1) * index) / count,
  ]);
};
const mean = (points) =>
  [0, 1].map((axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length);
/** How many points on each side round a corner. */
const ROUND = 7;
/** From farther than this a new signal starts at its arrow. */
const NEAR = 180;
const alongArrow = (arrow) => {
  const path = byId(`go-${arrow}`);
  const length = path.getTotalLength();
  return Array.from({ length: Math.ceil(length / STRIDE) + 1 }, (_, index) => {
    const { x, y } = path.getPointAtLength(Math.min(length, index * STRIDE));
    return [x, y];
  });
};
/** Along the arrows, a space between their names, to the middle of the block, with round corners. */
const wayTo = (from, arrows, to) => {
  const way = arrows
    .split(" ")
    .map(alongArrow)
    .reduce((done, next) => [...done, ...straight(done.at(-1), next[0]), ...next]);
  const [x, y] = way[0];
  const near = Math.hypot(x - from[0], y - from[1]) < NEAR;
  const raw = [...(near ? straight(from, way[0]) : []), ...way, ...straight(way.at(-1), to), to];
  return raw.map((_, index) => {
    const reach = Math.min(ROUND, index, raw.length - 1 - index);
    return mean(raw.slice(index - reach, index + reach + 1));
  });
};
const pointAt = (way, position) => {
  const inside = Math.max(0, Math.min(way.length - 1, position));
  const [x1, y1] = way[Math.floor(inside)];
  const [x2, y2] = way[Math.ceil(inside)];
  const share = inside % 1;
  return [x1 + (x2 - x1) * share, y1 + (y2 - y1) * share];
};
/** While it plays, the page keeps the ball in sight, once the reader has scrolled down to the scheme. */
const SIGHT = 110;
const followDown = (y, share) => {
  const { top, bottom, height } = svg.getBoundingClientRect();
  if (!show.playing || top > innerHeight / 2 || bottom < innerHeight / 2) return;
  const { y: from, height: whole } = svg.viewBox.baseVal;
  const seen = top + ((y - from) / whole) * height;
  globalThis.scrollBy(0, (seen - Math.max(SIGHT, Math.min(innerHeight - SIGHT, seen))) * share);
};
/** On a narrow screen the scheme scrolls after the ball. */
const follow = ([x, y], share) => {
  const room = wrap.scrollWidth - wrap.clientWidth;
  if (room <= 0) return;
  const wanted = (x / WIDTH) * wrap.scrollWidth - wrap.clientWidth / 2;
  wrap.scrollLeft += (Math.max(0, Math.min(room, wanted)) - wrap.scrollLeft) * share;
  followDown(y, share);
};

const asked = Number(location.hash.slice(1));
const start = steps[asked - 1] === undefined ? 0 : asked - 1;
const show = {
  index: start,
  playing: !calm && steps[asked - 1] === undefined,
  speed: SLOW,
  timer: 0,
  frame: 0,
  ball: middleOf(steps[start].at),
};

const isLast = (index) => index === steps.length - 1;
const caption = (step) => {
  byId("num").textContent = `${show.index + 1} из ${steps.length}`;
  byId("cap").textContent = step.title;
  const note = put(byId("cap"), "small", step.note);
  if (step.soon) put(note, "em", "вводим");
  const block = blocks.find(({ id }) => id === step.at);
  const by = step.by ?? block?.by;
  const both = [by, step.by === undefined ? block?.beside : undefined].filter(Boolean);
  byId("by").hidden = by === undefined;
  byId("sign").setAttribute("href", `#sign-${by ?? "main"}`);
  byId("harness").textContent = both.map((one) => HARNESSES[one] ?? "").join(" и ");
  document.querySelectorAll("[data-by]").forEach((card) => {
    card.classList.toggle("lit", both.includes(card.dataset.by));
  });
  byId("now").className = `now ${step.tone ?? ""}`;
  ball.setAttribute("fill", toneColor(step, AMBER));
};
const light = (step) => {
  [step.at, ...(step.also ?? [])].forEach((id) => {
    byId(id).classList.add(step.tone === "bad" ? "onbad" : "on");
  });
  talk(show.index);
};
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
/** The scrolling keeps this share of the distance on every frame; the block lights up near the end of the way. */
const GLIDE = 0.09;
const ARRIVING = 0.82;
const roll = (step, to) => {
  const way = wayTo(show.ball, step.via, to);
  const { base, perPoint, most } = show.speed;
  const duration = Math.min(most, base + way.length * perPoint);
  const began = performance.now();
  const seen = { lit: false };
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
function move(index, rolling) {
  clearTimeout(show.timer);
  cancelAnimationFrame(show.frame);
  document.querySelectorAll(".on, .onbad").forEach((element) => {
    element.classList.remove("on", "onbad");
  });
  show.index = (index + steps.length) % steps.length;
  const step = steps[show.index];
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
const setPlaying = (playing) => {
  show.playing = playing;
  byId("play").textContent = playing ? "Пауза" : "Пуск";
  if (playing) svg.unpauseAnimations();
  else svg.pauseAnimations();
};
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
// Small tasks between the main model and its helpers, on the steps that have them.
const ERRANDS = ["opus-ultra 0s", "ultra-opus -0.9s", "opus-oc -1.8s", "oc-opus -2.7s"];
const PACE = { dur: "3.6s", repeatCount: "indefinite", calcMode: "spline" };
if (!calm) {
  ERRANDS.forEach((errand) => {
    const [arrow, begin] = errand.split(" ");
    const dot = shape("circle", errands, { r: "7", fill: AMBER });
    const ease = { keyTimes: "0;1", keySplines: ".45 0 .55 1" };
    const motion = shape("animateMotion", dot, { ...PACE, ...ease, begin });
    shape("mpath", motion, { href: `#go-${arrow}` });
  });
}

const { UPDATES } = globalThis;
byId("updates").hidden = UPDATES === undefined;
byId("updated").textContent = `изменено ${UPDATES?.at.replace(" МСК", "")}`;
UPDATES?.lines.forEach((line) => put(byId("changes"), "li", line));

const { wireTip } = globalThis.TIPS;
[...blocks, PANELS.find(({ id }) => id === "themes")].forEach(wireTip);

setPlaying(show.playing);
move(show.index, false);
