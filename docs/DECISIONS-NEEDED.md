# Decisions needed

Calls that were deliberately not made during the site-enhancements work. Each lists options and a recommendation.
The feature behind each was built so it works without the decision (local-only, flag-off, or using what exists).

## D1. Re-pin the auth contract
- State: `validate:auth-contract` is red on clean main. `functions/_middleware.js` and `functions/_lib/teacher-surface.js` differ from `data/auth-baseline.json` (AUTH_CONTRACT.md §2 records a 2026-12-02 username change).
- Options: (a) run `npm run e2e:auth` in both engines, then `node tools/validate-auth-contract.mjs --update`; (b) revert the middleware change.
- Recommendation: (a), done by you, since it is an auth change.
