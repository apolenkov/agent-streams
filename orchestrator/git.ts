import { execFileSync, spawnSync } from "node:child_process";

import { requireThat } from "./team.ts";

function git(...args: readonly string[]): string {
  return execFileSync("git", args, { encoding: "utf8", stdio: "pipe" }).trim();
}

export function snapshot(base: string): string {
  requireThat(
    git("status", "--porcelain", "--untracked-files=all") === "",
    "A clean checkout is required",
  );
  const commit = git("rev-parse", "--verify", "--end-of-options", base + "^{commit}");
  const head = git("rev-parse", "HEAD");
  const tree = git("rev-parse", head + "^{tree}");
  return commit + ".." + head + ":" + tree;
}

/** A project test can modify its own checkout. Discard a green result if it did. */
export function suite(base: string, version: string): boolean {
  const run = spawnSync("npm", ["test"], { stdio: ["ignore", 2, 2] });
  if (run.status !== 0) return false;
  try {
    return snapshot(base) === version;
  } catch {
    return false;
  }
}
