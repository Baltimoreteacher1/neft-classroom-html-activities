# The Language Page Connect

## What this release provides

Connect adds one entry point at `/connect/`. The public page links to guest practice and device-local progress. An enabled environment provides teacher, learner and family access, with the Community Garden Language Mission as the first connected activity. The existing ACCESS Practice Lab, Teacher Hub and short resume codes use their existing storage and authorization.

Teachers sign in with an approved Google account, create a classroom, and make a private card for each learner. A classroom code lets an already signed-in learner join a class. Personal codes expire after seven days and work once. A second-device card leaves existing sessions active. A replacement card revokes them.

Caregivers sign in with the invited Google account, redeem their private invitation code, and choose a learner. The grant applies only to the issuing classroom. Each card prints with a QR code, a URL and a manual code. Use a device camera for scanning. The site never requires a camera or microphone for sign-in.

Assign the Community Garden mission from the teacher dashboard. Learners and caregivers open it from their dashboard, where they can see whether work is underway or complete. Teachers see summary evidence. The recommendation switch can suggest this mission to grades 6–8 when there is no assignment or prior attempt. The suggestion and completion status carry no proficiency or mastery judgment.

## Architecture and dependency map

```mermaid
flowchart LR
    Browser[Connect and registered activity]
    API[Pages Connect API]
    Google[Google OpenID Connect]
    D1[Dedicated Connect database]
    Queue[Encrypted browser save queue]
    R2[Private narration bucket]
    Voice[Approved ElevenLabs workspace]
    Public[Existing public and embedded activities]
    Browser --> API
    API --> Google
    API --> D1
    Browser --> Queue
    API --> R2
    API --> Voice
    Browser --> Public
```

Identity and sessions come first. Classroom ownership and membership govern role actions, assignments and progress. Family access adds a classroom-specific caregiver grant. Voice requires the same classroom authorization plus a consented, verified and approved voice. The progress adapter, narration service and dashboards consume these rules on the same origin.

| Component | Source |
| --- | --- |
| Identity, sessions, API and grants | `functions/api/connect/`, `functions/_lib/connect/` |
| Dedicated D1 migrations | `migrations-connect/` |
| Connect page, controls and invitation cards | `tools/lp/site/connect-page.mjs`, `lp/assets/connect-ui.js` |
| Activity state adapter | `lp/assets/connect-progress.js`, `lp/assets/mission.js` |
| Voice verification, cache and budget | [Voice provider and rollout guide](connect-voice.md) |
| Local synthetic staging | `tools/lp/connect/staging.mjs` |

## Activity coverage

| Experience | Connect scope | Evidence and limits |
| --- | --- | --- |
| Community Garden Language Mission | Classroom identity, assignment, exact progress, offline queue and one eligible instructional narration segment | Local browser flow covers teacher assignment, learner resume across devices and caregiver access. The teacher voice path uses a synthetic backend fixture. Original listening examples retain their existing speakers. |
| Connect dashboards | Teacher ownership, student sessions, classroom-scoped caregiver access and summary reports | Chromium role flows, keyboard, phone and desktop layouts. Playwright WebKit covers teacher flow at phone width. |
| Family guide and Luma | Public links from Family Connect | Separate public experiences with their existing practices. |
| ACCESS Practice Lab, Book Studio, Math Literacy, Muse, Future Language, Language Adventures, other games and practice | Existing public, local or legacy classroom mode | No Connect passport or personalized teacher narration integration yet. |
| SCORM, iframes, HTML exports and existing short resume codes | Existing contracts | No Connect dependency or new credential exchange. Route and teacher gate contracts were exercised locally. |

To register another activity, provide a stable activity ID, versioned schema and server validator. Implement state serialization and restoration, including drafts and answer location if approved for the activity. Use the progress API only within an authorized learner/classroom context. Check guest mode, reload, conflict, offline reconnect and revocation with a synthetic learner before reporting integration. Send approved narration keys only. Register teacher voice segments in the server catalog and keep multi-speaker or assessment audio under the activity’s instructional contract.

## Setup and release

Run `node tools/lp/connect/staging.mjs 4842` and open `http://localhost:4842/connect/` in Chromium. The loopback fixture uses an in-memory database. Teacher sign-in uses `teacher@example-test.edu`. Use `synthetic-family@gmail.com` for caregiver invitations. The fixture simulates the Google exchange and discards records on exit.

Production defaults to off. An approved staged activation requires a dedicated D1 binding named `CONNECT_DB` and isolated preview storage. Apply migrations from `migrations-connect/` in order. The existing student-progress database has its own migrations. Configure the exact `CONNECT_ORIGIN`, a high-entropy `CONNECT_PRIVACY_KEY`, Google client credentials and a Google redirect URL ending in `/api/connect/auth/callback`. For Teacher Connect, configure a reviewed `CONNECT_TEACHER_EMAILS` or `CONNECT_TEACHER_DOMAINS` list. Put secrets in deployment bindings.

`CONNECT_ENABLED` controls the entire authenticated service. Individual switches are `CONNECT_TEACHER`, `CONNECT_STUDENT`, `CONNECT_FAMILY`, `CONNECT_ASSIGNMENTS`, `CONNECT_PROGRESS`, `CONNECT_RECOMMENDATIONS` and `CONNECT_VOICE`. Enable them only after checking the corresponding dependencies. Assignments can open public practice when Connect progress is disabled. Voice also requires the private bucket, verified provider accounts and spending caps described in the voice guide. Production source releases go through `ALLOW_DEPLOY=1 npm run ship -- <commit>`.

To stop collection and access, turn off `CONNECT_ENABLED` in the affected environment. Turn off `CONNECT_VOICE` to stop teacher synthesis alone. If source rollback is needed, use a Git revert and ship the revert through the same command. Preserve the dedicated database during triage. Apply the approved record-deletion policy separately.

## District review and pilot

Connect stores pseudonyms, opaque learner IDs, classroom names and grade bands, assignment metadata, role grants, and activity state. Free-text drafts can contain personal information. Teachers should ask learners to leave identifying information out of instructional responses. Google provides verified adult account identity. Connect stores a stable provider subject and a keyed digest of the email address. Teacher voice synthesis sends only approved instructional scripts. The voice provider receives no learner records from Connect.

Personal codes and device-session credentials are stored as hashes. The browser session uses a Secure, HttpOnly, same-site cookie. OAuth uses state, PKCE and a validated ID token from the provider token endpoint. Same-origin request checks and database-backed throttling protect credential exchanges. Private API responses use `no-store`. The connected activity queue encrypts progress for the active session, and sign-out clears access on the device. Previously downloaded or printed material follows the device’s own storage and print controls.

A classroom archive blocks further access while retaining records. Expired invitations, OAuth states, sessions and throttle counters are pruned on later sign-ins. Progress and retry receipts cascade when their membership is deleted from the dedicated database. Automated classroom retention, district export and deletion workflows, restore drills, and institution-wide administration remain pending. Confirm records access and correction processes, retention, authorized teacher and caregiver verification, translations for consent and recovery, vendor agreements, and required consent before using real learner records. Federal guidance distinguishes school authorization, permitted educational purposes and direct control of education records. [U.S. Department of Education guidance](https://studentprivacy.ed.gov/faq/i-want-use-online-tool-or-application-part-my-course-however-i-am-worried-it-violation-ferpa) · [FTC guidance](https://www.ftc.gov/system/files/ftc_gov/pdf/Policy%20Statement%20of%20the%20Federal%20Trade%20Commission%20on%20Education%20Technology.pdf)

Start the approved classroom pilot with one teacher, a small set of learners and invited caregivers. First measure existing setup time and how long it takes to find and resume an assignment. Then observe classroom creation, student card sign-in, a switch to a second device, family resume and teacher interpretation of the evidence. Suggested targets are classroom setup within two minutes after sign-in, at least 9 of 10 accurate resumes, and at least 8 of 10 families finding assigned practice within one minute. Check whether students can apply the same claim-and-evidence move in a fresh task. Collect teacher, student and caregiver feedback without names. Stop the pilot if access scope or record recovery fails. No classroom pilot or instructional efficacy measurement has taken place.

## Infrastructure assumptions

| Teachers / learners | D1 writes/month at 48 saves per learner and 5 billable writes per save | Draft and receipt payload estimate |
| --- | ---: | ---: |
| 1 / 60 | 14,400 | 0.82 MB |
| 10 / 600 | 144,000 | 8.2 MB |
| 100 / 6,000 | 1,440,000 | 82 MB |
| 1,000 / 60,000 | 14,400,000 | 822 MB |

Storage assumes one current 4 KiB snapshot plus 48 receipts estimated at 200 bytes per learner. The estimate excludes indexes, backup storage, existing workloads and accumulated historical receipts. The largest scenario averages roughly 600,000 writes per school day in a 24-day learning month, above D1 Free’s 100,000 daily write limit and below the Workers Paid included 50 million monthly writes. Confirm usage on isolated staging before budgeting. Voice has separate provider and R2 costs. [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/)

## Reproduce the local checks

```sh
node --test functions/api/connect/accounts.test.mjs tools/lp/connect/voice.test.mjs
node tools/lp/connect-e2e.mjs --webkit
node tools/lp/connect/interface-e2e.mjs
node tools/lp/connect/voice-browser.mjs
node tools/lp/connect-progress-e2e.mjs
npm run validate:lp
npm run validate:auth-contract
npm run validate:route-contract
```

Automated axe, Playwright WebKit and viewport emulation cover the tested flows. Physical-device, ChromeOS and manual screen-reader testing are pending.
