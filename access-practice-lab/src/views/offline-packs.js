// /offline: "My offline packs". The units saved on this device (size, last updated, update/delete), the ones that
// can be saved, and how much space is free. A pack is a copy of this site's own files; nothing here goes anywhere.
import { crumbsHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import { PACK_BANDS, listPackCaches, loadManifest, storageEstimate } from "../offline/pack-client.js";
import { formatBytes } from "../offline/pack-core.js";
import { mountPackRows, packRowHTML } from "../offline/pack-ui.js";
import { BASE, ensureStylesheet, html, toHtml } from "../util.js";

export async function render(ctx) {
  await ensureStylesheet("offline.css");
  const I = i18nFor(ctx);
  return {
    title: I.S("My offline packs", "Mis paquetes sin internet"),
    html: html`${crumbsHTML(
        [
          [I.S("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`],
          [I.S("My offline packs", "Mis paquetes sin internet"), null],
        ],
        { i18n: I },
      )}
      <div class="op-page">
        <header>
          <h1 tabindex="-1">${I.T("My offline packs", "Mis paquetes sin internet")}</h1>
          <p class="lead">
            ${I.T("Save a unit once. Its activities, key words, family pages and pictures then open with no internet. Your practice stays on this device and is not sent anywhere.", "Guarda una unidad una vez. Sus actividades, palabras clave, páginas para la familia e imágenes se abren sin internet. Tu práctica se queda en este dispositivo y no se envía a ningún lado.")}
          </p>
        </header>
        <section class="panel op-storage" aria-labelledby="opStorage" data-op-storage>
          <h2 id="opStorage">${I.T("Space on this device", "Espacio en este dispositivo")}</h2>
          <p class="fine">${I.T("Checking…", "Revisando…")}</p>
        </section>
        <section aria-labelledby="opSaved">
          <h2 id="opSaved">${I.T("Saved on this device", "Guardado en este dispositivo")}</h2>
          <p class="fine" data-op-empty hidden>${I.T("No units are saved yet. Pick one below.", "Aún no hay unidades guardadas. Elige una abajo.")}</p>
          <div class="op-list" data-op-saved></div>
        </section>
        <section aria-labelledby="opAvailable">
          <h2 id="opAvailable">${I.T("Units you can save", "Unidades que puedes guardar")}</h2>
          <div class="op-list" data-op-available></div>
        </section>
        <p class="fine">
          ${I.T("Spanish text on this page is machine-drafted and has not been reviewed by a person.", "El texto en español de esta página fue redactado por máquina y no lo ha revisado una persona.")}
        </p>
      </div>`,
  };
}

async function storagePanel(root, I) {
  const panel = root.querySelector("[data-op-storage]");
  const [estimate, caches] = await Promise.all([storageEstimate(), listPackCaches()]);
  const saved = caches.filter((c) => c.record).reduce((n, c) => n + c.record.bytes, 0);
  const persisted = (await navigator.storage?.persisted?.().catch(() => null)) ?? null;
  const lines = [
    I.S(`Saved units use ${formatBytes(saved)}.`, `Las unidades guardadas usan ${formatBytes(saved)}.`),
  ];
  if (estimate)
    lines.push(
      I.S(
        `This site uses ${formatBytes(estimate.usage)} of about ${formatBytes(estimate.quota)} the browser allows.`,
        `Este sitio usa ${formatBytes(estimate.usage)} de unos ${formatBytes(estimate.quota)} que permite el navegador.`,
      ),
    );
  lines.push(
    persisted === true
      ? I.S("Your browser will keep saved units when space runs low.", "Tu navegador conservará las unidades guardadas cuando falte espacio.")
      : persisted === false
        ? I.S("Your browser may remove saved units if the device runs low on space. Saving a unit asks it to keep them.", "Tu navegador podría quitar las unidades guardadas si al dispositivo le falta espacio. Al guardar una unidad se le pide que las conserve.")
        : I.S("This browser does not say whether it will keep saved units.", "Este navegador no indica si conservará las unidades guardadas."),
  );
  panel.querySelectorAll("p, progress").forEach((n) => n.remove());
  if (estimate) {
    const meter = document.createElement("progress");
    meter.className = "op-meter";
    meter.max = estimate.quota;
    meter.value = estimate.usage;
    meter.setAttribute("aria-label", I.S("Space used by this site", "Espacio usado por este sitio"));
    panel.append(meter);
  }
  for (const text of lines) {
    const p = document.createElement("p");
    p.className = "fine";
    p.textContent = text;
    panel.append(p);
  }
}

async function build(root, I) {
  const saved = root.querySelector("[data-op-saved]");
  const available = root.querySelector("[data-op-available]");
  const caches = await listPackCaches();
  const rows = { saved: [], available: [] };
  for (const band of PACK_BANDS) {
    const manifest = await loadManifest(band);
    for (const [unit, u] of Object.entries(manifest?.units || {})) {
      const has = caches.some((c) => c.band === band && c.unit === unit);
      const title = `${I.pick(u.title)} (${I.S(`grades ${band}`, `grados ${band}`)})`;
      rows[has ? "saved" : "available"].push(toHtml(packRowHTML(I, { band, unit, title, headingLevel: 3 })));
    }
  }
  saved.innerHTML = rows.saved.join("");
  available.innerHTML = rows.available.join("");
  root.querySelector("[data-op-empty]").hidden = rows.saved.length > 0;
  await mountPackRows(root, I);
  await storagePanel(root, I);
}

export function mount(root, ctx) {
  const I = i18nFor(ctx);
  void build(root, I);
  // A finished download or a delete moves a unit between the lists. Move the row itself so the message it just
  // announced and the keyboard focus stay where they are.
  root.addEventListener("op-changed", (e) => {
    const row = e.target.closest("[data-op-pack]");
    const list = root.querySelector(row.dataset.opStatus === "none" ? "[data-op-available]" : "[data-op-saved]");
    const focused = document.activeElement;
    if (row.parentElement !== list) list.append(row);
    if (focused && row.contains(focused)) focused.focus();
    root.querySelector("[data-op-empty]").hidden = root.querySelector("[data-op-saved]").children.length > 0;
    void storagePanel(root, I);
  });
}
