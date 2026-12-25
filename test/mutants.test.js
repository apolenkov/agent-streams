// The checks have to fail on a spoiled scheme: each mutant breaks one place of one script.
const assert = require("node:assert/strict");
const { afterEach, test } = require("node:test");
const checks = require("./checks.js");
const { open, close } = require("./page.js");

afterEach(close);

const MUTANTS = [
  ["steps lead to a missing arrow", "data", "steps.js", '"you-phone"', '"you-fone"'],
  [
    "a tip says nothing",
    "data",
    "notes.js",
    'why: "Правило действует',
    'why: "", old: "Правило действует',
  ],
  ["a window is not drawn", "data", "live.js", "windows.map(", "windows.slice(1).map("],
  [
    "back does not wrap",
    "navigation",
    "live.js",
    "(index + steps.length) % steps.length",
    "Math.max(0, index)",
  ],
  ["the old light stays", "navigation", "live.js", 'remove("on", "onbad")', 'remove("onbad")'],
  ["the show does not stop", "playing", "live.js", "if (isLast(show.index)) {", "if (false) {"],
  ["the feed keeps all", "playing", "live.js", ".slice(-ROWS.length)", ".slice(0)"],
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
    "live.js",
    '"cap").textContent = step.title',
    '"cap").textContent = ""',
  ],
  [
    "who and what are swapped",
    "content",
    "live.js",
    "[who, what] = step.says",
    "[what, who] = step.says",
  ],
  ["a bad step is not red", "content", "live.js", '"bad" ? "onbad" : "on"', '"bad" ? "on" : "on"'],
  ["the doer is not lit", "content", "live.js", "both.includes(card.dataset.by)", "false"],
  ["the ink is not shared", "content", "looks.js", "HARNESSES, INK }", "HARNESSES }"],
  ["a tip drops the program line", "tips", "live-tips.js", '["Проверяет программа", program],', ""],
  [
    "a tip stays after the mouse left",
    "tips",
    "live-tips.js",
    '["mouseleave", "blur"]',
    '["blur"]',
  ],
];

MUTANTS.forEach(([title, check, file, from, to]) => {
  test(`caught: ${title}`, () => {
    let spoiled = false;
    const change = (name, source) => {
      if (name !== file) return source;
      assert.ok(source.includes(from), `${from} is not in ${file}`);
      spoiled = true;
      return source.replace(from, () => to);
    };
    const page = open({ change });
    assert.ok(spoiled);
    assert.throws(() => checks[check](page), assert.AssertionError);
  });
});
