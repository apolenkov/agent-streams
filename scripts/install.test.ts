// Installs the skill by the commands of README.md into an empty home folder and checks the installed copy.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { pathToFileURL } from "node:url";

import { read, ROOT, tracked } from "./files.ts";

const ADDRESS = "https://github.com/apolenkov/agent-streams";
const WORK = mkdtempSync(join(tmpdir(), "agent-streams-"));
const HOME = join(WORK, "home");
const SKILL = join(HOME, ".claude/skills/streams");

after(() => {
  rmSync(WORK, { recursive: true });
});

/** A shell with an empty home folder and no settings of the person who runs the tests. */
function run(commands: string, folder: string): void {
  const author = { GIT_AUTHOR_NAME: "test", GIT_AUTHOR_EMAIL: "test@example.com" };
  const committer = { GIT_COMMITTER_NAME: "test", GIT_COMMITTER_EMAIL: "test@example.com" };
  execFileSync("sh", ["-eu", "-c", commands], {
    cwd: folder,
    env: { PATH: process.env.PATH, HOME, GIT_CONFIG_NOSYSTEM: "1", ...author, ...committer },
    stdio: "pipe",
  });
}

/** A repository with the files as they are now: the last commit may be older than the change under test. */
function publish(folder = "origin"): string {
  const source = join(WORK, folder, "agent-streams");
  for (const file of tracked()) {
    cpSync(join(ROOT, file), join(source, file), { recursive: true });
  }
  run("git init -q && git add -A && git commit -q -m test", source);
  return pathToFileURL(source).href;
}

function install(folder: string, origin: string): void {
  const [, commands = ""] = /## Install\n\n```sh\n([^`]*)```/u.exec(read("README.md")) ?? [];
  const clones = commands.split("\n").filter((line) => line.includes("git clone"));
  assert.deepEqual(
    clones,
    [`git clone --depth 1 ${ADDRESS}`],
    "README.md clones only this address",
  );
  mkdirSync(folder);
  // A local file URL may contain shell or replacement metacharacters.
  const quotedOrigin = `'${origin.replaceAll("'", "'\\''")}'`;
  run(
    commands.replaceAll(ADDRESS, () => quotedOrigin),
    folder,
  );
}

mkdirSync(HOME);
const origin = publish();
install(join(WORK, "folder"), origin);

const readInstalled = (file: string): string => readFileSync(join(SKILL, file), "utf8");
const installed = readdirSync(SKILL, { encoding: "utf8", recursive: true })
  .filter((file) => statSync(join(SKILL, file)).isFile())
  .toSorted();

/** The local files a Markdown file links to, as paths from the folder of the skill; another file links to none. */
const linked = (file: string): string[] =>
  [...(file.endsWith(".md") ? readInstalled(file) : "").matchAll(/\]\(([^)#\s]+)[^)]*\)/gu)]
    .map(([, link = ""]) => link)
    .filter((link) => !/^[a-z]+:/iu.test(link))
    .map((link) => join(dirname(file), link));

test("the commands of the README install the skill and nothing else", () => {
  assert.deepEqual(installed, [
    "SKILL.md",
    "roles.md",
    "rules.md",
    "templates/brief.md",
    "templates/receipt.md",
    "templates/retro.md",
    "templates/stream.md",
  ]);
});

function installedHeader(): string {
  const [, header] = /^---\n([\s\S]*?)\n---\n/u.exec(readInstalled("SKILL.md")) ?? [];
  assert.ok(header, "SKILL.md has no header");
  return header;
}

test("SKILL.md names the skill and says when to use it", () => {
  const header = installedHeader();
  assert.match(header, /^name: streams$/mu);
  assert.match(header, /^description: "?[^"\s].{40,}/mu);
});

test("the installed skill version matches the first changelog entry", () => {
  const [, version] = /^metadata:\n {2}version: "(\d+\.\d+\.\d+)"$/mu.exec(installedHeader()) ?? [];
  assert.ok(version, "SKILL.md has no string metadata.version");
  const [, latest] = /^## (.+)$/mu.exec(read("CHANGELOG.md")) ?? [];
  assert.equal(latest, version);
});

test("every file that SKILL.md leads to is in place", () => {
  const seen = new Set(["SKILL.md"]);
  // A set grows while it is walked, so the links of linked files are followed too.
  for (const file of seen) {
    assert.ok(existsSync(join(SKILL, file)), `missing file: ${file}`);
    for (const next of linked(file)) seen.add(next);
  }
  for (const file of ["rules.md", "roles.md", "templates/brief.md", "templates/stream.md"]) {
    assert.ok(seen.has(file), `SKILL.md does not lead to ${file}`);
  }
});

test("updating the installed skill preserves neighbouring skills and local files", () => {
  const sibling = join(HOME, ".claude", "skills", "other");
  mkdirSync(sibling);
  const otherSkill = join(sibling, "SKILL.md");
  const localNote = join(SKILL, "local-note.md");
  writeFileSync(otherSkill, "another skill\n");
  writeFileSync(localNote, "owner notes\n");
  const current = readInstalled("SKILL.md");
  writeFileSync(join(SKILL, "SKILL.md"), "older installed version\n");

  install(join(WORK, "update"), origin);

  assert.equal(readInstalled("SKILL.md"), current);
  assert.equal(readFileSync(otherSkill, "utf8"), "another skill\n");
  assert.equal(readFileSync(localNote, "utf8"), "owner notes\n");
});

test("the install commands use a literal local origin with shell metacharacters", () => {
  const unusualOrigin = publish("origin-$&'$$");
  install(join(WORK, "literal-origin"), unusualOrigin);
  assert.equal(readInstalled("SKILL.md"), read("skills/streams/SKILL.md"));
});
