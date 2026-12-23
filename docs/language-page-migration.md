# The Language Page (thelanguagepage.com): migration record

> **Historical. Superseded by the repo split.** thelanguagepage.com is built and shipped only from `~/thelanguagepage` (`npm run ship` there), since the repo split of 2026-12-17. Never deploy the `thelanguagepage` Pages project from this repo or its worktrees: an upload from here replaces the live Language Page with this repo's stale copy (happened 2026-12-23). Language Page changes belong in that repo.

The ACCESS Practice Lab is served at `https://thelanguagepage.com/` from the **same Cloudflare Pages project and
the same codebase** as eduwonderlab.com. There is one engine and one deploy; nothing is copied, so nothing can drift.

## What the host does

`functions/_lib/language-page.js` is the single source of truth for hostnames and the lab's path allow-list.
`functions/_middleware.js` calls it before any gate runs.

| Request on thelanguagepage.com                                                                                         | Answer                                                                               |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `www.` anything                                                                                                        | 308 to the apex, same path and query                                                 |
| `/`                                                                                                                    | 302 to `/access-practice-lab/` (temporary: the landing page may become its own page) |
| `/robots.txt`, `/sitemap.xml`                                                                                          | generated for this host (the static files name eduwonderlab.com)                     |
| `/access-practice-lab/*`, `/assets/*`, `/shared/*`, `/data/*`, `/cdn-cgi/*`, `/family-app/home-link.js`, `/api/signal` | served (the measured set the lab loads)                                              |
| anything else (lessons, curriculum, teacher tools, `/access-teacher/`)                                                 | 308 to the same path on eduwonderlab.com                                             |

Lab HTML on this host is renamed on the way out: `<title>`, the wordmark ("The Language Page, Powered by EduWonderLab"),
and a self-referencing `<link rel="canonical">` plus `og:` tags. `access-practice-lab/src/brand.js` keeps the running app saying
the same thing; `tools/access-move.test.mjs` fails if the two spellings drift.

**The Teacher Hub (`/access-teacher/`) and the WIDA Data Studio (`/access-teacher/predictive/`) are served here, with no
password** (`LAB_HOST_OPEN` in `functions/_lib/language-page.js`; Joel, 2026-11-17: "just this site"). The hub's rosters and
typed official scores live in the browser of whoever uses it, per origin, so a teacher who used the hub on eduwonderlab.com
sees an empty one here until they enter their data again. The Class panel works here because `/api/class` is on this origin.
API routes keep their own keys. `tools/language-page-docs-truth.test.mjs` fails if a doc says otherwise.

**eduwonderlab.com sends Language Page surfaces to thelanguagepage.com** (`movedToLanguagePage`, 302, since 2026-12-17). Every
other eduwonderlab.com page answers as before; `functions/language-page-host.test.mjs` and `validate:route-contract` pin both.
To reach teacher data saved in a browser on the old host, add `?stay=1` to the old address (the password still applies). `?stay=1` is per page load, not sticky: a reload or link inside the old page goes to the new host, so for saved student work use /access-practice-lab/move. Answer-key pages ask for the password again on the new host (Basic credentials are per origin).

## Moving a learner's progress

localStorage belongs to one origin, so work saved on eduwonderlab.com is invisible on thelanguagepage.com. The lab has a
`/move` page ("Move my progress", in the footer) on both hosts, built on `src/transfer.js`:

- **Send/receive:** the sender opens the other site and answers its "ready" message with the data, addressed to that exact origin;
  the receiver accepts a message only from the exact partner origin, only after the learner opened it to receive, shows kinds
  and counts of what is arriving (never the work), and writes nothing until the learner presses "Add to this device".
- **File:** download a progress file on one site, choose it on the other (same checks), for blocked pop-ups.
- **Nothing is deleted at either end, nothing goes to a server.** Work already on the receiving device always wins: known record
  families merge through `store.js` `importProgressData`; any other lab key is added only when absent.
- Every key under `accessPracticeLab:` moves (including learner notes and the evidence notebook). The teacher's `accessTeacher:*`
  data never travels with student progress.
- The existing Passport code (`ACCESS1.`) is unchanged and still readable.

Tests: `tools/access-move.test.mjs` (11), `tools/access-move-e2e.mjs` (two origins, `localhost` and `127.0.0.1`, plus a third-origin
attack and a bad file), `functions/language-page-host.test.mjs` (12).

## Redirect map (old to new) and staged release

Paths are identical on both hosts (`/access-practice-lab/...`), so the map is "same path, new host". Stage 3 is enabled (Joel, 2026-12-17):

1. **Stage 1 (this release):** the new host serves the lab; the old host is untouched; `/move` works on both.
2. **Stage 2:** after the domain is verified live and a learner has moved real progress end to end, announce the new address inside
   the lab (a dismissible notice on eduwonderlab.com linking to `/move`).
3. **Stage 3 (done 2026-12-17, as a 302 so it can be undone):** redirect `eduwonderlab.com/access-practice-lab/*` and the other Language Page surfaces to the new host. Keep
   `/access-practice-lab/move` on eduwonderlab.com **permanently un-redirected** so a learner who arrives late can still export.
   Per CLAUDE.md, changing what an existing URL answers is agreed with Joel first; `validate:route-contract` makes it blocking.

## Cloudflare steps

Pages project custom domains: add `thelanguagepage.com` and `www.thelanguagepage.com`. The zone is in the same Cloudflare account
(Full DNS, zero records before this change); Pages creates the proxied CNAMEs and provisions the certificate. The domain is not
claimed live until `curl -I https://thelanguagepage.com/access-practice-lab/` returns the lab with a valid certificate.

## Rollback

Remove the two custom domains from the Pages project (DNS records go with them). The code is inert on any other host, so no deploy
is needed to roll back. eduwonderlab.com is never changed by this migration.

## Open items

- Google Search Console / Bing Webmaster verification for the new domain needs account access.
- Email templates and Canvas packages that link to the lab keep the eduwonderlab.com URL until Stage 3.
