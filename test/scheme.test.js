const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { afterEach, test } = require("node:test");
const checks = require("./checks.js");
const { open, close, SCRIPTS, PAGE } = require("./page.js");

afterEach(close);

test("the page asks only for files that exist", () => {
  [...SCRIPTS, "live.css"].forEach((name) =>
    assert.ok(fs.existsSync(path.join(PAGE, name)), name),
  );
});

test("the colours in the CSS agree with the palette in colors.js", () => {
  open();
  const css = fs.readFileSync(path.join(PAGE, "live.css"), "utf8");
  const [, root] = /:root\s*\{([^}]*)\}/.exec(css);
  const vars = Object.fromEntries(
    [...root.matchAll(/--([a-z-]+):\s*(#[0-9a-f]+);/g)].map(([, name, hex]) => [name, hex]),
  );
  const { COLORS } = globalThis;
  assert.equal(vars.ink, COLORS.ink);
  assert.equal(vars.red, COLORS.red);
  assert.equal(vars.blue, COLORS.blue);
  assert.equal(vars.ok, COLORS.green);
  assert.equal(vars.amber, COLORS.amber);
  assert.equal(vars.msg, COLORS.grey);
});

test("live.css keeps every colour in :root, and every variable used", () => {
  const css = fs.readFileSync(path.join(PAGE, "live.css"), "utf8");
  const [, root, rest] = /:root\s*\{([^}]*)\}([\s\S]*)/.exec(css);
  assert.equal(/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(rest), false, "a colour outside :root");
  [...root.matchAll(/--([a-z-]+):/g)].forEach(([, name]) =>
    assert.ok(rest.includes(`var(--${name})`), `--${name} is declared but nobody reads it`),
  );
});

test("steps, arrows, blocks and tips agree with each other", () => checks.data(open()));
test("buttons go back and forth round the steps", () => checks.navigation(open()));
test("the show plays to the last step and stops", () => checks.playing(open()));
test("a step shows its title, words, light and doer", () => checks.content(open()));
test("a tip opens on a block and closes", () => checks.tips(open()));

test("less motion: no autoplay, no ball on the way", () => {
  const page = open({ calm: true });
  assert.equal(page.find("play").textContent, "Play");
  page.find("next").emit("click");
  assert.equal(page.timers.size, 0);
  assert.ok(page.find("phone").classList.contains("on"));
});

test("the address picks the step, a wrong number means the first", () => {
  const page = open({ hash: "#3" });
  assert.match(page.find("num").textContent, /^3 of /);
  assert.equal(page.find("play").textContent, "Play");
  assert.match(open({ hash: "#999" }).find("num").textContent, /^1 of /);
});

test("pause holds the step, play goes on, speed switches", () => {
  const page = open();
  page.find("play").emit("click");
  assert.equal(page.timers.size, 0);
  assert.equal(page.find("scheme").animating, false);
  page.find("play").emit("click");
  assert.equal(page.find("scheme").animating, true);
  assert.equal(page.find("speed").textContent, "Speed: slow");
  page.find("speed").emit("click");
  assert.equal(page.find("speed").textContent, "Speed: usual");
  page.find("speed").emit("click");
  assert.equal(page.find("speed").textContent, "Speed: slow");
});

test("on a narrow screen the page scrolls after the ball", () => {
  const page = open();
  const wrap = page.find("wrap");
  Object.assign(wrap, { scrollWidth: 1500, clientWidth: 360 });
  page.find("scheme").box = { top: 100, bottom: 990, height: 890 };
  let farthest = 0;
  while (page.tick()) farthest = Math.max(farthest, wrap.scrollLeft);
  assert.ok(farthest > 0);
  assert.ok(page.scrolls.length > 0);
});

test("without a mouse a tip opens by touch and stays on scroll", () => {
  const page = open({ hovers: false });
  const block = page.find("goal");
  block.box = { left: 1100, top: 700, bottom: 780, width: 100 };
  block.emit("mouseenter");
  assert.equal(page.find("tip").hidden, true);
  block.emit("click");
  page.page.emit("scroll");
  assert.equal(page.find("tip").hidden, false);
  assert.ok(page.find("tip").classList.contains("high"));
  page.page.emit("click", { target: block });
  assert.equal(page.find("tip").hidden, false);
});

test("the line about the last change is shown", () => {
  const page = open();
  assert.match(page.find("updated").textContent, /^updated \d/);
  assert.equal(page.find("changes").children.length, globalThis.UPDATES.lines.length);
  const none = open({
    change: (name, source) => (name === "updates.js" ? "" : source),
  });
  assert.equal(none.find("updates").hidden, true);
});

test("closing the page gives the real timers and clock back", () => {
  const { setTimeout: timeout, clearTimeout: clear, performance: clock } = globalThis;
  open();
  open();
  close();
  assert.equal(globalThis.setTimeout, timeout);
  assert.equal(globalThis.clearTimeout, clear);
  assert.equal(globalThis.performance, clock);
  assert.equal("document" in globalThis, false);
});
