# Agent streams

![Four frames: many jobs at once, none lost (done, in progress, needs you); one topic, one window, one lead session; acceptance by another agent and two independent reviews before each merge; visible completion (task card closed, branches cleaned up, review receipts filed, stream retro recorded)](docs/gif/overview.gif)

A skill for Claude Code. It helps you run several jobs at once through agents and never lose one.

Who it helps: you give agents more than one job, and it's hard to tell what's done, what's checked and what was dropped.

What you get: every topic has its own window and its own lead session, work passes acceptance and two independent reviews before merge, and every task's state lives in its own file.

The idea is simple: one topic — one window — one lead session, and it drives its topic's tasks to the end. The author never accepts their own work.

## How it works

```text
                Owner: goal, priorities
                           |
                      Dispatcher -------- Mechanic
                           |               (rules)
           +---------------+---------------+
           |               |               |
        Stream A         Stream B         Stream C
      lead session
           |
     plan -> work -> acceptance -> review -> all tests
                                                 |
                                   merge -> cleanup
```

[Two machines, one stream](skills/streams/rules.md#two-machines-one-stream) explains how this computer and a cloud agent share work through a labeled issue.

The [live diagram](https://apolenkov.github.io/agent-streams/scheme/live.html) shows the path of a task step by step and opens on a phone too. On it the lead session is called Lead, the workers Agent swarm and Worker, the scheduled check Scheduler.

## What you need

- Claude Code.
- git.
- Any terminal with windows or tabs: a terminal multiplexer or a plain terminal app.
- A task board, any kind: a tracker or a `tasks.md` file.
- For merging: two reviews. One by a strong model that didn't write the code, the other by an agent on a model from another vendor.

The skill installs no scripts or timers. The dispatcher does the hourly check by hand. An optional external script checks each stream hourly without a model and alerts the dispatcher only if work deviates from the plan. You supply that script yourself. This repository includes scripts only for the diagram page and repository checks.

## Install

```sh
git clone --depth 1 https://github.com/apolenkov/agent-streams
mkdir -p ~/.claude/skills/streams
cp -R agent-streams/skills/streams/. ~/.claude/skills/streams/
```

Only the skill is installed: `SKILL.md`, `rules.md`, `roles.md` and `templates/`. The diagram page and the checks stay in the clone, and you can delete it.

To update, run the same commands in an empty folder. If you once cloned the whole repository into `~/.claude/skills/streams`, move that folder away first: after a `git pull` there the skill is no longer in its root.

## First run in 10 minutes

Start with one stream. No dispatcher or mechanic yet: you play their roles.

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
5. Write: “You are the lead session of this stream. Read the streams skill and the file ~/streams/payments.md, and drive the stream to completion.” For another topic, use its own filename in step 3 and the same path in this message.
6. Set the goal with `/goal`: what must be ready and what proves it.
7. When the session sends work for review, open two more windows: a new `claude` session on a strong model (for example `claude --model opus`) and one on a model from another vendor. Give each a brief and a receipt: copy the text of `~/.claude/skills/streams/templates/brief.md` and `~/.claude/skills/streams/templates/receipt.md` — both are installed and remain available after you delete the clone. The other model has no skill. Merging needs both verdicts.

What you should see: a plan in the task, a branch with code, check output, two review receipts with scores, a merge and a cleanup. In 10 minutes the stream is running; how long the work takes depends on the task.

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
- `scripts/` — checks for the skill and the diagram. `npm ci && npm test` runs the static checks and unit tests (Node 24.2 or newer). With Google Chrome installed, `npm run test:browser` separately checks the live page. To use an existing Chromium executable instead, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its path before running the same command (for example, `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/path/to/chromium npm run test:browser` in a shell). Both test commands require a complete passing result; the packages are for the checks only.
- [standards/](standards/README.md) — a copy of the shared code standard; it is not edited here.
- [SECURITY.md](SECURITY.md) — how to report a vulnerability.
- [AGENTS.md](AGENTS.md) — for the agent that edits this repository.

## License

[MIT](LICENSE)
