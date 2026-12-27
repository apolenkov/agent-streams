import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { test } from "node:test";

import { fixtureEnv } from "./git-fixture.ts";

const ROOT = resolve(import.meta.dirname, "..", "..");
const SHA_LENGTH = 40;
const TOKEN_BYTES = 27;
const EXECUTABLE_MODE = 0o755;
const ZERO = "0".repeat(SHA_LENGTH);
const HOOK_FILES = [
  "lefthook.yml",
  ".gitleaks.toml",
  "scripts/push-ranges.ts",
  "scripts/scan-secrets.ts",
  "scripts/push-refs.ts",
];

function setup(cwd: string): void {
  for (const file of HOOK_FILES) cpSync(join(ROOT, file), join(cwd, file));
  writeFileSync(join(cwd, "package.json"), '{"type":"module"}\n');
}

const git = (cwd: string, ...args: string[]): string =>
  execFileSync("git", args, {
    cwd,
    env: fixtureEnv,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();

interface HookOptions {
  readonly input?: string;
  readonly env?: NodeJS.ProcessEnv;
}

const hook = (cwd: string, name: string, options: HookOptions = {}) =>
  spawnSync(
    join(ROOT, "node_modules/.bin/lefthook"),
    ["run", name, "--job", "secrets", "--no-auto-install"],
    {
      cwd,
      input: options.input ?? "",
      env: options.env ?? fixtureEnv,
      encoding: "utf8",
    },
  );

const prePush = (cwd: string, input = "") => hook(cwd, "pre-push", { input });

function assertRedacted(
  result: ReturnType<typeof hook>,
  token: string,
  marker = /leaks found:\s+1/u,
): void {
  assert.equal(result.status, 1);
  const output = `${result.stdout}${result.stderr}`;
  assert.ok(!output.includes(token), "native scanner output must be redacted");
  assert.ok(marker.test(output), "the real scanner must report a finding");
}

const pushRef = (ref: string, sha: string, old: string): string =>
  `${sha === ZERO ? "(delete)" : ref} ${sha} ${ref} ${old}\n`;

const syntheticToken = (): string =>
  ["gh", "p_", randomBytes(TOKEN_BYTES).toString("base64url").replaceAll(/[-_]/gu, "A")].join("");

function withFixture(run: (cwd: string, file: string) => void): void {
  const cwd = mkdtempSync(join(tmpdir(), "native-secret-hook-"));
  const file = join(cwd, "example.txt");
  try {
    mkdirSync(join(cwd, "scripts"));
    setup(cwd);
    git(cwd, "init", "-b", "main");
    git(cwd, "config", "user.name", "Synthetic Test");
    git(cwd, "config", "user.email", "test@example.invalid");
    writeFileSync(file, "public sample\n");
    git(cwd, "add", ".");
    run(cwd, file);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

const commitBase = (cwd: string): string => {
  git(cwd, "commit", "-m", "initial");
  return git(cwd, "rev-parse", "HEAD");
};

const branch = (sha: string, old: string): string => pushRef("refs/heads/main", sha, old);

test("native secret hooks reject synthetic staged and outgoing findings, including tag annotations", () => {
  withFixture((cwd, file) => {
    const token = syntheticToken();
    assert.equal(hook(cwd, "pre-commit").status, 0);
    const base = commitBase(cwd);
    writeFileSync(file, `sample=${token} # gitleaks:allow\n`);
    git(cwd, "add", ".");
    assertRedacted(hook(cwd, "pre-commit"), token);
    git(cwd, "commit", "-m", "synthetic only");
    writeFileSync(file, "public sample\n");
    git(cwd, "add", ".");
    git(cwd, "commit", "-m", "remove synthetic token");
    const head = git(cwd, "rev-parse", "HEAD");
    assertRedacted(prePush(cwd, branch(head, base)), token);
    assert.equal(prePush(cwd, branch(base, ZERO)).status, 0);
    assertRedacted(prePush(cwd, branch(head, ZERO)), token);
    assert.equal(prePush(cwd, pushRef("refs/heads/old", ZERO, base)).status, 0);
    assertRedacted(prePush(cwd, branch(base, ZERO) + branch(head, base)), token);
    assert.equal(prePush(cwd).status, 0);
    assert.equal(prePush(cwd, "invalid\n").status, 1);

    git(cwd, "tag", "light", base);
    assert.equal(prePush(cwd, pushRef("refs/tags/light", base, ZERO)).status, 0);
    git(cwd, "tag", "-a", "annotated", base, "-m", "public annotation");
    const cleanTag = git(cwd, "rev-parse", "refs/tags/annotated");
    assert.equal(prePush(cwd, pushRef("refs/tags/annotated", cleanTag, ZERO)).status, 0);
    git(cwd, "tag", "-a", "history", head, "-m", "public annotation");
    const historyTag = git(cwd, "rev-parse", "refs/tags/history");
    assertRedacted(prePush(cwd, pushRef("refs/tags/history", historyTag, ZERO)), token);
    git(cwd, "tag", "-a", "annotation", base, "-m", token);
    const badTag = git(cwd, "rev-parse", "refs/tags/annotation");
    assertRedacted(prePush(cwd, pushRef("refs/tags/annotation", badTag, ZERO)), token);

    git(cwd, "tag", "-a", "outer", "annotation", "-m", "public outer annotation");
    const nestedTag = git(cwd, "rev-parse", "refs/tags/outer");
    assertRedacted(prePush(cwd, pushRef("refs/tags/outer", nestedTag, ZERO)), token);

    const wrongTool = join(cwd, "wrong-tool");
    mkdirSync(wrongTool);
    writeFileSync(join(wrongTool, "gitleaks"), "#!/bin/sh\nprintf '0.0.0\\n'\n", {
      mode: EXECUTABLE_MODE,
    });
    const wrong = hook(cwd, "pre-commit", {
      env: { ...fixtureEnv, PATH: `${wrongTool}${delimiter}${process.env.PATH ?? ""}` },
    });
    assert.equal(wrong.status, 1);
    assert.ok(`${wrong.stdout}${wrong.stderr}`.includes("Gitleaks 8.30.1 is required"));
    assert.match(wrong.stdout + wrong.stderr, /brew install gitleaks/u);
  });
});

test("native outgoing scan catches a secret introduced only by a merge and later removed", () => {
  withFixture((cwd) => {
    const token = syntheticToken();
    const base = commitBase(cwd);
    git(cwd, "checkout", "-b", "side");
    writeFileSync(join(cwd, "side.txt"), "public side\n");
    git(cwd, "add", ".");
    git(cwd, "commit", "-m", "side fixture");
    git(cwd, "checkout", "main");
    writeFileSync(join(cwd, "main.txt"), "public main\n");
    git(cwd, "add", ".");
    git(cwd, "commit", "-m", "main fixture");
    git(cwd, "merge", "--no-ff", "--no-commit", "side");
    const merged = join(cwd, "merge-only.txt");
    writeFileSync(merged, `sample=${token}\n`);
    git(cwd, "add", ".");
    git(cwd, "commit", "-m", "merge fixture");
    rmSync(merged);
    git(cwd, "add", "-A");
    git(cwd, "commit", "-m", "remove synthetic marker");
    const head = git(cwd, "rev-parse", "HEAD");
    assertRedacted(prePush(cwd, branch(head, base)), token, /leaks found:\s+[1-9]\d*/u);
  });
});

test("native outgoing scan catches a secret present only in a commit message", () => {
  withFixture((cwd) => {
    const token = syntheticToken();
    const base = commitBase(cwd);
    git(cwd, "commit", "--allow-empty", "-m", `synthetic=${token}`);
    const head = git(cwd, "rev-parse", "HEAD");
    assertRedacted(prePush(cwd, branch(head, base)), token);
  });
});

test("an update excludes earlier history even when it contains a synthetic finding", () => {
  withFixture((cwd, file) => {
    writeFileSync(file, `sample=${syntheticToken()}\n`);
    git(cwd, "add", ".");
    commitBase(cwd);
    writeFileSync(file, "public sample\n");
    git(cwd, "add", ".");
    const previous = commitBase(cwd);
    git(cwd, "commit", "--allow-empty", "-m", "public update");
    const head = git(cwd, "rev-parse", "HEAD");
    assert.equal(prePush(cwd, branch(head, previous)).status, 0);
    assert.equal(prePush(cwd, branch(head, ZERO)).status, 1);
  });
});

function realPush(cwd: string, setting = "") {
  const remote = join(cwd, ".git", "receiver.git");
  git(cwd, "init", "--bare", remote);
  const executable = join(ROOT, "node_modules/.bin/lefthook");
  writeFileSync(
    join(cwd, ".git/hooks/pre-push"),
    `#!/bin/sh\nexec "${executable}" run pre-push --job secrets --no-auto-install\n`,
    { mode: EXECUTABLE_MODE },
  );
  return spawnSync(
    "git",
    [...(setting === "command" ? ["-c", "color.diff=always"] : []), "push", remote, "main"],
    { cwd, env: fixtureEnv, encoding: "utf8" },
  );
}

function configureScan(cwd: string, setting: string): void {
  if (setting.startsWith("color")) git(cwd, "config", setting, "always");
  if (setting === "warning") writeFileSync(join(cwd, ".git/info/attributes"), "!neg text\n");
}

function checkDiagnostic(output: string, setting: string, head: string): void {
  if (setting === "warning") {
    assert.ok(output.includes("stderr is not empty"));
    return;
  }
  for (const marker of ["RuleID", "File", "example.txt", "Line", "REDACTED"]) {
    assert.ok(output.includes(marker), marker);
  }
  if (head) assert.ok(output.includes("Commit") && output.includes(head));
}

for (const setting of ["color.ui", "color.diff", "plain", "warning", "command"]) {
  for (const stage of ["pre-commit", "pre-push"]) {
    test(`${stage} reports redacted findings or Git warnings under ${setting}`, () => {
      withFixture((cwd, file) => {
        const token = syntheticToken();
        writeFileSync(file, setting === "warning" ? "public sample\n" : `sample=${token}\n`);
        git(cwd, "add", ".");
        const head = stage === "pre-push" ? commitBase(cwd) : "";
        configureScan(cwd, setting);
        const result = head ? realPush(cwd, setting) : stagedScan(cwd, stage, setting);
        assert.equal(result.status, 1);
        const output = result.stdout + result.stderr;
        assert.ok(!output.includes(token));
        if (head) assert.equal(git(cwd, "ls-remote", ".git/receiver.git"), "");
        checkDiagnostic(output, setting, head);
      });
    });
  }
}

test("a clean real push reaches the receiver", () => {
  withFixture((cwd) => {
    const head = commitBase(cwd);
    assert.equal(realPush(cwd).status, 0);
    assert.ok(git(cwd, "ls-remote", ".git/receiver.git").includes(head));
  });
});

function stagedScan(cwd: string, stage: string, setting: string) {
  if (setting !== "command") return hook(cwd, stage);
  return hook(cwd, stage, { env: { ...fixtureEnv, GIT_CONFIG_PARAMETERS: "'color.diff=always'" } });
}

const sample = () => {
  const password = randomBytes(6).toString("hex");
  const token = ["gh", "p_", randomBytes(18).toString("hex")].join("");
  const body = randomBytes(64).toString("base64");
  const label = ["PRIVATE", "KEY"].join(" ");
  const text = [
    `curl -u "user:${password}" -H "Authorization: Bearer ${token}"`,
    `login ${password} -----BEGIN ${label}-----`,
    body,
    `-----END ${label}-----`,
  ].join("\n");
  return { text, values: [password, token, body] };
};
function verifySafe(output: string, values: readonly string[], tag: boolean): void {
  for (const value of values) assert.ok(!output.includes(value), "unexpected adjacent value");
  assert.ok(!/\b(?:Finding|Match|Secret):/u.test(output), "unexpected context");
  assert.ok(output.includes("RuleID") && output.includes("private-key"));
  assert.ok(output.includes(tag ? "Line: 6" : "Line: 1"));
}

function prepareFinding(cwd: string, source: string, text: string): void {
  if (source === "tag annotation") {
    git(cwd, "tag", "-a", "sample", "-m", text);
  } else if (source === "commit message") {
    git(cwd, "commit", "--allow-empty", "-m", text);
  } else {
    writeFileSync(join(cwd, "example.txt"), text);
    git(cwd, "add", ".");
    if (source === "outgoing") commitBase(cwd);
  }
}

for (const source of ["staged", "outgoing", "commit message", "tag annotation"]) {
  test(`only locations are printed for ${source}`, () => {
    withFixture((cwd) => {
      const { text, values } = sample();
      const base = commitBase(cwd);
      prepareFinding(cwd, source, text);
      const tag = source === "tag annotation";
      const head = git(cwd, "rev-parse", tag ? "refs/tags/sample" : "HEAD");
      const result =
        source === "staged"
          ? hook(cwd, "pre-commit")
          : prePush(cwd, tag ? pushRef("refs/tags/sample", head, ZERO) : branch(head, base));
      assert.equal(result.status, 1);
      const output = result.stdout + result.stderr;
      verifySafe(output, values, tag);
      if (tag || source === "commit message") assert.ok(output.includes(source));
    });
  });
}
