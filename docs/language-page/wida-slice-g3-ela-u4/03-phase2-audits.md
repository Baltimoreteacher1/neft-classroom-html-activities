# Phase 2: audits on the slice

## 2.1 Language demand (spaCy 3.8.18, `en_core_web_sm` 3.8.0)

Corpus: 1,066 strings from the unit, writing, lesson-link and family seeds; the profile covers 15 groups (14 activities plus the mentor sentence). Student-facing task text only; fill-in frames (blanks) are excluded from syntax. Readability (Flesch-Kincaid) is stored in `language-demand.csv` as a secondary signal and is not used below.

| id | Activity | Domain | Sentences | Words/sentence | Clauses/sentence | Dependency depth | Nominalized nouns | Low-frequency share | Cause/effect connectors in text |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| A01 | Dance of Memory | Listening | 8 | 9.8 | 1.5 | 3.5 | 0% | 5% | as a result |
| A02 | Art Word Match-Up | Vocabulary | 2 | 31.0 | 3 | 7 | 5% | 3% | effect |
| A03 | Painting the Desert | Reading | 20 | 10.4 | 1.8 | 3.6 | 0% | 2% | because, so, as a result, causes, effect |
| A04 | Cause and Effect Link-Up | Writing | 13 | 7.2 | 1.15 | 2.5 | 4% | 18% | because, so, as a result, causes, cause, effect |
| A05 | Mystery Art Tool | Game | 23 | 6.3 | 1.09 | 2.9 | 0% | 10% |  |
| A06 | What Inspires You? | Speaking | 19 | 5.9 | 1.11 | 2.4 | 4% | 6% | cause, effect |
| A07 | Gallery Gaps | Reading | 6 | 7.7 | 1 | 3.3 | 0% | 9% |  |
| A08 | Cause or Effect? | Vocabulary | 12 | 5.7 | 1.08 | 2.2 | 5% | 12% | cause, effect |
| A09 | Fix the Cause Link | Reading | 25 | 8.6 | 1.56 | 3.0 | 2% | 13% | because, so, cause, effect |
| A10 | Build a Cause Sentence | Game | 2 | 13.5 | 1 | 6 | 10% | 15% | because, as a result, cause, effect |
| A11 | Artist File Swap | Speaking | 4 | 14.5 | 1.5 | 4.2 | 12% | 0% | effect |
| A12 | Art Word Quiz | Vocabulary | 18 | 8.3 | 1.17 | 3.2 | 5% | 3% | because, cause, effect |
| A13 | Who Makes It? | Vocabulary | 1 | 13.0 | 2 | 6 | 0% | 0% |  |
| A14 | Cause and Effect Paragraph | Writing | 11 | 9.2 | 2 | 3.6 | 7% | 6% | because, as a result, causes, cause, effect |
| mentor | Mentor sentence | Model text | 2 | 11.5 | 1.5 | 3.5 | 0% | 9% | because, as a result |

What this shows, within its limits:

- **The authored text is syntactically light.** Sentences run 6 to 15 words (A02 aside, a word list parsed as one 31-word sentence) with 1.0 to 2.0 finite clauses each; passive sentences appear in 2 of 15 groups; nominalized nouns are 0 to 12% of nouns. The demand in this unit sits in the target structure (a cause clause joined with *because*, *so*, *as a result*) and in production tasks (A04, A06, A09, A10, A14), not in dense input text.
- **Heaviest groups** by clause density: A02 (3.0, but that is a word list parsed as one sentence), A14 (2.0), A13 (2.0, one sentence), A03 (1.8). Treat groups with 2 or fewer parsed sentences (A02, A10, A13) as unreliable.
- **Lexical load is carried by tier-3 terms** (mural, technique, rhythm, collage) rather than by low-frequency vocabulary in running text: low-frequency content lemmas are 0 to 19% of content words.
- Activities with no cause/effect connector in their text are A05, A07 and A13, all vocabulary or description items; every other group, and the mentor sentence, carries at least one.

Limits, stated plainly: the parser is trained on newswire and reads classroom fragments imperfectly; suffix matching counts *station* and *question* as nominalizations; no Coxhead Academic Word List was used (frequency band from `wordfreq` instead); there is no grade-level norm, so values compare activities inside the unit and place nothing at a grade level. **The Wit & Wisdom anchor texts, the heaviest language input, were not analysed because the licensed files were not supplied.** Run the same script on them once Joel provides the files (keep the corpus in `reports/`, which is git-ignored).

## 2.2 Alignment crosswalk and second rater

`crosswalk.csv` labels 16 activities with Key Language Use, secondary KLU, language dimension (discourse, sentence, word/phrase), the nearest Can Do row, a confidence and a reason. Counts: Explain primary on 7 (A03, A04, A06, A08, A09, A10, A14), Inform on 4 (A01, A05, A07, A11), None on 5 (A02, A12, A13, A15, A16); confidence high on 9, medium on 6, low on 1 (A05).

- Labels use only what the downloaded WIDA documents state; see `crosswalk.json` for the method.
- The 12 lesson companions are **not** mapped. Only titles exist in the repository, and mapping from titles is a guess.
- **This is one rater, Claude. Nothing here is reviewed by a person and agreement is unmeasured.** `rater-2-blind.csv` carries the task text without any of my labels. A colleague fills it in; `node tools/wida-slice/agreement.mjs <filled.csv>` prints percent agreement and Cohen's kappa for primary KLU and dimension, and says when there are too few items or categories to trust the number. With 16 items, any kappa is a rough guide.

## 2.3 Accessibility and performance

**axe-core 4.x via Playwright, tags wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, on the live site, 9 pages at 1280 px and 375 px.** 0 violations on all 18 runs. axe finds part of the problems automatically; it did not exercise interactive states.

Findings from other measurements:

| Finding | Evidence | WCAG |
| --- | --- | --- |
| Language buttons: visible text "EN", "ES", "EN+ES" but accessible names "English", "Español", "English and Español (bilingual)" | Lighthouse `label-content-name-mismatch`, lab home; button markup in `reports/wida-slice/phase2/lh/run2.json` | 2.5.3 Label in Name |
| Horizontal scroll at 375 px on `/practice/grades-2-3/writing/how-a-seed-grows/`: document is 1,137 px wide; `LI.q-card` extends to x = 1,137 | Playwright measurement, live | 1.4.10 Reflow |
| Total blocking time 2,040 ms on the slice page at 4x CPU slowdown | Lighthouse 13.6.0 | not a WCAG item; affects low-end devices |

**Lighthouse 13.6.0, mobile, simulated throttling: 4x CPU slowdown, 150 ms RTT, 1,638 kbps, 2026-12-01, live site, one run per page.**

| Page | Perf | A11y | Best practices | FCP / LCP | TBT | Bytes |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| Slice: Language Studio, Grade 3 Unit 4 | 63 | 100 | 92 | 1.1 s / 1.1 s | 2,040 ms | 322 KiB |
| Lab home | 72 | 100 | 100 | 1.2 s / 1.2 s | 1,450 ms | 1,255 KiB |
| Grade 2–3 writing practice | 99 | 100 | 100 | 0.9 s / 0.9 s | 0 ms | 119 KiB |

One run per page is a single sample; variance is unmeasured. The main-thread time on the slice page is reported as "Unattributable" by Lighthouse (2,602 ms) with 74 ms of scripting, so the cause of the blocking time is not identified. **Not done:** a real school Chromebook test (Joel has not named a device), and manual keyboard and VoiceOver passes. Use the checklist below.

Manual checklist (a person runs it on the slice page, desktop Safari with VoiceOver and a Chromebook with Chrome): tab order follows reading order; every control reachable and operable by keyboard; focus visible at 3:1; skip link works; `h1` then headings in order; the EN / ES / EN+ES buttons announce a name that contains their visible text; changing language announces the change; student view hides teacher-only panels from the reading order; each activity can be completed without a mouse; Spanish text is read with a Spanish voice (`lang="es"`); zoom to 200% and 400% shows no loss of content; no timer anywhere.

## 2.4 Claims audit (against Phase 0)

- **Supported by what I observed:** "not an official WIDA or DRC assessment" is on the home page and `/about`; "WIDA tags not reviewed by a WIDA-trained teacher" and "Spanish not reviewed by a native speaker" are stated on `/about/how-we-make-this/` and the accessibility page; no efficacy, award or certification claim appears on any of the 116 routes.
- **Unbacked:** "All rows anonymized" on `/wida-access/` (the rows are generated from aggregate counts, so "anonymized" misdescribes them; see Phase 0); "likely real?" and "needed growth to target" tables have no validation record in the repo; `/evidence` (eduwonderlab.com host) lists evidence categories ("results reviewed across relevant learner groups") that no study in this repository supports. Check that this page is not reachable as evidence for thelanguagepage.com.
- **Drift:** the claims ledger and program state still cite 933 activities (live content index: 980) and a `/method` page at a path that 404s.
- Every crosswalk label in this slice is an unreviewed author mapping and must not be described as "WIDA-aligned" until a second rater and a WIDA-trained reader agree (`claims-ledger.md` C-002 stays `unverified`).
