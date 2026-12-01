# Vendored agent skills

Third-party skills copied into this repo so Claude Code (`.claude/skills/`) and
Codex (`.agents/skills/`) both load them for anyone working here. The two copies
differ only in the skill path written into `web-quality-audit`.

## Why these

| Skill | Source | What it adds here |
| --- | --- | --- |
| `accessibility` | addyosmani/web-quality-skills | WCAG 2.2 audit/fix playbook beside the axe gates (`validate:family-a11y`, `audit:a11y`). |
| `core-web-vitals` | addyosmani/web-quality-skills | LCP / INP / CLS diagnosis for the CLS budgets and the Language Page shell. |
| `performance` | addyosmani/web-quality-skills | Load-weight playbook for bringing the `data/language-page-perf-budget.json` ratchets down. |
| `seo` | addyosmani/web-quality-skills | Titles, meta, structured data and sitemaps for eduwonderlab.com and thelanguagepage.com. |
| `best-practices` | addyosmani/web-quality-skills | Security headers, CSP and modern-API review. |
| `web-quality-audit` | addyosmani/web-quality-skills | One-pass audit that routes to the four above; ships a read-only `scripts/analyze.sh` (needs `jq`). |
| `workers-best-practices` | cloudflare/skills | Review rules for `functions/` (Pages Functions), `results-worker/` and the eduwonderlab-home Worker. |

Considered and left out: `web-design-guidelines` and `writing-guidelines`
(vercel-labs/agent-skills), because both download their rules from GitHub at run
time; `webapp-testing` (anthropics/skills), which duplicates the Playwright MCP
and the repo's own browser gates; obra/superpowers, which overlaps the
Closed-Loop QA protocol in CLAUDE.md; and cloudflare `web-perf` and `wrangler`,
which duplicate `performance` and steer toward `wrangler deploy`.

## Pinned sources

| Repo | Commit | License |
| --- | --- | --- |
| https://github.com/addyosmani/web-quality-skills | `afa8da942115f2961fdbfa80807ea0b232ff6c00` | MIT (`LICENSE` in each skill folder) |
| https://github.com/cloudflare/skills | `ff191de7d903788eceaf516a514ae7d3b56b924a` | Apache-2.0 (`LICENSE` in the skill folder) |

## Local changes to upstream files

1. **Frontmatter**: reduced to `name` + `description` only, because
   `tools/claude-operating-layer.test.mjs` requires exactly that shape. The
   upstream `license:` / `metadata:` keys became the attribution line under the
   frontmatter, and each folder keeps the upstream `LICENSE` file.
2. **Attribution line**: each `SKILL.md` notes that AGENTS.md and CLAUDE.md
   take precedence (see "Vendored Agent Skills" in AGENTS.md).
3. **`web-quality-audit`**: upstream says to run `scripts/analyze.sh`, a path
   relative to the skill folder. From this repo's root that path points into the
   repo's own `scripts/`, so it now names the full skill path.

## Updating

Clone the source repo at a new commit, diff its `skills/<name>/` folder against
ours, re-apply the three changes above, update the commit table, and run
`node tools/claude-operating-layer.test.mjs`.
