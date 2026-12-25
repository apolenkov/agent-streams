// Checks an installed copy of the skill: the header of SKILL.md and every file it leads to.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";

const ROOT = join(import.meta.dirname, "..");
const read = (file: string): string => readFileSync(join(ROOT, file), "utf8");

/** The local files a Markdown file links to, as paths from the root of the skill; another file links to none. */
const linked = (file: string): string[] =>
  [...(file.endsWith(".md") ? read(file) : "").matchAll(/\]\(([^)#\s]+)[^)]*\)/gu)]
    .map(([, link = ""]) => link)
    .filter((link) => !/^[a-z]+:/iu.test(link))
    .map((link) => join(dirname(file), link));

test("SKILL.md names the skill and says when to use it", () => {
  const [, header] = /^---\n([\s\S]*?)\n---\n/u.exec(read("SKILL.md")) ?? [];
  assert.ok(header, "SKILL.md has no header");
  assert.match(header, /^name: streams$/mu);
  assert.match(header, /^description: "?[^"\s].{40,}/mu);
});

test("every file that SKILL.md leads to is in place", () => {
  const seen = new Set(["SKILL.md"]);
  // A set grows while it is walked, so the links of linked files are followed too.
  for (const file of seen) {
    assert.ok(existsSync(join(ROOT, file)), `missing file: ${file}`);
    for (const next of linked(file)) seen.add(next);
  }
  for (const file of ["rules.md", "roles.md", "templates/brief.md", "templates/stream.md"]) {
    assert.ok(seen.has(file), `SKILL.md does not lead to ${file}`);
  }
});

test("the old address of the scheme leads to the scheme", () => {
  const [, target] = /content="0; url=([^"]+)"/u.exec(read("live.html")) ?? [];
  assert.equal(target, "scheme/live.html");
  assert.ok(existsSync(join(ROOT, target)));
});
