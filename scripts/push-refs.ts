// The four fields supplied by Git to its pre-push hook.
export interface PushRef {
  readonly local: string;
  readonly sha: string;
  readonly remote: string;
  readonly previous: string;
}

const OBJECT_ID = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
export const isZero = (sha: string): boolean => /^0+$/u.test(sha);

function parseRef(line: string): PushRef {
  const [local, sha, remote, previous, ...extra] = line.trim().split(/\s+/u);
  if (
    !local ||
    !sha ||
    !remote?.startsWith("refs/") ||
    !previous ||
    extra.length > 0 ||
    !OBJECT_ID.test(sha) ||
    !OBJECT_ID.test(previous) ||
    sha.length !== previous.length ||
    (local === "(delete)") !== isZero(sha) ||
    (isZero(sha) && isZero(previous))
  ) {
    throw new Error("Malformed outgoing ref information");
  }
  return { local, sha, remote, previous };
}

export function parsePushRefs(input: string): readonly PushRef[] {
  const lines = input.trim().split("\n").filter(Boolean);
  if (lines.length === 0) throw new Error("No outgoing refs supplied by Git; use the normal push");
  return lines.map(parseRef);
}
