# Teach-Back Postcards and Home Echo

For maintainers and reviewers of The Language Page (thelanguagepage.com). This file explains what the feature is,
where each piece lives, what it keeps private and how it is checked. The payload schemas themselves are defined in
[teach-back-echo-contracts.md](teach-back-echo-contracts.md). When this file and the contracts disagree, the contracts
win and this file has a bug.

**Status, 2026-12-11.** Built in parallel workstreams (A to F) against the shared contracts. Nothing here is a result:
the feature has not been used by a class or a family yet. The Spanish is a draft. No person has done a screen-reader
audit.

## What it is

A **Teach-Back Postcard** is a small card a student takes home after a practice activity. It names three words from
that activity (English and Spanish), one sentence frame at the student's level, a short routine ("teach it to someone
at home") and one question for the family ("How is this done where you grew up?"). The student is the teacher at home.
The family does not need an account, an app or an email address. A QR code or a link opens the card on any phone.

**Home Echo** is how the family answers. After the child teaches them, the family taps two or three choices: did you
do it, which language did you use, and one reflection ("My child taught me", "We found a cognate", "We talked about the
idea in our home language", "We need more help"). The page then shows a short code and a QR. The child copies the
code onto paper or the teacher scans the QR. The teacher's Home Echo panel adds it to a tally that stays on the
teacher's own device.

That makes a loop between student, family and teacher with no server holding anything in the middle:

```mermaid
flowchart LR
  S["Student finishes an activity"] -->|"builder makes a postcard (link or QR)"| F["Family opens /family/postcard/#pc1-…"]
  F -->|"child teaches; family taps a reflection"| E["Echo code E1-… (paper or QR)"]
  E -->|"typed or scanned"| T["Teacher panel /bcpss-teachers/home-echo/"]
  T -->|"tally on the teacher's device"| T
  T -.->|"optional: teacher presses 'Send total'"| B["Beta Usage count (no Echo content)"]
```

Text version: activity → postcard link → family view → Echo code → teacher tally. The dotted step is opt-in.

## Where each piece lives

Ownership comes from contracts §5. Paths in `code` are the planned files. Some do not exist on every branch until the
workstreams merge.

| Piece                                                                                      | Route                                                            | Files                                                                                                                                                                       | Owner      |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Payload codec (encode, decode, checksum, normalize, ISO week, nonce)                       | none (an ES module)                                              | `lp/assets/teachback/codec.js`                                                                                                                                              | integrator |
| Postcard catalog, generated at build                                                       | `/lp/assets/teachback/catalog.json`                              | `tools/lp/site/postcards.mjs`, `tools/lp/data/teachback.json`, written by `tools/lp/build-site.mjs`                                                                         | A          |
| Postcard builder (end of activity: pick words, level, language, then show the link and QR) | front-layer practice, unit and lab pages                         | `lp/assets/teachback/builder.js`, `builder.css`, `qr.js`; hooks in `tools/lp/site/practice.mjs`, `content.mjs`, `early.mjs` and one module under `access-practice-lab/src/` | A          |
| Family view                                                                                | `/family/postcard/` (card in the fragment)                       | `tools/lp/site/postcard-page.mjs`, `lp/assets/teachback/family.js`, `teachback.css`, offline cache in `lp/sw.js`                                                            | B          |
| Home Echo teacher panel                                                                    | `/bcpss-teachers/home-echo/` (code in the fragment)              | `bcpss-teachers/home-echo/**`, one card in `bcpss-teachers/index.html`                                                                                                      | C          |
| Opt-in Beta Usage total                                                                    | the existing signals endpoint                                    | `shared/signals/**`, the signal allowlist generator                                                                                                                         | C          |
| Spanish review status and "Suggest a better translation"                                   | a line on the family view, a table on `/about/how-we-make-this/` | `tools/lp/data/spanish-review.json`, `tools/lp/site/review-status.mjs`, `lp/assets/teachback/suggest.js`                                                                    | D          |
| Family hub links and trust copy                                                            | family hub, `/about/` pages                                      | `tools/lp/site/guide.mjs`, `editorial.mjs`, `family-resources.mjs`                                                                                                          | E          |
| Tests                                                                                      | none                                                             | `tools/teachback-*.test.mjs`, `tools/lp/teachback-e2e.mjs`                                                                                                                  | F          |

Routing: `/family/postcard/` is declared in `tools/lp/site/routes.mjs` and served through `functions/_lib/lp-front.js`
and `functions/family/postcard/[[path]].js`. Strings for each surface live in that surface's own
`tools/lp/data/i18n/<file>.json`.

## The two payloads, on one screen

Full rules: [contracts §1 and §3](teach-back-echo-contracts.md). Both payloads use Crockford base32 (no I, L, O or U)
and end in a 4-character checksum. Both decoders return `{ ok:false, reason }` and never throw. The reason is one of
`empty`, `version`, `format` or `checksum`.

**Postcard** (lives in the URL fragment of the family view). Example made with the codec for the activity
`lp:grades-6-8-reading-1`:

```
https://thelanguagepage.com/family/postcard/#pc1-PD70WP-012-2-2650-B-V8DA
```

| Part    | Example  | Meaning                                               |
| ------- | -------- | ----------------------------------------------------- |
| version | `pc1`    | schema 1                                              |
| KEY     | `PD70WP` | `activityKey(activityId)`, the catalog key            |
| WORDS   | `012`    | three indexes into the catalog entry's `words`        |
| LEVEL   | `2`      | frame for levels 3-4 (`1` = L1-2, `3` = L5-6)         |
| WEEK    | `2650`   | ISO week, year 26, week 50. The only time on the card |
| LANG    | `B`      | English and Spanish both (`E`, `S` for one first)     |
| CHECK   | `V8DA`   | checksum of everything before it                      |

**Echo code** (on paper, or in the fragment of the teacher-panel URL). The contracts' example:

```
E1-PD70WP-2650-1B46-SQWT-THTC
```

| Part      | Example          | Meaning                                                                                 |
| --------- | ---------------- | --------------------------------------------------------------------------------------- |
| version   | `E1`             | schema 1                                                                                |
| KEY, WEEK | `PD70WP`, `2650` | which postcard this answers                                                             |
| C         | `1`              | completed (`0` = not)                                                                   |
| L         | `B`              | language used at home: `E`, `S`, `B` both, `X` another language                         |
| R         | `4`              | reflection: `1` taught, `2` cognate, `3` home language, `4` more help. Never renumbered |
| G         | `6`              | grade band, optional: `K`, `2`, `4`, `6`, or `X` not given                              |
| NONCE     | `SQWT`           | 4 random characters (see the privacy model)                                             |
| CHECK     | `THTC`           | checksum                                                                                |

Decoded, that code is `{ v:1, key:"PD70WP", week:"2650", completed:true, lang:"both", reflection:"more-help",
grade:"6-8", nonce:"SQWT" }`. Those eight fields are `ECHO_FIELDS`, and nothing else can appear. Hand-copied codes are
normalized, so `e1pd70wp26501b46sqwtthtc` decodes to the same canonical code, which is also the dedupe key.

## Privacy model

The design goal is that no server ever holds a postcard, an Echo or anything that points to a family.

- **The fragment is never sent.** Everything after `#` stays in the browser. Requests for `/family/postcard/` and
  `/bcpss-teachers/home-echo/` carry only the path. The page reads the fragment with JavaScript and looks the key up
  in the static `catalog.json`. That file is the same for everyone and loads whether or not a card is open.
- **Nothing is stored on the family device.** The family view does not write `localStorage`, cookies or IndexedDB.
  The reflection and the Echo code exist only in page memory and are gone when the tab closes. The site-wide Display
  settings (`lp:a11y`) and the signals opt-out switch (`ewl.signals.off`) are unchanged; this feature adds no key of
  its own on the family device.
- **The teacher tally is local and can be reset.** The panel keeps its counts in the teacher's browser under one key,
  `lp.homeEcho.v1`, and has a visible reset button. Clearing site data also clears it. There is no class roster and
  no student list, and a code cannot be matched to a child.
- **The Beta Usage total is opt-in.** Only when the teacher presses an explicit button does the panel send a count
  through the existing signals client (`shared/signals/client.js`), using its fixed vocabulary: activity id
  `lp:home-echo`, event `complete`. The request carries no code, key, week, language, reflection or grade. The normal
  signals rules still apply: Global Privacy Control, Do Not Track and the footer switch all stop it, and the server
  rejects anything off the allowlist. See the activity-count design in
  [language-page/privacy.md](language-page/privacy.md).
- **No names, free text or device ids.** No field accepts typing. The grade band is optional. The checksum and
  `ECHO_FIELDS` are enforced by the codec, and the privacy test fails if any other field appears.
- **The nonce.** Two families who tap the same answers for the same postcard would produce identical codes, and
  dedupe would count them once. The page adds 4 random characters (`newNonce()`, from `crypto.getRandomValues`) at
  the moment it shows the Echo, so they stay two Echoes. The nonce is not saved anywhere. Reloading the page makes a
  new one, so it cannot follow a device or a person across weeks. The cost: a family that reloads and sends a second
  code is counted twice. We accept that cost because the alternative is a stored identifier.

What a teacher can learn from the tally: how many Echoes came back for a postcard, which languages were used and which
reflections were tapped. What they cannot learn: who sent which Echo, unless a child hands over a paper code in person,
which is the same as handing in any homework slip.

## Offline behavior

This and the next section describe what the contracts require of workstreams B and C. The browser journey and the
privacy test (see Release checks) are what prove it on a given build.

- The family view, its script and stylesheet, the codec and `catalog.json` are cached by the front-layer service
  worker (`lp/sw.js`) after a first visit. A family that opened one postcard on Wi-Fi can open the next one without a
  connection.
- After the page has loaded, decoding a postcard, choosing a reflection and drawing the Echo QR all happen on the
  device. Turning the network off does not stop the flow (contracts §6, invariant 2).
- The teacher panel decodes and tallies without the network. Only the opt-in "send total" button needs a connection,
  and if it fails the tally does not change.
- A first visit with no connection and nothing cached cannot open the card. The family needs a connection once.

## Accessibility

- Target: WCAG 2.2 AA. There is no claim of conformance until a person has audited it (see Known limits).
- The family view uses the site-wide access profile ([language-page/a11y-profile-2026-12-02.md](language-page/a11y-profile-2026-12-02.md)):
  the Display button in the header sets text size, spacing, font, reduced motion and color themes once for every page.
- Read-aloud uses the device's own voices through `lpA11y.speak`, with the saved voice and speed. Nothing is sent to a
  speech service. Each word, the frame and the question have a play button. The quality of the Spanish voice depends
  on the device.
- Reflection choices are real buttons (or radio inputs) with 44 px targets, usable by keyboard, with a visible focus
  ring. The Echo code is shown as text next to its QR, so a person who cannot scan can copy it, and a screen reader can
  read it character by character.
- Front-layer CSP is `script-src 'self'; style-src 'self'`: no inline scripts, styles or handlers. The palette is the
  site's (navy, teal, off-white, amber) with no purple. Animation respects `prefers-reduced-motion`.
- English, Spanish or both, using the site's EN/ES toggle and the family pages' "both" view.

## Spanish review status

All Spanish on the postcard, the family view and the Echo flow is a draft. Some comes from the activities' own
glossary data and some was written for this feature. No native speaker has reviewed it yet. The status of each string
set is recorded in `tools/lp/data/spanish-review.json` (contracts §4). The family view shows the line
"Spanish: draft, awaiting native-speaker review" until a reviewer changes that file. Only a person marks a set
reviewed, using a role ("Bilingual family liaison"), not a name, and a date. The build gate fails a `reviewed` status
with no reviewer or date.

Next to Spanish text, any element with `data-suggest-es="<set id>"` gets a "Suggest a better translation" button
(`lp/assets/teachback/suggest.js`). It opens a pre-filled email or copies the suggestion. Nothing goes to a server.
The review process for maintainers is in [spanish-review.md](spanish-review.md).

## Release checks

Script names are the ones workstream F defines. They were **planned** on 2026-12-11 and not yet in `package.json` on
this branch. Confirm with `npm run` before relying on them.

| Check                        | Command                                                                      | What it proves                                                                                                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Codec and catalog unit tests | `npm run test:teachback` (planned; `node --test tools/teachback-*.test.mjs`) | round trips, every failure reason, hand-copy normalization, catalog key collisions, every entry has 3 to 32 words with `en` and `es`                           |
| Privacy test                 | `npm run privacy:teachback` (planned)                                        | no request carries a fragment, word index, reflection or code; no family-side storage; only `ECHO_FIELDS`; the Beta Usage request carries nothing from an Echo |
| Browser journey              | `npm run e2e:teachback` (planned; `tools/lp/teachback-e2e.mjs`)              | builder → family view → Echo → teacher panel, including with the network blocked after load                                                                    |
| Front-layer gates            | `npm run check:lp`                                                           | axe on every lp page, no external requests, i18n completeness (G-12: a `data-i18n` key missing a language fails), freshness of generated files                 |
| Spanish glossary gate        | inside `npm run check:lp` (`tools/lp/gates/`, owned by D)                    | the review-status file is valid; no surface claims a review that is not recorded                                                                               |
| Site-wide                    | `npm test`, `npm run qa:fast`                                                | claims wording, signals privacy (`tools/signals-privacy.test.mjs`), formatting                                                                                 |

## Adding an activity source to the catalog

The catalog is generated, so never edit `lp/assets/teachback/catalog.json` by hand.

1. Make sure the activity has an id the signals vocabulary accepts (`lp:`, `lab:` or `cycle:` prefix, see
   `shared/signals/vocab.js`) and at least three glossary or vocabulary words with both `en` and `es` in its own data
   files. Do not write words for the postcard. If the data has none, the activity is not a source yet.
2. In `tools/lp/site/postcards.mjs`, add the reader for that data shape to `postcardCatalog(data)`. Map it to the entry
   shape in contracts §2: `id`, `kind`, `title`, `href`, `band`, `klu`, `topic`, `words`, `frames`, `question`. Set
   `cognate` only where the data says so; otherwise `null`. Take `frames` from the activity or from the KLU frame bank
   (`tools/lp/data/phrase-banks.json`), and `question` from `tools/lp/data/teachback.json` by content area.
3. Add the builder hook to the activity's end screen (the same small hook the existing practice pages use).
4. Build (`node tools/lp/build-site.mjs`) and run `npm run test:teachback`. The test fails if two ids hash to the same
   6-character key. If yours collides, report it, because the key scheme is part of the contract.
5. Order matters: the word indexes on old postcards point into `words`. Add new words at the end of an entry and
   never reorder or remove existing ones, or old postcards will show the wrong words.

## Known limits

- **No results.** Nobody has used this with a class yet. Counts from a future pilot show that Echoes came back, not
  that anyone learned anything (see [award-evidence.md](award-evidence.md)).
- **Spanish is a draft** awaiting native-speaker review. Other home languages are not supported. A family that uses
  another language can tap "another language" (`X`), but the card itself is English and Spanish only.
- **Accessibility is automated only.** axe runs in `check:lp`. No NVDA or VoiceOver pass has been done (H-10 in
  [language-page/human-required.md](language-page/human-required.md)).
- **Counts are approximate.** A reload makes a new nonce, so the same family can be counted twice. A code that never
  comes back to school is invisible. The tally is per teacher device, so two teachers do not share one total.
- **The signals client skips teacher paths.** `PRIVATE_PATH_RE` in `shared/signals/vocab.js` blocks `/bcpss-teachers/`,
  and `SIGNAL_HOST_RE` allows only thelanguagepage.com. The opt-in total works only if workstream C's change to that
  rule (or an equivalent) lands and `lp:home-echo` is on the generated allowlist. Check this before telling teachers
  the button works.
- **The catalog key is 30 bits.** Collisions are checked at build, not prevented by design.
- **Week granularity.** A postcard knows its ISO week only. A family that opens a card weeks later still gets a valid
  Echo for the original week.
- **First visit needs a connection.** See Offline behavior.
