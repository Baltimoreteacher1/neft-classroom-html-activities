/**
 * Pack: fleet-visual-qa. A vision model looks at each page's phone (390px) and desktop (1280px)
 * first-screen screenshots and flags what a person would notice in seconds: cut-off text, overlapping
 * elements, unreadable contrast, broken images, empty states.
 *
 * Step 0, locally and free: `node tools/aws-credits/packs/fleet-visual-qa/capture-shots.mjs`
 * (`--dist` after `npm run build` for the Vite-built pages). The pack reads its manifest. One record
 * per page carries both screenshots, the page URL, and the DOM facts the capture measured
 * (horizontal overflow, broken images, console errors), so the model can cross-check them.
 * Only public pages are captured (privacy-pattern paths never are).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { assertPublic } from "../lib/privacy.mjs";
import { listPages } from "./pages.mjs";

export const PACK = {
  name: "fleet-visual-qa",
  workload: "W11",
  model: "haiku-4-5",
  summary:
    "Vision pass over every page at 390px and 1280px; ranked defect list with screenshot paths",
};

export const SHOTS_DEFAULT = "reports/aws-bedrock/fleet-visual-qa/shots";
// Typical first-screen sizes, used only for a dry run before any screenshot exists (390x844, 1280x800).
const NOMINAL_TOKENS = { 390: 439, 1280: 1365 };

export const SYSTEM = `You are a meticulous visual QA reviewer for a children's education website used on phones and Chromebooks. You get two screenshots of the same page, the first at phone width (390px) and the second at desktop width (1280px), plus facts measured in the browser. Report only defects you can SEE:
- cut_off_text: text clipped or running off the edge or out of its box
- overlap: elements covering each other or text
- low_contrast: text hard to read against its background
- broken_image: a missing-image icon or an empty image frame
- empty_state: the page shows no real content (blank, only a spinner or an error)
- layout: something clearly misaligned or broken that does not fit the types above
Do not comment on taste, copy, or anything you cannot see. Reply with ONLY one JSON object:
{"defects":[{"viewport":"390"|"1280","type":"<type>","severity":1-3 (3 = a student could not use the page),"where":"short location","what":"<=20 words"}],"page_looks_ok":true|false}
Use an empty defects array when the page looks fine.`;

function pageFacts(url, shots) {
  const f = (vp) => {
    const s = shots?.[vp];
    if (!s) return `${vp}px: not captured`;
    if (!s.ok) return `${vp}px: page failed to load (${s.error})`;
    return `${vp}px: horizontal overflow ${s.overflowX ? "YES" : "no"}; broken images ${s.brokenImages.length}; console errors ${s.consoleErrors.length}; visible text length ${s.textLength}`;
  };
  return `Page: ${url}\nMeasured: ${f("390")} | ${f("1280")}`;
}

export async function buildRequests({ root, limit, options = {}, dryRun = false, log = () => {} }) {
  const shotsDir = join(root, options.shots || SHOTS_DEFAULT);
  const manifestPath = join(shotsDir, "manifest.json");
  let requests;
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const entries = Object.entries(manifest.pages)
      .filter(([, v]) => v.shots["390"]?.ok && v.shots["1280"]?.ok)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    assertPublic(entries.map(([file]) => file));
    requests = entries.map(([file, v]) => ({
      id: v.slug,
      system: SYSTEM,
      user: [
        { text: pageFacts(v.url, v.shots) },
        { text: "Screenshot 1, phone 390px:" },
        { image: { path: v.shots["390"].file, mediaType: "image/png" } },
        { text: "Screenshot 2, desktop 1280px:" },
        { image: { path: v.shots["1280"].file, mediaType: "image/png" } },
      ],
      maxTokens: 700,
      expectedOutputTokens: 160,
      temperature: 0,
      meta: { file, url: v.url, shots: v.shots },
    }));
    log(
      `fleet-visual-qa: ${requests.length} pages with both screenshots (${Object.keys(manifest.pages).length - requests.length} skipped: not captured or failed to load)`,
    );
  } else if (dryRun) {
    const pages = listPages(root);
    log(
      `fleet-visual-qa: no screenshots yet; estimating ${pages.length} pages from nominal image sizes`,
    );
    requests = pages.map((p) => ({
      id: p.slug,
      system: SYSTEM,
      user: [
        {
          text: `Page: ${p.url}\nMeasured: 390px: horizontal overflow no; broken images 0; console errors 0; visible text length 0 | 1280px: same`,
        },
        { text: "Screenshot 1, phone 390px:" },
        { image: { path: null, mediaType: "image/png", tokens: NOMINAL_TOKENS[390] } },
        { text: "Screenshot 2, desktop 1280px:" },
        { image: { path: null, mediaType: "image/png", tokens: NOMINAL_TOKENS[1280] } },
      ],
      maxTokens: 700,
      expectedOutputTokens: 160,
      meta: { file: p.file, url: p.url, shots: {} },
    }));
  } else {
    throw new Error(
      `fleet-visual-qa: no screenshots at ${shotsDir}. Run: node tools/aws-credits/packs/fleet-visual-qa/capture-shots.mjs [--dist]`,
    );
  }
  return limit ? requests.slice(0, limit) : requests;
}
