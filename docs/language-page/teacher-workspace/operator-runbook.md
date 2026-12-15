# Teacher Workspace: operator runbook

For whoever runs the preview. Nothing here is set up in production today. Read `membership.md` first.

## Try it locally

`workspaceApi({ mode })` in `tools/lp/workspace/preview-api.mjs` returns an `extraRoute` for `startServer()` in `tools/lp/server.mjs`. Everything is in memory and answers only on this computer.

| Mode | What you get |
| --- | --- |
| `off` | what production answers today |
| `fake` | a made-up signed-in teacher and a pretend payment page |
| `sandbox` | the same teacher with Stripe test mode, using `WORKSPACE_STRIPE_*` from your shell |

## Stripe test mode

1. In a Stripe sandbox, create one product with one recurring price. Copy the `price_` id.
2. Create a restricted test key (`rk_test_`) that can write Customers, Checkout Sessions and Customer Portal sessions, and read Subscriptions and Charges.
3. Save a Customer Portal configuration in the sandbox. Allow cancellation at period end.
4. Forward events: `stripe listen --forward-to http://localhost:<port>/api/workspace/billing/webhook`. Copy the `whsec_` value it prints. For a hosted staging endpoint, choose snapshot events, API version `2026-11-18.endive`, and only the types in `EVENT_TYPES` (`billing.js`).
5. Set `WORKSPACE_STRIPE_SECRET_KEY`, `WORKSPACE_STRIPE_WEBHOOK_SECRET` and `WORKSPACE_STRIPE_PRICE_TEACHER` in your shell, never in a file in this repository. Start the preview in `sandbox` mode.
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
