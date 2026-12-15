# Future Language Lab: 90-second demo guide

For reviewers and presenters. It shows a first attempt, what the listener made of it, a revision, and a changed city. Every step
works with a mouse, touch or the keyboard, with the sound off, and with no account, microphone or AI.

Start at `/access-practice-lab/future-language?grades=6-8`. For Spanish, add `&lang=es`.

| Time | Do this | What appears | Say this |
| --- | --- | --- | --- |
| 0:00 | Read the map on the front page. | Ms. Whitfield is at home in the heat. The bus stop is a 22-minute walk. The library closes at 6. | "She cannot get to the cool library." |
| 0:10 | Choose **More seats at the library**. | The mission opens with that choice made. The library on the map now says "Open all night". | "One click, and we are in the mission." |
| 0:20 | Choose the fact **The walk to the bus stop takes 22 minutes in full sun.** Choose **Send**. | Dr. Patel cannot use it yet. The fact is true, but it does not explain more seats. | "A true fact is not enough. It has to support the choice." |
| 0:30 | Choose **On hot days last July, every library seat was taken by noon.** Choose **Send**. | Dr. Patel repeats the point and asks how Ms. Whitfield gets to a seat. She is still at home on the map. | "The listener understood it, and found the gap." |
| 0:45 | Choose **Change my plan**, then **A shuttle from Kiln Row** and the walking fact. Choose **Send it again**. | Two maps, side by side. In the new one Ms. Whitfield is at the library. | "The learner's message changed what happened to her." |
| 1:05 | Point to **What changed on the map, and why**. | One sentence for before and one for now. | "The same change, in words." |
| 1:15 | Choose **Start the full mission**. | The council mission: $2 million, two sources, two listeners. | "This is where a class goes next." |

To show a defended plan, choose **Keep it and say why** at 0:45 and pick the reason. The map stays the same and Dr. Patel accepts the
argument. Neither route is the right answer.

## Open "Why this reply?"

Each reply names the choice that caused it. The characters are written in advance and follow fixed rules. They do not read the
learner's own writing, spelling or accent.

## Without seeing the screen, or with sound off

- The map has a text description, and the list beside it states the same facts.
- After each send, focus moves to the reply. **Hear the reply** reads it aloud, and the words are always on the page.
- With reduced motion on, the map changes at once with no movement.
- On a phone, **See the map and evidence** jumps to the map in the full mission.

## Before you present

- The short mission is never saved, so you can run it as often as you like. **Try a different choice** starts it again.
- The full mission saves on the device. **Start the mission over** clears it.
- Load the page while you are online. Once a mission is open it keeps working if the connection drops, but an offline reload does not open it.
- Port Linden and all its figures are fictional teaching data.

## Teacher and family pages

Add `&tab=debrief`, `&tab=projector` or `&tab=family` to
`/access-practice-lab/future-language/council/c68-heat-action-council?grades=6-8`.

## Checking it against the Webby criteria

This table says where to look. It holds no scores, and nobody outside the project has judged the work yet.

| Criterion | Where to look | Evidence in the repo |
| --- | --- | --- |
| Content | Sources, listener replies, teacher page | `tools/future-language-loop.test.mjs` checks the budget and that every plan gets an answer |
| Structure and navigation | Front page: start, continue, find, explore | `tools/future-language-access.test.mjs` |
| Visual design | The map and its before and after | Screenshots from `npm run verify:fl-loop-browser -- --shots=<folder>` |
| Functionality | Phone to desktop, English and Spanish, keyboard | `npm run verify:fl-loop-browser` |
| Interactivity | Two choices, two replies, two maps | Both tests above |
| Overall experience | The 90-second path on this page | Not measured with learners yet. See `future-language-pilot-protocol.md` |
