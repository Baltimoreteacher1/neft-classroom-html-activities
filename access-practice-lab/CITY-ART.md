# Bridge City art direction (one page)

**Feeling.** A small river city the morning after rain: wet stone, warm bread, flags drying. Kind, busy, a little funny.

- **Drawing.** Flat vector, isometric buildings (30° axes), front-facing people. One outline everywhere: `#24323F`, 2.5 px, round joins.
  Three tones per solid: light top, middle left wall, darker right wall. No gradients on objects, no textures, no drop shadows
  except one soft ground ellipse under a person or prop.
- **Light.** Warm daylight from the upper left. `morning` is peach, `evening` amber with lit windows, `night` deep navy with lanterns,
  `rain` grey-blue with slanted lines, `snow` pale with dots. The time is also in the alt text, never only in the color.
- **Color.** Navy `#17324D`, teal `#1FA6A2`, warm white `#F7F4EC`, amber `#F2C15B`, brick `#C8643C`, leaf `#6FA55A`, river `#5FB3C4`. The four
  district colors come from the `ds.css` domain tokens and always sit beside an icon and a word. No purple.
- **People.** Big readable heads, simple hands, clear poses. Skin, hair and clothes are set per person and never change between bands;
  height and proportions do (K–1 are 5 and 6, 6–8 are 12 and 13). Nia's wheelchair is light and fast, never a symbol. Nobody is a costume.
- **Tilo the fox** is the existing fox (`src/engage/fox.js`), same colors, one scarf in amber.
- **The bridge** is the hero of every city view: broken, then piers, then arch, then people on it.
- **Bands.** K–1: closest view, biggest shapes, five landmarks. 2–3: ferry and signs lead. 4–5: stones along the bank. 6–8: wide view, radio mast, the arch
  seen as a structure.
- **Motion.** Water drifts, lanterns glow, the fox blinks. Under calm motion each is a still picture with the same information.
- **Text in art.** None. Every word is real HTML beside the picture, so it can be read aloud, translated and enlarged.

Technology choice: SVG made by `src/bridge-city/art*.js`. A 3D or canvas scene would cost a Chromebook more and teach nothing extra.
