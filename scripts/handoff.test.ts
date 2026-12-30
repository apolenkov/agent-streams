import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { handoff, runLocal } from "../integrations/handoff.ts";

const brief = "--help\n'quoted' \"value\" $HOME $(echo ignored) & | ;";

/** This test file runs in its own process. No lookup can fall back to a real client. */
function withClient(client: string, script: string, action: (folder: string) => void): void {
  const folder = mkdtempSync(join(tmpdir(), "handoff-"));
  const env = process.env;
  try {
    process.env = { PATH: folder, HOME: folder };
    writeFileSync(join(folder, client), `#!/bin/sh\n${script}\n`, { mode: 0o700 });
    action(folder);
  } finally {
    process.env = env;
    rmSync(folder, { recursive: true, force: true });
  }
}

for (const [client, args] of [
  ["codex", ["exec", "-"]],
  ["opencode", ["run"]],
] as const) {
  test(`${client} receives exactly the preview arguments and literal input`, () => {
    withClient(client, 'echo called > "$HOME/marker"; printf "%s\\n" "$@"; /bin/cat', (folder) => {
      const plan = handoff(client, brief);
      assert.deepEqual(JSON.parse(plan), { command: client, args, stdin: brief });
      const marker = join(folder, "marker");
      assert.equal(existsSync(marker), false);
      assert.equal(runLocal(client, brief), [...args, brief].join("\n"));
      assert.equal(existsSync(marker), true);
    });
  });
}

test("client failures never echo diagnostics or a partial response", () => {
  withClient("codex", "echo partial; echo diagnostic >&2; exit 1", () => {
    assert.throws(() => runLocal("codex", brief), {
      message: "codex failed. Check the client and workspace before retrying.",
    });
  });
});

test("a GitHub draft asks for review and keeps Markdown in a literal block", () => {
  withClient("gh", "exit 1", () => {
    const draft = handoff("github", "# heading\r\n\r@team\n```");
    assert.match(draft, /Before posting, verify the destination, permissions/u);
    assert.ok(draft.endsWith("    # heading\n    \n    @team\n    ```"));
    assert.equal(handoff("text", brief), brief);
  });
});

test("reject unrecognized clients, local execution of drafts and blank assignments", () => {
  withClient("opencode", "exit 1", () => {
    for (const client of ["codex --help", "constructor", "sh", "text", "github"]) {
      assert.throws(() => runLocal(client, brief), /Choose codex or /u);
    }
    assert.throws(() => handoff("shell", brief), /Choose codex or /u);
    assert.throws(() => handoff("github", " "), /brief is required/u);
    assert.throws(() => runLocal("opencode", "\n"), /brief is required/u);
  });
});
