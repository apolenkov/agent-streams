// Draws the page of story.js once: the panels, arrows, blocks and theme chips, the ball with its tail,
// and the geometry of the way along the arrows. play.js moves this picture through the steps of steps.js,
// live-tips.js gives the blocks their tips. It opens from the disk, so it is a plain script.
{
  const { blocks, arrows, labels, windows } = globalThis.STORY;
  const { SIGNS } = globalThis.LOOKS;
  const { element, byId, put } = globalThis.TIPS;
  const COLORS = globalThis.COLORS;
  const HEADS = { path: COLORS.ink, err: COLORS.red, msg: COLORS.grey, gain: COLORS.green };
  /** The width of the drawing and the distance between two points of the way of the ball. */
  const WIDTH = 1600;
  const STRIDE = 4;

  /** @param {string} text @returns {Box} */
  const boxFrom = (text) => {
    const [x = 0, y = 0, width = 0, height = 0] = text.split(" ").map(Number);
    return [x, y, width, height];
  };
  /**
   * An SVG element from a line such as "rect.box 10 20 30 40": the numbers are x, y, width and height.
   * @type {Shape}
   */
  const shape = (line, parent, more = {}) => {
    const [name = "", ...sizes] = line.split(" ");
    const [tag = "", kind = ""] = name.split(".");
    const drawn = document.createElementNS("http://www.w3.org/2000/svg", tag);
    const { text, ...attributes } = more;
    const [x, y, width, height] = sizes;
    const all = { class: kind, x, y, width, height, ...attributes };
    Object.entries(all).forEach(([key, value]) => {
      if (value !== undefined) drawn.setAttribute(key, String(value));
    });
    if (text !== undefined) drawn.textContent = String(text);
    parent.append(drawn);
    return drawn;
  };

  const svg = /** @type {SVGSVGElement} */ (element("scheme"));
  const wrap = byId("wrap");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The drawing from the back to the front: panels, arrows, the ball, blocks, badges and messages.
  const HEAD = { markerWidth: "14", markerHeight: "12", refX: "11", refY: "6", orient: "auto" };
  const defs = shape("defs", svg);
  Object.entries(HEADS).forEach(([kind, fill]) => {
    const head = { ...HEAD, id: `head-${kind}`, markerUnits: "userSpaceOnUse" };
    shape("path", shape("marker", defs, head), { d: "M0 0 14 6 0 12z", fill });
  });
  /** The color by its name; "none" and no color at all stay as they are. @param {SignPath["fill"]} name */
  const paint = (name) => (name === undefined || name === "none" ? name : COLORS[name]);
  Object.entries(SIGNS).forEach(([kind, paths]) => {
    const sign = shape("symbol", defs, { id: `sign-${kind}`, viewBox: "0 0 32 32" });
    paths.forEach((path) => {
      shape("path", sign, { ...path, fill: paint(path.fill), stroke: paint(path.stroke) });
    });
  });

  /** @type {Panel[]} */
  const PANELS = [
    { id: "all", at: "800 30 770 790", title: "Inside every window", name: "1185 70" },
    { id: "themes", at: "280 500 480 166", title: "Several topics run at once", name: "520 534" },
    { id: "talk", at: "160 684 600 152" },
  ];
  PANELS.forEach(({ id, at, title, name }) => {
    const panel = shape("g.panel", svg, { id });
    shape(`rect.box ${at}`, panel, { rx: "16" });
    if (title !== undefined) shape(`text.t ${name}`, panel, { text: title });
  });
  const ways = shape("g", svg);
  /** @param {Arrow} arrow */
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
  const MARK = 34;
  const MARK_DROP = 6;
  /**
   * The marks at the lower corner: the number of a check and the eye of what holds only on attention.
   * @param {SVGElement} group
   * @param {Block} block
   * @param {[number, number]} place
   */
  const marks = (group, block, [x, base]) => {
    const { check, eye } = block;
    [check, eye ? "!" : undefined]
      .filter((mark) => mark !== undefined)
      .forEach((mark, index) => {
        const center = x + MARK * index;
        const look = mark === check ? "check" : "eye";
        shape("circle", group, { class: look, cx: center, cy: base, r: "15" });
        shape("text", group, { class: `${look}-text`, x: center, y: base + MARK_DROP, text: mark });
      });
  };
  /** @param {Block} block */
  const drawBlock = (block) => {
    const { id, at, title, lines, kind = "", by, beside, guard, soon } = block;
    const group = shape("g", boxes, { id, class: soon ? `${kind} soon` : kind });
    const [x, y, width, height] = boxFrom(at);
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

  const CHIPS = ["300,548", "530,548", "300,586", "530,586", "300,624"];
  const stages = windows.map(({ name, color, stages: own }, index) => {
    const place = CHIPS[index];
    if (place === undefined) throw new Error(`no place for the window ${name}`);
    const chip = shape("g", element("themes"), { transform: `translate(${place})` });
    shape("rect.chip 0 0 212 32", chip, { rx: "16" });
    shape("circle", chip, { cx: "18", cy: "16", r: "7", fill: COLORS[color] });
    const words = shape("text.chipname 32 22", chip, { text: `${name} · ` });
    return { own, word: shape("tspan", words, { text: "shown here" }) };
  });

  /**
   * The box of a block. page-checks.ts promises the id is there; if the data broke the promise, the page says so.
   * @param {string} id
   * @returns {Box}
   */
  const boxOf = (id) => {
    const block = blocks.find((block) => block.id === id);
    if (block === undefined) throw new Error(`no block ${id}`);
    return boxFrom(block.at);
  };
  /** Where the ball enters the panels of the windows. */
  const EDGES = new Map([
    ["all", { x: 815, y: 155 }],
    ["themes", { x: 342, y: 516 }],
  ]);
  /**
   * Where the ball stops: the middle of a block; the panel of all windows is entered at its edge.
   * @param {string} id
   * @returns {Point}
   */
  const middleOf = (id) => {
    const edge = EDGES.get(id);
    if (edge !== undefined) return [edge.x, edge.y];
    const [x, y, width, height] = boxOf(id);
    return [x + width / 2, y + height / 2];
  };

  // The ball with a tail goes under the blocks: into a block and out along the next arrow.
  const TAIL = ["3 .1", "5 .19", "7 .28", "9 .37", "11 .46", "13 .55", "16 1"];
  const tail = TAIL.map((look) => {
    const [r, opacity] = look.split(" ");
    return shape("circle", ball, { r, opacity });
  });
  /** @param {(behind: number) => Point} at */
  const placeBall = (at) => {
    tail.forEach((circle, index) => {
      const [x, y] = at((tail.length - 1 - index) * 2);
      circle.setAttribute("cx", String(x));
      circle.setAttribute("cy", String(y));
    });
  };
  /**
   * @param {Point} from
   * @param {Point} to
   * @returns {Point[]}
   */
  const straight = ([x1, y1], [x2, y2]) => {
    const count = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / STRIDE));
    return Array.from({ length: count }, (_, index) => [
      x1 + ((x2 - x1) * index) / count,
      y1 + ((y2 - y1) * index) / count,
    ]);
  };
  /** @param {readonly Point[]} points @returns {Point} */
  const mean = (points) => [
    points.reduce((sum, [x]) => sum + x, 0) / points.length,
    points.reduce((sum, [, y]) => sum + y, 0) / points.length,
  ];
  /** How many points on each side round a corner. */
  const ROUND = 7;
  /** From farther than this a new signal starts at its arrow. */
  const NEAR = 180;
  /** @param {string} arrow @returns {Point[]} */
  const alongArrow = (arrow) => {
    const path = /** @type {SVGPathElement} */ (element(`go-${arrow}`));
    const length = path.getTotalLength();
    return Array.from({ length: Math.ceil(length / STRIDE) + 1 }, (_, index) => {
      const { x, y } = path.getPointAtLength(Math.min(length, index * STRIDE));
      return [x, y];
    });
  };
  /**
   * A point of a way by its index, a negative one from the end: every way has at least one point.
   * @param {readonly Point[]} way
   * @param {number} index
   * @returns {Point}
   */
  const pointOf = (way, index) => {
    const point = way.at(index);
    if (point === undefined) throw new Error(`no point ${index} on the way`);
    return point;
  };
  /**
   * Along the arrows, a space between their names, to the middle of the block, with round corners.
   * @param {Point} from
   * @param {string} arrows
   * @param {Point} to
   * @returns {Point[]}
   */
  const wayTo = (from, arrows, to) => {
    const way = arrows
      .split(" ")
      .map(alongArrow)
      .reduce((done, next) => [...done, ...straight(pointOf(done, -1), pointOf(next, 0)), ...next]);
    const first = pointOf(way, 0);
    const near = Math.hypot(first[0] - from[0], first[1] - from[1]) < NEAR;
    const start = near ? straight(from, first) : [];
    const raw = [...start, ...way, ...straight(pointOf(way, -1), to), to];
    return raw.map((_, index) => {
      const reach = Math.min(ROUND, index, raw.length - 1 - index);
      return mean(raw.slice(index - reach, index + reach + 1));
    });
  };
  /** @param {readonly Point[]} way @param {number} position @returns {Point} */
  const pointAt = (way, position) => {
    const inside = Math.max(0, Math.min(way.length - 1, position));
    const [x1, y1] = pointOf(way, Math.floor(inside));
    const [x2, y2] = pointOf(way, Math.ceil(inside));
    const share = inside % 1;
    return [x1 + (x2 - x1) * share, y1 + (y2 - y1) * share];
  };

  // Small tasks between the main model and its helpers, on the steps that have them.
  const ERRANDS = ["opus-ultra 0s", "ultra-opus -0.9s", "opus-oc -1.8s", "oc-opus -2.7s"];
  const PACE = { dur: "3.6s", repeatCount: "indefinite", calcMode: "spline" };
  if (!calm) {
    ERRANDS.forEach((errand) => {
      const [arrow, begin] = errand.split(" ");
      const dot = shape("circle", errands, { r: "7", fill: COLORS.amber });
      const ease = { keyTimes: "0;1", keySplines: ".45 0 .55 1" };
      const motion = shape("animateMotion", dot, { ...PACE, ...ease, begin });
      shape("mpath", motion, { href: `#go-${arrow}` });
    });
  }

  const updates = globalThis.UPDATES;
  byId("updates").hidden = updates === undefined;
  byId("updated").textContent = `updated ${updates?.at.replace(" MSK", "")}`;
  updates?.lines.forEach((line) => put(byId("changes"), "li", line));

  // What play.js moves through the steps: the groups, the ball and the geometry of the way.
  globalThis.DRAW = {
    svg,
    wrap,
    calm,
    WIDTH,
    PANELS,
    stages,
    badges,
    messages,
    errands,
    ball,
    shape,
    boxOf,
    middleOf,
    placeBall,
    wayTo,
    pointAt,
  };
}
