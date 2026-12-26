// The checks have to fail on a spoiled scheme: each mutant breaks one place of one script.
// The file names follow the code: draw.js builds the picture, play.js moves it through the steps.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { close, open } from "./page.ts";
import { checks } from "./page-checks.ts";

afterEach(close);

/** What breaks, the check that has to see it, the script, and the text to replace with another. */
type Mutant = readonly [
  title: string,
  check: keyof typeof checks,
  file: string,
  from: string,
  to: string,
];

const MUTANTS: readonly Mutant[] = [
  ["another block keeps hourly retro", "schedule", "story.js", "an idea in,", "hourly: retro"],
  ["another block keeps deep checks", "schedule", "story.js", "an idea in,", "every hour, deep"],
  ["the script looks built in", "schedule", "rules.js", "An optional script", "A script"],
  ["the hourly check uses a model", "schedule", "rules.js", "without a model", "with a model"],
  [
    "the scheduler always alerts",
    "schedule",
    "rules.js",
    "only if work deviates from the plan",
    "every hour",
  ],
  ["the retro runs early", "schedule", "rules.js", "21:00 MSK", "20:30 MSK"],
  ["the diagram drops requests", "schedule", "rules.js", "and on request", "only"],
  ["the morning digest moves", "schedule", "rules.js", "10:20", "09:20"],
  ["the evening digest moves", "schedule", "rules.js", "20:20", "20:30"],
  [
    "a tip keeps the former schedule beside the new one",
    "schedule",
    "notes.js",
    "Every 3 hours:",
    "Retro every hour. Every 3 hours:",
  ],
  ["steps lead to a missing arrow", "data", "steps.js", '"you-phone"', '"you-fone"'],
  ["a tip says nothing", "data", "notes.js", 'why: "A rule acts', 'why: "", old: "A rule acts'],
  ["a window is not drawn", "data", "draw.js", "windows.map(", "windows.slice(1).map("],
  [
    "back does not wrap",
    "navigation",
    "play.js",
    "(index + steps.length) % steps.length",
    "Math.max(0, index)",
  ],
  ["the old light stays", "navigation", "play.js", 'remove("on", "onbad")', 'remove("onbad")'],
  ["the show does not stop", "playing", "play.js", "if (isLast(show.index)) {", "if (false) {"],
  ["the feed keeps all", "playing", "play.js", ".slice(-ROWS.length)", ".slice(0)"],
  ["Escape does not close", "tips", "live-tips.js", '"Escape"', '"Esc"'],
  [
    "a touch beside does not close",
    "tips",
    "live-tips.js",
    "=== null) hide();",
    "!== null) hide();",
  ],
  [
    "a step has no title",
    "content",
    "play.js",
    '"cap").textContent = step.title',
    '"cap").textContent = ""',
  ],
  [
    "who and what are swapped",
    "content",
    "play.js",
    "[who, what] = step.says",
    "[what, who] = step.says",
  ],
  ["a bad step is not red", "content", "play.js", '"bad" ? "onbad" : "on"', '"bad" ? "on" : "on"'],
  [
    "the doer is not lit",
    "content",
    "play.js",
    "both.some((one) => one === card.dataset.by)",
    "false",
  ],
  [
    "the words lose their ink",
    "content",
    "play.js",
    'toneColor(step, "ink")',
    'toneColor(step, "red")',
  ],
  ["a color has no variable", "content", "page.js", "`var(--", "`(--"],
  ["a tip drops the program line", "tips", "live-tips.js", '["A program checks", program],', ""],
  [
    "a tip stays after the mouse left",
    "tips",
    "live-tips.js",
    '["mouseleave", "blur"]',
    '["blur"]',
  ],
];

for (const [title, check, file, from, to] of MUTANTS) {
  test(`caught: ${title}`, () => {
    const spoiled: string[] = [];
    const change = (name: string, source: string): string => {
      if (name !== file) return source;
      assert.ok(source.includes(from), `${from} is not in ${file}`);
      spoiled.push(name);
      return source.replace(from, () => to);
    };
    const page = open({ change });
    assert.deepEqual(spoiled, [file]);
    assert.throws(() => {
      checks[check](page);
    }, assert.AssertionError);
  });
}
