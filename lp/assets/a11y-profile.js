// The Language Page access profile: the one place that stores and applies text size, spacing, font, motion,
// colors, reading ruler, tap-to-hear and the read-aloud voice and speed. Classic script on purpose: it runs
// render-blocking in <head> on every surface (front layer, ACCESS Practice Lab, teacher studios, family pages),
// so the saved choices are on <html> before first paint. Keep it small; the panel and the ruler load on demand.
//
// Storage: one key, `lp:a11y`, {"v":1, ...explicit choices}. Device only; never sent anywhere. A key is stored only
// after the person changes it, so a choice the person never made keeps following the device (reduced motion,
// more contrast). Anything missing or invalid falls back to the default, so stale data cannot break a page.
// lowData (data saver) follows navigator.connection.saveData until the person chooses.
// Public API: window.lpA11y = { get, resolved, set, reset, subscribe, openPanel, loadExtras, loadStyles, SCHEMA };
// a11y-extras.js adds speak, speakChunks, stopSpeaking, toggleReadPage, isReading; a11y-panel.js adds showPanel.
(function () {
  "use strict";
  var KEY = "lp:a11y";
  var SCHEMA = {
    size: { values: [90, 100, 115, 130, 150, 175], def: 100 },
    line: { values: ["normal", "roomy", "airy"], def: "normal" },
    letter: { values: ["normal", "roomy", "airy"], def: "normal" },
    font: { values: ["standard", "friendly"], def: "standard" },
    theme: { values: ["default", "dark", "paper", "calm", "contrast"], def: "default" },
    reduceMotion: { bool: true, def: false },
    ruler: { bool: true, def: false },
    tap: { bool: true, def: false },
    lowData: { bool: true, def: false },
    rate: { min: 0.6, max: 1.4, step: 0.05, def: 0.9 },
    voice: { text: true, def: "" },
    voiceEs: { text: true, def: "" },
  };
  // Keys only the old per-tool controls wrote. They are removed once their values are in lp:a11y. Keys shared with
  // other data (accessPracticeLab:v1:prefs, bcpssTeachers:v1:comfort) are left alone and no longer read.
  var LEGACY_KEYS = ["lp:display", "lp:voice", "lp:rate", "accessPracticeLab:v1:comfort", "bcpss-studio:prefs:readable"];
  var ATTR = { size: "size", line: "line", letter: "letter", font: "font", theme: "theme" };
  var root = document.documentElement;
  var listeners = [];
  var stored = {};
  var base = (document.currentScript && document.currentScript.src) || "";

  function ls() {
    try {
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }
  function media(q) {
    try {
      return !!window.matchMedia && window.matchMedia(q).matches;
    } catch (e) {
      return false;
    }
  }

  /** The valid form of one value, or undefined when it is not allowed. */
  function check(key, value) {
    var s = SCHEMA[key];
    if (!s) return undefined;
    if (s.values) {
      if (typeof s.def === "number") value = Number(value);
      return s.values.indexOf(value) > -1 ? value : undefined;
    }
    if (s.bool) return typeof value === "boolean" ? value : undefined;
    if (s.text) return typeof value === "string" && value.length <= 160 ? value : undefined;
    value = Number(value);
    if (!isFinite(value)) return undefined;
    return Math.round(Math.min(s.max, Math.max(s.min, value)) / s.step) * s.step;
  }
  function clean(raw) {
    var out = {};
    if (!raw || typeof raw !== "object") return out;
    for (var k in SCHEMA) {
      var v = check(k, raw[k]);
      if (v !== undefined) out[k] = k === "rate" ? Math.round(v * 100) / 100 : v;
    }
    return out;
  }

  /** One-time absorb of the settings the older per-tool controls saved, so nobody has to choose again. */
  function legacy(store) {
    var out = {};
    function json(key) {
      try {
        return JSON.parse(store.getItem(key) || "null") || null;
      } catch (e) {
        return null;
      }
    }
    var snap = function (n, steps) {
      return steps.reduce(function (a, b) {
        return Math.abs(b - n) < Math.abs(a - n) ? b : a;
      });
    };
    var d = json("lp:display");
    if (d) {
      if (d.size) out.size = snap((Number(d.size) / 18) * 100, SCHEMA.size.values);
      if (d.theme === "dark" || d.theme === "contrast") out.theme = d.theme;
      if (d.font === "readable") out.font = "friendly";
      if (d.spacing === "roomy") out.line = out.letter = "roomy";
      if (d.ruler === "on") out.ruler = true;
      if (d.tapHear === "on") out.tap = true;
    }
    var c = json("accessPracticeLab:v1:comfort");
    if (c) {
      if (c.theme === "paper" || c.theme === "calm" || c.theme === "contrast") out.theme = c.theme;
      if (c.lh === "roomy" || c.lh === "airy") out.line = c.lh;
      if (c.ls === "roomy" || c.ls === "airy") out.letter = c.ls;
      if (c.ruler === true) out.ruler = true;
      if (c.calm === true) out.reduceMotion = true;
    }
    var p = json("accessPracticeLab:v1:prefs");
    if (p) {
      if (Number(p.textSize)) out.size = snap(Number(p.textSize) * 100, SCHEMA.size.values);
      if (p.readingVoice) out.voice = String(p.readingVoice);
      if (p.readingVoiceEs) out.voiceEs = String(p.readingVoiceEs);
      if (Number(p.rate)) out.rate = Number(p.rate);
    }
    var v = store.getItem("lp:voice");
    var r = store.getItem("lp:rate");
    try {
      if (v) out.voice = String(JSON.parse(v));
      if (r) out.rate = Number(JSON.parse(r));
    } catch (e) {}
    var h = json("bcpssTeachers:v1:comfort");
    if (h) {
      if (h.largeText) out.size = 130;
      if (h.warmPaper) out.theme = "paper";
      if (h.highContrast) out.theme = "contrast";
      if (h.roomySpacing) out.line = out.letter = "roomy";
      if (h.readingRuler) out.ruler = true;
      if (h.calmMotion) out.reduceMotion = true;
    }
    if (json("bcpss-studio:prefs:readable") === true) {
      out.font = "friendly";
      if (!out.line) out.line = "roomy";
    }
    return clean(out);
  }

  function read() {
    var store = ls();
    if (!store) return {};
    var raw = null;
    try {
      raw = JSON.parse(store.getItem(KEY));
    } catch (e) {}
    if (raw && raw.v === 1) return clean(raw);
    var migrated = {};
    try {
      migrated = legacy(store);
    } catch (e) {}
    if (Object.keys(migrated).length) {
      save(migrated);
      LEGACY_KEYS.forEach(function (k) {
        try {
          store.removeItem(k);
        } catch (e) {}
      });
    }
    return migrated;
  }
  function save(next) {
    var store = ls();
    if (!store) return;
    try {
      if (Object.keys(next).length)
        store.setItem(KEY, JSON.stringify(Object.assign({ v: 1 }, next)));
      else store.removeItem(KEY);
    } catch (e) {}
  }

  /** The profile with defaults filled in (what the panel shows). */
  function get() {
    var out = {};
    for (var k in SCHEMA) out[k] = k in stored ? stored[k] : SCHEMA[k].def;
    return out;
  }
  function saveData() {
    var c = window.navigator && window.navigator.connection;
    return !!(c && c.saveData === true);
  }
  /** What is applied: the device's own reduced-motion, contrast and data-saver requests fill in what the person has not chosen. */
  function resolved() {
    var out = get();
    if (!("lowData" in stored) && saveData()) out.lowData = true;
    if (!("reduceMotion" in stored) && media("(prefers-reduced-motion: reduce)"))
      out.reduceMotion = true;
    if (
      !("theme" in stored) &&
      (media("(prefers-contrast: more)") || media("(forced-colors: active)"))
    )
      out.theme = "contrast";
    return out;
  }

  function apply() {
    var p = resolved();
    for (var k in ATTR) {
      var name = "data-a11y-" + ATTR[k];
      if (p[k] !== SCHEMA[k].def) root.setAttribute(name, p[k]);
      else root.removeAttribute(name);
    }
    root.toggleAttribute("data-a11y-motion", p.reduceMotion);
    if (p.reduceMotion) root.setAttribute("data-a11y-motion", "reduce");
    root.toggleAttribute("data-a11y-ruler", p.ruler);
    root.toggleAttribute("data-a11y-tap", p.tap);
    root.toggleAttribute("data-a11y-lowdata", p.lowData);
    if (p.ruler || p.tap) extras();
    if (p.lowData && base) load("a11y-lowdata").catch(function () {});
  }
  var loading = {};
  /** Load a sibling script once ("a11y-extras", "a11y-panel" or "a11y-lowdata"). */
  function load(name) {
    if (!loading[name])
      loading[name] = new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = base.replace(/a11y-profile\.js.*$/, name + ".js");
        s.onload = resolve;
        s.onerror = function () {
          delete loading[name];
          reject(new Error(name + " failed to load"));
        };
        (document.head || root).append(s);
      });
    return loading[name];
  }
  var stylesLoaded = false;
  /** The sheet for the panel, ruler, tap-to-hear highlight and floating button (kept out of the sheet every page loads). */
  function loadStyles() {
    if (stylesLoaded || !base) return;
    stylesLoaded = true;
    var l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = base.replace(/a11y-profile\.js.*$/, "a11y-panel.css");
    (document.head || root).append(l);
  }
  function extras() {
    return base ? load("a11y-extras") : Promise.resolve();
  }

  function emit(changed) {
    var p = get();
    listeners.slice().forEach(function (fn) {
      try {
        fn(p, changed);
      } catch (e) {}
    });
  }
  function set(patch) {
    var changed = [];
    var next = Object.assign({}, stored);
    for (var k in patch || {}) {
      var v = check(k, patch[k]);
      if (v === undefined || next[k] === v) continue;
      next[k] = k === "rate" ? Math.round(v * 100) / 100 : v;
      changed.push(k);
    }
    if (!changed.length) return get();
    stored = next;
    save(stored);
    apply();
    emit(changed);
    return get();
  }
  function reset() {
    var changed = Object.keys(stored);
    stored = {};
    save(stored);
    apply();
    if (changed.length) emit(changed);
    return get();
  }
  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (f) {
        return f !== fn;
      });
    };
  }
  function openPanel(opener) {
    return load("a11y-panel").then(function () {
      return window.lpA11y.showPanel(opener);
    });
  }

  stored = read();
  apply();
  window.lpA11y = {
    get: get,
    resolved: resolved,
    set: set,
    reset: reset,
    subscribe: subscribe,
    openPanel: openPanel,
    loadExtras: extras,
    loadStyles: loadStyles,
    SCHEMA: SCHEMA,
  };

  // The device can change while a page is open, and another tab can save a choice.
  var conn = window.navigator && window.navigator.connection;
  if (conn && conn.addEventListener)
    conn.addEventListener("change", function () {
      if (!("lowData" in stored)) (apply(), emit(["lowData"]));
    });
  window.addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    stored = read();
    apply();
    emit(Object.keys(SCHEMA));
  });
  // A page with no Display control of its own (a studio app, a family page) gets one floating button.
  document.addEventListener("DOMContentLoaded", function () {
    if (document.querySelector("[data-a11y-open]")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "a11y-fab";
    b.setAttribute("data-a11y-open", "");
    b.setAttribute("aria-haspopup", "dialog");
    var es = /^es/i.test(root.lang || "");
    b.setAttribute("aria-label", es ? "Pantalla y lectura" : "Display and reading");
    b.textContent = "Aa";
    loadStyles();
    document.body.append(b);
  });
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest && e.target.closest("[data-a11y-open]");
    if (t) openPanel(t);
  });
})();
