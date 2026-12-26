// Node's exit status alone does not reject skipped, todo or missing tests.
import { spawnSync } from "node:child_process";

const COUNTS = /^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$/gmu;
const BAD = ["fail", "cancelled", "skipped", "todo"] as const;
const MAX_OUTPUT = 16_777_216; // 16 MiB

function countsOf(output: string): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const [, name, value] of output.matchAll(COUNTS)) {
    if (name === undefined || value === undefined || counts.has(name)) {
      throw new Error("Invalid or repeated test count");
    }
    const count = Number(value);
    if (!Number.isSafeInteger(count)) throw new Error("Invalid test count");
    counts.set(name, count);
  }
  return counts;
}

export function assertTestCounts(output: string, minimum: number): void {
  if (!Number.isSafeInteger(minimum) || minimum <= 0) {
    throw new Error("A positive minimum test count is required");
  }
  const counts = countsOf(output);
  const total = counts.get("tests");
  if (
    total === undefined ||
    total < minimum ||
    counts.get("pass") !== total ||
    BAD.some((name) => counts.get(name) !== 0)
  ) {
    throw new Error(
      `Test result must contain at least ${minimum} tests, all passed without skips or todo`,
    );
  }
}

function main(): void {
  const [minimum, ...args] = process.argv.slice(2);
  const result = spawnSync(process.execPath, ["--test", "--test-reporter=tap", ...args], {
    encoding: "utf8",
    maxBuffer: MAX_OUTPUT,
  });
  if (result.error !== undefined) throw result.error;
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  if (result.signal !== null) throw new Error(`Test process terminated by ${result.signal}`);
  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
    return;
  }
  assertTestCounts(result.stdout, Number(minimum));
}

if (import.meta.main) main();
