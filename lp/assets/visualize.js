// "Visualize as you read": a companion panel beside a reading passage. Students pick passage pictures, arrange them on a
// story map, draw and label, and link a picture to the sentence that helped. Optional and ungraded: nothing here is
// scored, sent anywhere or read by the practice questions. Work is kept on this device (localStorage via lib.js store).
import { $, $$, escapeHtml, readJson, store, uiLang } from "./lib.js";
import { Board, COLORS } from "./viz-board.js";

const STR = {
  en: {
    title: "Visualize as you read",
    open: "Open the picture panel",
    close: "Close the picture panel",
    modes: "Ways to show it",
    pick: "Pick pictures",
    draw: "Draw and label",
    map: "Story map",
    pickHelp: "Tap a picture to add it to your board. Then drag it, or use the arrow keys.",
    mapHelp: "Choose a map. Add pictures, then move each one into a box.",
    drawHelp: "Draw with the pen, add a label, or add a shape. Use the eraser to remove a line.",
    prompts: "Prompt",
    nextPrompt: "Another prompt",
    p1: "Show what you pictured.",
    p2: "Which detail helped you draw this?",
    frames: "Sentence help",
    frame1: "I pictured ___.",
    frame2: "The text says ___.",
    frame3: "I drew ___ because ___.",
    tools: "Drawing tools",
    move: "Move",
    pen: "Pen",
    erase: "Eraser",
    colors: "Pen color",
    thin: "Thin",
    thick: "Thick",
    label: "Label",
    labelPh: "Type a label",
    addLabel: "Add label",
    shapes: "Shapes",
    "shape.arrow": "Arrow",
    "shape.circle": "Circle",
    "shape.box": "Box",
    stroke: "Drawing",
    strokes: "{n} pen drawing(s)",
    cards: "Pictures from the passage",
    onBoard: "On your board",
    template: "Map",
    blank: "Blank page",
    hubCentre: "Main idea",
    selected: "Selected",
    moveTo: "Move to",
    nowhere: "Choose a box",
    linkTo: "Which sentence helped?",
    noLink: "No sentence yet",
    para: "Paragraph",
    showText: "Show it in the text",
    remove: "Remove",
    undo: "Undo",
    redo: "Redo",
    clear: "Clear all",
    clearAsk: "Clear everything on your board?",
    clearYes: "Yes, clear it",
    clearNo: "Keep my work",
    board: "Drawing board",
    itemHelp: "Arrow keys move it. Enter selects it. Delete removes it.",
    describe: "Describe my picture",
    empty: "Nothing on your board yet.",
    note: "This is just for you. It is not graded, and it stays on this device.",
    saved: "Saved on this device",
    notSaved:
      "Not saved: this browser is not keeping notes. Your picture is still here while the page is open.",
    big: "Large view",
    back: "Back to reading",
    reset: "Start over",
  },
  es: {
    title: "Visualiza mientras lees",
    open: "Abrir el panel de imágenes",
    close: "Cerrar el panel de imágenes",
    modes: "Formas de mostrarlo",
    pick: "Elegir imágenes",
    draw: "Dibujar y rotular",
    map: "Mapa del cuento",
    pickHelp:
      "Toca una imagen para ponerla en tu tablero. Luego arrástrala o usa las flechas del teclado.",
    mapHelp: "Elige un mapa. Agrega imágenes y mueve cada una a un cuadro.",
    drawHelp:
      "Dibuja con el lápiz, agrega un rótulo o una figura. Usa el borrador para quitar una línea.",
    prompts: "Pregunta",
    nextPrompt: "Otra pregunta",
    p1: "Muestra lo que imaginaste.",
    p2: "¿Qué detalle te ayudó a dibujar esto?",
    frames: "Ayuda con oraciones",
    frame1: "Imaginé ___.",
    frame2: "El texto dice ___.",
    frame3: "Dibujé ___ porque ___.",
    tools: "Herramientas de dibujo",
    move: "Mover",
    pen: "Lápiz",
    erase: "Borrador",
    colors: "Color del lápiz",
    thin: "Fino",
    thick: "Grueso",
    label: "Rótulo",
    labelPh: "Escribe un rótulo",
    addLabel: "Agregar rótulo",
    shapes: "Figuras",
    "shape.arrow": "Flecha",
    "shape.circle": "Círculo",
    "shape.box": "Cuadro",
    stroke: "Dibujo",
    strokes: "{n} dibujo(s) con lápiz",
    cards: "Imágenes del texto",
    onBoard: "En tu tablero",
    template: "Mapa",
    blank: "Página en blanco",
    hubCentre: "Idea principal",
    selected: "Seleccionado",
    moveTo: "Mover a",
    nowhere: "Elige un cuadro",
    linkTo: "¿Qué oración te ayudó?",
    noLink: "Todavía ninguna",
    para: "Párrafo",
    showText: "Mostrarlo en el texto",
    remove: "Quitar",
    undo: "Deshacer",
    redo: "Rehacer",
    clear: "Borrar todo",
    clearAsk: "¿Borrar todo lo que hay en tu tablero?",
    clearYes: "Sí, borrar",
    clearNo: "Conservar mi trabajo",
    board: "Tablero de dibujo",
    itemHelp: "Las flechas lo mueven. Enter lo selecciona. Suprimir lo quita.",
    describe: "Describir mi dibujo",
    empty: "Todavía no hay nada en tu tablero.",
    note: "Esto es solo para ti. No tiene nota y se queda en este dispositivo.",
    saved: "Guardado en este dispositivo",
    notSaved:
      "No se guardó: este navegador no guarda notas. Tu dibujo sigue aquí mientras la página esté abierta.",
    big: "Vista grande",
    back: "Volver a leer",
    reset: "Empezar de nuevo",
  },
};
const MAP_DEFAULTS = { "grades-2-3": "pick", "grades-4-5": "pick", "grades-6-8": "draw" };
const COLOR_NAMES = { ink: "Navy", teal: "Teal", amber: "Brown", red: "Red", blue: "Blue" };

const lang = () => (uiLang() === "es" ? "es" : "en");
const t = (k) => STR[lang()][k] ?? STR.en[k] ?? k;
const loc = (o) => (o && (o[lang()] || o.en)) || "";
const key = (id) => `viz:${id}`;

const hash = (str) => {
  let h = 7;
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

/** Mount the companion for one passage. Returns destroy() so a page that swaps passages can mount the next one. */
function init(host, data) {
  const ac = new AbortController();
  const sig = { signal: ac.signal };
  // A fixed, scrambled order per passage: the tray must not give away the order of events a question asks about.
  const ordered = [...data.cards].sort((a, b) => hash(data.id + a.id) - hash(data.id + b.id));
  const saved = store.get(key(data.id)) || {};
  const state = {
    open: !!store.get("vizOpen"), // one preference for the page, not one per passage
    mode: ["pick", "draw", "map"].includes(saved.mode)
      ? saved.mode
      : MAP_DEFAULTS[data.cluster] || "pick",
    frames: saved.frames ?? data.cluster !== "grades-6-8",
    big: false,
    prompt: 0,
    confirmClear: false,
  };
  if (!saved.tpl && saved.tpl !== null && data.cluster === "grades-2-3" && !saved.items)
    saved.tpl = data.templates[0]?.id ?? null;
  const prompts = [
    { en: STR.en.p1, es: STR.es.p1 },
    ...data.prompts,
    { en: STR.en.p2, es: STR.es.p2 },
  ];
  const shell = host.closest(".practice-shell");
  let board = null;
  let saveTimer = 0;
  let status = "";

  host.hidden = false;
  host.id = host.id || `viz-${data.id}`;

  const persist = () => {
    const payload = {
      open: state.open,
      mode: state.mode,
      frames: state.frames,
      tpl: board ? board.tplId : saved.tpl,
      items: board ? board.items : saved.items || [],
    };
    store.set(key(data.id), payload);
    let ok = false;
    try {
      ok = localStorage.getItem(`lp:${key(data.id)}`) === JSON.stringify(payload);
    } catch {}
    status = ok ? "saved" : "notSaved";
    const el = $("[data-viz-status]", host);
    if (el) {
      el.textContent = t(status);
      el.classList.toggle("viz-warn", !ok);
    }
  };
  const later = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 250);
  };
  addEventListener("pagehide", persist, sig);

  // Some pages carry their own fixed bar along the bottom edge (the page-enhance bar); the dock sits above it.
  const placeAbove = () => {
    const bar = $(".nt-pe-bar");
    const h = bar && getComputedStyle(bar).position === "fixed" ? bar.offsetHeight : 0;
    document.documentElement.style.setProperty("--viz-bottom", `${h}px`);
  };
  addEventListener("resize", placeAbove, sig);
  setTimeout(placeAbove, 800);

  const layout = () => {
    placeAbove();
    document.body.classList.add("viz-has");
    host.dataset.open = state.open ? "1" : "0";
    host.dataset.big = state.big ? "1" : "0";
    shell?.classList.toggle("viz-cols", state.open);
    document.body.classList.toggle("viz-docked", state.open);
    document.body.classList.toggle("viz-inline", state.open && !!shell);
    document.body.classList.toggle("viz-lock", state.open && state.big);
  };

  function draw() {
    const cur = board;
    const cards = ordered;
    const onBoard = new Set(
      (cur ? cur.items : saved.items || []).filter((i) => i.t === "card").map((i) => i.c),
    );
    host.innerHTML = `<button type="button" class="viz-toggle" data-viz-toggle aria-expanded="${state.open}" aria-controls="${host.id}-body">
  <span class="viz-glyph" aria-hidden="true">${state.open ? "▾" : "▴"}</span><span>${escapeHtml(t("title"))}</span>
  <span class="viz-sr">${escapeHtml(state.open ? t("close") : t("open"))}</span></button>
<div class="viz-body" id="${host.id}-body" ${state.open ? "" : "hidden"}>
  <div class="viz-top">
    <div class="viz-modes" role="group" aria-label="${escapeHtml(t("modes"))}">
      ${["pick", "draw", "map"].map((m) => `<button type="button" data-mode="${m}" aria-pressed="${state.mode === m}">${escapeHtml(t(m))}</button>`).join("")}
    </div>
    <button type="button" class="viz-small viz-bigbtn" data-viz-big aria-pressed="${state.big}">${escapeHtml(state.big ? t("back") : t("big"))}</button>
  </div>
  <p class="viz-prompt"><span aria-live="polite">${escapeHtml(loc(prompts[state.prompt % prompts.length]))}</span>
    <button type="button" class="viz-link" data-next-prompt>${escapeHtml(t("nextPrompt"))}</button></p>
  <p class="viz-help">${escapeHtml(t(state.mode + "Help"))}</p>
  <div class="viz-tools">${tools(cards, onBoard)}</div>
  ${state.frames ? `<div class="viz-frames" role="group" aria-label="${escapeHtml(t("frames"))}">${[1, 2, 3].map((n) => `<button type="button" class="viz-chip" data-frame="${n}">${escapeHtml(t("frame" + n))}</button>`).join("")}</div>` : ""}
  <svg class="viz-board" data-board role="group" aria-label="${escapeHtml(t("board"))}" data-tool="${cur ? cur.tool : "select"}"></svg>
  <div class="viz-inspector" data-inspector></div>
  <div class="viz-actions">
    <button type="button" class="viz-small" data-undo>${escapeHtml(t("undo"))}</button>
    <button type="button" class="viz-small" data-redo>${escapeHtml(t("redo"))}</button>
    <button type="button" class="viz-small" data-clear>${escapeHtml(t("clear"))}</button>
    <label class="viz-check"><input type="checkbox" data-frames-toggle ${state.frames ? "checked" : ""}> ${escapeHtml(t("frames"))}</label>
  </div>
  <div class="viz-confirm" data-confirm ${state.confirmClear ? "" : "hidden"} role="alertdialog" aria-label="${escapeHtml(t("clearAsk"))}">
    <p>${escapeHtml(t("clearAsk"))}</p>
    <button type="button" class="viz-small viz-danger" data-clear-yes>${escapeHtml(t("clearYes"))}</button>
    <button type="button" class="viz-small" data-clear-no>${escapeHtml(t("clearNo"))}</button>
  </div>
  <details class="viz-describe"><summary>${escapeHtml(t("describe"))}</summary><ul data-summary></ul></details>
  <p class="viz-note">${escapeHtml(t("note"))} <span data-viz-status class="viz-status" role="status">${escapeHtml(status ? t(status) : "")}</span>
    <button type="button" class="viz-link" data-reset>${escapeHtml(t("reset"))}</button></p>
</div>`;
    wire(cur);
  }

  function tools(cards, onBoard) {
    const tray = `<div class="viz-tray" role="group" aria-label="${escapeHtml(t("cards"))}">${cards
      .map(
        (c) =>
          `<button type="button" class="viz-card" data-card="${c.id}" aria-pressed="${onBoard.has(c.id)}"><span class="viz-icon" aria-hidden="true">${c.icon}</span><span>${escapeHtml(loc(c))}</span></button>`,
      )
      .join("")}</div>`;
    if (state.mode === "pick") return tray;
    if (state.mode === "map") {
      const cur = board ? board.tplId : saved.tpl;
      return `<div class="viz-maps" role="group" aria-label="${escapeHtml(t("template"))}">
      <button type="button" class="viz-chip" data-tpl="" aria-pressed="${!cur}">${escapeHtml(t("blank"))}</button>
      ${data.templates.map((tp) => `<button type="button" class="viz-chip" data-tpl="${tp.id}" aria-pressed="${cur === tp.id}">${escapeHtml(loc(tp.title))}</button>`).join("")}</div>${tray}`;
    }
    const tool = board ? board.tool : "select";
    const sw = board ? board.size : 3;
    return `<div class="viz-drawbar" role="group" aria-label="${escapeHtml(t("tools"))}">
    ${["select", "pen", "erase"].map((k) => `<button type="button" class="viz-small" data-tool="${k}" aria-pressed="${tool === k}">${escapeHtml(t(k === "select" ? "move" : k))}</button>`).join("")}
    <span class="viz-colors" role="group" aria-label="${escapeHtml(t("colors"))}">${Object.entries(
      COLORS,
    )
      .map(
        ([n, c]) =>
          `<button type="button" class="viz-swatch" data-color="${c}" aria-label="${COLOR_NAMES[n]}" aria-pressed="${board ? board.color === c : c === COLORS.ink}"></button>`,
      )
      .join("")}</span>
    <button type="button" class="viz-small" data-size="2" aria-pressed="${sw === 2}">${escapeHtml(t("thin"))}</button>
    <button type="button" class="viz-small" data-size="5" aria-pressed="${sw === 5}">${escapeHtml(t("thick"))}</button></div>
  <form class="viz-labelrow" data-label-form><label class="viz-sr" for="${host.id}-lab">${escapeHtml(t("label"))}</label>
    <input id="${host.id}-lab" type="text" maxlength="80" autocomplete="off" data-nsr-ignore placeholder="${escapeHtml(t("labelPh"))}"><button type="submit" class="viz-small">${escapeHtml(t("addLabel"))}</button></form>
  <div class="viz-shapes" role="group" aria-label="${escapeHtml(t("shapes"))}">${["arrow", "circle", "box"].map((k) => `<button type="button" class="viz-small" data-shape="${k}">${escapeHtml(t("shape." + k))}</button>`).join("")}</div>`;
  }

  function wire(prev) {
    const svg = $("[data-board]", host);
    // CSP is style-src 'self': inline style attributes are blocked, so set the swatch color via the CSSOM.
    for (const b of host.querySelectorAll(".viz-swatch")) b.style.setProperty("--sw", b.dataset.color);
    const keep = prev ? { tool: prev.tool, color: prev.color, size: prev.size } : null;
    const items = prev ? prev.items : saved.items || [];
    const undo = prev ? [prev.undoStack, prev.redoStack] : [[], []];
    board = new Board({
      svg,
      state: { items, tpl: prev ? prev.tplId : saved.tpl },
      cards: data.cards,
      templates: data.templates,
      t,
      lang,
      onChange: () => {
        later();
        refresh();
      },
      onSelect: () => inspector(),
    });
    if (keep) Object.assign(board, keep);
    [board.undoStack, board.redoStack] = undo;
    if (prev?.selId) board.selId = prev.selId;
    board.render();
    refresh();
    inspector();
  }

  function refresh() {
    if (!board) return;
    $("[data-undo]", host).disabled = !board.canUndo;
    $("[data-redo]", host).disabled = !board.canRedo;
    $("[data-clear]", host).disabled = !board.items.length;
    const lines = board.summary();
    $("[data-summary]", host).innerHTML = (lines.length ? lines : [t("empty")])
      .map((l) => `<li>${escapeHtml(l)}</li>`)
      .join("");
    const on = new Set(board.items.filter((i) => i.t === "card").map((i) => i.c));
    for (const b of $$("[data-card]", host))
      b.setAttribute("aria-pressed", String(on.has(b.dataset.card)));
  }

  /** The passage pieces a picture can be linked to: sentences where the page marks them, else whole paragraphs. */
  function parts() {
    const root = $(".source") || $("#passageBody") || document;
    const marked = $$(".sentence[data-ref]", root);
    if (marked.length) return marked.map((el) => ({ ref: el.dataset.ref, text: el.textContent.trim(), el }));
    return $$("p", root)
      .slice(0, data.paragraphs)
      .map((el, i) => ({ ref: `${i}.0`, text: el.textContent.trim(), el }));
  }

  function inspector() {
    const box = $("[data-inspector]", host);
    const item = board.selected;
    if (!item || item.t === "stroke") {
      box.innerHTML = "";
      return;
    }
    const tpl = board.template;
    const slotOpts = tpl
      ? `<label>${escapeHtml(t("moveTo"))} <select data-move-slot><option value="">${escapeHtml(t("nowhere"))}</option>${tpl.slots.map((s, i) => `<option value="${i}" ${board.slotOf(item) === i ? "selected" : ""}>${escapeHtml(loc(s))}</option>`).join("")}</select></label>`
      : "";
    const groups = new Map();
    for (const s of parts()) {
      const p = s.ref.split(".")[0];
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(s);
    }
    const linkOpts = [...groups]
      .map(
        ([p, list]) =>
          `<optgroup label="${escapeHtml(t("para"))} ${Number(p) + 1}">${list.map((s) => `<option value="${s.ref}" ${item.ref === s.ref ? "selected" : ""}>${escapeHtml(s.text.length > 56 ? `${s.text.slice(0, 54)}…` : s.text)}</option>`).join("")}</optgroup>`,
      )
      .join("");
    const edit =
      item.t === "text"
        ? `<label>${escapeHtml(t("label"))} <input type="text" maxlength="80" data-nsr-ignore data-edit-text value="${escapeHtml(item.s)}"></label>`
        : "";
    box.innerHTML = `<p class="viz-sel"><strong>${escapeHtml(t("selected"))}:</strong> ${escapeHtml(board.describe(item))}</p>${edit}${slotOpts}
    <label>${escapeHtml(t("linkTo"))} <select data-link><option value="">${escapeHtml(t("noLink"))}</option>${linkOpts}</select></label>
    <button type="button" class="viz-small" data-show-text ${item.ref ? "" : "disabled"}>${escapeHtml(t("showText"))}</button>
    <button type="button" class="viz-small viz-danger" data-remove>${escapeHtml(t("remove"))}</button>`;
  }

  function showInText(ref) {
    const s = parts().find((x) => x.ref === ref)?.el;
    if (!s) return;
    s.scrollIntoView({ block: "nearest" });
    s.classList.add("viz-hl");
    setTimeout(() => s.classList.remove("viz-hl"), 4000);
  }

  host.addEventListener("keydown", (e) => {
    // keep 1-4 / A-D and other page shortcuts from answering the practice questions while a student works here
    e.stopPropagation();
    if (e.key === "Escape" && state.big) {
      state.big = false;
      draw();
      layout();
      $("[data-viz-big]", host).focus();
    }
  }, sig);
  host.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !host.contains(b)) return;
    const d = b.dataset;
    if ("vizToggle" in d) {
      state.open = !state.open;
      if (!state.open) state.big = false;
      store.set("vizOpen", state.open);
      persist();
      draw();
      layout();
      $("[data-viz-toggle]", host).focus();
    } else if ("vizBig" in d) {
      state.big = !state.big;
      draw();
      layout();
      $("[data-viz-big]", host).focus();
    } else if (d.mode) {
      state.mode = d.mode;
      if (d.mode === "map" && !board.tplId && data.templates[0])
        board.setTemplate(data.templates[0].id);
      persist();
      draw();
      $(`[data-mode="${d.mode}"]`, host).focus();
    } else if ("nextPrompt" in d) {
      state.prompt++;
      $(".viz-prompt [aria-live]", host).textContent = loc(prompts[state.prompt % prompts.length]);
    } else if (d.card) {
      const on = board.items.find((i) => i.t === "card" && i.c === d.card);
      if (on) {
        board.select(on.id);
        $(`[data-id="${on.id}"]`, host)?.focus();
      } else {
        const item = board.addCard(d.card);
        if (item) $(`[data-id="${item.id}"]`, host)?.focus();
      }
    } else if ("tpl" in d) {
      board.setTemplate(d.tpl);
      persist();
      draw();
    } else if (d.tool) {
      board.tool = d.tool;
      draw();
    } else if (d.color) {
      board.color = d.color;
      board.tool = board.tool === "erase" ? "pen" : board.tool;
      draw();
    } else if (d.size) {
      board.size = Number(d.size);
      draw();
    } else if (d.shape) {
      const item = board.addShape(d.shape);
      if (item) $(`[data-id="${item.id}"]`, host)?.focus();
    } else if (d.frame) {
      const item = board.addText(t("frame" + d.frame));
      if (item) $(`[data-id="${item.id}"]`, host)?.focus();
    } else if ("undo" in d) board.undo();
    else if ("redo" in d) board.redo();
    else if ("clear" in d) {
      state.confirmClear = true;
      $("[data-confirm]", host).hidden = false;
      $("[data-clear-no]", host).focus();
    } else if ("clearNo" in d) {
      state.confirmClear = false;
      $("[data-confirm]", host).hidden = true;
      $("[data-clear]", host).focus();
    } else if ("clearYes" in d) {
      state.confirmClear = false;
      board.clear();
      $("[data-confirm]", host).hidden = true;
      $("[data-clear]", host).focus();
    } else if ("remove" in d) board.remove(board.selId);
    else if ("showText" in d) showInText(board.selected?.ref);
    else if ("reset" in d) {
      store.remove(key(data.id));
      saved.items = [];
      saved.tpl = null;
      board = null;
      state.confirmClear = false;
      draw();
    }
  }, sig);
  host.addEventListener("change", (e) => {
    const el = e.target;
    if (el.matches("[data-frames-toggle]")) {
      state.frames = el.checked;
      persist();
      draw();
    } else if (el.matches("[data-move-slot]") && el.value !== "")
      board.moveToSlot(board.selId, Number(el.value));
    else if (el.matches("[data-link]")) {
      board.update(board.selId, { ref: el.value });
      $("[data-show-text]", host).disabled = !el.value;
    }
    else if (el.matches("[data-edit-text]"))
      board.update(board.selId, { s: el.value.trim().slice(0, 80) || board.selected.s });
  }, sig);
  host.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("input", e.target);
    const item = board.addText(input.value);
    input.value = "";
    if (item) $(`[data-id="${item.id}"]`, host)?.focus();
  }, sig);
  document.addEventListener("lp:lang", () => draw(), sig);

  draw();
  layout();
  return () => {
    persist();
    clearTimeout(saveTimer);
    ac.abort();
    document.body.classList.remove("viz-docked", "viz-inline", "viz-lock");
    shell?.classList.remove("viz-cols");
    host.replaceChildren();
  };
}

const host = $("[data-viz]");
const data = readJson("viz-data");
if (host && data) {
  if (data.sets) {
    // A page with several passages (the WIDA Reading page) hands over the one on screen: window.__vizSet, then vizSelect(id).
    let destroy = null;
    window.vizSelect = (id) => {
      destroy?.();
      destroy = data.sets[id] ? init(host, { ...data.sets[id], id }) : null;
      host.hidden = !data.sets[id];
    };
    window.vizSelect(window.__vizSet || Object.keys(data.sets)[0]);
  } else init(host, data);
}
