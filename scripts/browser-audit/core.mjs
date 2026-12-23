import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const privatePath =
  /(?:^|\/)(?:api|auth|login|logout|signin|signup|admin|dashboard|student-digital-mailbox|my-progress|connect|submit|submissions|records|account|workspace)(?:\/|$)/i;

export function normalize(input, base, origin) {
  let u;
  try {
    u = new URL(input, base);
  } catch {
    return null;
  }
  let decoded;
  try {
    decoded = decodeURIComponent(u.pathname);
  } catch {
    return null;
  }
  if (
    !["https:", "http:"].includes(u.protocol) ||
    u.origin !== origin ||
    u.username ||
    u.password ||
    u.search ||
    /[\\\u0000-\u001f]/.test(decoded) ||
    /%[0-9a-f]{2}/i.test(decoded) ||
    privatePath.test(decoded)
  )
    return null;
  u.hash = "";
  return u.href;
}

export function summarize(report, isRuntimeProblem) {
  const entries = report.entries;
  return {
    urls: entries.length,
    pages: entries.filter((e) => e.page).length,
    broken: entries.filter((e) => e.problem && !e.inconclusive).length,
    inconclusive: entries.filter((e) => e.inconclusive).length,
    renderErrors: entries.filter((e) => e.renderError).length,
    skippedPrivate: report.skipped.length,
    runtimeChecked: report.runtime?.length ?? "not run",
    runtimeProblems: report.runtime?.filter(isRuntimeProblem).length ?? "not run",
  };
}

const cell = (s) =>
  String(s ?? "")
    .replaceAll("|", "\\|")
    .replace(/[\r\n]+/g, " ");

export function markdownReport(report, isRuntimeProblem) {
  const lines = [
    `# Browser audit: ${report.site}`,
    "",
    `${report.generatedAt} · ${report.origin} · engine ${report.engine}`,
    "",
    ...Object.entries(report.summary).map(([k, v]) => `- ${k}: ${v}`),
    "",
    "## Broken links and missing files",
    "",
    "| URL | Problem | Linked from |",
    "| --- | --- | --- |",
  ];
  for (const e of report.entries.filter((x) => x.problem)) {
    lines.push(`| ${cell(e.url)} | ${cell(e.problem)} | ${cell(e.from.join(" , "))} |`);
  }
  lines.push("", "## Browser runtime problems", "", "| URL | Evidence |", "| --- | --- |");
  for (const r of (report.runtime || []).filter(isRuntimeProblem)) {
    const evidence = [
      r.loadError,
      ...r.errors,
      ...r.failed,
      r.empty ? "blank page" : "",
      r.overflow > 4 ? `scrolls sideways ${r.overflow}px at 390px` : "",
    ];
    lines.push(`| ${cell(r.url)} | ${cell(evidence.filter(Boolean).join("; "))} |`);
  }
  return `${lines.join("\n")}\n`;
}

export async function request(
  url,
  { origin, timeout = 10000, redirects = 5, fetcher = fetch } = {},
) {
  let current = normalize(url, url, origin);
  if (!current) throw new Error("URL outside allowlist");
  const chain = [];
  for (let i = 0; i <= redirects; i++) {
    const response = await fetcher(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(timeout),
      headers: { "User-Agent": "NeftPublicAudit/1.0" },
    });
    if (![301, 302, 303, 307, 308].includes(response.status))
      return { response, url: current, chain };
    await response.body?.cancel();
    const next = normalize(response.headers.get("location"), current, origin);
    if (!response.headers.get("location") || !next) throw new Error("Redirect outside allowlist");
    if (chain.includes(next) || next === current) throw new Error("Redirect loop");
    chain.push(current);
    current = next;
  }
  throw new Error("Too many redirects");
}

export async function retry(fn, attempts = 2) {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i + 1 >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** i));
    }
  }
}

export function lightpandaBinary(
  path = process.env.LIGHTPANDA_BIN || join(homedir(), ".local/bin/lightpanda"),
) {
  if (!existsSync(path)) throw new Error("Lightpanda binary unavailable (set LIGHTPANDA_BIN)");
  return path;
}
