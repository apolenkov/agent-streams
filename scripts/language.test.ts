// This repository is open and written in English. Cyrillic may live only in the files of the allow list below.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { test } from "node:test";

const ROOT = join(import.meta.dirname, "..");

// Paths where Cyrillic is allowed; one line with the reason for each.
const ALLOWED = new Map<string, string>([
  // ["path/to/file.ru.md", "the Russian translation sits next to the original"],
]);

const CYRILLIC = /\p{Script=Cyrillic}/u;

/** A Russian word written with escapes, so this file itself stays free of Cyrillic. */
const RUSSIAN = "\u041f\u0440\u0438\u0432\u0435\u0442";

/** Every file of a folder but the checkout itself and the installed packages. */
const walk = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.name !== ".git" && entry.name !== "node_modules")
    .flatMap((entry) => {
      const file = join(folder, entry.name);
      if (entry.isDirectory()) return walk(file);
      return entry.isFile() ? [relative(ROOT, file).split(sep).join("/")] : [];
    });

const tracked = (): string[] => {
  try {
    return execFileSync("git", ["ls-files", "-z"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"], // an unpacked archive has no git: stay quiet and walk
    })
      .split("\0")
      .filter((file) => file !== "" && existsSync(join(ROOT, file)));
  } catch {
    // an unpacked archive without git: take every file
    return walk(ROOT);
  }
};

type Allowed = ReadonlyMap<string, string>;
type TextOf = (file: string) => string;

/** The lines with Cyrillic, as `file:line` strings; a file that is not text has none. */
const cyrillicLines = (file: string, text: string): string[] => {
  if (text.includes("\u0000")) return [];
  return text
    .split("\n")
    .flatMap((line, index) => (CYRILLIC.test(line) ? [`${file}:${index + 1}`] : []));
};

/**
 * What breaks the rule, as `file:line` strings; textOf(file) gives the text of a file.
 * A file of the allow list that holds no Cyrillic is itself an error: the list has to stay short.
 */
const scan = (files: readonly string[], textOf: TextOf, allowed: Allowed): string[] => {
  const hits = new Map(files.map((file) => [file, cyrillicLines(file, textOf(file))]));
  const unused = [...allowed]
    .filter(([file]) => (hits.get(file) ?? []).length === 0)
    .map(([file, reason]) => `${file}: in the allow list (${reason}) but holds no Cyrillic`);
  return [
    ...files.filter((file) => !allowed.has(file)).flatMap((file) => hits.get(file) ?? []),
    ...unused,
  ];
};

const read: TextOf = (file) => readFileSync(join(ROOT, file), "utf8");

test("no Cyrillic in the tracked files outside the allow list", () => {
  const bad = scan(tracked(), read, ALLOWED);
  assert.equal(bad.length, 0, `Russian text:\n${bad.join("\n")}`);
});

test("a Russian line spoils a file: the check names the file and the line", () => {
  const files = ["README.md", "docs/one.md"];
  const textOf: TextOf = (file) =>
    file === "docs/one.md" ? `English.\n${RUSSIAN}.\n` : "English.\n";
  assert.deepEqual(scan(files, textOf, new Map()), ["docs/one.md:2"]);
});

test("a file of the allow list may hold Cyrillic", () => {
  const allowed = new Map([["data/ru.json", "holds Russian examples"]]);
  const textOf: TextOf = () => `{"hi": "${RUSSIAN}"}\n`;
  assert.deepEqual(scan(["data/ru.json"], textOf, allowed), []);
});

test("a file of the allow list without Cyrillic is an error too", () => {
  const allowed = new Map([["data/ru.json", "holds Russian examples"]]);
  const textOf: TextOf = () => '{"hi": "hello"}\n';
  assert.deepEqual(scan(["data/ru.json"], textOf, allowed), [
    "data/ru.json: in the allow list (holds Russian examples) but holds no Cyrillic",
  ]);
});
