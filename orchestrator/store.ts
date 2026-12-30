// A single writer claims the next queued task and records the transition in the same transaction.
import { existsSync, lstatSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import type { Card } from "./queue.ts";
import { change } from "./queue.ts";
import { parseTeam, requireThat } from "./team.ts";

const PRIVATE_BITS = 0o077;
const FILE = "queue.sqlite";

export function privateFolder(): string {
  const home = process.env.STREAMS_HOME;
  requireThat(home && isAbsolute(home), "Set STREAMS_HOME to a private absolute directory");
  const folder = realpathSync(home);
  const info = lstatSync(folder);
  requireThat(
    info.isDirectory() && !(info.mode & PRIVATE_BITS) && info.uid === process.getuid?.(),
    "Use a private directory owned by you (mode 700)",
  );
  return folder;
}

function databasePath(initial: boolean): string {
  const folder = privateFolder();
  let path = folder;
  while (dirname(path) !== path) {
    requireThat(!existsSync(join(path, ".git")), "Keep the queue outside Git");
    path = dirname(path);
  }
  const file = join(folder, FILE);
  const found = lstatSync(file, { throwIfNoEntry: false });
  if (initial) requireThat(!found, "Queue already exists");
  else
    requireThat(
      found?.isFile() &&
        found.nlink === 1 &&
        !(found.mode & PRIVATE_BITS) &&
        found.uid === process.getuid?.(),
      "Missing or unsafe queue",
    );
  return file;
}

function transact<T>(initial: boolean, operation: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(databasePath(initial));
  try {
    db.exec("PRAGMA busy_timeout=5000; BEGIN IMMEDIATE");
    const value = operation(db);
    db.exec("COMMIT");
    return value;
  } finally {
    // Closing a connection rolls back any incomplete transaction.
    db.close();
  }
}

export function initialize(input: string): string {
  const team = parseTeam(input);
  return transact(true, (db) => {
    db.exec(
      "CREATE TABLE settings (policy TEXT NOT NULL); CREATE TABLE events (at TEXT NOT NULL, input TEXT NOT NULL)",
    );
    db.prepare("INSERT INTO settings VALUES (?)").run(JSON.stringify(team));
    return "Queue ready";
  });
}

function decode(text: unknown): readonly string[] {
  requireThat(typeof text === "string", "Invalid history");
  const value: unknown = JSON.parse(text);
  requireThat(
    Array.isArray(value) && value.every((arg: unknown) => typeof arg === "string"),
    "Invalid event",
  );
  return value;
}

function restore(db: DatabaseSync) {
  const policy = db.prepare("SELECT policy FROM settings").get()?.policy;
  requireThat(typeof policy === "string", "Missing policy");
  const team = parseTeam(policy);
  const queue = new Map<string, Card>();
  const events = db
    .prepare("SELECT at,input FROM events ORDER BY rowid")
    .all()
    .map((row) => {
      const input = decode(row.input);
      const card = change(team, queue, input);
      const updated = row.at;
      requireThat(typeof updated === "string", "Invalid timestamp");
      queue.set(card.id, { ...card, updated });
      return { id: card.id, updated, input };
    });
  return { team, queue, events };
}

export function readQueue(): ReturnType<typeof restore> {
  return transact(false, restore);
}

export function record(input: readonly string[]): Card {
  return transact(false, (db) => {
    const { team, queue } = restore(db);
    const card = change(team, queue, input);
    const updated = new Date().toISOString();
    db.prepare("INSERT INTO events VALUES (?,?)").run(updated, JSON.stringify(input));
    return { ...card, updated };
  });
}
