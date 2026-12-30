import type { Agent, Team } from "./team.ts";
import { label, member, requireThat } from "./team.ts";

type Phase = "queued" | "active" | "review" | "changes" | "verified" | "done";

export interface Card {
  readonly id: string;
  readonly title: string;
  readonly criteria: string;
  readonly assignee: string;
  readonly phase: Phase;
  readonly authors: readonly string[];
  readonly revision: string;
  readonly approvals: readonly string[];
  readonly check: string;
  readonly evidence: string;
  readonly updated: string;
  readonly hold: string;
  readonly stream: string;
  readonly priority: string;
  readonly deadline: string;
}

type Queue = ReadonlyMap<string, Card>;
type Input = readonly string[];

export function field(value: string | undefined): string {
  requireThat(
    typeof value === "string" && value.trim() && !/[\p{Cc}\p{Cf}]/u.test(value),
    "Expected nonempty text on one line",
  );
  return value;
}

function revision(value: string): string {
  requireThat(
    /^[0-9a-f]{40}\.\.[0-9a-f]{40}:[0-9a-f]{40}$/u.test(value),
    "Expected full base..head:tree",
  );
  return value;
}

export function lookup(queue: Queue, id: string): Card {
  const card = queue.get(id);
  requireThat(card, "Unknown task");
  return card;
}

function create(queue: Queue, args: Input): Card {
  const [id = "", title, criteria, ...extra] = args;
  requireThat(!queue.has(label(id)) && !extra.length, "Expected add NEW-ID TITLE CRITERIA");
  return {
    id,
    title: field(title),
    criteria: field(criteria),
    phase: "queued",
    assignee: "",
    authors: [],
    revision: "",
    approvals: [],
    check: "",
    evidence: "",
    updated: "",
    hold: "",
    stream: "",
    priority: "",
    deadline: "",
  };
}

function schedule(card: Card, args: Input): Card {
  const [stream, priority = "", deadline = "", ...extra] = args;
  requireThat(
    card.phase !== "done" && !extra.length,
    "Expected plan ID STREAM PRIORITY [DEADLINE]",
  );
  requireThat(["high", "medium", "low"].includes(priority), "Use high, medium or low priority");
  if (deadline)
    requireThat(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/u.test(deadline) &&
        Number.isFinite(Date.parse(deadline)) &&
        new Date(deadline).toISOString() === deadline.replace("Z", ":00.000Z"),
      "Use a valid UTC minute",
    );
  return { ...card, stream: label(stream), priority, deadline };
}

function take(team: Team, queue: Queue, args: Input): Card {
  const [name = "", id, ...extra] = args;
  const worker = member(team, name);
  requireThat(worker.role === "worker" && !extra.length, "Expected take WORKER [ID]");
  const next =
    id === undefined
      ? [...queue.values()].find((t) => t.phase === "queued" && !t.hold)
      : lookup(queue, id);
  requireThat(next?.phase === "queued" && !next.hold, "Task unavailable");
  return { ...next, phase: "active", assignee: name, authors: [name] };
}

function independent(team: Team, card: Card): Agent[] {
  const authors = new Set(card.authors.map((name) => member(team, name).family));
  const approved = new Set(card.approvals.map((name) => member(team, name).family));
  return team.agents.filter(
    (a) => a.role === "reviewer" && !authors.has(a.family) && !approved.has(a.family),
  );
}

function submit(team: Team, card: Card, args: Input): Card {
  const [worker, version = "", ...others] = args;
  requireThat(
    card.assignee === worker && card.phase !== "done" && card.phase !== "queued",
    "Only the assigned worker can submit",
  );
  requireThat(card.revision !== version, "Submit a new revision");
  const authors = [...new Set([...card.authors, ...others])];
  const next: Card = {
    ...card,
    authors,
    revision: revision(version),
    phase: "review",
    check: "",
    approvals: [],
    evidence: "",
  };
  const families = new Set(independent(team, next).map((a) => a.family));
  requireThat(families.size >= team.reviews, "Missing independent reviewers");
  return next;
}

function current(card: Card, version: string | undefined): void {
  requireThat(card.phase === "review" || card.phase === "verified", "No candidate to evaluate");
  requireThat(card.revision === version, "Revision changed");
}

function assess(team: Team, card: Card): Card {
  const ready = card.approvals.length >= team.reviews && card.check !== "";
  return { ...card, phase: ready ? "verified" : "review" };
}

function check(team: Team, card: Card, args: Input): Card {
  const [version, result, proof, ...extra] = args;
  current(card, version);
  requireThat(
    !extra.length && (result === "pass" || result === "fail"),
    "Expected check ID REV pass|fail PROOF",
  );
  const evidence = field(proof);
  return assess(team, { ...card, check: result === "pass" ? evidence : "", evidence });
}

function review(team: Team, card: Card, args: Input): Card {
  const [name = "", version, result, proof, ...extra] = args;
  current(card, version);
  requireThat(
    !extra.length && (result === "pass" || result === "fix"),
    "Expected review ID REVIEWER REV pass|fix PROOF",
  );
  requireThat(
    independent(team, card).some((a) => a.name === name),
    "Independent reviewer required",
  );
  const evidence = field(proof);
  if (result === "fix") return { ...card, phase: "changes", approvals: [], check: "", evidence };
  return assess(team, { ...card, approvals: [...card.approvals, name], evidence });
}

function finish(card: Card, args: Input): Card {
  const [name = "", version, delivery, cleanup, ...extra] = args;
  current(card, version);
  requireThat(
    card.phase === "verified" && card.approvals.includes(name),
    "Check and independent acceptance required",
  );
  requireThat(!extra.length, "Expected finish ID REVIEWER REV DELIVERY CLEANUP");
  return { ...card, phase: "done", evidence: field(delivery) + " / " + field(cleanup) };
}

function pause(card: Card, verb: string, args: Input): Card {
  requireThat(card.phase !== "done" && args.length === 1, "Expected open task and reason");
  const reason = field(args[0]);
  const stopping = verb === "hold";
  requireThat(stopping === !card.hold, "Check the current hold");
  return { ...card, hold: stopping ? reason : "" };
}

export function change(team: Team, queue: Queue, input: Input): Card {
  const [verb = "", ...args] = input;
  if (verb === "add") return create(queue, args);
  if (verb === "take") return take(team, queue, args);
  const [id = "", ...values] = args;
  const card = lookup(queue, id);
  if (verb === "hold" || verb === "resume") return pause(card, verb, values);
  requireThat(!card.hold, "Task on hold");
  switch (verb) {
    case "plan":
      return schedule(card, values);
    case "submit":
      return submit(team, card, values);
    case "check":
      return check(team, card, values);
    case "review":
      return review(team, card, values);
    case "finish":
      return finish(card, values);
    default:
      throw new Error("Unknown action");
  }
}

function instructions(team: Team, card: Card, worker: boolean): string[] {
  return worker
    ? ["Return the revision, checks and gaps.", card.evidence]
    : [
        "Authors: " +
          card.authors
            .map((author) => author + " (" + member(team, author).family + ")")
            .join(", "),
        "Reproduce the relevant behavior independently. Return pass or fix with evidence for " +
          card.revision,
      ];
}

export function assignment(
  team: Team,
  card: Card,
  name: string,
): { client: string; brief: string } {
  requireThat(!card.hold, "Task on hold");
  const agent = member(team, name);
  const worker = agent.role === "worker";
  if (worker)
    requireThat(
      ["active", "changes"].includes(card.phase) && card.assignee === name,
      "Not assigned",
    );
  else
    requireThat(
      card.phase === "review" && independent(team, card).includes(agent),
      "Independent reviewer required",
    );
  const common = [
    "Follow project rules. Stay within the assigned scope. Do not publish or merge.",
    "Task: " + card.id + " · " + card.title,
    "Role: " + agent.role,
    "Acceptance and scope: " + card.criteria,
  ];
  const job = instructions(team, card, worker);
  return { client: agent.client, brief: [...common, ...job].filter(Boolean).join("\n") };
}
