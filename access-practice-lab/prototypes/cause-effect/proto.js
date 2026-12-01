// Cause-and-effect prototype (Grade 3 ELA Unit 4, Explain). Behind a flag; not linked from anywhere; not for students.
// 2D: real DOM text and cards; the only motion is the change it teaches (cause appears, then effect, then effect on people).
// 3D: lazy-loaded only when the user asks; falls back to a static picture without WebGL, on context loss, or on a slow device.
const FLAG = "cause-effect";
const q = (s) => document.querySelector(s);
const safe = (fn, d) => { try { return fn(); } catch { return d; } };
const flagOn = new URLSearchParams(location.search).get("proto") === FLAG || safe(() => localStorage.getItem("lp.proto") === FLAG, false);
let data;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let lang = safe(() => localStorage.getItem("lp.proto.lang"), null) || "en";
if (!["en", "es", "both"].includes(lang)) lang = "en";
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const ui = (k) => (lang === "es" ? data.ui.es[k] : data.ui.en[k]);

let render3d = () => {};

async function main() {
  data = await fetch("data.json").then((r) => r.json());
  if (!flagOn) {
    const off = q("#off");
    off.hidden = false;
    off.textContent = data.ui.en.flagOff;
  } else {
    q("#app").hidden = false;
    init();
  }
}
main();

function pair(obj, tag = "span") {
  const mk = (l, cls) => { const e = document.createElement(tag); e.lang = l; if (cls) e.className = cls; e.textContent = obj[l]; return e; };
  const frag = document.createDocumentFragment();
  if (lang !== "es") frag.append(mk("en"));
  if (lang === "both") frag.append(document.createElement("br"));
  if (lang !== "en") frag.append(mk("es", lang === "both" ? "es" : ""));
  return frag;
}

function init() {
  const steps = data.diagram;
  const chain = q("#chain");
  let step = reduce.matches ? steps.length - 1 : -1; // -1: nothing shown yet
  let playing = false;
  let timer = null;
  let anims = [];

  const render = () => {
    document.documentElement.lang = lang === "es" ? "es" : "en";
    for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = ui(el.dataset.i18n);
    q("#play").textContent = playing ? ui("pause") : ui("play");
    for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    // sentence with the active chunk marked
    const s = q("#sentence");
    s.replaceChildren();
    for (const l of lang === "both" ? ["en", "es"] : [lang]) {
      const p = document.createElement("span");
      p.lang = l;
      if (l === "es") p.className = "es";
      const parts = [steps[0], steps[1], steps[2]].map((st, i) => {
        const m = document.createElement("mark");
        const lead = i === 0 ? st.lead[l] + " " : i === 2 ? st.link[l] + " " : "";
        m.textContent = lead + (i === 0 && l === "en" ? st.text[l] : st.text[l]) + (i === 0 ? "," : ".") + " ";
        m.className = i <= step ? "on" : "";
        return m;
      });
      p.append(...parts);
      if (lang === "both") { const d = document.createElement("div"); d.append(p); s.append(d); } else s.append(p);
    }
    chain.replaceChildren(...steps.map((st, i) => {
      const li = document.createElement("li");
      li.className = "card" + (i <= step ? " shown" : "") + (i === step ? " active" : "");
      li.dataset.id = st.id;
      li.innerHTML = `<svg aria-hidden="true" focusable="false"><use href="#i-${st.icon}"/></svg><div><span class="role"></span><span class="lead"></span><div class="txt"></div></div>`;
      li.querySelector(".role").append(pair(st.role));
      const lead = st.lead || st.link;
      if (lead) li.querySelector(".lead").append(pair(lead));
      const t = li.querySelector(".txt");
      t.append(pair({ en: cap(st.text.en), es: cap(st.text.es) }, "div"));
      return li;
    }));
    q("#back").disabled = step <= 0;
    q("#next").disabled = step >= steps.length - 1;
    const st = steps[Math.max(step, 0)];
    q("#status").textContent = step < 0 ? "" : `${fill(ui("stepOf"), { n: step + 1, t: steps.length })}. ${st.role[lang === "es" ? "es" : "en"]}: ${cap(st.text[lang === "es" ? "es" : "en"])}`;
    const note = q("#motion-note");
    note.hidden = !reduce.matches;
    note.textContent = ui("motionOff");
    q("#play").hidden = reduce.matches;
  };

  const enter = (i) => {
    const el = chain.children[i];
    if (!el || reduce.matches || !el.animate) return;
    anims.push(el.animate([{ opacity: 0.35, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "ease-out" }));
  };
  const go = (n) => { step = Math.max(-1, Math.min(steps.length - 1, n)); render(); if (step >= 0) enter(step); };
  const stop = () => { playing = false; clearTimeout(timer); anims.forEach((a) => a.pause?.()); render(); };
  const tick = () => {
    if (!playing) return;
    if (step >= steps.length - 1) { playing = false; render(); return; }
    go(step + 1);
    timer = setTimeout(tick, 2200);
  };
  q("#play").addEventListener("click", () => {
    if (playing) return stop();
    anims.forEach((a) => a.play?.());
    if (step >= steps.length - 1) go(-1);
    playing = true; render(); timer = setTimeout(tick, 300);
  });
  q("#next").addEventListener("click", () => { stop(); go(step + 1); });
  q("#back").addEventListener("click", () => { stop(); go(step - 1); });
  q("#restart").addEventListener("click", () => { stop(); anims = []; go(reduce.matches ? steps.length - 1 : -1); });
  for (const b of document.querySelectorAll("[data-lang]")) b.addEventListener("click", () => { lang = b.dataset.lang; safe(() => localStorage.setItem("lp.proto.lang", lang)); render(); render3d(); });
  reduce.addEventListener?.("change", () => { stop(); go(reduce.matches ? steps.length - 1 : step); });
  render();

  // ---- 3D (lazy; own step controls so the two views never fight) ----
  const host3d = q("#host3d");
  let scene = null, picture = false, step3 = 0, timer3 = null;
  const l2 = () => (lang === "es" ? "es" : "en");
  const status3d = () => {
    const s = data.scene[step3];
    q("#status3d").textContent = `${fill(ui("stepOf"), { n: step3 + 1, t: data.scene.length })}. ${s.role[l2()]}: ${s.text[l2()]}`;
    q("#back3d").disabled = step3 <= 0;
    q("#next3d").disabled = step3 >= data.scene.length - 1;
  };
  const paintStatic = () => {
    const label = data.scene.map((s) => s.text.en).join(" ");
    q("#static3d").innerHTML = `<svg viewBox="0 0 600 220" role="img" aria-label="${label}"><g fill="none" stroke="currentColor" stroke-width="3" color="var(--acc)"><path d="M20 90l140 60"/><circle cx="48" cy="72" r="16"/><path d="M175 150h50l-8 24h-34z"/><path d="M235 130q10-30 25-8M245 118q30-30 45-5"/><rect x="380" y="40" width="190" height="130" rx="6"/><path d="M420 175l-20 35M530 175l20 35"/></g><g><circle cx="420" cy="90" r="16" fill="#e0457b"/><circle cx="470" cy="120" r="20" fill="#3b82c4"/><circle cx="520" cy="80" r="14" fill="#f2b632"/></g></svg>`;
  };
  const showPicture = (why) => {
    picture = true;
    clearTimeout(timer3);
    q("#stage3d").hidden = true; q("#static3d").hidden = false; q("#reset3d").hidden = true;
    q("#toggle3d").textContent = ui("show3d");
    paintStatic(); status3d();
    if (why) q("#note3d").textContent = why;
  };
  const showScene = () => {
    picture = false;
    q("#static3d").hidden = true; q("#stage3d").hidden = false; q("#reset3d").hidden = false;
    q("#toggle3d").textContent = ui("showPicture"); q("#note3d").textContent = "";
    scene?.setStep(step3, { animate: false });
  };
  const go3 = (n, animate = true) => { step3 = Math.max(0, Math.min(data.scene.length - 1, n)); scene?.setStep(step3, { animate: animate && !reduce.matches && !picture }); status3d(); };
  q("#open3d").addEventListener("click", async () => {
    host3d.hidden = false; q("#open3d").hidden = true;
    const stage = q("#stage3d");
    stage.setAttribute("aria-label", ui("view3d"));
    try {
      const mod = await import("./scene3d.js");
      scene = await mod.mount(stage, { reduce: reduce.matches, onSlow: () => showPicture(ui("slow")), onLost: () => showPicture(ui("slow")) });
      status3d();
    } catch {
      showPicture(ui("slow"));
    }
  });
  q("#back3d").addEventListener("click", () => { clearTimeout(timer3); go3(step3 - 1); });
  q("#next3d").addEventListener("click", () => { clearTimeout(timer3); go3(step3 + 1); });
  q("#play3d").addEventListener("click", () => {
    clearTimeout(timer3);
    if (reduce.matches) return;
    go3(0);
    const run = () => { if (step3 < data.scene.length - 1) { go3(step3 + 1); timer3 = setTimeout(run, 2600); } };
    timer3 = setTimeout(run, 2600);
  });
  q("#stop3d").addEventListener("click", () => { clearTimeout(timer3); scene?.freeze?.(); });
  q("#reset3d").addEventListener("click", () => scene?.resetView());
  q("#toggle3d").addEventListener("click", () => (picture ? showScene() : showPicture("")));
  render3d = () => { if (host3d.hidden) return; for (const el of host3d.querySelectorAll("[data-i18n]")) el.textContent = ui(el.dataset.i18n); q("#toggle3d").textContent = picture ? ui("show3d") : ui("showPicture"); status3d(); };
}
