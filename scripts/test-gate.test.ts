import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { assertTestCounts } from "./test-gate.ts";

const GATE = join(import.meta.dirname, "test-gate.ts");
const PASS = "# tests 2\n# pass 2\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n";

test("the count guard accepts only a complete successful summary", () => {
  assert.doesNotThrow(() => {
    assertTestCounts(PASS, 2);
  });
  for (const spoiled of [
    PASS.replace("# pass 2", "# pass 1"),
    PASS.replace("# fail 0", "# fail 1"),
    PASS.replace("# cancelled 0", "# cancelled 1"),
    PASS.replace("# skipped 0", "# skipped 1"),
    PASS.replace("# todo 0", "# todo 1"),
    PASS.replace("# todo 0", ""),
    PASS + "# tests 2\n",
  ]) {
    assert.throws(() => {
      assertTestCounts(spoiled, 2);
    }, Error);
  }
  assert.throws(() => {
    assertTestCounts(PASS, 3);
  }, /minimum|at least/u);
});

const CASES = [
  ["complete", 'test("first", () => {}); test("second", () => {});', 0],
  ["missing", 'test("first", () => {});', 1],
  ["skipped", 'test("first", () => {}); test.skip("second", () => {});', 1],
  ["todo", 'test("first", () => {}); test.todo("second");', 1],
  [
    "failed",
    'test("first", () => {}); test("second", () => { throw new Error("synthetic failure"); });',
    1,
  ],
] as const;

for (const [name, source, expected] of CASES) {
  test(`the real test gate distinguishes a ${name} run`, () => {
    const folder = mkdtempSync(join(tmpdir(), "test-gate-"));
    try {
      const file = join(folder, "fixture.mjs");
      writeFileSync(file, `import test from "node:test";\n${source}\n`);
      // This is an independent child run, not another registration in the parent test file.
      const child = spawnSync(process.execPath, [GATE, "2", file], {
        encoding: "utf8",
        env: { ...process.env, NODE_TEST_CONTEXT: undefined },
      });
      assert.equal(child.status, expected, child.stderr);
      assert.match(child.stdout, /^# tests [12]$/mu);
      if (name === "failed") assert.match(child.stdout, /^# fail 1$/mu);
      else if (expected !== 0)
        assert.match(child.stderr, /Test result must contain at least 2 tests/u);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
}
