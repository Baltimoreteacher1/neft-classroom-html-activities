# Luma family pilot protocol

**Status: not conducted.** Written 2026-12-07. No one has been recruited, no sessions have run, and there are no
results. Nothing here may be cited as evidence that Luma works.

This protocol adds Luma tasks to `usability-protocol.md` (think-aloud script, SUS, severity scale), `pilot-kit.md`
(notices, stop rules) and `efficacy-plan.md` (what a pilot can and cannot show).

## 1. Before anyone is invited

Every box needs a named person and a date. If one is open, do not run.

| Gate                                                                                                                                                               | Who                           | Done (name, date) |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- | ----------------- |
| Joel authorizes the pilot, including contacting people                                                                                                             | Joel                          |                   |
| BCPS rules checked: does this need research, data-collection or principal approval?                                                                                | Joel with the district office |                   |
| Consent texts approved by a person with authority (H-08)                                                                                                           | District / counsel            |                   |
| A qualified reviewer has approved at least sections 1 and 2 of the Spanish sheet, or Spanish sessions have a bilingual facilitator who says the Spanish is a draft | Bilingual educator            |                   |
| Interpreter arranged for any other home language                                                                                                                   | School                        |                   |
| The Luma build under test is recorded (production build stamp)                                                                                                     | Facilitator                   |                   |

Whether district approval is required has **not** been checked.

## 2. Participants

- **Round 1, adults only:** 5 to 8 caregivers of multilingual children and 3 to 5 educators (ESOL teacher, classroom
  teacher, family liaison). Include at least: a Spanish-preferring caregiver, a caregiver who mostly uses a phone, someone
  who prefers listening to reading, and, if volunteers exist, someone who uses a screen reader, keyboard only or large text.
- **Round 2, only with separate approval:** caregiver and child together for the family activity. Caregiver consent plus
  the child's assent, read aloud, in the family's language.
- Participation never affects grades, services or the family's relationship with the school. Say so out loud.
- Educators who report to the facilitator may decline without giving a reason.

## 3. Consent (draft, not approved)

> We are testing a family guide on a website, not testing you. You will try a few everyday tasks for about 30 minutes.
> We write down what was easy or hard. We do not write your name or your child's name, and we do not record audio, video
> or your screen. Please do not type or say real names, ID numbers or details about your child. If Luma cannot answer a
> typed question itself, that question and up to three earlier ones go to an outside AI company (Google,
> Anthropic or Cloudflare), which may keep a copy for a limited time. The microphone is optional; if you use it, some phones and
> browsers send your voice to their own speech service. You may skip any task or stop at any time, for any reason.

> _Borrador, traducción sin revisar:_ Estamos probando una guía para familias en un sitio web, no a usted. Hará unas
> tareas diarias durante unos 30 minutos. Anotamos lo que fue fácil o difícil. No anotamos su nombre ni el de su hijo o
> hija, y no grabamos audio, video ni la pantalla. Por favor no escriba ni diga nombres reales, números de
> identificación ni datos de su hijo o hija. Si Luma no puede contestar una pregunta escrita, esa pregunta y hasta tres
> anteriores van a una empresa externa de inteligencia artificial (Google, Anthropic o Cloudflare), que puede conservar una
> copia por un tiempo limitado. El micrófono es opcional; si lo usa, algunos teléfonos y navegadores envían su voz a su
> propio servicio. Puede saltar cualquier tarea o parar cuando quiera.

Consent is a yes or no recorded on the session sheet against a participant code. Keep any signed form apart from the notes.

## 4. Language, access and privacy

- The participant chooses the language for the session and may switch or mix at any time. Record the choice.
- In Spanish sessions say first: "El español de Luma es un borrador." Record every wording problem exactly.
- Let people use their own device and settings. Offer a school device only if they prefer it.
- Microphone use is optional and is never required for a task.
- Offer the tasks read aloud. Do not measure reading or typing skill, and do not treat typing as speaking ability.
- Use only the made-up materials in section 8. No real report cards, score reports or school letters.
- Participant codes only (P01, E01). No names, schools, addresses, child details or immigration information in notes.
- Clear the browser's Luma data (Settings, "Forget everything on this device") between participants on a shared device.
- Keep notes in one access-limited folder. Delete session sheets when the findings are written up, and no later than the
  date written on the approved consent.

## 5. Tasks

Success criteria are fixed before the session. Stop a task after 5 minutes. Read the task aloud; do not demonstrate.

| #   | Task as read to the participant                                                                | Counts as done when                                                         |
| --- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| T1  | "Your child is in grade 4 and needs reading practice. Find something to try."                  | A grades 4–5 reading practice set is open                                   |
| T2  | "Find out what the four language areas of the ACCESS test are."                                | Participant names listening, speaking, reading and writing in any language  |
| T3  | "Your child got a math answer. Find a way to help them explain it."                            | Opens a math activity or lesson and says a question they would ask          |
| T4  | "Get one question ready to ask the teacher."                                                   | A question is on the meeting card                                           |
| T5  | "Do a five-minute activity" (with the facilitator as the child, or the real child in round 2)  | Reaches "We did it"                                                         |
| T6  | "Ask something by voice." Then, in a noisy or mumbled second try: "Luma got it wrong. Fix it." | Reaches a relevant answer, or knows to type instead (skip if no microphone) |
| T7  | "Change the language."                                                                         | Luma shows the chosen language                                              |
| T8  | "Without the microphone, ask how to ask for an interpreter."                                   | Gets the interpreter answer or phrase                                       |
| T9  | "Save an activity, leave this page, come back and find it."                                    | The saved activity is open again                                            |
| T10 | "Tell me what happens to a question you type that Luma does not know."                         | Says it goes to an outside AI service, in their own words                   |
| T11 | "Show me how you would use this idea at home tomorrow, without Luma."                          | Describes the strategy and a real moment to use it                          |

Known limit to watch in T9: Luma does not resume a half-finished lesson after leaving the page.

**Comparison with ordinary navigation (optional):** for T1, T2 and T4, half the participants try with Luma first and
half with the site menus first. Report both; with this many people it is descriptive only.

## 6. Measures

| Measure                   | How it is recorded                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------ |
| Task completion           | Alone / with help / not done                                                         |
| Time                      | Minutes and seconds from the end of the task being read                              |
| Unnecessary steps         | Count of actions that did not move toward the goal                                   |
| Navigation errors         | Wrong page or tool opened                                                            |
| Help needed               | What the facilitator had to say or do                                                |
| Accuracy of understanding | Participant restates; facilitator marks right / partly / not, and writes their words |
| Translation quality       | Exact confusing or odd wording, with the screen it was on                            |
| Usefulness                | "Would you use this?" 1–5, plus one sentence why                                     |
| Accessibility barriers    | What, device, setting or assistive technology                                        |
| Independent application   | T11: right / partly / not                                                            |
| SUS                       | Adults, after the tasks (`usability-protocol.md`)                                    |

**Proposed target, not a result:** at least 90% of participants finish each of T1, T2, T4, T7 and T8 without help. With
5 to 8 people one person changes the percentage by 12 to 20 points, so report counts ("6 of 7"), not percentages alone.

## 7. Record sheets (blank)

**Session** (one per participant)

| Code | Date | Role | Language chosen | Device | Access needs or tools | Consent (yes/no) | Build stamp |
| ---- | ---- | ---- | --------------- | ------ | --------------------- | ---------------- | ----------- |
|      |      |      |                 |        |                       |                  |             |

**Tasks**

| Code | Task | Result | Time | Extra steps | Wrong turns | Help given | What they said |
| ---- | ---- | ------ | ---- | ----------- | ----------- | ---------- | -------------- |
|      |      |        |      |             |             |            |                |

**Findings** (one row per problem)

| ID  | Task and screen | What happened | Severity 0–4 | How many people | Fix | Retested |
| --- | --------------- | ------------- | ------------ | --------------- | --- | -------- |
|     |                 |               |              |                 |     |          |

## 8. Made-up materials

- Score report numbers to copy: Listening 4, Speaking 2, Reading 3, Writing 2, Overall 2.8.
- School letter: "Dear Family, Family Math Night is Thursday, March 4 at 5:30 PM in the cafeteria. Please sign and return
  the bottom of this page by February 26."

## 9. Stop rules and reporting

Stop a session if the participant is upset, shares something private (do not write it down), or a safety concern comes
up (follow school procedure). Stop the pilot if a privacy question arises that this document does not answer.

Report counts, quotes that cannot identify anyone, problems by severity and what changed. Do not publish success rates,
testimonials or learning claims from a pilot of this size.
