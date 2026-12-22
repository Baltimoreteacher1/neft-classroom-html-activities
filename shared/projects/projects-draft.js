/* ==========================================================================
   Neft Teacher — Projects DRAFT layer (Shared)
   Keeps a student's typed answers through a refresh, a crash or a wrong click
   on "Back", before they have started a save code.

   - Lives in sessionStorage, so it ends when the tab closes. The next student
     on a shared Chromebook does not open this student's answers.
   - Never competes with a real save. Once a save code is active (or one is
     about to be restored on this device) the draft is deleted and stays off.
   - Reuses the save engine's own capture and restore, so a draft brings back
     exactly the answers a save code would.
   ========================================================================== */
(function () {
  "use strict";
  /** @type {any} */
  var W = window;
  if (W.NTProjectDraft) return;
  W.NTProjectDraft = true;

  var KEY = "nt-project-draft:v1:" + location.pathname.replace(/index\.html?$/i, "");
  var IGNORE = "#nsr-root, [data-nsr-ignore], .ntd-bar";
  var stopped = false;
  var typed = false;
  var timer = 0;

  function read() {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || "null");
    } catch (_e) {
      return null;
    }
  }
  function clear() {
    try {
      sessionStorage.removeItem(KEY);
    } catch (_e) {
      /* storage is blocked: there is no draft to clear */
    }
  }
  function stop() {
    stopped = true;
    clearTimeout(timer);
    clear();
  }

  function save() {
    clearTimeout(timer);
    if (stopped || !typed) return;
    var engine = W.NeftSaveResume;
    if (!engine || !engine.cfg) return;
    if (engine.record) return stop();
    try {
      var state = engine._captureState();
      sessionStorage.setItem(
        KEY,
        JSON.stringify({ fields: state.fields, custom: state.custom || {} }),
      );
    } catch (_e) {
      /* storage is full or blocked: the page still works, without a draft */
    }
  }

  /** Only what the student does counts; scripts filling boxes must not start a draft. */
  function onEdit(event) {
    if (!event.isTrusted || stopped) return;
    var node = event.target;
    if (node && node.closest && node.closest(IGNORE)) return;
    if (event.type !== "click") typed = true;
    if (!typed) return;
    clearTimeout(timer);
    timer = setTimeout(save, 400);
  }

  function showRestored() {
    /* <aside>, not <div>: the save engine finds unnamed boxes by counting same-tag siblings. */
    var bar = document.createElement("aside");
    bar.className = "ntd-bar no-print";
    bar.setAttribute("role", "status");
    bar.style.cssText =
      "display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:12px 0;padding:10px 14px;" +
      "background:#f7f4ec;color:#17324d;border:2px solid #0f6f6c;border-radius:10px;font-weight:600";
    bar.innerHTML =
      '<span class="en-text">Your answers are back. To keep them after you close this tab, get a save code.</span>' +
      '<span class="es-text">Tus respuestas volvieron. Para guardarlas después de cerrar esta pestaña, obtén un código.</span>' +
      '<button type="button" style="min-height:44px;padding:8px 14px;background:#fff;color:#17324d;' +
      'border:2px solid #17324d;border-radius:8px;font:inherit;cursor:pointer">' +
      '<span class="en-text">Not your work? Start over</span>' +
      '<span class="es-text">¿No es tu trabajo? Empezar de nuevo</span></button>';
    bar.querySelector("button").addEventListener("click", function () {
      stop();
      location.reload();
    });
    /* The first of these that is on screen; a page may open on a start screen. */
    var hosts = [].filter.call(document.querySelectorAll(".wizard, main"), function (node) {
      return node.getClientRects().length > 0;
    });
    var host = hosts[0] || document.body;
    host.insertBefore(bar, host.firstChild);
    /* The browser puts back the old scroll position, which can hide this message. */
    bar.scrollIntoView({ block: "center" });
  }

  function hasSavedSession(engine) {
    try {
      return !!localStorage.getItem("nsr:activity:" + engine.cfg.activityId + ":lastCode");
    } catch (_e) {
      return false;
    }
  }

  function start(tries) {
    var engine = W.NeftSaveResume;
    if (!engine || !engine.cfg || typeof engine._restoreState !== "function") {
      if (tries < 20) setTimeout(start, 150, tries + 1);
      return;
    }
    if (engine.record || hasSavedSession(engine)) return stop();
    var draft = read();
    if (draft && draft.fields && !typed) {
      engine._restoreState(draft);
      typed = true;
      showRestored();
    }
  }

  ["input", "change", "click"].forEach(function (type) {
    document.addEventListener(type, onEdit, true);
  });
  window.addEventListener("pagehide", save);
  if (document.readyState === "complete") setTimeout(start, 150, 0);
  else
    window.addEventListener("load", function () {
      setTimeout(start, 150, 0);
    });
})();
