import assert from "node:assert/strict";
import { test } from "node:test";

import { reports, tracker } from "../orchestrator/reports.ts";
import { read, readObject } from "./files.ts";

test("display reports keep only explicit values and empty lists", () => {
  const sample = read("examples/reports.json");
  assert.deepEqual(reports(sample), JSON.parse(sample));
  assert.deepEqual(reports("{}"), {
    quotas: [],
    sessions: [],
    alerts: [],
    inventory: [],
    ratings: [],
    archive: [],
  });
});

test("reject unknown fields and invalid metrics instead of embedding them in a snapshot", () => {
  const sample = { name: "Example", text: "Record" };
  for (const input of [
    null,
    [],
    { script: "arbitrary" },
    { quotas: [{ ...sample, used: -1 }] },
    { ratings: [{ ...sample, score: 1001 }] },
    { ratings: [{ ...sample, score: 1, raw: "hidden" }] },
    { sessions: [{ ...sample, command: "ignored" }] },
    { inventory: [null] },
    { alerts: 42 },
    { alerts: [{ text: "missing name" }] },
  ])
    assert.throws(() => reports(JSON.stringify(input)));
});

test("a tracker is a read-only projection and cannot set approvals or events", () => {
  const sample = readObject("examples/tracker.json");
  const source = tracker(JSON.stringify(sample));
  assert.deepEqual(source.events, []);
  assert.equal(JSON.stringify(source).includes('"approvals":[]'), true);
  const updated = "2026-01-08T12:00:00Z";
  const task = { id: "guide", title: "Check", phase: "active", updated };
  const author = { name: "Editor", family: "north", role: "worker" };
  for (const invalid of [
    { events: [] },
    { reviews: 0 },
    { tasks: [task, task] },
    { agents: [author, author] },
    { tasks: [{ ...task, id: "../../other" }] },
    { tasks: [{ ...task, phase: "approved" }] },
    { tasks: [{ ...task, approvals: ["Editor"] }] },
    { agents: [{ ...author, client: "text" }] },
    { updated: "2026-02-30T12:00:00Z" },
  ])
    assert.throws(() => tracker(JSON.stringify({ ...sample, ...invalid })));
});

test("strict report shapes reject unsupported fields, invalid clocks and ambiguous values", () => {
  const sample = { name: "Item", text: "Inspect" };
  for (const invalid of [
    { archive: [sample] },
    { archive: [{ ...sample, updated: "now" }] },
    { ratings: [{ ...sample, score: 10, archived: "false" }] },
    { ratings: [{ ...sample, score: 10, debts: [false] }] },
    { inventory: [{ ...sample, state: "delete" }] },
    { sessions: [{ ...sample, state: "active", command: "extra" }] },
    { sessions: [{ ...sample, resource: "" }] },
    { alerts: [{ ...sample, constructor: "unknown" }] },
  ])
    assert.throws(() => reports(JSON.stringify(invalid)));
  assert.throws(() => reports('{"archive":[],"__proto__":{}}'));
});
