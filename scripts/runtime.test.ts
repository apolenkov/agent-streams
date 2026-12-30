import assert from "node:assert/strict";
import { execFile, execFileSync, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { read, ROOT } from "./files.ts";

const root = mkdtempSync(join(tmpdir(), "streams-cli-"));
const script = join(ROOT, "orchestrator/cli.ts");
const policy = read("examples/team.json");
after(() => {
  rmSync(root, { recursive: true, force: true });
});

function fixture() {
  const dir = mkdtempSync(join(root, "private-"));
  const project = mkdtempSync(join(root, "project-"));
  const env = { HOME: root, PATH: process.env.PATH, STREAMS_HOME: dir, GIT_CONFIG_NOSYSTEM: "1" };
  const options = { cwd: project, env };
  const cli = (...args: string[]) =>
    execFileSync(process.execPath, [script, ...args], {
      ...options,
      encoding: "utf8",
      input: policy,
      stdio: "pipe",
    }).trim();
  const git = (...args: string[]) =>
    execFileSync("git", args, { ...options, encoding: "utf8", stdio: "pipe" }).trim();
  return { dir, project, cli, git, options };
}

test("real Git snapshot and two fresh CLI processes agree on delivery and evidence", () => {
  const { dir, project, cli, git } = fixture();
  git("init", "-q");
  git(
    "-c",
    "user.name=example",
    "-c",
    "user.email=test@example.org",
    "commit",
    "-qm",
    "sample",
    "--allow-empty",
  );
  const head = git("rev-parse", "HEAD");
  const rev = cli("snapshot", "HEAD");
  assert.equal(rev, head + ".." + head + ":" + git("rev-parse", "HEAD^{tree}"));
  writeFileSync(join(project, "work.txt"), "unsaved");
  assert.throws(() => cli("snapshot", "HEAD"));
  cli("init");
  assert.equal(statSync(join(dir, "queue.sqlite")).mode & 0o077, 0);
  cli("add", "item", "Sort entries", "Explain ties");
  cli("take", "builder");
  assert.match(cli("brief", "item", "builder"), /Explain ties/u);
  assert.throws(() => cli("run", "item", "builder"));
  cli("submit", "item", "builder", rev);
  cli("check", "item", rev, "pass", "test report");
  cli("review", "item", "reader", rev, "pass", "read report");
  cli("finish", "item", "reader", rev, "published file", "clean workspace");
  assert.match(cli("list"), /"phase": "done"/u);
  assert.match(cli("show", "item"), /read report/u);
  const board = new URL(cli("board"));
  assert.equal(board.hash, "#board");
  assert.ok(fileURLToPath(board).startsWith(realpathSync(dir) + "/"));
  const data = readFileSync(new URL("data.js", board), "utf8");
  assert.match(data, /published file/u);
  assert.doesNotMatch(data, /"client":/u);
});

test("competing processes cannot claim the same task or record a failed transition", async () => {
  const { cli, options } = fixture();
  cli("init");
  cli("add", "one", "Title", "Goal");
  const claim = () => promisify(execFile)(process.execPath, [script, "take", "builder"], options);
  const results = await Promise.allSettled([claim(), claim()]);
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(cli("show", "one").match(/"take"/gu)?.length, 1);
  assert.throws(() => cli("init"));
  assert.throws(() => cli("brief", "one"));
  assert.throws(() => cli("show", "absent"));
  assert.match(cli("list"), /"phase": "active"/u);
});

test("reject unsafe locations, missing queues and invalid team input before accepting work", () => {
  const { cli, dir, options } = fixture();
  assert.match(cli("--help"), /snapshot/u);
  assert.throws(() => cli("list"));
  const invalid = spawnSync(process.execPath, [script, "init"], {
    ...options,
    input: "bad private text",
    encoding: "utf8",
  });
  assert.notEqual(invalid.status, 0);
  assert.doesNotMatch(invalid.stderr, /bad private text/u);
  const db = join(dir, "queue.sqlite");
  assert.equal(existsSync(db), false);
  chmodSync(dir, 0o755);
  assert.throws(() => cli("init"));
  chmodSync(dir, 0o700);
  mkdirSync(join(dir, ".git"));
  assert.throws(() => cli("init"));
  const other = fixture();
  symlinkSync(db, join(other.dir, "queue.sqlite"));
  assert.throws(() => other.cli("init"));
  assert.throws(() => other.cli("list"));
  assert.equal(existsSync(db), false);
});

test("the suite runs only on the submitted checkout and cannot change the files it verifies", () => {
  const { project, cli, git } = fixture();
  git("init", "-q");
  writeFileSync(
    join(project, "package.json"),
    JSON.stringify({ name: "sample", scripts: { test: "node example.js" } }),
  );
  writeFileSync(
    join(project, "example.js"),
    'if(require("node:fs").existsSync(".git/dirty"))require("node:fs").writeFileSync("edit","change")',
  );
  git("add", "package.json", "example.js");
  git("-c", "user.name=example", "-c", "user.email=test@example.org", "commit", "-qm", "sample");
  cli("init");
  cli("add", "one", "Test", "Run locally");
  cli("take", "builder");
  const revision = cli("snapshot", "HEAD");
  cli("submit", "one", "builder", revision);
  cli("review", "one", "reader", revision, "pass", "reviewed");
  assert.throws(() => cli("test", "one", "missing"));
  assert.match(cli("test", "one", "HEAD"), /"phase": "verified"/u);
  writeFileSync(join(project, ".git/dirty"), "");
  assert.throws(() => cli("test", "one", "HEAD"));
  assert.match(cli("list"), /"phase": "review"/u);
});
test("a private dashboard refresh keeps one address and refuses a redirected asset", () => {
  const { dir, cli } = fixture();
  cli("init");
  const first = cli("board");
  const page = new URL(first);
  const data = new URL("data.js", page);
  assert.match(readFileSync(data, "utf8"), /"tasks":\[\]/u);
  cli("add", "script", "</script><script>example()</script>", "only text");
  assert.equal(cli("board"), first);
  const text = readFileSync(data, "utf8");
  assert.ok(text.includes("example()"));
  assert.ok(!text.includes("<script>"));
  const file = new URL("summary.js", page);
  const outside = join(dir, "outside");
  writeFileSync(outside, readFileSync(file));
  rmSync(file);
  symlinkSync(outside, file);
  assert.throws(() => cli("board"));
  assert.equal(readFileSync(data, "utf8"), text);
});

test("refuse a queue whose file permissions were broadened", () => {
  const { dir, cli } = fixture();
  cli("init");
  const file = join(dir, "queue.sqlite");
  chmodSync(file, 0o644);
  assert.throws(() => cli("list"));
  chmodSync(file, 0o600);
  assert.equal(cli("list"), "[]");
});

test("display an existing tracker without creating, claiming or rewriting queue work", () => {
  const { dir, options, cli } = fixture();
  const source = read("examples/tracker.json");
  const render = (input: string) =>
    execFileSync(process.execPath, [script, "board", "--source"], {
      ...options,
      input,
      encoding: "utf8",
      stdio: "pipe",
    }).trim();
  const url = render(source);
  const file = new URL("data.js", url);
  const original = readFileSync(file, "utf8");
  assert.match(original, /Prepare a print view/u);
  assert.equal(existsSync(join(dir, "queue.sqlite")), false);
  assert.throws(() => render("[]"));
  assert.equal(readFileSync(file, "utf8"), original);
  cli("init");
  const other = cli("board");
  assert.notEqual(other, url);
  assert.equal(render(source.replace("Prepare", "Check")), url);
  assert.match(readFileSync(file, "utf8"), /Check a print view/u);
  assert.equal(cli("list"), "[]");
  assert.doesNotMatch(readFileSync(new URL("data.js", other), "utf8"), /print view/u);
  mkdirSync(join(dir, ".git"));
  assert.throws(() => render(source));
});
