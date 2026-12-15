# Teacher Workspace membership

Status: **off in production**. The Teacher Workspace is a free beta that works without an account. This document covers the optional server part, `/api/workspace/*`: adult accounts, a small sync of plan outlines, a billing sandbox and a school pilot.

Public practice, family pages, printed resources and the on-device workspace never ask this API for permission. If it is down or off, they work as before.

## Code map

| Part | File |
| --- | --- |
| Routes and request checks | `functions/api/workspace/[[path]].js` |
| Switches | `functions/_lib/workspace/features.js` |
| Plans, capabilities, subscription rules | `functions/_lib/workspace/benefits.js` |
| Identity and `me` | `functions/_lib/workspace/account.js` |
| Plan-outline sync | `functions/_lib/workspace/sync.js` |
| Checkout, portal, webhook | `functions/_lib/workspace/billing.js`, `webhook-signature.js`, `provider-stripe.js` |
| School pilot, staff grants | `functions/_lib/workspace/org.js`, `staff.js` |
| Tables | `tools/lp/workspace/migrations/` (binding `WORKSPACE_DB`, separate from Connect) |
| Metering (AI drafts, narration) | `functions/_lib/workspace/meter.js` |
| Narrate my text | `functions/_lib/workspace/narration.js`, `tools/lp/workspace/client/pages/acct-narrate.js`, table `workspace_narration` (migration `0005_narration.sql`) |
| Bundled downloads | `tools/lp/workspace/client/pages/acct-bundle-model.js`, `acct-bundles.js`, `client/conference-set.json` (generated) |
| Account page | `tools/lp/site/account-page.mjs`, `lp/assets/strategies/pages/account.js`, `acct-*.js` |
| Tests, pretend provider, preview API | `tools/lp/workspace/` |

The existing `functions/api/entitlements/status.js` placeholder and the Practice Lab's all-free `entitlements.js` are separate. This feature neither reads nor changes them.

## Switches

Each switch is on only when its value is exactly `1`. With nothing set, `GET /api/workspace/config` answers 200 with every value `false`.

| Variable | Turns on | Also needs |
| --- | --- | --- |
| `WORKSPACE_ENABLED` | Accounts (`me`) | `WORKSPACE_ORIGIN` equal to the site's origin, `WORKSPACE_DB`, `WORKSPACE_PRIVACY_KEY` (32+ characters), Connect's teacher sign-in |
| `WORKSPACE_SYNC` | Plan-outline sync | accounts |
| `WORKSPACE_ENTITLEMENTS` | Enforcing capabilities | accounts |
| `WORKSPACE_BILLING_SANDBOX` | Test checkout, portal, webhook | accounts, preview, the test-mode values below |
| `WORKSPACE_ORG_PILOT` | School teams | accounts, preview |
| `WORKSPACE_STAFF_GRANTS` | Staff grants | accounts, preview, `WORKSPACE_STAFF_SECRET` (32+ characters) |
| `WORKSPACE_NARRATION` | Narrate my text | accounts, preview, `WORKSPACE_ENTITLEMENTS`, Connect voice configured (`CONNECT_VOICE`, `ELEVENLABS_API_KEY`, `CONNECT_VOICE_BUCKET`, `CONNECT_VOICE_PROVIDER_BINDINGS`, both `CONNECT_VOICE_*_CHAR_LIMIT`) |
| `WORKSPACE_SOURCE_IMPORT` | Reading a public page (`source`) | nothing here; see the curriculum import work |

"Preview" means `WORKSPACE_ENV` is `local` or `staging`. Any other value, or none, is production. Billing, school teams, staff grants and narration do not exist in production whatever the other variables say.

`WORKSPACE_ENTITLEMENTS` has no effect in production. Nobody could hold a grant there, so it would only take the free beta's extras away.

Billing needs all three of `WORKSPACE_STRIPE_SECRET_KEY` (`sk_test_` or `rk_test_`), `WORKSPACE_STRIPE_WEBHOOK_SECRET` (`whsec_`) and `WORKSPACE_STRIPE_PRICE_TEACHER` (`price_`). A live key, or a missing value, leaves billing off and no request is sent. The adapter also refuses any object the provider marks as live mode. **Going live is a later, reviewed code change**, not a setting.

## Who may use it

Identity is Connect's adult teacher session. There is no other sign-in. Student and family sessions get `403 adults-only` on `me`, `sync`, `billing`, `org` and `staff`. `config`, `pack-notes` and `source` need no sign-in and do not read the session at all.

Rows are keyed by Connect's random adult id. No name, email address or student record is stored in `WORKSPACE_DB`.

## Capabilities

| Plan | `adult_sync` | `expanded_packs` | `team_sharing` | `ai_drafting` | `team_library` | `bundle_exports` | `narration` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Free beta (entitlements off) | yes | yes | yes | yes | yes | yes | yes |
| `teacher` | yes | yes | | yes | | yes | yes |
| `school` (a seat in a team) | yes | yes | yes | yes | yes | yes | yes |
| Signed in, no grant (entitlements on) | | | | yes | | | |

Plans map to named capabilities. There are no ranks. A grant comes from one of three sources: a subscription, staff, or a school seat. The subscription row and the seat row are themselves the grant; only staff grants have a table of their own, so no copy can fall out of step.

`expanded_packs` is reported but nothing checks it yet. `team_library`, `bundle_exports` and `narration` are checked only by the features that need them, and each of those features is preview-only (see the switches).

### Monthly allowances

Counted per adult id per calendar month in UTC. When several grants are in force, the largest allowance applies; they never add up. All numbers are defaults chosen for the preview, not commitments.

| Who | AI drafts (`ai_drafts`) | Narration characters (`narration_chars`) |
| --- | --- | --- |
| Free beta (entitlements off) | not metered | not metered (narration itself needs entitlements on) |
| Signed out | not metered here; the route's per-IP caps are the limit, as before | none: narration needs an account |
| Signed in, no grant | 25 | 0 |
| `teacher` | 300 | 60,000 |
| `school` | 600 | 120,000 |

One AI draft is one accepted teacher request on a metered route. Narration counts the characters of text sent to the provider; a cache hit costs nothing.

`allowance()` in `benefits.js` is the one answer to "may this account do X, and how much is left". It is pure: the caller passes what was used.

## Subscription rules

`subscriptionAccess()` in `benefits.js` is the one place these live.

| Situation | Access | Shown as |
| --- | --- | --- |
| `trialing` | yes | trial, with its end date |
| `active` | yes; three days past the period end while a renewal notice may be late, then no | active, then unconfirmed |
| `past_due` | yes for 7 days from the start of the unpaid period, then no | past due |
| `unpaid`, `paused`, `incomplete`, `incomplete_expired` | no | the same words |
| Cancellation scheduled | yes until that date, then no, even if no event arrives | ending, then ended |
| `canceled` | no | ended |
| Full refund | no for the period that charge paid for | refunded |
| Partial refund | no change | unchanged |
| Reinstatement | a new paid period or a new subscription counts again; staff can also grant | active |
| A status or price we do not know | no | unknown |

Reading, exporting and deleting one's own saved outlines is allowed in every row. Only saving needs `adult_sync`.

## Billing sandbox

- The browser sends a plan id and nothing else. Price, customer and return addresses come from the server.
- Checkout and the portal are the provider's own pages. There is no card form on this site.
- Before opening a checkout the server asks the provider whether a subscription already exists, and refuses a second one.
- Repeated clicks within ten minutes use the same idempotency key and get the same checkout.
- Coming back from checkout changes nothing. Access changes when the server has read the subscription from the provider.

The webhook, in order: size limit (256 KB), signature over the raw body, event shape and test mode, event type. An unsupported type gets 200 and is not recorded. A supported event is written to the ledger as `received`, the current subscription is **fetched from the provider** and stored, and only then is the event marked finished. This gives:

- duplicates: a finished event id is skipped;
- out-of-order delivery: the payload's state is never used, and an answer to an older question cannot replace a newer one;
- a crash or provider failure part-way: the answer is 503, the row stays `received`, and the provider's retry repeats the work.

The ledger holds event id, type, times and outcome. No payload, amount or personal detail.

### What was checked against Stripe's documentation (2026-12-15)

| Fact | Source |
| --- | --- |
| Newest stable API version `2026-11-18.endive`, pinned as `Stripe-Version` | `docs.stripe.com/changelog` and the request examples in the API reference |
| `POST /v1/checkout/sessions` with `mode=subscription`, `line_items[0][price]`, `line_items[0][quantity]`, `success_url` | `docs.stripe.com/metadata/use-cases`, `/payments/checkout/migration` |
| `POST /v1/billing_portal/sessions` with `customer`, `return_url`; response `url` | `docs.stripe.com/api/customer_portal/sessions/create` |
| `current_period_start` and `current_period_end` are on `items.data[]`, not the subscription, since `2025-03-31.basil` | that version's changelog entry |
| Under flexible billing the portal sets `cancel_at` and leaves `cancel_at_period_end` false, so both are read | `docs.stripe.com/billing/subscriptions/billing-mode/compare` |
| Subscription status values, including `paused` | `docs.stripe.com/api/subscriptions/object` |
| `charge.refunded` is true only for a full refund | `docs.stripe.com/api/charges/object` |
| Idempotency keys: up to 255 characters, kept at least 24 hours | `docs.stripe.com/api/idempotent_requests` |
| Signature header: `t`, one or more `v1`, unsigned extra entries to ignore; only `v1` authenticates | `docs.stripe.com/events/manage-webhook-endpoints` |
| Signed text is `<t>.<raw body>`, HMAC-SHA256, default tolerance 300 seconds | `stripe-node` `src/Webhooks.ts`; the current guide no longer describes the manual steps |

**Not verified:** no request has been made to Stripe. The adapter was tested against fixtures shaped like the documentation. Stripe now recommends "thin" events for new integrations. Snapshot events are used here because the code reads only an id from them and fetches the rest.

### Known limits

- A refund is matched to a subscription by customer and charge date, because a charge no longer names its invoice or subscription.
- Two checkout pages opened more than ten minutes apart could both be completed. The site would use the newest open subscription, and staff would have to cancel the other.
- Disputes (chargebacks) are not handled.

## Metered teacher AI

`functions/_lib/workspace/meter.js`, table `workspace_usage` (migration `0002_usage.sql`).

Narration is metered by character (`narration_chars`) through the same `meter()`, only on a cache miss; see "Narrate my text".

Metered routes: the AI guard's routes with task kind `teacher-draft`, audience `teacher` and no recorded exception: `studio/ai`, `experience-compile`, `plan-notes/annotate`, `language-guide/insights`. Routes that read student work (grading, screener) carry an exception and are not metered, so nothing about a student is keyed to an account. Student, family and answer-from-authored routes never import the meter; a test checks every importer.

The unit is one accepted teacher request: it has passed the route's own sign-in, input checks and per-IP caps, and is about to call the model. A model failure after that still counts.

| Situation | What happens |
| --- | --- |
| Entitlements off (always in production) | Unmetered. The usage store is not read or written. |
| Signed out, or a non-teacher session | Unmetered here. The route's own sign-in and per-IP caps apply, as before. |
| Signed in, within the allowance | Recorded and allowed, in one statement, so requests sent together cannot overspend. |
| Over the allowance | `429 {error: "quota", message, action: {label, href}}`: one sentence and one button to the account page. |
| More than 20 requests in 10 minutes from one account | `429 {error: "slow-down"}`, apart from the monthly allowance. |
| Plan does not include the capability | `403 {error: "not-included"}` |
| Usage store down | `503 {error: "usage-unavailable"}`: these adult routes fail closed. No student route calls the meter. |

The table holds adult id, quota, month, route and a number. No prompt, output, passage or name.

Draft routes never give a unit back: a reply that the output guard blocks, that does not parse, or that the teacher cancels was still billed by the provider, and refunding it would let the allowance be bypassed. `refund()` exists only for a refusal made before any provider spend (narration's site cap or a duplicate in flight). A store failure is logged as the error's name and the route only.

**Open decision (before any pilot):** signed-out callers, and callers who use a class passcode or the site key instead of a Connect session, are not metered here. That keeps everything free today exactly as it is, but it means a monthly allowance only binds signed-in teachers. Before entitlements are ever enforced, decide whether the metered routes should require a Connect teacher session or carry a per-IP monthly cap.

## Bundled downloads

A card on the preview account page. It exists only when accounts are on (`WORKSPACE_ENABLED` and its needs, preview only, because the account page is built only for the preview) **and** `GET me` lists `bundle_exports`. Signed out, accounts off, production, or a signed-in teacher whose plan lacks it: the card is not in the page. In the free beta (entitlements off) everyone has it, and nothing on it mentions a price.

| Bundle | Contents | Word | PDF |
| --- | --- | --- | --- |
| Week packet | One week plan saved in this browser: an overview, then one page per school day with each item's title, support, minutes, link and the teacher's note | `.docx` | print sheet |
| Conference-kit set | The chosen grade bands (none chosen = all four) from the printed guides: how the conference goes, each subject's focus and questions, phrases, what to bring, family rights; English with Spanish under it | `.docx` | print sheet |
| Family-letter set | Every informational letter in English, Spanish or French, one per page, with the teacher's saved name, school and contact. Student names stay blank. Notice drafts are left out: they need school approval | `.docx` | print sheet |

- Built in the browser from what is already there; nothing is sent to the server. Word files use `makeDocx` from `lp/assets/strategies/export.bundle.js` (the same function as every other Word download); the PDF is the same model as a print sheet with the Word file's type and spacing (Arial 12 pt, 6 pt after paragraphs, one page break per section). "PDF" means the browser's print window and Save as PDF; there is no PDF library in the browser.
- `conference-set.json` comes from `tools/lp/conference-kit/model.mjs`, the model the printed guides use: `node tools/lp/workspace/build-bundle-data.mjs` writes it, `--check` and `bundles.test.mjs` fail when it is stale.
- Every single-item export is unchanged: the week page's print, the letters page, the conference kit's own Word and PDF files, and Strategy Studio's Word and PowerPoint downloads. Nothing under `lp/` or `functions/` names a bundle (a test checks).
- Known limit: the Word files carry no document language (the shared `makeDocx` does not set one), and a browser-printed PDF is tagged only if the browser tags it.

## Narrate my text

`functions/_lib/workspace/narration.js`. Cost estimate, limits and open questions: `docs/language-page/paid-readiness/narration-cost.md`.

| Route | Body | Answer |
| --- | --- | --- |
| `POST narrate` | `{text, locale: en or es}`, nothing else | `{hash, cached, remaining?}` |
| `GET narrate/<hash>` | | `audio/mpeg`, `private, no-store` |

| Situation | Answer |
| --- | --- |
| Signed out / student or family session | `401 sign-in` / `403 adults-only` |
| Body not exactly `{text, locale}`, empty, over 400 characters, control characters | `400 invalid-body` |
| Text looks like it names or identifies a student | `422 looks-personal` with one sentence |
| Plan without `narration` | `403 not-included` |
| No active, approved Connect voice for that language | `409 no-approved-voice`, with a link to Connect |
| Cache hit | `200`: no provider call, nothing counted |
| Miss: provider voice check fails | `503 narration-unavailable`: nothing counted |
| Miss: allowance used, rate limit, usage store down | the meter's `429 quota`, `429 slow-down`, `503 usage-unavailable` |
| Miss: Connect's site or teacher character cap reached, or synthesis fails | `503 narration-unavailable` (the characters were counted) |
| Playback by anyone other than the maker or a member of a school team the maker is in, or after the maker's voice is paused or withdrawn | `404` |

The voice is always the teacher's own Connect voice; a request cannot name one. Audio is stored in Connect's private voice bucket under the voice profile's prefix, so Connect's withdraw-and-delete removes it. `workspace_narration` holds the adult id, a keyed hash, the language, a character count and a time; never the text. The account page offers the browser's own voice beside it: no server call, no allowance.

## Plan-outline sync

Accepted, and nothing else:

```
plan  = { id, weekOf: "YYYY-MM-DD", items: [ { kind: activity|strategy|pack, ref, rev (packs only), day: 0-4,
          support: pictures|frames|independent, order } ] }
prefs = { language: en|es, support: pictures|frames|independent, density: comfortable|compact }
```

A request with any other key is refused whole. Titles, notes, drafts, curricula, rosters, writing, scores and voice have no field. The check is on shape: a teacher could still type something into an id, which is why ids must come from the app and never from a text box.

Each save names the revision it started from (`0` for new). If the stored copy has moved on, the answer is `409 conflict` with the current copy. Limits: 60 plans, 60 items each.

No page sends plans to this API yet. The account page shows the count, exports and deletes.

### Lesson outlines

`functions/_lib/workspace/sync-lesson.js`. The shape of a lesson, never its words:

```
lesson = { id, steps: [ { kind: read|predict|model|claim|groups|sort|sequence|explain|apply|activity,
           origin: source|teacher|template|activity, support: pictures|frames|independent, order: 0-11 } ],
           ratio: null | { look: drink|paint|counts, base: [1-1000, 1-1000] },
           vocabulary: [ up to 24 words or short phrases, letters only, 40 characters each ],
           sources: [ { kind: activity|strategy|pack, ref } | { kind: page, ref: a path on this site } ] }
```

Titles, scene text, notes, answers, class lists and pictures have no field. Each vocabulary entry must be a term from the curated glossary (`data/family-glossary.json`, English or Spanish; generated into `vocab-allowlist.generated.js` by `tools/lp/workspace/build-vocab-allowlist.mjs`, checked for staleness by a test) and is stored lower-cased; the identifier checks stay as a second line. A `page` source is a plain path on this site: no query, fragment or escapes. Limits: 120 lessons, 12 steps, 12 sources, 4 KB stored.

Records are versioned like plans. A save over an older revision gets `409 conflict` with the current copy, which a page shows as "A newer copy is on another device" with a choice to keep either. Keeping this device's copy saves over the revision just shown, so the last write wins. `sync/remove` takes `kind: "lesson"`. Reading, export and delete work in every subscription state. Migration `0003_sync_lessons.sql` rebuilds the sync table to allow the new kind.

No page sends lessons to this API yet either; the lesson editor stays on-device until that is wired and reviewed.

## School team library and quote

`functions/_lib/workspace/org-library.js`, table `workspace_org_item` (migration `0004_team_library.sql`). Preview only, with the school pilot.

- Seated members share lesson outlines (the sync shape) and curriculum scopes (`{id, items: [{kind, ref, week 1-40, order}]}`) under a grade, K to 12. Up to 200 items per school.
- An owner marks an item "approved for our team". Who (a member id, shown to them as "you" when it is theirs) and when are stored. Changing the item clears the approval, because the lead approved the earlier version.
- The owner, or whoever added an item, may change or remove it; a colleague gets `403 not-yours`, and the original adder is kept. Members without a seat neither read (`GET org/library` answers `403 no-seat`) nor add. The 200-item cap counts new items only, so a full library can still be edited.
- Seats, invites and their seven-day expiry are as before. A team always keeps one owner.
- `GET org/quote?id=&seats=` (owners only) returns every figure for the printable quote and purchase-order sheet: reference, school, dates, seats, price per seat, total. The prices are the ones on the School Quote that was live until 2026-11-23 (tag `paid-plans-last-live`): $120 per seat per year, $96 from 20 seats. The sheet says they are preview figures and not an offer.

Every query runs after the caller's own membership row is found, so another school's items answer 404, like items that never existed.

## Routes

| Route | Body | Answer |
| --- | --- | --- |
| `GET config` | | flat booleans: `account sync entitlements billing org staff narration packNotes sourceImport` |
| `GET me` | | `signedIn, reference, enforced, capabilities, sources, usage?, billing?, sync?, orgs?` |
| `GET sync`, `GET sync/export` | | `plans: [{revision, updatedAt, plan}], lessons: [{revision, updatedAt, lesson}], prefs` |
| `POST sync/plan`, `sync/lesson`, `sync/prefs` | `{plan, lesson or prefs, baseRevision}` | `{revision}` |
| `POST sync/remove` / `sync/clear` | `{id, baseRevision, kind?}` / `{confirm: true}` | |
| `POST billing/checkout` / `billing/portal` | `{plan}` / `{}` | `{testMode, url}` |
| `POST billing/webhook` | signed by the provider | `{outcome}` |
| `GET org/detail?id=` | | team; members and invites for owners only; library for seated members |
| `GET org/library?id=`, `GET org/quote?id=&seats=` | | `items`; quote figures (owners) |
| `POST org/library-add`, `library-remove`, `library-approve` | `{orgId, kind, grade, lesson or scope}`, `{orgId, kind, id}`, `{orgId, kind, id, approved}` | |
| `POST org/create`, `org/accept` | `{name}`, `{code}` | `{id}` |
| `POST org/invite`, `invite-revoke`, `seat`, `role`, `remove`, `pack`, `pack-remove`, `delete` | `{orgId, ...}` | |
| `POST staff/grant`, `staff/revoke`, `GET staff/grants?teacherId=` | header `X-Workspace-Staff` | |
| `POST narrate`, `GET narrate/<hash>` | `{text, locale}` | `{hash, cached}`; audio |
| `POST pack-notes`, `POST source` | owned by the packs and curriculum work | |

Every answer is `private, no-store`, `nosniff` and `noindex`. Every POST except the webhook must carry the site's own `Origin`.

## Tests

```
node --test tools/lp/workspace/*.test.mjs      # no network, no secrets
node tools/lp/workspace/account-e2e.mjs        # the account page in Chromium, with axe
```
