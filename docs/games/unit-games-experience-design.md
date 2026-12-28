# Grade 6 unit games: distinct worlds, shared craft

## Design brief

The Unit 2–9 game engines already teach through different actions. A decimal
game routes power across place-value buses; a data game tunes a pulse matrix; a
geometry game forges solids; a coordinate game pilots a submarine. The shared
shell should make those worlds feel related without turning them into copies.

| Game | Player action that carries the math | 3D world detail |
| --- | --- | --- |
| Circuit Breaker | Align decimal places, route a charge, and build a quotient from partial quotients | A lit place-value circuit with five live terminals |
| Pulse Matrix | Balance a distribution, read its center, and set spread and quartile clamps | A nine-node pulse instrument |
| Bio-Resonance Mixer | Tune equivalent ratios, compare rates, and convert units through linked gears | A pair of meshing mixer drums |
| Percent Rocket | Launch a rocket to a station: give a percent, a part, or the whole as fuel, on a double number line | A rocket that docks at the station |
| Forge Run | Build and inspect geometric plates, solids, chambers, and regular polygons | An anvil and forge platform |
| Assembly Matrix | Pack, unpack, fuse, and power algebraic structures | A block assembly bench |
| Kinetic Slicer | Predict and inspect slices through a moving solid | A visible cutting plane |
| Abyssal Drift | Pilot a sub, place a drone and buoy, compare depths, and tether points | An underwater navigation field |
| Aero Torque | Balance a rotor and reason about torque relationships | A beam and fulcrum under a gyroscope |
| Flux Foundry | Decode a rule, predict an output, and wire a graph | A coordinate grid and plotted path |
| Rate Works | Repair machines and decide which production contracts the island can promise | A clickable 3D workshop island |

The 10 shared-engine games keep their own deterministic math and control loops.
Each gains a different apparatus, stage geometry, and color identity. The 3D
inspection view is a playable object study: pointer or touch drag rotates it;
arrow keys turn it; Home resets it. It does not grade answers. The existing
canvas and native controls remain the actual math apparatus, so every task still
works when WebGL is unavailable.

## Research and design choice

Stohlmann's review of middle-school mathematics game-based learning found that
drill-and-practice was the most common implementation it reviewed, and described
other approaches with potential to support conceptual understanding. A separate
descriptive article presents game play organized around mathematical goals,
multiple representations, and discussion. Those findings support keeping the
mathematical action inside each game and making its representation easy to
inspect. They do not establish that rotating a 3D model improves learning.

- Stohlmann, “Categorization of game-based learning in middle school
  mathematics — A review,” *Middle School Journal* (2023),
  [article](https://doi.org/10.1080/00940771.2023.2254175).
- Stohlmann, “Two Modes of Game-Based Learning for Middle School Mathematics,”
  *Journal of Mathematics Education at Teachers College* (2021),
  [ERIC record](https://eric.ed.gov/?id=EJ1338419).

The local research index failed because its current database schema is missing a
column the search command expects. External discovery returned the two sources
above; both were checked against their abstracts and publication records. The
classroom program in the second article is not an efficacy study of these games,
so no learning-gain claim follows from it.

## Technology and constraints

- Keep deterministic math in the existing engine modules and controls.
- Keep the current canvas apparatus and Three.js r160 vendor copy. Do not add a
  physics runtime or an external asset dependency.
- Make inspection optional and keyboard operable. Reduced-motion users can turn
  the model directly without idle animation. The core game continues without
  WebGL.
- Keep local progress, existing routes, English/Spanish labels, and the current
  no-timer rule.

## Verification

- Run all 11 deterministic unit-game tests.
- Run the engine browser gate for keyboard play, game-specific solve plans,
  language switching, touch reflow, axe, and the new 3D keyboard inspection.
- Run the repo fast QA and guarded deploy flow; verify the production build stamp
  and each changed asset after shipping.
