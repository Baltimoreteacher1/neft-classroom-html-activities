# WorldQuest and the Language Museum (AI Studio exports)

Two AI Studio export packages are now part of the site. Both are static React bundles,
served from the same origin as the rest of thelanguagepage.com. There is no second host,
no second login, and no second navigation bar.

| Experience | Live route | Source of truth | Build output (committed) |
| --- | --- | --- | --- |
| WorldQuest — Global Language Adventures | `/access-practice-lab/future-language/worldquest/` | `scripts/app-exports/worldquest/src/` | `access-practice-lab/future-language/worldquest/` |
| Language Museum Studio Wing, TWR Labs, Teacher Bridge, Family Corner | `/access-practice-lab/language-museum`, `/twr-labs`, `/teacher-bridge`, Family hub | `access-practice-lab/src/views/{language-museum,twr-labs,teacher-bridge,family-corner-part}.js`, `src/lang/language-studio-data.js` | none (native ES modules) |

Both cards sit in **Future of Language Learning → Museums, studios and your passport**
(`access-practice-lab/src/future-language/hub-top.js`).

## What students get

- **WorldQuest**: 40 missions on all 7 continents, grade bands K–2, 3–5, 6–8, 9–12, and all
  four WIDA 2020 key language uses. Each mission has a briefing and map, a listening clue,
  a reading source, a geography and math question, a branching decision, a speaking booth
  with local-only recording, and a TWR writing task with a mentor exemplar. Progress,
  stamps, badges, evidence and journal entries save in `localStorage` under
  `tlp_worldquest_v1` and survive a reload. Teacher Studio assigns missions and prints a
  companion sheet. Family Mode speaks English, Spanish, French, Haitian Creole and Arabic
  (RTL).
- **Language Museum**: five exhibits, four TWR labs, the Content-Teacher ESOL Bridge, the
  Multilingual Family Corner and the Two-Minute Talk Table, with a printable portfolio.

## Deep links (assign one mission)

```
/access-practice-lab/future-language/worldquest/?mission=missing-world-cup-trophy
/access-practice-lab/future-language/worldquest/?view=missions
```

`mission` is the mission id from `missionsPartA.ts` / `missionsPartB.ts`. An unknown id opens
the hub instead of an error.

## Rebuild the two bundles

The built output is committed, because the site's static copy publishes it as-is. Rebuild
after a change to the export sources:

```
npm run build:app-exports      # WorldQuest
```

Then run the normal `npm run build` so `dist/` picks the new files up.

## Google Maps Platform (optional)

The globe, satellite-style relief, markers, route line and Street View come from
`@vis.gl/react-google-maps`. Without a key the app runs its own 3D globe and illustrated
lightweight explorer; Google Maps and Street View buttons are disabled with a plain reason.

To turn live maps on, build with a **browser-restricted** key:

```
VITE_GOOGLE_MAPS_API_KEY=<browser key restricted to thelanguagepage.com> npm run build:worldquest
```

Restrict the key to HTTP referrers `https://thelanguagepage.com/*` and enable only the Maps
JavaScript API and Street View. Never put a server key in `VITE_*`. Grades K–2 default to
the lightweight explorer.

## Gemini guide (optional)

`functions/api/worldquest/status.js` reports whether a model is bound.
`functions/api/worldquest/guide.js` answers one short request (character interview, hint,
writing feedback, glossary) through `functions/_lib/model-call.js`, so it uses the same
provider order as the rest of the site (Gemini with `GEMINI_API_KEY`, else Claude, else
Workers AI). Guards: 8 requests per minute per IP, a 300-a-day site cap in the Cache API,
260 output tokens, an 8 KB body cap, the shared personal-detail redaction and output
check, and route policy `worldquest/guide` in `functions/_lib/ai-guard.js`. If no model
answers, the client shows its authored offline scaffold — the same path used on a static
host.

No student recording or name is sent anywhere. Voice recordings stay in browser memory.

## Tests

```
node --test tools/worldquest-export.test.mjs   # mission data, artwork, bundles, links, proxy guards
node --test tools/ai-eval.test.mjs             # route policy and guard
```

## Rollback

The integration is additive. To remove it:

```
git revert <this commit>            # restores the hub and drops both bundles
ALLOW_DEPLOY=1 npm run ship -- <revert sha>
```

If only one experience misbehaves, remove its card from
`access-practice-lab/src/future-language/hub-top.js` and its folder under
`access-practice-lab/future-language/`; nothing else references them.

## Known limits

- Google Maps and Street View need a browser key; K–2 classes default to the lightweight
  globe.
- The guide needs a model key; without one the app uses authored scaffolds.
- Practice indicators are formative. They are not WIDA or ACCESS scores.
- The export's six WorldQuest artwork files were missing from the package. They were
  regenerated in the same hand-drawn style and committed with the app; alt text is
  unchanged.

## 2026-12-13: the Language Museum export became native

The Language Museum & TWR Studio export first shipped as a second React bundle under
`/future-language/language-museum/`. It duplicated the lab's own museum and gave students a
second navigation bar, so it was ported into native lab views and the bundle was removed:

- `/access-practice-lab/language-museum`: the museum's **Studio Wing**, five painted exhibits
  (Flashlight Tour, Harbor Clues, Syntax Conservatory, Sound Signal Studio, Academic Word
  Machine). The existing `/museum` lobby links to it and its breadcrumb leads back.
- `/access-practice-lab/twr-labs`: four TWR writing labs. The BCPSS TWR sets stay at `/twr`.
- `/access-practice-lab/content-bridge`: Content-Teacher ESOL Bridge (Teacher menu). Public by decision (2026-12-13); the path avoids the word "teacher", which the teacher gate matches.
- Family Corner and the Two-Minute Talk Table sit on the Family hub, in five languages
  (Arabic right to left).
- Progress saves under `accessPracticeLab:v1:language-studio:*`, which the Passport and site
  backup carry. The old URL answers with a 301 to the Studio Wing.
