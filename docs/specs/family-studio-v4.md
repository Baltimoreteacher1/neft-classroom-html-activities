# Family Math Studio 4.0

Every `/lessons/<id>/homework` page (166) gains one hashed runtime, `assets/homework/homework-v4-<hash>.bundle.js`, built by
`scripts/lib/homework-v4.mjs` from `homework-v4.core.js`, `homework-v4.play.js` and `homework-v4.css`. The page carries two tags:
a JSON config (`#hw_v4_cfg`: lesson id, unit, titles EN/ES, vocabulary file) and the script. Nothing else in a page changes.

## What a family gets

- **Studio Buddy.** Four CSS-3D characters (Cubo, Orbi, Prisma, Blip) live in a top-bar chip with a progress ring and in a card
  under the hero. Each problem a family checks wakes the buddy, makes it hop, spin and burst into tumbling cubes, and unlocks an
  accessory (antenna, halo, propeller cap, crown). A miss makes it think and offer a hint; misses never remove anything. The
  buddy follows the pointer in 3D, can be poked, nicknamed and swapped. Progress is the page's own `hwGoalSnapshot()`.
- **Trophy cubes.** Finishing tonight's goal earns a 3D cube for the lesson: front shows the lesson number, three sides show
  the lesson's own vocabulary (EN/ES), one the title. Drag, arrow keys or Turn spins it. A shelf keeps every cube.
- **Flip Pairs.** A 3D flip-card game that matches each lesson word with its plain definition. No timer, no lives, no scoring.
- **Calm minute.** A breathing orb (3D gyroscope rings) for five slow breaths, stoppable at any time.
- **Family tab.** A 7-day skyline of problems checked, a name-free recap to share or copy, a weekly calendar reminder (`.ics`,
  10 minutes, chosen days and time, generated on the device) and a two-step "forget everything" control.

## Privacy and accessibility contract

- Everything lives in `localStorage` key `ewl_fs4_v1` on the device. No request leaves the origin except the lesson's own
  vocabulary JSON. No names are required (the buddy nickname is optional and local).
- Motion is transform and opacity only and is switched off by `prefers-reduced-motion`. Drawings are `aria-hidden`; every card,
  cube and control has a text equivalent and is a real button; one polite live region announces the finish and game events.
- The sheet is a native `<dialog>`; tabs follow the WAI-ARIA tab pattern (arrow keys).

## Review needed

All new Spanish in the runtime is machine-assisted and has not had native review (buddy lines, game and calm text, reminder
copy). Grown-up copy uses ustedes; student copy uses tú.
