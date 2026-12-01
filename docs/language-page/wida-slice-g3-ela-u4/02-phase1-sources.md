# Phase 1: raw sources

Retrieved 2026-12-01. Files are in `reports/wida-slice/sources/` (git-ignored: WIDA files carry a copyright notice, and the Can Do files add "personal noncommercial use, no redistribution"). Committed here: `sources-manifest.json` (URL, retrieval date, sha256, terms note per file) and `research-triage.md`.

## Public documents

| Result | Sources |
| --- | --- |
| 12 fetched | WIDA ELD Standards Framework 2020 (K–12, grades 2–3, grades 4–5); Can Do Descriptors Key Uses (2–3, 4–5); Can Do booklet 3–5 (2012); Key Language Uses FAQ; Language Charts (2025); ACCESS technical report paper (2023–24); Common Core ELA Grade 3; a county copy of the Maryland Grade 3 standards (not MSDE-hosted); Maryland identification and placement guidance 2026–27 |
| 3 failed | MSDE standards pages and PDFs (HTTP 403 bot challenge, not bypassed, not a login wall); MSDE ELD standards page (same); ACCESS released sample items (not retrieved: WIDA's page bars sharing them with AI tools) |
| Blocked on login | None of the public ones. **The BCPSS curriculum portals (Wit & Wisdom, Reveal Math, SABES, IQWST, scope and sequence) need Joel's files or his own sign-in; nothing was attempted.** |

Facts the slice depends on, from the fetched documents (paraphrased, page numbers are the document's):

- Grade 3 sits in the WIDA **2–3** cluster. The 2020 framework has no 3–5 cluster.
- In the Language Arts standard (ELD-LA), Explain is only "Present" at grades 2–3 (framework p. 27); Narrate and Inform are most prominent. Explain is most prominent in Social and Instructional language, Math, Science and Social Studies. **So "Explain" for a Grade 3 ELA unit is a cross-standard label** (ELD-SI.K-3.Explain, p. 31), not an ELD-LA Language Expectation.
- At grades 4–5, ELA Explain becomes "Prominent".
- Proficiency Level Descriptors for grades 2–3 (pp. 44–45) are general across Key Language Uses, cumulative, and assume scaffolding. They are not Explain-specific.
- Public documents do not show what an ACCESS "Explain" item looks like, and the ACCESS technical report cites the 2012 standards. A person with access to sample items has to check any "inspired by ACCESS" item type.
- The Maryland Grade 3 text came from a county copy; it needs a check against MSDE.

## Research database (`~/EducationResearchOS/indexes/research.db`)

- The `research` CLI fails because `bin/research` never sets `PYTHONPATH` and the package sits in `scripts/researchos`. A wrapper (`reports/wida-slice/research-wrapper.sh`) exports it and works for `status` and `evidence-card`. The original script is still unfixed (it lives outside this repository).
- Triage against the slice: 35 of 98 sources worth reading, 63 not. Of 31 pending queue items, 4 marginal and 27 irrelevant (four of the five "daily WIDA ACCESS" items are keyword collisions, including a dental article). Detail in `research-triage.md`.
- Four evidence cards were created (database backed up first to `reports/wida-slice/research.db.bak-20261201`). None claims efficacy.

| Card id | Source found | Decision it informs (the leap is ours) |
| --- | --- | --- |
| `d1a115df-f5be-41b3-acbe-837058272892` | Explain is only "Present" in ELD-LA at grades 2–3 (p. 27) | Label the feature cross-standard (ELD-SI.K-3.Explain plus the ELA reading standard), not ELD-LA |
| `c19f7c84-bf59-44ed-a44c-5e9f02cbcbef` | Sentence-complexity descriptors by level | Three support tiers for because / so. The tier mapping is our design, not the source's |
| `b301751d-a67d-47ad-8ff6-0a1402a77d16` | Can Do Explain rows: connectors and cause/effect interpretation precede production; images at lower levels | Spot connectors and match cause to effect before writing sentences; keep a picture at levels 1–2 |
| `0bec9a46-75d4-47b0-9070-9aae78d57e01` | Sentence starters and word banks are consistent with ACCESS writing formats | Keep frames; claim nothing beyond what public documents support |

Not verified: only two WIDA rows carry cards because the database holds metadata, not full text; the PDFs have no source rows of their own (the task allowed card inserts only, so they were not registered).
