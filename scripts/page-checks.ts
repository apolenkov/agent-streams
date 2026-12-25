// What the page has to do. scheme.test.ts runs these on the real scripts, mutants.test.ts on spoiled ones.
import assert from "node:assert/strict";

import type { FakeElement } from "./fake-element.ts";
import type { OpenPage } from "./page.ts";

type Check = (page: OpenPage) => void;

const caption = (page: OpenPage): string => page.find("num").textContent;

function checkSteps({ blocks, arrows, steps }: Story): void {
  const arrowIds = new Set(arrows.map(({ id }) => id));
  const blockIds = new Set([...blocks.map(({ id }) => id), "all", "themes"]);
  for (const { at, also = [], via = "", says } of steps) {
    for (const id of [at, ...also]) assert.ok(blockIds.has(id), `no block ${id}`);
    for (const id of via.split(" ").filter(Boolean)) assert.ok(arrowIds.has(id), `no arrow ${id}`);
    assert.equal(says.length, 2);
  }
}

const data: Check = (page) => {
  const { blocks, arrows, labels, windows } = page.story;
  const ids = [...blocks, ...arrows, ...labels].map(({ id }) => id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, "ids repeat");
  checkSteps(page.story);
  const { tips: notes } = globalThis.NOTES;
  for (const id of [...blocks.map((block) => block.id), "themes"]) {
    assert.ok(notes[id]?.why, `no tip ${id}`);
  }
  // draw.js has a place for every window of a theme.
  const chips = page.find("themes").children.filter((one) => one.tag === "g");
  assert.equal(chips.length, windows.length);
  for (const chip of chips) assert.doesNotMatch(chip.getAttribute("transform") ?? "", /undefined/u);
};

const navigation: Check = (page) => {
  const total = page.story.steps.length;
  assert.equal(caption(page), `1 of ${total}`);
  page.find("prev").emit("click");
  assert.equal(caption(page), `${total} of ${total}`);
  assert.equal(page.find("play").textContent, "Play");
  page.find("next").emit("click");
  page.run();
  assert.equal(caption(page), `1 of ${total}`);
  page.find("next").emit("click");
  page.run();
  assert.equal(caption(page), `2 of ${total}`);
  assert.ok(page.find("phone").classList.contains("on"));
  assert.equal(page.find("you").classList.contains("on"), false);
  assert.equal(page.find("feed").children.length, 2);
};

/** The feed shows the last three steps. */
const FEED_ROWS = 3;

const playing: Check = (page) => {
  const total = page.story.steps.length;
  assert.equal(page.find("play").textContent, "Pause");
  page.run();
  assert.equal(caption(page), `${total} of ${total}`);
  assert.equal(page.find("play").textContent, "Play");
  assert.equal(page.find("feed").children.length, FEED_ROWS);
  page.find("play").emit("click");
  assert.equal(caption(page), `1 of ${total}`);
  assert.equal(page.find("play").textContent, "Pause");
};

/** Presses «next» this many times and lets the ball arrive each time. */
function stepForward(page: OpenPage, count: number): void {
  for (let done = 0; done < count; done += 1) {
    page.find("next").emit("click");
    page.run();
  }
}

/** The harnesses of the legend that the current step lights up. */
const lit = (page: OpenPage): (string | null)[] =>
  page.body
    .all()
    .filter((one) => one.getAttribute("data-by") !== null && one.classList.contains("lit"))
    .map((one) => one.getAttribute("data-by"));

/** The newest message of the feed. */
function newest(page: OpenPage): FakeElement {
  const [row] = page.find("feed").children;
  assert.ok(row, "the feed is empty");
  return row;
}

function stepAt(page: OpenPage, index: number): Step {
  const step = page.story.steps[index];
  assert.ok(step, `no step ${index}`);
  return step;
}

function shows(page: OpenPage, step: Step): void {
  assert.ok(page.find("cap").textContent.startsWith(step.title + step.note), "no step title");
  const [who, what] = step.says;
  assert.equal(newest(page).textContent, `${who}: ${what}`);
}

/** What a reader sees on a step: its title, who says what, its light and who does it. */
const content: Check = (page) => {
  shows(page, stepAt(page, 0));
  assert.equal(newest(page).children[0]?.style.color, globalThis.COLORS.ink);
  assert.deepEqual(lit(page), []);
  stepForward(page, 1);
  shows(page, stepAt(page, 1));
  assert.deepEqual(lit(page), ["helper"]);
  const index = page.story.steps.findIndex(({ tone }) => tone === "bad");
  const bad = stepAt(page, index);
  stepForward(page, index - 1);
  shows(page, bad);
  assert.ok(page.find(bad.at).classList.contains("onbad"), "no red light");
  assert.equal(page.find(bad.at).classList.contains("on"), false);
  assert.deepEqual(lit(page), ["main", "second"]);
};

const tips: Check = (page) => {
  const tip = page.find("tip");
  const block = page.find("dis");
  block.emit("click");
  assert.equal(tip.hidden, false);
  assert.match(tip.textContent, /Dispatcher.*Who: .*Result: .*A program checks: /u);
  page.page.emit("keydown", { key: "Escape" });
  assert.equal(tip.hidden, true);
  block.emit("focus");
  assert.equal(tip.hidden, false);
  block.emit("blur");
  assert.equal(tip.hidden, true);
  block.emit("mouseenter");
  assert.equal(tip.hidden, false);
  block.emit("mouseleave");
  assert.equal(tip.hidden, true);
  block.emit("mouseenter");
  assert.equal(tip.hidden, false);
  page.page.emit("click", { target: page.body });
  assert.equal(tip.hidden, true);
};

export const checks = { data, navigation, playing, content, tips };
