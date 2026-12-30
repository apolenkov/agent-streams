# Contributing

This repository is in English: tests fail on Cyrillic in any file outside the allow list in `scripts/language.test.ts`. If a file really needs Russian (a translation next to the original, Russian data or examples), add its path to that list with a one-line reason.

Follow [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) when participating. Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Local checks

Install [Gitleaks 8.30.1](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) before testing or committing. On macOS run `brew install gitleaks` and check `gitleaks version`. If the version differs, download the matching release archive. Run `shasum -a 256 FILE` (replace `FILE` with the downloaded archive), then compare the result with the checksum file from that same release before using it.

The commit hook scans staged changes. The push hook scans outgoing commit diffs (including merge resolutions), messages and annotated tags. Both hooks redact findings and block the operation if the scanner is unavailable or fails. Inline allow comments and local ignore files cannot suppress findings.

If a scan reports a finding, revoke the credential, remove it from the staged changes and every affected outgoing commit or tag, then retry.

In a Git worktree, prefer a clean `npm ci` for its own `node_modules`.
On the same APFS volume, a copy-on-write clone of a clean dependency directory from the same lockfile and Node.js version is an alternative.
Do not symlink `node_modules` to another worktree: ESLint and untracked-directory checks expect a local dependency directory.

## Running tests

Use Node.js 24.2 or newer and Gitleaks as described above. In a clean clone, follow the [check setup in the README](README.md#run-the-checks): `npm ci` installs the check packages and Git hooks, and `npm test` runs the static checks and unit tests. For live diagram changes, also run `npm run test:browser`. Report the commands and results, including any checks you could not run.
