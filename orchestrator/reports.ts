// Local collectors supply display values only. Every supplied column is checked before export.
import { field } from "./queue.ts";
import { requireThat } from "./team.ts";

const PERCENT = 100;
const SCALE = 1000;
type Column = (value: unknown) => unknown;
type Schema = Record<string, Column>;

function record(value: unknown): Record<string, unknown> {
  requireThat(
    value && typeof value === "object" && !Array.isArray(value),
    "Expected a report object",
  );
  return Object.fromEntries(Object.entries(value));
}
function text(value: unknown): string {
  requireThat(typeof value === "string", "Expected display text");
  return field(value);
}
function list(value: unknown): unknown[] {
  requireThat(Array.isArray(value), "Expected a list");
  return value;
}
function timestamp(value: unknown): string {
  const instant = text(value);
  const time = Date.parse(instant);
  requireThat(
    Number.isFinite(time) &&
      new Date(time).toISOString().replace(".000Z", "Z") === instant.replace(".000Z", "Z"),
    "Invalid UTC timestamp",
  );
  return instant;
}
function metric(limit: number): Column {
  return (v) => {
    requireThat(
      typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= limit,
      "Invalid metric",
    );
    return v;
  };
}
function flag(value: unknown): boolean {
  requireThat(typeof value === "boolean", "Expected a flag");
  return value;
}
function choice(...options: string[]): Column {
  return (v) => {
    requireThat(options.includes(text(v)), "Unknown state");
    return v;
  };
}
function row(value: unknown, required: Schema, optional: Schema = {}) {
  const input = record(value);
  for (const name of Object.keys(required))
    requireThat(Object.hasOwn(input, name), "Missing report field");
  const columns = { ...required, ...optional };
  return Object.fromEntries(
    Object.entries(input).map(([name, raw]) => {
      const parse = columns[name];
      requireThat(Object.hasOwn(columns, name) && parse, "Unexpected report column");
      return [name, parse(raw)];
    }),
  );
}
const base = { name: text, text };
const linked = { updated: timestamp, task: text };
const session = { ...linked, resource: text, state: choice("active", "idle", "blocked", "done") };
const inventory = {
  ...linked,
  project: text,
  warning: text,
  state: choice("keep", "pending", "done"),
};
const rating = {
  updated: timestamp,
  debts: (value: unknown) => list(value).map(text),
  build: text,
  archived: flag,
};
const request = { reply: text, proof: text, deadline: timestamp, task: text };

function display({
  quotas = [],
  sessions = [],
  alerts = [],
  inventory: items = [],
  ratings = [],
  archive = [],
  ...rest
}: Record<string, unknown>) {
  requireThat(!Object.keys(rest).length, "Unexpected report format");
  return {
    quotas: list(quotas).map((v) => row(v, { ...base, used: metric(PERCENT) })),
    sessions: list(sessions).map((v) => row(v, base, session)),
    alerts: list(alerts).map((v) => row(v, base)),
    inventory: list(items).map((v) => row(v, base, inventory)),
    ratings: list(ratings).map((v) => row(v, { ...base, score: metric(SCALE) }, rating)),
    archive: list(archive).map((v) => row(v, { ...base, updated: timestamp }, request)),
  };
}

export function reports(input: string): Record<string, unknown> {
  return display(record(JSON.parse(input)));
}

// An existing tracker remains authoritative. Imported facts can be displayed but cannot authorize work.
const requiredTask = {
  id: text,
  title: text,
  updated: timestamp,
  phase: choice("queued", "active", "review", "changes", "verified", "done"),
};
const optionalTask = {
  assignee: text,
  stream: text,
  hold: text,
  criteria: text,
  deadline: timestamp,
  evidence: text,
  priority: choice("high", "medium", "low"),
};

function trackerTask(value: unknown) {
  const task = row(value, requiredTask, optionalTask);
  const id = text(task.id);
  requireThat(/^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/u.test(id), "Invalid task identifier");
  return { assignee: "", evidence: "", approvals: [], ...task, id };
}

export function tracker(input: string): Record<string, unknown> {
  const { updated, tasks, agents = [], reviews, ...rest } = record(JSON.parse(input));
  const cards = list(tasks).map(trackerTask);
  requireThat(new Set(cards.map((t) => t.id)).size === cards.length, "Duplicate task identifier");
  requireThat(
    typeof reviews === "number" && Number.isSafeInteger(reviews) && reviews > 0,
    "Expected a review count",
  );
  const team = list(agents).map((v) =>
    row(v, { name: text, family: text, role: choice("worker", "reviewer") }),
  );
  requireThat(new Set(team.map((a) => a.name)).size === team.length, "Duplicate agent");
  return {
    updated: timestamp(updated),
    tasks: cards,
    agents: team,
    reviews,
    events: [],
    ...display(rest),
  };
}
