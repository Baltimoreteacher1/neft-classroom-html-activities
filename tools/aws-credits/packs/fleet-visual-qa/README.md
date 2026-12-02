# fleet-visual-qa

**What.** A vision model looks at every page's first screen at phone width (390px) and desktop width (1280px) and flags what a person sees in seconds: cut-off text, overlapping elements, unreadable contrast, broken images, empty states. It gets both screenshots in one request, the page URL, and the facts the browser measured (horizontal overflow, broken images, console errors) so it can cross-check them.

**Why.** Source gates cannot see a page that renders wrong. Thousands of pages, two widths each, is more than anyone opens by hand, and `visual-baseline` only catches drift on a few.

**Step 0, local and free: capture the screenshots.** The repo has no single tool that opens every page and keeps its screenshots (`verify:studio-fleet` covers only the Practice Studios; `visual-baseline` a handful), so this pack ships `capture-shots.mjs`, which lists every tracked public page (teacher answer keys, internal reports, templates, tests and privacy-pattern paths excluded) and photographs it with Playwright:

```sh
npm run build                                                             # Vite-built pages only render right from dist/
node tools/aws-credits/packs/fleet-visual-qa/capture-shots.mjs --dist     # or without --dist to serve the source tree
node tools/aws-credits/packs/fleet-visual-qa/capture-shots.mjs --only '^lessons/1-' --limit 20   # a small trial
```

Output goes to `reports/aws-bedrock/fleet-visual-qa/shots/` (git-ignored) with a `manifest.json`; re-running skips pages already captured. A missing browser exits 3 (a skip, never a pass). Use `PW_CHROMIUM_PATH` if Playwright's own browser is not installed.

**Cost** (dry run 2026-12-02, Claude Haiku 4.5 batch, nominal image sizes before any screenshot exists): 5,051 pages = 5,051 records, about 10.9M input and 0.8M output tokens, estimate about $8, approved at about $11. The dry run re-estimates from the real PNG sizes once the manifest exists. Input files are large (two base64 PNGs per record), so the runner splits them into jobs of at most 400 MB.

**Run (once Bedrock access exists).**

```sh
node tools/aws-credits/spend-guard.mjs set-cap W11 12     # once, after Joel approves
node tools/aws-credits/bedrock-batch.mjs fleet-visual-qa --dry-run
node tools/aws-credits/bedrock-batch.mjs fleet-visual-qa --limit 100   # pilot
node tools/aws-credits/bedrock-batch.mjs fleet-visual-qa
```

**Output** (`reports/aws-bedrock/fleet-visual-qa/`): `fleet-defects.csv` (ranked; each row has the screenshot path for that viewport and the other one), `fleet-page-summary.csv`, `fleet-qa-all.jsonl`, `summary.json`.

**How a person uses it.** Work down `fleet-defects.csv`. Rows with `origin = dom_probe` are the browser's own measurements (horizontal scroll, an image that failed to load, a page that did not load) and are reliable. Rows with `origin = ai_triage` are the model's reading of a screenshot: open the screenshot and confirm before touching a page. Fix the generator or source, never a generated file. Two models disagree often on low contrast, so treat that type as a hint and run the repo's axe and contrast checks for the verdict.

**Tests.** `node --test tools/aws-credits/packs/fleet-visual-qa/` runs offline, including a real-browser capture of three fixture pages (it skips when no browser is installed).
