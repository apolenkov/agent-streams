// ESLint for the repository: the shared standard, its folder structure and the names a browser provides.
import { defineConfig } from "eslint/config";
import globals from "globals";

import { standardEslintConfig } from "./standards/eslint.ts";
import { layoutConfig } from "./standards/layout.ts";

export default defineConfig([
  ...layoutConfig({ rootDir: import.meta.dirname }),
  ...standardEslintConfig({ rootDir: import.meta.dirname, browserGlobals: globals.browser }),
  {
    // The page loads these files with a plain script tag, so that it opens from the disk.
    files: ["scheme/*.js", "dashboard/**/*.js"],
    languageOptions: { sourceType: "script" },
  },
]);
