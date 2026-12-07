// Visual Model Builder (teacher-tools/model-builder/builder.js): configure -> live preview -> use -> export.
// Models and the student experience live at /models/lib/ (a student path) so student links work without the
// teacher gate. Nothing here is stored or sent; the student link carries the whole model.
import { encodeModel, studentPath } from "/models/lib/codec.js";
import { download, exportDocx, printPicture, svgBlob, svgToPng } from "/models/lib/export.js";
import { scenarioCard, scenarioPath, missionsFor } from "/models/lib/language-model.js";
import { validateRatio } from "/models/lib/ratio-model.js";
import { equationSvg, esc, ratioSvg, scenarioSvg, vocabSvg } from "/models/lib/render-svg.js";
import { iconMarkup, loadIcons, mountModel } from "/models/lib/views.js";
import { findEntry, loadEntries } from "/models/lib/vocab-model.js";

const $ = (s, el = document) => el.querySelector(s);
const errorEl = $("#mb-error");
const stageHost = $("#mb-stage");
const linkEl = $("#mb-link");
const openEl = $("#mb-open");
const langEl = $(".mb-lang select");
const toast = (msg) => globalThis.ttKit?.toast?.(msg);

let tab = "eq";
let current = null; // { model?, link, title, svg, alt, lines, filename }
let entries = [];
let parseEquation = null;
let timer;

const form = (name) => $(`[data-form="${name}"]`);
const values = (name) => Object.fromEntries(new FormData(form(name)));

function showError(message, field) {
  for (const el of document.querySelectorAll("[aria-invalid]")) el.removeAttribute("aria-invalid");
  errorEl.textContent = message || "";
  if (field) form(tab).elements[field]?.setAttribute("aria-invalid", "true");
  document.body.classList.toggle("mb-invalid", Boolean(message));
}

/** Builds { model, link, title, svg, alt, lines } for the active configurator, or throws a { message, field }. */
async function build() {
  const lang = langEl.value;
  if (tab === "eq") {
    if (!parseEquation) {
      try {
        ({ parseEquation } = await import("/models/lib/equation-model.js"));
      } catch {
        throw {
          message: "The equation checker did not load. Reload the page, or use another model.",
        };
      }
    }
    const res = parseEquation(values("eq").text);
    if (!res.ok) throw { message: res.message.en, field: "text" };
    const model = { kind: "eq", lang, eq: res.eq, v: res.v };
    return {
      model,
      link: studentPath(model),
      title: `Solve: ${res.text}`,
      svg: equationSvg(model),
      alt: `A level balance showing ${res.text}.`,
      lines: [
        `Solve ${res.text}. Do the same thing to both sides until ${res.v} is alone. (${res.steps} step${res.steps > 1 ? "s" : ""})`,
      ],
      filename: `balance ${res.text}`,
    };
  }
  if (tab === "ratio") {
    const res = validateRatio(values("ratio"));
    if (!res.ok) throw { message: res.message.en, field: res.field };
    const c = res.config;
    const model = { kind: "ratio", lang, ratio: c };
    const q = `If there are ${c.a * c.k} ${c.au}, how many ${c.bu}?`;
    return {
      model,
      link: studentPath(model),
      title: `${c.a} ${c.au} for every ${c.b} ${c.bu}`,
      svg: ratioSvg(c),
      alt: `${{ table: "Ratio table", dnl: "Double number line", tape: "Tape diagram" }[c.view]} for ${c.a} ${c.au} to ${c.b} ${c.bu}.`,
      lines: [q, "Answer: ________"],
      filename: `ratio ${c.a} to ${c.b}`,
    };
  }
  if (tab === "vocab") {
    const entry = findEntry(entries, values("vocab").id);
    if (!entry) throw { message: "Choose a word.", field: "id" };
    await loadIcons();
    const model = { kind: "vocab", lang, id: entry.id };
    return {
      model,
      entry,
      link: studentPath(model),
      title: lang === "es" ? entry.termEs : entry.term,
      svg: vocabSvg(entry, { lang, iconSvg: iconMarkup(entry.icon) }),
      alt: `${entry.term}: picture, meaning, example and non-example.`,
      lines: [
        lang === "es" ? entry.frame.es : entry.frame.en,
        "_______________________________________________",
      ],
      filename: `vocabulary ${entry.term}`,
    };
  }
  const v = values("lang");
  const card = scenarioCard(v);
  if (!card)
    throw { message: "Choose a mission for this grade band and objective.", field: "mission" };
  const link = scenarioPath(v);
  return {
    card,
    link,
    title: card.title.en,
    svg: scenarioSvg(card, { lang, link: new URL(link, location.origin).href }),
    alt: `Mission card: ${card.title.en}.`,
    lines: [`Objective: ${card.objective}. ${card.languageObjective.en}`],
    filename: `mission ${card.title.en}`,
  };
}

async function refresh() {
  let next;
  try {
    next = await build();
  } catch (err) {
    showError(err.message, err.field);
    return;
  }
  showError("");
  // A change event after an input event (or re-choosing the same value) must not reset a preview mid-use.
  const same = current && current.link === next.link && current.svg.length === next.svg.length && stageHost.firstElementChild;
  current = next;
  if (same) return;
  const abs = new URL(next.link, location.origin).href;
  linkEl.value = abs;
  openEl.href = abs;
  const stage = document.createElement("div");
  stage.className = "mb-stage-inner";
  if (next.model) await mountModel(stage, next.model, { entry: next.entry });
  else
    stage.innerHTML = `<div class="vm-pic">${next.svg}</div><p><a class="tt-btn is-primary" href="${esc(abs)}" target="_blank" rel="noopener">Open the mission as a student</a></p>`;
  stageHost.replaceChildren(stage);
}

const schedule = () => {
  clearTimeout(timer);
  timer = setTimeout(refresh, 250);
};

function fillMissions() {
  const f = form("lang");
  const { band, obj } = values("lang");
  const keep = f.elements.mission.value;
  const list = missionsFor(band, obj);
  f.elements.mission.innerHTML = list
    .map((m) => `<option value="${esc(m.id)}">${esc(m.title.en)}</option>`)
    .join("");
  if (list.some((m) => m.id === keep)) f.elements.mission.value = keep;
}

function selectTab(name) {
  tab = name;
  for (const b of document.querySelectorAll("[data-tab]"))
    b.setAttribute("aria-pressed", String(b.dataset.tab === name));
  for (const f of document.querySelectorAll("[data-form]")) f.hidden = f.dataset.form !== name;
  refresh();
}

async function act(kind) {
  if (!current || document.body.classList.contains("mb-invalid"))
    return toast("Fix the setup first.");
  const name =
    current.filename
      .replace(/[^\w .-]+/g, " ")
      .trim()
      .slice(0, 60) || "model";
  try {
    if (kind === "copy") {
      await navigator.clipboard.writeText(linkEl.value).catch(() => {
        linkEl.select();
        document.execCommand("copy");
      });
      toast("Student link copied.");
    } else if (kind === "full") {
      const el = stageHost.firstElementChild;
      if (el?.requestFullscreen) await el.requestFullscreen();
      else toast("Full screen is not available here. Use Open student view.");
    } else if (kind === "svg") download(svgBlob(current.svg), `${name}.svg`);
    else if (kind === "png") download((await svgToPng(current.svg, 2)).blob, `${name}.png`);
    else if (kind === "docx")
      await exportDocx({
        title: current.title,
        svg: current.svg,
        alt: current.alt,
        lines: current.lines,
        filename: name,
      });
    else if (kind === "print")
      printPicture({ title: current.title, svg: current.svg, lines: current.lines });
  } catch (err) {
    toast(err?.message || "That did not work. Try again.");
  }
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab]");
  if (t) selectTab(t.dataset.tab);
  const a = e.target.closest("[data-act]");
  if (a) act(a.dataset.act);
});
for (const f of document.querySelectorAll("[data-form]")) {
  f.addEventListener("submit", (e) => e.preventDefault());
  f.addEventListener("input", (e) => {
    if (f.dataset.form === "lang" && (e.target.name === "band" || e.target.name === "obj"))
      fillMissions();
    schedule();
  });
  f.addEventListener("change", schedule);
}
langEl.addEventListener("change", refresh);

fillMissions();
refresh();
loadEntries()
  .then((list) => {
    entries = list;
    const sel = form("vocab").elements.id;
    sel.innerHTML = list
      .map((e) => `<option value="${esc(e.id)}">${esc(e.term)} · ${esc(e.termEs)}</option>`)
      .join("");
    sel.value = list.some((e) => e.id === "ratio") ? "ratio" : list[0]?.id || "";
    if (tab === "vocab") refresh();
  })
  .catch(() => {
    form("vocab").elements.id.innerHTML =
      '<option value="">Words did not load. Reload the page.</option>';
  });
