# Agent streams

![Cover: “Many jobs at once, none lost” — on screen the statuses done, in progress, needs you, and next to them a “without streams” list; then “One topic, one window, one lead session”, three topics side by side; then “The path of one task”: plan, work, acceptance, two independent reviews, “mistakes are fixed before merge”; finally “All done, and you can see it”: card closed, branches cleaned up, review receipts filed](docs/gif/overview.gif)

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

The [live diagram](https://apolenkov.github.io/agent-streams/scheme/live.html) shows the path of a task step by step and opens on a phone too. On it the lead session is called Lead, the workers Agent swarm and Worker, the scheduled check Scheduler.

## What you need

- Claude Code.
- git.
- Any terminal with windows or tabs: a terminal multiplexer or a plain terminal app.
- A task board, any kind: a tracker or a `tasks.md` file.
- For merging: two reviews. One by a strong model that didn't write the code, the other by an agent on a model from another vendor.

The skill itself ships no scripts: where automation looks tempting, checks are done by hand. Scripts exist only for the diagram page and the checks in `scripts/`.

## Install

```sh
git clone https://github.com/apolenkov/agent-streams ~/.claude/skills/streams
```

Check the install (needs Node 24.2 or newer, no packages to install):

```sh
cd ~/.claude/skills/streams && node --test scripts/install.test.ts scripts/scheme.test.ts
```

It checks that `SKILL.md` has a name and a description, that every file it points to exists, and that the diagram page from `scheme/` opens and works. `npm ci && npm test` runs all the checks of the repository; its packages are for the checks only. The tests don't judge the meaning of the rules and templates.

## First run in 10 minutes

Start with one stream. No dispatcher or mechanic yet: you play their roles.

1. Pick a repository and one topic.
2. Create a folder for working files outside the repository, for example `~/streams`.
3. Copy the [stream template](templates/stream.md) there and name it after the topic. Fill in the goal, two or three tasks and a deadline.
4. Open a window in the repository and run `claude`.
5. Write: “You are the lead session of this stream. Read the streams skill and the file ~/streams/topic.md, and drive the stream to completion.”
6. Set the goal with `/goal`: what must be ready and what proves it.
7. When the session sends work for review, open two more windows: a new `claude` session on a strong model (for example `claude --model opus`) and one on a model from another vendor. Give each a [brief](templates/brief.md) and a [receipt](templates/receipt.md): copy the text of both templates — the other model has no skill. Merging needs both verdicts.

What you should see: a plan in the task, a branch with code, check output, two review receipts with scores, a merge and a cleanup. In 10 minutes the stream is running; how long the work takes depends on the task.

Once one stream runs smoothly, add a second, then a dispatcher.

## Files

- [SKILL.md](SKILL.md) — roles and startup.
- [rules.md](rules.md) — how the work runs.
- [roles.md](roles.md) — which model for which role.
- [templates/stream.md](templates/stream.md) — the stream file.
- [templates/brief.md](templates/brief.md) — an assignment for an agent.
- [templates/receipt.md](templates/receipt.md) — a review receipt.
- [templates/retro.md](templates/retro.md) — retro and actions.
- [scheme/](scheme/live.html) — the live diagram; the root `live.html` only redirects to it from the old address.
- `scripts/` — checks for the skill and the diagram; run them with `npm test`.
- [standards/](standards/README.md) — a copy of the shared code standard; it is not edited here.
- [SECURITY.md](SECURITY.md) — how to report a vulnerability.
- [AGENTS.md](AGENTS.md) — for the agent that edits this repository.

## License

[MIT](LICENSE)
