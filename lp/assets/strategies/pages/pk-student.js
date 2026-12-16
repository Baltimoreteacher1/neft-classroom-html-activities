// /practice/packs/<id>/: extras on the student page, which works in full without this script. Choosing a kind of help,
// the device voice for listening, print, and a projector view. Nothing is saved or sent; the choices live in the URL.
import { $, $$, escapeHtml as esc, speech, tr } from "../../lib.js";

const t = (key, p = {}) => tr(key, key).replace(/\{(\w+)\}/g, (_, k) => p[k] ?? "");
const root = $("[data-pk-student]");
const SUPPORTS = ["pictures", "frames", "independent"];
const params = () => new URLSearchParams(location.search);
function setParam(k, v) {
  const q = params();
  v ? q.set(k, v) : q.delete(k);
  const s = q.toString();
  history.replaceState(null, "", `${location.pathname}${s ? `?${s}` : ""}${location.hash}`);
}

/* ---------- kind of help ---------- */

const support = () => (SUPPORTS.includes(params().get("support")) ? params().get("support") : "");
function paintSupport() {
  const cur = support();
  const host = $("[data-pk-choose]");
  const radio = (v, key) =>
    `<label class="check"><input type="radio" name="pk-support" value="${v}"${v === cur ? " checked" : ""}> <span>${esc(t(key))}</span></label>`;
  host.innerHTML = `<fieldset class="pk-choose no-print"><legend>${esc(t("ss.pack.st.choose"))}</legend>${radio("", "ss.pack.st.sup.all")}${SUPPORTS.map((s) => radio(s, `ss.pack.st.sup.${s}`)).join("")}</fieldset>`;
  applySupport();
}
function applySupport() {
  const cur = support();
  for (const s of $$("[data-pk-support]")) s.hidden = Boolean(cur) && s.dataset.pkSupport !== cur;
  // On your own: the sentence frames step aside, on screen and on paper. The task stays the same.
  for (const f of $$(".pk-block-frames")) f.hidden = cur === "independent";
}

/* ---------- device voice ---------- */

function listenButtons() {
  if (!speech.supported) return;
  for (const b of $$("[data-pk-listen]")) {
    b.hidden = false;
    b.addEventListener("click", async () => {
      if (b.dataset.on) return speech.stop();
      b.dataset.on = "1";
      b.textContent = t("ss.pack.st.stopVoice");
      const lines = $$("[data-pk-line]", b.closest(".pk-listen")).map((p) =>
        p.lastChild.textContent.trim(),
      );
      try {
        await speech.speakChunks(lines, { lang: "en-US" });
      } finally {
        delete b.dataset.on;
        b.textContent = t("ss.pack.st.playVoice");
      }
    });
  }
}

/* ---------- projector view ---------- */

let at = 0;
const slides = () => $$("[data-pk-slide]").filter((s) => !s.hidden);
const projecting = () => document.documentElement.classList.contains("pk-projecting");
function show(i, { focus = true } = {}) {
  const list = slides();
  at = Math.min(Math.max(0, i), list.length - 1);
  for (const s of $$("[data-pk-slide]")) s.classList.toggle("pk-now", s === list[at]);
  const bar = $("[data-pk-bar]");
  bar.querySelector("[data-pk-prev]").setAttribute("aria-disabled", String(at === 0));
  bar.querySelector("[data-pk-next]").setAttribute("aria-disabled", String(at === list.length - 1));
  bar.querySelector("[data-pk-pos]").textContent = t("ss.pack.st.pos", {
    n: at + 1,
    total: list.length,
  });
  if (focus) {
    list[at].tabIndex = -1;
    list[at].focus({ preventScroll: true });
  }
  scrollTo(0, 0);
}
function paintBar() {
  const bar = $("[data-pk-bar]");
  bar.hidden = false;
  bar.innerHTML = projecting()
    ? `<button type="button" class="btn secondary" data-pk-prev>${esc(t("ss.pack.st.prev"))}</button><span data-pk-pos role="status"></span><button type="button" class="btn" data-pk-next>${esc(t("ss.pack.st.next"))}</button><button type="button" class="btn ghost" data-pk-exit>${esc(t("ss.pack.st.exit"))}</button>`
    : `<button type="button" class="btn secondary" data-pk-print>${esc(t("ss.pack.print"))}</button><button type="button" class="btn secondary" data-pk-project>${esc(t("ss.pack.project"))}</button>`;
}
function project(on) {
  document.documentElement.classList.toggle("pk-projecting", on);
  setParam("view", on ? "project" : "");
  paintBar();
  if (on) {
    // Open on the session named in the address, so a teacher can link straight to today.
    const target = location.hash && document.getElementById(location.hash.slice(1));
    const i = target ? slides().findIndex((s) => target.contains(s)) : 0;
    show(Math.max(0, i));
  } else {
    speech.stop();
    for (const s of $$(".pk-now")) s.classList.remove("pk-now");
    $("[data-pk-project]").focus();
  }
}

if (root) {
  paintSupport();
  paintBar();
  listenButtons();
  root.addEventListener("change", (e) => {
    if (e.target.name !== "pk-support") return;
    setParam("support", e.target.value);
    applySupport();
    if (projecting()) show(at, { focus: false });
  });
  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-pk-print]")) print();
    else if (e.target.closest("[data-pk-project]")) project(true);
    else if (e.target.closest("[data-pk-exit]")) project(false);
    else if (e.target.closest("[data-pk-prev]")) show(at - 1, { focus: false });
    else if (e.target.closest("[data-pk-next]")) show(at + 1, { focus: false });
  });
  document.addEventListener("keydown", (e) => {
    if (!projecting() || e.altKey || e.ctrlKey || e.metaKey) return;
    // Arrow keys already mean something in the radio group and in a box that scrolls sideways.
    if (e.target.matches?.("input, select, textarea, .pk-scroll") && e.key !== "Escape") return;
    const move = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (move) {
      e.preventDefault();
      show(at + move);
    } else if (e.key === "Escape") project(false);
  });
  document.addEventListener("lp:lang", () => {
    paintSupport();
    paintBar();
    if (projecting()) show(at, { focus: false });
  });
  if (params().get("view") === "project") project(true);
  if (params().get("print") === "1") {
    setParam("print", "");
    print();
  }
}
