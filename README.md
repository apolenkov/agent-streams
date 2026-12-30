# Agent streams

Coordinate work from assignment to delivery. Give each task one accountable lead, review the exact change independently and keep the proof with the task.

- **Use the [skill](skills/streams/SKILL.md) by itself.** Copy seven Markdown files into a compatible client. Keep your existing task tracker.
- **Run the [local orchestrator](docs/runtime.md)** when several workers need a shared queue. The optional CLI tracks assignments, holds, test results and review decisions. The dashboard shows the queue, roles, reviews, cleanup and activity on your computer.

```text
                                  +-> checks -----------+
queue -> assignment -> revision ->|                     |-> verified -> delivery -> cleanup -> done
                                  +-> independent review+
                                              |
                                           changes -> new revision
```

A worker can prepare a change. Only an authorized operator can release it.
Read the [roles](skills/streams/roles.md) and [handoff rules](skills/streams/rules.md#two-machines-one-stream) before delegating.

## Example workflow

![An example team assigning topics, reviewing a change and confirming delivery](docs/gif/overview.gif)

The [interactive diagram](https://apolenkov.github.io/agent-streams/scheme/live.html) illustrates one team's [review policy and schedule](docs/orchestration.md). You can adopt a different policy while keeping independent acceptance.

## What you need

Use any client that supports a skill folder, or read the instructions directly. The skill installs no scripts or timers. The optional CLI runs on macOS or Linux with Node.js 24.2 or newer and Git. It uses the built-in SQLite module. There are no runtime packages or hosted services to configure.

## Install

```sh
git clone --depth 1 https://github.com/apolenkov/agent-streams
mkdir -p ~/.claude/skills/streams
cp -R agent-streams/skills/streams/. ~/.claude/skills/streams/
```

This example uses the Claude Code skill directory. For another client use its skill directory instead. If an existing folder belongs to a different installer, leave it in place and test in a separate profile first.

Only the skill is installed. Keep the clone for the optional [CLI and dashboard](docs/runtime.md). To update a manually installed copy, back it up, repeat the installation from an empty directory and confirm the installed version against the [changelog](CHANGELOG.md). A rollback restores your backup, including any local customizations.

```sh
grep '^  version:' ~/.claude/skills/streams/SKILL.md
```

## Try one task

1. Use the [stream template](skills/streams/templates/stream.md) or your tracker. Identify the outcome, permitted files and a check a reviewer can repeat.
2. Give a worker a [brief](skills/streams/templates/brief.md). Keep credentials and unrelated history out of it.
3. Once the exact revision is available, run the checks and get independent [review](skills/streams/templates/receipt.md). A changed revision needs new evidence.
4. Verify delivery, clean up temporary work you own and close the record with proof. Record recurring problems with the [retro template](skills/streams/templates/retro.md).

For an executable example that needs no model account, follow the [offline walkthrough](docs/runtime.md#offline-walkthrough).

## Files

The skill, the part you install:

- [SKILL.md](skills/streams/SKILL.md) — roles and startup.
- [rules.md](skills/streams/rules.md) — how the work runs.
- [roles.md](skills/streams/roles.md) — which model for which role.
- [templates/stream.md](skills/streams/templates/stream.md) — the stream file.
- [templates/brief.md](skills/streams/templates/brief.md) — an assignment for an agent.
- [templates/receipt.md](skills/streams/templates/receipt.md) — a review receipt.
- [templates/retro.md](skills/streams/templates/retro.md) — retro and actions.

The rest of the repository:

- [orchestrator/](orchestrator/cli.ts), [integrations/](integrations/handoff.ts) and [dashboard/](dashboard/index.html) — the optional local runtime. The checked-in dashboard has no private state.
- [scheme/](scheme/live.html) — the live diagram; the root `live.html` only redirects to it from the old address.
- `scripts/` — checks for the skill and the diagram (see the setup below).
- [standards/](standards/README.md) — a copy of the shared code standard; it is not edited here.
- [SECURITY.md](SECURITY.md) — how to report a vulnerability.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community standards and private reporting.
- [AGENTS.md](AGENTS.md) — for the agent that edits this repository.
- [CONTRIBUTING.md](CONTRIBUTING.md) — local checks and the required secret scanner.
- Contributors: see [orchestration](docs/orchestration.md) for cross-family review and exact-version receipts; run `npm test` before opening a PR.

### Run the checks

The packages are for the checks only. Install these tools before installing the repository dependencies:

- [Node.js](https://nodejs.org/en/download) 24.2 or newer (with npm) and
  [Gitleaks 8.30.1](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1).
  - macOS: `brew install node gitleaks`. If Gitleaks is not 8.30.1, use the matching release archive
    and verify its checksum ([CONTRIBUTING.md](CONTRIBUTING.md)).
  - Linux: download a supported Node.js binary for your architecture and the Gitleaks 8.30.1 archive
    from their official pages; verify the published checksums (SHA-256 for Gitleaks), extract them and put
    Node's `bin/` folder and the `gitleaks` executable on `PATH`.
- [Google Chrome](https://www.google.com/chrome/) for browser checks:
  - macOS: `brew install --cask google-chrome`.
  - Linux: download the package for your distribution and install it with its package manager.

Check the Node and Gitleaks versions against the requirements above:

```sh
node --version
npm --version
gitleaks version
```

Check Chrome with `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --version` on macOS or
`google-chrome --version` on Linux. With an existing Chromium instead, check its `--version` and set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its full path for browser checks.

From the folder containing the clone (skip `cd` if you are already inside it):

```sh
cd agent-streams
npm ci && npm test
npm run test:browser
```

Local verification scripts (run after `npm ci`):

- `npm test` — all static checks and unit tests; run this before opening a PR.
- `npm run typecheck` — TypeScript checks.
- `npm run lint` — ESLint checks.
- `npm run format` — Prettier formatting check (does not edit files).
- `npm run standards:verify` — verify the shared standards checksum.

`npm run test:browser` checks the live page in Chrome.
For a different Chromium executable, run `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/path/to/chromium npm run test:browser`.
Both test commands require a complete passing result.

## License

[MIT](LICENSE)
