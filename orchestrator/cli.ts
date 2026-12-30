import { readFileSync } from "node:fs";

import { handoff, runLocal } from "../integrations/handoff.ts";
import { publishBoard, queueData } from "./board.ts";
import { snapshot, suite } from "./git.ts";
import { assignment, field, lookup } from "./queue.ts";
import { reports, tracker } from "./reports.ts";
import { initialize, readQueue, record } from "./store.ts";
import { requireThat } from "./team.ts";

const HELP = `Agent streams · see docs/runtime.md
Set STREAMS_HOME to a private directory outside Git.
  init < examples/team.json
  add ID TITLE CRITERIA
  plan ID STREAM high|medium|low [YYYY-MM-DDTHH:MMZ]
  take WORKER [ID]
  hold ID CONDITION | resume ID EVIDENCE
  brief ID AGENT         prepare a local handoff
  run ID AGENT           invoke the configured client in this directory
  snapshot BASE          print base..head:tree from a clean Git checkout
  submit ID WORKER REV [OTHER-AUTHOR ...]
  test ID BASE           run npm test on the submitted Git checkout
  check ID REV pass|fail PROOF
  review ID REVIEWER REV pass|fix PROOF
  finish ID REVIEWER REV DELIVERY CLEANUP
  list | show ID | board [--reports < FILE] | board --source < FILE`;

const json = (data: unknown): string => JSON.stringify(data, null, 2);

function report(args: readonly string[]): string {
  const [verb, id, name] = args;
  const { queue, team, events } = readQueue();
  const cards = [...queue.values()];

  if (verb === "list") return json(cards);
  const card = lookup(queue, field(id));
  if (verb === "show") return json({ card, events: events.filter((e) => e.id === card.id) });
  const { client, brief } = assignment(team, card, field(name));
  return verb === "run" ? runLocal(client, brief) : handoff(client, brief);
}

const HANDOFF_LENGTH = 3;
const OWNER_ONLY = 0o077;
const LENGTHS = new Map([
  ["list", 1],
  ["show", 2],
  ["brief", HANDOFF_LENGTH],
  ["run", HANDOFF_LENGTH],
  ["test", HANDOFF_LENGTH],
  ["snapshot", 2],
  ["init", 1],
]);

function verify(id: string, base: string): string {
  const card = lookup(readQueue().queue, id);
  requireThat(
    !card.hold && (card.phase === "review" || card.phase === "verified"),
    "Expected an open candidate",
  );
  const version = card.revision;
  requireThat(snapshot(base) === version, "Wrong checkout or base");
  const passed = suite(base, version);
  const result = record([
    "check",
    id,
    version,
    passed ? "pass" : "fail",
    passed ? "npm test passed" : "Suite failed or checkout changed",
  ]);
  if (!passed) process.exitCode = 1;
  return json(result);
}

function board(args: readonly string[]): string {
  const [, base] = args;
  if (base === "--source" && args.length === 2)
    return publishBoard(tracker(readFileSync(0, "utf8")), "tracker");
  requireThat(
    args.length === 1 || (base === "--reports" && args.length === 2),
    "Expected board [--reports]",
  );
  const state = readQueue();
  return publishBoard(queueData(state, base ? reports(readFileSync(0, "utf8")) : {}), "queue");
}

function main(args: readonly string[]): string {
  const [verb = "help"] = args;
  if (["help", "--help"].includes(verb)) return HELP;
  if (verb === "board") return board(args);
  return action(verb, args);
}

function action(verb: string, args: readonly string[]): string {
  const [, base] = args;
  const length = LENGTHS.get(verb);
  if (!length) return json(record(args));
  requireThat(args.length === length, "Wrong arguments. See help");
  if (verb === "test") return verify(field(base), field(args[2]));
  if (verb === "init") return initialize(readFileSync(0, "utf8"));
  if (verb === "snapshot") return snapshot(field(base));
  return report(args);
}

try {
  process.umask(OWNER_ONLY);
  console.log(main(process.argv.slice(2)));
} catch (error) {
  const safe = error instanceof Error && error.constructor === Error && !("code" in error);
  console.error(safe ? error.message : "Check the input, workspace and queue. No result recorded.");
  process.exitCode = 1;
}
