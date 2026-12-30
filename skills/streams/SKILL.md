---
name: streams
description: "Coordinate parallel work, resume a paused task, delegate a bounded change, or verify a release with independent review and evidence. Use when ownership or a handoff matters."
metadata:
  version: "1.2.0"
---

# Working in streams

A stream keeps related tasks under one accountable lead. Start with the existing task record. If there is none, copy the [stream template](templates/stream.md) into a private workspace outside this skill. A tracker with the same fields works too.

## Start or resume

1. Read the [rules](rules.md), the current request, project instructions and relevant task record. Check for a pause, a changed goal or work already in progress. Respect the latest authorized scope.
2. Confirm the result the requester should be able to observe and how to test it. Record the next action and who owns it. Separate unrelated work.
3. On resuming, compare the recorded revision, live changes and outstanding assignments with the actual workspace. Preserve other people's changes. Reconcile differences before writing or starting a duplicate job.

## Run the task

- **Lead** — follow the task through verification and delivery. Use the [roles guide](roles.md) to split work only where it helps. Give each worker a [brief](templates/brief.md) with an explicit boundary.
- **Worker** — stay within the brief. Return the change, its exact revision, checks and any missing evidence. Return control when the assignment ends.
- **Reviewer** — inspect the candidate independently against the criteria. Fill in a [receipt](templates/receipt.md) for that version.
- **Coordinator** — when streams share resources, resolve competing claims before work starts. Check blocked tasks at their recorded resume events.

Update the record when ownership, scope or evidence changes. Report the observed result first, then the evidence and anything still open. If a problem recurs, use the [retro template](templates/retro.md) to test a correction before changing shared instructions.

## Optional automation

The skill installs no scripts or timers. You can run the entire workflow with a task record and the templates. If you also have the full repository, see `docs/runtime.md` there for the local CLI. Use one source of task state. Keep personal settings, live records and review evidence outside the installed skill.
