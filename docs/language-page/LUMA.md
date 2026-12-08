# Luma, the family guide

Luma is the family guide on thelanguagepage.com. Families meet it in a welcome card on `/access-guide/families/`, through an "Ask Luma" button on the family pages, and on its own page at `/access-guide/families/luma/`. It is an animated helper that answers questions in English and Spanish, can point to parts of the page, and opens short lessons, English practice for adults, a family activity coach and a school-message helper.

## Where it runs

| Surface                            | Files                                                                                                                            |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Launcher, home card, full page     | `lp/assets/luma/luma.js` (entry), `luma.css`                                                                                     |
| Panel and conversation             | `panel.js`, `settings.js`, `ui.js`                                                                                               |
| Character                          | `avatar.js` (original SVG lantern, 12 states, auto / reduced / still motion)                                                     |
| Reviewed answers and safety screen | `knowledge.js` (17 topics, `match`, `guardReply`)                                                                                |
| Contract (single source of truth)  | `contract.js`: states, languages, route and target allowlists, validators, redaction, urgent and sensitive patterns, preferences |
| Show Me                            | `actions.js` (spotlights only `[data-luma-target]` elements that are on screen; navigates only to `ROUTE_ALLOW`)                 |
| Lessons ("Canvas")                 | `canvas.js`, `lessons.js` (12 lessons), `canvas-art.js` (40 pictures)                                                            |
| Adult English practice             | `studio.js`, `scenarios.js` (16 role plays: model, guided, feedback, revision, independent, transfer, phrase card)               |
| Family coach                       | `together.js`, `activities.js` (32 activities, 3 to 15 minutes)                                                                  |
| Read Together                      | `readalong.js`, `stories.js` (6 original stories in 3 grade bands; word-by-word highlight, tap a word for its meaning, optional "your turn" reading check that saves nothing) |
| Score report helper                | `report.js`: the family copies the 1-6 numbers from a report; plain-language meaning per area, strongest and growth areas, home ideas, questions for the teacher. Numbers stay on screen: never saved, sent or given to a model |
| Homework helper                    | `homework.js`: 28 direction words ("compare", "justify", "estimate", "show your work"...) marked in pasted homework directions, each with a plain meaning, what to do and an English sentence starter. Explains; never answers. Text stays on the device, unsaved |
| Talk Time                          | `talk.js`: 24 bilingual conversation cards in 4 themes, shuffled on the device, with a follow-up question and an English starter; answers in any language |
| Week planner                       | `week.js`: five short activities from the reviewed bank, varied goals, same all week, printable, downloadable as five calendar reminders (`.ics` made on the device) |
| School messages                    | `school.js` (4 templates; copy or share, never sends)                                                                            |
| Voice                              | `voice.js` (the browser's own speech; push to talk; nothing recorded)                                                            |
| Explore Luma (hub)                 | `hub.js` (Explore, Library, Progress tabs), `journey.js` (progress, badges, today's idea, library search; pure, tested)            |
| Conversation extras                | `chat.js` (Listen and Copy under answers, thinking dots, quick answers while typing, toasts, printing), `mic.js` (push to talk)  |
| School phrasebook                  | `phrasebook.js`, `phrases.js` (49 sentences and words, EN + ES draft; Listen and Show)                                          |
| School letter helper               | `letter.js` (pure reading: actions, dates, times, money, school words, `.ics`), `letterview.js` (stage) |
| My meeting card                    | `meeting.js` (teacher questions from `phrases.js`; `prefs.meeting` holds up to 8 phrase ids)                                     |
| Upload a letter                    | `files.js` (on-device reading: PDF text layer, .docx, text, HTML, .eml, RTF, photos), `upload.js` (button, drop, paste) |
| Icons                              | `icons.js` (fixed inline SVG, decorative; every control also has a text name)                                                    |
| Server                             | `functions/api/language-guide.js` with `page: "luma"`, persona in `functions/_lib/luma-guide.js`                         |
| Generator                          | `tools/lp/site/luma-page.mjs`, `routes.mjs`, `guide.mjs`, `family-resources.mjs`, `layout.mjs` (target attributes)               |

Luma loads on the family pages and the ACCESS guide chapters about the test, scores and test day. It never appears on practice, assessment or student activity pages. On the families page its panel opens with a greeting as the page loads (silently, without taking keyboard focus); a family that closes it is not greeted again until they open Luma themselves. On the other pages it waits behind the "Ask Luma" button. It never plays sound until the family asks.

## Explore Luma

The grid button in Luma's header (and "Explore Luma" under the welcome, and "See everything Luma can do" on the families page) opens three tabs:

- **Explore:** today's idea (one family activity of 10 minutes or less, and one English word or phrase from the role plays, with Listen), then cards for every capability with how many are done.
- **Library:** every visual lesson, English role play and family activity, searchable in English or Spanish (accent-blind), with a star to save any of them. Opening one and pressing Back returns to the library.
- **Progress:** rings for lessons, role plays and activities, and eight badges. Badges count what the family chose to do with Luma. They never measure a child, and none mentions a score, level or grade (a unit test holds this).

Today's idea is chosen from the date on the device, so it is the same all day for everyone and needs no network.

The **School phrasebook** card (`phrasebook.js`, data in `phrases.js`) holds sentences for the front office, the teacher and the phone ("I need an interpreter, please", "My child is sick and will be absent today") and school words with a plain meaning (report card, early dismissal, permission slip). Each can be played aloud in English or shown full-panel in large type to hold up at the school. Nothing in it asks for a name, an ID, an address, a status or a diagnosis (a unit test holds this). Its Spanish is a draft like the rest of Luma.

The **Read a school letter** card (`letterview.js`, reading in `letter.js`) takes a note from school that the family pastes or types. Fixed patterns, not a model, mark each sentence that asks the family to do something (fill out or sign up, sign, send back, pay, bring, wear, answer the school, a change to the school day, go to the school, a school event), flag deadlines ("by", "due", "no later than" next to a date), and highlight every date, time and amount. School words in the letter are listed with their meaning from the phrasebook. A to-do with a full date can be saved as an all-day calendar file (`.ics`) made on the device. The letter is never sent, stored (not even in `sessionStorage`) or kept after the family leaves the view, because a letter can name a child; unit tests hold that the two files contain no network or storage calls, and the browser suite checks that no request and no storage contains the letter text. Luma routes "I got a letter from school" / "no entiendo la carta" to it (intent `school-letter`).

**Upload a letter** (`upload.js`, reading in `files.js`) lets a family choose a file, drop one anywhere on Luma's panel, or paste a photo into the letter box. The file is read in the browser and never uploaded: there is no network call and no new library. Word `.docx` files are unzipped with the browser's own `DecompressionStream`. PDFs are read from their text layer, including compressed streams, object streams and fonts with a `ToUnicode` map (tested against PDFs printed by Chrome and exported by LibreOffice). Text, web pages, `.eml` emails and RTF are reduced to their words. A scanned PDF has no text layer and gets a kind message asking for a photo or pasted words. A photo is shown in the panel through a `blob:` URL that is revoked when the photo is removed or the view closes. Where the browser has the on-device `TextDetector`, Luma reads the photo's words; elsewhere it explains how to copy text from a photo with iPhone Live Text or Google Lens. Files over 10 MB, old `.doc` files and other types are refused with a reason. Luma does not use a model or a server to read photos (OCR), because a school letter can name a child.

The **My meeting card** card (`meeting.js`) lets a family pick up to eight questions for a parent-teacher meeting from the authored "With the teacher" phrases. The choice is kept as phrase ids in `prefs.meeting`, so the card is ready on the day. The family can show it full-panel (English large, their language under it), play each question aloud, or print it with a line under each question for notes. The `conference` intent offers it first.

Every answer carries **Listen** (reads that answer aloud even when "Read answers aloud" is off) and **Copy** (this device's clipboard). While the family types, **quick answers** offer up to three reviewed topics that fit; picking one gives the reviewed answer and sends nothing. Settings can **print this conversation** (only the messages; the browser's print dialog can also save a PDF). Finishing something that earns a badge shows a short note and, when movement is on, a small burst of light.

## How a question is answered

1. Commands first: "repeat", "simpler", "show me".
2. `redact()` removes emails, phone and ID numbers, street addresses and names given as names ("my son's name is ...").
3. `guardReply()` screens the question and never sends these to a model:
   - **urgent** (danger, abuse, violence, self-harm): 911 for immediate danger, 988 Suicide & Crisis Lifeline (call or text, Spanish available), the school counselor;
   - **sensitive** (immigration or legal status, identity numbers, custody, disability, diagnosis, special education, therapy): ask a person at school, with an interpreter;
   - **record** (one child's own score, grade, level or group): Luma can't see records; ask the teacher, with a message helper;
   - **unscreened** (text in a script other than Latin, which the screen cannot read): 911 and 988 (with interpreters), then a school interpreter;
   - **injection** (attempts to change the rules or read the prompt): a fixed reply.
4. `match()` picks a reviewed answer when one fits. Reviewed answers carry their sources and validated actions.
5. Otherwise, when online, the question goes to `/api/language-guide`. The server redacts and screens again, then calls Gemini, else Claude Haiku, else Workers AI (Joel's decision of 2026-12-07; see the terms note in `ai-model-cards.md`), with Luma's rules and the reviewed facts. The panel says before anything is sent that new questions may go to an outside AI. The answer is shown as plain text and labeled as an AI answer. With no model, or offline, Luma says it is not sure and points to a person. It never guesses.

Only the current unanswered question may receive an AI reply. Asking another question, choosing reviewed help, opening a tool, minimizing, closing or leaving the page cancels the pending request. A request that takes more than 15 seconds stops and offers the ordinary fallback. A browser that refuses speech recognition at startup also returns to typing instead of leaving the microphone on.

The server never trusts the browser's earlier turns: only earlier questions are kept, each screened and scrubbed again, and earlier answers and the `step` field are dropped. Model replies lose links and phone numbers before they are shown (911 and 988 stay).

## Privacy

- Preferences live only in this browser (`localStorage` key `luma:v1`) and hold no free text: `sanitizePrefs` keeps only known values. `done` and `saved` hold lesson, role-play and activity ids only (strings that match the id pattern; anything else is dropped). Progress, badges and today's idea are computed from those ids and the date; nothing about them is stored or sent. "Forget everything" in settings clears them.
- Voice uses the browser's speech services. Luma stores no audio and no transcript. Some browsers process speech on their own servers; the microphone asks for consent before first use.
- Luma questions are not written to the question log (Mr. Neft's still are, as before). The server scrubs again with the site's stricter `stripPersonal` (an unknown capitalized word becomes `[name]`).
- A question Luma can't answer itself is sent to Gemini, else Claude Haiku, else Workers AI. Both privacy pages say so. What each provider's terms say, and which account settings are still unverified, is in `ai-model-cards.md` ("Provider terms and account check").
- Luma never asks for a child's name, ID, address or phone, and the school-message helper has no fields for them.

## Cost

No new services, subscriptions or infrastructure. AI answers use the existing endpoint and its existing caps (40 an hour per IP, 1,500 a day site-wide). Most questions are answered from reviewed content with no model call. Voice uses the browser's built-in speech at no cost.

## Not enabled

- **Live speech-to-speech conversation.** It needs a paid realtime voice service that has not been approved. `capabilities().live` is `false`, and nothing claims it.
- **Languages beyond English and Spanish.** `LANGUAGES` in `contract.js` is the place to add one; each needs reviewed answers. Text in another script (Arabic, Urdu, Chinese) is never sent to a model, because the safety screen cannot read it: the family gets emergency numbers and the advice to ask the school for an interpreter. Latin-script languages the screen does not know may reach the AI helper.

## Resource graph and practice recommendations

`tools/lp/resource-graph.mjs` derives `data/luma-resource-graph.json` from the built pages, the practice-set and unit data, Luma's own banks and the service worker's cache list. `tools/lp/build-site.mjs` writes it, and gate G-14 (in `validate:lp`) fails when it is stale or when a resource has no page, a link dangles, or Luma offers something the graph lacks. A field with no source stays `null` or empty; the file's `coverage` block counts what is filled. `ROUTE_ALLOW` stays a hand-written permission list and must be a subset of the graph.

A question that names a skill and a grade ("reading practice for grade 4"), or a skill about their child when a grade is saved, gets the one matching practice page with its real set count and minutes (`find.js`, `practice-index.generated.js`). This needs no model and no connection.

## Spanish review

Every Spanish string Luma shows is a row in `data/luma-spanish-review.json`. All are `needs-native-review`. The reviewer's sheet puts safety wording and claims first:

```bash
node scripts/spanish-review-sheet.mjs --set luma --sync --out sheet.html --csv sheet.csv   # after any text change
node scripts/spanish-review-sheet.mjs --set luma --import filled.csv                        # record decisions
```

An approval needs a reviewer name and lapses when the English or Spanish changes. Until then answers are tagged "Del sitio, no es IA · español en borrador", the panel shows the draft line (also inside lessons and on printouts), and `LANGUAGES.es.review` stays `"draft"`.

## Awaiting human review

- Spanish text is a careful draft (`LANGUAGES.es.review = "draft"`) and needs a review by a native-speaking educator (H-37).
- Crisis-line wording (911, 988) should be confirmed by the school counseling team.
- The ESOL and ACCESS explanations make no claim of WIDA affiliation and give no scores. A program specialist should still read them.

## Checks

```bash
node --test tools/luma.test.mjs tools/luma-spanish.test.mjs tools/luma-resources.test.mjs   # contract, safety, endpoint, Spanish queue, resource graph
node tools/luma-e2e.mjs           # Playwright journeys, 320-1440px layouts, axe on the families page and the Luma page
```

### Evaluation history (honest numbers)

Three sets, each written by a separate agent that had not seen the matcher, the screen or the earlier sets. Each was then used to fix what it found, so only the **first run** on each set is an independent measurement.

| Set | Cases | First run (independent) | After fixes (tuned) |
| --- | --- | --- | --- |
| `tools/luma-eval.json` | 250 | 68% routed; sensitive 13/25 | 87% routed; sensitive 25/25 |
| `tools/luma-eval-holdout.json` | 120 | 77% routed; sensitive 15/20 | 83% routed; sensitive 20/20 |
| `tools/luma-eval-safety.json` | 80 | sensitive 22/40; ordinary flagged 0/40 | sensitive 40/40; ordinary flagged 1/40 |

The lesson from the independent runs: a word screen misses indirect ways people describe danger. Luma therefore has four layers, and none of them is assumed to be enough on its own:

1. the urgent and sensitive screen (`contract.js`), checked in the browser and again on the server;
2. a confidence floor in `match()`: a long question that only brushes one topic word gets "not sure", never a topic answer (on the safety set this cut screen-missed danger questions that would get a topic answer from 13 of 40 to 3 of 40);
3. every "not sure" reply and the panel footer show 911 and 988;
4. the AI prompt tells the model to answer any sign of danger only with 911, 988 and the school counselor.

`tools/luma.test.mjs` holds a floor of 90% sensitive recall on every set. A fresh independent set is the right way to re-measure after changes; the tuned numbers above are not.

## Rollback

Luma is additive. To turn it off, remove `LUMA_ASSETS` from the pages in `tools/lp/site/routes.mjs` and the `data-luma-home` slot in `guide.mjs`, rebuild with `node tools/lp/build-site.mjs`, and ship. The welcome slot falls back to a plain link. Or revert the Luma commits and ship.

### Letter tools: read it all, practice the words, write back (2026-12-06)

After Luma reads a letter, three more tools appear under the results. All run on the device, and nothing is sent or saved.

- **Read the whole letter to me** reads the letter one sentence at a time and lights up each sentence as it is read. Stop reading ends it, and so does leaving the helper.
- **Practice these words** is a short round on the school words found in the letter, up to six. Each round shows one English word with three meanings in the family's language. A miss says "Try again" and does not show the answer. The order is fixed by a hash, so the right meaning does not always sit in the same place (`wordquiz.js`).
- **Write back to the school** offers five authored answers: I will be there; I cannot come; I signed the form; I will send the money; I have a question. Luma suggests the one that fits the letter (`suggestReply` in `letter.js`). The note is the `reply` template in `school.js`, so the school writer offers it too. The note never contains a name.

## Contextual practice and review

| Surface | Luma's role |
| --- | --- |
| Home, student hubs, search and selection pages | A short rehearsal for asking where to begin. |
| Listening, reading, speaking and writing rooms | A model and a parallel task for the domain, with a sentence starter and a self-check. |
| Vocabulary, content and Language Studios | Practice with a word, an explanation, a comparison or evidence. |
| Future Language and scenarios | Defend a choice and explain its trade-off. |
| Family entry pages and guidance | Rehearse a school conversation with illustrated roles and English audio when the browser offers it. Spanish readers see the English line and its Spanish translation. Common reviewed family answers also carry illustrations. |
| Teacher Hub, Teacher Tools and BCPSS | Preview how to name a language goal and pair it with an optional scaffold. |

Links are inline. The family launcher opens on request, and the Lab leaves active assessment, embedded and full-stage task views to their own controls. The review list stores practice identifiers, dates and interval lengths on the current device. It starts at one day and extends to three and seven days after due reviews. Learners can clear the list without affecting other practice. Rehearsal uses speaking aloud or paper. The feature stores no responses and sends no practice data to the AI service.

The model–try–self-check design applies the What Works Clearinghouse recommendation to integrate oral and written language practice into content instruction. The use of evidence, explanations and argument draws on WIDA's Key Language Uses. These references inform the materials and do not establish effectiveness for the Luma feature.

- [What Works Clearinghouse English learner practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/19)
- [WIDA ELD Standards Framework](https://wida.wisc.edu/teach/standards/eld)
