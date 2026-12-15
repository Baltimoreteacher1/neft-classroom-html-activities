// Kindergarten practice in the format of WIDA ACCESS for Kindergarten (redesigned 2025–26): one-to-one with a
// grown-up. A story is read aloud; Listening and Speaking run together in rounds (the child points; the child
// answers aloud and the grown-up marks Meets or Approaches against an EXPECT box); then Writing (drawing warm-up,
// name, word-level and connected-word sets, one extended task scored 0–6) and Reading (pointing). Stopping
// points after each round or set end a domain at the child's limit. Content: content/wida/K/kinder.json.
import { BASE, esc, html, icon, raw, toHtml } from "../util.js";
import { canSpeak } from "../speech.js";
import { playLines, stopAudio } from "./audio.js";
import { estimateLevel } from "./engine.js";
import { loadRecord, saveRecord } from "./store.js";

const K = { root: null, form: null, rec: null, I: null };
const T = (en, es) => K.I.T(en, es);
const st = () => (K.rec.domains.kinder ||= { step: "start", ls: {}, w: {}, r: {}, stopped: {} });
const save = () => saveRecord(K.rec);

function pic(p, cls = "") {
  if (!p) return "";
  if (p.svg)
    return html`<img
      class="wk-pic ${cls}"
      src="${BASE}/${p.svg}"
      alt="${p.alt || ""}"
      width="640"
      height="400"
    />`;
  return html`<div class="wk-pic wk-pic-emoji ${cls}" ${raw(p.alt ? `role="img" aria-label="${esc(p.alt)}"` : `aria-hidden="true"`)}>
    ${(p.emoji || []).join(" ")}
  </div>`;
}

const sayBox = (text, extra = "") =>
  html`<div class="wk-say">
    <span class="wk-say-tag">${T("Say", "Diga")}</span>
    <p>${text}</p>
    <button type="button" class="btn btn-small" data-k-read="${text}">
      ${icon("volume")} ${T("Read it for me", "Léalo por mí")}</button
    >${extra}
  </div>`;

// ---------- flat plan of steps ----------
function plan() {
  const f = K.form;
  const steps = ["start"];
  f.story.pages.forEach((_, i) => steps.push(`story:${i}`));
  steps.push("ls-model");
  f.listenSpeak.rounds.forEach((r, ri) => {
    r.listening.forEach((_, i) => steps.push(`ls:${ri}:L${i}`));
    r.speaking.forEach((_, i) => steps.push(`ls:${ri}:S${i}`));
    steps.push(`ls-check:${ri}`);
  });
  steps.push("w-warmup", "w-name");
  f.writing.sets.forEach((s, si) => {
    s.items.forEach((_, i) => steps.push(`w:${si}:${i}`));
    steps.push(`w-check:${si}`);
  });
  steps.push("w-ext", "r-model");
  f.reading.sets.forEach((s, si) => {
    s.items.forEach((_, i) => steps.push(`r:${si}:${i}`));
    steps.push(`r-check:${si}`);
  });
  steps.push("done");
  return steps;
}
const domainOf = (step) =>
  step.startsWith("ls") ? "ls" : step.startsWith("w") ? "w" : step.startsWith("r") ? "r" : "";

function next(step) {
  const steps = plan();
  let i = steps.indexOf(step) + 1;
  // Skip the rest of a stopped domain.
  while (
    i < steps.length &&
    domainOf(steps[i]) &&
    st().stopped[domainOf(steps[i])] &&
    !steps[i].endsWith("-model") &&
    steps[i] !== "w-ext"
  )
    i += 1;
  if (steps[i] === "w-ext" && st().stopped.w) i += 1;
  return steps[i] || "done";
}
function prev(step) {
  const steps = plan();
  return steps[Math.max(0, steps.indexOf(step) - 1)];
}

// ---------- screens ----------
function frame(body, { back = true, nextLabel = null, nextEnabled = true, progress = 0 } = {}) {
  return html`<div class="wk-app">
    <header class="wk-bar">
      <strong>${K.form.title}</strong>
      <span
        class="wk-progress"
        role="progressbar"
        aria-label="${K.I.S("Practice progress", "Progreso de la práctica")}"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow="${progress}"
        ><span style="width:${progress}%"></span
      ></span>
      <a class="wt-exit" href="${BASE}/wida-tests?cluster=K" aria-label="${K.I.S("Save and exit", "Guardar y salir")}"
        >${icon("save")}<span>${T("Save and exit", "Guardar y salir")}</span></a
      >
    </header>
    <main class="wk-stage">${body}</main>
    <footer class="wk-nav">
      ${back ? html`<button type="button" class="btn" data-k-back>${icon("arrow-left")} ${T("Back", "Atrás")}</button>` : html`<span></span>`}
      <button
        type="button"
        class="btn btn-primary"
        data-k-next
        ${raw(nextEnabled ? "" : "disabled")}
      >
        ${nextLabel || T("Next", "Siguiente")} ${icon("arrow-right")}
      </button>
    </footer>
  </div>`;
}

function pointItem(item, store, { reading = false } = {}) {
  const chosen = store[item.id];
  return html`${pic(item.picture, "is-medium")} ${sayBox(item.say)}
    <fieldset class="wk-choices ${reading ? "is-words" : ""}">
      <legend>${T("Tap what the child points to", "Toque lo que el niño señala")}</legend>
      ${item.options.map(
        (o) =>
          html`<label class="wk-choice"
            ><input
              type="radio"
              name="k-${item.id}"
              value="${o.id}"
              data-k-pick="${item.id}"
              ${raw(chosen === o.id ? "checked" : "")}
            />
            ${o.svg ? html`<img src="${BASE}/${o.svg}" alt="" />` : o.emoji ? html`<span class="wk-emoji" aria-hidden="true">${o.emoji}</span>` : ""}
            <span class="${reading ? "wk-word" : "wk-label"}">${o.text}</span></label
          >`,
      )}
    </fieldset>`;
}

function markButtons(id, current, kinds = ["meets", "approaches", "none"]) {
  const label = {
    meets: ["Meets", "Cumple"],
    approaches: ["Approaches", "Se acerca"],
    none: ["No response", "Sin respuesta"],
  };
  return html`<div
    class="wk-marks"
    role="group"
    aria-label="${K.I.S("Mark the answer", "Marque la respuesta")}"
  >
    ${kinds.map((k) => html`<button type="button" class="wk-mark is-${k}" data-k-mark="${id}" data-v="${k}" aria-pressed="${current === k}">${T(...label[k])}</button>`)}
  </div>`;
}

function checkScreen(domain, set, results, label) {
  const right = results.filter(Boolean).length;
  const stop = right < set.stopIfFewerThan;
  st().stopped[domain] = stop;
  save();
  return html`<section class="wk-check">
    <h2 tabindex="-1">${T("Stopping point", "Punto de parada")}</h2>
    <p class="wk-tally">
      ${T(`${right} of ${results.length} correct in this ${label}.`, `${right} de ${results.length} correctas en esta parte.`)}
    </p>
    <p class="${stop ? "wk-stop" : "wk-go"}">
      ${stop ? T("Stop this part here. That is the child's limit for today, and that is fine. Go on to the next part.", "Detenga esta parte aquí. Es el límite del niño por hoy, y está bien. Siga con la siguiente parte.") : T("Keep going.", "Siga adelante.")}
    </p>
  </section>`;
}

function render(step) {
  stopAudio();
  const f = K.form;
  const s = st();
  s.step = step;
  save();
  const steps = plan();
  const progress = Math.round((steps.indexOf(step) / (steps.length - 1)) * 100);
  let body;
  let opts = { progress };
  const [kind, a, b] = step.split(":");
  if (step === "start") {
    body = html`<section class="wk-intro">
      <h1 tabindex="-1">${T("Kindergarten practice", "Práctica de kínder")}</h1>
      <p>
        ${T("Sit next to the child. You read each blue Say box out loud (or press Read it for me), then tap what the child does. The child points, talks, writes on paper and reads.", "Siéntese al lado del niño. Lea en voz alta cada recuadro azul Diga (o presione Léalo por mí) y luego toque lo que hace el niño. El niño señala, habla, escribe en papel y lee.")}
      </p>
      <ol>
        <li>${T("Story", "Cuento")}: ${f.story.title}</li>
        <li>${T("Listening and Speaking", "Comprensión auditiva y expresión oral")}</li>
        <li>${T("Writing (print the page first)", "Escritura (imprima la hoja primero)")}</li>
        <li>${T("Reading", "Lectura")}</li>
      </ol>
      <p class="wk-note">
        ${T("About 45 minutes. Stop points tell you when to end a part. You can stop and come back later.", "Unos 45 minutos. Los puntos de parada le indican cuándo terminar una parte. Puede parar y volver más tarde.")}
      </p>
      <a class="btn" href="#" data-k-print
        >${icon("print")} ${T("Print the Writing page", "Imprimir la hoja de escritura")}</a
      >
    </section>`;
    opts.back = false;
  } else if (kind === "story") {
    const p = f.story.pages[Number(a)];
    body = html`<section class="wk-story">
      <p class="wk-kicker">${f.story.title} · ${Number(a) + 1} / ${f.story.pages.length}</p>
      ${pic(p.picture, "is-large")}${sayBox(p.text)}
    </section>`;
  } else if (step === "ls-model") {
    const m = f.listenSpeak.model;
    body = html`<section>
      <p class="wk-kicker">
        ${T("Practice together (not scored)", "Practiquen juntos (no cuenta)")}
      </p>
      ${pointItem({ id: "K-model", ...m }, s.ls)}
      <p class="wk-note">
        ${T("Show the child how to point. You may show it again.", "Muestre al niño cómo señalar. Puede mostrarlo otra vez.")}
      </p>
    </section>`;
  } else if (kind === "ls") {
    const round = f.listenSpeak.rounds[Number(a)];
    const isL = b.startsWith("L");
    const item = (isL ? round.listening : round.speaking)[Number(b.slice(1))];
    body = isL
      ? html`<section>
          <p class="wk-kicker">
            ${T(`Listening · round ${Number(a) + 1}`, `Comprensión auditiva · ronda ${Number(a) + 1}`)}
          </p>
          ${pointItem(item, s.ls)}
        </section>`
      : html`<section>
          <p class="wk-kicker">
            ${T(`Speaking · round ${Number(a) + 1}`, `Expresión oral · ronda ${Number(a) + 1}`)}
          </p>
          ${pic(item.picture, "is-medium")}${sayBox(item.say)}
          <div class="wk-expect">
            <strong>EXPECT</strong>
            <p>${item.expect}</p>
          </div>
          <details class="wk-examples">
            <summary>${T("Sample answers", "Respuestas de ejemplo")}</summary>
            <p><strong>${T("Meets:", "Cumple:")}</strong> ${item.exemplars.meets}</p>
            <p><strong>${T("Approaches:", "Se acerca:")}</strong> ${item.exemplars.approaches}</p>
          </details>
          ${markButtons(item.id, s.ls[item.id])}
        </section>`;
    opts.nextEnabled = s.ls[item.id] != null;
  } else if (kind === "ls-check") {
    const r = f.listenSpeak.rounds[Number(a)];
    const res = [
      ...r.listening.map((it) => s.ls[it.id] === it.answer),
      ...r.speaking.map((it) => s.ls[it.id] === "meets"),
    ];
    body = checkScreen("ls", r, res, K.I.S("round", "ronda"));
  } else if (step === "w-warmup" || step === "w-name") {
    const w = f.writing[step === "w-warmup" ? "warmup" : "name"];
    body = html`<section>
      <p class="wk-kicker">
        ${T("Writing", "Escritura")} ·
        ${step === "w-warmup" ? T("warm-up (not scored)", "calentamiento (no cuenta)") : T("name", "nombre")}
      </p>
      ${sayBox(w.say)}
      <p class="wk-note">
        ${T("The child uses the printed Writing page and a pencil.", "El niño usa la hoja de escritura impresa y un lápiz.")}
      </p>
    </section>`;
  } else if (kind === "w") {
    const set = f.writing.sets[Number(a)];
    const item = set.items[Number(b)];
    body = html`<section>
      <p class="wk-kicker">
        ${T(`Writing · level ${set.level} set`, `Escritura · grupo de nivel ${set.level}`)}
      </p>
      ${pic(item.picture, "is-medium")}${sayBox(item.prompt || item.say)}
      <div class="wk-expect">
        <strong>EXPECT</strong>
        <p>${item.expect}</p>
      </div>
      ${markButtons(item.id, s.w[item.id], ["meets", "approaches", "none"])}
    </section>`;
    opts.nextEnabled = s.w[item.id] != null;
  } else if (kind === "w-check") {
    const set = f.writing.sets[Number(a)];
    body = checkScreen(
      "w",
      set,
      set.items.map((it) => s.w[it.id] === "meets"),
      K.I.S("set", "grupo"),
    );
  } else if (step === "w-ext") {
    const e = f.writing.extended;
    body = html`<section>
      <p class="wk-kicker">${T("Writing · tell more", "Escritura · cuenta más")}</p>
      ${pic(e.picture, "is-medium")}${sayBox(e.say)}
      <p class="wk-starter"><strong>${T("Starter:", "Inicio:")}</strong> ${e.starter}</p>
      <p class="wk-bank">${e.wordBank.map((w) => html`<span>${w}</span>`)}</p>
      <p class="wk-note">
        ${T("When the child finishes, ask them to read their writing to you, and write down what they say.", "Cuando el niño termine, pídale que le lea lo que escribió y anote lo que dice.")}
      </p>
      <details class="wk-examples">
        <summary>${T("Sample answers by level", "Respuestas de ejemplo por nivel")}</summary>
        ${Object.entries(e.anchors).map(([lv, t]) => html`<p><strong>${T(`Level ${lv}:`, `Nivel ${lv}:`)}</strong> ${t}</p>`)}
      </details>
      <fieldset class="wk-score">
        <legend>
          ${T("Score 0–6 (the writing rubric: 0 = drawing, scribble, letters or only the name)", "Puntaje 0–6 (rúbrica de escritura: 0 = dibujo, garabato, letras o solo el nombre)")}
        </legend>
        ${[0, 1, 2, 3, 4, 5, 6].map((n) => html`<label><input type="radio" name="k-ext" value="${n}" data-k-ext ${raw(String(s.w.ext) === String(n) ? "checked" : "")} /> ${n}</label>`)}
      </fieldset>
    </section>`;
    opts.nextEnabled = s.w.ext != null;
  } else if (step === "r-model") {
    body = html`<section>
      <p class="wk-kicker">
        ${T("Reading · practice together (not scored)", "Lectura · practiquen juntos (no cuenta)")}
      </p>
      ${pointItem(f.reading.model, s.r, { reading: true })}
    </section>`;
  } else if (kind === "r") {
    const set = f.reading.sets[Number(a)];
    const item = set.items[Number(b)];
    body = html`<section>
      <p class="wk-kicker">
        ${T(`Reading · set ${Number(a) + 1}`, `Lectura · grupo ${Number(a) + 1}`)}
      </p>
      ${pointItem(item, s.r, { reading: true })}
    </section>`;
    opts.nextEnabled = s.r[item.id] != null;
  } else if (kind === "r-check") {
    const set = f.reading.sets[Number(a)];
    body = checkScreen(
      "r",
      set,
      set.items.map((it) => s.r[it.id] === it.answer),
      K.I.S("set", "grupo"),
    );
  } else {
    body = summary();
    opts = { back: true, nextLabel: T("Test menu", "Menú de pruebas"), progress: 100 };
  }
  K.root.innerHTML = toHtml(frame(body, opts));
  K.root.querySelector("h1, h2, .wk-kicker")?.setAttribute("tabindex", "-1");
  K.root.querySelector("h1, h2, .wk-kicker")?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

export function kinderLevels(form, s) {
  const pts = (items, store, ok) =>
    items
      .filter((it) => store[it.id] != null)
      .map((it) => ({ level: it.targetLevel, right: ok(it) }));
  const L = form.listenSpeak.rounds.flatMap((r) =>
    pts(r.listening, s.ls, (it) => s.ls[it.id] === it.answer),
  );
  const Sp = form.listenSpeak.rounds.flatMap((r) =>
    pts(r.speaking, s.ls, (it) => s.ls[it.id] === "meets"),
  );
  const R = form.reading.sets.flatMap((st2) =>
    pts(st2.items, s.r, (it) => s.r[it.id] === it.answer),
  );
  const W = form.writing.sets.flatMap((set) =>
    set.items
      .filter((it) => s.w[it.id] != null)
      .map((it) => ({ level: set.level, right: s.w[it.id] === "meets" })),
  );
  if (s.w.ext != null) W.push({ level: 3, right: s.w.ext >= 3 }, { level: 4, right: s.w.ext >= 4 });
  // 2025–26 K score ceilings: Listening 6.0, Reading 5.0, Speaking 6.0, Writing 4.5.
  const cap = (v, c) => (v == null ? null : Math.min(c, v));
  return {
    listening: cap(estimateLevel(L), 6),
    speaking: cap(estimateLevel(Sp), 6),
    reading: cap(estimateLevel(R), 5),
    writing: cap(estimateLevel(W), 4.5),
  };
}

function summary() {
  const lv = kinderLevels(K.form, st());
  const row = (en, es, v) =>
    html`<li><span>${T(en, es)}</span><strong>${v == null ? "—" : v.toFixed(1)}</strong></li>`;
  return html`<section class="wk-intro">
    <h2 tabindex="-1">${T("All done! Great work.", "¡Terminamos! Muy buen trabajo.")}</h2>
    <p>
      ${T("Practice levels on the ACCESS 1.0–6.0 scale. They are a rough guide from one short practice, not a score.", "Niveles de práctica en la escala de ACCESS de 1.0 a 6.0. Son una guía aproximada de una práctica corta, no un puntaje.")}
    </p>
    <ul class="wk-levels">
      ${row("Listening", "Comprensión auditiva", lv.listening)}${row("Speaking", "Expresión oral", lv.speaking)}${row("Writing", "Escritura", lv.writing)}${row("Reading", "Lectura", lv.reading)}
    </ul>
    <button type="button" class="btn btn-small" data-k-restart>
      ${T("Start over", "Empezar de nuevo")}
    </button>
  </section>`;
}

function printWritingPage() {
  const f = K.form;
  const w = window.open("", "_blank");
  if (!w) return;
  const items = f.writing.sets.flatMap((s) => s.items);
  const lines = (n) =>
    Array.from(
      { length: n },
      () => '<div style="border-bottom:2px dashed #999;height:46px"></div>',
    ).join("");
  const img = (p) =>
    p?.svg
      ? `<img src="${location.origin}${BASE}/${p.svg}" style="width:220px;height:auto" alt="">`
      : p?.emoji
        ? `<div style="font-size:48px">${p.emoji.join(" ")}</div>`
        : "";
  w.document
    .write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Kindergarten Writing Page</title><style>body{font:18px/1.4 system-ui;margin:24px}section{break-inside:avoid;margin:0 0 24px}h2{font-size:18px}</style></head><body>
    <h1>My Writing</h1><section><h2>Draw yourself.</h2><div style="border:2px solid #333;height:220px"></div></section>
    <section><h2>My name</h2>${lines(1)}</section>
    ${items
      .map((it, i) => {
        const bank = Array.isArray(it.wordBank) && it.wordBank.length ? `<p style="font-size:20px">${it.wordBank.map(esc).join(" &nbsp; · &nbsp; ")}</p>` : "";
        const starter = it.starter ? `<p style="font-size:22px">${esc(it.starter)} ______</p>` : "";
        return `<section><h2>${i + 1}.</h2>${img(it.picture)}${bank}${starter}${lines(it.starter || bank ? 2 : 1)}</section>`;
      })
      .join("")}
    <section><h2>Tell more.</h2>${img(f.writing.extended.picture)}<p style="font-size:20px">${(f.writing.extended.wordBank || []).map(esc).join(" &nbsp; · &nbsp; ")}</p><p style="font-size:22px">${esc(f.writing.extended.starter)} ______</p>${lines(5)}</section>
    <script>window.onload=()=>window.print()<\/script></body></html>`);
  w.document.close();
}

function onClick(e) {
  const s = st();
  if (e.target.closest("[data-k-next]")) {
    if (s.step === "done") location.assign(`${BASE}/wida-tests?cluster=K`);
    else render(next(s.step));
    return;
  }
  if (e.target.closest("[data-k-back]")) return render(prev(s.step));
  const read = e.target.closest("[data-k-read]");
  if (read && canSpeak()) return playLines([read.dataset.kRead], { rate: 0.85 });
  const mark = e.target.closest("[data-k-mark]");
  if (mark) {
    const store = domainOf(s.step) === "w" ? s.w : s.ls;
    store[mark.dataset.kMark] = mark.dataset.v;
    save();
    for (const btn of K.root.querySelectorAll("[data-k-mark]"))
      btn.setAttribute("aria-pressed", String(btn === mark));
    K.root.querySelector("[data-k-next]").disabled = false;
    return;
  }
  if (e.target.closest("[data-k-print]")) {
    e.preventDefault();
    return printWritingPage();
  }
  if (e.target.closest("[data-k-restart]")) {
    delete K.rec.domains.kinder;
    save();
    render("start");
  }
}

function onChange(e) {
  const s = st();
  const pick = e.target.closest("[data-k-pick]");
  if (pick) {
    const store = domainOf(s.step) === "r" ? s.r : s.ls;
    store[pick.dataset.kPick] = pick.value;
    save();
    K.root.querySelector("[data-k-next]").disabled = false;
  }
  if (e.target.matches("[data-k-ext]")) {
    s.w.ext = Number(e.target.value);
    save();
    K.root.querySelector("[data-k-next]").disabled = false;
  }
}

export async function mountKinder(root, ctx, I) {
  Object.assign(K, { root, I, rec: loadRecord("K") });
  try {
    const res = await fetch(`${BASE}/content/wida/K/kinder.json`, { cache: "no-cache" });
    if (!res.ok) throw new Error(String(res.status));
    K.form = await res.json();
  } catch {
    root.innerHTML = toHtml(
      html`<p class="panel">
        ${T("This practice could not load. Check your connection and try again.", "No se pudo cargar esta práctica. Revise su conexión e inténtelo de nuevo.")}
      </p>`,
    );
    return;
  }
  root.addEventListener("click", onClick);
  root.addEventListener("change", onChange);
  K.cleanup = () => {
    root.removeEventListener("click", onClick);
    root.removeEventListener("change", onChange);
  };
  render(st().step || "start");
}

export function unmountKinder() {
  stopAudio();
  K.cleanup?.();
  K.root = null;
}
