// Runs the real scripts of scheme/ in the stand-in browser: the page draws, plays and answers the reader.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";

import { close, open, PAGE, SCRIPTS } from "./page.ts";
import { checks } from "./page-checks.ts";

/** live.css in two parts: the inside of :root and everything after it. */
function readCss(): { root: string; rest: string } {
  const css = readFileSync(join(PAGE, "live.css"), "utf8");
  const { groups } = /:root\s*\{(?<root>[^}]*)\}(?<rest>[\s\S]*)/u.exec(css) ?? {};
  assert.ok(groups, "live.css has no :root");
  return { root: groups.root ?? "", rest: groups.rest ?? "" };
}

afterEach(close);

test("the page asks only for files that exist", () => {
  for (const name of [...SCRIPTS, "live.css"]) assert.ok(existsSync(join(PAGE, name)), name);
});

test("the colors in the CSS agree with the palette in colors.js", () => {
  open();
  const vars = Object.fromEntries(
    [...readCss().root.matchAll(/--([a-z-]+):\s*(#[0-9a-f]+);/gu)].map(([, name = "", hex]) => [
      name,
      hex,
    ]),
  );
  const { COLORS } = globalThis;
  assert.equal(vars.ink, COLORS.ink);
  assert.equal(vars.red, COLORS.red);
  assert.equal(vars.blue, COLORS.blue);
  assert.equal(vars.ok, COLORS.green);
  assert.equal(vars.amber, COLORS.amber);
  assert.equal(vars.msg, COLORS.grey);
});

test("live.css keeps every color in :root, and every variable used", () => {
  const { root, rest } = readCss();
  assert.equal(/#[0-9a-fA-F]{3,8}\b|rgba?\(/u.test(rest), false, "a color outside :root");
  for (const [, name = ""] of root.matchAll(/--([a-z-]+):/gu)) {
    assert.ok(rest.includes(`var(--${name})`), `--${name} is declared but nobody reads it`);
  }
});

const readScript = (name: string): string => readFileSync(join(PAGE, name), "utf8");

/** The shared names a script fills and the ones it reads. */
function globalsOf(name: string): { fills: string[]; reads: string[] } {
  const uses = [...readScript(name).matchAll(/globalThis\.(?<shared>[A-Z]+)(?<fill> = )?/gu)];
  const names = (filled: boolean): string[] =>
    uses
      .filter(({ groups }) => (groups?.fill !== undefined) === filled)
      .map(({ groups }) => groups?.shared ?? "");
  return { fills: names(true), reads: names(false) };
}

/** What scripts in this order read before anything fills it, as `file: NAME` strings without repeats. */
function readTooEarly(order: readonly string[]): string[] {
  const filled = new Set<string>();
  const early = order.flatMap((name) => {
    const { fills, reads } = globalsOf(name);
    const missing = reads.filter((read) => !filled.has(read));
    for (const fill of fills) filled.add(fill);
    return missing.map((read) => `${name}: ${read}`);
  });
  return [...new Set(early)];
}

test("every script of the page reads only what the scripts above it fill", () => {
  assert.deepEqual(readTooEarly(SCRIPTS), []);
  const late = [...SCRIPTS.filter((name) => name !== "story.js"), "story.js"];
  assert.deepEqual(readTooEarly(late), ["draw.js: STORY", "play.js: STORY"]);
});

const DATA_FILES = ["colors.js", "looks.js", "notes.js", "steps.js", "story.js", "updates.js"];

test("the data files read no other file, so they may stand in any order", () => {
  for (const name of DATA_FILES) assert.deepEqual(globalsOf(name).reads, [], name);
  const code = SCRIPTS.filter((name) => !DATA_FILES.includes(name));
  const order = [...DATA_FILES.toReversed(), ...code];
  assert.equal(order.length, SCRIPTS.length);
  assert.doesNotThrow(() => {
    checks.data(open({ order }));
    checks.content(open({ order }));
  });
});

test("steps, arrows, blocks and tips agree with each other", () => {
  assert.doesNotThrow(() => {
    checks.data(open());
  });
});

test("buttons go back and forth round the steps", () => {
  assert.doesNotThrow(() => {
    checks.navigation(open());
  });
});

test("the show plays to the last step and stops", () => {
  assert.doesNotThrow(() => {
    checks.playing(open());
  });
});

test("a step shows its title, words, light and doer", () => {
  assert.doesNotThrow(() => {
    checks.content(open());
  });
});

test("a tip opens on a block and closes", () => {
  assert.doesNotThrow(() => {
    checks.tips(open());
  });
});

test("less motion: no autoplay, no ball on the way", () => {
  const page = open({ calm: true });
  assert.equal(page.find("play").textContent, "Play");
  page.find("next").emit("click");
  assert.equal(page.timers.size, 0);
  assert.ok(page.find("phone").classList.contains("on"));
});

test("the address picks the step, a wrong number means the first", () => {
  const page = open({ hash: "#3" });
  assert.match(page.find("num").textContent, /^3 of /u);
  assert.equal(page.find("play").textContent, "Play");
  assert.match(open({ hash: "#999" }).find("num").textContent, /^1 of /u);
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
  page.find("scheme").box = { left: 0, top: 100, bottom: 990, width: 1500, height: 890 };
  let farthest = 0;
  while (page.tick()) farthest = Math.max(farthest, wrap.scrollLeft);
  assert.ok(farthest > 0);
  assert.ok(page.scrolls.length > 0);
});

test("without a mouse a tip opens by touch and stays on scroll", () => {
  const page = open({ hovers: false });
  const block = page.find("goal");
  block.box = { left: 1100, top: 700, bottom: 780, width: 100, height: 80 };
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
  assert.match(page.find("updated").textContent, /^updated \d/u);
  assert.equal(page.find("changes").children.length, globalThis.UPDATES?.lines.length);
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
