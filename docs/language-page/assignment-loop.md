# Assignment loop with no logins (share a set, collect completion codes)

A teacher builds a short set of Practice Lab activities, shares one link, and students finish it on their own devices. Each
student gets a short completion code. The teacher pastes the codes into Class data and sees results. There are no student
accounts and no server-side student records. **Nothing is sent to or stored on a server.**

## The flow

1. **Build.** Teacher Hub, Plan & assign, "Share a set and collect completion codes" (`access-teacher/acc-set-panel.js`).
   Choose 1 to 12 activities (grades 3-5 and 6-8; K-2 uses a different player and is not offered yet), reorder, add an optional
   label. Copy the student link, or print the English and Spanish instructions card (`shared/assign-receipt/card.js`).
   The set is remembered in this browser only (`accessTeacher:v1:assignSets`) so Class data can name it later.
2. **Share.** `https://thelanguagepage.com/access-practice-lab/set?v=1&ids=<id>,<id>&l=<label>`. The link holds the activity
   ids and the label, nothing else. Every id is checked against `access-practice-lab/content/index.json`. The label is refused
   if it looks like an email, link or phone number.
3. **Finish.** The student opens the link (`src/views/set.js`), starts, and works through the activities in the normal player
   (`/play?...&set=1`). The last step goes to `/set/done`. Only work saved after the student pressed Start counts, so earlier
   practice on a shared device does not count toward the set. The only thing the page stores is that start time
   (`accessPracticeLab:setStart:<set code>`); "Start everything fresh" clears it.
4. **Code.** The student sees a code such as `1A2B-3C4D-5E6F` (Crockford base32, groups of four) and can type the number or
   letters (up to three) their teacher assigned. They are told never to type a name.
5. **Import.** Class data, Import class data, "Bring in completion codes" (`access-teacher/predictive/cd-receipts*.js`). Paste
   one code per line, with the set link above them to name the activities. Each line is checked; bad lines are listed with a
   reason; repeats count once; a later, more complete code for the same tag and set replaces an earlier one. A sample batch is
   built in.

## What a code holds

Version, a 25-bit set id (a hash of the ordered activity ids), the activity count, an optional 0 to 3 character tag, and per
activity one of: not finished, finished, getting started, almost there, strong. The bands come from the lab's own saved
result for that activity, never from raw answers. Layout and arithmetic are in `shared/assign-receipt/code.js`.

**A code is a typo-checked receipt, not a tamper-proof record.** Two check characters (the data read as base 32, modulo the
prime 1021) catch every single mistyped character and every swapped neighbouring pair; a dropped or added character fails on
length. Anyone who reads the source can build a valid code. Treat it like a slip of paper: it says a student reports finishing.
It cannot prove who did the work. The student page, the instruction card and the importer all say so.

## How codes map into Class data

One row per receipt per activity, in the columns every Class data view reads:

| Class data column                        | From the code                                                                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Student Name                             | `Tag 07` when a tag was typed, otherwise `Code` and the last four characters                                                    |
| Assessment                               | the set label, or `Set <code>` when the importer does not know the set                                                          |
| Standard                                 | the activity's skill (or `Activity n`)                                                                                          |
| Class/Period                             | what the teacher typed in the import box, else `Class`                                                                          |
| Score (%)                                | a planning value for the band: getting started 45, almost there 68, strong 88; blank when finished with no band or not finished |
| Result band, Finished, Set, Tag, Receipt | extra columns; `Receipt` is how a later paste recognizes its own rows                                                           |

The supplemental file gets `Activities finished`, `Activities assigned` and `Completion (%)` per student, so completion can
be compared with scores in the existing analyses. The score values are for charting a band. They are not percent scores.
Rows the teacher already had are not touched.

## Privacy

- No account, no name, no email. A code and a link contain no student data.
- No request carries a code or a result. The e2e check fails if any non-GET request or cross-origin request is made.
- The teacher's browser keeps the set (ids and label) and, once added, the Class data rows, as it does for any Class data.
- A tag is a number or letters the teacher chose. Do not use initials or a student id that identifies a student outside the class.
- The public privacy page (`/access-practice-lab/privacy`) has an "If your teacher shares a practice set" section; the
  generated `privacy.md` carries it.

## Limits and not done

- Sets are limited to grades 3-8 standard-player activities (no K-2, no Model-Test).
- The code is shown once the student reaches the end of the set (or from "Get my code" at any time). There is no per-activity code.
- Spanish text on the student page and the card is machine-drafted and not reviewed by a Spanish speaker.
- Not classroom-tested and not accessibility-certified. Automated axe checks only.

## Checks

- `node --test tools/assign-receipt.test.mjs`: round trip, every single-character typo refused, malformed and old-version
  codes, set link validated against the real registry, import and mapping through `cd-core`.
- `node tools/access-assign-loop-e2e.mjs`: build a set, open the link, finish three real activities, get the code, paste it
  with a typo, a repeat and a stray line, add it, and see Class overview draw from it; axe and overflow at 390 and 1280 px.
