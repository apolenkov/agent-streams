// The checks have to fail on a spoiled scheme: each mutant breaks one place of one script.
// The file names follow the code: draw.js builds the picture, play.js moves it through the steps.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { read } from "../files.ts";
import { close, open } from "./page.ts";
import { checks, GUIDE } from "./page-checks.ts";

afterEach(close);

/** What breaks, the check that has to see it, the script, and the text to replace with another. */
type Mutant = readonly [
  title: string,
  check: keyof typeof checks,
  file: string,
  from: string,
  to: string,
];

function breakOrder(title: string, [from, to]: [string, string], field = "RULES.finish"): Mutant[] {
  const change = `${field}.map(line => line.replace(${JSON.stringify(from)}, ${JSON.stringify(to)}))`;
  return [
    [`${title} in skill`, "cloud", GUIDE, from, to],
    [`${title} in tip`, "cloud", "notes.js", field, change],
  ];
}

const MUTANTS: readonly Mutant[] = [
  ["edited list with the same date", "changes", "updates.js", "The phone forwards", "We forward"],
  ["extra line with the same date", "changes", "updates.js", "lines: [", 'lines: ["New.",'],
  ["shared text with the same date", "changes", "rules.js", "21:02 MSK", "21:03 MSK"],
  ["previous update time", "changes", "updates.js", "at: ", 'at: "27.12 21:35 MSK", old: '],
  ["phone answers for the lead", "workflow", "notes.js", "shows the reply", "answers directly"],
  ["unchecked cloud commit", "workflow", "rules.js", "full run on the exact commit", "quick test"],
  ["late access review", "workflow", "rules.js", "before merging", "after merging"],
  ["old night cutoff", "workflow", "rules.js", "available capacity", "a 02:15 cutoff"],
  ["reversed arrow 610 305V269", "cloud", "story.js", "610 305V269", "610 269V305"],
  ["reversed arrow 632 269V305", "cloud", "story.js", "632 269V305", "632 305V269"],
  ["missing issue label", "cloud", "story.js", "text: globalThis.RULES.issue", 'text: ""'],
  ["missing result label", "cloud", "story.js", "text: globalThis.RULES.result", 'text: ""'],
  ["cloud worker sign", "cloud", "story.js", 'id: "cloud",', 'id: "cloud", by: "helper",'],
  ["wrong actor for main", "cloud", "steps.js", 'by: "main"', 'by: "cloud"'],
  ["wrong actor for cloud", "cloud", "steps.js", 'by: "cloud"', 'by: "main"'],
  [
    "lost returned badge",
    "cloud",
    "steps.js",
    'says: [RULES.cloud, RULES.result],\n      state: ["working", "returned"],',
    "says: [RULES.cloud, RULES.result],",
  ],
  ["a step without reviews", "cloud", "steps.js", "Two reviews and passing checks", "Checks"],
  ["issue before plan", "cloud", "steps.js", 'at: "plan"', 'at: "list"'],
  ...breakOrder("no reviews", ["two reviews and ", ""]),
  ...breakOrder("open issue", ["closes the issue", "leaves the issue"]),
  ...breakOrder("open card", ["closes the card", "leaves the card"]),
  ...breakOrder("second branch", ["opens no branch", "opens another branch"], "RULES.assign"),
  ...breakOrder("unchecked patch", ["applies and tests", "applies"]),
  ...breakOrder("patch bypass", ["product merge, including a patch,", "merge except a patch"]),
  ...breakOrder("wrong number", ["commit number", "version number"]),
  ...breakOrder("missing result link", ["release, file or frame link and ", ""]),
  ...breakOrder("wrong process merger", ["Dispatcher merges", "lead merges"]),
  ["only local merges", "cloud", "rules.js", "repository’s lead session", "home window"],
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
  ["the retro runs early", "schedule", "rules.js", "21:02 MSK", "20:30 MSK"],
  ["the old stream name returns", "data", "rules.js", '"Process"', '"Rule task"'],
  ["the diagram adds another retro", "schedule", "rules.js", "Once daily", "Twice daily"],
  ["the morning digest moves", "schedule", "rules.js", "10:20", "09:20"],
  ["the evening digest moves", "schedule", "rules.js", "20:20", "20:30"],
  [
    "a tip keeps the former schedule beside the new one",
    "schedule",
    "notes.js",
    "Every 3 hours",
    "Retro every hour. Every 3 hours",
  ],
  ["steps lead to a missing arrow", "data", "steps.js", '"you-phone"', '"you-fone"'],
  ["a tip says nothing", "data", "notes.js", 'why: "A rule', 'why: "", old: "A rule'],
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
    const guide = change(GUIDE, read(GUIDE));
    assert.deepEqual(spoiled, [file]);
    assert.throws(() => {
      checks[check](page, guide);
    }, assert.AssertionError);
  });
}
