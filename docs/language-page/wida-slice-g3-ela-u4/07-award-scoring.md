# Scoring against two published programs

Criteria checked from public pages on 2026-12-01 through web search results; the full official criteria pages were not all opened, so **confirm the current text on each official page before entering anything.** No entry has been submitted, registered or paid for. Only the Learner Variability criteria are specific enough to score; EdTech Breakthrough publishes pillars without definitions or weights, so no number is given for it.

## 1. Digital Promise: Learner Variability Product Certification

Criteria as reported ([Digital Promise criteria page](https://digitalpromise.org/product-certifications/learner-variability-criteria/), [EdWeek Market Brief summary](https://marketbrief.edweek.org/marketplace-k-12/new-way-judge-ed-tech-products-learner-variability)): at least six distinct features that support social-emotional needs, cognitive abilities and personal backgrounds, each with an explanation of how learners benefit; at least two features users can adjust themselves; public information on how the product supports learner variation; input from educators and diverse learners in the design; a FERPA letter; renewal every two years.

| Criterion | Status | Evidence in this repo | Gap |
| --- | --- | --- | --- |
| At least six features, each explained | Partial | `award-entry-kit.md` lists read-aloud, bigger text, calm and high-contrast themes, EN / ES / EN+ES, no timers, fading frames, which meets the count on its face | The explanation of who benefits and why is not public per feature; whether each maps to social-emotional, cognitive or background needs is unwritten |
| At least two user-adjustable | Met on its face | Language mode, text size, theme | Re-verify in a browser at certification time |
| Public explanation | Partial | `/about/how-we-make-this/` | It describes how content is made; it does not name learner variability |
| Educator and diverse-learner input | **Not met** | None recorded | The test plan in `06-student-test-plan.md` starts it; teacher input also needed |
| FERPA letter | Not assessed | None | Needs a district or legal contact; not something Claude can supply |

Score: 1 of 5 criteria clearly met, 2 partial, 1 not met, 1 not assessed. This is a self-assessment against a summary of the criteria.

## 2. EdTech Breakthrough Awards

Pillars named on the official judging page ([EdTech Judging Process](https://edtechbreakthrough.com/edtech-judging-process/)): Innovation, Performance, Ease of Use, Functionality, Value, Impact; the page says some may be weighted but gives no weights, and the FAQ names a slightly different set (User Experience, Market Impact). Nothing defines a passing level, so I give no score.

| Pillar | What this repo can show | What it cannot |
| --- | --- | --- |
| Innovation | Bilingual, level-scaffolded practice; the new prototypes (flag-gated, untested with students) | Novelty against competitors is unassessed |
| Performance | Lighthouse and axe numbers in `03-phase2-audits.md` (perf 63 to 99 under 4x CPU; axe 0 violations) | No real-device or load data |
| Ease of Use | Role doors, skip links, 44 px targets | No usability sessions yet |
| Functionality | 980 activities, tools, tests | Breadth is not depth; WIDA tags unreviewed |
| Value | Free, no ads, no third-party analytics (ledger C-004) | No cost comparison |
| Impact | Nothing | No outcome data. The efficacy plan says a study is in planning; no claim should be made |

The Tech & Learning "Best of 2026" deadline recorded in `award-entry-kit.md` (2027-01-08) is unconfirmed on the official page.
