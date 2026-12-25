# For the agent that changes this repository

- What a skill is — [SKILL.md](SKILL.md); stream rules — [rules.md](rules.md); models — [roles.md](roles.md).
- The diagram page — `scheme/`: blocks and arrows in `scheme/story.js`, steps in `scheme/steps.js`, tip texts in `scheme/notes.js`, the palette in `scheme/colors.js`, the shapes of all this data in `scheme/types.js`, drawing in `scheme/draw.js`, playing the steps in `scheme/play.js`, tips in `scheme/live-tips.js`. These are plain scripts with no build step; the tag order in `scheme/live.html` is the load order and matters.
- Checks: `npm test` (Node 22.10 or newer, no packages to install). It also measures coverage and verifies that the tests fail on broken code. `npm run types` (needs `tsc`) checks the scheme files against `scheme/types.js`: a misspelled or missing data field turns red.
- This is a public repository: no personal or work names, addresses or secrets here.
