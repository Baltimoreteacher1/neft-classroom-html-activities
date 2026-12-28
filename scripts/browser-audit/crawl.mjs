import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { blockedInRender } from "./config.mjs";
import { lightpandaBinary, normalize, request, retry } from "./core.mjs";

const run = promisify(execFile);
const ASSET =
  /\.(?:js|mjs|css|png|jpe?g|webp|gif|svg|avif|ico|mp3|m4a|mp4|webm|vtt|json|pdf|docx|pptx|xlsx|zip|woff2?|glb|wasm|webmanifest|txt|csv)$/i;
const HEADERS = { "User-Agent": "NeftPublicAudit/1.0" };

/** Every URL a document points at. Script, style and comment bodies are ignored. */
export function references(html) {
  const markup = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/(<(script|style|template)\b[^>]*>)[\s\S]*?<\/\2>/gi, "$1");
  const found = [];
  for (const tag of markup.matchAll(/<([a-z][a-z0-9-]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
    const [, name, attrs] = tag;
    if (
      /^link$/i.test(name) &&
      /rel\s*=\s*["']?(?:preconnect|dns-prefetch|canonical|alternate)/i.test(attrs)
    )
      continue;
    for (const m of attrs.matchAll(
      /(?<![\w-])(href|src|poster|data|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
    )) {
      const value = (m[2] ?? m[3]).replace(/&amp;/g, "&").trim();
      if (m[1].toLowerCase() === "data" && !/^object$/i.test(name)) continue;
      const values =
        m[1].toLowerCase() === "srcset"
          ? value.split(",").map((v) => v.trim().split(/\s+/)[0])
          : [value];
      for (const v of values) {
        if (
          v &&
          !v.startsWith("#") &&
          !/^(?:data|mailto|tel|javascript|blob):/i.test(v) &&
          !v.includes("${")
        )
          found.push(v);
      }
    }
  }
  return found;
}

async function render(url, timeout) {
  const args = [
    "fetch",
    url,
    "--dump",
    "html",
    "--wait-ms",
    "4000",
    "--terminate-ms",
    String(timeout),
    "--log-level",
    "fatal",
  ];
  for (const pattern of blockedInRender) args.push("--block-urls", pattern);
  const { stdout } = await run(lightpandaBinary(), args, {
    timeout: timeout + 3000,
    maxBuffer: 30e6,
  });
  return stdout;
}

async function pool(queue, size, work) {
  let cursor = 0;
  let active = 0;
  await new Promise((done) => {
    const next = () => {
      while (active < size && cursor < queue.length) {
        const item = queue[cursor++];
        active++;
        work(item).finally(() => {
          active--;
          if (cursor >= queue.length && !active) done();
          else next();
        });
      }
      if (!queue.length) done();
    };
    next();
  });
}

const strip = (u) => {
  const url = new URL(u);
  url.search = "";
  url.hash = "";
  return url.href;
};

/**
 * Crawl every same-origin page reachable from the seeds and check every link and
 * asset. `follow: false` checks the seeds and what they reference, nothing more.
 */
export async function crawl({
  origin,
  seeds,
  engine = "lightpanda",
  follow = true,
  pages = 12000,
  concurrency = 6,
  timeout = 20000,
  log = () => {},
}) {
  const seen = new Map();
  const queue = [];
  const skipped = new Set();
  let followed = 0;
  const add = (raw, base, from, seed) => {
    let absolute;
    try {
      absolute = new URL(raw, base);
    } catch {
      return;
    }
    if (absolute.origin !== origin) return;
    const url = normalize(strip(absolute.href), origin, origin);
    if (!url) {
      skipped.add(absolute.pathname);
      return;
    }
    const entry = seen.get(url);
    if (entry) {
      if (from && entry.from.length < 5 && !entry.from.includes(from)) entry.from.push(from);
      return;
    }
    const item = { url, from: from ? [from] : [], isSeed: Boolean(seed), ...seed };
    seen.set(url, item);
    queue.push(item);
  };
  for (const seed of seeds) add(seed.path, origin, null, seed);

  let checked = 0;
  await pool(queue, concurrency, async (item) => {
    if (++checked % 500 === 0) log(`checked ${checked}/${queue.length}`);
    try {
      const path = new URL(item.url).pathname;
      const isAsset = ASSET.test(path);
      const {
        response,
        url: finalUrl,
        chain,
      } = await retry(async () => {
        const result = await request(item.url, {
          origin,
          timeout,
          fetcher: (u, opts) =>
            fetch(u, { ...opts, method: isAsset ? "HEAD" : "GET", headers: HEADERS }),
        });
        if ([429, 502, 503, 504].includes(result.response.status))
          throw new Error(`Transient HTTP ${result.response.status}`);
        return result;
      }, 3);
      item.status = response.status;
      if (chain.length) item.finalUrl = finalUrl;
      const type = response.headers.get("content-type") || "";
      if ([401, 403].includes(response.status)) {
        item.protected = true;
      } else if (!response.ok) {
        item.problem = `HTTP ${response.status}`;
      } else if (isAsset && type.includes("text/html")) {
        item.problem = "Asset answered with an HTML page (missing file)";
      }
      if (!response.ok || item.problem || isAsset || !type.includes("text/html")) {
        await response.body?.cancel();
        return;
      }
      const raw = await response.text();
      const wanted = item.isSeed || (follow && followed < pages);
      if (!wanted) return;
      followed++;
      item.title = (raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "").trim();
      let rendered = "";
      if (engine === "lightpanda") {
        try {
          rendered = await render(finalUrl, timeout);
        } catch (error) {
          item.renderError = String(error.message).split("\n")[0].slice(0, 200);
        }
      }
      const base =
        rendered.match(/<base[^>]*href=["']([^"']+)/i)?.[1] ||
        raw.match(/<base[^>]*href=["']([^"']+)/i)?.[1];
      const baseUrl = base ? new URL(base, finalUrl).href : finalUrl;
      // A JS redirect renders a different document; its relative links are not this page's.
      for (const ref of references(raw)) add(ref, baseUrl, item.url);
      for (const ref of references(rendered)) add(ref, baseUrl, item.url);
      item.page = true;
    } catch (error) {
      if (error.external) return void (item.external = error.external);
      if (error.private) return void (item.protected = true);
      item.problem = `Request failed: ${error.message}`;
      item.inconclusive = true;
    }
  });
  // Only once every page has been read is it known that nothing links to a missing built file.
  const entries = [...seen.values()];
  for (const item of entries) {
    if (item.status === 404 && item.optional && !item.from.length) {
      item.unlinked = true;
      delete item.problem;
    }
  }
  return { entries, skipped: [...skipped].sort() };
}
