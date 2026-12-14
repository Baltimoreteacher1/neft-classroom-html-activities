# Four Domains overhaul: shared design brief (2026-12-14)

Scope: thelanguagepage.com (`access-practice-lab/`, `access-teacher/`). The four WIDA domains (Listening,
Speaking, Reading, Writing) as students meet them (domain rooms, Context Lab, the new Four-Domain Quest at
`/four-domains`) and as ESOL teachers launch them (Teacher Hub "ACCESS Prep" panel, `access-teacher/esol-hub.js`).

## Experience goal

Exciting without overwhelming. Every screen has ONE obvious next action. Depth (more choices, more data)
is behind progressive disclosure. The domains feel like four connected studios in one world, and language is
the mechanism: what a student hears, says, reads or writes changes what happens next.

## Art direction: "Four Studios, one world"

- Palette only (no purple, violet or indigo anywhere, including gradients and shadows):
  navy `#17324D`, teal `#1FA6A2`, warm off-white `#F7F4EC`, amber `#F2C15B`, body text `#24323F`;
  coral `#C8553D`/`#9a4a26` marks Speaking. Darker/lighter steps of these are fine.
- Domain identities (keep consistent everywhere):
  - Listening: teal, motif = sound waves / rings rippling out from a source.
  - Reading: navy-blue (`#2F5D8A`-ish steps of navy), motif = floating pages / light through a window.
  - Speaking: coral, motif = speech bubbles / turn-taking arcs between two people.
  - Writing: amber, motif = an ink trail / sentences stacking into a paragraph.
- 3D: CSS 3D (`perspective`, `transform-style: preserve-3d`, layered SVG planes, parallax on pointer move
  and scroll) for dioramas, tilted stages and card depth. No WebGL is required anywhere. Three.js
  (`assets/vendor/three-0.160.0`) only if a scene truly needs it, and then it must lazy-load and have an SVG
  fallback. No CDN, no new dependency.
- Motion: gentle, purposeful, under ~600ms for UI. `prefers-reduced-motion: reduce` AND
  `html[data-a11y-motion="reduce"]` hold a still, complete pose (nothing hidden behind animation).
- Typography: reuse the lab's existing font tokens. Body ≥16px, student directions larger.

## Non-negotiables (repo rules)

- Accessibility: semantic HTML, ordered headings, visible focus, keyboard parity for every pointer action,
  44px targets, contrast AA in all states, no hover-only info, no horizontal scroll at 390px.
- Bilingual: every new student-facing string goes through the view's `T(en, es)` / `S(en, es)` (or the
  module's i18n helper) with authored, accurate Spanish. No other languages. No runtime machine translation.
- Privacy: local-only state in the lab's existing storage helpers; no names, no analytics, no network calls,
  no new external hosts.
- Characters are scripted and say so (`src/ui/character-state.js` disclosure). Never call them AI.
- No proficiency or score claims; completion is never mastery. First try kept apart from retries; a wrong
  choice gets feedback written for that choice.
- No timers or speed pressure. No mic, drag, sound or animation is ever required (always an alternative).
- Do not touch the protected WIDA ACCESS practice tests (`src/wida/`, `wida-test*` views) or Units 1/10.

## Four-Domain Quest (`/four-domains[/<questId>[/<stage>]]`)

One authored school situation, four stations in order: Listen → Speak → Read → Write. What the student
catches in Listening fills a word satchel; Speaking uses those words with a scripted partner; Reading pins
evidence; Writing composes from the satchel and the pins. Pure rules live in `src/four-domains/model.js`
(node test `tools/access-four-domains.test.mjs`); the view only draws and stores.

## Build notes

- After changing any lab module or stylesheet run `node tools/sync-access-shell.mjs` once (it rewrites hashes in
  `index.html`, `app-shell` and `sw.js`).
- Local preview: `tools/lib/access-serve.mjs` serves the source tree with lab deep-link fallback.
