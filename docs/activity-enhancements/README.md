# Picture-first assessment simulator: before and after

The ACCESS Practice Lab assessment simulator (`/access-practice-lab/assess/<set>`) moved from text-only items to a
picture-first layer. The layer is built from a shared scene library and a scaffold model that fades support by band.
How it works and how to author items: [`../design-system.md`](../design-system.md). The before audit:
[`../activity-audit.md`](../activity-audit.md).

## Folders

| Folder                                      | What it holds                                                                                |
| ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `before/`                                   | The Phase 0 audit shots (12 items sampled across domains, grades and bands).                 |
| `before-matched/`                           | The converted items with `?pictures=off`: the old simulator on the same items as `after/`.   |
| `after/`                                    | The same items with the picture layer. `-desk` is 1280 × 800; `-phone` is 375 px, full page. |
| `personas/`                                 | The three persona walkthroughs (`node tools/acc-persona-walk.mjs`).                          |
| `metrics-before.json`, `metrics-after.json` | Layout metrics behind the table below (`tools/acc-activity-audit.mjs`).                      |

## Converted items (25)

| Domain    | Items                                                                                                                                                                   | Grades   | Bands                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------- |
| Listening | b35l01-1 (picture choices), -2 (picture strip), -3 (feeling faces), -5 (object tokens); b68l02-1 (picture choices), -3 (sea-breeze strip), -5 (scene only, strong band) | 3–5, 6–8 | early, building, strong |
| Reading   | b35r01-1 (picture strip), -3 (evidence lens), -4 (picture zones), -7 (picture zones); b68r01-1, -4, -6 (figure or evidence lens); word help on two passages             | 3–5, 6–8 | early, building         |
| Speaking  | b35s01-1 (four-scene strip), b35s03-1 (market), b35s03-3 (pool), b35s04-2 (crossing guard), b68s02-1 (bus stop), b68s01-1 (village)                                     | 3–5, 6–8 | early, building         |
| Writing   | b35w02-6 (four-picture strip), b35w02-7 (rectangle), b35w01-1 (kite field), b68w03-2 (garden and pond), b68w01-1 (boat contest)                                         | 3–5, 6–8 | early, building         |

Every other item works as before, and it also gets the calmer shell, plain support names and the sound switch.

## Rubric (independent reviewer, second pass, 1–5, before → after)

| Flagship                | Clarity | Picture | Interaction | Feedback | Scaffold fit | A11y | Delight |
| ----------------------- | ------- | ------- | ----------- | -------- | ------------ | ---- | ------- |
| Listening b35l01 item 1 | 3→4     | 1→3     | 2→4         | 3→4      | 3→4          | 4→4  | 2→4     |
| Listening item 2        | 3→4     | 1→4     | 3→4         | 3→4      | 3→4          | 4→4  | 2→4     |
| Listening item 3        | 3→4     | 1→4     | 2→4         | 3→4      | 3→4          | 4→4  | 2→4     |
| Listening item 5        | 3→4     | 1→4     | 3→4         | 3→4      | 3→4          | 4→4  | 2→4     |
| Reading b35r01 item 1   | 3→4     | 1→4     | 3→4         | 3→4      | 3→4          | 4→4  | 2→4     |
| Reading item 3          | 3→4     | 1→3     | 3→3         | 3→4      | 3→4          | 4→4  | 2→3     |
| Reading item 4          | 3→4     | 1→4     | 3→4         | 3→5      | 3→4          | 4→4  | 2→4     |
| Reading item 7          | 3→4     | 1→4     | 3→4         | 3→4      | 3→4          | 4→4  | 2→4     |
| Speaking b35s01 item 1  | 3→4     | 2→5     | 2→4         | 2→3      | 3→4          | 4→4  | 2→4     |
| Writing b35w02 item 6   | 3→4     | 2→5     | 2→4         | 2→3      | 3→4          | 4→4  | 2→4     |
| Writing item 7          | 3→3     | 1→4     | 2→4         | 2→3      | 3→3          | 4→4  | 2→4     |

The reviewer scored the code before the last fix commit, which changed some of these rows:

- **Listening item 1:** the kite cards were redrawn so every kite is held or in the tree.
- **Writing item 7:** the helpers now start closed, which addresses the clarity and scaffold-fit points that held it
  at 3.

Neither change has been re-scored. The brief's target (every dimension at least 4, and at least a full point up) is
**not met** in three places:

- **Accessibility** started at 4 on every item (keyboard paths, axe-clean) and stays at 4. No item gains a point.
- **Feedback for speaking and writing** stays at 3. The lab does not score these responses. The checklist,
  planning ticks and example compare help, but there is no feedback on the response itself.
- **Reading item 3** is a dropdown cloze. Its picture is the passage figure, so interaction stays at 3.

## Layout (from `metrics-*.json`)

**Desktop:**

- The 14-button tool row is gone: 0 tool buttons show until Tools is opened.
- The question moved up 70 px on every item (539 → 469 for grades 3–5, 588 → 518 for grades 6–8).

**Phone:**

- Reading questions moved up about 200 px (1245 → 1045), because only passages keep the capped scroll pane.
- Listening, speaking and writing questions moved down 30–330 px. The picture now comes before the question, and for
  listening Play comes first, before the picture. This is the picture-first order, and it is also the order of the
  real test.
- The newcomer persona's Play button moved from y = 894 to y = 665, so it is now on the first 740 px screen.

## Personas

- **Level 1, grade 3, newcomer on a phone (touch).** Play was below the first screen; it now comes before the picture.
  The support names were jargon ("Strategic clue"); they are now "Hint", "Sentence starter" and "See an example". The
  question still sits below the picture and the player, which is by design.
- **Level 3, grade 5, Chromebook (1366 × 768).** The sort item with picture zones fits the screen to within 10 px.
  Nothing blocked the walkthrough.
- **Level 5, grade 8, contrast theme, keyboard only.** One Tab after Start reaches the first answer. The focus ring is
  clearly visible in the contrast theme. Nothing blocked the walkthrough.

## Performance (`node tools/acc-picture-perf.mjs dist`)

Setup: the bundled build (what production serves), a cold cache, a 1366 × 768 viewport, CPU 4× slowdown and Fast 3G
(1.6 Mbps, 562 ms RTT). Each figure is the median of 3 runs. The local server does not compress, so byte counts are
uncompressed. Production serves brotli, so real transfer is smaller.

| | pictures off | pictures on |
| --- | --- | --- |
| First activity screen interactive (intro Start button) | 18.4 s | 18.4 s (unchanged) |
| Bytes before that screen | 2,855–2,863 KB | the same |
| Start pressed instantly → first question drawn | 70–80 ms | 1.31 s |
| Total bytes | — | +137 KB uncompressed |

**The brief's 2.5 s gate is not met, and the picture layer does not cause the miss.** The lab shell already takes
18.4 s and 2.86 MB before any activity screen. That is lab-wide weight: the shell, fonts, more than 90 blocking
stylesheets and the boot chunk. This work adds nothing to that path. The layer, its picture map and its stylesheet
load lazily, and only on set pages. The 1.3 s figure is the worst case: a click on Start at the instant the intro
appears, while the layer chunk is still arriving. A learner who reads the intro for a second or two waits for nothing.

Size delta:

- Lazy layer chunk: `layer.<hash>.js`, 63.7 KB raw, **20.2 KB gzipped**.
- `pictures.json`: 2.5 KB gzipped.
- `acc-picture.css`: 3.9 KB gzipped, loaded with the layer.
- **0 bytes** added to the shell's blocking CSS or the boot JS. `validate:language-page-performance` holds the
  ratchet at 90 blocking sheets.
- Repeat visits use the service worker's cached copies.
