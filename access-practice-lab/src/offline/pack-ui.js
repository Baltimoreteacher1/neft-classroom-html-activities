// Offline unit packs: the "Download for offline" control. One row per unit, used on the unit page and on the
// "My offline packs" page. Markup is built here; state comes from pack-client.js; saving is done by the worker.
//
// States: none -> downloading -> ready. A stopped or interrupted download is partial (Resume). When the unit's
// manifest changed after saving, the pack is stale (Update; the old copy keeps working until the new one is complete).
// Progress is spoken through a polite live region about every 10%, and every button is a real <button>.
import { announce, ensureStylesheet, formatDate, html, icon, toHtml } from "../util.js";
import {
  canDownload,
  checkRoom,
  codeBytesMissing,
  deleteUnit,
  downloadUnit,
  loadManifest,
  requestPersistence,
  savedFileCount,
  unitState,
} from "./pack-client.js";
import { errorText, formatBytes, sizeBreakdown, unitPlan } from "./pack-core.js";

const live = new WeakMap(); // row element -> { controller }

export function packRowHTML(I, { band, unit, title, headingLevel = 3 }) {
  const h = `h${headingLevel}`;
  return html`<section class="op-pack" data-op-pack data-band="${band}" data-unit="${unit}">
    ${title ? html`<${h} class="op-title">${title}</${h}>` : ""}
    <div data-op-body>
      <p class="fine">${I.T("Checking this device…", "Revisando este dispositivo…")}</p>
    </div>
    <p class="fine op-live" role="status" aria-live="polite" tabindex="-1" data-op-live></p>
  </section>`;
}

const sizeLine = (I, plan, missingCode) => {
  const b = sizeBreakdown(plan);
  const parts = [
    [
      b.unit + b.shared,
      I.S("unit text and shared files", "texto de la unidad y archivos compartidos"),
    ],
    [b.activities, I.S("practice activities", "actividades de práctica")],
    [b.pictures, I.S("pictures", "imágenes")],
    [b.audio, I.S("audio", "audio")],
    [
      missingCode,
      I.S(
        "app files (shared by every unit, saved once)",
        "archivos de la app (compartidos, se guardan una vez)",
      ),
    ],
  ].filter(([n]) => n > 0);
  return {
    total: plan.dataBytes + missingCode,
    text: parts.map(([n, label]) => `${formatBytes(n)} ${label}`).join(", "),
  };
};

const button = (label, attr, { primary = false, icn = "" } = {}) =>
  html`<button type="button" class="btn small ${primary ? "btn-primary" : ""}" ${attr}>
    ${icn ? icon(icn) : ""} ${label}
  </button>`;

function bodyHTML(I, v) {
  const { status, plan, record, partial, missingCode, saved } = v;
  const size = sizeLine(I, plan, missingCode);
  const total = formatBytes(size.total);
  const disabled = canDownload() ? "" : "disabled";
  if (v.error)
    return html`<p class="op-error">${v.error}</p>
      ${saved ? html`<p class="fine">${I.T(`${saved} of ${plan.files.length} files are kept. Nothing is marked as saved until all of them are checked.`, `${saved} de ${plan.files.length} archivos se conservan. No se marca nada como guardado hasta revisarlos todos.`)}</p>` : ""}
      <div class="row-actions">
        ${button(partial?.files || saved ? I.T("Resume", "Reanudar") : I.T("Try again", "Intentar de nuevo"), `data-op-start ${disabled}`, { primary: true, icn: "download" })}
      </div>`;
  if (v.busy)
    return html`<progress
        class="op-bar"
        max="1"
        value="0"
        data-op-bar
        aria-label="${I.S("Download progress", "Progreso de la descarga")}"
      ></progress>
      <p class="fine" data-op-text>${I.T("Starting…", "Empezando…")}</p>
      <div class="row-actions">
        ${button(I.T("Cancel", "Cancelar"), "data-op-cancel", { icn: "x" })}
      </div>`;
  if (status === "ready")
    return html`<p>
        ${icon("check")}
        ${I.T(`Saved on this device: ${formatBytes(record.bytes)}, ${record.files} files. Updated ${formatDate(record.at.slice(0, 10))}.`, `Guardada en este dispositivo: ${formatBytes(record.bytes)}, ${record.files} archivos. Actualizada el ${formatDate(record.at.slice(0, 10))}.`)}
      </p>
      <p class="fine">
        ${I.T("Opens with no internet, with its activities, words and family pages. Practice stays on this device.", "Se abre sin internet, con sus actividades, palabras y páginas para la familia. La práctica se queda en este dispositivo.")}
      </p>
      <div class="row-actions">
        ${button(I.T("Delete from this device", "Borrar de este dispositivo"), "data-op-delete", { icn: "x" })}
      </div>`;
  if (status === "stale")
    return html`<p>
        ${I.T(`Saved ${formatDate(record.at.slice(0, 10))}, but this unit has changed since.`, `Guardada el ${formatDate(record.at.slice(0, 10))}, pero esta unidad cambió desde entonces.`)}
      </p>
      <p class="fine">
        ${I.T("The saved copy keeps working until the update finishes.", "La copia guardada sigue funcionando hasta que termine la actualización.")}
        ${I.T(`Update size: ${total}.`, `Tamaño de la actualización: ${total}.`)}
      </p>
      <div class="row-actions">
        ${button(I.T("Update", "Actualizar"), `data-op-start ${disabled}`, { primary: true, icn: "download" })}${button(I.T("Delete from this device", "Borrar de este dispositivo"), "data-op-delete", { icn: "x" })}
      </div>`;
  if (status === "partial")
    return html`<p>
        ${I.T(`Download not finished: ${saved} of ${plan.files.length} files saved. Nothing is marked as saved yet.`, `Descarga sin terminar: ${saved} de ${plan.files.length} archivos guardados. Todavía no se marca nada como guardado.`)}
      </p>
      <div class="row-actions">
        ${button(I.T("Resume", "Reanudar"), `data-op-start ${disabled}`, { primary: true, icn: "download" })}${button(I.T("Delete what was saved", "Borrar lo guardado"), "data-op-delete", { icn: "x" })}
      </div>`;
  return html`<p>${I.T(`Download size: ${total}.`, `Tamaño de la descarga: ${total}.`)}</p>
    <p class="fine">${size.text}</p>
    <div class="row-actions">
      ${button(I.T("Download for offline", "Descargar para usar sin internet"), `data-op-start ${disabled}`, { primary: true, icn: "download" })}
    </div>
    ${canDownload() ? "" : html`<p class="fine">${I.S(errorText("no-worker").en, errorText("no-worker").es)}</p>`}`;
}

async function viewOf(I, row) {
  const { band, unit } = row.dataset;
  const manifest = await loadManifest(band);
  if (!manifest?.units[unit]) return null;
  const plan = unitPlan(manifest, unit);
  const state = await unitState(band, unit, plan.hash);
  const saved =
    state.status === "partial" || state.status === "stale" ? await savedFileCount(plan) : 0;
  return { ...state, plan, saved, missingCode: await codeBytesMissing(plan) };
}

async function paint(I, row, extra = {}) {
  const view = await viewOf(I, row);
  const body = row.querySelector("[data-op-body]");
  if (!view) {
    body.innerHTML = toHtml(
      html`<p class="fine">
        ${I.T("Offline download is not available for this unit.", "La descarga sin internet no está disponible para esta unidad.")}
      </p>`,
    );
    return null;
  }
  row.dataset.opStatus = view.status;
  body.innerHTML = toHtml(bodyHTML(I, { ...view, ...extra }));
  return view;
}

function say(row, text, { toast = false } = {}) {
  row.querySelector("[data-op-live]").textContent = text;
  if (toast) announce(text, { tone: "success" });
}

async function start(I, row) {
  const view = await viewOf(I, row);
  if (!view) return;
  const { plan } = view;
  const controller = new AbortController();
  live.set(row, { controller });
  const persisted = await requestPersistence();
  const room = await checkRoom(plan.dataBytes + view.missingCode);
  if (!room.ok) {
    live.delete(row);
    const text = errorText("quota");
    await paint(I, row, {
      error: `${I.S(text.en, text.es)} ${I.S(`About ${formatBytes(room.short)} more is needed.`, `Hacen falta unos ${formatBytes(room.short)} más.`)}`,
    });
    say(row, I.S(text.en, text.es));
    return;
  }
  await paint(I, row, { busy: true });
  row.querySelector("[data-op-cancel]")?.focus();
  let spoken = -1;
  try {
    const record = await downloadUnit(plan, {
      signal: controller.signal,
      onProgress: ({ done, total, bytes, totalBytes }) => {
        const bar = row.querySelector("[data-op-bar]");
        if (bar) {
          bar.max = Math.max(1, totalBytes);
          bar.value = bytes;
        }
        const text = I.S(
          `Saving ${done} of ${total} files (${formatBytes(bytes)} of ${formatBytes(totalBytes)})`,
          `Guardando ${done} de ${total} archivos (${formatBytes(bytes)} de ${formatBytes(totalBytes)})`,
        );
        const t = row.querySelector("[data-op-text]");
        if (t) t.textContent = text;
        const tenth = Math.floor((bytes / Math.max(1, totalBytes)) * 10);
        if (tenth !== spoken && tenth < 10) {
          spoken = tenth;
          say(row, `${tenth * 10}%`);
        }
      },
    });
    live.delete(row);
    await paint(I, row);
    const note =
      persisted === false
        ? ` ${I.S("Your browser may still clear it if the device runs out of space.", "Tu navegador aún podría borrarla si el dispositivo se queda sin espacio.")}`
        : "";
    say(
      row,
      `${I.S(`Saved for offline: ${formatBytes(record.bytes)}.`, `Guardada para usar sin internet: ${formatBytes(record.bytes)}.`)}${note}`,
      { toast: true },
    );
    row.querySelector("[data-op-live]").focus();
    row.dispatchEvent(new CustomEvent("op-changed", { bubbles: true }));
  } catch (error) {
    live.delete(row);
    const code = error.code || "other";
    const text = error.text || errorText("other");
    const message = I.S(text.en, text.es);
    await paint(I, row, code === "cancelled" ? {} : { error: message });
    say(row, message);
    row.querySelector("[data-op-start]")?.focus();
  }
}

async function remove(I, row) {
  const { band, unit } = row.dataset;
  await deleteUnit(band, unit);
  await paint(I, row);
  say(row, I.S("Deleted from this device.", "Borrada de este dispositivo."), { toast: true });
  row.querySelector("[data-op-start]")?.focus();
  row.dispatchEvent(new CustomEvent("op-changed", { bubbles: true }));
}

/** Paint every [data-op-pack] row under `root` and wire its buttons (once). */
export async function mountPackRows(root, I) {
  ensureStylesheet("offline.css");
  if (!root.dataset.opWired) {
    root.dataset.opWired = "1";
    root.addEventListener("click", (e) => {
      const row = e.target.closest("[data-op-pack]");
      if (!row) return;
      if (e.target.closest("[data-op-start]")) void start(I, row);
      else if (e.target.closest("[data-op-cancel]")) live.get(row)?.controller.abort();
      else if (e.target.closest("[data-op-delete]")) void remove(I, row);
    });
  }
  const paintAll = () => Promise.all([...root.querySelectorAll("[data-op-pack]")].map((row) => (live.has(row) ? null : paint(I, row))));
  // First visit: the worker takes control a moment after the page opens. Repaint then, so the button wakes up.
  if (navigator.serviceWorker && !navigator.serviceWorker.controller)
    navigator.serviceWorker.addEventListener("controllerchange", () => root.isConnected && void paintAll(), { once: true });
  await paintAll();
}
