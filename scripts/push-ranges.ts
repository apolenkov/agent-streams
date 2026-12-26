// The native pre-push hook receives one validated outgoing object/range pair per line.
import { readFileSync } from "node:fs";

import { isZero, parsePushRefs } from "./push-refs.ts";

const outgoing = parsePushRefs(readFileSync(0, "utf8")).filter(({ sha }) => !isZero(sha));
for (const { sha, previous } of outgoing) {
  // New refs have no old object: examine the complete reachable history.
  const range = isZero(previous) ? sha : `${previous}..${sha}`;
  console.log(`${sha} ${range}`);
}
