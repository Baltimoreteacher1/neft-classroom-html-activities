# Teacher Workspace: operator runbook

For whoever runs the preview. Read `membership.md` first.

## What is live

Since 2026-12-16 any teacher with a Google account can sign in at `/strategies/account/`, sync week outlines and use teams. It is free. Two D1 databases hold it: `tlp-connect` (accounts, sessions) and `tlp-workspace` (outlines, teams). Switches are in `wrangler.toml`; the four secrets are on the Pages project and are never in the repository.

- **Turn it all off:** set `CONNECT_ENABLED = "0"` and ship. The page says sign-in is not available, and plans on devices keep working. Saved data stays until it is turned on again or deleted.
- **Turn off teams or sync alone:** `WORKSPACE_TEAMS` or `WORKSPACE_SYNC`.
- **Do not change** `CONNECT_PRIVACY_KEY` or `WORKSPACE_PRIVACY_KEY`. Changing the second makes open invitations stop working.
- **Open sign-in is for teacher accounts only.** If a student, family, progress or assignment switch is turned on, `CONNECT_TEACHER_OPEN` stops working and a reviewed list of teacher emails or domains is needed. Before turning one on, also end every open session: `DELETE FROM connect_session WHERE role='teacher'` in `tlp-connect`. An account made while sign-in was open would otherwise keep working.
- **Backups:** the weekly backup job exports every D1 database, these two included. The privacy page says so; if the job changes, change that text.
- **Deleting an account** is a button on the page. To do it for someone, ask them to use the button; the site does not know who an account belongs to.
- **Clean-up after deletions, now and then:** a save that was under way while an account was deleted can leave rows that lead to nobody. List `SELECT id FROM connect_adult` in `tlp-connect`, delete any `workspace_account` row whose `teacher_id` is not in it, then `DELETE FROM workspace_org WHERE id NOT IN (SELECT org_id FROM workspace_org_member)` in `tlp-workspace`.
- **New tables:** apply each new file in `migrations-connect/` or `tools/lp/workspace/migrations/` by hand with `wrangler d1 execute <database> --remote --file <file>` before shipping code that needs it.

## Try it locally

`node tools/lp/workspace/account-e2e.mjs` runs two teachers against an in-memory copy (`staging.mjs`). Google is never contacted.

The sections below are about billing, which is not offered and has no page.

## Stripe test mode

1. In a Stripe sandbox, create one product with one recurring price. Copy the `price_` id.
2. Create a restricted test key (`rk_test_`) that can write Customers, Checkout Sessions and Customer Portal sessions, and read Subscriptions and Charges.
3. Save a Customer Portal configuration in the sandbox. Allow cancellation at period end.
4. Forward events: `stripe listen --forward-to http://localhost:<port>/api/workspace/billing/webhook`. Copy the `whsec_` value it prints. For a hosted staging endpoint, choose snapshot events, API version `2026-11-18.endive`, and only the types in `EVENT_TYPES` (`billing.js`).
5. Set `WORKSPACE_STRIPE_SECRET_KEY`, `WORKSPACE_STRIPE_WEBHOOK_SECRET` and `WORKSPACE_STRIPE_PRICE_TEACHER` in your shell, never in a file in this repository. There is no preview page for it now; git history before 2026-12-16 has one.
6. Go through: checkout with a test card, cancel in the portal, undo the cancellation, a declined renewal (use a test clock), a full refund. Compare each with the rule table in `membership.md`.

These steps have not been run yet.

## Hosted staging

Needs approval first: it creates a database and secrets. Use its own D1 database, bound as `WORKSPACE_DB`, and apply `tools/lp/workspace/migrations/` to it. Set `WORKSPACE_ENV=staging`. Keep secrets in the hosting provider's secret store. Use made-up schools and test adults only.

Keep `WORKSPACE_PRIVACY_KEY` unchanged once in use. Changing it makes every unused invite code stop working and resets rate limits and provider idempotency keys. Saved plans and subscriptions are not affected.

## Everyday tasks

Ask a teacher for the **account reference** on their account page, not their name or email.

- **Give access:** `POST /api/workspace/staff/grant` with `{"teacherId", "plan": "teacher"|"school", "days": 1-366, "reason"}`, header `X-Workspace-Staff`, and the site's `Origin`. Reasons are fixed words: `pilot`, `support`, `reinstatement`, `test`, `ended`.
- **Take it back:** `POST staff/revoke` with `{"grantId", "reason"}`. It applies to the next request.
- **See the record:** `GET staff/grants?teacherId=...` lists grants and the audit trail.
- **Change a school's seats:** update `seat_limit` in `workspace_org`. Lowering it does not remove anyone; it stops new seats.
- **Subscription questions:** look at the subscription in the provider's dashboard. The site follows it. If the two differ, resend the latest event from the dashboard.
- **Events that did not finish:** `SELECT event_id, type, received_at FROM workspace_billing_event WHERE outcome='received'`. Resend those events.
- **Someone signed in on a shared computer:** they sign out at `/connect/`.

## Export and deletion

- Teachers download and delete their saved outlines on the account page. This works after a subscription ends. It stops if `WORKSPACE_SYNC` is turned off, so give notice and keep it on for an export window first.
- To delete a whole account: cancel the subscription in the provider's dashboard, check that the person is not the only owner of a school, then `DELETE FROM workspace_account WHERE teacher_id=?`. Saved outlines, subscription, refund mark, grants, seats and memberships go with it. The staff audit trail stays, holding only the reference. The provider keeps its own customer record; delete that there.
- Back up staging with `wrangler d1 export`. Treat the file as private. Practise a restore before relying on it.

## Turning things off

Turn off the smallest switch that fixes the problem; each takes effect on the next deployment that carries it.

1. `WORKSPACE_BILLING_SANDBOX` stops checkout, portal and webhooks. The provider retries missed events for up to three days; after that, resend them.
2. `WORKSPACE_ENTITLEMENTS` returns everyone to the free beta.
3. `WORKSPACE_ENABLED` turns off all accounts.

None of these touch public pages or plans saved on a teacher's device. The tables can stay in place. To roll back code, revert the commit; the migration only adds tables to its own database.

If a secret leaks: roll it at the provider, replace it in the secret store, then check the ledger and audit table for actions you do not recognise. For a leaked `WORKSPACE_STAFF_SECRET`, turn staff grants off first.

## Approvals needed before any real payment

None of these has been given. Each is Joel's decision unless a professional is named.

1. Whether to charge at all, the price, what is free for good, and how current users are told.
2. The legal seller, tax registration and tax settings, with an accountant.
3. Terms of sale, refund policy, cancellation and renewal notices, with a lawyer.
4. Privacy notice changes, and whether Connect's teacher sign-in may be turned on in production.
5. Any employer rules about selling to colleagues or to the school district.
6. A support address and a promised reply time.
7. A live provider account with two-step sign-in and a named second person.
8. Backup and a tested restore for the production database.
9. Native-speaker review of the Spanish account and payment wording.
10. A reviewed code change that allows live mode, with a security review by someone who did not write it, and disputes handled.
11. The completed Stripe test-mode run above.
