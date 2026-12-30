// Publish a private snapshot without appending anything to the checkout or opening a server.
import { createHash, randomUUID } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

import { privateFolder, type readQueue } from "./store.ts";
import { requireThat } from "./team.ts";

type State = ReturnType<typeof readQueue>;
const SOURCE = join(import.meta.dirname, "..", "dashboard");
const ASSETS = [
  "index.html",
  "live-local.html",
  "scores.html",
  "journal.html",
  "garbage.html",
  "pult.css",
  "pult-base.css",
  "pult-frame.css",
  "pult-quick.css",
  "pult-head.css",
  "summary.css",
  "cloud.css",
  "pages.css",
  "journal.css",
  "shared.js",
  "summary.js",
  "summary-tasks.js",
  "cloud.js",
  "panels.js",
  "pult-garbage.js",
  "pult-journal.js",
  "pult-scores.js",
  "live-diagram/route.css",
  "live-diagram/route.js",
  "live-diagram/sources.js",
];
const shareAgent = ({ name, family, role }: State["team"]["agents"][number]) => ({
  name,
  family,
  role,
});

export function queueData(
  { team, queue, events }: State,
  reports: Record<string, unknown>,
): Record<string, unknown> {
  return {
    updated: new Date().toISOString(),
    reviews: team.reviews,
    agents: team.agents.map(shareAgent),
    tasks: [...queue.values()],
    events,
    ...reports,
  };
}

function snapshot(data: Record<string, unknown>): string {
  // The file is loaded as a script. A task is always text, including closing tags and line separators.
  const json = JSON.stringify(data)
    .replaceAll("<", "\\u003c")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
  return "globalThis.STREAMS = " + json + ";\n";
}

function readAsset(file: string): Buffer {
  const path = join(SOURCE, file);
  requireThat(lstatSync(path).isFile(), "Expected a regular dashboard file");
  return readFileSync(path);
}

const SAFE_MODE = 0o077;
const SHORT = 16;

function build(folder: string, assets: readonly { file: string; bytes: Buffer }[]): void {
  const temp = join(privateFolder(), "board-" + randomUUID());
  for (const { file, bytes } of assets) {
    const path = join(temp, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: "wx" });
  }
  renameSync(temp, folder);
}

function prepare(source: string): string {
  const assets = ASSETS.map((file) => ({ file, bytes: readAsset(file) }));
  const digest = createHash("sha256");
  digest.update(source);
  for (const { file, bytes } of assets) digest.update(file).update(bytes);
  const folder = join(privateFolder(), "board-" + digest.digest("hex").slice(0, SHORT));
  if (!lstatSync(folder, { throwIfNoEntry: false })) {
    build(folder, assets);
  }
  for (const { file, bytes } of assets) {
    const path = join(folder, file);
    const parent = lstatSync(dirname(path));
    requireThat(parent.isDirectory() && !(parent.mode & SAFE_MODE), "Unsafe dashboard folder");
    requireThat(lstatSync(path).isFile() && readFileSync(path).equals(bytes), "Dashboard modified");
  }
  return folder;
}

/** Replace only the data file. Older UI versions keep separate folders for rollback. */
export function publishBoard(data: Record<string, unknown>, source: "tracker" | "queue"): string {
  const folder = prepare(source);
  const file = join(folder, "data.js");
  const previous = lstatSync(file, { throwIfNoEntry: false });
  requireThat(!previous || previous.isFile(), "Unsafe snapshot file");
  const temp = join(folder, randomUUID());
  writeFileSync(temp, snapshot(data), { flag: "wx" });
  renameSync(temp, file);
  return pathToFileURL(join(folder, "index.html")).href + "#board";
}
