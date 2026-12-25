# For the agent that changes this repository

- What a skill is — [SKILL.md](SKILL.md); stream rules — [rules.md](rules.md); models — [roles.md](roles.md).
- The diagram page — `scheme/`: blocks and arrows in `story.js`, steps in `steps.js`, tip texts in `notes.js`, signs in `looks.js`, the list of changes in `updates.js`; drawing in `draw.js`, playing the steps in `play.js`, tips in `live-tips.js`. These are plain scripts with no build step, because the page opens from the disk.
- One place for each thing: colors in `:root` of `scheme/live.css`, words that several files say in `scheme/rules.js`, functions that several scripts need in `scheme/page.js`, the meaning and the type of every field in `scripts/scheme-types.ts`.
- The data files read nothing but `rules.js`, so their order in `scheme/live.html` is free; a test checks that every script stands below what it reads.
- Checks: `npm ci`, then `npm test` (Node 24.2 or newer): the shared code standard, types, lint, format, spelling, names, layers, unused code, copies and the tests in `scripts/`, which also measure coverage and verify that they fail on broken code. `npm run typecheck` checks the scheme files against `scripts/scheme-types.ts`: a misspelled or missing field, name or reference turns red, and `scripts/types.test.ts` proves it on every file.
- `standards/` is a copy of a shared standard with a checksum: never edit it. What does not apply here is in `standards.local.json`, with a reason. No linter exceptions, no switching comments, no `--no-verify`.
- The packages are for the checks only: the page and the skill use none.
- This is a public repository: no personal or work names, addresses or secrets here.
