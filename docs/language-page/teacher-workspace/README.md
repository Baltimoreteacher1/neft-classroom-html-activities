# Teacher workspace

Free, no account, on this device. Everything a teacher types or imports stays in the browser unless they copy a link or download a file.

## Pages

| Page | What a teacher does | Script |
| --- | --- | --- |
| `/strategies/start/` | Picks up the week: create, find, or continue | `pages/week.js` |
| `/strategies/find/` | Answers two or three questions, or opens the whole map (`#all`, printable) | `pages/find.js`, rules in `flow.js` |
| `/strategies/lesson/` | Turns slides, a document, a PDF, a curriculum row or an activity into a lesson; edits, previews, teaches, shares | `pages/lesson.js`, `lesson/` |
| `/strategies/week/` | Plans five days, copies student links, notes how it went, carries work into next week | `pages/week.js`, `week-model.js` |
| `/strategies/curriculum/` | Imports a scope, checks it, maps its language, updates it later | `pages/curriculum.js`, `curriculum/` |
| `/strategies/downloads/` | Saves a week packet, conference kit set or family letter set as one Word file or PDF | `pages/downloads.js`, `bundle-model.js` |
| `/strategies/packs/` | Eight weekly packs, released by the site owner on 2026-12-16 and not yet reviewed by a person | `pages/packs.js` |
| `/practice/lesson/` and two sample lessons | What students play, with no sign-in | `pages/lesson-play.js`, `lesson/player.js` |
| `/strategies/account/` | Optional Google sign-in: syncs week outlines, teams, sign out, delete account | `pages/account.js`, `pages/acct-team.js`, `account-sync.js` |

## Switches

On in production since 2026-12-16 (`wrangler.toml`): `WORKSPACE_PACK_NOTES`, `WORKSPACE_ENABLED`, `WORKSPACE_SYNC`, `WORKSPACE_TEAMS`, with Connect's `CONNECT_ENABLED`, `CONNECT_TEACHER` and `CONNECT_TEACHER_OPEN`. Everything is free and nothing is metered. Billing, plan limits, staff grants and narration stay off, and the first three cannot exist in production.

All switches:

`WORKSPACE_ENABLED`, `WORKSPACE_SYNC`, `WORKSPACE_ENTITLEMENTS`, `WORKSPACE_BILLING_SANDBOX`, `WORKSPACE_TEAMS`, `WORKSPACE_STAFF_GRANTS`, `WORKSPACE_PACK_NOTES` (teacher notes and sample answers for approved packs; anyone on the site could request them, so decide before turning it on), `WORKSPACE_SOURCE_IMPORT`. Billing, the school pilot and staff grants also refuse to run in production in code. See `operator-runbook.md`.

## How a lesson is made

1. The file is read in a worker in the browser. Macros, encrypted files, oversized files and scans are refused with a way forward. Lines that look like student information must be taken out first.
2. Rules in `lesson/facts.js` and `lesson/build.js` look for a ratio, goals, words, a common mistake and questions. Nothing is sent to an AI service.
3. Each step keeps a pointer to the slide, page or row it came from. A step with no pointer says it came from a template.
4. A person ticks what they checked. Only then do the link, file, paper and family note open.
5. `compile()` builds the student copy from an allowed list of fields. Notes, sources, approvals and plain answers are not in it.

A changed curriculum row names the steps that used the old words. The lesson and any link already shared stay as they were.

## Checks

`npm run test:workspace`, `npm run validate:lesson-player`, `npm run verify:workspace-browser` (add `-- --browser webkit`), `node tools/lp/curriculum/curriculum-e2e.mjs`, `node tools/lp/workspace/account-e2e.mjs`, `node tools/lp/workspace/downloads-e2e.mjs`, `node tools/lp/packs/packs-e2e.mjs`.

## Rollback

The pages are additive. Revert the feature commits and rebuild with `npm run build:lp`. Saved plans stay in `lp:workspace` in the browser and nothing else reads that key.

## Known limits

- Pictures from slides are not copied into lessons. The editor lists them so the teacher can describe them.
- The ratio model is the only mathematical model. Other topics use sorting, ordering, explaining and activities.
- A student link holds the whole lesson, so a long lesson makes a long link. The editor warns and offers the file.
- Answers are kept off the page, not secured.
