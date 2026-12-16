# Front-layer tokens

`lp/assets/site.css` is generated: `node tools/lp/build-site.mjs` joins the ordered partials in
`tools/lp/site/styles/` (each under 500 lines) and `--check` fails when the served file is stale. Edit the partials,
never `site.css`.

One token set, in the first `:root` block (`tools/lp/site/styles/00-tokens-base-header.css`), plus the Atlas block that
`tools/sync-atlas.mjs` copies from `engine/design/atlas.css` into `05-atlas.css` (between the `atlas:begin` and `atlas:end` markers;
edit `atlas.css` and re-run the sync, never the copy). `/styleguide/` shows them in use.

Themes (`data-a11y-theme` = dark, contrast, calm and so on) remap the colour roles onto the shared access profile
(`lp/assets/a11y-profile.css`) and switch shadows off. Write rules against the roles below, never raw hex.

## Colour roles

| Role                  | Token                                              | Light value       | Contrast                                      |
| --------------------- | -------------------------------------------------- | ----------------- | --------------------------------------------- |
| Page                  | `--bg`, `--paper`                                  | #f7f4ec           |                                               |
| Working surface       | `--surface` / `--surface-2`                        | #ffffff / #fbf8f0 |                                               |
| Body text             | `--text`                                           | #24323f           | 11.9:1 on page, 13.1:1 on white               |
| Secondary text        | `--muted`                                          | #4f5b66           | 6.3:1 on page, 5.7:1 on `--paper-deep`        |
| Links, teal text      | `--link` = `--teal-ink`                            | #0b6e6a           | 5.5:1 on page, 5.4:1 on `--teal-tint`         |
| Brand, primary button | `--navy` = `--harbor-800`                          | #17324d           | white on it 13.1:1                            |
| Accent fill           | `--amber`                                          | #f2c15b           | navy text on it 7.9:1 (fill only)             |
| Teal fill             | `--teal`                                           | #1fa6a2           | 3.0:1 on white: fill and art only, never text |
| Divider               | `--line`, `--line-strong`                          | #e2dccd, #c9c1ad  | decorative only (1.8:1)                       |
| Control edge          | `--border-control`                                 | #7c8799           | 3.6:1 on white (WCAG 1.4.11)                  |
| Focus                 | `--focus`                                          | #0b6e6a           | 5.5:1 on page                                 |
| Success / error       | `--success`, `--error`                             | #1b7a4b, #b42318  | 4.7:1 and 5.8:1 on their tints                |
| Text on dark bands    | `--on-dark`, `--on-dark-muted`                     | #fff, #c9d6e2     | 15.8:1 and 10.7:1 on `--harbor-900`           |
| Domains               | `--listen-*`, `--read-*`, `--speak-*`, `--write-*` | Atlas block       | `-ink` roles are text-safe on paper           |

Ratios were computed with the WCAG relative-luminance formula for every pair listed. Re-check a pair whenever a
value changes.

## Type

| Token                                          | Value                               | Use                                      |
| ---------------------------------------------- | ----------------------------------- | ---------------------------------------- |
| `--font-ui`                                    | Inter                               | interface and body                       |
| `--font-display-atlas`                         | Plus Jakarta Sans                   | `h1`, `h2`, band titles                  |
| `--font-voice` / `--font-read`                 | Source Serif 4                      | passages and long reading                |
| `--fs-xs` to `--fs-2xl`                        | 1.125 scale, steps -2, -1, 0, 1, 3, 5, 7: 14.2, 16, 18 (base), 20.3, 25.6, 32.4, 41.1px | interface steps; 14px is for labels only |
| `--display-md`, `--display-lg`, `--display-xl` | fluid `clamp()`                     | headings that scale with the viewport    |
| `--lh`                                         | 1.6 (roomy 1.85, airy 2.05)         | body line height                         |
| `--measure`                                    | 68ch                                | longest text line                        |

## Space, shape, depth, motion

| Group            | Tokens                                                                                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Space (8px grid) | `--s1` 8, `--s2` 16, `--s3` 24, `--s4` 32, `--s5` 48, `--s6` 64px; `--wrap` 72rem                                                                                     |
| Corners          | `--radius-xs` 4, `--radius-sm` 8, `--radius-md` 12 (`--radius`), `--radius-lg` 16, `--radius-xl` 20px, `--radius-pill`                                                |
| Depth            | `--shadow` (resting), `--shadow-lift` (hover), `--paper-step` and `--paper-ring` (sheets); `--shadow` and `--shadow-lift` off in every theme, `--paper-step` off in contrast                                                             |
| Focus            | `--focus-ring`: 3px solid `--focus`, offset 2px                                                                                                                       |
| Motion           | `--dur-1` 120ms, `--dur-2` 220ms, `--dur-3` 420ms; `--ease-out` for movement, `--ease-spring` for small confirmations; all off under `prefers-reduced-motion: reduce` |

## States

`.empty` is the one pattern for a list with nothing in it: a dashed sheet with a small mark, an optional `h2`/`h3`
title, a sentence, and at most one next step. `.empty--loading` swaps the mark for a slow bar (still under reduced
motion and the profile's motion setting); `.empty--alert` is for a link or file that could not be opened (amber
sheet, exclamation mark). `hidden` still hides all three. `/styleguide/` shows them side by side. In print they lose
the mark and the fill.

## Removed in the 2026-12-15 consolidation

`--navy-2` (now `--harbor-700`), `--ease` (now `--ease-out`), the second `:root` block that defined
`--shadow-lift`, the late `:root` override of `--bg` and `--surface-2` (folded into the first block), 190
declarations that a later rule with the same selector always overrode, the unused `.modal-head` and `.modal-body`
rules, and every single-value pixel `border-radius` outside the Atlas block (circles, mixed-corner shapes and a few
rem values remain).
