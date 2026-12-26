// What the page has to do. scheme.test.ts runs these on the real scripts, mutants.test.ts on spoiled ones.
import assert from "node:assert/strict";

import type { FakeElement } from "./fake-element.ts";
import type { OpenPage } from "./page.ts";

type Check = (page: OpenPage) => void;

const caption = (page: OpenPage): string => page.find("num").textContent;

function checkSteps({ story: { blocks, arrows }, steps }: OpenPage): void {
  const arrowIds = new Set(arrows.map(({ id }) => id));
  const blockIds = new Set([...blocks.map(({ id }) => id), "all", "themes"]);
  for (const { at, also = [], via = [], says } of steps) {
    for (const id of [at, ...also]) assert.ok(blockIds.has(id), `no block ${id}`);
    for (const id of via) assert.ok(arrowIds.has(id), `no arrow ${id}`);
    assert.equal(says.length, 2);
  }
}

const data: Check = (page) => {
  const { blocks, arrows, labels, windows } = page.story;
  const ids = [...blocks, ...arrows, ...labels].map(({ id }) => id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, "ids repeat");
  checkSteps(page);
  const { tips: notes } = globalThis.NOTES;
  for (const id of [...blocks.map((block) => block.id), "themes" as const]) {
    assert.ok(notes[id].why, `no tip ${id}`);
  }
  // draw.js has a place for every window of a theme.
  const chips = page.find("themes").children.filter((one) => one.tag === "g");
  assert.equal(chips.length, windows.length);
  for (const chip of chips) assert.doesNotMatch(chip.getAttribute("transform") ?? "", /undefined/u);
};

const navigation: Check = (page) => {
  const total = page.steps.length;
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
  const total = page.steps.length;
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
  const step = page.steps[index];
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
  assert.equal(newest(page).children[0]?.style.color, "var(--ink)");
  assert.deepEqual(lit(page), []);
  stepForward(page, 1);
  shows(page, stepAt(page, 1));
  assert.deepEqual(lit(page), ["helper"]);
  const index = page.steps.findIndex(({ tone }) => tone === "bad");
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

export const oldSchedule =
  /Review the retro several times a day|hourly: retro|every hour, deep|retro every hour|every (?:six|6) h|09:20|20:30/iu;

const schedule: Check = ({ story, steps }) => {
  const lines = (id: string): string[] | undefined =>
    story.blocks.find((block) => block.id === id)?.lines;
  const { clock, ret } = globalThis.NOTES.tips;
  const hourly = /An optional script checks each stream hourly without a model/u;
  const alert = /alerts the Dispatcher only if work deviates from the plan/u;
  const daily = "Daily at 21:00 MSK and on request";
  const digest = "10:20 and 20:20 MSK";
  const scheduleNotes = clock.rules?.join(" ") ?? "";
  assert.match(steps.find(({ at }) => at === "clock")?.title ?? "", hourly);
  assert.match(steps.find(({ at }) => at === "clock")?.note ?? "", alert);
  assert.match(clock.why, hourly);
  assert.match(clock.why, alert);
  assert.equal(steps.find(({ at }) => at === "ret")?.note, daily);
  assert.ok(ret.why.includes(daily));
  assert.ok(scheduleNotes.includes("The skill installs no timer."));
  assert.ok(
    scheduleNotes.includes("The Dispatcher checks by hand unless you supply an external script."),
  );
  assert.ok(scheduleNotes.includes(daily));
  assert.ok(scheduleNotes.includes(digest));
  assert.ok(steps.find(({ via }) => via?.includes("dis-you"))?.note.includes(digest));
  assert.deepEqual(lines("ret"), ["Daily at 21:00 MSK", "and on request"]);
  const panel = lines("clock");
  assert.ok(panel?.includes("hourly checks"));
  assert.ok(panel?.includes("21:00 MSK: retro"));
  assert.ok(panel?.includes("10:20, 20:20: digest"));
  const visible = JSON.stringify([story, steps, globalThis.NOTES, globalThis.UPDATES]);
  assert.doesNotMatch(visible, oldSchedule);
};

export const checks = { data, navigation, playing, content, tips, schedule };
