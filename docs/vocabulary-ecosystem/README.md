# Vocabulary ecosystem

A shared vocabulary layer for The Language Page. It began as the Google AI
Studio **Vocabulary & Living Dictionary** project and was rebuilt into the
site's own static, no-framework architecture. It is not an iframe and it is not
a second site: the same small engine serves every surface below.

## Routes

| Route | Who it is for | What it does |
| --- | --- | --- |
| `/access-practice-lab/wordbook` | Students | My Living Dictionary: save, edit, add a word, practice, spaced review, print, export/import |
| `/access-practice-lab/reading-studio` | Students | Five reading passages with tap-a-word help, saved answers, sentence frames |
| `/access-practice-lab/vocabulary-classroom` | Classroom teachers | K–8 scope, five-day routine, set builder, printable cards, projection mode |
| `/access-practice-lab/vocabulary-esol` | ESOL teachers | WIDA differentiation, key language uses, morphology and cognates, 15-minute groups, evidence-based next steps |
| `/access-practice-lab/vocabulary` | Students | Existing Word Builder; now links to the ecosystem |
| `/vocab-hub/` | Students | Existing math vocabulary hub; now links to the wordbook |

Every route also works on `thelanguagepage.com` where the lab shell answers
`/` and `/access-practice-lab/...`.

## How a lesson joins

Any module can register its own words and mark them in its text:

```js
import { registerVocabulary } from "../vocab-ecosystem/registry.js";

registerVocabulary(
  [
    {
      id: "seed",
      word: "seed",
      partOfSpeech: "noun",
      tier: "Tier 1",
      gradeBands: ["K-1", "2-3"],
      subject: "Science",
      widaUse: "Inform",
      simpleDefinition: "The small part a plant grows from.",
      exampleSentence: "We put one seed in each cup.",
      spanishTranslation: "semilla",
      imageAlt: "A bean seed beside a sprout",
      source: "Science · Unit 3",
    },
  ],
  { source: "Science · Unit 3" },
);
```

Then mark the word in markup:

```html
<span data-vocab="seed">seed</span>
```

`enhanceVocabulary(root)` (from `ui.js`) makes each marked span a real keyboard
control. A click or Enter opens the shared card: definition, picture,
pronunciation, example, home-language bridge, morphology, a grade-band sentence
frame, and **Add to My Living Dictionary**.

The same interface is available to a plain HTML page:

```js
window.LPVocab = {
  registerVocabulary, // (items, { source }) => number
  enhanceVocabulary,  // (root) => void
  lookupVocab,        // (idOrWord) => item | null
  openVocabCard,      // (item, { sourceLabel, band, opener }) => void
  openWordbookDrawer, // ({ opener }) => void
  listEntries,        // () => entry[]
};
```

Rules for a registered word:

- `id` is unique and stable. A second sense of the same word gets its own id
  (`bank-v1:observe#2`); never overwrite the first sense.
- `simpleDefinition` is one short sentence. `exampleSentence` uses the word.
- `gradeBands`, `subject`, `tier`, `widaUse` and at least one language domain
  are required.
- Give `imageAlt` whenever there is an image. Add `source` for attribution.
- Mark only Tier 2 and Tier 3 words, first occurrence only, at most twelve per
  passage. Do not decorate an assessment that measures the word itself.

`tools/validate-vocab-ecosystem.mjs` checks all shipped content and writes
`docs/vocabulary-ecosystem/coverage.md`.

## Content

`access-practice-lab/content/vocab-ecosystem/`

- `vocabulary.json` — 32 words with grade bands, subjects, tiers, definitions,
  translations, morphology, WIDA frames, sources and review status.
- `passages.json` — 5 passages: Reading Studio (pond, neighbourhood), The
  Language Museum (harbor), Math Fluency Lab (garden), Science Discourse
  (seed lab).
- `classroom-programs.json` — the five-day routine, five false friends and three
  15-minute intervention tracks.

The 32 words were drafted in AI Studio and reviewed here against the examples,
translations and morphology. They are marked `ai-drafted-reviewed`. Five have
an editorial photograph; the other 27 use a generated letter card with text
alternative. No claim of teacher review is made.

## Storage and privacy

- Key: `accessPracticeLab:v1:living-dictionary` in `localStorage`.
- Shape: `{ v: 1, entries: [], sets: [], lastOpenAt }`.
- An entry holds the word, meaning, example, the student's note, home-language
  bridge, subject, band, tier, source, mastery, a small optional picture, and
  the review schedule (due day, streak, review count).
- No account, no name, no class code is required. Nothing leaves the device.
- `store.js` exports `SYNC_ENABLED = false`. Cloud sync stays off until Joel and
  the district approve a specific service and its privacy terms.
- The AI Studio Firebase project is **not** used. See
  `firebase-review.md` for the audit.

## Failure behaviour

- If `localStorage` is unavailable, `util.js` keeps edits in this tab and the
  wordbook shows a warning. Printing and exporting still work.
- If the content JSON fails to load, the page shows an empty state instead of a
  broken card.
- Speech uses the browser's own voices. If none exists, the audio button
  announces that the device cannot read aloud and the syllables stay visible.
- The projection mode and wordbook dialog close with Escape; focus returns to
  the control that opened them.

## Accessibility

- Modal cards use `role="dialog"`, `aria-modal`, a labelled heading, a close
  button, Escape, a focus trap and focus restoration.
- Marked words are real buttons (or receive `role="button"` and `tabindex="0"`).
- Every audio control has a visible text label. Every image has alternative
  text. Colour is never the only signal.
- Targets are at least 2.75rem (44px); body text is at least 1rem; focus rings
  are visible.
- `prefers-reduced-motion` removes dialog animation; `forced-colors` keeps
  borders visible.
- Print styles hide navigation and audio, and keep cards unbroken.

## Rollback

1. Deploy the previous commit (or revert this change) with
   `ALLOW_DEPLOY=1 npm run ship -- <previous-sha>`.
2. The four new routes stop resolving to the new views. Existing routes,
   `vocab-hub` and the glossary are untouched except for added links.
3. Student wordbooks are local. A rollback does not delete them; the old build
   simply does not read the key. A later restore reads the same key again.

## Known limits

- 27 of 32 words have a letter-card illustration, not a photograph.
- Only the lab and `/vocab-hub/` use the engine so far. Mathematics Literacy,
  Book Studio, Language Adventures and family pages are not registered.
- Speaking practice is a self-check after a model; it does not score
  pronunciation.
- The teacher programs are instructional resources. They are not a validated
  assessment and make no learning-gain claim.
- Cloud sync, multi-device resume and account-based classrooms are out of scope
  until an approved backend exists.
