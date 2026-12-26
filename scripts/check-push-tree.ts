// Verify the actual Git push refs, index and disk bytes; Git's cached file stats are not enough.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readlinkSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

import { isZero, parsePushRefs, type PushRef } from "./push-refs.ts";

const OWNER_EXECUTE = 0o100;
const SHA1_HEX_LENGTH = 40;
const ENV = { ...process.env, GIT_NO_REPLACE_OBJECTS: "1" };
const git = (args: readonly string[], env: NodeJS.ProcessEnv = ENV): string =>
  execFileSync("git", args, { encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] });
const CONTEXT_OVERRIDES = new Set([
  "GIT_DIR",
  "GIT_COMMON_DIR",
  "GIT_WORK_TREE",
  "GIT_INDEX_FILE",
  "GIT_OBJECT_DIRECTORY",
]);
const CONTEXT_PATHS = [
  "rev-parse",
  "--path-format=absolute",
  "--show-toplevel",
  "--git-dir",
  "--git-common-dir",
  "--git-path",
  "index",
  "--git-path",
  "objects",
];

function contextPaths(env: NodeJS.ProcessEnv): readonly string[] {
  return git(CONTEXT_PATHS, env)
    .trim()
    .split("\n")
    .map((path) => realpathSync(path));
}

function checkContext(): string {
  // Git discovers the correct index for a linked worktree without these overrides.
  const normal = Object.fromEntries(
    Object.entries(ENV).filter(([name]) => !CONTEXT_OVERRIDES.has(name)),
  );
  const effective = contextPaths(ENV);
  const expected = contextPaths(normal);
  const [root] = effective;
  if (
    !root ||
    root !== realpathSync(process.cwd()) ||
    effective.join("\0") !== expected.join("\0")
  ) {
    throw new Error(
      "Git context points outside the checked worktree or its default index; clear the override before pushing",
    );
  }
  return root;
}
const paths = (output: string): string[] => output.split("\0").filter(Boolean);
const commit = (ref: string): string =>
  git(["rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`]).trim();

function checkRefs(refs: readonly PushRef[], head: string): void {
  for (const { local, sha } of refs) {
    if (commit(local) !== head || commit(sha) !== head) {
      throw new Error(
        "Outgoing commit is not checked-out HEAD; check out the branch before pushing",
      );
    }
  }
}

function checkIndex(entries: readonly TreeEntry[]): void {
  if (paths(git(["ls-files", "-v", "-z"])).some((line) => /^[a-zS]/u.test(line))) {
    throw new Error(
      "Hidden index flags (assume-unchanged or skip-worktree); clear them before pushing",
    );
  }
  const actual = paths(git(["ls-files", "--stage", "-z"])).toSorted();
  const expected = entries.map(({ mode, hash, path }) => `${mode} ${hash} 0\t${path}`).toSorted();
  if (actual.join("\0") !== expected.join("\0")) {
    throw new Error("Staged files differ from outgoing commit; commit or stash them first");
  }
  if (git(["ls-files", "--others", "--exclude-standard", "-z"]) !== "") {
    throw new Error("Untracked files may affect checks; commit or remove them before pushing");
  }
}

interface TreeEntry {
  readonly mode: string;
  readonly hash: string;
  readonly path: string;
}

function parseEntry(row: string): TreeEntry {
  const tab = row.indexOf("\t");
  const [mode, type, hash] = row.slice(0, tab).split(" ");
  if (
    tab < 0 ||
    !mode ||
    type !== "blob" ||
    !hash ||
    !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(hash)
  ) {
    throw new Error(
      "Unsupported or malformed tracked tree entry; verify Git metadata before pushing",
    );
  }
  return { mode, hash, path: row.slice(tab + 1) };
}

function bytes(root: string, entry: TreeEntry): Buffer {
  const path = join(root, entry.path);
  if (realpathSync(dirname(path)) !== resolve(dirname(path))) {
    throw new Error(`Tracked path moved: ${entry.path}`);
  }
  const stat = lstatSync(path);
  if (entry.mode === "120000" && stat.isSymbolicLink()) {
    return readlinkSync(path, { encoding: "buffer" });
  }
  const expected = stat.mode & OWNER_EXECUTE ? "100755" : "100644";
  if (!stat.isFile() || entry.mode !== expected) {
    throw new Error(`Tracked file mode differs: ${entry.path}`);
  }
  return readFileSync(path);
}

function checkFile(root: string, entry: TreeEntry): void {
  const content = bytes(root, entry);
  const hash = createHash(entry.hash.length === SHA1_HEX_LENGTH ? "sha1" : "sha256")
    .update(`blob ${content.length}\0`)
    .update(content)
    .digest("hex");
  if (hash !== entry.hash) {
    throw new Error(`Tracked bytes differ: ${entry.path}; commit or restore them before pushing`);
  }
}

function checkTree(input: string): void {
  const refs = parsePushRefs(input).filter(({ sha }) => !isZero(sha));
  if (refs.length === 0) return;
  if (
    process.env.GIT_REPLACE_REF_BASE ||
    git(["for-each-ref", "--format=%(refname)", "refs/replace"]).trim()
  ) {
    throw new Error(
      "Git replacement objects can affect checks; remove the replacement refs before pushing",
    );
  }
  const root = checkContext();
  const head = commit("HEAD");
  checkRefs(refs, head);
  const entries = paths(git(["ls-tree", "-r", "-z", "--full-tree", head])).map(parseEntry);
  checkIndex(entries);
  for (const entry of entries) checkFile(root, entry);
  console.log(`Checked outgoing HEAD ${head}`);
}

try {
  checkTree(readFileSync(0, "utf8"));
} catch (error) {
  // Do not print errors returned by child commands; they may contain paths from the environment.
  console.error(
    error instanceof Error && error.name === "Error" && !("status" in error)
      ? `Pre-push: ${error.message}`
      : "Cannot verify outgoing tree; resolve Git or filesystem errors before pushing",
  );
  process.exitCode = 1;
}
