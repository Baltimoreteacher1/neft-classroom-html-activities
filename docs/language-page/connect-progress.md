# Connect progress

Community Garden is the reference activity. Launch it from an authorized classroom in Connect. The learner can continue on another device after opening the same classroom. An authorized caregiver can continue for the selected child. The classroom report shows the current step and completion. It excludes drafts, responses and identifiers from other classrooms.

## Activity coverage

| Activity | Identity | Cloud progress | Teacher voice | Offline | Verification |
| --- | --- | --- | --- | --- | --- |
| Community Garden Language Mission | Student or caregiver in the selected classroom | Step, teammate, selected answers, checks, support use, transfer and drafts. A teacher sees a summary. | Listening directions can use an authorized voice when enabled. The fictional voicemail keeps its existing narrator. | Continue in an open authorized tab. The encrypted queue can resume after the browser reauthenticates in the same tab. | `tools/lp/connect-progress-e2e.mjs`, `functions/api/connect/progress.test.mjs`, `tools/lp/mission-e2e.mjs` |
| Other activities and studios | Existing experience | Existing device storage, resume codes or classroom tools | Existing activity audio | Existing activity behavior | Connect coverage still pending |

## Add an activity

1. Register a stable activity ID and a content-aware validator in `functions/_lib/connect/progress.js`. Class assignment launch must link to this same ID.
2. Implement an adapter exposing `activityId`, `schemaVersion`, `serializeState()` and `restoreState(state)`. Accept `null` as a new attempt. Add `migrateState(state, previousVersion)` when a deployed version changes, and extend the server validator before rolling out the migration.
3. Start the SDK with the activity's classroom and, for a family launch, the selected learner. Wait for authorization and restoration before showing the learner's work. Capture meaningful changes including drafts and navigation. Clear private DOM and call `stop()` on sign-out and page hide. The Community Garden integration shows the lifecycle, retry and conflict controls.
4. Keep standalone device persistence in the public activity. An authorized learner can explicitly copy compatible guest work on the same device while their classroom copy is empty. The first upload must still be based on revision zero. Keep guest records out of Connect unless the user opts into this copy.
5. Exercise the actual learner and caregiver flows in a browser. Check the reported evidence and the original activity in guest mode. Where an activity uses Canvas or SCORM, test its existing save and reporting integration separately.

## Sync and retention

The database derives the completion flag from the mission model and records the earliest accepted completion. Each progress write carries the base revision and a unique mutation ID. A repeated mutation acknowledges its original revision. If another device has saved since the base revision, the activity asks the learner which version to keep. The report counts completion once per activity, learner and classroom. Completion is participation evidence. The server does not infer proficiency.

Requests require an active device session and classroom membership. A caregiver also needs a grant for that learner in that classroom. The classroom owner gets summary data. Archive disables access. Removing the membership removes its snapshots and mutation receipts via foreign keys in `migrations-connect/0002_progress.sql`.

Browser queues are scoped to the session, classroom, learner, activity and tab. Authenticated requests derive the queue encryption key with a server secret. The browser keeps that key in memory. IndexedDB stores authenticated ciphertext, its expiry and an opaque index. Session sign-out clears active activity views, removes their working keys and invalidates future key retrieval. Pending ciphertext expires after 30 days and is pruned when the SDK opens. A subsequent authorization is required to unlock a retained queue. An offline cold start can open public practice. Classroom work needs a connection to sign in again. A lost session or a closed tab can make unsynced work unrecoverable.

`GET /api/connect/progress` returns the active snapshot and key material under `Cache-Control: private, no-store`. The service worker caches public files and leaves Connect API requests on the network. The mission generator versions the progress and voice modules independently. Guest practice only loads the public activity runtime. `GET /api/connect/progress/report` returns summaries for the classroom owner. `GET /api/connect/progress/list` returns summaries for the authorized learner or caregiver.

## Local checks

```sh
node --test functions/api/connect/progress.test.mjs tools/lp/mission.test.mjs
node tools/lp/connect-progress-e2e.mjs
node tools/lp/connect-progress-e2e.mjs --webkit
node tools/lp/mission-e2e.mjs
```

Browser tests use disposable synthetic accounts, loopback TLS and SQLite through the repository's D1 adapter. Playwright WebKit is a browser engine check. District device and screen-reader testing remain part of pilot verification.
