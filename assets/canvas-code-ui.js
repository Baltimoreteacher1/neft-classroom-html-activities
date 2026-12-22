// @ts-nocheck — not yet type-clean. This file is INSIDE the checkJs program
// (see tsconfig.json); the marker is the debt, and removing it is the unit of
// work. tools/typecheck-ratchet.test.mjs pins the count so it can only shrink.
/**
 * canvas-code-ui.js — the shared "Canvas completion code" modal.
 *
 * ONE renderer, used by BOTH:
 *   - the lesson engine (engine/core/canvas-code.js), and
 *   - the EduPulse bridge (assets/edupulse-bridge.js, for games & bespoke
 *     activities that report a score).
 * Keeping a single UI guarantees every graded math activity shows the SAME
 * completion-code experience — no drift, no double-display.
 *
 *   window.NeftCanvasCodeUI.show(payload, look)
 *     payload = { studentName, classPeriod, activityId, activityTitle,
 *                 score, maxScore, percent, stars }
 *     look    = { lang: "es", delay: 2200 }, optional. How the card appears, never
 *               what it holds: the score reaches the parent frame at once either way.
 *
 * Guarantees:
 *   - Idempotent: at most one modal (#nt-canvas-code) per page completion.
 *   - SCORM-safe: inside a `?lms=scorm` launch it relays the score to the parent
 *     frame (auto-grading) and SKIPS the manual code modal.
 *   - Always posts the score to a parent frame (embeds / SCORM launchers).
 *   - Fire-and-forget: never throws into the activity flow.
 *   - Accessible: role=dialog + aria-modal, Esc to close, focus is moved into
 *     the dialog on open and restored to the trigger on close, Tab is trapped.
 */
(function (global) {
  "use strict";

  var CODEC_SRC = "/assets/canvas-code-codec.js";
  var MODAL_ID = "nt-canvas-code";

  /** Load the shared codec once; resolve when window.NeftCanvasCodec is ready. */
  function ensureCodec() {
    if (typeof global === "undefined" || typeof document === "undefined") {
      return Promise.resolve(null);
    }
    if (global.NeftCanvasCodec) return Promise.resolve(global.NeftCanvasCodec);
    return new Promise(function (resolve) {
      var s = document.querySelector('script[src="' + CODEC_SRC + '"]');
      if (!s) {
        s = document.createElement("script");
        s.src = CODEC_SRC;
        document.body.appendChild(s);
      }
      s.addEventListener(
        "load",
        function () {
          resolve(global.NeftCanvasCodec || null);
        },
        { once: true },
      );
      s.addEventListener(
        "error",
        function () {
          resolve(null);
        },
        { once: true },
      );
      if (global.NeftCanvasCodec) resolve(global.NeftCanvasCodec);
    });
  }

  /** True when launched inside a SCORM package (?lms=scorm). */
  function isScormLaunch() {
    try {
      return /(?:^|[?&])lms=scorm(?:&|$)/.test(global.location.search);
    } catch (_e) {
      return false;
    }
  }

  /**
   * Relay the score to a parent frame (SCORM launcher / any embedder). The
   * SCORM launcher forwards this to Canvas's gradebook automatically — no codes.
   */
  function reportToParent(payload) {
    try {
      if (global.parent && global.parent !== global) {
        global.parent.postMessage(
          {
            source: "neft-lesson",
            type: "score",
            percent: payload.percent,
            score: payload.score,
            max: payload.maxScore,
            lessonId: payload.activityId,
            title: payload.activityTitle,
          },
          "*",
        );
      }
    } catch (_e) {
      /* never break the activity */
    }
  }

  function escapeAttr(v) {
    return String(v == null ? "" : v).replace(/"/g, "&quot;");
  }

  /** The card's words. English is the default and reads exactly as it always has. */
  var WORDS = {
    en: {
      label: "Canvas completion code",
      eyebrow: "CANVAS SUBMISSION",
      title: "Your completion code 🎉",
      name: "⚠ Add your name first (so your teacher can match this to you), then copy the code.",
      intro:
        "Your code is <strong>copied</strong> — just paste it into the " +
        "<strong>Canvas assignment</strong> for this activity. (Tap Copy if you need it again.)",
      ask: "Type your name, then tap <strong>Copy</strong>.",
      paste: "<strong>Paste</strong> the code into the text box.",
      steps: [
        "Go back to the <strong>Canvas assignment</strong> for this activity.",
        "<strong>Paste</strong> the code into the text box (it's already copied).",
        "Click <strong>Submit Assignment</strong>.",
      ],
      score: "Score recorded: ",
      copy: "Copy",
      copied: "Copied ✓",
      close: "Close",
    },
    es: {
      label: "Código de finalización para Canvas",
      eyebrow: "ENTREGA EN CANVAS",
      title: "Tu código de finalización 🎉",
      name: "⚠ Primero escribe tu nombre (así tu docente sabe que es tuyo) y luego copia el código.",
      intro:
        "Tu código ya está <strong>copiado</strong>. Pégalo en la " +
        "<strong>tarea de Canvas</strong> de esta actividad. (Toca Copiar si lo necesitas otra vez.)",
      ask: "Escribe tu nombre y luego toca <strong>Copiar</strong>.",
      paste: "<strong>Pega</strong> el código en el cuadro de texto.",
      steps: [
        "Vuelve a la <strong>tarea de Canvas</strong> de esta actividad.",
        "<strong>Pega</strong> el código en el cuadro de texto (ya está copiado).",
        "Haz clic en <strong>Entregar tarea</strong> (Submit Assignment).",
      ],
      score: "Puntaje registrado: ",
      copy: "Copiar",
      copied: "Copiado ✓",
      close: "Cerrar",
    },
  };

  /** @param {(name: string) => string} [remake] the same code with a name typed on the card */
  function render(code, payload, lang, remake) {
    var T = WORDS[lang] || WORDS.en;
    if (document.getElementById(MODAL_ID)) return; // once per completion

    var previouslyFocused =
      document.activeElement && document.activeElement.focus ? document.activeElement : null;

    var card = document.createElement("div");
    card.id = MODAL_ID;
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-label", T.label);
    if (T !== WORDS.en) card.lang = lang;
    card.style.cssText =
      "position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;" +
      "justify-content:center;background:rgba(18,53,91,0.55);backdrop-filter:blur(4px);" +
      "padding:20px;font-family:system-ui,Segoe UI,sans-serif;";

    var needName = !String(payload.n || "").trim();
    // The card asks for a name and has none yet: nothing is called copied until the student copies it.
    var asking = !!remake && needName;
    var nameNote =
      needName && !remake
        ? '<p style="margin:0 0 12px;color:#b54708;font-weight:600;font-size:14px;">' +
          T.name +
          "</p>"
        : "";

    card.innerHTML =
      '<div style="background:#fff;border-radius:18px;max-width:440px;width:100%;' +
      'box-shadow:0 24px 60px rgba(0,0,0,0.35);overflow:hidden;">' +
      '<div style="background:#387F84;color:#fff;padding:18px 22px;">' +
      '<div style="font-size:13px;letter-spacing:.5px;opacity:.9;">' +
      T.eyebrow +
      "</div>" +
      '<div style="font-size:20px;font-weight:800;">' +
      T.title +
      "</div>" +
      "</div>" +
      '<div style="padding:22px;">' +
      nameNote +
      (remake ? '<div id="nt-cc-name"></div>' : "") +
      '<p style="margin:0 0 14px;color:#334155;font-size:15px;line-height:1.5;">' +
      (asking ? T.ask : T.intro) +
      "</p>" +
      '<div style="display:flex;gap:8px;align-items:stretch;">' +
      '<input id="nt-cc-input" readonly aria-label="' +
      T.label +
      '" value="' +
      escapeAttr(code) +
      '" style="flex:1;font:600 14px ui-monospace,Menlo,monospace;padding:12px;' +
      "border:2px solid #cbd5e1;border-radius:10px;color:#0f172a;" +
      'background:#f8fafc;overflow-x:auto;" />' +
      '<button id="nt-cc-copy" type="button"' +
      ' style="background:#F2A93B;color:#12355b;font-weight:800;border:0;' +
      'border-radius:10px;padding:0 16px;cursor:pointer;font-size:14px;">' +
      T.copy +
      "</button>" +
      "</div>" +
      '<ol style="margin:14px 0 0;padding-left:20px;color:#334155;font-size:13px;line-height:1.7;">' +
      "<li>" +
      (asking ? [T.steps[0], T.paste, T.steps[2]] : T.steps).join("</li><li>") +
      "</li>" +
      "</ol>" +
      '<p style="margin:10px 0 0;color:#64748b;font-size:13px;">' +
      T.score +
      "<strong>" +
      payload.s +
      (typeof payload.m === "number" ? "/" + payload.m : "") +
      "</strong>" +
      (typeof payload.pc === "number" ? " (" + payload.pc + "%)" : "") +
      "." +
      "</p>" +
      '<div style="text-align:right;margin-top:18px;">' +
      '<button id="nt-cc-close" type="button"' +
      ' style="background:transparent;color:#475569;border:0;cursor:pointer;' +
      'font-size:14px;font-weight:600;">' +
      T.close +
      "</button>" +
      "</div></div></div>";

    document.body.appendChild(card);

    var input = card.querySelector("#nt-cc-input");
    var copyBtn = card.querySelector("#nt-cc-copy");
    var closeBtn = card.querySelector("#nt-cc-close");

    var nameField = null;
    if (remake) {
      var box = global.NeftCanvasCodec.nameBox(
        lang,
        function (name) {
          code = remake(name);
          input.value = code;
          return code;
        },
        function () {
          copyBtn.focus();
        },
      );
      card.querySelector("#nt-cc-name").appendChild(box);
      nameField = box.querySelector("input");
    }

    var flagCopied = function () {
      copyBtn.textContent = T.copied;
      setTimeout(function () {
        copyBtn.textContent = T.copy;
      }, 1600);
    };
    var doCopy = function () {
      var done = function () {
        flagCopied();
      };
      if (global.navigator && global.navigator.clipboard) {
        return global.navigator.clipboard
          .writeText(code)
          .then(done)
          .catch(function () {
            try {
              input.select();
              document.execCommand("copy");
            } catch (_e) {}
            done();
          });
      }
      try {
        input.select();
        document.execCommand("copy");
      } catch (_e) {}
      done();
      return Promise.resolve();
    };

    var close = function () {
      document.removeEventListener("keydown", onKeydown, true);
      card.remove();
      try {
        if (previouslyFocused && document.contains(previouslyFocused)) {
          previouslyFocused.focus();
        }
      } catch (_e) {}
    };

    function focusables() {
      return nameField ? [nameField, input, copyBtn, closeBtn] : [copyBtn, input, closeBtn];
    }
    function onKeydown(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === "Tab") {
        // Trap focus inside the dialog.
        var items = focusables();
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];
        var active = document.activeElement;
        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        } else if (items.indexOf(active) === -1) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    copyBtn.addEventListener("click", function () {
      doCopy();
    });
    closeBtn.addEventListener("click", close);
    card.addEventListener("click", function (e) {
      if (e.target === card) close();
    });
    document.addEventListener("keydown", onKeydown, true);

    // Move focus into the dialog for keyboard/screen-reader users.
    try {
      (asking ? nameField : copyBtn).focus();
    } catch (_e) {}

    // Auto-copy on completion so the student only has to paste into Canvas.
    // The finish event usually follows a click, so the clipboard gesture is
    // honored; if blocked, the Copy button still works.
    if (!asking) doCopy();
  }

  /**
   * Show the completion code for a graded result. Safe to call more than once
   * (idempotent) and from either the engine or the bridge.
   */
  function show(payload, look) {
    try {
      payload = payload || {};
      // Normalize to the codec's input shape.
      var norm = {
        studentName: payload.studentName || "",
        classPeriod: payload.classPeriod || "",
        activityId: payload.activityId || "activity",
        activityTitle: payload.activityTitle || payload.activityId || "Activity",
        score: payload.score,
        maxScore: payload.maxScore,
        percent: payload.percent,
        stars: payload.stars,
      };
      // Callers that report score/maxScore without a percent would otherwise
      // encode pc:null and show students "(null%)" — derive it instead.
      if (typeof norm.percent !== "number" && Number(norm.maxScore) > 0) {
        norm.percent = Math.round((Number(norm.score) / Number(norm.maxScore)) * 100);
      }
      // Always tell a parent frame the score (SCORM auto-grading / embeds).
      reportToParent(norm);
      // Inside a SCORM package the grade is automatic — skip the manual UI.
      if (isScormLaunch()) return;
      if (global.NT_DISABLE_CANVAS_CODE) return;
      if (document.getElementById(MODAL_ID)) return; // already shown
      // Defer to the standalone canvas-bridge popup if it already rendered one,
      // so an activity that wires both systems never stacks two code modals.
      if (document.getElementById("nt-canvas-bridge-code")) return;
      ensureCodec().then(function (codec) {
        if (!codec) return;
        // A page with no name field of its own can ask here. Never when the name is known.
        var remake = null;
        if (look && look.askName && codec.nameBox && !String(norm.studentName).trim()) {
          remake = function (name) {
            norm.studentName = name;
            return codec.encode(norm);
          };
        }
        var code = remake ? remake(codec.savedName()) : codec.encode(norm);
        var card = codec.decode(code).payload || {};
        var wait = Number(look && look.delay) || 0;
        var draw = function () {
          // The bridge's own card holds the finished-everything code; it always wins.
          if (global.__ntBridgeCard || document.getElementById("nt-canvas-bridge-code")) return;
          render(code, card, look && look.lang, remake);
        };
        if (!(wait > 0)) return draw();
        // Wait for the ending to be seen, or for "nt-code-now": the student is moving on.
        var drawn = false;
        var once = function () {
          if (drawn) return;
          drawn = true;
          global.removeEventListener("nt-code-now", once);
          draw();
        };
        global.addEventListener("nt-code-now", once);
        setTimeout(once, wait);
      });
    } catch (_e) {
      /* never break the activity */
    }
  }

  var api = { show: show, isScormLaunch: isScormLaunch, MODAL_ID: MODAL_ID };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.NeftCanvasCodeUI = api;
})(typeof window !== "undefined" ? window : this);
