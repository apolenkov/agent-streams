# Local orchestrator

The [skill](../skills/streams/SKILL.md) works without this CLI. Use the CLI when a team needs one local queue with explicit claims, versioned reviews and evidence. It never schedules work, sends an issue, merges a branch or deploys anything on its own.

## Offline walkthrough

From a clean clone on macOS or Linux with Git and Node.js 24.2 or newer, run these commands in one shell. They use a temporary queue, the current commit and fictional evidence. No package installation, client account or network is needed.

```sh
export STREAMS_HOME="$(mktemp -d)"
cli="$PWD/orchestrator/cli.ts"
node "$cli" init < examples/team.json
node "$cli" add guide "Check the guide" "The install links resolve"
node "$cli" plan guide documentation high
node "$cli" take builder
node "$cli" brief guide builder
revision="$(node "$cli" snapshot HEAD)"
node "$cli" submit guide builder "$revision"
node "$cli" brief guide reader
node "$cli" check guide "$revision" pass "Example check report"
node "$cli" review guide reader "$revision" pass "Example review 970/1000"
node "$cli" finish guide reader "$revision" "Example delivery" "No temporary changes"
node "$cli" show guide
node "$cli" board
```

The record ends in `done`. Open the final file URL locally. Run `board` again and reload to see later changes. `list` shows all tasks and `show ID` includes past evidence. To keep a queue, save its directory path and export the same `STREAMS_HOME` next time. Do not initialize it twice.

## Set team policy

For real work create a new directory with mode `0700` outside any Git checkout. Copy [team.json](../examples/team.json) outside Git, choose identities and run `node "$cli" init < path/to/team.json`. Team settings are fixed per queue. There is no default model or permission to transmit information.

- Give every agent a unique lowercase name, actual model family, role (`worker` or `reviewer`) and client (`text`, `github`, `codex` or `opencode`). Use lowercase letters, numbers and hyphens, starting with a letter. Several agents can belong to one family.
- Set `reviews` to the required number of distinct reviewer families. At least one is required. Include every contributor when submitting. A coauthor or any member of an author's family cannot approve.
- The queue is a local operator's record. It validates declared identities and transitions. It does not authenticate the person typing a command, attest the actual model or establish that an evidence reference is true. The operator must verify these independently. Never give untrusted agents write access to the queue.

## Work on a real change

Run `node "$cli" help` for the argument order. Enter one-line task data and sanitized references. Other users of a shared computer may see command arguments.

1. `add ID TITLE CRITERIA` records a goal and testable scope. Use `plan ID STREAM PRIORITY [DEADLINE]` for grouping, priority and an optional UTC minute such as `2030-01-15T12:30Z`. `take WORKER` claims the first available task in insertion order. Specify an ID to select it explicitly. Competing claims run in separate SQLite transactions.
2. `hold ID CONDITION` blocks transitions and new dispatch. Stop any running worker separately. `resume ID EVIDENCE` requires confirmation that the condition was met. Neither command terminates a process.
3. Preview `brief ID AGENT` before handoff. A text client prints the assignment. A GitHub client produces a local Markdown draft for a human to check. Codex and OpenCode clients preview an argument list and standard input. Only `run ID AGENT` invokes an installed client, using the current directory, its normal permissions, environment and provider. This may send data or incur costs. Check the client, scope and destination first. Client output never counts as approval.
4. In the clean candidate checkout, use `snapshot BASE` with the intended base reference. The result is the full Git base, head and tree in `base..head:tree` form. Run `submit ID WORKER REV [OTHER-AUTHOR ...]`. Keep authorization, branch isolation and repository checks in force. Do not use the same identity to review a change you authored.
5. Checks and review may proceed in either order. In a trusted npm project, `test ID BASE` runs `npm test` and checks that the clean revision still matches. For a different suite, run it yourself and record `check ID REV pass|fail PROOF`. A failure blocks verification. Record each independent `review ID REVIEWER REV pass|fix PROOF`. A fix sends the task back to its worker. Submit a new revision after any base or content change. It clears previous checks and approvals.
6. `verified` requires both passing checks and independent approval. Before release compare the live base and candidate to the receipt again. Obtain all required approvals. After authorized delivery and cleanup, an approving reviewer checks the actual outcome. Record `finish ID REVIEWER REV DELIVERY CLEANUP`. Preserve evidence outside temporary folders.

## Dashboard and recovery

The five tabs are **Overview**, **Diagram and roles**, **Scores**, **Cleanup** and **Journal**. Queue data is local. Review scores appear only when supplied in the evidence. Cleanup records do not scan or remove files. Browser notes stay in local browser storage, which may be unavailable or separate for different file URLs. Check the confirmation and keep important decisions in your tracker.

A local collector can supply display-only reports. Run `node "$cli" board --reports < examples/reports.json` with the [sample format](../examples/reports.json). Each list is optional. Quota usage is a percentage. Repository assessments use a 1000-point scale. Entries are plain text. Restrict input to authorized, sanitized fields. A refresh without reports removes the previous report values. No collector or agent is started by this command.

### Connect an existing tracker

Keep the current tracker as the only place to claim and accept work. With a private directory and a prepared, display-only export, you can skip queue setup entirely.

```sh
export STREAMS_HOME="$(mktemp -d)"
node orchestrator/cli.ts board --source < examples/tracker.json
```

The [tracker export](../examples/tracker.json) includes the observation time in UTC, a required review count, tasks with unique IDs and optional agent roles. It accepts the same optional lists as the [reports example](../examples/reports.json). Task phases describe the source's status. They cannot create a local approval, command or release. The two export modes use separate directories and never share task records. Use a dedicated private directory for each independent deployment.

| List                  | What the collector can include                                                                                            |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `sessions`            | State, observation time, task and shared resource. Only active assignments to the same resource count as overlaps.        |
| `inventory`           | Project, linked task, warning and status. The view flags missing links and task discrepancies. It cannot remove anything. |
| `ratings`             | Dated assessments, build result, remaining work and archive flag. Undated entries have no trend.                          |
| `archive`             | Dated requests, answers, deadlines, task references and evidence as plain text.                                           |
| `quotas` and `alerts` | Usage percentages and display messages.                                                                                   |

Feed the same command again from your existing collector to update the file. The idle overview checks the local file once per minute. A draft, a focused control or a detail tab defers automatic reload. The displayed time comes from the source. After ten minutes the view marks it stale. Keep local exports off public servers. This command starts no listener and runs no commands from the input.

### Delivery and updates

The standalone export has no receiver. An existing local host can expose its own trusted `DOOR.ready()` and asynchronous `DOOR.send(text)` before each page loads. Only then does that page offer **Send**. The receiver confirms delivery with true or a nonempty receipt ID. A failed or missing acknowledgement leaves the draft intact. The offline pages allow no external connections. Do not put connection settings in the repository or in an exported snapshot.

Keep the generated folder private. A snapshot includes task descriptions and evidence. It has no model credentials, network service or automatic connection to a workstation. Regenerating a snapshot replaces only its data file. A change to the UI creates a separate versioned folder. Tampered UI files block the refresh.

Before updating, stop writers, keep the previous checkout and copy the private queue directory to a protected backup outside Git. Test the new checkout against a copy first. Confirm `list`, the last receipt, the dashboard tabs and a synthetic handoff. If checks fail, use the prior checkout and original directory. Preserve any newer work separately before reconciling changes.
