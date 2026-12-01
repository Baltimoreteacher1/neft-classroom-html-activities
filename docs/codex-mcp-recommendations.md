# Codex MCP Recommendations

Current visible MCP setup from `codex mcp list` should be inspected before installing anything. Do not install or authenticate MCP servers without explicit approval.

## Recommended

### Browser / Playwright Automation

- What it adds: local UI smoke tests, screenshots, console checks, and click-through validation for student activities.
- Why it matters: this repo has many student-facing routes and responsive classroom workflows.
- Install command: use the Codex Browser plugin or Playwright MCP after choosing the preferred setup.
- Permission risk: can inspect local pages and browser state; avoid authenticated private pages unless needed.
- Should install: yes if not already available through Codex desktop Browser tooling.

### Context7 Or Official Docs MCP

- What it adds: current Vite, Cloudflare, Apps Script, and framework documentation lookup.
- Why it matters: build/deploy APIs and Cloudflare behavior change over time.
- Install command: provider-specific; confirm before installation.
- Permission risk: low to moderate network documentation access.
- Should install: useful, optional.

### GitHub MCP

- What it adds: issues, PRs, CI checks, and branch review context.
- Why it matters: this repo is backed by `Baltimoreteacher1/neft-classroom-html-activities`.
- Install command: use Codex plugin/app authentication flow when needed.
- Permission risk: repository read/write depending on scopes.
- Should install: yes for PR-heavy work, only after reviewing scopes.

### Cloudflare MCP

Configured in `.mcp.json` (Claude Code) and `.codex/config.toml` (Codex):

- `cloudflare-docs` (`docs.mcp.cloudflare.com`): read-only documentation search. No account access.
- `cloudflare-api` (`mcp.cloudflare.com`): Cloudflare's API server (2,500 endpoints behind two tools). Replaced the
  deprecated `cloudflare-bindings` and `cloudflare-observability` servers on 2026-12-01 per Cloudflare's migration guidance.

What it adds: log and analytics inspection, and Pages/Workers/D1/R2 resource inspection from inside the agent.

**Permission risk is set when you sign in, not in the config.** The server takes no credential from this repo and does
nothing until someone authenticates. Cloudflare's OAuth screen lets you choose permissions; an API-token sign-in lets you
scope them yourself. Sign in with read-only permissions only (logs, analytics, Workers and Pages: read).

Never grant Pages deploy or D1/KV/R2 write. Production ships only through `ALLOW_DEPLOY=1 npm run ship`: a manual Pages
upload froze production for 16 days in 2026-06 (see `docs/deploy.md`). The server asks to re-authorize with an extra scope
when a call needs one; decline that for anything that writes.

The old `cloudflare-bindings` server was never read-only: it exposed tools that delete D1 databases, KV namespaces and R2
buckets, which is why it was not carried over.

## Not Recommended By Default

### Google Drive/Gmail/Calendar

- What it adds: Workspace document/email/calendar access.
- Why it matters: useful for Apps Script or lesson publishing tasks, but not needed for most static activity edits.
- Permission risk: high personal/workspace data exposure.
- Should install: only for explicit Google Workspace tasks.
