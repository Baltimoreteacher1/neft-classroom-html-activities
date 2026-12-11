# Spanish review for family pages

This is the review guide for the Spanish on The Language Page's family pages: the family hub, Family Resources, the
Conference Kit, AI help, Luma, the Teach-Back Postcards and Home Echo.

**No Spanish on these pages has been reviewed by a native speaker.** The repository holds no record that says otherwise:

- `tools/lp/data/spanish-review.json` lists all six family sets as `draft`.
- `data/luma-spanish-review.json` holds 2,313 Luma strings, all `needs-native-review`, with 0 approved (H-37 in
  `docs/language-page/human-required.md`).
- `data/lp-review/status-snapshot.json` (the lab review queue) is empty: no block has a human review.
- `human-required.md` H-05, H-13, H-21, H-29, H-35 and H-37 all say the Spanish is unreviewed.

The Spanish was written by the site's authors with machine help. The audit described below was done by an AI agent with
a local machine-translation back-check (`edu_ai_translate`). That is preliminary QA. It does not count as a review.

## 1. How a reviewer approves a set

A reviewer is a native-speaking educator or bilingual family liaison. Record a review in one file only:
`tools/lp/data/spanish-review.json`.

1. Read the set's pages (the `surfaces` list) in Spanish and in the EN+ES "both" view. Start with the uncertain strings
   in section 4.
2. Ask for corrections in the source files named there, or make them yourself, then run the checks in section 5.
3. When the set reads right, edit its entry:

   ```json
   "conference-kit": {
     "status": "reviewed",
     "reviewer": "Bilingual family liaison",
     "date": "2027-01-15"
   }
   ```

   `reviewer` is a role, never a person's name. `date` is the day of the review, `YYYY-MM-DD`.

4. Commit. The pages then show "Spanish reviewed by Bilingual family liaison, 2027-01-15" in place of "Spanish: draft,
   awaiting native-speaker review", and the table on `/about/how-we-make-this/` changes too.

Gate G-16 rejects `reviewed` without a role and a valid date, a reviewer that names a model or tool, an unknown set id,
a missing set, and a draft that carries a reviewer or date. Any later change to the Spanish of a reviewed set should go
back to `draft` until the reviewer checks the change.

Luma keeps its own string-by-string queue. Approve Luma strings with
`node scripts/spanish-review-sheet.mjs --set luma --import FILE.csv` (see `docs/language-page/LUMA.md`), then set
`luma` to `reviewed` here once the whole set is approved.

## 2. How suggestions arrive

Any element with `data-suggest-es="<set id>"` gets a "Suggest a better translation" button from
`lp/assets/teachback/suggest.js`. A tap copies a short note:

```
Translation suggestion for The Language Page
Page: /family/postcard/
Text set: postcards
Current Spanish: <the Spanish shown>
Better translation:
```

The family pastes it into a message to their child's teacher or school, and the teacher passes it to the reviewer.
Nothing is sent by the site and nothing is stored. The note has the page path only, never the query or the `#fragment`
(a postcard's fragment stays on the device). If the clipboard is blocked, the note stays visible in a box to copy by
hand.

There is no mailto: link because the site has no public contact address (H-26 in `human-required.md`). When an address
is chosen, add it in `suggest.js` and say so on the privacy page.

## 3. Style guide

### Register

- Speak to families with **usted**: _Elija el grado de su hijo o hija._ Speaking to the whole family with **ustedes** is
  also fine (_Lean juntos_).
- **Tú** is right only where the text speaks to a child or a student: questions the family asks the child (Conference
  Kit talk questions, dinner prompts, talk cards), the child's own page, student practice inside Luma, and quoted
  speech in «…». The gate skips quoted speech and the places listed in the allowlist of
  `tools/lp/data/spanish-glossary.json`, each with its reason.
- Site chrome (header, footer, navigation, "Inglés para la escuela, en tu idioma") is shared with student pages and
  uses tú today. Whether family pages should get usted chrome is a reviewer decision (section 4, R-1).

### Key terms

The gate fails a family-facing string that uses a disallowed variant. The canonical choice and the reason:

| English           | Spanish (canonical)                                   | Not this                                                       | Why                                                                                                                                                    |
| ----------------- | ----------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| teacher           | maestro (maestro o maestra)                           | profesor, profesora                                            | What US elementary and middle schools say to families. _Docente_ stays in navigation labels.                                                           |
| score report      | reporte de puntajes                                   | informe de puntajes, reporte de puntaje, informe de resultados | Already used by Luma, the hub and the ACCESS guide. A report card is a _boleta de calificaciones_.                                                     |
| WIDA ACCESS test  | la prueba WIDA ACCESS (then _la prueba ACCESS_)       | examen ACCESS, evaluación ACCESS, ACCESS for ELLs              | _Examen_ sounds pass-or-fail, and ACCESS does not decide whether a child passes. _ACCESS for ELLs_ is the old name, kept only in the trademark notice. |
| ESOL              | ESOL                                                  | ESL                                                            | The program name the school uses. Explain it once: _inglés para hablantes de otros idiomas_.                                                           |
| proficiency level | nivel de dominio del inglés (or _nivel_)              | nivel de competencia, de suficiencia, de proficiencia          | Plain _nivel_ is what the pages use now. _Proficiencia_ is an anglicism.                                                                               |
| family / parent   | familia                                               | padres de familia, apoderado                                   | The site speaks to the whole family. _Padres_ stays in the fixed phrase _conferencia de padres y maestros_.                                            |
| child             | su hijo o hija                                        | hijo/a                                                         | Written out on almost every page. The slash form is hard to read aloud and for screen readers.                                                         |
| conference        | conferencia; the kit is the _Kit para la conferencia_ | Kit para conferencias, junta de padres                         | Schools call the event a _conferencia_; _reunión_ is fine for any meeting. The page calls itself _Kit para la conferencia_ in its title and heading.   |
| homework          | tarea                                                 | deberes                                                        | US school Spanish.                                                                                                                                     |

The glossary is a draft as well. A reviewer can change any canonical choice in `spanish-glossary.json`, and the gate
follows it.

### Other conventions in use

- Grades: _Kínder_, _1.º_, _Grados 6.º–8.º_.
- _Mensaje_ translates an AI "prompt" on the AI help page.
- Fill-in placeholders keep brackets: _[Nombre del estudiante]_.
- English words a child is learning stay in English inside Spanish sentences: _Usa «because»_.

## 4. Strings for a human reviewer

Fixed in this pass (clear errors, no meaning change), so a reviewer knows they changed:

| File                                                     | Where                                                         | Before                                       | After                                        |
| -------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------- | -------------------------------------------- |
| `tools/lp/data/family-resources.json`                    | `familyRights[2]`                                             | los reportes de puntaje WIDA ACCESS          | los reportes de puntajes de WIDA ACCESS      |
| `tools/lp/data/conference-kit.json`                      | strengths label, `concerns.k-1[5]` and `noteCues.k-1[3].hint` | mi hijo(a)                                   | mi hijo o hija                               |
| `tools/lp/data/family-toolkits.json`                     | `letters[3]`                                                  | si mi hijo(a), [Nombre del estudiante]       | si mi hijo o hija, [Nombre del estudiante]   |
| `tools/lp/data/i18n.json`                                | `fr.conf.crumb`                                               | Kit para conferencias                        | Kit para la conferencia                      |
| `lp/assets/luma/demos.js`, `settings.js`, `knowledge.js` | Conference Kit labels and the conference answer               | Kit para conferencias                        | Kit para la conferencia                      |
| `lp/assets/luma/entry.js`                                | `entries.family` (the Luma button on family pages)            | Ensaya una pregunta para la escuela con Luma | Ensaye una pregunta para la escuela con Luma |
| `lp/assets/luma/agent.js`                                | `REAL_LIFE_CARDS[absent]`                                     | Mi hijo/a no se siente bien hoy…             | Mi hijo o hija no se siente bien hoy…        |

Waiting for a fix in a file another workstream owns (the gate allowlists them as `pending`):

| File                                                | Before                                                                          | After                                                                                  |
| --------------------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `tools/lp/site/guide.mjs` line 104                  | El Kit para conferencias, preguntas por grado, …                                | El Kit para la conferencia, preguntas por grado, …                                     |
| `tools/lp/site/guide.mjs` line 105                  | Conference Kit · Kit para conferencias                                          | Conference Kit · Kit para la conferencia                                               |
| `tools/lp/site/guide.mjs` line 131                  | Abrir el Kit para conferencias                                                  | Abrir el Kit para la conferencia                                                       |
| `tools/lp/site/guide.mjs` line 132                  | El español de esta página es un borrador pendiente de revisión.                 | El español de esta página es un borrador pendiente de revisión por un hablante nativo. |
| `tools/lp/site/family-resources.mjs` line 88        | Abrir el Kit para conferencias                                                  | Abrir el Kit para la conferencia                                                       |
| `access-practice-lab/src/views/privacy.js` line 160 | …cuando no puede responder sola, tu pregunta y hasta tres preguntas anteriores… | …cuando no puede responder sola, su pregunta y hasta tres preguntas anteriores…        |

Uncertain: not changed, for the reviewer to decide.

| Id   | File, key or place                                                                                                                                                                                  | English                                                                                          | Current Spanish                                                                                | Concern                                                                                                                                |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| R-1  | `tools/lp/data/i18n.json` `brand.tagline`, `signals.btnBrowser`, `luma.entry`                                                                                                                       | English for school, in your language; …(your browser asks not to be tracked); Practice with Luma | Inglés para la escuela, en tu idioma; …(tu navegador pide no ser rastreado); Practica con Luma | Site chrome uses tú on family pages too. It is shared with student pages, so changing it changes every page.                           |
| R-2  | `tools/lp/site/luma-page.mjs` line 30                                                                                                                                                               | (Luma page practice section)                                                                     | Practica y repasa con Luma                                                                     | Tú on the Luma family page. Fine if the section is for students; _Practique y repase_ if it is for families.                           |
| R-3  | `lp/assets/luma/agent.js` personal English studio (`T.sub`, `openAgentStudio`, `SENTENCE_MISSIONS`, `SHADOW_PHRASES`)                                                                               | Your personal English guide… / Welcome to your Personal English Studio. Choose a plan…           | Tu guía personal de inglés… / Bienvenido a tu Estudio Personal de Inglés. Elige un plan…       | The studio speaks to adult family members with tú. _Bienvenido_ is masculine only (_Le damos la bienvenida_ avoids it).                |
| R-4  | Hub, `tools/lp/site/guide.mjs`                                                                                                                                                                      | Tap one to start. / Pick a grade and a skill                                                     | Toquen una para empezar. / Elijan un grado y una destreza                                      | Ustedes on the hub, usted (_Elija_) on Family Resources. Both are formal; pick one for the family pages.                               |
| R-5  | `tools/lp/data/i18n.json` `fr.ai.lede`                                                                                                                                                              | …without it doing the thinking.                                                                  | …sin que piense por su estudiante.                                                             | The subject is unclear: the back-translation read it as "without you thinking". Suggested: _sin que la IA piense por su estudiante_.   |
| R-6  | Hub, `guide.mjs` line 104                                                                                                                                                                           | calm home routines, … and your rights as a multilingual family                                   | rutinas en casa, … y sus derechos                                                              | "Calm" and "as a multilingual family" are missing. Suggested: _rutinas tranquilas en casa, … y sus derechos como familia multilingüe_. |
| R-7  | `tools/lp/data/family-resources.json` `familyRights[1]`                                                                                                                                             | extra reading, math, or language support                                                         | apoyo adicional en lectura, matemáticas o inglés                                               | "Language support" became "English". This may be intended (ESOL) but it narrows the right.                                             |
| R-8  | `tools/lp/data/family-resources.json` `familyRights[3]`                                                                                                                                             | strengthens your child's brain, vocabulary…                                                      | fortalece el pensamiento, el vocabulario…                                                      | "Brain" became "thinking". Probably a deliberate softening; confirm.                                                                   |
| R-9  | `conference-page.mjs` (Talk with my child), `family-resources.mjs` (child's name label), `lp/assets/family-resources.js`, `lp/assets/conference-notes.js`, i-Ready score text in the Conference Kit | my child, your child                                                                             | mi hijo(a), su hijo(a)                                                                         | Most pages write _hijo o hija_; these labels use _hijo(a)_. Both are readable; choose one.                                             |
| R-10 | `tools/lp/data/conference-kit.json` `childPage.*`, `talk.*`                                                                                                                                         | your teacher                                                                                     | tu maestro(a)                                                                                  | Bracket form on the child's page. Alternatives: _tu maestro o maestra_, or _tu maestro_.                                               |
| R-11 | Conference Kit and Luma                                                                                                                                                                             | conference, parent-teacher conference                                                            | conferencia, reunión con el maestro, reunión de padres y maestros, conferencia de padres       | Several names for the same event. The glossary allows all of them; a reviewer may want one.                                            |
| R-12 | `tools/lp/data/spanish-review.json` `home-echo` label | Home Echo | Eco del hogar | A new product name, used on the family page and in this file. Confirm it reads naturally to families. |
| R-13 | `tools/lp/data/spanish-glossary.json`                                                                                                                                                               | proficiency level                                                                                | nivel de dominio del inglés                                                                    | Not on any page yet. Confirm before postcard and Echo text uses it.                                                                    |
| R-14 | `tools/lp/data/ai-support.json`                                                                                                                                                                     | prompt                                                                                           | mensaje                                                                                        | _Mensaje_ is plain; _instrucción_ is closer to "prompt". Choose one for the AI help page.                                              |

## 5. Checks

```sh
node tools/lp/build-site.mjs
node tools/lp/check.mjs --only G-16    # glossary, register, spanish-review.json; control must catch the seeded defects
node scripts/spanish-review-sheet.mjs --set luma --sync   # after changing any Luma Spanish
npm run check:lp                       # the whole front-layer gate
```

G-16 reads `tools/lp/data/spanish-glossary.json` for the terms, the register words and the allowlist, and scans:

- the family data files (`family-resources.json`, `family-toolkits.json`, `conference-kit.json`, `ai-support.json`, and
  `teachback.json` when it exists);
- the family interface strings (`fr.`, `ai.`, `pc.`, `echo.`, `sr.` keys, every key in `i18n/core.json`,
  `i18n/postcard-family.json`, `i18n/family-hub.json` and `i18n/spanish-review.json` when they exist, and every key a
  family page renders);
- every Luma string, from `data/luma-spanish-review.json`;
- the Spanish text (`lang="es"`) on every generated page under `/access-guide/families/` and `/family/`.

When the postcard and Echo strings land, the gate covers them with no change. If they use another i18n prefix or file,
add it to `FAMILY_I18N_PREFIXES` or `FAMILY_I18N_FILES` in `tools/lp/gates/spanish.mjs`.
