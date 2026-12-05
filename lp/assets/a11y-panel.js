// The one settings panel for the access profile (text size, spacing, font, colors, motion, ruler, tap-to-hear,
// read-aloud voice and speed). Loaded on first open by lpA11y.openPanel(); every header or footer button just
// carries data-a11y-open. A native <dialog> gives the focus trap, Esc and inert background. Each change is saved
// and applied at once, so the sample paragraph is the live preview. English and Spanish; the Spanish is a machine
// draft and says so on screen.
(function () {
  "use strict";
  var A = window.lpA11y;
  if (!A || A.showPanel) return;
  var root = document.documentElement;
  var dialog = null;
  var opener = null;
  // The registry default decides whether the low-data switch is offered (kill switch). Read from the committed file,
  // never over the network. If the flag is off, any saved low-data choice is cleared so nothing stays stuck on.
  var lowDataAllowed = true;
  import("/shared/flags/index.js")
    .then(function (m) {
      if (m.isEnabled("low_data_mode", { env: "production", trustedIds: false })) return;
      lowDataAllowed = false;
      A.set({ lowData: false });
      if (dialog && dialog.open) render();
    })
    .catch(function () {});

  var T = {
    title: ["Display and reading", "Pantalla y lectura"],
    close: ["Close", "Cerrar"],
    sample: [
      "Lighthouses guide ships safely home. Read this line and see how it feels.",
      "Los faros guían a los barcos a casa. Lee esta línea y mira cómo se siente.",
    ],
    size: ["Text size", "Tamaño del texto"],
    line: ["Space between lines", "Espacio entre líneas"],
    letter: ["Space between letters", "Espacio entre letras"],
    normal: ["Normal", "Normal"],
    roomy: ["Roomy", "Amplio"],
    airy: ["Extra roomy", "Muy amplio"],
    font: ["Font", "Letra"],
    standard: ["Standard", "Estándar"],
    friendly: ["Reading-friendly (Lexend)", "Fácil de leer (Lexend)"],
    theme: ["Colors", "Colores"],
    themeNote: ["This page keeps its own colors. Colors change on the practice pages, the lab and the Teacher Hub.", "Esta página conserva sus colores. Los colores cambian en las páginas de práctica, el laboratorio y el Centro para docentes."],
    default: ["Classic", "Clásico"],
    dark: ["Dark", "Oscuro"],
    paper: ["Warm paper", "Papel cálido"],
    calm: ["Cool calm", "Calma fresca"],
    contrast: ["High contrast", "Alto contraste"],
    motion: ["Reduce motion", "Reducir el movimiento"],
    motionHint: ["Stops animations and fades.", "Detiene animaciones y desvanecimientos."],
    motionDevice: [
      "Your device already asks for less motion.",
      "Tu dispositivo ya pide menos movimiento.",
    ],
    lowData: ["Low-data mode", "Modo de pocos datos"],
    lowDataHint: [
      "Skips decorative pictures and motion, and loads audio only when you tap play. Saves mobile data.",
      "Omite imágenes decorativas y movimiento, y carga el audio solo cuando tocas reproducir. Ahorra datos móviles.",
    ],
    lowDataDevice: [
      "Your device is asking to save data, so this is on. Turn it off here to see all pictures.",
      "Tu dispositivo pide ahorrar datos, así que está activado. Desactívalo aquí para ver todas las imágenes.",
    ],
    lowDataOn: ["Low-data mode on", "Modo de pocos datos activado"],
    lowDataOff: ["Low-data mode off", "Modo de pocos datos desactivado"],
    ruler: ["Reading ruler", "Regla de lectura"],
    rulerHint: [
      "Dims everything except the line you are reading.",
      "Atenúa todo menos la línea que lees.",
    ],
    tap: ["Tap a sentence to hear it", "Toca una oración para oírla"],
    tapHint: [
      "Click or tap a paragraph on the page to hear it read.",
      "Toca un párrafo de la página para oírlo.",
    ],
    voice: ["Voice (English)", "Voz (inglés)"],
    voiceEs: ["Voice (Spanish)", "Voz (español)"],
    auto: ["Automatic (best on this device)", "Automática (la mejor de este dispositivo)"],
    recorded: [
      "Recorded voice (same on every device, standard quality)",
      "Voz grabada (igual en todos los dispositivos, calidad estándar)",
    ],
    rate: ["Reading speed", "Velocidad de lectura"],
    hear: ["Hear a sample", "Escuchar una muestra"],
    readPage: ["Read this page aloud", "Leer esta página en voz alta"],
    stopReading: ["Stop reading", "Dejar de leer"],
    sampleSpeech: ["Hello! This is how I will read to you.", "¡Hola! Así te voy a leer."],
    noSpeech: [
      "Read-aloud is not available in this browser.",
      "La lectura en voz alta no está disponible en este navegador.",
    ],
    reset: ["Reset all", "Restablecer todo"],
    done: ["Done", "Listo"],
    saved: [
      "Saved on this device only. Never sent anywhere.",
      "Se guarda solo en este dispositivo. No se envía a ningún sitio.",
    ],
    draft: [
      "Spanish text is a machine draft and has not been reviewed.",
      "El texto en español es un borrador automático y no se ha revisado.",
    ],
    resetDone: ["Display settings reset", "Ajustes restablecidos"],
  };
  var es = function () {
    return /^es/i.test(root.lang || "") || root.getAttribute("data-ui-lang") === "es";
  };
  var t = function (k) {
    return T[k][es() ? 1 : 0];
  };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  function radios(name, values, labelOf, extra) {
    var cur = A.get()[name];
    return values
      .map(function (v) {
        return (
          '<label class="a11y-opt ' +
          (extra || "") +
          '"><input type="radio" name="' +
          name +
          '" value="' +
          v +
          '"' +
          (String(cur) === String(v) ? " checked" : "") +
          "><span>" +
          labelOf(v) +
          "</span></label>"
        );
      })
      .join("");
  }
  function group(name, legend, body) {
    return (
      '<fieldset class="a11y-group"><legend>' +
      t(legend) +
      '</legend><div class="a11y-row">' +
      body +
      "</div></fieldset>"
    );
  }
  function voiceSelect(key, lang) {
    var voices =
      "speechSynthesis" in window
        ? window.speechSynthesis.getVoices().filter(function (v) {
            return new RegExp("^" + lang + "(-|_|$)", "i").test(v.lang);
          })
        : [];
    var cur = A.get()[key];
    var opts =
      '<option value="">' +
      esc(t("auto")) +
      "</option>" +
      '<option value="recorded"' +
      (cur === "recorded" ? " selected" : "") +
      ">" +
      esc(t("recorded")) +
      "</option>" +
      voices
        .map(function (v) {
          return (
            '<option value="' +
            esc(v.voiceURI || v.name) +
            '"' +
            (v.voiceURI === cur || v.name === cur ? " selected" : "") +
            ">" +
            esc(v.name + " (" + v.lang + ")") +
            "</option>"
          );
        })
        .join("");
    return (
      '<div class="a11y-field"><label for="a11y-' +
      key +
      '">' +
      t(key) +
      '</label><select id="a11y-' +
      key +
      '" name="' +
      key +
      '">' +
      opts +
      "</select></div>"
    );
  }
  function sw(name, label, hint, on, disabled) {
    return (
      '<label class="a11y-switch"><input type="checkbox" name="' +
      name +
      '"' +
      (on ? " checked" : "") +
      (disabled ? " disabled" : "") +
      "><span><strong>" +
      t(label) +
      "</strong><small>" +
      hint +
      "</small></span></label>"
    );
  }

  function render() {
    var p = A.get();
    var r = A.resolved();
    var device = r.reduceMotion && !p.reduceMotion;
    var spacingName = function (v) {
      return t(v);
    };
    var sizes = radios(
      "size",
      A.SCHEMA.size.values,
      function (v) {
        return (
          '<span class="a11y-a a11y-a' +
          v +
          '" aria-hidden="true">A</span><span class="a11y-sr">' +
          v +
          "%</span>"
        );
      },
      "a11y-size",
    );
    var themes = A.SCHEMA.theme.values
      .map(function (v) {
        return (
          '<label class="a11y-opt a11y-theme" data-theme-card="' +
          v +
          '"><input type="radio" name="theme" value="' +
          v +
          '"' +
          (r.theme === v ? " checked" : "") +
          '><span class="a11y-swatch" aria-hidden="true"></span><span>' +
          t(v) +
          "</span></label>"
        );
      })
      .join("");
    var speech = "speechSynthesis" in window;
    dialog.lang = es() ? "es" : "en";
    dialog.innerHTML =
      '<form method="dialog" class="a11y-sheet" data-a11y-form>' +
      '<header class="a11y-head"><h2 id="a11y-title">' +
      t("title") +
      '</h2><button class="a11y-close" value="close" aria-label="' +
      t("close") +
      '">×</button></header>' +
      '<p class="a11y-sample reading" id="a11y-sample">' +
      t("sample") +
      "</p>" +
      group("size", "size", sizes) +
      (root.hasAttribute("data-a11y-themed") ? group("theme", "theme", themes) : '<p class="a11y-note">' + t("themeNote") + "</p>") +
      group("line", "line", radios("line", A.SCHEMA.line.values, spacingName)) +
      group("letter", "letter", radios("letter", A.SCHEMA.letter.values, spacingName)) +
      group("font", "font", radios("font", A.SCHEMA.font.values, spacingName)) +
      '<div class="a11y-group a11y-switches">' +
      sw(
        "reduceMotion",
        "motion",
        device ? t("motionDevice") : t("motionHint"),
        r.reduceMotion,
        device,
      ) +
      (lowDataAllowed
        ? sw(
            "lowData",
            "lowData",
            r.lowData && !p.lowData ? t("lowDataDevice") : t("lowDataHint"),
            r.lowData,
          )
        : "") +
      sw("ruler", "ruler", t("rulerHint"), p.ruler) +
      sw("tap", "tap", t("tapHint"), p.tap) +
      "</div>" +
      '<div class="a11y-group a11y-voice">' +
      (speech
        ? voiceSelect("voice", "en") +
          voiceSelect("voiceEs", "es") +
          '<div class="a11y-field"><label for="a11y-rate">' +
          t("rate") +
          ' <output id="a11y-rate-out">' +
          p.rate +
          "×</output></label>" +
          '<input id="a11y-rate" type="range" name="rate" min="' +
          A.SCHEMA.rate.min +
          '" max="' +
          A.SCHEMA.rate.max +
          '" step="' +
          A.SCHEMA.rate.step +
          '" value="' +
          p.rate +
          '"></div>' +
          '<button type="button" class="a11y-btn" data-a11y-hear>' +
          t("hear") +
          '</button><button type="button" class="a11y-btn" data-a11y-readpage>' +
          t(A.isReading && A.isReading() ? "stopReading" : "readPage") +
          "</button>"
        : "<p>" + t("noSpeech") + "</p>") +
      "</div>" +
      '<footer class="a11y-foot"><button type="button" class="a11y-btn" data-a11y-reset>' +
      t("reset") +
      '</button><button class="a11y-btn a11y-primary" value="close">' +
      t("done") +
      "</button></footer>" +
      '<p class="a11y-note">' +
      t("saved") +
      '</p><p class="a11y-note" data-a11y-draft' +
      (es() ? "" : " hidden") +
      ">" +
      t("draft") +
      "</p>" +
      "</form>";
  }

  function announce(msg) {
    var live = document.getElementById("a11y-live");
    if (!live) {
      live = document.createElement("div");
      live.id = "a11y-live";
      live.className = "a11y-sr";
      live.setAttribute("role", "status");
      document.body.append(live);
    }
    live.textContent = "";
    setTimeout(function () {
      live.textContent = msg;
    }, 30);
  }

  function build() {
    A.loadStyles();
    dialog = document.createElement("dialog");
    dialog.className = "a11y-dialog";
    dialog.setAttribute("aria-labelledby", "a11y-title");
    document.body.append(dialog);
    dialog.addEventListener("close", function () {
      A.stopSpeaking && A.stopSpeaking();
      dialog.innerHTML = "";
      if (opener && opener.isConnected) opener.focus();
    });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
      if (e.target.closest("[data-a11y-reset]")) {
        A.reset();
        render();
        announce(t("resetDone"));
      }
      if (e.target.closest("[data-a11y-readpage]")) {
        dialog.close();
        A.loadExtras().then(function () {
          A.toggleReadPage();
        });
      }
      if (e.target.closest("[data-a11y-hear]")) {
        A.loadExtras().then(function () {
          var lang = es() ? "es" : "en";
          A.speak(t("sampleSpeech"), { lang: lang });
        });
      }
    });
    dialog.addEventListener("input", function (e) {
      var el = e.target;
      if (el.name === "rate")
        dialog.querySelector("#a11y-rate-out").textContent = Number(el.value) + "×";
    });
    dialog.addEventListener("change", function (e) {
      var el = e.target;
      if (!el.name) return;
      var value = el.type === "checkbox" ? el.checked : el.value;
      if (el.name === "lowData") announce(t(value ? "lowDataOn" : "lowDataOff"));
      A.set(
        (function (o) {
          o[el.name] = value;
          return o;
        })({}),
      );
    });
    if ("speechSynthesis" in window)
      window.speechSynthesis.addEventListener("voiceschanged", function () {
        if (dialog.open) render();
      });
  }

  A.showPanel = function (from) {
    if (!dialog) build();
    opener = from || document.activeElement;
    render();
    if (!dialog.open) dialog.showModal();
    var first = dialog.querySelector("input:checked") || dialog.querySelector("input");
    if (first) first.focus();
  };
})();
