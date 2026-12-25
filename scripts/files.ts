// The files of the repository, as the tests read them.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const ROOT = join(import.meta.dirname, "..");

/** The text of a file by its path from the root. */
export const read = (file: string): string => readFileSync(join(ROOT, file), "utf8");
