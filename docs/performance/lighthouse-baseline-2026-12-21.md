# Lighthouse CI baseline, 2026-12-21

Desktop preset, median of 3 runs, `npm run build` output served by `vite preview`. Warnings only; this never blocks a deploy. Re-run: `npm run build && npx lhci autorun`.

| Page | Perf | A11y | Best practices | SEO | Transfer (KB) | LCP (ms) | CLS | TBT (ms) |
|---|---|---|---|---|---|---|---|---|
| / | 100 | 96 | 96 | 91 | 326 | 428 | 0.014 | 0 |
| /curriculum/ | 100 | 100 | 96 | 100 | 820 | 468 | 0.039 | 2 |
| /lessons/6-4/ | 99 | 100 | 100 | 100 | 963 | 822 | 0.001 | 0 |
| /lessons/6-4-group1/ | 96 | 96 | 100 | 100 | 872 | 1108 | 0.095 | 11 |
| /access-practice-lab/ | 100 | 100 | 96 | 100 | 1179 | 499 | 0.000 | 0 |
