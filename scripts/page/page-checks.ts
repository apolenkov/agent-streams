// What the page has to do. scheme.test.ts runs these on the real scripts, mutants.test.ts on spoiled ones.
import assert from "node:assert/strict";

import { read } from "../files.ts";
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
  const daily = "Once daily at 21:00 MSK";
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
  assert.deepEqual(lines("ret"), ["Once daily", "21:00 MSK"]);
  const panel = lines("clock");
  assert.ok(panel?.includes("hourly checks"));
  assert.ok(panel?.includes("21:00 MSK: retro"));
  assert.ok(panel?.includes("10:20, 20:20: digest"));
  const visible = JSON.stringify([story, steps, globalThis.NOTES, globalThis.UPDATES]);
  assert.doesNotMatch(visible, oldSchedule);
};

export const GUIDE = "skills/streams/rules.md";

function checkOrder(text: string): void {
  assert.match(text, /lead on this computer records .*goal, conditions and deadline on the card/u);
  assert.match(text, /spec if behavior changes .*one assignee in one repository/u);
  assert.match(text, /cloud agent takes only issues with its label/u);
  assert.ok(text.includes("ready → wip → review"));
  assert.match(
    text,
    /checks cannot run or another lead owns .*attaches a patch to the issue, sets review and opens no branch/u,
  );
  assert.match(text, /lead on this computer applies and tests each patch/u);
  assert.match(
    text,
    /one lead. For product work, the cloud agent merges in repositories it leads. The lead on this computer merges other product work, including patches/u,
  );
  assert.match(
    text,
    /Every product merge, including a patch, requires the usual independent acceptance, two reviews and passing checks/u,
  );
  checkClosure(text);
}

function checkClosure(text: string): void {
  assert.match(
    text,
    /For rules, skills and scripts, one model writes, another reviews, and the Dispatcher merges after passing checks/u,
  );
  assert.match(
    text,
    /After merge, the cloud agent closes the issue with the release, file or frame link and commit number/u,
  );
  assert.match(
    text,
    /lead on this computer ticks the condition and closes the card when all conditions pass and the proof link is checked/u,
  );
}

function checkRoute({ blocks, arrows, labels }: OpenPage["story"]): void {
  const block = blocks.find(({ id }) => id === "cloud");
  assert.equal(block?.title, "Cloud agent");
  assert.equal(block.by, undefined);
  assert.equal(arrows.find(({ id }) => id === "list-cloud")?.d, "M610 305V269");
  assert.equal(arrows.find(({ id }) => id === "cloud-list")?.d, "M632 269V305");
  assert.equal(labels.find(({ at }) => at === "542 286")?.text, "issue + label");
  assert.equal(labels.find(({ at }) => at === "716 293")?.text, "commit or patch");
}

function checkNotes(send: string, back: string): void {
  assert.equal(send, "One issue, one assignee, one repository. The rest of the work stays here.");
  assert.equal(
    back,
    "Two reviews and passing checks come before every product merge, a patch included.",
  );
}

function cloud(page: OpenPage, guide = read(GUIDE)): void {
  checkRoute(page.story);
  assert.equal(
    globalThis.RULES.whoMerges,
    "only the repository’s lead session merges product work",
  );
  const index = page.steps.findIndex(({ at }) => at === "cloud");
  assert.equal(stepAt(page, index - 1).at, "plan");
  const send = stepAt(page, index);
  const back = stepAt(page, index + 1);
  assert.deepEqual(send.via, ["list-cloud"]);
  assert.deepEqual(back.via, ["cloud-list"]);
  assert.equal(back.at, "list");
  assert.equal(send.by, "main");
  assert.equal(back.by, "cloud");
  assert.deepEqual(back.state, ["working", "returned"]);
  assert.match(send.title, /lead on this computer opens an issue.*label/u);
  assert.equal(back.title, "Cloud agent returns a commit or patch");
  const section = guide.split("## Two machines, one stream")[1]?.split("##")[0] ?? "";
  for (const text of [section, globalThis.NOTES.tips.cloud.rules?.join(" ") ?? ""])
    checkOrder(text);
  checkNotes(send.note, back.note);
  stepForward(page, index);
  assert.deepEqual(lit(page), ["main"]);
  stepForward(page, 1);
  assert.deepEqual(lit(page), []);
  assert.equal(page.find("by").hidden, true);
}

export const checks = { cloud, data, navigation, playing, content, tips, schedule };
