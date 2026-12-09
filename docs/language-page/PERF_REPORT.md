# Language Page front layer: performance report (2026-12-09)

Measured from the committed `lp/` output (gzip -9, so a lower bound on what Cloudflare sends).

| File | Raw | Gzip |
|---|---|---|
| `lp/index.html` (home) | 127.5 KB | 25.3 KB |
| `lp/assets/site.css` | 144.2 KB | 26.3 KB |
| `lp/assets/site.js` | 10.7 KB | 4.0 KB |
| `lp/assets/tryit.js` (idle, lazy) | 4.1 KB | 1.6 KB |
| `lp/sw.js` | 6.7 KB | 1.8 KB |
| All `access-practice-lab/*.css` combined | n/a | 511.6 KB |

## Findings
- **Try it now is free on first paint:** its JS loads on idle only when `#tryit` exists, no third-party calls, no storage. It is now in the service worker precache (`lp-front-v29`) so it also works offline after the first visit.
- **Offline:** the front layer already has an offline worker (pages network-first, assets cache-first). The Practice Lab app shell has no equivalent; building one is the main open Phase 1 item.
- **Lab CSS is the weight problem.** `validate:language-page-performance` fails on main because blocking CSS is 358.7 KB against a 357.1 KB ratchet. The lab ships its stylesheets separately and loads many per view. Bundling per route and loading view-specific sheets on demand (as `museum.css` already is, via `ensureStylesheet`) is the fix; it needs a tracked change to the ratchet in the same commit that lowers the real number, never a raise.
- **Not measured:** real-device LCP/INP/CLS, the `/access-teacher/` horizontal overflow, and the built (not source) site. These need the production build and Lighthouse (`tools/lp/lighthouse-run.mjs`).
