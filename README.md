# Agent streams

![Four frames: many jobs at once, none lost (done, in progress, needs you); one topic, one window, one lead session; acceptance by another agent and two independent reviews before each product merge; visible completion (task card closed, branches cleaned up, review receipts filed, stream retro recorded)](docs/gif/overview.gif)

The animation shows the product workflow; process tasks follow the separate path below.

A Claude Code skill for running several jobs without losing track of them. Each topic has its own window,
lead session and state file. The lead drives its tasks to completion; the author never accepts their own work.

## How it works

```text
                Owner: goal, priorities
                           |
                      Dispatcher
                           |
           +---------------+---------------+
           |               |               |
        Stream A         Stream B         Stream C
      lead session
           |
      plan -> work
           |
      independent acceptance
           |
      new screen: owner approves on the test stand
           |
      two independent reviews
           |
      one full run -> merge -> close with proof -> cleanup
```

Rules, skills and scripts: one model writes → another reviews → Dispatcher merges.

Replied ≠ done: a release, file or frame link proves completion. Every pause names the event that ends it.

Daily retro: facts → up to three mistakes → fix → lesson in skill or instruction → message to streams → check on the next task.

[Two machines, one stream](skills/streams/rules.md#two-machines-one-stream) explains how this computer and a cloud agent share work through a labeled issue.

[Role architecture and repository quality](docs/orchestration.md) shows the coordination roles, independent reviews and a 1000-point readiness rubric.

The [live diagram](https://apolenkov.github.io/agent-streams/scheme/live.html) shows the path of a task step by step and opens on a phone too. On it the lead session is called Lead, the workers Agent swarm and Worker, the scheduled check Scheduler.

## What you need

- Claude Code.
- git.
- Any terminal with windows or tabs: a terminal multiplexer or a plain terminal app.
- A task board, any kind: a tracker or a `tasks.md` file.
- For product merges: two reviews. One by a strong model that didn't write the code, the other by an agent on a model from another vendor.

The skill installs no scripts or timers. The dispatcher does the hourly check by hand.

An optional external script checks each stream hourly without a model and alerts the dispatcher only if work deviates from the plan. You supply that script yourself.

Repository scripts serve only the diagram page and checks.

## Install

```sh
git clone --depth 1 https://github.com/apolenkov/agent-streams
mkdir -p ~/.claude/skills/streams
cp -R agent-streams/skills/streams/. ~/.claude/skills/streams/
```

Only the skill is installed: `SKILL.md`, `rules.md`, `roles.md` and `templates/`. The diagram page and the checks stay in the clone, and you can delete it.

Check the installed version (the skill — not the clone):

```sh
grep '^  version:' ~/.claude/skills/streams/SKILL.md
```

Compare it with the latest entry in [CHANGELOG.md](CHANGELOG.md). If the command prints nothing, your installed skill predates the version field.

To update, run the Install commands above in an empty folder, then check the installed version again. If you once cloned the whole repository into `~/.claude/skills/streams`, move that folder away first: after a `git pull` there the skill is no longer in its root.

## First run in 10 minutes

Start with one stream. You act as Dispatcher and Watchdog.

1. Pick a repository and one topic, for example payments.
2. Create a folder for working files outside the repository:

   ```sh
   mkdir -p ~/streams
   ```

3. Copy the installed stream template to a file named after your topic:

   ```sh
   cp ~/.claude/skills/streams/templates/stream.md ~/streams/payments.md
   ```

   Fill in the goal, two or three tasks and a deadline.

4. Open a window in the repository and run `claude`.
5. Tell the lead: “You are the lead session of this stream. Read the streams skill and
   ~/streams/payments.md, and drive it to completion.” For another topic, use the filename from step 3.
6. Set the `/goal`: what must be ready and what proves it.
7. For product work, after independent acceptance, open two fresh review windows:
   - A strong model that did not write the code (for example `claude --model opus`).
   - A model from another vendor that did not write the code.

   Give both the text of `~/.claude/skills/streams/templates/brief.md` and
   `~/.claude/skills/streams/templates/receipt.md`. The templates remain installed after deleting
   the clone; the other model has no skill. For a new screen, have sign-in, permissions, data and sending reviewed before showing it on the test stand.
   After the owner agrees to the shown version and both reviews PASS, run the full suite once on the same commit. If the screen changes, get fresh agreement before running again. Merge only if green and main is still up to date.

Expect a task plan, a branch, check output, two scored receipts, a merge and cleanup. The stream starts in
about 10 minutes; task duration varies.

Once one stream runs smoothly, add a second, then a dispatcher.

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
