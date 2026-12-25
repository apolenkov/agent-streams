# For the agent that changes this repository

- What a skill is — [SKILL.md](SKILL.md); stream rules — [rules.md](rules.md); models — [roles.md](roles.md).
- The diagram page — `scheme/`: blocks and arrows in `scheme/story.js`, steps in `scheme/steps.js`, tip texts in `scheme/notes.js`, the palette in `scheme/colors.js`, the shapes of all this data in `scripts/scheme-types.ts`, drawing in `scheme/draw.js`, playing the steps in `scheme/play.js`, tips in `scheme/live-tips.js`. These are plain scripts with no build step; the data files read no other file, so their order in `scheme/live.html` is free, and a test checks that `live-tips.js`, `draw.js` and `play.js` stand below what they read.
- Checks: `npm ci`, then `npm test` (Node 24.2 or newer): the shared code standard, types, lint, format, spelling, names, layers, unused code, copies and the tests in `scripts/`, which also measure coverage and verify that they fail on broken code. `npm run typecheck` checks the scheme files against `scripts/scheme-types.ts`: a misspelled or missing field, name or reference turns red, and `scripts/types.test.ts` proves it on every file.
- `standards/` is a copy of a shared standard with a checksum: never edit it. What does not apply here is in `standards.local.json`, with a reason. No linter exceptions, no switching comments, no `--no-verify`.
- The packages are for the checks only: the page and the skill use none.
- This is a public repository: no personal or work names, addresses or secrets here.
