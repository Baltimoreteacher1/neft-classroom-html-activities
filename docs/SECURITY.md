# Threat model

What is protected: student identity and responses, answer keys, secrets, and the live site.

## Care about

- Student data leaving the device or appearing in logs, URLs, exports or student screens.
- New trackers, analytics, external forms or network submission (needs Joel's approval).
- Answer keys or teacher-only data reachable from a student page.
- Unvalidated input in `functions/` and workers: injection, path traversal, unsafe uploads, missing limits.
- Secrets, tokens or new binding IDs committed or printed.
- Anything that bypasses `scripts/ship.sh` or `scripts/guard-deploy.js`.

## How to judge a finding

Most pages are static and hold nothing sensitive. Say which data is exposed and to whom before
calling something a vulnerability. Accepted decisions are not findings.

Detail: `docs/security/`, `docs/privacy/`.
