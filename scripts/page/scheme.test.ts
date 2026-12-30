// Runs the real scripts of scheme/ in the stand-in browser: the page draws, plays and answers the reader.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";

import { read, ROOT } from "../files.ts";
import type { FakeElement } from "./fake-element.ts";
import { close, open, SCHEME, SCRIPTS } from "./page.ts";
import { checks, oldSchedule } from "./page-checks.ts";

const readScheme = (name: string): string => read(join(SCHEME, name));

/** Stylesheets in page order, including any additional file linked by the HTML. */
function stylesheets(): string[] {
  return [...readScheme("live.html").matchAll(/<link\b[^>]*>/gu)].flatMap(([tag]) => {
    if (!/\brel\s*=\s*["']stylesheet["']/u.test(tag)) return [];
    const [, name] = /\bhref\s*=\s*["']([^"']+)["']/u.exec(tag) ?? [];
    assert.ok(name, "stylesheet link has no href");
    return [name];
  });
}

/** All linked styles in two parts: the inside of the first :root and everything after it. */
function readCss(): { root: string; rest: string } {
  const css = stylesheets().map(readScheme).join("\n");
  const { groups } = /^\s*:root\s*\{(?<root>[^}]*)\}(?<rest>[\s\S]*)/u.exec(css) ?? {};
  assert.ok(groups, "the first stylesheet has no initial :root");
  return { root: groups.root ?? "", rest: groups.rest ?? "" };
}

afterEach(close);

test("the page names a missing control in the error", () => {
  open().find("next").setAttribute("id", "renamed");
  assert.throws(() => globalThis.PAGE.byId("next"), { message: "no element next" });
});

test("the page asks only for files that exist", () => {
  for (const name of [...SCRIPTS, ...stylesheets()])
    assert.ok(existsSync(join(ROOT, SCHEME, name)), name);
});

test("the drawing precedes the tips and the phone overrides", () => {
  assert.deepEqual(stylesheets(), ["live.css", "live-tips.css", "live-mobile.css"]);
});

const COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\(/u;

/** The variables that a text reads. */
const variablesOf = (text: string): string[] =>
  [...text.matchAll(/var\(--(?<name>[a-z-]+)\)/gu)].map(({ groups }) => groups?.name ?? "");

/** The variables that the scripts put on the page over the whole show. */
function paintedVariables(): string[] {
  const page = open();
  const painted = (element: FakeElement): string =>
    [...Object.values(element.attributes), element.style.color ?? ""].join(" ");
  return page.steps.flatMap(() => {
    page.find("next").emit("click");
    page.run();
    return page.body.all().flatMap((element) => variablesOf(painted(element)));
  });
}

test("the first palette is the only place with colors, and every variable is used", () => {
  const { root, rest } = readCss();
  assert.doesNotMatch(rest, COLOR, "a color outside :root");
  for (const name of [...SCRIPTS, "live.html"]) assert.doesNotMatch(readScheme(name), COLOR, name);
  const declared = [...root.matchAll(/--(?<name>[a-z-]+):/gu)].map(({ groups }) => groups?.name);
  const used = new Set([...variablesOf(rest), ...paintedVariables()]);
  // x and y are the place of a tip: live-tips.js sets them.
  assert.deepEqual([...used].toSorted(), [...declared, "x", "y"].toSorted());
});

test("a text of rules.js is written in no other file", () => {
  open();
  const texts = Object.values(globalThis.RULES).flatMap((text: string | object) =>
    typeof text === "string" ? [text] : Object.values(text).map(String),
  );
  assert.ok(texts.length > 0);
  for (const name of SCRIPTS.filter((script) => script !== "rules.js")) {
    const source = readScheme(name);
    assert.deepEqual(
      texts.filter((text) => source.includes(text)),
      [],
      name,
    );
  }
});

/** The shared names a script fills and the ones it reads. */
function globalsOf(name: string): { fills: string[]; reads: string[] } {
  const uses = [...readScheme(name).matchAll(/globalThis\.(?<shared>[A-Z]+)(?<fill> = )?/gu)];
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

const DATA_FILES = ["looks.js", "notes.js", "steps.js", "story.js", "updates.js"];

test("the data files read only rules.js, so below it they may stand in any order", () => {
  for (const name of DATA_FILES) {
    const other = globalsOf(name).reads.filter((shared) => shared !== "RULES");
    assert.deepEqual(other, [], name);
  }
  const code = SCRIPTS.filter((name) => !DATA_FILES.includes(name) && name !== "rules.js");
  const order = ["rules.js", ...DATA_FILES.toReversed(), ...code];
  assert.deepEqual(order.toSorted(), SCRIPTS.toSorted());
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

test("the cloud agent takes a labeled issue and hands the result back to this computer", () => {
  checks.cloud(open());
});

test("the diagram separates automatic checks, daily review and digests", () => {
  checks.schedule(open());
});

test("the diagram shows the current roles, approvals and checks", () => {
  checks.workflow(open());
});

test("the sample schedule stays with the illustrated team, outside the installed skill", () => {
  const sample = read("docs/orchestration.md");
  assert.match(sample, /The skill installs no scripts or timers/u);
  assert.match(sample, /The watchdog is an hourly check\.[^\n]*the dispatcher does it by hand/u);
  assert.match(sample, /An optional external script checks each stream hourly without a model/u);
  assert.match(sample, /alerts the dispatcher only if work deviates from the plan/u);
  assert.match(sample, /two daily digests and a daily retrospective/u);
  assert.match(sample, /\(\.\.\/scheme\/live\.html\)/u);
  assert.doesNotMatch(sample, /\b\d{1,2}:\d{2}\b/u);
  assert.doesNotMatch(sample, /one more on request/u);
  assert.doesNotMatch(sample, oldSchedule);
  for (const file of [
    "SKILL.md",
    "rules.md",
    "roles.md",
    "templates/stream.md",
    "templates/retro.md",
    "templates/brief.md",
    "templates/receipt.md",
  ]) {
    const text = read("skills/streams/" + file);
    assert.doesNotMatch(text, /\b\d{1,2}:\d{2}\b/u, file);
    assert.doesNotMatch(text, oldSchedule, file);
  }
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

test("the keyboard can reopen a dismissed tip and keep it open for reading", () => {
  const page = open();
  const block = page.find("dis");
  const tip = page.find("tip");
  block.emit("focus");
  for (const key of ["Enter", " "]) {
    page.page.emit("keydown", { key: "Escape" });
    assert.equal(tip.hidden, true);
    let prevented = false;
    block.emit("keydown", {
      key,
      preventDefault: () => {
        prevented = true;
      },
    });
    assert.equal(tip.hidden, false);
    assert.equal(block.getAttribute("aria-expanded"), "true");
    assert.equal(prevented, true);
    block.emit("mouseleave");
    page.page.emit("scroll");
    page.find("goal").emit("mouseenter");
    assert.match(tip.textContent, /^Dispatcher/u);
    assert.equal(tip.hidden, false);
  }
  page.page.emit("keydown", { key: "Escape" });
  assert.equal(tip.hidden, true);
  assert.equal(block.getAttribute("aria-expanded"), "false");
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

test("the displayed update time belongs to the complete list of changes", () => {
  checks.changes(open());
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

test("Escape returns keyboard focus to the block that opened the tip", () => {
  const page = open({ calm: true });
  const owner = page.find("dis");
  const tip = page.find("tip");
  const focused: string[] = [];
  owner.addEventListener("focus", () => {
    focused.push("owner");
  });
  tip.addEventListener("focus", () => {
    focused.push("tip");
  });
  owner.emit("keydown", { key: "Enter", preventDefault: () => undefined });
  assert.deepEqual(focused, ["tip"]);
  page.page.emit("keydown", { key: "Escape" });
  assert.deepEqual(focused, ["tip", "owner"]);
  assert.equal(tip.hidden, true);
  assert.equal(owner.getAttribute("aria-expanded"), "false");
});

test("Tab dismisses a keyboard tip and permits normal focus traversal", () => {
  const page = open({ calm: true });
  const owner = page.find("dis");
  const tip = page.find("tip");
  let returns = 0;
  owner.addEventListener("focus", () => {
    returns += 1;
  });
  owner.emit("keydown", { key: " ", preventDefault: () => undefined });
  let prevented = false;
  page.page.emit("keydown", {
    key: "Tab",
    preventDefault: () => {
      prevented = true;
    },
  });
  assert.equal(tip.hidden, true);
  assert.equal(owner.getAttribute("aria-expanded"), "false");
  assert.equal(returns, 1);
  assert.equal(prevented, false);
});

test("a pinned tip remains horizontally readable at both edges of a narrow viewport", () => {
  const page = open({ calm: true, hovers: false });
  Object.assign(globalThis, { innerWidth: 360, innerHeight: 640 });
  const block = page.find("goal");
  const tip = page.find("tip");
  tip.offsetWidth = 280;
  for (const left of [-80, 345]) {
    block.box = { left, width: 100, top: 100, bottom: 180, height: 80 };
    block.emit("click");
    const x = Number.parseFloat(tip.style.values["--x"] ?? "");
    assert.ok(x >= 0, "tip text starts outside the viewport");
    assert.ok(x + tip.offsetWidth <= 360, "tip text ends outside the viewport");
    assert.equal(tip.hidden, false);
  }
});
