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
