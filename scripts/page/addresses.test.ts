// The addresses of the published site: GitHub Pages serves the root of the repository, and none of them may break.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { read, ROOT } from "../files.ts";

/** A published page and the file it is made of. */
const PAGES: ReadonlyMap<string, string> = new Map([
  ["/", "README.md"],
  ["/live.html", "live.html"],
  ["/scheme/live.html", "scheme/live.html"],
  ["/docs/gif/scene.html", "docs/gif/scene.html"],
  ["/AGENTS.html", "AGENTS.md"],
  ["/SECURITY.html", "SECURITY.md"],
  ["/SKILL.html", "skills/streams/SKILL.md"],
  ["/roles.html", "skills/streams/roles.md"],
  ["/rules.html", "skills/streams/rules.md"],
  ["/templates/brief.html", "skills/streams/templates/brief.md"],
  ["/templates/receipt.html", "skills/streams/templates/receipt.md"],
  ["/templates/retro.html", "skills/streams/templates/retro.md"],
  ["/templates/stream.html", "skills/streams/templates/stream.md"],
]);

/** The addresses that _config.yml gives to files, by the path of the file. */
const moved = new Map(
  [
    ...read("_config.yml").matchAll(
      /path: (?<file>\S+) \}\n +values: \{ permalink: (?<page>\S+) \}/gu,
    ),
  ].map(({ groups }) => [groups?.file, groups?.page]),
);

/** Where Jekyll puts a file on its own: a README is the page of its folder. */
const usual = (file: string): string => {
  const page = `/${file.replace(/\.md$/u, ".html")}`;
  return page.replace(/README\.html$/u, "");
};

test("every published page keeps its address", () => {
  for (const [page, file] of PAGES) {
    assert.ok(existsSync(join(ROOT, file)), `missing file: ${file}`);
    assert.equal(moved.get(file) ?? usual(file), page);
  }
});

test("the old address of the scheme leads to the scheme", () => {
  const [, target] = /content="0; url=([^"]+)"/u.exec(read("live.html")) ?? [];
  assert.equal(target, "scheme/live.html");
  assert.ok(existsSync(join(ROOT, target)));
});
