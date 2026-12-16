# Student accounts

Accounts for students, families and teachers on thelanguagepage.com. They extend Connect (`docs/language-page/connect.md`): the same database (`tlp-connect`), the same session cookie and the same Google sign-in. There is no second identity system.

## Who signs in, and how

| Person                          | Page                  | Proof                                                                  |
| ------------------------------- | --------------------- | ---------------------------------------------------------------------- |
| Student                         | `/connect/`           | Login name (`otter-7K3QM`, about 31 bits) and a 4-digit PIN            |
| Family with a school card       | `/connect/`           | The student's card                                                     |
| Guardian with their own account | `/connect/family/`    | Google, then a permission box for each child                           |
| Teacher                         | `/connect/classroom/` | Google, then approval by the site owner                                |
| Site owner                      | `/connect/admin/`     | A Google address on `CONNECT_OWNER_EMAILS`, signed in within two hours |

Any Google account can still sign in as a teacher for the planning workspace (`/strategies/account/`). That opens no class. `functions/_lib/connect/access.js` asks the database for an approved teacher, inside an organization that is open, on every class request.

## The two locks on real student data

1. `CONNECT_REAL_STUDENTS = "1"` in `wrangler.toml`, shipped as a reviewed change.
2. The owner marks an organization as authorized on `/connect/admin/`, with a written note of who signed and where the agreement is.

Without both, a class holds made-up students only. The server makes their names, refuses typed ones, refuses class codes, and family accounts are closed. Made-up and real students never share an organization. **Read `privacy-readiness.md` before changing either lock.**

## Switches

| Name                                  | Where                                  | Effect                                                                                                       |
| ------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `CONNECT_ACCOUNTS`                    | `wrangler.toml`                        | All of this. `"0"` turns every account page and route off; guest practice and teacher planning accounts stay |
| `CONNECT_REAL_STUDENTS`               | `wrangler.toml`                        | Lock 1 above. Also opens family accounts                                                                     |
| `CONNECT_OWNER_EMAILS`                | Pages secret, never in this repository | Comma-separated Google addresses of the owner                                                                |
| Join requests, saved work, turning in | `/connect/admin/`                      | Stop one part at once, with no release                                                                       |

`CONNECT_STUDENT`, `CONNECT_FAMILY`, `CONNECT_PROGRESS`, `CONNECT_ASSIGNMENTS` and `CONNECT_VOICE` belong to the older one-activity pilot. Leave them off: turning one on closes open teacher sign-in (`oauth.js`).

Do not change `CONNECT_PRIVACY_KEY`. Every PIN is hashed with it, so a new key means a new card for every student.

## How saved work syncs

Activities already save in the browser. `shared/accounts/sync.js` watches the saved keys listed in `shared/accounts/work-keys.js`, sends each changed item with the revision it last saw, and says **Saved** only after the server confirms. If another computer saved first, the server says so, the browser joins the two copies (`merge.js`), and the server keeps the copy that was replaced. A visitor who is not signed in makes no request.

Evidence (`connect_evidence`) is worked out on the server from the saved item. A count the activity did not record stays empty. **Limit:** most activities are marked in the browser, so a student who edits their own browser storage could change a count. Treat counts as practice records, never as grades of record.

On a shared computer, signing out clears the student's saved items and recordings, then puts back any guest work that was set aside. Thirty minutes without use signs out. Work that could not be sent is never dropped without asking.

## Add a new activity

1. Save the student's work with a stable key. Use an allowed prefix, or add one to `work-keys.js`: `accessPracticeLab:v1:<name>` in the lab, `lp:done|writing|said|retell|notes:<activity id>` on front pages. Nothing else is needed for saving and resuming.
2. Give it a stable id. A practice set, lab activity or `sitemap.js` place is picked up by `node tools/lp/accounts/build-registry.mjs`.
3. To show a teacher the student's own answers, save them under one of the shapes `responsesFrom()` in `functions/_lib/connect/evidence.js` reads, and add a test. Until then the registry must say `save`, not `full`.
4. Never put a teacher's data, another person's name or a secret under an allowed key.
5. Run the checks below.

`data/language-page/account-coverage.json` is the coverage report. `full`: saves, resumes and shows answers to the teacher. `save`: saves and resumes; the student writes a note. `open`: can be assigned, saves nothing.

Not connected: pages inside another site's frame (Canvas, SCORM) and the proxied `/studios` app, which keeps its own storage.

## Checks

```sh
node --test tools/lp/accounts/*.test.mjs tools/lp/connect/*.test.mjs
node tools/lp/accounts/accounts-e2e.mjs            # add --webkit, --shots <folder>
node tools/lp/accounts/workers-check.mjs            # the same code on the real Workers runtime
node tools/lp/accounts/build-registry.mjs --check
node tools/lp/accounts/stamp.mjs --check
node tools/lp/accounts/staging.mjs 4850             # look around; everyone in it is made up
```

## Release and rollback

1. Apply new files in `migrations-connect/` by hand, before the code ships: `npx wrangler d1 execute tlp-connect --remote --file migrations-connect/<file>`. `0004_learning.sql` only adds tables and columns, so the code already live keeps working.
2. Take a bookmark first: `npx wrangler d1 time-travel info tlp-connect`.
3. Ship with `ALLOW_DEPLOY=1 npm run ship -- <sha>`.
4. To turn it off: `CONNECT_ACCOUNTS = "0"` and ship. The tables can stay.
5. To undo data: `npx wrangler d1 time-travel restore tlp-connect --bookmark=<bookmark>`. This also undoes teacher sign-ins made since then.

## Running it

- **Approve a teacher:** `/connect/admin/`. The name is only what they typed, so confirm who they are another way.
- **Lost PIN:** the teacher makes a new card. Nobody can look a PIN up.
- **Locked login:** 5 wrong tries wait 5 minutes and 10 wait an hour, for that network only. After 100 wrong tries from anywhere, the name needs a new card.
- **Data request from a school or guardian:** "Answer a written data request" on the owner page. Confirm the request in writing first. Every use is in the audit history.
- **Deletion:** accounts unused for an organization's retention time (400 days unless changed) are deleted by a clean-up that runs at most once a day, when a teacher signs in, or from the owner page. Classes archived for a year go too, unless a student from that class is still active.
- **Suspected breach:** set `CONNECT_ACCOUNTS = "0"` and ship, run `DELETE FROM connect_session` in `tlp-connect`, keep the audit history, and follow the notice terms in the school agreement.
