import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "..", "..");
// Exercise the actual CLI boundary, including env's exit code when PATH is empty.
const failures = [
  ["invalid finding", "echo '[null]'", /Invalid Gitleaks report.*exit 0.*\.gitleaks\.toml/u],
  [
    "Git warning",
    "echo 'stderr is not empty' >&2; echo '[]'",
    /Git scan failed: stderr is not empty/u,
  ],
  ["not installed", "", /Gitleaks is not installed.*CONTRIBUTING\.md/u],
  ["broken config", "config", /Gitleaks failed.*exit [1-9]\d{0,2}.*\.gitleaks\.toml/u],
  ["signal", "kill -TERM $$", /SIGTERM.*\.gitleaks\.toml/u],
  ["empty findings", "echo '[]'; exit 126", /exit 126.*\.gitleaks\.toml/u],
  ["invalid JSON", "echo invalid", /Invalid Gitleaks report.*exit 0.*\.gitleaks\.toml/u],
  ["non-array", "echo '{}'", /Invalid Gitleaks report.*exit 0.*\.gitleaks\.toml/u],
  [
    "large report",
    `printf '[{"RuleID":"sample","StartLine":7,"Match":"%1100000s"}]' x; exit 1`,
    /RuleID: "sample" Line: 7/u,
  ],
  ["buffer overflow", "printf '%67108865s' x", /Gitleaks report is too large.*64 MiB/u],
] as const;

const executableMode = 0o755;
function prepareScanner(cwd: string, command: string): void {
  if (command === "config") writeFileSync(join(cwd, ".gitleaks.toml"), "rules = [raw-diagnostic");
  else if (command !== "")
    writeFileSync(join(cwd, "gitleaks"), `#!/bin/sh\necho raw-diagnostic >&2\n${command}\n`, {
      mode: executableMode,
    });
}

function scanOutput(cwd: string, command: string, clean = false): string {
  const config = command === "config";
  prepareScanner(cwd, command);
  const args = config
    ? ["stdin", "--config", ".gitleaks.toml"]
    : ["git", "--pre-commit", "--staged"];
  const result = spawnSync(
    process.execPath,
    [join(root, "scripts/scan-secrets.ts"), "staged", ...args],
    {
      cwd,
      encoding: "utf8",
      input: "",
      env: config ? process.env : { ...process.env, PATH: cwd },
    },
  );
  assert.equal(result.signal, null);
  if (clean) assert.equal(result.status, 0);
  else assert.ok(result.status !== null && result.status !== 0, "scan must reject the commit");
  return result.stdout + result.stderr;
}
for (const [name, command, reason] of failures) {
  test(`scan explains ${name}`, () => {
    const cwd = mkdtempSync(join(tmpdir(), "scan-failure-"));
    try {
      const output = scanOutput(cwd, command);
      assert.ok(!output.includes("raw-diagnostic"));
      assert.ok(reason.test(output), "missing safe failure reason");
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
}

test("a clean scan accepts an empty list without exposing diagnostics", () => {
  const cwd = mkdtempSync(join(tmpdir(), "clean-report-"));
  try {
    assert.equal(scanOutput(cwd, "echo '[]'", true), "");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
