// The type check of scheme/ has to see a typing error in every file: each case spoils one word of one script.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import ts from "typescript";

import { read, ROOT } from "../files.ts";

const SCHEME = join(ROOT, "scheme");

const { config } = ts.readConfigFile(join(ROOT, "tsconfig.scheme.json"), (path) =>
  ts.sys.readFile(path),
) as { config: unknown };
const { fileNames, options: strict, errors } = ts.parseJsonConfigFileContent(config, ts.sys, ROOT);
/** The declarations of the browser are not ours: skipping them makes every case several times faster. */
const options: ts.CompilerOptions = { ...strict, skipLibCheck: true };

/** The library and the unspoiled scripts are read once for all cases. */
const parsed = new Map<string, ts.SourceFile | undefined>();

/** The messages of the type check when this text stands in place of one script. */
function typeErrors(spoiledFile = "", text = ""): string[] {
  const host = ts.createCompilerHost(options);
  const parse = host.getSourceFile.bind(host);
  host.getSourceFile = (name, languageVersion) => {
    if (name === spoiledFile) return ts.createSourceFile(name, text, languageVersion);
    if (!parsed.has(name)) parsed.set(name, parse(name, languageVersion));
    return parsed.get(name);
  };
  const program = ts.createProgram({ rootNames: fileNames, options, host });
  return ts
    .getPreEmitDiagnostics(program)
    .map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, "\n"));
}

type Typo = readonly [file: string, right: string, wrong: string];

const TYPOS: readonly Typo[] = [
  ["page.js", "found === null", "fuond === null"],
  ["rules.js", "phoneQuiet:", "phoneQuite:"],
  ["story.js", 'title: "You"', 'titel: "You"'],
  ["story.js", 'id: "phone"', 'id: "phoen"'],
  ["story.js", "stages: [", "staegs: ["],
  ["story.js", 'kind: "err"', 'kind: "eror"'],
  ["story.js", 'color: "slate"', 'color: "salte"'],
  ["story.js", '"40 305 180 130"', '"40 305 180"'],
  ["steps.js", "errands:", "erands:"],
  ["steps.js", '"plan-opus"', '"plan-opsu"'],
  ["steps.js", 'tone: "bad"', 'tone: "bda"'],
  ["steps.js", "RULES.writers", "RULES.writes"],
  ["notes.js", "program:", "progam:"],
  ["notes.js", " dis: {", " dsi: {"],
  ["looks.js", 'color: "violet"', 'color: "voilet"'],
  ["updates.js", "lines:", "lins:"],
  ["live-tips.js", "tips[id].why", "tips[id].whi"],
  ["draw.js", "guard, soon }", "gaurd, soon }"],
  ["draw.js", '"later"', '"latter"'],
  ["play.js", "step.note", "step.noet"],
];

test("the type check reads every script of scheme/ and finds nothing wrong", () => {
  assert.deepEqual(errors, []);
  const scripts = readdirSync(SCHEME).filter((name) => name.endsWith(".js"));
  assert.deepEqual(
    fileNames.filter((name) => name.startsWith(SCHEME)).toSorted(),
    scripts.map((name) => join(SCHEME, name)).toSorted(),
  );
  assert.deepEqual([...new Set(TYPOS.map(([file]) => file))].toSorted(), scripts.toSorted());
  assert.deepEqual(typeErrors(), []);
});

for (const [file, right, wrong] of TYPOS) {
  test(`the type check catches ${wrong} in ${file}`, () => {
    const path = join(SCHEME, file);
    const source = read(join("scheme", file));
    assert.ok(source.includes(right), `${right} is not in ${file}`);
    assert.notDeepEqual(typeErrors(path, source.replace(right, wrong)), []);
  });
}
