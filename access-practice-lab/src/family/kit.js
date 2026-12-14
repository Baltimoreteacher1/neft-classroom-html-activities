// "Take it home": one printable page for tonight, built from the same pick the family home already shows
// (tonight.js / today.js pickPlan), so paper and screen never disagree. Both languages always print, because the
// grown-up at the table may read Spanish and the child may read English. Nothing is stored or sent; printing is the
// offline path for a family with no internet at home.
// ES-REVIEW: the Spanish headings below are a machine-assisted draft with no native review. The talk question, the
// sentence start and the five words are the lab's existing authored text (Talk Table, es-guide), which carry their
// own notes in FAMILY.md.
import { maker } from "../brand.js";
import { bandRows, loadEsGuide, loadTalkTable } from "../content.js";
import { i18nFor } from "../i18n.js";
import { printSheet } from "../print-sheet.js";
import { BASE, announce, copyText, html, icon } from "../util.js";
import { pickPlan } from "./today.js";

/** The page a family can open again from the printed sheet. Uses the host they are on, so the link always works. */
export function pageUrl(band) {
  const path = `${BASE}/family/today?grades=${encodeURIComponent(band)}`;
  const origin =
    typeof location !== "undefined" && location.origin ? location.origin : "https://thelanguagepage.com";
  return `${origin}${path}`;
}

/**
 * The kit's content for one grade band and date. Pure: `table` is the Talk Table, `activities` the band's rows.
 * Returns null when there is nothing to print, so the card never shows an empty promise.
 */
export function kitModelFrom({ table, activities = [], esGuide = {} }, band, date = new Date()) {
  if (!table?.bands) return null;
  const plan = pickPlan(band, date, { table, activities });
  if (!plan.talk && !plan.activity) return null;
  const a = plan.activity;
  return {
    band,
    date: plan.date,
    talk: plan.talk ? { q: plan.talk.q, starter: plan.talk.starter } : null,
    words: (plan.words || []).slice(0, 5),
    activity: a
      ? {
          title: a.title,
          titleEs: esGuide[a.id]?.skill || esGuide[a.id]?.directions || "",
          minutes: Number(a.minutes) || 5,
        }
      : null,
  };
}

/** The same model from the lab's own content files. Never throws: the caller decides what to say. */
export async function kitModel(band, date = new Date()) {
  const [table, activities, esGuide] = await Promise.all([
    loadTalkTable(),
    bandRows(band).catch(() => []),
    loadEsGuide().catch(() => ({})),
  ]);
  return kitModelFrom({ table, activities, esGuide }, band, date);
}

const oneLine = (pair) => (Array.isArray(pair) ? pair[0] || "" : pair?.en || "");
const spanishLine = (pair) => (Array.isArray(pair) ? pair[1] || "" : pair?.es || "");

/** The printed sheet: one Letter page, both languages, tick boxes, and the link back to the page. */
export function kitSheetHTML(m) {
  const date = new Date(`${m.date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const row = (n, en, es, body) => html`<li>
    <h2><span aria-hidden="true">${n}</span> ${en} <span lang="es">· ${es}</span></h2>
    ${body}
  </li>`;
  return html`<article class="family-today-print family-night-kit">
    <h1>Tonight&rsquo;s kit <span lang="es">· Kit de esta noche</span></h1>
    <p class="family-kit-meta">
      Grades ${m.band} · ${date} · ${maker()}
    </p>
    <ol class="family-kit-steps">
      ${
        m.talk
          ? row(
              1,
              "Talk together, two minutes",
              "Conversen, dos minutos",
              html`<p lang="en">${oneLine(m.talk.q)}</p>
                <p lang="es">${spanishLine(m.talk.q)}</p>
                <p class="family-kit-start"><strong>Try this start / Prueben este comienzo:</strong>
                  <span lang="en">${oneLine(m.talk.starter)}</span>
                  <span lang="es">${spanishLine(m.talk.starter)}</span></p>`,
            )
          : ""
      }
      ${
        m.words.length
          ? row(
              2,
              "Five words",
              "Cinco palabras",
              html`<ul class="family-kit-words">
                ${m.words.map(
                  (w) => html`<li><span>□</span> <span lang="en">${oneLine(w)}</span>
                    <span lang="es">${spanishLine(w)}</span></li>`,
                )}
              </ul>
              <p class="fine">Say each word. Your child says it back. Check the box.</p>`,
            )
          : ""
      }
      ${
        m.activity
          ? row(
              3,
              `One short activity, ${m.activity.minutes} minutes`,
              `Una actividad corta, ${m.activity.minutes} minutos`,
              html`<p lang="en">${m.activity.title}</p>
                ${m.activity.titleEs ? html`<p lang="es">${m.activity.titleEs}</p>` : ""}
                <p class="fine">Open the family page on your phone and choose it from the list.</p>`,
            )
          : ""
      }
    </ol>
    <p class="family-kit-note">
      Any language is welcome. This is practice, not a grade.
      <span lang="es">Pueden usar cualquier idioma. Es práctica, no una calificación.</span>
    </p>
    <p class="family-kit-url">Open again / Abrir de nuevo: ${pageUrl(m.band)}</p>
  </article>`;
}

/** The plan as plain text, for a message to another grown-up. No markup, no link tracking. */
export function kitPlainText(m) {
  const lines = [`Tonight's kit · Kit de esta noche`, `Grades ${m.band} · ${m.date}`, ""];
  let n = 1;
  if (m.talk) {
    lines.push(
      `${n++}. Talk together / Conversen`,
      `   EN: ${oneLine(m.talk.q)}`,
      `   ES: ${spanishLine(m.talk.q)}`,
      `   Start / Comienzo: ${oneLine(m.talk.starter)} / ${spanishLine(m.talk.starter)}`,
      "",
    );
  }
  if (m.words.length) {
    lines.push(`${n++}. Five words / Cinco palabras`);
    for (const w of m.words) lines.push(`   - ${oneLine(w)} — ${spanishLine(w)}`);
    lines.push("");
  }
  if (m.activity) {
    lines.push(`${n++}. One short activity / Una actividad corta (${m.activity.minutes} min)`);
    lines.push(`   ${m.activity.title}`);
    if (m.activity.titleEs) lines.push(`   ${m.activity.titleEs}`);
    lines.push("");
  }
  lines.push("Any language is welcome. Practice, not a grade.");
  lines.push("Pueden usar cualquier idioma. Es práctica, no una calificación.");
  lines.push(`Open again: ${pageUrl(m.band)}`);
  return lines.join("\n");
}

/** The tap-to-hear preview: tonight's real question and words, so the card is not a promise but the thing itself. */
export function kitPreviewHTML(I, m) {
  if (!m) return "";
  const q = m.talk?.q || null;
  return html`<div class="fam-kit-preview">
    ${
      q
        ? html`<p class="fam-kit-q" lang="en">${oneLine(q)}</p>
            <p class="fam-kit-q-es" lang="es">${spanishLine(q)}</p>
            <div class="fam-kit-audio">
              <button type="button" class="btn small" data-say="${oneLine(q)}">
                ${icon("volume")} ${I.T("Hear the question", "Escuchar la pregunta")}
              </button>
              <button type="button" class="btn small" data-say-es="${spanishLine(q)}">
                ${icon("volume")} ${I.T("Listen in Spanish", "Escuchar en español")}
              </button>
            </div>`
        : ""
    }
    ${
      m.words.length
        ? html`<p class="fam-kit-lead">${I.T("Tap a word to hear it.", "Toque una palabra para escucharla.")}</p>
            <ul class="fam-kit-words">
              ${m.words.map(
                (w) => html`<li>
                  <button type="button" class="fam-kit-word" data-say="${oneLine(w)}">
                    ${icon("volume")}<span lang="en">${oneLine(w)}</span>
                  </button>
                  <span lang="es" class="bi-es">${spanishLine(w)}</span>
                </li>`,
              )}
            </ul>`
        : ""
    }
    ${
      m.activity
        ? html`<p class="fam-kit-activity">
            <strong>${I.T("Activity", "Actividad")}:</strong>
            <span lang="en">${m.activity.title}</span>${
              m.activity.titleEs ? html`<span lang="es"> · ${m.activity.titleEs}</span>` : ""
            }
          </p>`
        : ""
    }
    <p class="fine">
      ${I.T(
        "The printed page has this in English and Spanish.",
        "La página impresa tiene esto en inglés y en español.",
      )}
    </p>
  </div>`;
}

/** The preview from the lab's own content files. Never throws, so the card still shows its two buttons. */
export async function kitPreviewAsync(I, band, date = new Date()) {
  try {
    return kitPreviewHTML(I, await kitModel(band, date));
  } catch {
    return "";
  }
}

/** The card on the family home: one line of explanation, the live preview, and the two buttons. */
export function kitSectionHTML(I, preview = "") {
  return html`<section class="fam-kit panel" id="famKit" aria-labelledby="famKitTitle" data-fam-kit>
    <p class="eyebrow">${I.T("Take it home", "Llévenlo a casa")}</p>
    <h2 id="famKitTitle">${I.T("One page for the table", "Una página para la mesa")}</h2>
    <p>
      ${I.T(
        "Print tonight's talk, five words and one activity. It comes in English and Spanish on one page.",
        "Imprima la conversación, cinco palabras y una actividad de esta noche. Viene en inglés y en español en una página.",
      )}
    </p>
    ${preview}
    <div class="fam-cta no-print">
      <button type="button" class="btn btn-primary" data-family-kit-print>
        ${icon("print")} ${I.T("Print tonight's kit", "Imprimir el kit de esta noche")}
      </button>
      <button type="button" class="btn" data-family-kit-copy>
        ${icon("copy")} ${I.T("Copy the plan", "Copiar el plan")}
      </button>
    </div>
    <p class="fine">
      ${I.T(
        "After you print it, the page works with no internet. Nothing is sent from this device.",
        "Después de imprimirla, la página funciona sin internet. No se envía nada desde este dispositivo.",
      )}
    </p>
  </section>`;
}

const msg = (I, en, es) => I.S(en, es);

async function printKit(ctx, I) {
  try {
    const m = await kitModel(ctx.band);
    if (!m) {
      announce(
        msg(
          I,
          "The kit is not ready for today. Open Today at home instead.",
          "El kit no está listo para hoy. Abra Hoy en casa.",
        ),
      );
      return;
    }
    printSheet(kitSheetHTML(m));
  } catch {
    announce(
      msg(
        I,
        "The kit could not load. Connect and try again.",
        "No se pudo cargar el kit. Conéctese e inténtelo de nuevo.",
      ),
    );
  }
}

async function copyKit(ctx, I) {
  try {
    const m = await kitModel(ctx.band);
    if (!m) return;
    await copyText(kitPlainText(m));
    announce(msg(I, "Plan copied. Paste it into a message.", "Plan copiado. Pégalo en un mensaje."));
  } catch {
    announce(
      msg(
        I,
        "The plan could not load. Connect and try again.",
        "No se pudo cargar el plan. Conéctese e inténtelo de nuevo.",
      ),
    );
  }
}

/** Print and copy for the kit card. Returns false for every other click. */
export function onFamilyKitClick(e, ctx, I = i18nFor(ctx)) {
  if (!e.target?.closest?.("[data-fam-kit]")) return false;
  if (e.target.closest("[data-family-kit-print]")) {
    printKit(ctx, I);
    return true;
  }
  if (e.target.closest("[data-family-kit-copy]")) {
    copyKit(ctx, I);
    return true;
  }
  return false;
}
