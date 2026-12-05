// Live captions. /captions is the student page; /captions/teacher and /captions/family-message are the teacher pages
// (their code loads only when opened). The student page polls the class's caption room, shows the teacher's English
// lines at the student's own text size, and offers help that never invents text: a rule-based "simpler" version, a
// home-language line only from authored text or the teacher's own word list, and a text-only "check this" note.
// Nothing is stored except the student's own display choices (text size, home language) on this device.
import { pageFlag } from "../../../shared/flags/page-flag.js";
import { readStoredLink } from "../../../shared/class-platform/client.js";
import { captionStudentClient, mergeLines } from "../../../shared/live-captions/client.js";
import { CAPTION_LIMITS } from "../../../shared/live-captions/contract.js";
import { crumbsHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import { captionErrorText, homeHelp, simplerLine } from "../captions/logic.js";
import {
  renderCaptionStripHTML,
  wireCaptionStrip,
  renderHomeLanguageToggleHTML,
  wireHomeLanguageToggle,
  ensureSharedUi,
} from "../ui/shared/index.js";
import { BASE, ensureStylesheet, esc, html, raw, safeJson, storage } from "../util.js";

// A reply quotes at most maxReplyChars; a longer caption is cut with an ellipsis rather than refused.
const clip = (t) => (t.length > CAPTION_LIMITS.maxReplyChars ? `${t.slice(0, CAPTION_LIMITS.maxReplyChars - 1).trimEnd()}…` : t);
const PREFS_KEY = "lp-captions:prefs";
const SIZES = [1.25, 1.6, 2, 2.5, 3.1]; // rem; the page's own text-size setting scales these too
const FLAGS = {
  captions: "live_captions",
  "captions-teacher": "live_captions",
  "captions-family": "family_message_composer",
};

let stop = null;

const titleFor = (S, view) =>
  view === "captions-teacher"
    ? S("Live captions (teacher)", "Subtítulos en vivo (docente)")
    : view === "captions-family"
      ? S("Family message", "Mensaje para las familias")
      : S("Live captions", "Subtítulos en vivo");

function offHTML(ctx, I) {
  return html`${crumbsHTML([
      [I.S("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`],
      [titleFor(I.S, ctx.route.view), null],
    ])}
    <section class="cap-page" data-cap-off aria-labelledby="capOffT">
      <h1 id="capOffT" tabindex="-1">${titleFor(I.T, ctx.route.view)}</h1>
      <p>
        ${I.T("This feature is switched off right now. Ask your teacher.", "Esta función está desactivada por ahora. Pregunte a su docente.")}
      </p>
    </section>`;
}

export function studentHTML(ctx, I, prefs, link) {
  const body = link
    ? html`<div class="cap-controls">
          <div class="cap-size" role="group" aria-label="${I.S("Text size", "Tamaño de letra")}">
            <button
              type="button"
              class="btn ghost"
              data-size="-1"
              aria-label="${I.S("Smaller text", "Letra más pequeña")}"
            >
              A−
            </button>
            <span id="capSizeNow" class="fine" aria-live="polite"></span>
            <button
              type="button"
              class="btn ghost"
              data-size="1"
              aria-label="${I.S("Bigger text", "Letra más grande")}"
            >
              A+
            </button>
          </div>
          <div id="capLang">
            ${raw(renderHomeLanguageToggleHTML({ I, value: prefs.lang, feature: "captions" }))}
          </div>
        </div>
        <p id="capStatus" class="cap-status" role="status" aria-live="polite">
          ${I.T("Looking for your teacher's captions…", "Buscando los subtítulos de su docente…")}
        </p>
        <div id="capStrip">
          ${raw(renderCaptionStripHTML({ I, lines: [], showSimpler: true, showCheck: true }))}
        </div>
        <p id="capNote" class="fine" role="status" aria-live="polite"></p>
        <aside
          id="capWords"
          class="cap-words"
          hidden
          aria-label="${I.S("Words from your teacher", "Palabras de su docente")}"
        ></aside>
        <p class="fine">
          ${I.T("Captions are text only. They are not recorded and they disappear in about two minutes. They can have mistakes. Not an official WIDA test, score or placement.", "Los subtítulos son solo texto. No se graban y desaparecen en unos dos minutos. Pueden tener errores. No es una prueba, puntuación ni ubicación oficial de WIDA.")}
        </p>`
    : html`<p>
          ${I.T("Join your class first so your teacher's captions can reach you.", "Primero únase a su clase para que lleguen los subtítulos de su docente.")}
        </p>
        <p>
          <a class="btn" href="${BASE}/class">${I.T("Join my class", "Unirme a mi clase")}</a>
        </p>`;
  return html`${crumbsHTML([
      [I.S("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`],
      [I.S("Live captions", "Subtítulos en vivo"), null],
    ])}
    <section
      class="cap-page cap-student"
      aria-labelledby="capTitle"
      style="--cap-size:${SIZES[prefs.size]}rem"
    >
      <h1 id="capTitle" tabindex="-1">${I.T("Live captions", "Subtítulos en vivo")}</h1>
      ${body}
    </section>`;
}

const readPrefs = () => {
  const p = safeJson(storage.get(PREFS_KEY), {});
  return {
    size: Number.isInteger(p?.size) && p.size >= 0 && p.size < SIZES.length ? p.size : 1,
    lang: p?.lang === "es" ? "es" : "",
  };
};

export async function render(ctx) {
  const I = i18nFor(ctx);
  const view = ctx.route.view;
  await Promise.all([ensureStylesheet("captions.css"), ensureSharedUi()]);
  if (!(await pageFlag(FLAGS[view] || FLAGS.captions)))
    return { title: titleFor(I.S, view), html: offHTML(ctx, I) };
  if (view === "captions-teacher")
    return (await import("../captions/teacher.js")).renderTeacher(ctx, I);
  if (view === "captions-family")
    return (await import("../captions/family.js")).renderFamilyComposer(ctx, I);
  return { title: titleFor(I.S, view), html: studentHTML(ctx, I, readPrefs(), readStoredLink()) };
}

export const unmount = () => {
  stop?.();
  stop = null;
};

export async function mount(root, ctx) {
  unmount();
  const I = i18nFor(ctx);
  if (root.querySelector("[data-cap-off]")) return;
  const view = ctx.route.view;
  if (view === "captions-teacher") {
    const { mountTeacher } = await import("../captions/teacher.js");
    stop = mountTeacher(root, I);
  } else if (view === "captions-family") {
    const { mountFamilyComposer, printHTML } = await import("../captions/family.js");
    const { printSheet } = await import("../print-sheet.js");
    stop = mountFamilyComposer(root, I, { print: (text) => printSheet(printHTML(text)) });
  } else stop = mountStudent(root, I);
}

export function mountStudent(
  root,
  I,
  { fetchImpl = (...a) => fetch(...a), link = readStoredLink(), now = () => Date.now(), pollMs = CAPTION_LIMITS.pollMs } = {},
) {
  const S = I.S;
  const strip = root.querySelector("#capStrip");
  if (!link || !strip) return () => {};
  const client = captionStudentClient(link, fetchImpl);
  const prefs = readPrefs();
  const st = {
    lines: [],
    since: 0,
    version: 0,
    glossary: [],
    room: "unknown",
    steps: new Map(),
    simple: new Map(),
    sentCheck: new Set(),
  };
  let dead = false;
  const status = (m) => {
    root.querySelector("#capStatus").textContent = m;
  };
  const note = (m) => {
    root.querySelector("#capNote").textContent = m;
  };
  const savePrefs = () => storage.set(PREFS_KEY, JSON.stringify(prefs));
  const page = root.querySelector(".cap-student");
  const sizeNow = () => {
    page.style.setProperty("--cap-size", `${SIZES[prefs.size]}rem`);
    root.querySelector("#capSizeNow").textContent = S(
      `Size ${prefs.size + 1} of ${SIZES.length}`,
      `Tamaño ${prefs.size + 1} de ${SIZES.length}`,
    );
    for (const b of root.querySelectorAll("[data-size]"))
      b.disabled =
        (b.dataset.size === "-1" && prefs.size === 0) ||
        (b.dataset.size === "1" && prefs.size === SIZES.length - 1);
  };

  const viewLines = () =>
    st.lines.map((l) => {
      const below = [];
      const simple = st.simple.get(l.id);
      if (simple) below.push({ label: S("Simpler:", "Más sencillo:"), text: simple });
      if (prefs.lang) {
        const help = homeHelp(l.text, st.glossary, prefs.lang);
        if (help?.kind === "bank")
          below.push({
            label: "Español (borrador):",
            text: help.text,
            lang: "es",
          });
        else if (help?.kind === "glossary")
          below.push({
            label: "Español:",
            text: help.terms.map((t) => `${t.term} = ${t.home}`).join("; "),
            lang: "es",
          });
        else
          below.push({
            label: "Español:",
            text: S(
              "Not available in this language yet.",
              "Todavía no está disponible en este idioma.",
            ),
          });
      }
      return {
        id: l.id,
        text: l.text,
        lowConfidence: l.lowConfidence,
        checkable: !st.sentCheck.has(l.id),
        below,
      };
    });

  const wordsPanel = () => {
    const el = root.querySelector("#capWords");
    const rows = st.glossary
      .map(
        (g) =>
          `<li><strong>${esc(g.term)}</strong>${g.def ? ` ${esc(g.def)}` : ""}${prefs.lang && g.translations?.[prefs.lang] ? ` <span lang="${prefs.lang}">(${esc(g.translations[prefs.lang])})</span>` : ""}</li>`,
      )
      .join("");
    el.hidden = !rows;
    el.innerHTML = rows
      ? `<h2>${esc(S("Words from your teacher", "Palabras de su docente"))}</h2><ul>${rows}</ul>`
      : "";
  };
  const paint = () => {
    stripApi.setLines(viewLines());
    wordsPanel();
  };

  const stripApi = wireCaptionStrip(strip, {
    I,
    maxLines: 6,
    onSimpler(id) {
      const line = st.lines.find((l) => l.id === id);
      if (!line) return;
      const step = st.steps.get(id) ?? 0;
      const out = simplerLine(line.text, step);
      st.steps.set(id, step + 1);
      if (out) {
        st.simple.set(id, out.text);
        note(S("Here is a simpler way to say it.", "Aquí hay una forma más sencilla de decirlo."));
      } else
        note(
          S(
            "I could not make this line simpler. Ask your teacher to say it again.",
            "No pude hacer esta línea más sencilla. Pida a su docente que la repita.",
          ),
        );
      paint();
    },
    async onCheck(id) {
      const line = st.lines.find((l) => l.id === id);
      if (!line || st.sentCheck.has(id)) return;
      const body = {
        segId: `k${id}`.slice(0, 32),
        text: S("Please check this line.", "Please check this line."),
        original: clip(line.text),
        originalLang: "en",
      };
      let res = await client.reply(body);
      // A line with a long number is refused as possible contact details: send the flag without quoting it.
      if (!res.ok && res.error === "reply-contact")
        res = await client.reply({
          ...body,
          original: undefined,
          text: "Please check the last line.",
        });
      if (res.ok) {
        st.sentCheck.add(id);
        note(S("Your teacher was told. Thank you.", "Se avisó a su docente. Gracias."));
        paint();
      } else note(captionErrorText(S, res));
    },
  });
  const langApi = wireHomeLanguageToggle(root.querySelector("#capLang"), {
    onChange(code) {
      prefs.lang = code === "es" ? "es" : "";
      savePrefs();
      paint();
    },
  });
  const onSize = (e) => {
    const b = e.target.closest?.("[data-size]");
    if (!b) return;
    prefs.size = Math.min(SIZES.length - 1, Math.max(0, prefs.size + Number(b.dataset.size)));
    savePrefs();
    sizeNow();
  };
  root.addEventListener("click", onSize);
  sizeNow();

  async function tick() {
    if (dead) return;
    const res = await client.poll(st.since, st.version);
    if (dead) return;
    if (!res.ok) {
      status(captionErrorText(S, res));
      return;
    }
    if (!res.open) {
      st.room = "closed";
      st.lines = [];
      st.since = 0;
      status(
        S(
          "No captions are running right now. This page will show them when your teacher starts.",
          "No hay subtítulos en este momento. Esta página los mostrará cuando su docente empiece.",
        ),
      );
      paint();
      return;
    }
    const room = res.room;
    // A room that was stopped and started again counts from 1 again.
    if (room.seq < st.since) {
      st.lines = [];
      st.since = 0;
    }
    st.version = room.version;
    if (room.glossary) st.glossary = room.glossary;
    st.room = room.status;
    st.lines = room.status === "ended" ? [] : mergeLines(st.lines, res.segments, { now: now() });
    for (const seg of res.segments || []) st.since = Math.max(st.since, seg.seq);
    status(
      room.status === "live"
        ? S("Captions are live.", "Los subtítulos están en vivo.")
        : room.status === "paused"
          ? S("Your teacher paused the captions.", "Su docente pausó los subtítulos.")
          : S("The captions ended.", "Los subtítulos terminaron."),
    );
    paint();
  }
  void tick();
  const timer = setInterval(tick, pollMs);
  return () => {
    dead = true;
    clearInterval(timer);
    root.removeEventListener("click", onSize);
    stripApi.destroy();
    langApi.destroy();
  };
}
