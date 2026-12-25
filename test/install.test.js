// Checks an installed copy of the skill: the header of SKILL.md and every file it leads to.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const ROOT = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

/** The local files a Markdown file links to, as paths from the root of the skill. */
const linked = (file) =>
  [...read(file).matchAll(/\]\(([^)#\s]+)[^)]*\)/g)]
    .map(([, link]) => link)
    .filter((link) => !/^[a-z]+:/i.test(link))
    .map((link) => path.join(path.dirname(file), link));

test("SKILL.md names the skill and says when to use it", () => {
  const header = /^---\n([\s\S]*?)\n---\n/.exec(read("SKILL.md"));
  assert.ok(header, "SKILL.md has no header");
  assert.match(header[1], /^name: streams$/m);
  assert.match(header[1], /^description: "?[^"\s].{40,}/m);
});

test("every file that SKILL.md leads to is in place", () => {
  const seen = new Set(["SKILL.md"]);
  // A set grows while it is walked, so the links of linked files are followed too.
  seen.forEach((file) => {
    assert.ok(fs.existsSync(path.join(ROOT, file)), `missing file: ${file}`);
    if (file.endsWith(".md")) linked(file).forEach((next) => seen.add(next));
  });
  ["rules.md", "roles.md", "templates/brief.md", "templates/stream.md"].forEach((file) =>
    assert.ok(seen.has(file), `SKILL.md does not lead to ${file}`),
  );
});

test("the old address of the scheme leads to the scheme", () => {
  const [, target] = /content="0; url=([^"]+)"/.exec(read("live.html"));
  assert.equal(target, "scheme/live.html");
  assert.ok(fs.existsSync(path.join(ROOT, target)));
});
