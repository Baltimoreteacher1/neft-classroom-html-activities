# Phase 0 Evidence Ledger — Math Literacy Studio

Generated: 2026-12-01, against production (thelanguagepage.com), real browser (Chrome CDP isolated session, no login).

## O1: Basic page load / render sanity

**Status:** NOT REPRODUCED (pages load cleanly)
**Evidence:** `/access-practice-lab/math-literacy` and `/access-practice-lab/math-literacy/skill/g6-ratios` both returned zero network failures (`chrome cdp --net`), correct `<title>`/`<h1>`, and substantial rendered body text (8,296 chars on the skill page). Screenshots: `o1-landing.png`, `o1-skill-g6ratios.png`.
**Detail:** No console-fatal or broken-layout issue found on these two pages. Clean baseline.

## O2: "Write about the math" shows a fixed default, not the problem the student actually worked

**Status:** REPRODUCED
**Evidence:** Skill page default write-block (no URL params): "The ratio of cups of flour to cups of sugar in a recipe is 3:4. There are 42 altogether." Reading Lab engine, loaded with NO params (the normal student click-through path): deterministically defaults to a DIFFERENT problem, "The ratio of cups of rice to cups of water in a pot is 3 to 2" — confirmed identical across two independent loads (deterministic default, not random). Every other engine checked (talk-studio, vocab-explorer) embeds its own copy of the write-block, and in both cases it also shows the flour/sugar default, unrelated to what the engine itself is teaching.
**Detail:** The write-card reads `seed`/`ctx` from its own page's URL (confirmed: `?seed=7` on the skill page changes its problem to match `?seed=7` on Reading Lab), but no engine page writes its resolved seed/ctx back into a shared URL/state the write-card reads. A student who works Reading Lab's rice/water problem and then opens "Write about the math" gets the flour/sugar problem instead. Root cause location (from source, not yet re-verified in this session): `bridge/math-write-card.js` defaults `seed=1, ctx=skill.contexts[0]`.

## O3: Spanish toggle does not translate lab interiors

**Status:** REPRODUCED
**Evidence:** `?lang=es` on the skill page translates nav chrome only ("Docentes", "Estudiantes", "Buscar recursos", "Saltar al contenido") — the actual skill content stays English ("Students use ratio language to describe...", "I name the order of a ratio..."). Reading Lab engine interior with `?lang=es`: 100% English — "Language support", "Mathematics", "The ratio of cups of rice to cups of water in a pot is 3 to 2" — zero Spanish strings. The in-page ES button (`[data-lang-mode="es"]`) does not toggle via synthetic click events either (tested dispatching pointerdown/mousedown/click sequences — `aria-pressed` stayed `false`); only the `?lang=es` URL query param actually engages the mode. Screenshots: `o3-skill-es.png`, `o3-reading-lab-es.png`.
**Detail:** This is a real, user-facing gap: a Spanish-selected student sees translated navigation around a 100%-English lesson and 100%-English interactive engines.

## O4: Error Detective case-count mismatch (printable vs interactive)

**Status:** REPRODUCED
**Evidence:** Interactive Error Detective (`/math-literacy/learn/g6-ratios/error-detective`) shows "Case 1 of 3" (3 cases). The printable resource for the same skill (`/math-literacy/resource/g6-ratios/error-analysis`) shows "Questions (1): replace, regenerate, remove" (1 question).
**Detail:** A teacher printing the error-analysis packet gets 1 of the 3 cases the interactive version offers — not obviously documented as intentional abridgment.

## O5: Interactive engine modules fail to load/mount

**Status:** NOT REPRODUCED
**Evidence:** Swept 12 engines for g6-ratios (reading-lab, sentence-studio, vocab-explorer, talk-studio, listening-lab, error-detective, story-studio, modeling-workshop, concept-comics, translator, transfer-lab) — zero network failures on any, and all render 1,700–3,800 chars of body content consistent with real mounted content. (Three slugs I initially guessed — `math-talk-studio`, `representation-translator`, `language-transfer-lab` — correctly 404'd; the real slugs are `talk-studio`, `translator`, `transfer-lab`, and those all render fine. My own guessing error, not a site bug.)
**Detail:** No broken/blank engine found in this sample. Not exhaustive across all ~95 skills.

## O6: Skill pages lack a uniform template

**Status:** NOT REPRODUCED
**Evidence:** Compared section headers on grade 6 (`g6-ratios`) vs. Kindergarten (`g0-count`): both carry the identical structure — Teach, Practice, Interactive practice, Talk/listen/write, Check and respond, At home, Interactive activities for students, Write about the math, Around this skill.
**Detail:** Template is uniform in this 2-skill sample. Not checked across all ~95.

## O7: Kindergarten write block asks for typed text, contradicting picture/oral-first framing

**Status:** REPRODUCED
**Evidence:** `g0-count` (Kindergarten) "Write about the math" block: "Count on: 3, __, 5, 6. What number goes in the blank?" with a free-text "Your answer" input + "Check" button + "Explain your thinking in writing" link — the identical typed-input UI pattern used on the grade-6 page, with no picture-based or oral/voice alternative present in this block. Screenshot: `o7-k-skill.png`.
**Detail:** A 5-6-year-old emergent/non-writer is asked to type an explanation exactly as a 6th grader is, inside the same widget.

## O8: Literal "[object Object]" text bug on Spanish Passport page

**Status:** REPRODUCED
**Evidence:** `/access-practice-lab/passport?grades=6-8&lang=es` — the literal string **"Empezar: [object Object]"** appears four times, once under each skill-practice domain section (Práctica de escucha, de lectura, de expresión oral, de escritura). Screenshot: `o8-passport-es.png`; full page text captured.
**Detail:** An unstringified JS object is being interpolated into a "Start: ___" call-to-action label in the Spanish render path. Confirmed English Passport NOT separately re-checked for the same string in this pass (recommend checking `?lang=es` is the trigger specifically, vs. all locales).

## O9: Math writing explanations do not surface elsewhere (Passport/Growth Map/portfolio)

**Status:** REPRODUCED (by absence)
**Evidence:** Full Spanish Passport page text (same load as O8) contains sections for general writing growth ("Mi camino de lenguaje", "Mis mejoras", "Línea de tiempo de borradores") populated with an unrelated ACCESS-lab ELA/science sample ("Because agricultural runoff pollutes local rivers, aquatic habitats require filtration") — no mention anywhere of "Math Literacy Studio," "ratio," or any math-specific written explanation.
**Detail:** This is evidence of absence, not a crash — the math write-card submissions do not appear to feed the Passport/portfolio/growth-map surfaces that general ACCESS-lab writing does. Not confirmed via a controlled before/after (no actual student submission was made in this read-only pass, since that would write local state); this is inferred from the Passport's content showing no math-literacy section at all.

## O10: No math-specific speaking ladder; speech capture not found

**Status:** REPRODUCED
**Evidence:** Skill page links to a general, non-math "Voice Lab" (`/access-practice-lab/voice`) whose content is generic ELA-style picture ladders ("The Busy Hallway", "A Day at the Park", "How a Water Filter Works") — no ratio/math-specific speaking ladder exists. No mic/record button found on Voice Lab or on the math Talk Studio engine (`hasMicBtn`/`recorderBtn`: false in both). `window.SpeechRecognition` being defined in `hasSR` reflects Chrome's own built-in browser API, not evidence the site code invokes it — no recording UI was found anywhere checked.
**Detail:** F3 ("Say It speaking ladders") in the spec would need new math-specific content; reusing the existing Voice Lab pattern is viable (its ladder/scaffold mechanic exists) but its current content is 100% non-math.

## O11: Talk Studio has no capture/feedback; Vocabulary Explorer confirmed

**Status:** REPRODUCED (Talk Studio) / CONFIRMED FUNCTIONAL (Vocabulary Explorer)
**Evidence:** Talk Studio (`talk-studio`): "Which one doesn't belong?" discussion cards with sentence-starter frames ("First I ___ because ___", "I agree because ___"), an optional typed note, and "Mark this card done" — no audio capture, no transcript, no feedback on what was actually said, matching O10's finding of no mic UI. Vocabulary Explorer: a legitimate word-study tool (5 terms for ratios: ratio, equivalent ratios, for every, table, part-to-whole ratio) with Meaning/Example/Not-an-example/Picture/Sentence/Spanish-word/Word-parts/Connections views, TTS "Say the word"/"Hear the meaning" (voice OUTPUT only), and "Check yourself" — functioning as designed, not broken.
**Detail:** Talk Studio is a prompt-display tool with no listening/capture layer, as hypothesized.

## O12: Transfer Lab trap types — hand-written vs. generic

**Status:** NOT REPRODUCED (traps appear genuinely skill-specific, not generic/auto-generated)
**Evidence:** g6-ratios Transfer Lab: paint-mixing context (yellow/blue, "2 to 3"), ratio-order traps (A:B vs B:A reversed statements as distractors). g6-percents Transfer Lab: seed-germination context (75 of 100 seeds), percent-specific traps (0.75 decimal equivalence, a 15%-vs-75% numeric mismatch, "75 seeds sprouted" missing its comparison base).
**Detail:** The two skills' trap structures differ in a way consistent with authored, skill-aware misconception design (ratio-order confusion vs. percent/decimal-equivalence confusion), not a generic template with nouns swapped. Only 2 of ~95 skills sampled.

---

## Summary of blocking/design-relevant findings for the Layer 0/1 build

- **O2 (write-card seed/ctx desync)** and **O3 (Spanish doesn't translate lab interiors)** are the two biggest, most concrete, most fixable bugs — both confirmed with precise reproduction steps and exact URLs/params.
- **O8 ([object Object] in Spanish Passport)** is a sharply localized rendering bug, 4 exact hit locations identified.
- **O4 (Error Detective 1 vs 3 cases)** is a real printable/interactive content-parity gap.
- **O7 (Kindergarten typed-writing block)** is a developmental-appropriateness design gap, not a code bug — needs an actual picture/oral-first alternative built, not just a fix.
- **O9 (math writing doesn't surface in Passport)** and **O10 (no math-specific speaking ladder)** are scope gaps the F3/F4/F5 feature work is meant to close, not bugs to patch.
- O1, O5, O6, O12 came back clean/not-reproduced on the samples checked — good news, no blocking infrastructure problems found.
