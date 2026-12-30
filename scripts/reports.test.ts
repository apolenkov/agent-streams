import assert from "node:assert/strict";
import { test } from "node:test";

import { reports } from "../orchestrator/reports.ts";
import { read } from "./files.ts";

test("display reports keep only explicit values and empty lists", () => {
  const sample = read("examples/reports.json");
  assert.deepEqual(reports(sample), JSON.parse(sample));
  assert.deepEqual(reports("{}"), {
    quotas: [],
    sessions: [],
    alerts: [],
    inventory: [],
    ratings: [],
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
