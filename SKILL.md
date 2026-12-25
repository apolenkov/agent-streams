---
name: streams
description: "Work in streams: one topic — one window — one lead session that drives its tasks to the end. Use when the user says “stream”, “streams”, “lead session”, “dispatcher”, “mechanic”, “watchdog”, “retro”; when you need to run several jobs in parallel, resume them after a break, hand assignments out to agents, send work for review, close a task, or find out what was dropped."
---

# Working in streams

A stream is one topic: its own window, its own lead session, its own state file. The rules are in [rules.md](rules.md). The picture is the [diagram](scheme/live.html).

## Roles

| Role                                                                                  | What it does                                                                         | What it doesn't do                     |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------- |
| Owner, the human the work is for                                                      | sets the goal and priorities, does what an agent physically cannot                   | doesn't relay messages between windows |
| Dispatcher, one                                                                       | takes the owner's thoughts, hands them to streams, watches deadlines, runs the retro | writes no code, merges nothing         |
| Mechanic                                                                              | changes the rules based on retro results                                             | takes no tasks from topics             |
| Lead session of a stream                                                              | drives a topic to the end: plan, work, merge, cleanup                                | doesn't take on someone else's work    |
| Worker                                                                                | one assignment from a brief                                                          | doesn't widen the scope, doesn't merge |
| Reviewers, two: a strong model that isn't the author, and a model from another vendor | check and score; both are required                                                   | don't edit someone else's work         |
| Watchdog                                                                              | notices when someone is stuck                                                        | makes no decisions                     |

You need a dispatcher, a mechanic and a watchdog with several streams. With one stream, the owner plays these roles.

The watchdog is a scheduled check. Without a program for it, the dispatcher walks the windows once an hour and looks: is work moving, is a window waiting for an answer, has a deadline passed, was the context compacted, is a limit running out.

Which model to take for a role — [roles.md](roles.md).

## Startup

1. Assign a repository to each topic. A repository belongs to one stream: only that stream's lead session writes to the main branch.
2. Create a stream file from the [template](templates/stream.md). All stream files live in one folder outside the repository. Record temporary prohibitions in the stream file, under “Not doing now”.
3. Open a window with a strong model.
4. Set the [window goal](rules.md). First message: “You are the lead session of this stream. Read the streams skill and your file, and see the stream through to the end.”
5. Topic finished — close the window.

## Dispatcher

An owner's thought:

1. Write it down verbatim.
2. Find the topic. No suitable one — ask whether a new stream is needed.
3. Add what went unsaid: why it's needed, what the result will be, how to check it, what we don't take.
4. Hand it to the stream that has this topic and record it in the task.
5. Answer the owner in three lines: understood this way, added on my own, not taking.

The hourly walk: every task has a responsible stream, a step and a deadline; every “waiting” has a reason; every request is recorded in a task.

## What to read

| Who                                                    | What                                                  |
| ------------------------------------------------------ | ----------------------------------------------------- |
| Lead session — at startup and after context compaction | [rules.md](rules.md), its stream file                 |
| Worker                                                 | only their own [brief](templates/brief.md)            |
| Reviewer                                               | the brief and the [receipt](templates/receipt.md)     |
| Dispatcher and mechanic                                | this file, the rules, the [retro](templates/retro.md) |
