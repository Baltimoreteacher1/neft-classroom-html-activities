# Site audits (eduwonderlab.com and thelanguagepage.com)

Run from a current checkout of this repository (it holds the one implementation for both sites).
Reports are written to `~/reports/browser-audit/` as JSON and Markdown. Exit code 1 means a
confirmed broken link or missing file.

## Commands

```sh
npm run audit:eduwonderlab                 # every manifest lesson resource, then every page it reaches
npm run audit:languagepage -- --repo=$HOME/thelanguagepage   # every built page (run `npm run build` there first)
npm run audit:changed -- --site=eduwonderlab                 # only pages changed against origin/main
npm run audit:changed -- --site=languagepage --repo=$HOME/thelanguagepage
npm run audit:eduwonderlab -- --runtime    # add the Chromium pass (errors, failed requests, 390px overflow)
npm run test:browser-audit
```

Options: `--runtime-only=<report.json>` reruns Chromium on an earlier crawl; `--engine=http` skips
Lightpanda; `--origin=http://localhost:5173` audits a local server; `--label=before` names the report;
`--concurrency=1..12`; `--pages=N` caps followed pages.

A changed script, style, data or generator file widens `audit:changed` to the whole site.

## What it checks and what it does not

- Lightpanda renders each page with JavaScript, so links built by scripts are checked too.
  `/api/*` and telemetry requests are blocked. Chromium aborts every non-GET request.
- An asset that answers with an HTML fallback counts as missing.
- Private paths (dashboard, login, api and similar) are listed as skipped, never as passed.
  Query strings are dropped before checking.
- It does not judge mathematics, translation, keyboard use, audio, save/resume or SCORM. Use the
  repository validators and Playwright tests for those.

Fix findings in the generator or source data, not in generated output.

## For Codex and Claude Code

- After changing pages, links or assets in either site, run `audit:changed` before shipping.
- After a generator or shared-runtime change, run the full audit for that site.
- Confirm a finding in the source and in a real browser before editing.

## Lightpanda

Version 1.0.10, official macOS arm64 release, expected at `~/.local/bin/lightpanda`
(override with `LIGHTPANDA_BIN`). SHA-256 of the release:
`b9d5c9ed8473f46e76e86fabe8fcb5d8b4e16311cfc300b455e39d20849ddb2e`. The upstream agent skill is in
`.agents/skills/lightpanda`.

## Reading the counts

`broken` is a linked or required address that does not load. Listed separately and not counted as broken:
`signInRequired` (401, 403, or a redirect into a sign-in path), `redirectsOffSite` (not followed) and
`unlinkedMissing` (a built file nothing links to, language page only).
