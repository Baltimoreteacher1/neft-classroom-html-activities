# Front-layer stylesheet partials

`lp/assets/site.css` is built from these files: `node tools/lp/build-site.mjs` joins every `*.css` here in file-name
order, with nothing between them. The served file is byte-for-byte the concatenation, so the order is the cascade.

- Edit a partial, then run `node tools/lp/build-site.mjs`. `--check` (gate G-14) fails when `site.css` is stale.
- Keep each partial under 500 lines. When one grows past that, split it at a top-level rule boundary and renumber
  nothing: use a suffix such as `16b-…` so later files keep their place.
- `05-atlas.css` is written by `node tools/sync-atlas.mjs` from `engine/design/atlas.css`; do not edit it by hand.

Known drift (2026-12-16): the Atlas copy here and in `access-practice-lab/ds.css` was edited in place (the paper
colours and a few surfaces), so `engine/design/atlas.css` is behind it and `node tools/sync-atlas.mjs --check`
reports both copies stale. Running the sync as things stand would revert the live palette. Bring `atlas.css` up to
the copies first.
