// A collector supplies display data, never executable adapters, commands or access settings.
import { field } from "./queue.ts";
import { requireThat } from "./team.ts";

const PERCENT = 100;
const SCALE = 1000;

function record(value: unknown): Record<string, unknown> {
  requireThat(
    value && typeof value === "object" && !Array.isArray(value),
    "Expected a report object",
  );
  return Object.fromEntries(Object.entries(value));
}

function columns(value: unknown) {
  const { name, text, ...extra } = record(value);
  requireThat(
    typeof name === "string" && typeof text === "string",
    "Expected a name and display text",
  );
  return { name: field(name), text: field(text), extra };
}

function metric(item: unknown, metricName: "score" | "used", limit: number) {
  const { name, text, extra } = columns(item);
  const value = extra[metricName];
  requireThat(
    Object.keys(extra).length === 1 &&
      typeof value === "number" &&
      Number.isFinite(value) &&
      value >= 0 &&
      value <= limit,
    "Invalid metric",
  );
  return { name, text, [metricName]: value };
}

function rows(value: unknown = []) {
  requireThat(Array.isArray(value), "Expected a list of reports");
  return value.map((item: unknown) => {
    const { name, text, extra } = columns(item);
    requireThat(!Object.keys(extra).length, "Unexpected report column");
    return { name, text };
  });
}

export function reports(input: string): Record<string, unknown> {
  const {
    quotas = [],
    sessions,
    alerts,
    inventory,
    ratings = [],
    ...rest
  } = record(JSON.parse(input));
  requireThat(
    !Object.keys(rest).length && Array.isArray(quotas) && Array.isArray(ratings),
    "Unexpected report format",
  );
  return {
    quotas: quotas.map((row: unknown) => metric(row, "used", PERCENT)),
    sessions: rows(sessions),
    alerts: rows(alerts),
    inventory: rows(inventory),
    ratings: ratings.map((row: unknown) => metric(row, "score", SCALE)),
  };
}
