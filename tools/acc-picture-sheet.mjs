#!/usr/bin/env node
// Contact sheet of every scene and card in the picture library: node tools/acc-picture-sheet.mjs <out.png>
// Used to review the art by eye; also fails if any picture throws while drawing.
import { chromium } from "playwright";
import { serveAccess } from "./lib/access-serve.mjs";

const out = process.argv[2] || "picture-sheet.png";
const { server, base } = await serveAccess();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route("**/__sheet.html", (r) =>
  r.fulfill({
    contentType: "text/html",
    body: `<!doctype html><meta charset=utf-8><style>body{font:12px system-ui;margin:12px;background:#fff}.g{display:flex;flex-wrap:wrap;gap:10px}.g figure{margin:0;width:260px}.g.c figure{width:170px}svg{width:100%;height:auto;border:1px solid #ccc;display:block}</style><div id=s class=g></div><div id=c class="g c"></div><script type=module>
import { SCENES, CARDS, sceneElement, cardElement } from "/access-practice-lab/src/acc/picture/scenes.js";
for (const id of Object.keys(SCENES)) { const f=document.createElement("figure"); f.append(sceneElement(document,id)); f.insertAdjacentHTML("beforeend","<figcaption>"+id+"</figcaption>"); s.append(f); }
for (const id of Object.keys(CARDS)) { const f=document.createElement("figure"); f.append(cardElement(document,id)); f.insertAdjacentHTML("beforeend","<figcaption>"+id+"</figcaption>"); c.append(f); }
document.body.dataset.done=1;</script>`,
  }),
);
await page.goto(`${base}/__sheet.html`);
await page.waitForSelector("body[data-done]");
await page.screenshot({ path: out, fullPage: true });
await browser.close();
server.close();
if (errors.length) {
  console.error(errors);
  process.exit(1);
}
console.log("wrote", out);
