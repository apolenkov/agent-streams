// What to run right after installing the skill: the files of SKILL.md and the live scheme page.
// npm test runs these two suites too; this file only gathers them under one command for the reader.
const { execFileSync } = require("node:child_process");
const { test } = require("node:test");

test("the installed files and the scheme page pass together", () => {
  execFileSync(process.execPath, ["--test", "install.test.js", "scheme.test.js"], {
    cwd: __dirname,
    stdio: "inherit",
  });
});
