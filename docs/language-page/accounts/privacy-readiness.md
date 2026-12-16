# Privacy readiness for real students

**Status, 2026-12-16: not ready. Real student accounts are off.** The software controls below are built and tested. The agreements, reviews and decisions are not done. Nothing here is legal advice or a claim of compliance.

## What must be true before `CONNECT_REAL_STUDENTS = "1"`

| # | Needed | Who | Status |
| --- | --- | --- | --- |
| 1 | A signed agreement with the school system that names this service, the data, its purpose, deletion and breach notice | District, site owner | Open |
| 2 | The employer's rules on a staff member running a service that students use, including conflict of interest | Site owner, district | Open |
| 3 | A lawyer's review of this page, the privacy notice and the agreement | Lawyer | Open |
| 4 | A decision on backups. The weekly job copies every database to a private Google Drive and a computer for about two months. Student records would go there too | Site owner | Open |
| 5 | For family accounts only: a parental consent method the COPPA rule accepts. **The permission box alone is not one** | Lawyer, site owner | Open |
| 6 | A written information security program: a named person, a yearly risk check and testing | Site owner | Draft below |
| 7 | Native-speaker review of the Spanish permission, privacy and sign-in words | Reviewer | Open |
| 8 | A test restore of `tlp-connect` from a copy | Site owner | Open |

Family accounts open with the same switch as school accounts. If item 5 is not done when items 1 to 4 are, ask for a separate family switch first.

## The rules this was built against

- **FERPA.** Records kept for a school are the school's. The usual path is the "school official" exception: the school controls the data, it is used only for the school's purpose, and it is not passed on. See [PTAC's guidance on online tools](https://studentprivacy.ed.gov/faq/i-want-use-online-tool-or-application-part-my-course-however-i-am-worried-it-violation-ferpa).
- **COPPA.** The amended rule has applied in full [since April 22, 2026](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule). It needs a [written retention policy in the notice and a written security program](https://www.hunton.com/privacy-and-cybersecurity-law-blog/ftc-publishes-final-coppa-rule-amendments). The FTC did **not** finalize its proposed rules for schools, so school permission in place of a parent's rests on older FTC guidance. Ask the lawyer about this one by name.
- **Maryland Education Article §4-131** ([text](https://mgaleg.maryland.gov/2024RS/Statute_Web/ged/4-131.pdf)). Protect covered information, keep reasonable security, and delete within a reasonable time when the school asks. No targeted ads, no selling, no profile except for a school purpose, no disclosure beyond the listed cases. A service provider (here, Cloudflare) must be bound by contract to the same limits. Names, aliases and unique pseudonyms are all covered information, so a nickname does not take a record outside the law.

## What is collected

| Data | Why | Seen by | Kept |
| --- | --- | --- | --- |
| First name, nickname or initials an adult typed | Teacher and student know whose account it is | Student, class teachers, linked guardian | Until the account is deleted |
| Login name, keyed hash of the PIN | Sign-in | Login name: student, own class teachers. Hash: nobody | Same |
| Grade range, language, text size | Page layout | Student, guardian | Same |
| Saved answers, writing, notes, progress | Resume on another computer | Student, own guardian. Not browsable by teachers | Same |
| Turned-in work and feedback | Teaching | Student, class teachers, linked guardian | Same |
| Counts: activities, tries, right answers, dates | Teaching | Student, class teachers, linked guardian | Same |
| Wrong sign-in tries, as keyed hashes of the login name and network address | Stop guessing | Counts only, site owner | About a day |
| Audit history: action, role, random ids | Accountability | Site owner | 400 days |

Never asked for: last name, birth date, address, phone, email, school id number, photo, disability, immigration status, official test scores. Voice recordings stay on the device. A student's free writing can still contain personal details, so it is treated as confidential. No saved work goes to an AI service, analytics or an error report. Server logs hold the route and the kind of failure only.

## Retention policy (draft for the notice)

Student accounts are kept so the student can resume work and the teacher can teach from it. An account nobody uses is deleted after 400 days, or the time the school agreement sets (30 to 1,100 days). An archived class is deleted after a year. A teacher, guardian or school can have a record deleted sooner. Backups hold deleted records for up to 30 days at Cloudflare and about two months in the owner's copies.

## Security program (draft)

Coordinator: the site owner. Each year, and after any incident: list the risks, rerun every check in `README.md`, have someone who did not write the code review changes to `functions/_lib/connect/`, practise a restore, and write down what changed.

First independent code review: 2026-12-16, by a separate AI reviewer, not a person. It found 12 issues; 11 were fixed with a regression test each, and the twelfth (browser-marked scores) is described in `README.md`. **A human security review has not happened.**

## Text for a school agreement (for the lawyer to edit)

> The Language Page provides accounts for the school's students at the school's direction. It collects only the data in the attached table and uses it only to run the service for the school. It does not sell data, show ads, build profiles for other purposes or train AI with student work. The school owns its records. On written request it receives a copy within __ days and deletion within __ days, backups excepted as described. Data is stored by Cloudflare under a contract with the same limits. The school is told of a breach that affects its students within __ hours of discovery.

School contact: ______  Authorized signer: ______  Date: ______  Grades and teachers covered: ______

## Turning it on, once every row above is closed

1. Ship `CONNECT_REAL_STUDENTS = "1"` and update the privacy page, which now says accounts are a trial.
2. On `/connect/admin/`, add a **new** organization for the school, choose **Allow real students**, and type who signed, when, and where the agreement is.
3. Approve its teachers into that organization. Teachers with made-up classes delete those first.
4. Start with one class. Check sign-in, a save, a resume and a deletion before adding more.
