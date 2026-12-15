// One HTML file that plays with no internet: the student copy, the player and its styles. Built in the browser.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const get = async (name) => {
  const r = await fetch(`/lp/assets/strategies/lesson/${name}`);
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  return r.text();
};
export function offlineHtml(student, { player, css, lang = "en" }) {
  // "<" never appears raw, so lesson text cannot close the script tag it sits in.
  const data = JSON.stringify(student).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="en" data-start="${lang === "es" ? "es" : "en"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">
<title>${esc(student.title.en)}</title>
<style>
body { margin: 0; background: #f7f4ec; color: #24323f; font: 1.0625rem/1.55 system-ui, sans-serif; }
main { max-width: 62rem; margin: 0 auto; padding: 1rem; }
#lang { font: inherit; min-height: 44px; padding: 0 1rem; background: #fff; color: #17324d; border: 1px solid #17324d; border-radius: 6px; }
${css}
</style>
</head>
<body>
<main>
<button type="button" id="lang"></button>
<div id="app"></div>
<noscript>This lesson needs JavaScript. Ask your teacher for the paper version.</noscript>
</main>
<script type="application/json" id="lesson">${data}</script>
<script>${player}</script>
</body>
</html>
`;
}
export async function makeOffline(student, lang) {
  const [player, css] = await Promise.all([get("offline.bundle.js"), get("player.css")]);
  return offlineHtml(student, { player, css, lang });
}
