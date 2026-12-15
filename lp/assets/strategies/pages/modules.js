// Learning modules index (/strategies/modules/): ticks on completed modules, progress per pathway (n of m) and a
// "continue where you left off" link, all from store.state.modules on this device.
import { BASE, L, esc, fail, live, loadReference, mount, store, t } from "../ui.js";

const el = mount("modules");
let ref;

const prog = (id) => store.state.modules?.[id] || {};
const done = (id) => Boolean(prog(id).completed);
const touched = (m) => [m.started, m.quiz?.date].filter(Boolean).sort().at(-1) || "";

/** The module to continue: the most recently touched one that is started but not complete. */
function continueTarget() {
  const open = Object.entries(store.state.modules || {})
    .filter(([id, m]) => m && !m.completed && ref.modules.some((x) => x.id === id))
    .sort((a, b) => touched(b[1]).localeCompare(touched(a[1])));
  if (open.length) return { id: open[0][0], key: "ss.fam.mod.continue" };
  for (const p of ref.pathways) {
    const next = p.modules.find((id) => !done(id));
    if (next && p.modules.some(done)) return { id: next, key: "ss.fam.mod.next", path: p };
  }
  const first = ref.pathways[0]?.modules[0];
  return first && !done(first)
    ? { id: first, key: "ss.fam.mod.start", path: ref.pathways[0] }
    : null;
}

function render() {
  if (!ref) return;
  for (const s of document.querySelectorAll("[data-ss-done]")) {
    s.hidden = !done(s.dataset.ssDone);
    if (s.textContent.trim() === "✓" || s.dataset.ssFamTick) {
      s.dataset.ssFamTick = "1";
      s.innerHTML = `✓ <span class="visually-hidden">${esc(t("ss.mod.done"))}</span>`;
    }
  }
  for (const card of document.querySelectorAll("[data-ss-path]")) {
    const p = ref.pathways.find((x) => x.id === card.dataset.ssPath);
    if (!p) continue;
    const n = p.modules.filter(done).length;
    let box = card.querySelector("[data-ss-fam-prog]");
    if (!box) {
      box = document.createElement("div");
      box.setAttribute("data-ss-fam-prog", "");
      box.className = "ss-fam-prog";
      card.querySelector("ol")?.before(box);
    }
    box.innerHTML = `<p>${esc(t("ss.fam.mod.pathProg", { n, m: p.modules.length }))}</p><progress max="${p.modules.length}" value="${n}" aria-hidden="true"></progress>`;
  }
  const total = ref.modules.length;
  const complete = ref.modules.filter((m) => done(m.id)).length;
  const next = continueTarget();
  const mod = next && ref.modules.find((m) => m.id === next.id);
  el.innerHTML = `<section class="card ss-fam-continue" aria-labelledby="ss-mod-cont-h"><h2 id="ss-mod-cont-h">${esc(t("ss.fam.mod.yours"))}</h2>
<p>${esc(t("ss.fam.mod.total", { n: complete, m: total }))}</p>
${mod ? `<p><a class="btn" href="${BASE}modules/${esc(mod.id)}/">${esc(t(next.key, { title: L(mod.title) }))}</a>${next.path ? ` <span class="muted">${esc(t("ss.fam.mod.inPath", { path: L(next.path.title) }))}</span>` : ""}</p>` : `<p>${esc(t(complete === total ? "ss.fam.mod.allDone" : "ss.fam.mod.pickAny"))}</p>`}
<p class="muted">${esc(t("ss.fam.mod.local"))}</p></section>`;
}

loadReference()
  .then((r) => {
    ref = r;
    const note = document.querySelector(".ss-wrap > .note");
    if (note && el) note.after(el); // the summary reads best at the top, before the pathways
    live(render);
    render();
  })
  .catch((e) => fail(el, e));
