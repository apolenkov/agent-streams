# Contributing

This repository is in English: tests fail on Cyrillic in any file outside the allow list in `scripts/language.test.ts`. If a file really needs Russian (a translation next to the original, Russian data or examples), add its path to that list with a one-line reason.

## Local checks

Install [Gitleaks 8.30.1](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) before testing or committing. On macOS run `brew install gitleaks` and check `gitleaks version`. If the version differs, use the matching release archive after verifying its checksum.

The commit hook scans staged changes. The push hook scans outgoing commit diffs (including merge resolutions), messages and annotated tags. Both hooks redact findings and block the operation if the scanner is unavailable or fails. Inline allow comments and local ignore files cannot suppress findings.

If a scan reports a finding, revoke the credential, remove it from the staged changes and every affected outgoing commit or tag, then retry.
