// Lab-only shell: shared utilities stay reachable without floating over student work.
import { BRAND, brandName, onLanguagePage } from "./brand.js";
import { i18nFor, langSwitchHTML } from "./i18n.js";
import { comfortButtonHTML, installComfort } from "./comfort.js";
import { currentTop, footerHTML, navHTML } from "./nav.js";
import { installReadPage, readPageButtonHTML } from "./read-page.js";
import { installShortcuts } from "./shortcuts.js";
import { installSearch, searchButtonHTML, searchFormHTML } from "./search-chrome.js";
import { BASE, ensureStylesheet, toHtml, storage } from "./util.js";
import { readAudience, syncAudience } from "./audience.js";
import { studentChrome } from "./register.js";
import { resolveRole } from "./platform/role.js";
import { STORAGE_KEYS, readStorage } from "./platform/services/storageService.js";
import { sectionBarHTML } from "./wayfinding.js";
import { mountPlatformControls } from "./platform/shellIntegration.js";

let I = i18nFor({ prefs: {}, route: {} });
let watching = false;
let lastLocation = "";
const savedCopy = {
  en: "Drafts, checklists, and practice progress are saved in this browser when storage is available. Recordings last only until this page closes or reloads. In Passport, an ACCESS1 export code carries your lab work to another device. Site Save / Resume short codes depend on the configured storage service; they are not Passport codes. On a shared device, export your work before another learner uses the lab.",
  es: "Los borradores, las listas de cotejo y el progreso se guardan en este navegador cuando hay almacenamiento disponible. Las grabaciones duran solo hasta cerrar o recargar la página. En Pasaporte, un código de exportación ACCESS1 permite llevar el trabajo a otro dispositivo. Los códigos cortos de Guardar / Continuar dependen del servicio de almacenamiento configurado; no son códigos de Pasaporte. En un dispositivo compartido, exporta tu trabajo antes de que otra persona use el laboratorio.",
};
function text(selector, value) {
  const node = document.querySelector(selector);
  if (node && node.textContent !== value) node.textContent = value;
}
/**
 * A student's header is two places: home (their hub) and their class. The other audience links are hidden by
 * student-chrome.css and stay one tap away under More.
 */
function studentHeader(nav) {
  const home = nav.querySelector(".top-aud-students");
  if (!home) return;
  const label = (en, es) => toHtml(I.T(en, es));
  home.querySelector("span").innerHTML = label("Home", "Inicio");
  const mine = home.cloneNode(true);
  mine.className = "top-link top-aud top-aud-myclass";
  mine.removeAttribute("data-audience-link");
  mine.setAttribute("href", `${BASE}/class`);
  mine.querySelector("span").innerHTML = label("My class", "Mi clase");
  if (/\/class\/?$/.test(location.pathname)) {
    mine.setAttribute("aria-current", "page");
    home.removeAttribute("aria-current");
  } else mine.removeAttribute("aria-current");
  home.after(mine);
}
/** The site-wide Save / Resume launcher is built by the shared engine in English; relabel it for the chosen language. */
function updateLauncher() {
  const launcher = document.getElementById("nsr-launcher");
  if (!launcher) return;
  const title = I.S("Save / Resume your work", "Guardar y continuar tu trabajo");
  if (launcher.title !== title) launcher.title = title;
  const aria = launcher.getAttribute("aria-label");
  if (aria?.startsWith("Save / Resume your work") && title !== "Save / Resume your work") launcher.setAttribute("aria-label", aria.replace("Save / Resume your work", title));
  text("#nsr-launcher .nsr-launcher-label", I.S("Save / Resume", "Guardar y continuar"));
}
function updateSavePanel() {
  updateLauncher();
  const panel = document.querySelector("#nsr-panel");
  if (!panel) return;
  const T = I.S;
  const spanish = I.spanish;
  panel.lang = spanish ? "es" : "en";
  panel.setAttribute("aria-label", T("Save and resume your work", "Guardar y continuar el trabajo"));
  const labels = {
    ".nsr-title": T("Save & Resume", "Guardar y continuar"),
    "#nsr-intro .nsr-lead": T("Optional site resume code. Use an alias, not your full name.", "Código opcional del sitio. Usa un alias, no tu nombre completo."),
    "#nsr-start": T("Start new work", "Comenzar trabajo"),
    "#nsr-continue": T("Continue", "Continuar"),
    "#nsr-active .nsr-lead": T("Your site resume code — keep it for later:", "Tu código del sitio — guárdalo para después:"),
    "#nsr-copy": T("Copy code", "Copiar código"),
    "#nsr-savebtn": T("Save now", "Guardar ahora"),
    "#nsr-switch": T("Use a different code", "Usar otro código"),
    "#nsr-switch-student": T("Switch learner", "Cambiar de estudiante"),
    ".nsr-or": T("— or —", "— o —"),
    ".nsr-foot": I.S(savedCopy.en, savedCopy.es),
  };
  for (const [selector, value] of Object.entries(labels)) text(`#nsr-panel ${selector}`, value);
  for (const [id, label, placeholder] of [
    ["nsr-name", T("Initials or classroom alias", "Iniciales o alias de clase"), T("e.g. Reader 7", "p. ej., Lector 7")],
    ["nsr-section", T("Class label (optional)", "Clase (opcional)"), T("e.g. Period 3", "p. ej., Período 3")],
    ["nsr-code-in", T("Continue with a site code", "Continuar con un código del sitio"), "MATH-7KQ2"],
  ]) {
    const input = document.getElementById(id);
    if (input) { input.placeholder = placeholder; const labelNode = input.closest("label")?.querySelector("span"); if (labelNode && labelNode.textContent !== label) labelNode.textContent = label; }
  }
  document.querySelector("#nsr-close")?.setAttribute("aria-label", T("Close", "Cerrar"));
  document.querySelector("#nsr-code")?.setAttribute("aria-label", T("Your site resume code", "Tu código del sitio"));
  const states = {
    idle: ["Ready", "Listo"], loading: ["Loading your work…", "Cargando tu trabajo…"],
    saving: ["Saving…", "Guardando…"], saved: ["Saved", "Guardado"],
    "saved-local": ["Saved on this device", "Guardado en este dispositivo"],
    offline: ["Saved locally (offline — will sync later)", "Guardado en este dispositivo (sin conexión; se sincronizará después)"],
    error: ["Couldn't save — try again", "No se pudo guardar; inténtalo de nuevo"],
  };
  const dot = document.getElementById("nsr-dot");
  const status = Object.entries(states).find(([key]) => dot?.classList.contains(`nsr-dot-${key}`));
  if (status) text("#nsr-status", I.S(status[1][0], status[1][1]));
  const meta = [T("Alias", "Alias"), T("Class", "Clase"), T("Progress", "Progreso"), T("Last saved", "Último guardado")];
  panel.querySelectorAll("dt").forEach((node, i) => { if (meta[i] && node.textContent !== meta[i]) node.textContent = meta[i]; });
}
/** Phone widths: the header's EN / ES switch is on screen too, so the banner would ask the same question twice. */
export const PHONE_QUERY = "(max-width: 559px)";
const onPhone = () => typeof matchMedia === "function" && matchMedia(PHONE_QUERY).matches;

/**
 * First visit: offer the three language modes once, on the home page only (every other page keeps the header's
 * EN / ES switch and stays uncluttered), and not on phones, where the header switch is already visible beside it.
 * Using either switch sets `langChosen` (main.js), which retires the banner everywhere.
 */
export function wantsLangBanner(ctx, phone = onPhone()) {
  return !phone && !ctx.prefs.langChosen && ctx.route?.view === "home";
}

function mountLangBanner(ctx) {
  const existing = document.getElementById("labLangBanner");
  // Family pages carry their own large language switch, so the banner would ask the same question twice.
  // The Teacher Tour (start/tour) keeps the activity above the fold: the header's EN / ES switch is still there.
  if (!wantsLangBanner(ctx)) return existing?.remove();
  // index.html ships the same banner (hidden) so a first visit shows it before the first paint.
  if (existing) {
    existing.hidden = false;
    return;
  }
  const banner = document.createElement("div");
  banner.id = "labLangBanner";
  banner.className = "lang-banner no-print";
  banner.setAttribute("role", "region");
  banner.setAttribute("aria-label", "Language / Idioma");
  banner.innerHTML =
    `<p class="lang-banner-text"><strong>Choose your language</strong> <span lang="es">Elija su idioma</span></p>` +
    toHtml(langSwitchHTML(ctx.prefs.lang || "en", { large: true, idPrefix: "banner" })) +
    `<button type="button" class="lang-banner-skip" data-lang-keep>Keep English <span lang="es">/ Seguir en inglés</span></button>`;
  document.getElementById("labStorageWarning")?.before(banner);
}

/** The section bar (src/wayfinding.js) sits between the header notices and the page; empty pages remove it. */
function mountSectionBar(ctx) {
  let bar = document.getElementById("labSectionBar");
  // The Family Hub lists its own few family pages in plain words; the section bar repeated them under near-identical names.
  const quiet = document.body.hasAttribute("data-lab-student") || ["family-start", "family"].includes(ctx?.route?.view);
  const markup = quiet ? "" : toHtml(sectionBarHTML(ctx, I));
  if (!markup.trim()) return bar?.remove();
  if (!bar) {
    bar = document.createElement("nav");
    bar.id = "labSectionBar";
    bar.className = "section-bar no-print";
    document.getElementById("app")?.before(bar);
  }
  bar.setAttribute("aria-label", I.S("This section", "Esta sección"));
  if (bar.innerHTML !== markup) bar.innerHTML = markup;
  centerCurrentLink(bar.querySelector(".sb-links"));
  watchSectionOverflow();
}

/** Center the current link inside its own horizontal row. scrollIntoView would also scroll the window back up
 *  to the bar on every re-render (each answer click), so only the row's scrollLeft moves. */
function centerCurrentLink(row) {
  const link = row?.querySelector('[aria-current="page"]');
  if (!link || row.scrollWidth <= row.clientWidth) return;
  const r = row.getBoundingClientRect();
  const l = link.getBoundingClientRect();
  row.scrollLeft += l.left - r.left - (r.width - l.width) / 2;
}

/** Fade the edge of the section links where more links scroll out of view, instead of cutting a word in half. */
function fadeSectionOverflow() {
  const list = document.querySelector("#labSectionBar .sb-links");
  if (!list) return;
  const more = list.scrollWidth - list.clientWidth;
  list.toggleAttribute("data-more-end", more > 2 && list.scrollLeft < more - 2);
  list.toggleAttribute("data-more-start", more > 2 && list.scrollLeft > 2);
}
let sectionFadeBound = false;
function watchSectionOverflow() {
  if (!sectionFadeBound) {
    sectionFadeBound = true;
    // scroll does not bubble: listen in the capture phase so a re-rendered list needs no new listener.
    document.addEventListener("scroll", (e) => e.target?.matches?.(".sb-links") && fadeSectionOverflow(), { capture: true, passive: true });
    window.addEventListener("resize", fadeSectionOverflow, { passive: true });
  }
  // Node test renders have no requestAnimationFrame; the fade is a screen-only nicety.
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(fadeSectionOverflow);
}

/** Keep in-page jumps (step buttons, #links, feedback) clear of the sticky header, whatever height it wraps to. */
let headerWatched = false;
function watchHeaderHeight() {
  const header = document.querySelector(".lab-top");
  if (headerWatched || !header || typeof ResizeObserver === "undefined") return;
  headerWatched = true;
  let frame = 0;
  const sync = () => {
    if (!header.isConnected) return;
    const sticky = getComputedStyle(header).position === "sticky";
    const value = `${sticky ? Math.round(header.getBoundingClientRect().height) : 0}px`;
    const style = document.documentElement.style;
    if (style.getPropertyValue("--lab-top-h") !== value) style.setProperty("--lab-top-h", value);
  };
  // Publishing an inherited layout variable inside ResizeObserver delivery can
  // trigger another header measurement in WebKit. Coalesce publication into the
  // next frame, outside the observer's current layout/delivery cycle.
  new ResizeObserver(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      sync();
    });
  }).observe(header);
  window.addEventListener("pagehide", () => {
    cancelAnimationFrame(frame);
    frame = 0;
  });
  // A restored page may have canceled its final publication before entering BFCache.
  window.addEventListener("pageshow", sync);
  sync();
}

export function mountShell(ctx) {
  watchHeaderHeight();
  I = i18nFor(ctx);
  const T = I.S;
  document.documentElement.lang = I.pageLang;
  const nav = document.querySelector(".lab-tools");
  const currentLocation = location.pathname + location.search;
  syncAudience(ctx.route);
  // The role the workspace switch shows: an explicit switch, else the hub this device chose, else student.
  const role = resolveRole(readStorage(STORAGE_KEYS.PREFS).role, readAudience());
  const student = studentChrome(ctx.route?.view || "home", role);
  document.body.toggleAttribute("data-lab-student", student);
  if (student) ensureStylesheet("student-chrome.css");
  const wasOpen = lastLocation === currentLocation && nav?.querySelector("details")?.open;
  lastLocation = currentLocation;
  if (nav) {
    nav.setAttribute("aria-label", T("Lab navigation", "Navegación del laboratorio"));
    nav.innerHTML = toHtml(navHTML(ctx, I));
    nav.querySelector("details").open = Boolean(wasOpen);
    if (student) studentHeader(nav);
    // Site search: a header button (palette) and a search box at the top of the More menu (results page).
    nav.querySelector(".lab-utilities")?.insertAdjacentHTML("beforebegin", toHtml(searchButtonHTML(I)));
    nav.querySelector(".lab-utilities")?.insertAdjacentHTML("beforebegin", toHtml(readPageButtonHTML(I)));
    nav.querySelector(".lab-utilities")?.insertAdjacentHTML("beforebegin", toHtml(comfortButtonHTML(I)));
    installReadPage(ctx, I);
    installComfort(ctx, I);
    installShortcuts(ctx, I);
    nav.querySelector(".lab-utilities-body")?.insertAdjacentHTML("afterbegin", toHtml(searchFormHTML(I)));
    installSearch(ctx);
    nav.querySelector("[data-lab-save]").addEventListener("click", () => {
      const engine = window.NeftSaveResume;
      if (!engine?.open) { nav.querySelector("[data-save-unavailable]").hidden = false; return; }
      engine.open();
      updateSavePanel();
    });
  }
  document.querySelector(".crumbs")?.setAttribute("aria-label", T("Breadcrumb", "Ruta de navegación"));
  text(".skip-link", T("Skip to content", "Saltar al contenido"));
  const toastNode = document.getElementById("labToast");
  if (toastNode) toastNode.dataset.closeLabel = I.S("Close message", "Cerrar mensaje");
  // The wordmark is a name: bilingual mode keeps it short rather than printing both languages.
  text(
    ".lab-wordmark strong",
    brandName(I.bilingual ? "ELL Lab" : T("ELL Lab", "Laboratorio ELL")),
  );
  if (onLanguagePage()) text(".lab-wordmark small", BRAND.descriptor);
  // The wordmark is the Home link: mark it as the current page on the home route.
  const brandLink = document.querySelector(".lab-brand");
  if (brandLink) {
    brandLink.setAttribute("href", onLanguagePage() ? "/" : `${BASE}/`);
    currentTop(ctx.route) === "home" ? brandLink.setAttribute("aria-current", "page") : brandLink.removeAttribute("aria-current");
  }
  // Plain-text swaps need their own language tag when Spanish sits on an English page.
  const tagEs = I.spanish && I.pageLang !== "es";
  for (const selector of [".skip-link", ".lab-wordmark strong"]) {
    const node = document.querySelector(selector);
    if (node) tagEs ? node.setAttribute("lang", "es") : node.removeAttribute("lang");
  }
  mountLangBanner(ctx);
  // Offline the module may not be cached; the marks then stay on "pending review", which is the truthful default.
  import("./review/status.js").then((m) => m.watchReviewMarks()).catch(() => {});
  mountPlatformControls(ctx);
  mountSectionBar(ctx);
  const footer = document.querySelector(".lab-footer");
  if (footer) {
    const build = footer.querySelector("#labBuild")?.dataset.build || "";
    footer.innerHTML = toHtml(footerHTML(ctx, I));
    const stamp = footer.querySelector("#labBuild");
    if (stamp && build) stamp.textContent = stamp.dataset.build = build;
  }
  updateSavePanel();
  storage.refreshWarning();
  if (!watching) {
    watching = true;
    // Shared engine can initialize after this module. Only adapt its copy, never its data.
    new MutationObserver(updateSavePanel).observe(document.body, { childList: true, subtree: true });
    document.addEventListener("click", (e) => {
      if (e.target.closest("#nsr-close")) document.querySelector("[data-lab-save]")?.focus();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && e.target.closest("#nsr-panel")) { document.querySelector("[data-lab-save]")?.focus(); return; }
      if (e.key === "Escape") { const details = document.querySelector(".lab-utilities[open]"); if (details && !document.querySelector("#nsr-root.nsr-open")) { details.open = false; details.querySelector("summary").focus(); } }
    });
  }
}

// Re-addressed 2026-11-12: the edge pinned the previous build of this file under its new hash for CORS (module) requests (see functions/access-practice-lab/[[path]].js).
