// Idea Architect panel: a student's draft (written, or typed after speaking) shown as a structure they can see,
// turn and tour. Mounted next to Language Lens on Language Page practice sets, and next to the draft box in the
// Practice Lab. The blueprint list carries everything; the 3D view is an addition that waits for capable devices.
//
// Key Language Uses (WIDA): Argue (bridge), Explain (gears), Inform (tower), Narrate (trail). Language changes the
// outcome: a sentence with a reason raises a pillar, a linking word turns the gears, an ending lights the house.
// Nothing is scored, stored or sent; the draft is the host's (it already saves it on this device).
import { buildArchitecture, compareBuilds, summarize, tourStops } from "./architect-model.js";
import { archText } from "./architect-text.js";
import { createArchitectWorld, SCENE_TEXT } from "./architect-3d.js";
import { calmMotion, createStage, ensureWorldsCss, lowData, webglAvailable } from "./stage3d.js";

const PREF = "lp:worlds:3d";
const pref = {
  get() {
    try {
      return localStorage.getItem(PREF);
    } catch {
      return null;
    }
  },
  set(v) {
    try {
      localStorage.setItem(PREF, v);
    } catch {}
  },
};
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
let seq = 0;


/** A small flat picture of the structure for the poster (before the 3D opens, or when it cannot). Decorative. */
function posterSVG(layout) {
  const s = {
    bridge:
      '<rect x="8" y="34" width="22" height="34" rx="3" class="p-navy"/><rect x="130" y="34" width="22" height="34" rx="3" class="p-teal-deep"/><rect x="30" y="40" width="100" height="6" rx="2" class="p-amber-deep"/><rect x="52" y="46" width="8" height="22" class="p-teal"/><rect x="98" y="46" width="10" height="22" class="p-stone"/><rect x="2" y="66" width="156" height="8" rx="3" class="p-teal-light"/>',
    tower:
      '<rect x="50" y="62" width="60" height="10" rx="2" class="p-stone"/><rect x="58" y="48" width="44" height="13" rx="2" class="p-teal"/><rect x="58" y="34" width="44" height="13" rx="2" class="p-paper"/><rect x="58" y="20" width="44" height="13" rx="2" class="p-teal"/><path d="M54 20 L80 4 L106 20 Z" class="p-navy"/>',
    gears:
      '<circle cx="40" cy="40" r="22" class="p-amber-deep"/><circle cx="40" cy="40" r="6" class="p-navy"/><circle cx="78" cy="48" r="16" class="p-amber-deep"/><circle cx="78" cy="48" r="5" class="p-navy"/><circle cx="118" cy="38" r="20" class="p-stone"/><circle cx="148" cy="22" r="8" class="p-amber"/>',
    trail:
      '<path d="M4 72 Q60 70 80 50 T156 20" class="p-line"/><ellipse cx="18" cy="70" rx="9" ry="4" class="p-stone"/><ellipse cx="58" cy="62" rx="9" ry="4" class="p-stone"/><ellipse cx="88" cy="44" rx="9" ry="4" class="p-stone"/><rect x="132" y="8" width="20" height="16" class="p-paper"/><path d="M128 10 L142 0 L156 10 Z" class="p-coral"/>',
  }[layout];
  return `<svg class="lw-poster-art" viewBox="0 0 160 80" aria-hidden="true" focusable="false">${s}</svg>`;
}

/**
 * Mount the panel after `anchor` (an element already in the page) for the draft box `area`.
 * opts: { klu, glossary, lang() -> "en"|"es", speak(text) -> Promise|undefined }
 * Returns { refresh(), dispose() }.
 */
export function mountArchitect(
  anchor,
  area,
  { klu = "Inform", glossary = [], lang = () => "en", speak = null } = {},
) {
  ensureWorldsCss();
  const id = `lw-${++seq}`;
  const t = (k, v) => archText(k, lang(), v);
  let arch = buildArchitecture(area.value, { klu, glossary });
  const layout = arch.layout;
  const panel = document.createElement("section");
  panel.className = "lw-arch no-print";
  panel.dataset.layout = layout;
  panel.setAttribute("aria-labelledby", `${id}-h`);
  anchor.after(panel);

  let stage = null;
  let world = null;
  let opening = null;
  let last = summarize(arch);
  let tour = null;
  let readAloud = false;

  function frame() {
    panel.innerHTML = `<div class="lw-head"><p class="lw-eyebrow">${esc(t("eyebrow"))} <span class="lw-chip">${esc(arch.klu)}</span></p>
<h3 class="lw-title" id="${id}-h">${esc(t(`title.${layout}`))}</h3><p class="lw-lede">${esc(t("lede"))}</p></div>
<div class="lw-body"><div class="lw-viewport" data-lw-viewport><div class="lw-stage" data-lw-stage></div>
<div class="lw-poster" data-lw-poster>${posterSVG(layout)}<button type="button" class="lw-btn lw-btn--primary" data-lw-open>${esc(t("open3d"))}</button><p class="lw-note" data-lw-note aria-live="polite"></p></div></div>
<div class="lw-controls" data-lw-controls hidden><button type="button" class="lw-btn" data-lw-tour>${esc(t("tour"))}</button><button type="button" class="lw-btn lw-btn--ghost" data-lw-reset>${esc(t("reset"))}</button><button type="button" class="lw-btn lw-btn--ghost" data-lw-hide>${esc(t("hide3d"))}</button><p class="lw-keys" id="${id}-keys">${esc(t("keys"))}</p></div>
<div class="lw-tour" data-lw-tourbox hidden><p class="lw-tourline" data-lw-tourline aria-live="polite"></p><div class="lw-row"><button type="button" class="lw-btn lw-btn--primary" data-lw-next>${esc(t("tourNext"))}</button><button type="button" class="lw-btn lw-btn--ghost" data-lw-endtour>${esc(t("tourStop"))}</button><label class="lw-read"><input type="checkbox" data-lw-read${readAloud ? " checked" : ""}> <span>${esc(t("tourRead"))}</span></label></div></div>
<div class="lw-bp"><h4 class="lw-bp-title">${esc(t("blueprint"))}</h4><ul class="lw-blueprint" data-lw-blueprint></ul><p class="lw-since" data-lw-since aria-live="polite"></p>
<button type="button" class="lw-btn lw-tour-text" data-lw-tour>${esc(t("tour"))}</button></div></div>`;
    blueprint();
    poster();
  }
  const q = (sel) => panel.querySelector(sel);

  function blueprint() {
    const ul = q("[data-lw-blueprint]");
    if (!arch.sentences.length) {
      ul.innerHTML = `<li class="lw-part is-ghost"><span class="lw-dot" aria-hidden="true"></span><span>${esc(t("empty"))}</span></li>`;
      return;
    }
    ul.innerHTML = arch.parts
      .filter((p) => p.state !== "none")
      .map((p) => {
        const s = arch.sentences[p.sentences[0]];
        const line = t(`${layout}.${p.id}.${p.state}`, {
          n: p.count ?? 1,
          m: arch.possible ?? arch.sentences.length,
          q: s ? s.excerpt : "",
        });
        return `<li class="lw-part is-${p.state}" data-part="${p.id}" data-sentences="${p.sentences.join(" ")}"><span class="lw-dot" aria-hidden="true"></span><span>${esc(line)}</span></li>`;
      })
      .join("");
  }

  function since(before, after) {
    const changes = compareBuilds(before, after).filter((c) => c.id !== "sentences");
    const box = q("[data-lw-since]");
    if (!changes.length) return;
    const name = (cid) => t(layout === "trail" && cid === "stones" ? "n.stones.trail" : `n.${cid}`);
    box.textContent = `${t("since")} ${changes.map((c) => `${name(c.id)} ${c.delta > 0 ? "+" : "−"}${Math.abs(c.delta)}`).join(" · ")}`;
  }

  /* ---------- 3D on/off ---------- */
  function poster(note = "") {
    const open = q("[data-lw-open]");
    const n = q("[data-lw-note]");
    q("[data-lw-poster]").hidden = !!stage;
    q("[data-lw-controls]").hidden = !stage;
    panel.classList.toggle("has-3d", !!stage);
    if (!webglAvailable()) {
      open.hidden = true;
      n.textContent = t("no3d");
      return;
    }
    open.hidden = false;
    n.textContent = note || (lowData() ? t("lowdata") : "");
  }

  async function open3d() {
    if (stage || opening) return opening;
    q("[data-lw-note]").textContent = t("loading");
    q("[data-lw-open]").hidden = true;
    const host = q("[data-lw-stage]");
    opening = createStage(host, {
      label: t("label3d", { layout: t(`layout.${layout}`) }),
      onPick: ({ sentence }) => pick(sentence),
      onLost: () => close3d(t("no3d")),
      view: { dist: 18, pitch: layout === "trail" ? 0.7 : 0.45 },
    });
    const s = await opening;
    opening = null;
    if (!s) {
      poster(t("no3d"));
      return;
    }
    stage = s;
    stage.canvas.setAttribute("aria-describedby", `${id}-keys`);
    world = createArchitectWorld(stage, {
      say: (k) => SCENE_TEXT[k]?.[lang()] || SCENE_TEXT[k]?.en || k,
    });
    world.update(arch);
    poster();
  }
  function close3d(note) {
    world?.dispose();
    stage?.dispose();
    world = stage = null;
    q("[data-lw-stage]").replaceChildren();
    poster(note);
  }

  /* ---------- the tour: one sentence at a time, in reading order (a reverse outline) ---------- */
  function partName(pid) {
    return t(layout === "trail" && pid === "stones" ? "n.stones.trail" : `n.${pid}`);
  }
  function showStop() {
    const box = q("[data-lw-tourbox]");
    const line = q("[data-lw-tourline]");
    box.hidden = false;
    if (!tour.stops.length) {
      line.textContent = t("tourEmpty");
      q("[data-lw-next]").hidden = true;
      return;
    }
    if (tour.at >= tour.stops.length) {
      line.textContent = t("tourDone");
      q("[data-lw-next]").hidden = true;
      world?.highlight(-1);
      mark(-1);
      return;
    }
    q("[data-lw-next]").hidden = false;
    const stop = tour.stops[tour.at];
    const s = arch.sentences[stop.sentence];
    const name = partName(stop.part);
    line.textContent = `${t("tourStep", { n: tour.at + 1, m: tour.stops.length })} · ${name[0].toUpperCase()}${name.slice(1)}: “${s.text}”`;
    mark(stop.sentence);
    if (world && stage) {
      world.highlight(stop.sentence);
      const a = world.anchorOf(stop.sentence);
      if (a) stage.focus(a, 11);
    }
    if (readAloud && speak) speak(s.text);
  }
  function mark(sentence) {
    for (const li of panel.querySelectorAll(".lw-part"))
      li.classList.toggle(
        "is-current",
        sentence >= 0 && li.dataset.sentences?.split(" ").includes(String(sentence)),
      );
  }
  function startTour() {
    tour = { stops: tourStops(arch), at: 0 };
    showStop();
    q("[data-lw-next]").focus();
  }
  function endTour() {
    tour = null;
    q("[data-lw-tourbox]").hidden = true;
    world?.highlight(-1);
    mark(-1);
    stage?.resetView();
  }
  function pick(sentence) {
    const s = arch.sentences[sentence];
    if (!s) return;
    q("[data-lw-tourbox]").hidden = false;
    q("[data-lw-next]").hidden = true;
    q("[data-lw-tourline]").textContent = `${t("picked", { n: sentence + 1 })} “${s.text}”`;
    world?.highlight(sentence);
    mark(sentence);
  }

  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.matches("[data-lw-open]")) {
      pref.set("on");
      open3d();
    } else if (b.matches("[data-lw-hide]")) {
      pref.set("off");
      endTour();
      close3d();
      q("[data-lw-open]").focus();
    } else if (b.matches("[data-lw-reset]")) stage?.resetView();
    else if (b.matches("[data-lw-tour]")) startTour();
    else if (b.matches("[data-lw-next]")) {
      tour.at++;
      showStop();
    } else if (b.matches("[data-lw-endtour]")) endTour();
  });
  panel.addEventListener("change", (e) => {
    if (e.target.matches("[data-lw-read]")) readAloud = e.target.checked;
  });

  /* ---------- follow the draft ---------- */
  let timer = 0;
  function refresh() {
    const next = buildArchitecture(area.value, { klu, glossary });
    const now = summarize(next);
    arch = next;
    blueprint();
    since(last, now);
    last = now;
    world?.update(arch);
    if (tour) endTour();
  }
  const onInput = () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 350);
  };
  area.addEventListener("input", onInput);
  const onLang = () => {
    const wasOpen = !!stage;
    close3d();
    frame();
    if (wasOpen) open3d();
  };
  document.addEventListener("lp:lang", onLang);

  frame();
  // Open the 3D view by itself only on a device that can draw it, when the student has not turned it off or asked
  // for low data, and only once the panel scrolls into view (so it never slows the page's first paint).
  let io = null;
  if (webglAvailable() && pref.get() !== "off" && !lowData()) {
    io = new IntersectionObserver(
      (entries) => {
        if (entries.some((x) => x.isIntersecting)) {
          io.disconnect();
          io = null;
          open3d();
        }
      },
      { rootMargin: "120px" },
    );
    io.observe(panel);
  }

  return {
    refresh,
    get calm() {
      return calmMotion();
    },
    dispose() {
      io?.disconnect();
      clearTimeout(timer);
      area.removeEventListener("input", onInput);
      document.removeEventListener("lp:lang", onLang);
      close3d();
      panel.remove();
    },
  };
}
