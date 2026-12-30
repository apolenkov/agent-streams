import { execFileSync } from "node:child_process";

const TIMEOUT_MS = 600_000;
const CODEX = "codex";
const OPEN_CODE = "opencode";

function invocation(client: string, brief: string) {
  if (!brief.trim()) throw new Error("A brief is required.");
  switch (client) {
    case CODEX:
      return { command: CODEX, args: ["exec", "-"], stdin: brief };
    case OPEN_CODE:
      return { command: OPEN_CODE, args: ["run"], stdin: brief };
    default:
      throw new Error("Choose codex or opencode for local execution.");
  }
}

/** Prepare a draft locally. Indentation keeps user content out of issue markup. */
export function handoff(client: string, brief: string): string {
  if (client === "text") return brief;
  if (client === "github") {
    if (!brief.trim()) throw new Error("A brief is required.");
    const body = brief.replaceAll(/\r\n?/gu, "\n").replaceAll(/^/gmu, "    ");
    return [
      "> Draft. Before posting, verify the destination, permissions and every line for public release.",
      "",
      "## Assignment",
      "",
      body,
    ].join("\n");
  }
  return JSON.stringify(invocation(client, brief));
}

/** Only an explicit request can invoke a client. Its normal local permissions apply. */
export function runLocal(client: string, brief: string): string {
  const { command, args, stdin } = invocation(client, brief);
  try {
    return execFileSync(command, args, {
      encoding: "utf8",
      input: stdin,
      shell: false,
      stdio: "pipe",
      timeout: TIMEOUT_MS,
      killSignal: "SIGKILL",
    });
  } catch {
    // The original error may include the brief or private data from the child.
    throw new Error(`${command} failed. Check the client and workspace before retrying.`);
  }
}
