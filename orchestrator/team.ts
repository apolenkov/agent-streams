// The team is fixed when a queue is created. Changing a family cannot rewrite a pending review.
export interface Agent {
  readonly name: string;
  readonly family: string;
  readonly role: "worker" | "reviewer";
  readonly client: string;
}
export interface Team {
  readonly reviews: number;
  readonly agents: readonly Agent[];
}

export function requireThat(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new Error(reason);
}

export function label(value: unknown): string {
  requireThat(
    typeof value === "string" && /^[a-z][a-z0-9-]*$/u.test(value),
    "Use a lowercase label",
  );
  return value;
}

function objectOf(value: unknown): Record<string, unknown> {
  requireThat(value && typeof value === "object" && !Array.isArray(value), "Expected an object");
  return Object.fromEntries(Object.entries(value));
}

const CLIENTS = new Set(["text", "codex", "opencode", "github"]);

function agentOf(value: unknown): Agent {
  const { name, family, role, client, ...extra } = objectOf(value);
  requireThat(Object.keys(extra).length === 0, "Unknown agent setting");
  requireThat(role === "worker" || role === "reviewer", "Unknown role");
  requireThat(typeof client === "string" && CLIENTS.has(client), "Unknown client");
  return { name: label(name), family: label(family), role, client };
}

function enoughReaders(team: Team, worker: Agent): boolean {
  const eligible = team.agents.filter((a) => a.role === "reviewer" && a.family !== worker.family);
  return new Set(eligible.map((a) => a.family)).size >= team.reviews;
}

export function parseTeam(input: string): Team {
  const { reviews, agents: members, ...extra } = objectOf(JSON.parse(input));
  requireThat(Object.keys(extra).length === 0, "Unknown team setting");
  requireThat(
    typeof reviews === "number" && Number.isSafeInteger(reviews) && reviews > 0,
    "Require at least one review",
  );
  requireThat(Array.isArray(members), "Missing agents");
  const agents = members.map(agentOf);
  requireThat(new Set(agents.map((a) => a.name)).size === agents.length, "Duplicate agent");
  const team = { reviews, agents };
  const workers = agents.filter((a) => a.role === "worker");
  requireThat(
    workers.length && workers.every((w) => enoughReaders(team, w)),
    "Insufficient independent reviewer families",
  );
  return team;
}

export function member(team: Team, name: string): Agent {
  const found = team.agents.find((a) => a.name === name);
  requireThat(found, "Unknown agent");
  return found;
}
