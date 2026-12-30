// The files of the repository, as the tests read them.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

export const ROOT = join(import.meta.dirname, "..");

/** The text of a file by its path from the root. */
export const read = (file: string): string => readFileSync(join(ROOT, file), "utf8");

export function readObject(file: string): Record<string, unknown> {
  const value: unknown = JSON.parse(read(file));
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Expected an object");
  return Object.fromEntries(Object.entries(value));
}

/** Every file of a folder, as paths from the root, but the checkout itself and the installed packages. */
const walk = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.name !== ".git" && entry.name !== "node_modules")
    .flatMap((entry) => {
      const file = join(folder, entry.name);
      if (entry.isDirectory()) return walk(file);
      return entry.isFile() ? [relative(ROOT, file).split(sep).join("/")] : [];
    });

/** The files of the repository that are in place. */
export const tracked = (): string[] => {
  try {
    return execFileSync("git", ["ls-files", "-z"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"], // an unpacked archive has no git: stay quiet and walk
    })
      .split("\0")
      .filter((file) => file !== "" && existsSync(join(ROOT, file)));
  } catch {
    // an unpacked archive without git: take every file
    return walk(ROOT);
  }
};
