# Integration: live captions and family message composer

Branch `claude/sf2-captions`. Read by the lead for the integration pass. Paths under `access-practice-lab/` unless noted.

## Routes added (lab host, `src/main.js` `parseRoute` + `VIEW_LOADERS`, one module `src/views/captions.js`)

| Route | View id | Audience | Flag |
| --- | --- | --- | --- |
| `/captions` | `captions` | student (needs a joined class) | `live_captions` |
| `/captions/teacher` | `captions-teacher` | teacher | `live_captions` |
| `/captions/family-message` | `captions-family` | teacher | `family_message_composer` |

`src/register.js` TEACHER set and `src/sitemap.js` already have the three entries (appended before `journey-guide`).
`index.html`, `app-shell`, `sw.js`, `src/offline/manifest-*.js` were regenerated with `build-offline-pack-manifests.mjs` then `sync-access-shell.mjs`.

## Teacher Hub link: NOT added

The Hub's tool list (`access-teacher/tools-catalog.js`, `hub-tasks.js`, `command-center.js`) is a shared file the lead owns, so there is no Hub link yet. The pages are reachable from the lab's destination finder (sitemap entries) and by URL. Apply the text below in the integration pass.

## Nav text for the lead's shared lists (not applied: Teacher Hub, lab home, family nav, guide, sitemap.xml, routes.json)

- Teacher Hub "Go straight to": **Live captions** / **Subtítulos en vivo**, href `/access-practice-lab/captions/teacher`, icon `teacher`.
  Sub-line EN: Type a line and your class reads it on their own devices. Text only, nothing recorded.
  Sub-line ES: Escriban una línea y su clase la lee en sus propios dispositivos. Solo texto, no se graba nada.
- Teacher Hub: **Family message** / **Mensaje para las familias**, href `/access-practice-lab/captions/family-message`, icon `teacher`.
  EN: Pick a message in English and Spanish, fill the blanks, copy or print it. ES: Elijan un mensaje en inglés y español, llenen los espacios, cópienlo o imprímanlo.
- Student lab home / help section: **Live captions** / **Subtítulos en vivo**, href `/access-practice-lab/captions`, icon `help`.
  EN: Read your teacher's words on your own screen, at your own text size. ES: Lee las palabras de tu docente en tu pantalla, con tu tamaño de letra.
- `data/public-route-contract.json`: no pin added (these are new client-side routes under the lab's existing SPA fallback; no existing URL changes its answer).

## Server

`functions/api/class/[[path]].js` routes `/api/class/captions/{open,control,segment,reply,poll}` to `functions/_lib/class-platform/captions.js`
(cherry-picked from `claude/site-and-flagship-live`, no conflicts). Needs migration `migrations/0026_caption_room.sql` applied (see DECISIONS-NEEDED D-live-02).
Tables `class_platform_caption_room`, `class_platform_caption` are registered in `functions/_lib/privacy/tables.js` (class delete and student delete remove them).

## Flags (`shared/flags/registry.js`)

`live_captions` and `family_message_composer`, default true, kill switch. `tools/flags-service.test.mjs` READ_ONLY_ON list extended with both (see D-live-01).

## Data map

New flows in `data/data-map.json`: `class-platform-captions` (server) and `dev-live-captions` (device). `about/data-map/index.html` regenerated.
`docs/integration/foundation.flows.json` shape not needed: this branch has the real checker (`npm run validate:data-map`, 0 problems).

## Shared files touched

`src/ui/shared/caption-strip.js`: two optional line props, `checkable` (offer "Tell the teacher to check this" on any line) and `below` ([{label, text, lang?}], escaped extra lines). Defaults unchanged. `shared-ui.css`: one `.lp-caption__below` rule.
`data/language-page-perf-budget.json`: shellHtmlGzipKB ratchet 29.4 to 29.5 (5 import-map entries), dated sentence in `_why`.
`package.json`: `test:live-captions`, `e2e:live-captions`. `scripts/qa-run.mjs`: one COVERAGE row.
