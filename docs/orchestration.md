# Role architecture and repository quality

## Who owns what

```text
                         Owner
                           |
                       Dispatcher
                           |
         +-----------------+-----------------+
         |                 |                 |
     Operations       Architecture      Stream leads
       deputy            deputy          (one/topic)
         |                 |                 |
     queue, cleanup   design, review     local/cloud
     feedback, score  acceptance         workers
         |                 |                 |
         +---- evidence ---+------ proof ----+
                           |
                   Dispatcher / owner
```

The deputies are optional ways to split the Dispatcher's coordination work, not extra approval gates.

| Role                      | Owns                                        | Hands off                                           |
| ------------------------- | ------------------------------------------- | --------------------------------------------------- |
| Owner                     | Goals, priorities, irreversible decisions   | Measurable acceptance criteria                      |
| Dispatcher (orchestrator) | Assignments, conflicts, release decisions   | One lead per repository; confirmed results          |
| Operations deputy         | Queue, blockers, cleanup, feedback, scoring | Evidence and next action; never a self-awarded PASS |
| Architecture deputy       | Design boundaries, independent acceptance   | Findings and exact-version receipts; not own work   |
| Stream lead               | One topic, scope, file ownership            | Checkable assignments and proof                     |
| Local or cloud worker     | An assigned change and its tests            | Diff, exact commit, commands and results            |

Before parallel work, record the base commit, owner, files and branch for each assignment. Use separate Git trees and disjoint file scopes. If scopes overlap, sequence the work. A cloud worker takes only its assigned issue; a waiting worker names the event that will unblock it.

### Visible cloud runs

- Keep one overview tab for cloud load: active runs, queued work, and waiting work.
- Give each active cloud run a visible terminal tab in its own stream, named for the topic and run.
- Use the tab to observe progress; the assignment and exact-version receipt remain the source of truth.
- Close the run tab when it finishes and its result and evidence have been recorded.
- On failure, leave the error visible until the receiving worker acknowledges the handoff and next action.
- An overview entry or a closed tab alone is not proof of completion.

### Analytical child-window cleanup

- Check live worker state periodically (for example, every ten minutes) alongside the shared coordination log.
- Auto-close only confirmed finished analytical child tabs whose live state is idle or done.
- Require explicit parent acceptance or a saved cloud result with evidence; a quiet tab alone is not proof.
- Immediately before closing, confirm the tab is unfocused and its input prompt is empty; leave it open if unsure.
- Never auto-close stream leads, owner-owned discussion tabs, active workers, focused tabs, or tabs with unsent input.
- If a finished child stays idle for ten minutes or more without acceptance, ping both the parent lead and the child instead of closing it.
- Record the accepted result in the shared log before cleanup, and keep errors visible until handoff.

## How work is accepted

```text
Goal -> assigned scope -> change -> independent acceptance
                                       |
                         +-------------+-------------+
                         |                           |
                      Product                     Process
                  two independent              another model
                    reviews PASS                 reviews
                         |                           |
                  agreed new screen*           passing checks
                         |                           |
                    one full run                    |
                         +-------------+-------------+
                                       |
                          authorized merge -> proof
                                       |
                              close -> cleanup
```

\* For a new screen, sign-in, permissions, data and sending are reviewed before the owner sees it. The full run follows agreement on the shown version.

An author never accepts or reviews their own work. A reviewer who becomes an author hands acceptance to someone else. Check the exact head and current base before release; a reply, draft or green check alone is not proof of completion. See the [stream rules](../skills/streams/rules.md) for the full workflow.

### Review receipt integrity

- Record the exact 40-character HEAD SHA and tree SHA that passed all required checks, with the base SHA.
- Use an independent reviewer from a different model family than every author of the diff; keep the required review count.
- When main moves, the updated PR has a new SHA. Repeat the required checks; show the reviewer the zero delta on PR files, or request a new review of the change, before a new receipt.
- Never hand-edit a generated receipt or reuse a verdict from an older head, even after a clean branch update.
- In this repository, run `npm test` before opening a pull request.

## Repository quality rubric (1000 points)

Use this checklist before taking on a repository and again before a release. Start with what a new user can see and run.

| Area                        |   Points | Evidence                                                                                                                         |
| --------------------------- | -------: | -------------------------------------------------------------------------------------------------------------------------------- |
| Docs and diagrams           |      200 | README quick start works from a clean clone; links resolve; diagrams match the code; concise instructions explain the next step. |
| User behavior and design    |      150 | Main workflows work; empty and error states are truthful; layout and keyboard navigation fit supported screens.                  |
| Tests                       |      200 | Behavior and negative cases cover important rules; full required suites pass; counts and commands are recorded.                  |
| CI and build                |      150 | Reproducible install/build; required gates green on the exact head; no skipped checks or weakened rules.                         |
| Security and public hygiene |      150 | Secret protections, security reporting, access boundaries, relevant scans and community files are appropriate and verified.      |
| Dependencies                |      100 | Supported versions; documented exceptions; scheduled maintenance, cooldown and security updates are consistent.                  |
| Repository order            |       50 | Focused diffs, current base, clean branches and trees, resolved tasks with proof.                                                |
| **Total**                   | **1000** |                                                                                                                                  |

Use the weights for every repository in the same review. Deduct only for an observed defect and cite its evidence, impact and fix; mark an unverified criterion unknown rather than awarding or deducting arbitrary points. Do not rate a blocked or incomplete review as a confirmed total.

| Result                    | Decision                                                          |
| ------------------------- | ----------------------------------------------------------------- |
| 950–1000                  | PASS if every required gate and independent review passes.        |
| 900–949                   | FIX: refine and recheck.                                          |
| Below 900                 | FIX: reconsider the scope or plan.                                |
| Required evidence missing | UNKNOWN: name the missing check; do not release on a score alone. |

A failed required check, unresolved blocking defect or missing required approval prevents release regardless of the score. Do not add complexity to gain points; remove work that has no user or safety benefit.

### Example: incomplete repository assessment

For an illustrative reviewed commit `0123456789abcdef0123456789abcdef01234567`, the required full run has no recorded result.

- Repository assessment: UNKNOWN. Total: unconfirmed. Release: blocked.
- Missing evidence: the full-run command, exit status and executed test count on that exact SHA and current base.
- Next action: after the required independent reviews and any required screen agreement, run the full gate and record its output against that SHA. If the base moved, integrate it and recheck before release.

This assessment is not a completed [review receipt](../skills/streams/templates/receipt.md); PASS or FIX belongs to a completed review. Follow the [stream rules](../skills/streams/rules.md) before releasing.

Report security vulnerabilities privately as described in [SECURITY.md](../SECURITY.md).
