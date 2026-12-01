# Research DB triage: Grade 3 ELA Unit 4, WIDA Explain (cause/effect)

Run 2026-12-01. DB: `~/EducationResearchOS/indexes/research.db` (backup: `research.db.bak-20261201`, same folder as this file).
Before: 98 sources, 116 queue items (82 accepted, 31 pending, 3 duplicate), 0 evidence cards. After: same sources and queue, 4 evidence cards. No source or queue rows were changed.

## How far the triage goes

The DB holds metadata only. All 98 `local_file_path` values are empty, 10 rows have any `notes`, and `instructional_application` was blank on the rows checked. Relevance below is judged from titles, plus Crossref abstracts for about ten rows. **No DB source other than the WIDA pages was read in full**, so "relevant" here means "worth reading", not "supports a decision". That is why only the two official WIDA rows carry cards.

## CLI problem

`~/EducationResearchOS/bin/research` runs `.venv/bin/python3 -m researchos.cli` without setting `PYTHONPATH`. The package lives at `scripts/researchos/`, which is not on the path. Fix used (without editing the original): `reports/wida-slice/research-wrapper.sh`, which exports `PYTHONPATH=$HOME/EducationResearchOS/scripts` and runs the same command. `status` and `evidence-card` both work through it. The original `bin/research` is still broken; a one-line `export PYTHONPATH` in it would fix it permanently (your call).

## Sources relevant to the slice (35 of 98)

### A. Used (cards written)

| Source id | Title                                           | Reason                                                                                                |
| --------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| a7a491a3  | WIDA ELD Standards Framework (web page row)     | Framework 2020 grades 2-3 PDF, Can Do Key Uses PDFs and Language Charts were read against it; 3 cards |
| d0e3e68d  | ACCESS for ELLs Assessment Suite (web page row) | 2023-24 ACCESS Paper technical report read against it; 1 card                                         |

### B. Worth reading next (metadata/abstract only; not read)

| Source id | Title                                                                                | Reason                                                           |
| --------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| 377359b1  | ACCESS for ELLs: Access to the Curriculum                                            | ACCESS and curriculum access; book chapter, population unknown   |
| 4c653bed  | Voices from Educators: Decision-Making on Accommodations for WIDA ACCESS (AERA 2026) | ACCESS context; accommodations, not instruction                  |
| fd831585  | Success with ELLs: Authentic Assessment for ELLs in the ELA Classroom                | ELA and ELs; abstract says middle/high school, so grade mismatch |
| a70cfcee  | Helping ELLs Access the Language and Content of Science...                           | Integrating language with content; science, grade unknown        |
| 564f71ee  | Summarizing strategies for newcomers (American history)                              | Explicit strategy instruction; ingest status `failed`; secondary |

### C. Background or low relevance

| Source id(s)                                                                   | Title / group                                                                 | Reason                                                                                                                            |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 7f5effd4, b3540108, 5b4f9cf8, 9229d797                                         | Cognitive load / multimedia learning chapters (2009 abstracts)                | General theory for image-plus-text design; not about ELs or children                                                              |
| 0bf32dce, a84b6b0d                                                             | UDL overview and CAST guidelines                                              | Multiple means of representation; general                                                                                         |
| 537a1427                                                                       | UDL in assessment: ELLs with learning disabilities                            | ELs, but assessment and LD                                                                                                        |
| 34c90b8c                                                                       | Can mathematics assessments be valid if learners fail to access what is asked | Language access, but math assessment                                                                                              |
| 2e1e0d8e, f90f2b67, b3a67e64                                                   | Refugee students; newcomer program perception; newcomer programs              | Newcomer context; program-level, mostly secondary                                                                                 |
| 52e7408a, b3e370a9                                                             | "Writing Strategies", "Reading Strategies"                                    | Titles look relevant but Crossref shows chapters from a book on college and university students (population mismatch). Reclassify |
| 98f9788a                                                                       | Instructional Strategies for Improving Students' Learning (2012)              | Unknown content and population                                                                                                    |
| b54287b2, fccf7843                                                             | MSDE and BCPSS site rows                                                      | Pointers; MSDE row has status `failed`; no standards text                                                                         |
| eda05918                                                                       | Common Core State Standards for Mathematics                                   | Wrong subject; the ELA standards (RI.3.3) are not registered                                                                      |
| 966d3101, a5b37b04, a93ae302                                                   | What Works Clearinghouse, IES, ERIC                                           | Portals; useful for locating EL practice guidance, no content stored                                                              |
| 89d45c89, 98a9ba4b, a7b61794, dcf513e1, eb1896b8, b9a0655c, b2acf07b, 47a14cab | Bilingual education effectiveness / program models                            | Program-level evidence, not lesson design                                                                                         |

### Not relevant: 63 sources

Accessibility/WCAG/QTI/SCORM (about 14), learning analytics and predictive models (9), math misconceptions and diagnostics (9), homework and families (5), classroom talk moves (8), game design (3), PD and teacher effectiveness (4), NCTM/NCES/ED/other portals, and the WIDA-query keyword collisions below.

## Queue items

| Group                                                                     | Count | Relevance                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accepted (already registered as sources)                                  | 82    | Covered in the source tables above                                                                                                                                                                                                                                                                                                                                                             |
| Duplicate                                                                 | 3     | Not relevant (WCAG, game design)                                                                                                                                                                                                                                                                                                                                                               |
| Pending: "multilingual learners mathematics instruction"                  | 4     | Marginal. Titles resolved via Crossref: _Teaching Mathematics to Multilingual Learners_ (2023 chapter, academic language), _Language of Instruction and Learners' Participation in Mathematics_ (2016), _Culturally Responsive Instruction for MLs in a Collaborative Math Classroom_ (AERA 2021), and a Deaf/HoH multilingual literacy chapter. Math, not ELA; do not register for this slice |
| Pending: generative AI (daily and responsible-use), ed-tech efficacy, QTI | 27    | Not relevant                                                                                                                                                                                                                                                                                                                                                                                   |

Data-quality notes:

- 4 of the 5 accepted "daily WIDA ACCESS" discovery items are keyword collisions (data-preservation guidance, "11 high-impact practices", student guidance, a dental journal article). They sit in `wida_and_access`. Only the AERA 2026 accommodations item is on topic.
- The queue holds only DOIs/URLs, so topic fit could not be read from the queue itself.

## Gaps for this slice (no DB coverage)

1. Research on instructing ELs in cause/effect connectors or text structure at grades 2-4 (nothing registered).
2. Visuals/multimedia for young language learners (only general cognitive-load chapters).
3. Vocabulary instruction for ELs in grade 3 (nothing registered).
4. The downloaded WIDA PDFs, ELA standards and ACCESS technical report have no source rows of their own; register them with `research add` if you want them findable (not done here, since this run was limited to inserting cards).

## Evidence cards written

| Card id                              | Source   | Decision it informs                                                                                                                                     |
| ------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| d1a115df-f5be-41b3-acbe-837058272892 | a7a491a3 | Explain is only "Present" in ELD-LA at grades 2-3, so label the feature cross-standard (ELD-SI.K-3.Explain plus ELA RI.3.3), not as an ELA Explain code |
| c19f7c84-bf59-44ed-a44c-5e9f02cbcbef | a7a491a3 | Three support tiers for because/so keyed to the PLD sentence-complexity bands (tier mapping is our design choice)                                       |
| b301751d-a67d-47ad-8ff6-0a1402a77d16 | a7a491a3 | Receptive-before-productive task verbs from the Can Do Explain rows, with images at lower levels                                                        |
| 0bec9a46-75d4-47b0-9070-9aae78d57e01 | d0e3e68d | Use sentence starters and a word bank; keep ACCESS-related claims inside what public documents support                                                  |

Each card separates what the source found (finding) from the leap to the feature (implication, marked "LEAP TO FEATURE") and the decision (implementation). The schema has no separate "leap" column, so these ride in existing fields.
