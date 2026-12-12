// Math Literacy Studio: the Thinking Board, the DOM half. The state lives in board-model.js (tested in
// tools/mls-board.test.mjs). A learner draws, moves counters and bars, builds a 3D stack of cubes or jots notes next to
// the listening player. Nothing here is graded and nothing leaves the device.
//
// Accessibility: freehand drawing is pointer-only by nature, so every idea can also be made without it: pieces move
// with arrow keys, cubes are a keyboard grid, notes are plain text, and a live sentence says what is on the board.
// The board element is created once and moved between renders by the quest view, so a drawing survives every answer.
import * as M from "./board-model.js";
import { SH, SW, bgMarkup, columnMarkup, icon, paintStroke, pieceMarkup, renderPng, svgEl } from "./board-art.js";
import { h } from "./ui-kit.js";

/* ---------------------------------------------------------------- the board */
/**
 * createBoard({ board, grade, T, S, onChange }) -> { el, getBoard, setListening, destroy }
 *   T(en, es) / S(en, es): the page's language pickers. onChange(board) fires after every change (the view saves it).
 */
export function createBoard({ board, grade, T, S, onChange = () => {} }) {
  const tools = M.toolsFor(grade);
  const hist = M.createHistory(board);
  let b = board;
  let tab = "draw";
  let tool = "pen";
  let color = "ink";
  let size = "m";
  let sel = null;
  let removeMode = false;
  let listening = false;
  let cur = null;
  let erasing = false;
  let eraseFrom = null;
  let cubeFocus = [0, 0];
  const ac = new AbortController();
  const on = (el, ev, fn, o) => el.addEventListener(ev, fn, { ...o, signal: ac.signal });

  const say = (msg) => {
    if (!listening) live.textContent = msg;
  };
  const commit = (next, msg) => {
    hist.push(next);
    b = hist.get();
    sync();
    if (msg) say(msg);
    onChange(b);
  };

  /* -------- chrome */
  const tabDefs = [
    ["draw", T("Draw", "Dibujar")],
    ["pieces", T("Pieces", "Piezas")],
    ["build", T("Build 3D", "Construir 3D")],
    ["notes", T("Notes", "Notas")],
  ];
  const tabBtns = {};
  const tablist = h(
    "div",
    {
      class: "mlb-tabs",
      role: "tablist",
      "aria-label": S("Thinking board tools", "Herramientas del tablero"),
    },
    tabDefs.map(
      ([id, name]) =>
        (tabBtns[id] = h(
          "button",
          { type: "button", role: "tab", id: `mlb-tab-${id}`, class: "mlb-tab", "data-tab": id },
          name,
        )),
    ),
  );
  const status = h("p", { class: "mlb-status" });
  const live = h("p", { class: "visually-hidden", role: "status", "aria-live": "polite" });
  const sumEl = h("p", { class: "mlb-sum" });

  const btn = (label, ico, fn, extra = {}) => {
    const el = h(
      "button",
      { type: "button", class: "mlb-btn", ...extra },
      ico ? icon(ico) : null,
      h("span", { class: "mlb-lbl" }, label),
    );
    on(el, "click", fn);
    return el;
  };
  const group = (label, kids, cls = "") =>
    h("div", { class: `mlb-group ${cls}`, role: "group", "aria-label": label }, kids);

  /* -------- draw controls */
  const toolBtns = {
    pen: btn(T("Pen", "Lápiz"), "pen", () => pick("pen")),
    hl: btn(T("Highlighter", "Resaltador"), "hl", () => pick("hl")),
    eraser: btn(T("Eraser", "Borrador"), "eraser", () => pick("eraser")),
  };
  const colorBtns = M.COLORS.map((c) => {
    const el = h("button", {
      type: "button",
      class: "mlb-swatch",
      "aria-label": T(c.en, c.es),
      "aria-pressed": "false",
      style: `--sw:${c.hex}`,
    });
    on(el, "click", () => {
      color = c.id;
      if (tool === "eraser") tool = "pen";
      sync();
    });
    el.dataset.color = c.id;
    return el;
  });
  const sizeBtns = Object.keys(M.SIZES).map((k) => {
    const el = h(
      "button",
      {
        type: "button",
        class: "mlb-size",
        "aria-label": T(
          { s: "Thin", m: "Medium", l: "Thick" }[k],
          { s: "Fino", m: "Medio", l: "Grueso" }[k],
        ),
        "aria-pressed": "false",
        "data-size": k,
      },
      h("span", { class: "mlb-dot", style: `--d:${M.SIZES[k] * 2}px`, "aria-hidden": "true" }),
    );
    on(el, "click", () => {
      size = k;
      sync();
    });
    return el;
  });
  const bgSel = h(
    "select",
    { class: "mlb-select", id: "mlb-bg" },
    tools.backgrounds.map((k) => h("option", { value: k }, T(...M.BG_NAMES[k]))),
  );
  on(bgSel, "change", () => commit(M.setBackground(b, bgSel.value)));
  const drawBar = h(
    "div",
    { class: "mlb-bar" },
    group(T("Drawing tool", "Herramienta de dibujo"), Object.values(toolBtns)),
    group(T("Colour", "Color"), colorBtns, "mlb-colors"),
    group(T("Line size", "Grosor de línea"), sizeBtns),
    h(
      "label",
      { class: "mlb-field", for: "mlb-bg" },
      h("span", {}, T("Background", "Fondo")),
      bgSel,
    ),
  );
  function pick(t) {
    tool = t;
    sync();
  }

  /* -------- stage: background, pieces, strokes */
  const bgSvg = svgEl("svg", {
    class: "mlb-layer",
    viewBox: `0 0 ${SW} ${SH}`,
    "aria-hidden": "true",
  });
  const pcSvg = svgEl("svg", { class: "mlb-layer mlb-pieces", viewBox: `0 0 ${SW} ${SH}` });
  const cv = h("canvas", {
    class: "mlb-canvas",
    role: "img",
    "aria-label": S(
      "Drawing area. Draw with a pen, finger or mouse. To work without drawing, use Pieces, Build 3D or Notes.",
      "Área de dibujo. Dibuja con lápiz, dedo o ratón. Para trabajar sin dibujar, usa Piezas, Construir 3D o Notas.",
    ),
  });
  const cache = document.createElement("canvas");
  const stage = h("div", { class: "mlb-stage" }, bgSvg, pcSvg, cv);
  const ctx = cv.getContext("2d");
  const cctx = cache.getContext("2d");
  let scale = 1;

  function fit() {
    const wpx = stage.clientWidth;
    if (!wpx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    scale = wpx / SW;
    for (const c of [cv, cache]) {
      c.width = Math.round(wpx * dpr);
      c.height = Math.round(wpx * (SH / SW) * dpr);
    }
    for (const x of [ctx, cctx]) x.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    repaintCache();
  }
  function repaintCache() {
    cctx.save();
    cctx.setTransform(1, 0, 0, 1, 0, 0);
    cctx.clearRect(0, 0, cache.width, cache.height);
    cctx.restore();
    for (const s of b.strokes) paintStroke(cctx, s);
    blit();
  }
  function blit() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(cache, 0, 0);
    ctx.restore();
    if (cur) paintStroke(ctx, cur);
  }
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => fit()) : null;
  ro?.observe(stage);

  const where = (e) => {
    const r = cv.getBoundingClientRect();
    return [((e.clientX - r.left) * SW) / r.width, ((e.clientY - r.top) * SH) / r.height];
  };
  on(cv, "pointerdown", (e) => {
    if (tab !== "draw" || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    cv.setPointerCapture?.(e.pointerId);
    const [x, y] = where(e);
    if (tool === "eraser") {
      erasing = true;
      eraseFrom = b;
      b = M.eraseAt(b, x, y, 12);
      repaintCache();
    } else {
      cur = { k: tool, c: color, w: M.SIZES[size] * (tool === "hl" ? 3.2 : 1), p: [x, y] };
      blit();
    }
  });
  on(cv, "pointermove", (e) => {
    if (!cur && !erasing) return;
    const evs = e.getCoalescedEvents?.() || [e];
    for (const ev of evs) {
      const [x, y] = where(ev);
      if (erasing) {
        const n = M.eraseAt(b, x, y, 12);
        if (n !== b) {
          b = n;
          repaintCache();
        }
      } else {
        const p = cur.p;
        if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) >= 1.5) p.push(x, y);
      }
    }
    if (cur) blit();
  });
  const finish = () => {
    if (erasing) {
      erasing = false;
      const after = b;
      b = eraseFrom;
      eraseFrom = null;
      if (after !== b) commit(after, T("Drawing erased.", "Dibujo borrado."));
    } else if (cur) {
      const s = cur;
      cur = null;
      commit(M.addStroke(b, s));
    }
  };
  on(cv, "pointerup", finish);
  on(cv, "pointercancel", finish);
  on(cv, "lostpointercapture", finish);

  /* -------- pieces */
  const selBar = h("div", { class: "mlb-sel" });
  const pieceBtns = tools.pieces.map((t) =>
    btn(
      T(`Add ${M.PIECE_NAMES[t][0].toLowerCase()}`, `Agregar ${M.PIECE_NAMES[t][1].toLowerCase()}`),
      null,
      () => {
        const r = M.addPiece(b, t);
        if (r.id) {
          sel = r.id;
          commit(r.board, T(`${M.PIECE_NAMES[t][0]} added.`, `${M.PIECE_NAMES[t][1]} agregada.`));
          pcSvg.querySelector(`[data-id="${r.id}"]`)?.focus();
        } else
          say(
            T(
              "The board is full. Remove a piece first.",
              "El tablero está lleno. Quita una pieza primero.",
            ),
          );
      },
    ),
  );
  const piecesBar = h(
    "div",
    { class: "mlb-bar" },
    group(T("Add a piece", "Agregar una pieza"), pieceBtns),
    selBar,
  );
  const pieceName = (p) => {
    const n = T(...M.PIECE_NAMES[p.t]);
    return p.t === "bar"
      ? T(
          `${n}, ${p.n} ${p.n === 1 ? "unit" : "units"}`,
          `${n}, ${p.n} ${p.n === 1 ? "unidad" : "unidades"}`,
        )
      : p.t === "label"
        ? `${n}: ${p.s}`
        : n;
  };
  function renderPieces(focusId) {
    pcSvg.replaceChildren();
    for (const p of b.pieces) {
      const g = svgEl("g", {
        "data-id": p.id,
        tabindex: 0,
        role: "button",
        "aria-label": `${pieceName(p)}. ${S("Arrow keys move it. Delete removes it.", "Las flechas lo mueven. Suprimir lo quita.")}`,
        transform: `translate(${p.x} ${p.y})`,
        class: "mlb-piece",
      });
      g.innerHTML = pieceMarkup(p, p.id === sel);
      pcSvg.append(g);
    }
    if (focusId) pcSvg.querySelector(`[data-id="${focusId}"]`)?.focus();
  }
  function renderSel() {
    selBar.replaceChildren();
    const p = b.pieces.find((x) => x.id === sel);
    if (!p) {
      sel = null;
      selBar.append(
        h(
          "p",
          { class: "mlb-tip" },
          T(
            "Pick a piece to change it. Drag it, or use the arrow keys.",
            "Elige una pieza para cambiarla. Arrástrala o usa las flechas.",
          ),
        ),
      );
      return;
    }
    selBar.append(h("strong", { class: "mlb-selname" }, pieceName(p)));
    if (p.t === "label") {
      const inp = h("input", {
        type: "text",
        class: "mlb-input",
        maxlength: M.LABEL_MAX,
        value: p.s,
        "aria-label": S("Label text", "Texto de la etiqueta"),
      });
      on(inp, "input", () => {
        hist.set(M.setLabel(b, p.id, inp.value));
        b = hist.get();
        renderPieces();
        onChange(b);
      });
      on(inp, "change", () => commit(M.setLabel(hist.get(), p.id, inp.value)));
      selBar.append(inp);
    }
    if (p.t === "bar")
      selBar.append(
        btn(
          T("Shorter", "Más corta"),
          "minus",
          () => commit(M.resizeBar(b, p.id, -1), T("Bar shorter.", "Barra más corta.")),
          { disabled: p.n <= 1 },
        ),
        btn(
          T("Longer", "Más larga"),
          "plus",
          () => commit(M.resizeBar(b, p.id, 1), T("Bar longer.", "Barra más larga.")),
          { disabled: p.n >= M.BAR_MAX },
        ),
      );
    selBar.append(
      btn(T("Copy", "Copiar"), "copy", () => {
        const r = M.copyPiece(b, p.id);
        if (r.id) sel = r.id;
        commit(r.board, T("Piece copied.", "Pieza copiada."));
      }),
      btn(T("Remove", "Quitar"), "trash", () => {
        sel = null;
        commit(M.removePiece(b, p.id), T("Piece removed.", "Pieza quitada."));
      }),
    );
  }
  let drag = null;
  on(pcSvg, "pointerdown", (e) => {
    const g = e.target.closest?.("[data-id]");
    if (tab !== "pieces") return;
    if (!g) {
      if (sel) {
        sel = null;
        sync();
      }
      return;
    }
    e.preventDefault();
    const p = b.pieces.find((x) => x.id === g.dataset.id);
    const r = pcSvg.getBoundingClientRect();
    const k = SW / r.width;
    drag = {
      id: p.id,
      g,
      dx: p.x - (e.clientX - r.left) * k,
      dy: p.y - (e.clientY - r.top) * k,
      k,
      r,
      x: p.x,
      y: p.y,
      moved: false,
    };
    g.setPointerCapture?.(e.pointerId);
    if (sel !== p.id) {
      sel = p.id;
      renderPieces();
      renderSel();
      drag.g = pcSvg.querySelector(`[data-id="${p.id}"]`);
      drag.g.setPointerCapture?.(e.pointerId);
    }
  });
  on(pcSvg, "pointermove", (e) => {
    if (!drag) return;
    const snap = (v) => Math.round(v / 10) * 10;
    const piece = b.pieces.find((x) => x.id === drag.id);
    const moved = M.movePiece(
      { pieces: [piece] },
      drag.id,
      snap((e.clientX - drag.r.left) * drag.k + drag.dx),
      snap((e.clientY - drag.r.top) * drag.k + drag.dy),
    ).pieces[0];
    drag.x = moved.x;
    drag.y = moved.y;
    drag.moved = true;
    drag.g.setAttribute("transform", `translate(${moved.x} ${moved.y})`);
  });
  const drop = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.moved) commit(M.movePiece(b, d.id, d.x, d.y));
    else sync();
    pcSvg.querySelector(`[data-id="${d.id}"]`)?.focus();
  };
  on(pcSvg, "pointerup", drop);
  on(pcSvg, "pointercancel", drop);
  on(pcSvg, "focusin", (e) => {
    const g = e.target.closest?.("[data-id]");
    if (g && g.dataset.id !== sel && !drag && tab === "pieces") {
      sel = g.dataset.id;
      renderPieces(sel);
      renderSel();
    }
  });
  on(pcSvg, "keydown", (e) => {
    const g = e.target.closest?.("[data-id]");
    if (!g || tab !== "pieces") return;
    const step = e.shiftKey ? 40 : 10;
    const d = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[e.key];
    if (d) {
      e.preventDefault();
      commit(M.nudgePiece(b, g.dataset.id, ...d));
      renderPieces(g.dataset.id);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      sel = null;
      commit(M.removePiece(b, g.dataset.id), T("Piece removed.", "Pieza quitada."));
    }
  });

  /* -------- 3D cubes */
  const cubeSvg = svgEl("svg", { class: "mlb-cubes", viewBox: `0 0 ${SW} ${SH}` });
  const cubeBar = h(
    "div",
    { class: "mlb-bar" },
    group(T("Stack", "Pila"), [
      btn(T("Add a cube", "Agregar cubo"), "plus", () => setRemove(false), { "data-mode": "add" }),
      btn(T("Take a cube", "Quitar cubo"), "minus", () => setRemove(true), {
        "data-mode": "remove",
      }),
    ]),
    group(T("Turn the stack", "Girar la pila"), [
      btn(T("Turn left", "Girar a la izquierda"), "turnL", () =>
        commit(M.turnView(b, -1), T("Turned left.", "Girado a la izquierda.")),
      ),
      btn(T("Turn right", "Girar a la derecha"), "turnR", () =>
        commit(M.turnView(b, 1), T("Turned right.", "Girado a la derecha.")),
      ),
    ]),
    h("p", { class: "mlb-count", "aria-hidden": "true" }),
  );
  const setRemove = (v) => {
    removeMode = v;
    sync();
  };
  const cell = (r, c) => {
    const [rr, cc] = M.toView(b.view, r, c);
    return [rr, cc];
  };
  function renderCubes(refocus) {
    cubeSvg.replaceChildren();
    cubeSvg.append(svgEl("rect", { width: SW, height: SH, fill: "#fff" }));
    const order = [];
    for (let r = 0; r < M.CUBE_N; r++)
      for (let c = 0; c < M.CUBE_N; c++) order.push([r, c, ...cell(r, c)]);
    order.sort((a, z) => a[2] + a[3] - (z[2] + z[3]) || a[2] - z[2]);
    for (const [r, c, rr, cc] of order) {
      const n = M.cubeAt(b, r, c);
      const g = svgEl("g", {
        class: "mlb-col",
        role: "button",
        tabindex: rr === cubeFocus[0] && cc === cubeFocus[1] ? 0 : -1,
        "data-rr": rr,
        "data-cc": cc,
        "aria-label": T(
          `Row ${rr + 1}, column ${cc + 1}: ${n} ${n === 1 ? "cube" : "cubes"}. Enter changes it. Plus adds, minus takes.`,
          `Fila ${rr + 1}, columna ${cc + 1}: ${n} ${n === 1 ? "cubo" : "cubos"}. Intro lo cambia. Más agrega, menos quita.`,
        ),
      });
      const m = columnMarkup(rr, cc, n);
      g.innerHTML = m;
      cubeSvg.append(g);
    }
    cubeBar.querySelector(".mlb-count").textContent = T(
      `${M.cubeTotal(b)} ${M.cubeTotal(b) === 1 ? "cube" : "cubes"}`,
      `${M.cubeTotal(b)} ${M.cubeTotal(b) === 1 ? "cubo" : "cubos"}`,
    );
    if (refocus)
      cubeSvg.querySelector(`[data-rr="${cubeFocus[0]}"][data-cc="${cubeFocus[1]}"]`)?.focus();
  }
  const bump = (rr, cc, d) => {
    const [r, c] = M.fromView(b.view, rr, cc);
    const before = M.cubeAt(b, r, c);
    const next = M.addCube(b, r, c, d);
    if (next === b)
      return say(
        d > 0
          ? T(
              `Most cubes in one stack: ${M.CUBE_MAX}.`,
              `Máximo de cubos en una pila: ${M.CUBE_MAX}.`,
            )
          : T("No cubes to take here.", "No hay cubos para quitar aquí."),
      );
    cubeFocus = [rr, cc];
    commit(
      next,
      T(
        `${before + d} ${before + d === 1 ? "cube" : "cubes"} in this stack. ${M.cubeTotal(next)} in all.`,
        `${before + d} ${before + d === 1 ? "cubo" : "cubos"} en esta pila. ${M.cubeTotal(next)} en total.`,
      ),
    );
    renderCubes(true);
  };
  on(cubeSvg, "click", (e) => {
    const g = e.target.closest?.("[data-rr]");
    if (g) bump(Number(g.dataset.rr), Number(g.dataset.cc), removeMode ? -1 : 1);
  });
  on(cubeSvg, "keydown", (e) => {
    const g = e.target.closest?.("[data-rr]");
    if (!g) return;
    const rr = Number(g.dataset.rr);
    const cc = Number(g.dataset.cc);
    const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[
      e.key
    ];
    if (mv) {
      e.preventDefault();
      cubeFocus = [
        Math.min(M.CUBE_N - 1, Math.max(0, rr + mv[0])),
        Math.min(M.CUBE_N - 1, Math.max(0, cc + mv[1])),
      ];
      renderCubes(true);
    } else if (e.key === "+" || e.key === "=") (e.preventDefault(), bump(rr, cc, 1));
    else if (e.key === "-" || e.key === "_" || e.key === "Delete" || e.key === "Backspace")
      (e.preventDefault(), bump(rr, cc, -1));
    else if (e.key === "Enter" || e.key === " ")
      (e.preventDefault(), bump(rr, cc, removeMode ? -1 : 1));
  });

  /* -------- notes */
  const notes = h("textarea", {
    class: "mlb-notes",
    id: "mlb-notes",
    rows: 7,
    maxlength: M.NOTES_MAX,
    placeholder: T(
      "Write the numbers and words you hear.",
      "Escribe los números y las palabras que oyes.",
    ),
  });
  notes.value = b.notes;
  on(notes, "input", () => {
    hist.set(M.setNotes(hist.get(), notes.value));
    b = hist.get();
    onChange(b);
    sumEl.textContent = M.summary(b, T);
  });
  const notesPane = h(
    "div",
    { class: "mlb-notespane" },
    h(
      "label",
      { for: "mlb-notes", class: "mlb-notes-label" },
      T("Notes (nobody else sees these)", "Notas (nadie más las ve)"),
    ),
    notes,
  );

  /* -------- shared actions */
  const undoBtn = btn(T("Undo", "Deshacer"), "undo", () => {
    b = hist.undo();
    sync();
    onChange(b);
    say(T("Undone.", "Deshecho."));
  });
  const redoBtn = btn(T("Redo", "Rehacer"), "redo", () => {
    b = hist.redo();
    sync();
    onChange(b);
    say(T("Redone.", "Rehecho."));
  });
  const clearBtn = btn(T("Clear all", "Borrar todo"), "trash", () => {
    sel = null;
    commit(
      M.clearDrawing(b),
      T("Board cleared. Undo brings it back.", "Tablero borrado. Deshacer lo recupera."),
    );
  });
  const saveBtn = btn(T("Save picture", "Guardar imagen"), "save", () =>
    savePicture().catch(() =>
      say(
        T("This device could not save the picture.", "Este dispositivo no pudo guardar la imagen."),
      ),
    ),
  );
  const actions = h("div", { class: "mlb-actions" }, undoBtn, redoBtn, clearBtn, saveBtn);

  async function savePicture() {
    const url = await renderPng({ b, tab, cubeSvg, cache });
    const a = h("a", { download: "my-thinking-board.png", href: url });
    document.body.append(a);
    a.click();
    a.remove();
    say(T("Picture saved to this device.", "Imagen guardada en este dispositivo."));
  }

  /* -------- tabs and sync */
  const bar = { draw: drawBar, pieces: piecesBar, build: cubeBar, notes: null };
  const body = h("div", { class: "mlb-body" });
  function setTab(next, focus) {
    tab = next;
    body.replaceChildren(
      ...[
        bar[tab],
        tab === "notes" ? notesPane : tab === "build" ? cubeSvg : stage,
        tab === "notes" ? null : actions,
      ].filter(Boolean),
    );
    pcSvg.toggleAttribute("inert", tab !== "pieces");
    body.setAttribute("role", "tabpanel");
    body.setAttribute("aria-labelledby", `mlb-tab-${tab}`);
    el.dataset.tab = tab;
    sync();
    if (tab === "build") renderCubes();
    else if (tab !== "notes") fit();
    if (focus) tabBtns[tab].focus();
  }
  tabDefs.forEach(([id]) => on(tabBtns[id], "click", () => setTab(id)));
  on(tablist, "keydown", (e) => {
    const ids = tabDefs.map((t) => t[0]);
    const i = ids.indexOf(tab);
    const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ids.length - 1 }[e.key];
    if (n == null) return;
    e.preventDefault();
    setTab(ids[(n + ids.length) % ids.length], true);
  });

  function sync() {
    for (const [id, bt] of Object.entries(tabBtns)) {
      bt.setAttribute("aria-selected", String(id === tab));
      bt.tabIndex = id === tab ? 0 : -1;
    }
    for (const [k, bt] of Object.entries(toolBtns))
      bt.setAttribute("aria-pressed", String(k === tool));
    for (const s of colorBtns)
      s.setAttribute("aria-pressed", String(s.dataset.color === color && tool !== "eraser"));
    for (const s of sizeBtns) s.setAttribute("aria-pressed", String(s.dataset.size === size));
    for (const m of cubeBar.querySelectorAll("[data-mode]"))
      m.setAttribute("aria-pressed", String((m.dataset.mode === "remove") === removeMode));
    bgSel.value = b.bg;
    bgSvg.innerHTML = bgMarkup(b.bg);
    renderPieces();
    renderSel();
    if (tab === "build") renderCubes();
    undoBtn.disabled = !hist.canUndo();
    redoBtn.disabled = !hist.canRedo();
    clearBtn.disabled = M.isEmpty({ ...b, bg: "blank", notes: "" });
    sumEl.textContent = M.summary(b, T);
    el.classList.toggle("is-erasing", tool === "eraser");
    if (stage.clientWidth) repaintCache();
  }

  const el = h(
    "section",
    { class: "mlb", "aria-labelledby": "mlb-h", "data-tab": tab, "data-no-wordpop": "" },
    h(
      "div",
      { class: "mlb-head" },
      h("h3", { id: "mlb-h" }, T("My thinking board", "Mi tablero para pensar")),
      status,
    ),
    tablist,
    body,
    sumEl,
    live,
  );
  const setStatus = () => {
    status.textContent = listening
      ? T("Listening. Draw what you hear.", "Escuchando. Dibuja lo que oyes.")
      : T(
          "Draw, move pieces or build while you listen.",
          "Dibuja, mueve piezas o construye mientras escuchas.",
        );
    el.classList.toggle("is-listening", listening);
  };
  setStatus();
  setTab("draw");

  return {
    el,
    getBoard: () => hist.get(),
    setListening(v) {
      listening = !!v;
      setStatus();
    },
    /** Called after the element is put back in the page: the canvas needs its real size again. */
    refit: () => requestAnimationFrame(() => (tab === "build" ? renderCubes() : fit())),
    destroy() {
      ac.abort();
      ro?.disconnect();
      el.remove();
    },
  };
}
