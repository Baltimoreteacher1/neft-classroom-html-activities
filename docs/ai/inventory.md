# AI inventory and guard

Written 2026-12-04 from a read of `functions/`, the client code that calls it, and `shai-school/` and `focus-school/`.
Every row was read in source; nothing is inferred from a comment alone. The provider-level model cards are in
`docs/language-page/ai-model-cards.md`; the data map entries are in `data/data-map.json`.

## The promise

A model may choose among moves an author wrote, ask a question, or answer from authored text. It never writes
learner-facing work for students and never gives a score or a level. The only place a model may generate content is
teacher-facing drafting, and a teacher approves it before a student can see it.

## The guard

`functions/_lib/ai-guard.js` is the one implementation. It is pure (no env, no network, no imports) and is tested by
`tools/ai-eval.test.mjs`. `npm run ai-eval` runs 69 EN/ES fixtures through it with a deterministic mock model
(`tools/ai-eval/`); the report goes to `reports/ai-eval/` (git-ignored).

| Piece | What it does |
| --- | --- |
| `TASK_KINDS` | `select-authored`, `classify-intent`, `teacher-draft`, plus `ask-question` and `answer-from-authored`, the promise's other two verbs. Each has an output length cap. |
| `ROUTE_POLICY` | Every model-calling route, its kind, who reads the result, whether its reply is JSON or text, and (where it does something the promise does not allow today) the decision id in `docs/DECISIONS-NEEDED.md`. |
| `checkInput` | Refuses an undeclared kind or text over 12,000 characters. Replaces emails, phone numbers with separators, and "my name is X" / "me llamo X" with `[email]`, `[phone]`, `[name]`. Flags injection wording; for free-text kinds it refuses. Math (decimals, large numbers, fractions) is left alone. |
| `checkOutput` | Rejects: empty or over-long output, links, HTML markup, code, a score/grade/WIDA level/placement stated about the reader (or "the student"), a greeting or praise addressed to a named person, answer-key talk, caller-supplied forbidden strings, a reply in the wrong language (EN/ES by function words; unknown never fails). A teacher draft may cite a link and may describe a fictional student; a reply that is a whole JSON container skips the link/markup/code checks because its route owns what its fields hold. |
| `verifySelection` | A `select-authored` answer is valid only if its id is in the authored set the caller supplied. |
| `signApproval` / `verifyApproval` | HMAC token binding route + exact draft digest + expiry. No route issues one yet (D-ai-01). |
| `authorizeStudentVisible` | The only ways a model result reaches a student: a verified authored id, a verified teacher approval, or a route's recorded exception. |
| `logRecord` / `logVerdict` | One JSON line per call: route, kind, byte counts, verdict, reason codes. Built from an allowlist; no prompt or output text. Quiet under `node --test`. |

Known limits of the output check, stated so nobody trusts it more than it deserves: it is pattern-based. A pronoun
("she scored 85%") is read as fiction, not as the learner. A bare fraction ("you got 3/4") is an answer, not a score.
A reply that leaks the answer without using a forbidden string is the route's own check's job (`leaksAnswer`,
`stepLeaks`, `acceptReply`), which the guard does not replace. A paraphrase of a score ("you did great, top of the
class") is not caught.

## Routes that call a model

Audience: S student, T teacher, F family or teacher (public guide). "Guard" = what ran before this change. "Wired" =
what `ai-guard.js` now does on that route. Model hosts: Anthropic (`api.anthropic.com`, Claude Haiku unless noted),
Workers AI (`env.AI`, Llama 3.1 8B), Google Gemini (`generativelanguage.googleapis.com`), OpenAI (`api.openai.com`).

| Route (`ROUTE_POLICY` key) | File | Caller | Sees output | Sent to the model | Guard before | Wired now |
| --- | --- | --- | --- | --- | --- | --- |
| `class/ai/writing` | `functions/_lib/class-platform/ai.js` via `/api/class/[[path]].js` | `access-practice-lab/src/class/ai-feedback.js` | S (authored wording for the returned ids) | The learner's own text (<= 1,800 chars), purpose, authored move and pattern lists | Reply parsed; only ids from the authored lists survive; 30/min per isolate | callModel route: input redaction, output check, log |
| `class/ai/hint` | same | `math/fluency-lab/app.js` | S (an authored hint) | Question, the learner's attempt (<= 80 chars), hints already filtered by `stepLeaks` | Candidates filtered before the model; chosen index checked again | same |
| `class/ai/character` | same | `access-practice-lab/src/sim/characters.js` | S (the character's authored answer) | The question after `stripPersonal`, topic ids and labels | Names/emails/phones scrubbed; answer must be a sent id or `none` | same |
| `book-coach` | `functions/api/book-coach.js` | `access-practice-lab/src/book/editor-coach.js` | S | The page prompt, headings, one chosen sentence or the page's words (<= 2,000 chars) | `validateRequest`; `acceptReply` drops a reply with an over-long item, a copied 8-word run, a non-question, or score wording; per-IP and daily caps; nothing stored | callModel route (injection refused, PII redacted, output check) |
| `language-guide` | `functions/api/language-guide.js` | `access-practice-lab/src/intro/guide.js`, `lp/assets/luma/panel.js` (family guide Luma) | F | A typed question (<= 400 chars), up to 3 earlier turns, page, grade pick, and the site's own guide facts | Grounded system prompt; per-IP and daily caps; question log redacts names/emails/phones, kept 90 days; Luma refuses sensitive topics first | callModel route: output check with the requested language (score, link, wrong language, named address, markup), injection refused |
| `worldquest/guide` | `functions/api/worldquest/guide.js` | `access-practice-lab/future-language/worldquest/assets/index-*.js` (WorldQuest guide) | S | One short request inside the open mission: mode, mission title, place, grade band, WIDA practice level, home language, the student's sentence or question (<= 900 chars) | No auth; 8/min per IP; site-wide 300/day cap in the Cache API; the guard replaces a name, email or phone before the call | callModel route: reply inside 70 words, checked for length, links, markup, a stated level and the requested language; a dropped reply leaves the authored offline scaffold |
| `language-guide/insights` | `functions/api/language-guide/insights.js` | none found in the repo (teacher key, GET) | T | The most frequent anonymous questions from the log | Teacher key; reply reduced to question numbers and short labels | callModel route |
| `experience-compile` | `functions/api/experience-compile.js` | `access-practice-lab/src/compiler/editor-suggest.js` | T (the teacher edits and accepts into a lesson) | The teacher's own source text (<= 6,000 chars), settings, character names | Teacher key or class passcode; `acceptSuggestions` drops items that bring score/level wording or cannot be traced to the source; caps | callModel route |
| `studio/ai` | `functions/api/studio/ai.js` | `access-practice-lab/src/views/activity-studio.js` | T (a draft the teacher edits) | The teacher's instruction (<= 1,500 chars), kind, context, an activity's content for an edit | Class teacher gate; reply normalised to plain-text activity fields, then validated; caps | callModel route (JSON container: score second person, answer key, length) |
| `tutor` | `functions/api/tutor/[[path]].js` | `assets/ai-tutor.js`, `assets/futures-tutor.js`, `assets/game-hint-ladder.js`, `engine/core/socratic.js`, `engine/core/translate.js`, `shared/projects/projects-coach.js`, `curriculum/runtime/runtime-controller.js`, `curriculum/math-workbench/{index.html,reasoning-tools.js}`, `curriculum/ai-hub/index.html`, `infinite-practice`, `write-math`, `work-coach`, `math-rpg/engine/rpg.js`; `teacher-tools/insight-brief/app.js` (mode `plan`, T) | S (T for `plan`) | Problem text, the learner's work (<= 2,000), up to 8 history turns, optional photo (base64 image <= 4 MB, modes `photo`, `recognize`) | No auth; CORS `*`; 20/min per isolate; prompts forbid the final answer in `hint`/`diagnose` | Personal details replaced in problem, work and history; reply checked before it is returned; a failing reply answers the existing 503 `tutor-unavailable` |
| `teach-machine` | `functions/api/teach-machine.js` | `curriculum/teach-the-machine/ttm.js` | S | The learner's explanation turns (<= 12 turns, 1,200 chars each) and the persona rubric | No auth; 30/min; JSON ids intersected with the closed rubric; `convinced` ANDed with a deterministic evaluator; scripted persona fallback | PII replaced in turns; reply checked; a failing reply is replaced by the scripted persona |
| `reasoning/review` | `functions/api/reasoning/[[path]].js` | `assets/ewl/reasoning.js`, `curriculum/math-workbench/reasoning-coach.js` | S | The learner's paragraph (<= 1,200), the prompt (<= 400), optional follow-up (<= 600), misconception tag | Origin allow-list; 2 turns max; `leaksAnswer` drops a reply that states an unseen number or a listed answer; 12/min | PII replaced; guard check joins `leaksAnswer` and uses the same "filtered" fallback |
| `study-pack` | `functions/api/study-pack/[[path]].js` | `curriculum/study-pack/index.html` | S | Student notes (<= 12,000 chars), questions, history, optional image (<= 5 MB) | No auth; CORS `*`; 12/min; `coerceStudyPack` shapes the JSON | Not wired (D-ai-04) |
| `forge` | `functions/api/forge.js` | `curriculum/forge/forge.js` | T creates; S opens the shared link (`GET ?id=`, no auth) | Standard, misconception tag, teacher focus text, difficulty | Teacher key; `validateForgeConfig` gate; one repair pass; stored in D1 | Not wired (D-ai-05) |
| `grade/rubric` | `functions/api/grade/[[path]].js` | `teacher-tools/response-grader/index.html` | T | Rubric, prompt, up to 40 student responses (display labels stay on the server) | Teacher key; 40-response cap; nothing stored | Not wired (D-ai-06) |
| `screener-assist` | `functions/api/screener-assist/[[path]].js` | `personal/leia/speech-screener/index.html` | T (clinician) | Grade band, home-language name, tier, per-domain results (no name, DOB, notes) | No auth; CORS `*`; 20/min; de-identified payload | Not wired (D-ai-07) |
| `ai/daily-update` | `functions/api/ai/daily-update.js` | none in this repo (a planner app outside it) | S | Student name (default "Noam"), class and teacher names, assignment titles and notes, goal, to OpenAI | Rate limit 20/min, body cap 32 KB | Not wired (D-ai-08) |
| `plan-notes/annotate` | `functions/api/plan-notes/[[path]].js` | `curriculum/plan-notes/plan-store.js` | T | The teacher's lesson-plan text (<= 24,000 chars) | Teacher key; every note validated by `validateNote` against the controlled vocabulary | Policy entry only; kind `teacher-draft`, no student path |

Routes in the Pages project that do not call a model but sit beside these (`/api/class-pulse`, `/api/scores`,
`/api/misconception-heatmap`, `/api/bcpss/*`) are out of scope. The rows above are every `env.AI`,
`api.anthropic.com`, `generativelanguage.googleapis.com` and `api.openai.com` use under `functions/`
(`rg -n "env\.AI|api\.anthropic|generativelanguage|api\.openai" functions`).

### Separate Pages projects in this repository

`shai-school/functions/api/ai.js` and `focus-school/functions/api/ai.js` are the AI proxies of two personal planner
apps, each with its own `wrangler.toml` and Functions folder. They cannot import `functions/_lib/`. Both take a chat
history and an optional name; `focus-school` also takes an image and prefers Claude, then Gemini, then Workers AI;
`shai-school` uses Gemini then Workers AI. They are not the classroom site and are not wired. Recorded in D-ai-08.

## Where the site does not meet the promise today

Nothing below was changed. Each has a decision in `docs/DECISIONS-NEEDED.md`.

| Id | Route | What it does that the promise does not allow |
| --- | --- | --- |
| D-ai-01 | all `teacher-draft` routes | No server path issues a teacher approval, so a teacher draft is never student-visible by itself; approval happens by the teacher accepting it in an editor. The guard can verify a token; nothing mints one. |
| D-ai-02 | `book-coach`, `reasoning/review`, `language-guide` | A model writes the words a person reads (questions, observations, an answer). The promise allows a question and an answer from authored text, but `authorize` only admits these as recorded exceptions until the decision is made. `language-guide` is not checked for grounding in its facts. |
| D-ai-03 | `tutor`, `teach-machine` | Modes `solve`, `another`, `recognize`, `explain`, `teach`, `translate` and hint level 3 have the model write worked solutions, new practice problems or a persona's lines for students. |
| D-ai-04 | `study-pack` | A model turns a student's notes into flashcards and quiz items the same student studies. |
| D-ai-05 | `forge` | A model writes a whole lesson; the shared link serves it to students with no approval step. |
| D-ai-06 | `grade/rubric` | A model gives each student a score against a rubric. Teacher-facing, but it is a score about a person. |
| D-ai-07 | `screener-assist` | A model drafts a clinical impression and a parent explanation from screening tiers. |
| D-ai-08 | `ai/daily-update`, `shai-school`, `focus-school` | A student's name and school details go to a third-party model (OpenAI, Gemini, Anthropic) and the output is shown to the student. |
