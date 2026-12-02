#!/usr/bin/env node
/* =============================================================================
 * generate-language-page-privacy-doc.mjs — docs/language-page/privacy.md, for legal review (H-08).
 *
 * A privacy document written by hand drifts from the page and the code. This one is BUILT from the privacy page's own
 * sections (access-practice-lab/src/views/privacy.js, English and Spanish) and from data/language-page-third-parties.json
 * (the hosts the lab may contact, checked in a browser by tools/validate-language-page-network.mjs), so a change to either
 * changes the document, and tools/language-page-privacy-doc.test.mjs fails until it is regenerated.
 *
 *   node tools/generate-language-page-privacy-doc.mjs            write the document
 *   node tools/generate-language-page-privacy-doc.mjs --check    fail when it is stale
 * ========================================================================== */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PRIVACY_SECTIONS } from "../access-practice-lab/src/views/privacy.js";
import {
  DAY_RETENTION_DAYS,
  EVENTS,
  K_THRESHOLD,
  MAX_BODY_BYTES,
  MAX_EVENTS_PER_REQUEST,
  OPT_OUT_KEY,
} from "../shared/signals/vocab.js";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
export const OUT = "docs/language-page/privacy.md";

const sections = (idx) =>
  PRIVACY_SECTIONS.map(
    (s) => `### ${s.title[idx]}\n\n${s.points.map((p) => `- ${p[idx]}`).join("\n")}`,
  ).join("\n\n");

/** Design and decision record for the anonymous activity counts. Numbers come from shared/signals/vocab.js. */
const activityCountsDesign = () => `## Activity counts: design and decision (2026-12-02)

**Decision.** The site now keeps anonymous aggregate counters of how activities are used, so lessons and activities can
be ranked by evidence (finished, asked for help, left) instead of by guesswork. Until this change the public pages said
the site "collects nothing". That sentence is no longer true and has been replaced on the About page, the Privacy page,
"How we make this", the home and privacy descriptions, the playlist note and the contact line (the reason for H-26 is
now "no messages or personal details are collected", not "nothing is collected"). The Practice Lab privacy page above
carries the same disclosure in both languages.

**What is stored.** One counter per (activity id, event, progress bucket, UTC day) in D1 table \`activity_signal\`
(migration 0024), and the same counts by week in \`activity_signal_week\`. Events are a fixed list: ${EVENTS.map((e) => `\`${e}\``).join(", ")}.
Progress is a bucket from 0 to 9 (tenths of the way through). The tables have no column for an address, browser,
cookie, token, session, class, name, free text or time of day; \`tools/signals-privacy.test.mjs\` fails if one is added.

**What is accepted.** Only ids on a generated allow-list (\`functions/_lib/signals/allowlist.generated.js\`, built by
\`tools/generate-signal-allowlist.mjs\`): the front-layer practice sets, the Practice Lab activities and the Learning
Cycle lessons. ACCESS writing activities and front-layer writing sets are not on the list, and the Learning Cycle sends
only which stage was reached. A request is refused whole if it holds more than ${MAX_EVENTS_PER_REQUEST} events, is larger than
${MAX_BODY_BYTES} bytes, or has an unknown id, event or bucket. The client keeps counts in memory only and sends them in batches with
\`sendBeacon\` or \`fetch\` with \`keepalive\`.

**Switches.** Nothing is sent, by the client or accepted by the server, when the browser sends Global Privacy Control
(\`Sec-GPC: 1\`) or Do Not Track. A visible switch in the footer of every front page and on both privacy pages turns counting
off for the browser; it is the only thing stored on the device (\`${OPT_OUT_KEY}\`, "1" when off). Teacher, class, family
and writing-studio paths never send, and neither does any page served from eduwonderlab.com (the client checks the host).

**What the server sees.** Like any host, Cloudflare receives each request's address and browser. The signals function
does not read, store or log them. The shared request handler keeps a per-address request counter in memory to stop a
runaway loop; it is never written anywhere. Request log lines carry route, method, status and duration only
(\`functions/_lib/security/log.js\` drops every other field).

**Who can read it.** The owner's report (\`/tools/activity-signals/\`, noindex) and its CSV export read
\`/api/signals/summary\` and \`/api/signals/export.csv\`, both behind the site teacher key header. An activity-day with
fewer than ${K_THRESHOLD} events is dropped before any figure is computed, an activity is listed only when the counted days hold at
least ${K_THRESHOLD} starts, and the point where people leave is named only when at least ${K_THRESHOLD} left. Activities below those lines are
reported only as a count.

**Retention.** Day rows older than ${DAY_RETENTION_DAYS} days are added to weekly rows and deleted (\`rollupSignals\` in
\`functions/_lib/privacy/retention.js\`; the first accepted request of each UTC day on an isolate runs it, and \`runRetention\` runs it
too). Weekly totals are kept; they hold no person.

**Known limits.** A counter cannot be traced to one person, so it cannot be deleted for one person. A forged request can
inflate a count (the cost of accepting writes with no login), bounded by the allow-list, the size caps and the in-memory
rate limit. A very small class on a quiet day is hidden by the ${K_THRESHOLD}-event rule, not by anything stronger such as noise.
Counts say what happened, not why.
`;

export function renderPrivacyDoc(
  registry = JSON.parse(readFileSync(join(ROOT, "data/language-page-third-parties.json"), "utf8")),
) {
  const hosts = registry.hosts || [];
  const hostRows = hosts.length
    ? hosts.map((h) => `| ${h.host} | ${h.purpose} | ${h.dataSent} | ${h.retention} |`).join("\n")
    : "| _none_ | | | |";
  return `# The Language Page — privacy statement (draft for legal review)

> **GENERATED FILE.** Built by \`tools/generate-language-page-privacy-doc.mjs\` from the lab's privacy page
> (\`access-practice-lab/src/views/privacy.js\`) and \`data/language-page-third-parties.json\`. Edit those, then regenerate.
> **This is a draft for counsel (H-08). It is not legal advice and has not been reviewed.** The page says it describes
> "how the lab works", not what a statute requires.

## Third-party hosts the lab may contact
Checked in a real browser across the site's routes by \`tools/validate-language-page-network.mjs\`. Cloudflare serves the
site itself (it sees the visit's IP address and browser, as any host does). The list below is every *other* host:

| Host | Purpose | Data sent | Retention |
| --- | --- | --- | --- |
${hostRows}

AI model providers are contacted **by the site's servers**, not by the browser, and, with one exception, only when a person
presses a button or sends a typed question (the simulation character matcher can also run on its own); they are described in "AI helpers" below.

${activityCountsDesign()}
## What the privacy page says (English)

${sections(0)}

## Lo que dice la página de privacidad (español)

${sections(1)}

## Questions for counsel
1. Whether the "What we do with student data" wording is appropriate to publish, and whether any compliance wording (COPPA, FERPA, Maryland Student Data Privacy Act) should be added. The page makes no compliance claim.
2. Whether Anthropic, Google (Gemini) and Cloudflare are "subprocessors" needing agreements, given the AI helpers send a
   learner's draft (Claude Haiku or Workers AI) or a typed question (Gemini, Claude Haiku or Workers AI) on a button press.
3. The 90-day question log of the Mr. Neft guide (questions with names, emails and phone numbers replaced; no IP address,
   no answer) and the 120-day deletion of unused classes and 30-day deletion of voice notes and shared recordings.
4. The Teacher Hub and WIDA Data Studio are served with no password on thelanguagepage.com (a decision of 2026-11-17).
5. Whether the Spanish text, which is machine-drafted and unreviewed (H-05), may be published as the Spanish privacy notice.
6. Whether anonymous per-activity counters (no identifier, ${K_THRESHOLD}-event reporting floor, 90-day daily retention) count as "data about
   students" for COPPA, FERPA or the Maryland Student Data Privacy Act, and whether the wording on the privacy pages is adequate.
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const next = renderPrivacyDoc();
  const path = join(ROOT, OUT);
  if (process.argv.includes("--check")) {
    if (!existsSync(path) || readFileSync(path, "utf8") !== next) {
      console.error(
        `generate-language-page-privacy-doc: ${OUT} is stale — run: node tools/generate-language-page-privacy-doc.mjs`,
      );
      process.exit(1);
    }
    console.log(`generate-language-page-privacy-doc: ${OUT} is current`);
  } else {
    writeFileSync(path, next);
    console.log(`generate-language-page-privacy-doc: wrote ${OUT}`);
  }
}
