# Live Class Mode and the Presenter Toolkit

A teacher opens a room, students join at `thelanguagepage.com/live` with a code, everyone answers on their own device, and the teacher reveals the class result. Flags: `live_class` and `presenter_toolkit` (`shared/flags/registry.js`). Both are off. Preview: `?pilot=pilot-all`.

## Status: no room can open today

`live_class` sends student content, so the registry ties it to `student_content_egress`, which is off in every environment, local included. The pilot code does not get past that. Until the owner changes it, `/access-practice-lab/live-class` says that Live Mode is not turned on for this site, the Run live button is not drawn, and `POST /api/live/rooms` answers 403 `egress-off`. The Presenter Toolkit sends nothing and works with the pilot code alone.

To turn rooms on: set `student_content_egress` in the registry, then give `live_class` a value or use the pilot code. Other flags that depend on the same switch still need their own value.

## Deploy order

1. `tlp-live-room` first: `npx wrangler deploy -c workers/live-room/wrangler.jsonc`.
2. Then the Pages project. `wrangler.toml` binds `LIVE_ROOM` to that Worker, and **a Pages deploy fails when the bound Worker does not exist**.

To go back, deploy Pages without the binding first, then delete the Worker. With no binding, `/api/live` answers 503 `no-room-service`.

## Parts

| Part | Where |
| --- | --- |
| The question shape | `access-practice-lab/src/live-class/items.js` |
| Room rules, pure | `workers/live-room/room.js`, `words.js` |
| Sockets, storage, deletion | `workers/live-room/worker.js` (Durable Object `LiveRoom`, one for each room) |
| Who may open a room | `functions/api/live/[[path]].js` |
| Setup, big screen, student page | `src/live-class/setup.js`, `stage.js`, `join.js` |
| Run live button | `src/live-class/entry.js`, loaded by `main.js` on a teacher's device |
| `/live` | `STUDENT_SHORT` in `functions/_lib/language-page.js`: it redirects to `/access-practice-lab/live-join` and keeps `?code=` |
| Toolkit | `src/presenter/`, `presenter.css` |

`/access-practice-lab/live` is an older page (a preview of speaking rooms) and is not part of this.

## A question

Five kinds: `choice`, `multi`, `evidence` (pick a sentence), `text` and `speak`. The comment at the top of `items.js` lists every field. `cleanLiveItem()` keeps known fields only and returns `null` for a question a room cannot ask. Lab activities that need a drawn scene, a chart or a table are left out, because a room shows words and one picture.

To run a list of questions from another page, such as a saved Quick Builder set:

```js
import { runLive } from "../live-class/draft.js";
runLive(ctx, { title: set.title, items: liveItemsFromSet(set) }); // the number of questions a room can ask; 0 opens nothing
```

The questions travel in this tab's `sessionStorage` and go to the room when the teacher opens it. Nothing looks a set up on the server.

## What each screen gets

- **Big screen.** The default result belongs to the whole class: a picture in the stars that fills as answers arrive, then a chart, a word cloud, a heat map or a wall of voices. No score shows. Teams are off in every new room; the teacher turns them on under Options for that session. A team's points are the share of the team that was right.
- **Student.** The key, the reason, the note for one wrong choice and the listening script are sent only after the reveal.
- **Teacher.** Names are listed in the lobby and under People. The server never sends who answered what, or who was right, to any screen.
- **Summary.** For each question: percent right and the most common other answer, plus links to practice. It exists only on that page. A reload loses it.

## Safety and deletion

- Opening a room needs the same site, both flags as the server reads them, and a proven teacher: a Connect sign-in, or a class code with its teacher passcode (30 tries in 10 minutes for each address).
- The host token is random, stored as a hash and compared in constant time. It stays in the teacher's tab.
- Assigned names ("Blue Otter 7") are the default. Typed nicknames go through `validateAlias` and the word list.
- Limits: 60 students, 20 questions, 280 characters, voice clips of 20 seconds and 600 KB, 40 clips. Each socket has a message rate and size cap. Joins are limited to 400 a minute for each address, because a school shares one.
- Voice clips are kept in memory, never in storage, and go when the next question opens. A restart loses them and the screen says so.
- Everything else is in the room's own storage so a restart does not end a class. End deletes it at once. An alarm deletes it 3 hours after the room opened.
- No name, code or answer is logged.

## Cost

One open room is one Durable Object with ordinary WebSockets, so it is billed for the time it stays open: about 460 GB-s an hour. The free plan gives 13,000 GB-s a day, about 28 room-hours. Check the current Cloudflare prices before a wide release.

## Presenter Toolkit

One 48px button on lab pages, on a teacher's device: the signed-in account decides when there is one, else the hub the device last used. Project (with larger and smaller text, from `src/present-mode.js`), a timer, a name picker, team points, Freeze answers and Move. The name list is kept in `sessionStorage`; when the class list is open on the same page the picker starts from it. Team points, the timer and sounds are off until the teacher turns them on. If the corner holds a page's main button, the toolkit uses a free corner. It does not print and is not drawn in framed pages.

Freeze hides feedback and right or wrong marks by class name (`presenter.css`). An activity that marks answers another way is not covered.

## Checks

```sh
node --test tools/live-class.test.mjs       # rules, front door, toolkit (in npm test)
node tools/lp/live/worker-check.mjs         # the API and the room on local workerd
SHOTS=<dir> node tools/lp/live/e2e.mjs      # one presenter, three students, five kinds, axe, keyboard
SHOTS=<dir> node tools/lp/live/presenter-e2e.mjs
```

The last three need wrangler or a browser and are run by hand. `harness.mjs` turns the egress switch on in a throwaway copy of the registry, never in the repository.

The Spanish is an unreviewed draft.
