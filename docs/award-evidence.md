# Teach-Back Postcards and Home Echo: evidence file for award applications

**Status, 2026-12-11.** A preparation file, not an application. It describes a design and the evidence a pilot could
collect. **There are no results.** No class or family has used the feature yet. Nothing has been entered, registered
or paid for; which programs to enter is Joel's decision (D10 in
[language-page/award-program-prompt.md](language-page/award-program-prompt.md)).

Read this together with:

- [language-page/award-entry-kit.md](language-page/award-entry-kit.md): the programs, what each asks and what is
  still unconfirmed. Its rules for any entry (section 5) apply here.
- [language-page/claims-ledger.md](language-page/claims-ledger.md): every claim an entry may make must have a
  `verified` row there. Nothing in this file adds one.
- [language-page/efficacy-plan.md](language-page/efficacy-plan.md) and [language-page/pilot-kit.md](language-page/pilot-kit.md):
  the site's study plan and pilot templates. The pilot sketch below fits inside them.
- [teach-back-echo.md](teach-back-echo.md): how the feature works and its privacy model.

## 1. The problem

Many multilingual families hear from school in one direction: a newsletter, a notice, a report card, often in a
language they read less well than their home language. A family that wants to help with schoolwork may not know the
English words the class is using, and the school rarely hears back what happened at home. The usual tools for hearing
back (a portal login, an app, a parent email list) ask for accounts and personal details that many families do not
have, or do not want to hand over, and that schools then have to protect.

Families also bring knowledge the school rarely asks for: how a thing is done where they grew up, words in the home
language, ways of explaining. Messages sent home seldom ask about any of this.

## 2. What is new in this design

These are statements about the design, checked against the code and the contracts. They are not claims of impact.

| Feature                           | What it means                                                                                                                                                                                                                                                                             | Where to check                                                          |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| A three-way loop with no server   | Student → family → teacher → student, using links, QR codes and short paper codes. The postcard and the Echo live in URL fragments, which browsers do not send to servers.                                                                                                                | [teach-back-echo-contracts.md](teach-back-echo-contracts.md) §1, §3, §6 |
| No accounts, no personal data     | No login for anyone. The Echo carries exactly eight fixed fields (`ECHO_FIELDS`): no name, no free text, no device id, no time finer than an ISO week.                                                                                                                                    | `lp/assets/teachback/codec.js`; privacy test (planned, workstream F)    |
| Content comes from the curriculum | The words, frame and routine on each postcard come from the activity's own glossary and frame data at build time. Nobody writes postcard content by hand.                                                                                                                                 | contracts §2; `tools/lp/site/postcards.mjs`                             |
| The child is the teacher          | The routine asks the student to teach the words and idea to someone at home, using a frame at their own proficiency level.                                                                                                                                                                | contracts §2 (`frames` by level)                                        |
| Home language counts              | The family question asks about home practice ("How is this done where you grew up?"), and the Echo records whether the talk happened in English, Spanish, both or another language. Using the home language is a reflection the family can choose, and the design treats it as a success. | contracts §3 (`L`, `R` = 3)                                             |
| Counting on the teacher's device  | The teacher's tally stays in their own browser, with a reset button. The one number that can leave (a Beta Usage total) is sent only when the teacher presses a button, and it contains nothing from any Echo.                                                                            | contracts §6 invariants 4 and 5                                         |

For a jury, in one sentence: a family can answer the school without giving the school anything that
identifies them, and the school learns whether the learning reached home and in which language.

## 3. Alignment notes

Alignment is the author's mapping, not certification by anyone. Entries must say "aligned to" (claims ledger C-002 is
still `unverified` pending WIDA content review, H-03).

**WIDA ELD Standards Framework, 2020 Edition** (WIDA; source S01 in
[language-page/learning-cycle/sources.json](language-page/learning-cycle/sources.json)). Each catalog entry carries
the activity's Key Language Use (Narrate, Inform, Explain or Argue). The frame on the postcard is chosen from the
activity's frames or the site's KLU frame bank for that use and the student's level band. A teach-back at home is an
expressive, oral use of the same language function the student practised in class. Limits: KLU tags on activities are
inferred and unreviewed (H-03). Only part of the catalog carries a KLU: 42.2% of 933 activities, per
[language-page/coverage-matrix.md](language-page/coverage-matrix.md).

**Family-school partnership research.**

- Mapp, K. L., and Kuttner, P. J. (2013). _Partners in Education: A Dual Capacity-Building Framework for
  Family-School Partnerships._ SEDL and the U.S. Department of Education. The framework asks for engagement that is
  linked to learning, relational, and that builds the capacity of both staff and families. The postcard ties every
  home conversation to that week's activity (linked to learning), and the Echo gives families a way to answer
  (two-way). `[VERIFY: confirm title, publisher and the framework's wording against the published PDF before quoting]`
- Moll, L. C., Amanti, C., Neff, D., and González, N. (1992). "Funds of Knowledge for Teaching: Using a Qualitative
  Approach to Connect Homes and Classrooms." _Theory Into Practice_ 31(2). The family question invites knowledge from
  home into the lesson's topic. `[VERIFY: confirm citation details]`
- National Academies of Sciences, Engineering, and Medicine (2017). _Promoting the Educational Success of Children
  and Youth Learning English: Promising Futures._ Source S29 in `learning-cycle/sources.json`. Cite only passages
  someone has re-read for this use. `[VERIFY: chapter and page for any family-engagement statement]`

**Home language and translanguaging.**

- Otheguy, R., García, O., and Reid, W. (2015). "Clarifying translanguaging and deconstructing named languages: A
  perspective from linguistics." _Applied Linguistics Review_ 6(3), 281-307. Source S27 (abstract only). It supports
  letting learners use their full language repertoire for thinking. It is a theoretical argument, not an efficacy
  study.

**Learning by explaining.**

- Swain, M. (1993). "The Output Hypothesis: Just Speaking and Writing Aren't Enough." Source S13 (abstract only).
  Producing language pushes learners to notice gaps. That is the reason for asking the child to explain at home.
- Research on learning by teaching (for example, the work of Fiorella and Mayer). `[VERIFY: no source in this repo
yet; find and read a specific paper before citing anything]`

Do not cite any source from this section on the public site until it passes the claims process. The ledger notes that
research citations on the Evidence page are marked `[VERIFY]` and kept off the site until checked.

## 4. What a pilot can collect, and what it cannot show

The feature produces a small, fixed set of counts. All of it sits on the teacher's device unless the teacher chooses to
copy it into a pilot report.

| Can be collected                     | From                                          | What it shows                                                                     | What it does **not** show                                                                                                                                                    |
| ------------------------------------ | --------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Postcards made per activity and week | teacher's own record of what was sent home    | how often the routine was offered                                                 | that anyone opened it                                                                                                                                                        |
| Echoes returned per postcard         | the teacher tally (deduplicated by code)      | that some family finished the flow and the code came back                         | who sent it; how many different families (one family can send two, see the nonce note in [teach-back-echo.md](teach-back-echo.md)); whether the child really taught anything |
| Completed vs not                     | Echo `C`                                      | what the family reported                                                          | that the routine was done well, or at all                                                                                                                                    |
| Language used at home                | Echo `L`                                      | the share of reported conversations in English, Spanish, both or another language | language proficiency of anyone; which other language                                                                                                                         |
| Reflection chosen                    | Echo `R`                                      | which of four fixed statements families picked                                    | learning; satisfaction; anything a family did not have a button for                                                                                                          |
| Grade band (optional)                | Echo `G`                                      | the spread across bands                                                           | anything about a single child                                                                                                                                                |
| Opt-in Beta Usage total              | signals endpoint, `lp:home-echo` / `complete` | that the panel was used on some teacher device                                    | anything about Echo content, classes or families                                                                                                                             |

The data can show reach and reported home-language use. It cannot show learning gains, language growth,
ACCESS results or family satisfaction. A pilot that wants any of those needs its own instruments and consent under
[language-page/efficacy-plan.md](language-page/efficacy-plan.md), not this feature's counts.

## 5. Pilot protocol sketch

A draft for discussion. It changes nothing in the efficacy plan, and the district approval it names is still needed.

- **Recruit.** Two to six classrooms whose teachers already use the front-layer practice pages, across at least two
  grade bands, with families who speak English, Spanish or another language. Joel or a district partner chooses them
  (D9, D15 in the efficacy plan).
- **Consent.** The feature collects no personal data, so collecting the Echo counts needs no research consent of its
  own. That is a design statement, not a legal opinion. School and district approval to run a pilot is still
  required. Families still get a plain notice of what the postcard is, adapted from the draft notice in
  [language-page/pilot-kit.md](language-page/pilot-kit.md) and reviewed under H-08 before use. Any interview,
  survey or student work added to the pilot needs the full consent process in the pilot kit.
- **Duration.** One term, about 8 to 10 weeks, with one postcard per week per class, sent at the end of a practice
  activity the class is already doing.
- **Teacher log (weekly).** Postcards sent, Echoes received, the tally's language and reflection counts copied by hand,
  and one line on what did not work. Use the fidelity log in the pilot kit for minutes and task types.
- **Optional, with separate consent.** A short teacher interview at weeks 5 and 10. Families get a choice of a short
  conversation in their language through a bilingual staff member. Nothing from these goes into the product.
- **Report.** Counts with their denominators (postcards sent, Echoes returned), shares by language and reflection,
  what teachers changed, and the stop-rule events. Report descriptively, with no significance claims, as the efficacy
  plan requires. Name every limit in section 4.
- **Stop rules.** As in the pilot kit: stop and tell the district if a family withdraws, a privacy question comes up
  that the design does not answer, or a technical problem loses data.

## 6. Honesty section

This mirrors the site's standard (claims ledger, award entry kit section 5, efficacy plan "Limits").

- **Pilot, not district-wide evidence.** Anything a pilot finds describes a few self-selected classrooms over one term.
  It is a reason for a larger study, not a claim.
- **No results exist.** This file describes a design and what could be measured. No count, quote, testimonial,
  partner, adoption or outcome appears here, and an entry must not present any as if it existed.
- **Spanish is a draft** awaiting native-speaker review (H-05; set status in `tools/lp/data/spanish-review.json`, see
  [spanish-review.md](spanish-review.md)). The family view says so on screen.
- **Accessibility is not audited by a person.** The target is WCAG 2.2 AA and axe runs in automated checks. No NVDA
  or VoiceOver pass and no third-party audit has been done (H-10).
- **Alignment is unreviewed.** "Aligned to the WIDA ELD Standards Framework (2020)" is the author's mapping, and KLU
  tags await review (C-002, H-03). This is not a WIDA product and makes no ACCESS prediction (C-001).
- **Privacy wording is not legal advice.** The privacy statement is a draft for counsel (H-08).
- **Citations marked `[VERIFY]` are unchecked** and must not appear in an entry until someone reads the source.
