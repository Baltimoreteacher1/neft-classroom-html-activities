# Firebase review — AI Studio export

**Decision: do not enable Firebase in production.**

## What the export contains

- `firebase-applet-config.json` with the AI Studio project
  `gen-lang-client-0266071316`, a web API key, an Auth domain and a named
  Firestore database.
- `firestore.rules` with default-deny, owner checks, per-document field
  allowlists and size caps.
- `firestore.rules.test.ts` and `security_spec.md` with a "dirty dozen"
  adversarial payload list.
- `src/firebase.ts` and a workspace hook that uses Google sign-in.

None of these files were copied into the production repository. The API key
was not committed.

## Why it is not used

1. **The site has no accounts.** Students use the site without signing in. A
   Google sign-in requirement would add an account, a consent question and a
   second identity system that the district has not approved.
2. **Ownership is unverified.** The AI Studio project belongs to the export's
   generation context, not to the site's production Cloudflare account. Its
   billing, retention and admin access are not under Joel's control.
3. **Rules are untested here.** They look strong, but nothing in this repo can
   run the rules test suite against the real project, so they are unverified
   inputs, not approved infrastructure.
4. **No data-processing agreement.** Student notes and home-language fields can
   contain personal information. Sending them to a third party needs a privacy
   review and a signed agreement. Neither exists.
5. **Short codes are not authorization.** A class code would not be accepted as
   the only check for a remote private record. The local-first build needs no
   code at all.

## What would have to be true to enable sync

- A backend in the site's own Cloudflare account (D1 or KV) with a teacher
  session or a per-student secret, not a public code.
- A written retention and deletion policy, plus a parent/district notice.
- Rules tests run against the real project, including cross-user reads,
  enumeration, privilege escalation and oversized writes.
- Rate limits, abuse monitoring and a cost cap.
- A feature flag that defaults to off for every existing user.

Until then, `SYNC_ENABLED` stays `false` and the wordbook is local-only. The
exported Firestore shape is close to the local entry shape, so a future approved
sync can map one to the other without changing the views.
