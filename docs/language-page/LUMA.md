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
| School messages                    | `school.js` (4 templates; copy or share, never sends)                                                                            |
| Voice                              | `voice.js` (the browser's own speech; push to talk; nothing recorded)                                                            |
| Server                             | `functions/api/language-guide.js` with `page: "luma"`, persona in `functions/_lib/luma-guide.js`                         |
| Generator                          | `tools/lp/site/luma-page.mjs`, `routes.mjs`, `guide.mjs`, `family-resources.mjs`, `layout.mjs` (target attributes)               |

Luma loads only on the family pages it is attached to. It never appears on practice, assessment or student activity pages. On the families page its panel opens with a greeting as the page loads (silently, without taking keyboard focus); a family that closes it is not greeted again until they open Luma themselves. On other family pages it waits behind the "Ask Luma" button. It never plays sound until the family asks.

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
5. Otherwise, when online, the question goes to `/api/language-guide`. The server redacts and screens again, then calls the existing model chain (Gemini, Claude Haiku, Workers AI) with Luma's rules and the reviewed facts. The answer is labeled as an AI answer. With no model, or offline, Luma says it is not sure and points to a person. It never guesses.

The server never trusts the browser's earlier turns: only earlier questions are kept, each screened and scrubbed again, and earlier answers and the `step` field are dropped. Model replies lose links and phone numbers before they are shown (911 and 988 stay).

## Privacy

- Preferences live only in this browser (`localStorage` key `luma:v1`) and hold no free text: `sanitizePrefs` keeps only known values. "Forget everything" in settings clears them.
- Voice uses the browser's speech services. Luma stores no audio and no transcript. Some browsers process speech on their own servers; the microphone asks for consent before first use.
- Luma questions are not written to the question log (Mr. Neft's still are, as before). The server scrubs again with the site's stricter `stripPersonal` (an unknown capitalized word becomes `[name]`).
- A question Luma can't answer from reviewed content is sent to the existing AI providers (Gemini, Claude Haiku, Workers AI). The site privacy page says so. **Awaiting configuration check:** confirm the Gemini key is on a tier whose terms exclude training on prompts.
- Luma never asks for a child's name, ID, address or phone, and the school-message helper has no fields for them.

## Cost

No new services, subscriptions or infrastructure. AI answers use the existing endpoint and its existing caps (40 an hour per IP, 1,500 a day site-wide). Most questions are answered from reviewed content with no model call. Voice uses the browser's built-in speech at no cost.

## Not enabled

- **Live speech-to-speech conversation.** It needs a paid realtime voice service that has not been approved. `capabilities().live` is `false`, and nothing claims it.
- **Languages beyond English and Spanish.** `LANGUAGES` in `contract.js` is the place to add one; each needs reviewed answers.

## Awaiting human review

- Spanish text is a careful draft (`LANGUAGES.es.review = "draft"`) and needs a review by a native-speaking educator.
- Crisis-line wording (911, 988) should be confirmed by the school counseling team.
- The ESOL and ACCESS explanations make no claim of WIDA affiliation and give no scores. A program specialist should still read them.

## Checks

```bash
node --test tools/luma.test.mjs   # contract, content banks, safety screen, endpoint (no model call, no log), evaluation sets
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
