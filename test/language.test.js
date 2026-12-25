// This repository is open and written in English. Cyrillic may live only in the files of the allow list below.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { test } = require("node:test");

const ROOT = path.join(__dirname, "..");

// Paths where Cyrillic is allowed; one line with the reason for each.
const ALLOWED = new Map([
  // "path/to/file.ru.md": "the Russian translation sits next to the original",
]);

// Cyrillic by code points, not \p{...}: some node builds reject property escapes.
const CYRILLIC = /[\u0400-\u052F\uA640-\uA69F\u{1E2E0}-\u{1E2FF}]/u;

/** A Russian word written with escapes, so this file itself stays free of Cyrillic. */
const RUSSIAN = "\u041f\u0440\u0438\u0432\u0435\u0442";

const tracked = () => {
  try {
    return execFileSync("git", ["ls-files"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"], // an installed copy has no git: stay quiet and walk
    })
      .split("\n")
      .filter(Boolean);
  } catch {
    // an installed copy without git: take every file but the checkout itself
    const found = [];
    const walk = (dir) =>
      fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.name !== ".git" && entry.name !== "node_modules")
        .forEach((entry) => {
          const file = path.join(dir, entry.name);
          if (entry.isDirectory()) walk(file);
          else found.push(path.relative(ROOT, file));
        });
    walk(ROOT);
    return found;
  }
};

/**
 * What breaks the rule, as `file:line` strings; textOf(file) gives the text of a file.
 * A file of the allow list that holds no Cyrillic is itself an error: the list has to stay short.
 */
const scan = (files, textOf, allowed) => {
  const bad = [];
  const used = new Set();
  files.forEach((file) => {
    const text = textOf(file);
    if (text.includes("\u0000")) return; // not a text file
    const hits = [];
    text.split("\n").forEach((line, i) => {
      if (CYRILLIC.test(line)) hits.push(`${file}:${i + 1}`);
    });
    if (allowed.has(file)) {
      if (hits.length) used.add(file);
      return;
    }
    bad.push(...hits);
  });
  allowed.forEach((reason, file) => {
    if (!used.has(file)) bad.push(`${file}: in the allow list (${reason}) but holds no Cyrillic`);
  });
  return bad;
};

const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

test("no Cyrillic in the tracked files outside the allow list", () => {
  const bad = scan(tracked(), read, ALLOWED);
  assert.equal(bad.length, 0, `Russian text:\n${bad.join("\n")}`);
});

test("a Russian line spoils a file: the check names the file and the line", () => {
  const files = ["README.md", "docs/one.md"];
  const textOf = (file) => (file === "docs/one.md" ? `English.\n${RUSSIAN}.\n` : "English.\n");
  assert.deepEqual(scan(files, textOf, new Map()), ["docs/one.md:2"]);
});

test("a file of the allow list may hold Cyrillic", () => {
  const allowed = new Map([["data/ru.json", "holds Russian examples"]]);
  const textOf = () => `{"hi": "${RUSSIAN}"}\n`;
  assert.deepEqual(scan(["data/ru.json"], textOf, allowed), []);
});

test("a file of the allow list without Cyrillic is an error too", () => {
  const allowed = new Map([["data/ru.json", "holds Russian examples"]]);
  const textOf = () => '{"hi": "hello"}\n';
  assert.deepEqual(scan(["data/ru.json"], textOf, allowed), [
    "data/ru.json: in the allow list (holds Russian examples) but holds no Cyrillic",
  ]);
});
