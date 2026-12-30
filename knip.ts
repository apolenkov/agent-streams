// Configures knip: files, exports and packages that nothing uses.
import type { KnipConfig } from "knip";

const config: KnipConfig = {
  // The scripts of the page are named in live.html; only the type check reads their contract.
  entry: [
    "orchestrator/cli.ts",
    "scripts/**/*.test.ts",
    "scripts/**/*.spec.ts",
    "scripts/scheme-types.ts",
  ],
  project: ["**/*.ts"],
  // The copy of the shared standard is pinned by its hash; the source repository uses all its exports.
  ignoreIssues: { "standards/**": ["exports"] },
};

export default config;
