import assert from "node:assert/strict";
import { test } from "node:test";

import type { Card } from "../orchestrator/queue.ts";
import { assignment, change } from "../orchestrator/queue.ts";
import { parseTeam } from "../orchestrator/team.ts";
import { read } from "./files.ts";

const sample = read("examples/team.json");
const worker = { name: "worker", family: "east", role: "worker", client: "text" };
const readers = ["east", "west", "north", "south"].map((name) => ({
  name,
  family: name,
  role: "reviewer",
  client: "github",
}));
const group = [worker, ...readers, { ...readers[1], name: "peer" }];
const policy = (reviews = 1, agents = group) => JSON.stringify({ reviews, agents });
const team = parseTeam(policy(2));
const revision = (digit: string) => "a".repeat(40) + ".." + digit.repeat(40) + ":" + "f".repeat(40);
const rev = revision("b");
const second = revision("c");

function fixture() {
  const queue = new Map<string, Card>();
  const act = (...input: string[]): Card => {
    const card = change(team, queue, input);
    queue.set(card.id, card);
    return card;
  };
  act("add", "first", "Sort the list", "Check ties");
  act("add", "later", "Second title", "Only this task");
  return act;
}

function candidate() {
  const act = fixture();
  act("take", "worker");
  act("submit", "first", "worker", rev);
  return act;
}

test("reject ambiguous identities, unsupported clients and impossible policies", () => {
  assert.equal(parseTeam(sample).reviews, 1);
  for (const invalid of [
    "null",
    "[]",
    "{}",
    policy(0),
    policy(4),
    policy(1, [worker, worker]),
    policy(1, [worker]),
    policy(1, [...group, { ...worker, client: "shell" }]),
    sample.replace("north", "south"),
    sample.replace("builder", "Builder"),
    sample.replace("worker", "lead"),
    sample.replace('"reviews"', '"secret":false,"reviews"'),
  ]) {
    assert.throws(() => parseTeam(invalid));
  }
});

test("claim in queue order, keep unrelated work and private settings out of the brief", () => {
  const act = fixture();
  assert.throws(() => act("unknown", "first"), /Unknown action/u);
  assert.throws(() => act("add", "first", "Duplicate", "criteria"));
  assert.throws(() => act("add", "next", "Bad\ninput", "criteria"));
  assert.throws(() => act("take", "east"));
  assert.throws(() => act("take", "missing"));
  const first = act("take", "worker");
  assert.equal(first.id, "first");
  const { brief } = assignment(team, first, "worker");
  assert.match(brief, /Check ties/u);
  assert.doesNotMatch(brief, /Second title|north/u);
  assert.throws(() => assignment(team, first, "west"));
  assert.throws(() => act("take", "worker", "first"));
  assert.equal(act("take", "worker").id, "later");
  assert.throws(() => act("take", "worker"));
});

test("wrong worker, coauthor families and duplicate reviewer families cannot approve", () => {
  const act = fixture();
  act("take", "worker");
  assert.throws(() => act("submit", "first", "north", rev));
  assert.throws(() => act("submit", "first", "worker", "branch"));
  assert.throws(() => act("submit", "first", "worker", rev, "west", "south"));
  const card = act("submit", "first", "worker", rev, "north");
  assert.throws(() => assignment(team, card, "north"));
  assert.throws(() => assignment(team, card, "worker"));
  const brief = assignment(team, card, "west").brief;
  assert.ok(brief.includes(rev));
  assert.match(brief, /Authors: worker \(east\), north \(north\)/u);
  for (const name of ["east", "worker", "north"])
    assert.throws(() => act("review", "first", name, rev, "pass", "seen"));
  act("review", "first", "west", rev, "pass", "seen");
  assert.throws(() => act("review", "first", "peer", rev, "pass", "duplicate"));
  const updated = act("submit", "first", "worker", second);
  assert.deepEqual(updated.approvals, []);
  assert.throws(() => act("review", "first", "north", second, "pass", "seen"));
});

test("changes require new work, invalidate checks and send the finding back only to the worker", () => {
  const act = candidate();
  act("check", "first", rev, "pass", "suite passed");
  act("review", "first", "north", rev, "pass", "read");
  const rejected = act("review", "first", "west", rev, "fix", "Order of ties");
  assert.equal(rejected.phase, "changes");
  assert.match(assignment(team, rejected, "worker").brief, /Order of ties/u);
  assert.throws(() => act("submit", "first", "worker", rev));
  assert.throws(() => act("review", "first", "south", rev, "pass", "seen"));
  const card = act("submit", "first", "worker", second);
  assert.equal(card.check, "");
  assert.deepEqual(card.approvals, []);
  assert.doesNotMatch(assignment(team, card, "west").brief, /Order of ties/u);
  assert.throws(() => act("check", "first", rev, "pass", "wrong version"));
  assert.throws(() => act("review", "first", "north", rev, "pass", "wrong version"));
});

test("checks may finish last, failures block closure, and the author cannot sign a delivery", () => {
  const act = candidate();
  assert.throws(() => act("review", "first", "north", rev, "pass", " "));
  act("review", "first", "north", rev, "pass", "checked");
  assert.equal(act("review", "first", "west", rev, "pass", "read").phase, "review");
  assert.throws(() => act("finish", "first", "north", rev, "file", "cleared"));
  assert.equal(act("check", "first", rev, "pass", "green").phase, "verified");
  assert.equal(act("check", "first", rev, "fail", "red").phase, "review");
  assert.throws(() => act("finish", "first", "north", rev, "file", "cleared"));
  act("check", "first", rev, "pass", "rechecked");
  assert.throws(() => act("finish", "first", "worker", rev, "file", "cleared"));
  assert.throws(() => act("finish", "first", "north", rev, "file"));
  assert.throws(() => act("finish", "first", "north", second, "file", "cleared"));
  assert.equal(act("finish", "first", "north", rev, "file", "cleared").phase, "done");
  assert.throws(() => act("submit", "first", "worker", second));
});

test("moving only the base invalidates a previously verified receipt", () => {
  const act = candidate();
  act("check", "first", rev, "pass", "passed");
  act("review", "first", "north", rev, "pass", "read");
  assert.equal(act("review", "first", "west", rev, "pass", "read").phase, "verified");
  const moved = act("submit", "first", "worker", "d" + rev.slice(1));
  assert.equal(moved.phase, "review");
  assert.equal(moved.check, "");
  assert.deepEqual(moved.approvals, []);
  assert.throws(() => act("finish", "first", "north", rev, "file", "cleared"));
});

test("a hold skips queued work and blocks dispatch and acceptance until explicitly resumed", () => {
  const act = fixture();
  act("hold", "first", "Wait for the file");
  assert.equal(act("take", "worker").id, "later");
  assert.throws(() => act("take", "worker", "first"));
  assert.throws(() => act("resume", "first", ""));
  act("resume", "first", "File present");
  act("take", "worker", "first");
  const paused = act("hold", "first", "Owner request");
  assert.throws(() => assignment(team, paused, "worker"));
  assert.throws(() => act("submit", "first", "worker", rev));
  act("resume", "first", "Scope confirmed");
  act("submit", "first", "worker", rev);
  act("hold", "first", "Waiting for decision");
  assert.throws(() => act("review", "first", "west", rev, "pass", "seen"));
  assert.throws(() => act("check", "first", rev, "pass", "passed"));
});

test("task planning preserves the queue position and rejects impossible dates", () => {
  const act = fixture();
  assert.throws(() => act("plan", "first", "docs", "urgent"));
  assert.throws(() => act("plan", "first", "docs", "high", "2030-02-31T18:30Z"));
  act("plan", "first", "docs", "high", "2030-02-01T18:30Z");
  const task = act("take", "worker");
  assert.equal(task.stream, "docs");
  assert.equal(task.priority, "high");
  assert.equal(task.deadline, "2030-02-01T18:30Z");
});
