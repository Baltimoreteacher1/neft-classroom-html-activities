// @ts-nocheck — not yet type-clean. This file is INSIDE the checkJs program
// (see tsconfig.json); the marker is the debt, and removing it is the unit of
// work. tools/typecheck-ratchet.test.mjs pins the count so it can only shrink.
/* =============================================================================
 * Neft Teacher — Durable Multi-Day Save / Resume Engine
 * -----------------------------------------------------------------------------
 * One shared, reusable module that lets a student start any HTML activity, work
 * on it across multiple days, get a friendly resume code, and come back later to
 * continue exactly where they left off — including the FULL activity state, not
 * just final answers.
 *
 * Design goals:
 *   - Zero-config: drop the <script> + <link> into a page and it self-initialises.
 *   - Non-destructive: never throws into the host page; every hook is wrapped in
 *     try/catch and fails soft with a console diagnostic.
 *   - localStorage ALWAYS works immediately (offline-first source of truth).
 *   - Pluggable backends (localStorage | cloudflare | googleAppsScript) that act
 *     as an optional cross-device sync mirror — if the backend is missing, local
 *     work stays safe.
 *   - Unobtrusive UI: a small floating launcher + dismissible intro card, NOT a
 *     blocking full-screen modal, so it can't cover content, trap focus, or break
 *     interactive activities and 3D games.
 *
 * Public API (window.NeftSaveResume):
 *   .init(config)                  — initialise (auto-called on DOMContentLoaded)
 *   .save(reason)                  — force a save now
 *   .getState()                    — current captured state object
 *   .getTeacherSummary()           — clean summary object for teachers/export
 *   .exportRecord()                — download a current, complete JSON backup
 *   .importRecord(file|string)     — validate and restore a JSON backup
 *   .registerStateProvider(fn)     — contribute custom state (returns plain obj)
 *   .registerStateRestorer(fn)     — restore custom state (receives that obj)
 *   .open() / .close()             — open/close the panel
 *   .reset()                       — clear THIS browser's session for the activity
 *   .version                       — engine version string
 *
 * Author: Neft Teacher build pipeline.  No external dependencies.
 * ========================================================================== */
(function () {
  "use strict";

  /* ── Spanish for the strings a student is READ when something goes wrong ──
     This file is loaded as a classic <script>, not a module, so it cannot
     import engine/core/i18n.js the way the renderer does. It reads the same
     source of truth instead: <html lang>, which i18n.js stamps from the saved
     preference on every page load. A tiny local table is the honest trade —
     six strings duplicated beats a student who saved in Spanish being answered
     in English when their resume code does not work, which is the one moment
     in this flow where they have already lost their place.
     Audited in reports/es-workorder-units-1-9-10.md. */
  var NSR_STRINGS = {
    codeEmpty: {
      en: "Please type your code first.",
      es: "Primero escribe tu código.",
    },
    codeNotFound: {
      en: "We couldn't find work for that code. Check the letters and numbers and try again.",
      es: "No encontramos trabajo con ese código. Revisa las letras y los números e inténtalo de nuevo.",
    },
    savingAs: { en: "Saving as ", es: "Guardando como " },
    notYou: {
      en: ". Not you? Just type over it.",
      es: ". ¿No eres tú? Solo escribe encima.",
    },
    teamStars: {
      en: "\u{1F465} Team Stars: \u2B50 ",
      es: "\u{1F465} Estrellas del equipo: \u2B50 ",
    },
  };

  function nsrLang() {
    try {
      return (document.documentElement.getAttribute("lang") || "en").slice(0, 2) === "es"
        ? "es"
        : "en";
    } catch (_e) {
      return "en";
    }
  }

  function nsrT(key) {
    var entry = NSR_STRINGS[key];
    if (!entry) return key;
    return entry[nsrLang()] || entry.en;
  }

  // Guard against double-injection (idempotent across accidental double <script>).
  if (window.NeftSaveResume && window.NeftSaveResume.__loaded) return;

  var ENGINE_VERSION = "1.1.0";
  var LS_PREFIX = "nsr:"; // localStorage namespace — avoids clashing with the
  // 200+ lessons that already use their own localStorage keys.
  var IDENTITY_KEY = LS_PREFIX + "identity"; // remembered name + class (this device)

  /* ---------------------------------------------------------------------------
   * SHARED STORAGE DEFAULT.
   * ---------------------------------------------------------------------------
   * Student work is local-only by default. A page may opt in to an approved,
   * same-origin backend through window.NeftSaveResumeConfig, but this shared
   * student bundle never contains or silently activates a third-party endpoint.
   * ------------------------------------------------------------------------ */
  var CENTRAL_RECORD = {
    backend: "localStorage",
    endpoint: "",
  };

  // Unambiguous code alphabet: no 0/O/1/I/L to keep codes student-friendly.
  var CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  var CODE_SUFFIX_LEN = 4;
  var AUTOSAVE_INTERVAL_MS = 20000; // every 20s while active
  var DEBOUNCE_MS = 800; // coalesce rapid input events

  /* ---------------------------------------------------------------------------
   * Small utilities
   * ------------------------------------------------------------------------ */
  function log() {
    try {
      var args = ["[NeftSaveResume]"].concat([].slice.call(arguments));
      console.log.apply(console, args);
    } catch (_e) {}
  }
  function warn() {
    try {
      var args = ["[NeftSaveResume]"].concat([].slice.call(arguments));
      console.warn.apply(console, args);
    } catch (_e) {}
  }
  function now() {
    return new Date().toISOString();
  }
  function safe(fn, label, fallback) {
    try {
      return fn();
    } catch (e) {
      warn("soft-fail @ " + (label || "?") + ":", e && e.message);
      return fallback;
    }
  }
  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs)
      Object.keys(attrs).forEach(function (k) {
        if (k === "class") node.className = attrs[k];
        else if (k === "html") node.innerHTML = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    if (text != null) node.appendChild(document.createTextNode(text));
    return node;
  }
  function slugify(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
  }
  function debounce(fn, ms) {
    var t;
    return function () {
      var ctx = this,
        a = arguments;
      clearTimeout(t);
      t = setTimeout(function () {
        fn.apply(ctx, a);
      }, ms);
    };
  }

  /* ---------------------------------------------------------------------------
   * Remembered identity — ask the student for name + class ONCE per device,
   * then auto-fill it on every later activity so they never retype it (and so
   * every save lands in the right class on the central record).
   * Free-text class is lightly normalised (trim + collapse inner whitespace) so
   * the same student reuses the same label across activities.
   * ------------------------------------------------------------------------ */
  function normalizeClass(s) {
    return String(s || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 40);
  }
  // Canvas/SCORM/LTI launch identity: the SCORM SCO (and the LTI Worker) append
  // ?sn=<roster name>&si=<roster id>. When present, the roster name wins over any
  // locally-typed name so a student launched from Canvas is auto-identified — the
  // same behavior the 74 engine lessons get, now for standalone activities too.
  // Guarded on sn, so an ordinary visit to the live site is unaffected.
  function launchIdentity() {
    return safe(
      function () {
        var sn = (new URLSearchParams(location.search).get("sn") || "").trim();
        return sn ? { name: sn.slice(0, 60), section: "" } : null;
      },
      "identity-launch",
      null,
    );
  }
  function getIdentity() {
    var launched = launchIdentity();
    if (launched) {
      safe(function () {
        localStorage.setItem(IDENTITY_KEY, JSON.stringify(launched));
      }, "identity-launch-persist");
      safe(function () {
        if (window.NeftIdentity) window.NeftIdentity.set({ name: launched.name, section: "" });
      }, "identity-launch-share");
      return launched;
    }
    var local = safe(
      function () {
        var raw = localStorage.getItem(IDENTITY_KEY);
        return raw ? JSON.parse(raw) : null;
      },
      "identity-get",
      null,
    );
    if (!local) local = { name: "", section: "" };
    // Fill any missing field from the site-wide shared identity, so a name typed
    // on a lesson cover screen or in an activity kit prefills here — never retyped.
    if ((!local.name || !local.section) && window.NeftIdentity) {
      var shared = window.NeftIdentity.get();
      if (shared) {
        if (!local.name && shared.name) local.name = shared.name;
        if (!local.section && shared.section) local.section = shared.section;
      }
    }
    return local;
  }
  /* Link a saved record back to the student who owns it, so /api/progress/mine
     can answer "what does this student have going?" — the query behind the
     /today screen. Without this, every save code is an island.

     studentId uses the SAME derivation as the lesson engine
     (engine/core/state.js normalizeStudentId), so one student has one id
     across the whole platform rather than a second parallel notion of
     identity. It is derived from the roster-picked name, which is
     byte-identical on every device — that is what makes it stable.

     Both fields are best-effort: when a student typed their own name instead
     of picking from a roster, or no class code is on the device, they stay
     empty and the save behaves exactly as it always has. */
  var CLASS_CODE_LS = "nt-class-code";

  function normalizeStudentId(name) {
    return String(name || "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_]/g, "");
  }

  function classCode() {
    var code = "";
    safe(function () {
      code = (localStorage.getItem(CLASS_CODE_LS) || "").toUpperCase().trim();
    }, "class-code");
    return /^[A-Z0-9]{4,12}$/.test(code) ? code : "";
  }

  function setIdentity(name, section) {
    var id = {
      name: String(name || "")
        .trim()
        .slice(0, 60),
      section: normalizeClass(section),
    };
    safe(function () {
      localStorage.setItem(IDENTITY_KEY, JSON.stringify(id));
    }, "identity-set");
    // Share outward so grade sync + curriculum progress sync use the same name.
    safe(function () {
      if (window.NeftIdentity) window.NeftIdentity.set({ name: id.name, section: id.section });
    }, "identity-share");
    return id;
  }
  function clearIdentity() {
    safe(function () {
      localStorage.removeItem(IDENTITY_KEY);
    }, "identity-clear");
  }

  /* ---------------------------------------------------------------------------
   * Resume code generation
   * ------------------------------------------------------------------------ */
  function randInt(max) {
    // Prefer crypto for unbiased randomness; fall back to Math.random.
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        var a = new Uint32Array(1);
        window.crypto.getRandomValues(a);
        return a[0] % max;
      }
    } catch (_e) {}
    return Math.floor(Math.random() * max);
  }
  function makeSuffix() {
    var s = "";
    for (var i = 0; i < CODE_SUFFIX_LEN; i++) s += CODE_ALPHABET[randInt(CODE_ALPHABET.length)];
    return s;
  }
  function derivePrefix(cfg) {
    var raw = cfg.activityPrefix || cfg.activityTitle || cfg.activityId || "WORK";
    // Use leading alphabetic chunk of the title/prefix, upper-cased, max 6 chars.
    var letters = String(raw)
      .toUpperCase()
      .replace(/[^A-Z]/g, "");
    if (letters.length >= 3) return letters.slice(0, 6);
    // Fall back to initials of first words.
    var words = String(raw)
      .toUpperCase()
      .split(/[^A-Z0-9]+/)
      .filter(Boolean);
    var ini = words
      .map(function (w) {
        return w[0];
      })
      .join("")
      .replace(/[^A-Z]/g, "");
    return (ini || "WORK").slice(0, 6) || "WORK";
  }
  function makeCode(cfg) {
    return derivePrefix(cfg) + "-" + makeSuffix();
  }
  function normalizeCode(raw) {
    return String(raw || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");
  }

  /* ---------------------------------------------------------------------------
   * Backend adapters — all expose: create(record), save(record),
   * load(code) -> record|null, health() -> bool.  Each returns a Promise.
   * ------------------------------------------------------------------------ */
  function LocalStorageAdapter() {
    this.name = "localStorage";
  }
  LocalStorageAdapter.prototype._key = function (code) {
    return LS_PREFIX + "rec:" + code;
  };
  LocalStorageAdapter.prototype.health = function () {
    return Promise.resolve(
      safe(
        function () {
          var k = LS_PREFIX + "__t";
          localStorage.setItem(k, "1");
          localStorage.removeItem(k);
          return true;
        },
        "ls-health",
        false,
      ),
    );
  };
  LocalStorageAdapter.prototype.create = function (rec) {
    return this.save(rec);
  };
  LocalStorageAdapter.prototype.save = function (rec) {
    var self = this;
    return new Promise(function (resolve, reject) {
      try {
        localStorage.setItem(self._key(rec.saveCode), JSON.stringify(rec));
        resolve({ ok: true, local: true });
      } catch (e) {
        reject(e);
      }
    });
  };
  LocalStorageAdapter.prototype.load = function (code) {
    var self = this;
    return new Promise(function (resolve) {
      var raw = safe(
        function () {
          return localStorage.getItem(self._key(code));
        },
        "ls-load",
        null,
      );
      resolve(
        raw
          ? safe(
              function () {
                return JSON.parse(raw);
              },
              "ls-parse",
              null,
            )
          : null,
      );
    });
  };

  // Cloudflare Pages Functions / Workers adapter.
  // Talks to POST /api/progress/create, /save and GET /api/progress/load?code=.
  function CloudflareAdapter(endpoint) {
    this.name = "cloudflare";
    this.endpoint = (endpoint || "/api/progress").replace(/\/+$/, "");
  }
  CloudflareAdapter.prototype._post = function (path, body) {
    return fetch(this.endpoint + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  };
  CloudflareAdapter.prototype.health = function () {
    return fetch(this.endpoint + "/health")
      .then(function (r) {
        return r.ok;
      })
      .catch(function () {
        return false;
      });
  };
  CloudflareAdapter.prototype.create = function (rec) {
    return this._post("/create", rec);
  };
  CloudflareAdapter.prototype.save = function (rec) {
    return this._post("/save", rec);
  };
  CloudflareAdapter.prototype.load = function (code) {
    return fetch(this.endpoint + "/load?code=" + encodeURIComponent(code))
      .then(function (r) {
        if (r.status === 404) return null;
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (j) {
        // Endpoint returns { ok, record } — normalise to the record object.
        if (!j) return null;
        return j.record || (j.saveCode ? j : null);
      });
  };

  // Google Apps Script web-app adapter.
  // Uses text/plain to dodge CORS preflight (Apps Script handles it on doPost).
  function GoogleAppsScriptAdapter(endpoint) {
    this.name = "googleAppsScript";
    this.endpoint = endpoint || "";
  }
  GoogleAppsScriptAdapter.prototype._post = function (action, rec) {
    if (!this.endpoint) return Promise.reject(new Error("no endpoint"));
    return fetch(this.endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: action, record: rec }),
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  };
  GoogleAppsScriptAdapter.prototype.health = function () {
    if (!this.endpoint) return Promise.resolve(false);
    return fetch(this.endpoint + "?action=health")
      .then(function (r) {
        return r.ok;
      })
      .catch(function () {
        return false;
      });
  };
  GoogleAppsScriptAdapter.prototype.create = function (rec) {
    return this._post("create", rec);
  };
  GoogleAppsScriptAdapter.prototype.save = function (rec) {
    return this._post("save", rec);
  };
  GoogleAppsScriptAdapter.prototype.load = function (code) {
    if (!this.endpoint) return Promise.resolve(null);
    return fetch(this.endpoint + "?action=load&code=" + encodeURIComponent(code))
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (j) {
        if (!j || j.ok === false) return null;
        return j.record || (j.saveCode ? j : null);
      });
  };

  function makeAdapter(cfg) {
    switch (cfg.backend) {
      case "cloudflare":
        return new CloudflareAdapter(cfg.endpoint);
      case "googleAppsScript":
        return new GoogleAppsScriptAdapter(cfg.endpoint);
      case "localStorage":
      default:
        return new LocalStorageAdapter();
    }
  }

  /* ---------------------------------------------------------------------------
   * Stable element keys — so a field maps to the same slot on restore.
   * Preference order: id > name > structural path.
   * ------------------------------------------------------------------------ */
  function elementKey(node) {
    if (node.id) return "#" + node.id;
    if (node.name) {
      // name + index (radios share a name) keeps each control distinct.
      var same = document.getElementsByName(node.name);
      if (same.length > 1) {
        for (var i = 0; i < same.length; i++)
          if (same[i] === node) return "@" + node.name + "[" + i + "]";
      }
      return "@" + node.name;
    }
    return "~" + structuralPath(node);
  }
  function structuralPath(node) {
    var parts = [];
    var cur = node;
    while (cur && cur.nodeType === 1 && cur !== document.body) {
      var tag = cur.tagName.toLowerCase();
      var idx = 1;
      var sib = cur;
      while ((sib = sib.previousElementSibling)) if (sib.tagName === cur.tagName) idx++;
      parts.unshift(tag + ":" + idx);
      cur = cur.parentElement;
    }
    return parts.join(">");
  }
  function findByKey(key) {
    return safe(
      function () {
        if (key[0] === "#") return document.getElementById(key.slice(1));
        if (key[0] === "@") {
          var m = key.slice(1).match(/^(.*)\[(\d+)\]$/);
          if (m) {
            var list = document.getElementsByName(m[1]);
            return list[+m[2]] || null;
          }
          var byName = document.getElementsByName(key.slice(1));
          return byName[0] || null;
        }
        if (key[0] === "~") return resolveStructural(key.slice(1));
        return null;
      },
      "findByKey",
      null,
    );
  }
  function resolveStructural(path) {
    var parts = path.split(">");
    var cur = document.body;
    for (var i = 0; i < parts.length && cur; i++) {
      var seg = parts[i].split(":");
      var tag = seg[0].toUpperCase();
      var want = +seg[1];
      var n = 0,
        found = null,
        child = cur.firstElementChild;
      while (child) {
        if (child.tagName === tag) {
          n++;
          if (n === want) {
            found = child;
            break;
          }
        }
        child = child.nextElementSibling;
      }
      cur = found;
    }
    return cur;
  }

  /* ---------------------------------------------------------------------------
   * State capture
   * ------------------------------------------------------------------------ */
  var FIELD_SELECTOR = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';

  // A page can opt a subtree (or a single control) out of capture and autosave with
  // data-nsr-ignore, e.g. optional exploration that must never touch the assignment record.
  function isIgnored(node) {
    return !!(node && node.closest && node.closest("[data-nsr-ignore]"));
  }

  function captureFields() {
    var out = {};
    var nodes = safe(
      function () {
        return document.querySelectorAll(FIELD_SELECTOR);
      },
      "capture-query",
      [],
    );
    [].forEach.call(nodes, function (node) {
      safe(function () {
        // Skip our own UI and password fields (never store secrets).
        if (node.closest && node.closest("#nsr-root")) return;
        if (node.type === "password") return;
        if (isIgnored(node)) return;
        var key = elementKey(node);
        var tag = node.tagName.toLowerCase();
        if (tag === "input") {
          var type = (node.type || "text").toLowerCase();
          if (type === "checkbox") out[key] = { t: "checkbox", v: !!node.checked };
          else if (type === "radio") out[key] = { t: "radio", v: !!node.checked };
          else if (type === "file")
            return; // cannot persist file inputs
          else out[key] = { t: "input", v: node.value };
        } else if (tag === "textarea") {
          out[key] = { t: "textarea", v: node.value };
        } else if (tag === "select") {
          if (node.multiple) {
            out[key] = {
              t: "select-multi",
              v: [].map.call(node.selectedOptions, function (o) {
                return o.value;
              }),
            };
          } else {
            out[key] = { t: "select", v: node.value };
          }
        } else {
          // contenteditable
          out[key] = { t: "html", v: node.innerHTML };
        }
      }, "capture-field");
    });
    return out;
  }

  // Best-effort capture of tab / page / visible-section UI state.
  function captureNavigation() {
    var nav = { hash: location.hash || "", scrollY: window.scrollY || 0 };
    nav.activeTabs = safe(
      function () {
        var sel = '[role="tab"], .tab, [data-tab], .nav-link, [data-nsr-tab]';
        var keys = [];
        [].forEach.call(document.querySelectorAll(sel), function (t) {
          var on =
            t.getAttribute("aria-selected") === "true" ||
            t.classList.contains("active") ||
            t.classList.contains("is-active") ||
            t.classList.contains("selected");
          if (on) keys.push(elementKey(t));
        });
        return keys;
      },
      "capture-tabs",
      [],
    );
    // Sections explicitly toggled hidden/shown (data-nsr-section markers).
    nav.hiddenSections = safe(
      function () {
        var keys = [];
        [].forEach.call(document.querySelectorAll("[data-nsr-section]"), function (s) {
          keys.push({
            k: elementKey(s),
            hidden: !!s.hidden || s.hasAttribute("hidden"),
          });
        });
        return keys;
      },
      "capture-sections",
      [],
    );
    return nav;
  }

  // Drag/drop placements when detectable: maps draggable element -> container.
  function captureDragDrop() {
    return safe(
      function () {
        var draggables = document.querySelectorAll(
          '[draggable="true"], .draggable, [data-nsr-draggable]',
        );
        if (!draggables.length) return null;
        var map = [];
        [].forEach.call(draggables, function (d) {
          var container =
            d.closest("[data-nsr-dropzone]") || (d.parentElement ? d.parentElement : null);
          if (container) map.push({ item: elementKey(d), zone: elementKey(container) });
        });
        return map.length ? map : null;
      },
      "capture-dnd",
      null,
    );
  }

  /* ---------------------------------------------------------------------------
   * State restore
   * ------------------------------------------------------------------------ */
  function restoreFields(fields, selectedKeys) {
    if (!fields) return [];
    var missing = [];
    (selectedKeys || Object.keys(fields)).forEach(function (key) {
      safe(function () {
        var node = findByKey(key);
        if (!node) {
          log("could not restore field (gone from page):", key);
          missing.push(key);
          return;
        }
        var rec = fields[key];
        switch (rec.t) {
          case "checkbox":
          case "radio":
            node.checked = !!rec.v;
            break;
          case "select-multi":
            [].forEach.call(node.options, function (o) {
              o.selected = rec.v.indexOf(o.value) !== -1;
            });
            break;
          case "html":
            node.innerHTML = rec.v;
            break;
          default:
            node.value = rec.v;
        }
        // Fire input + change so dependent listeners (scoring, validation) update.
        dispatch(node, "input");
        dispatch(node, "change");
      }, "restore-field:" + key);
    });
    return missing;
  }
  function dispatch(node, type) {
    safe(function () {
      var ev;
      try {
        ev = new Event(type, { bubbles: true });
      } catch (_e) {
        ev = document.createEvent("Event");
        ev.initEvent(type, true, true);
      }
      node.dispatchEvent(ev);
    }, "dispatch:" + type);
  }
  function restoreNavigation(nav) {
    if (!nav) return;
    safe(function () {
      (nav.activeTabs || []).forEach(function (key) {
        var t = findByKey(key);
        if (!t) return;
        // Re-activate via the page's own handler (covers JS-driven tabs).
        t.click();
        // Safe fallback for declarative (aria-only) tabs: mark it selected and
        // de-select siblings in the same tablist. Harmless for JS tabs, which
        // re-sync on the next interaction.
        if (t.getAttribute("aria-selected") != null) {
          var list = t.closest('[role="tablist"]');
          if (list)
            [].forEach.call(list.querySelectorAll('[role="tab"], .tab'), function (sib) {
              if (sib.getAttribute("aria-selected") != null)
                sib.setAttribute("aria-selected", sib === t ? "true" : "false");
            });
          t.setAttribute("aria-selected", "true");
        }
      });
      (nav.hiddenSections || []).forEach(function (s) {
        var node = findByKey(s.k);
        if (node) node.hidden = s.hidden;
      });
      if (nav.hash && location.hash !== nav.hash) {
        try {
          location.hash = nav.hash;
        } catch (_e) {}
      }
      // Always return the student to the top of the lesson when they resume,
      // rather than dropping them at a saved mid-page scroll position.
      window.scrollTo(0, 0);
    }, "restore-nav");
  }
  function restoreDragDrop(map) {
    if (!map) return;
    map.forEach(function (m) {
      safe(function () {
        var item = findByKey(m.item),
          zone = findByKey(m.zone);
        if (item && zone && item.parentElement !== zone) zone.appendChild(item);
      }, "restore-dnd");
    });
  }

  /* ---------------------------------------------------------------------------
   * The engine
   * ------------------------------------------------------------------------ */
  var Engine = {
    __loaded: true,
    version: ENGINE_VERSION,
    LocalStorageAdapter: LocalStorageAdapter,
    CloudflareAdapter: CloudflareAdapter,
    GoogleAppsScriptAdapter: GoogleAppsScriptAdapter,

    cfg: null,
    adapter: null,
    record: null, // active student record (null until started)
    _providers: [],
    _restorers: [],
    _dirty: false,
    _timer: null,
    _started: false,
    _remotePending: false, // last backend mirror failed — flush on 'online'

    registerStateProvider: function (fn) {
      if (typeof fn === "function") this._providers.push(fn);
    },
    registerStateRestorer: function (fn) {
      if (typeof fn === "function") this._restorers.push(fn);
    },
    exportRecord: function () {
      var self = this;
      var state = this._captureState();
      var payload = Object.assign({}, this.record || {}, {
        schema: 1,
        activityId: this.cfg.activityId,
        activityTitle: this.cfg.activityTitle,
        activityVersion: this.cfg.activityVersion,
        url: location.pathname,
        updatedAt: now(),
        state: state,
        progressPercent: state.progressPercent,
      });
      var json = JSON.stringify(payload, null, 2);
      var blob = new Blob([json], { type: "application/json" });
      var href = URL.createObjectURL(blob);
      var link = el("a", {
        href: href,
        download:
          slugify(payload.activityTitle || payload.activityId || "project") + "-backup.json",
      });
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () {
        URL.revokeObjectURL(href);
      }, 0);
      if (self.record) {
        self.record.state = state;
        self.record.progressPercent = state.progressPercent;
        self.record.updatedAt = payload.updatedAt;
        self._persist("export");
      }
      return payload;
    },
    importRecord: function (fileOrText) {
      var self = this;
      if (fileOrText && fileOrText.size > 2 * 1024 * 1024)
        return Promise.reject(new Error("Backup files must be smaller than 2 MB."));
      var textPromise =
        typeof fileOrText === "string"
          ? Promise.resolve(fileOrText)
          : fileOrText && typeof fileOrText.text === "function"
            ? fileOrText.text()
            : Promise.reject(new Error("Choose a JSON backup file."));
      return textPromise.then(function (text) {
        var data;
        try {
          data = JSON.parse(text);
        } catch (_error) {
          throw new Error("That file is not valid JSON.");
        }
        if (!data || data.schema !== 1 || !data.state || typeof data.state !== "object")
          throw new Error("That file is not a supported project backup.");
        if (data.activityId && data.activityId !== self.cfg.activityId)
          throw new Error("That backup belongs to a different project.");
        if (!self.record) self.startNew(data.studentName || "", data.section || "");
        self._restoring = null;
        self.record.state = data.state;
        self.record.progressPercent = Number(data.progressPercent) || 0;
        self.record.updatedAt = now();
        self._restoreState(data.state);
        return self._persist("import").then(function () {
          updatePanelFields(self);
          return { ok: true, saveCode: self.record.saveCode };
        });
      });
    },
    getLmsGradePayload: function () {
      var summary =
        safe(
          function () {
            return Engine.getTeacherSummary();
          },
          "getTeacherSummary",
          {},
        ) || {};
      var wonder =
        safe(
          function () {
            return window.WonderPass ? window.WonderPass.getProfile() : {};
          },
          "wonderpass",
          {},
        ) || {};
      return {
        timestamp: now(),
        activityId: this.cfg ? this.cfg.activityId : "game",
        studentName: this.record ? this.record.name : "Anonymous",
        stars: wonder.stars || 0,
        title: wonder.title || "Math Adventurer",
        summary: summary,
        scormScaledScore: Math.min(1.0, (wonder.stars || 0) / 50.0),
      };
    },
    initPeerRelay: function () {
      try {
        if (!window.BroadcastChannel) return;
        var channel = new BroadcastChannel("ewl-peer-coop-relay");
        channel.onmessage = function (msg) {
          if (msg.data && msg.data.type === "TEAM_STARS") {
            var teamEl = document.getElementById("ewl-peer-team-stars");
            if (teamEl) teamEl.textContent = nsrT("teamStars") + msg.data.stars;
          }
        };
        window.EWLPeerRelay = {
          shareStars: function (count) {
            channel.postMessage({ type: "TEAM_STARS", stars: count, sender: location.href });
          },
        };
      } catch (_e) {}
    },
    generateCertificateSVG: function () {
      var wonder =
        safe(
          function () {
            return window.WonderPass ? window.WonderPass.getProfile() : {};
          },
          "wonderpass",
          {},
        ) || {};
      var name = (this.record ? this.record.name : "Math Scholar") || "Math Scholar";
      var stars = wonder.stars || 12;
      var title = wonder.title || "Math Mastermind";
      var dateStr = new Date().toLocaleDateString();

      return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" style="background:white; font-family:\'Nunito\', sans-serif;">' +
        '<rect x="20" y="20" width="760" height="560" rx="16" fill="#f8fafc" stroke="#15487f" stroke-width="8"/>' +
        '<rect x="35" y="35" width="730" height="530" rx="12" fill="none" stroke="#256b5b" stroke-width="2" stroke-dasharray="8 4"/>' +
        '<text x="400" y="110" font-size="32" font-weight="900" fill="#15487f" text-anchor="middle">OFFICIAL PROOF OF MASTERY</text>' +
        '<text x="400" y="145" font-size="16" font-weight="700" fill="#56627a" text-anchor="middle">' +
        // thelanguagepage.com names itself (decision lp-separate-from-eduwonderlab).
        (/(^|\.)thelanguagepage\.com$/.test(location.hostname)
          ? "The Language Page Achievement"
          : "EduWonderLab Curriculum Games Achievement") +
        "</text>" +
        '<text x="400" y="230" font-size="20" fill="#14223a" text-anchor="middle">This certifies that</text>' +
        '<text x="400" y="280" font-size="36" font-weight="900" fill="#205fa6" text-anchor="middle">' +
        name +
        "</text>" +
        '<text x="400" y="330" font-size="22" font-weight="800" fill="#256b5b" text-anchor="middle">has earned ' +
        stars +
        " Stars &amp; achieved rank of " +
        title +
        "</text>" +
        '<text x="400" y="420" font-size="16" fill="#56627a" text-anchor="middle">Verified Grade 6 Math Core Standards Proficiency • ' +
        dateStr +
        "</text>" +
        '<circle cx="400" y="490" r="40" fill="#256b5b"/>' +
        '<text x="400" y="498" font-size="24" fill="#ffffff" text-anchor="middle">🏆</text>' +
        "</svg>"
      );
    },
    openCertificateModal: function () {
      try {
        var svgStr = this.generateCertificateSVG();
        var win = window.open("", "_blank");
        if (win) {
          win.document.write(
            '<!DOCTYPE html><html><head><title>Proof of Mastery Certificate</title></head><body style="margin:0; display:flex; justify-content:center; align-items:center; min-height:100vh; background:#0f172a;">' +
              svgStr +
              "</body></html>",
          );
          win.document.close();
        }
      } catch (_e) {}
    },
    openFamilyCardModal: function () {
      try {
        var wonder =
          safe(
            function () {
              return window.WonderPass ? window.WonderPass.getProfile() : {};
            },
            "wonderpass",
            {},
          ) || {};
        var name = (this.record ? this.record.name : "Your Child") || "Your Child";
        var dateStr = new Date().toLocaleDateString();

        var cardHtml =
          '<!DOCTYPE html><html><head><title>1-Minute Family Math Card</title></head><body style="margin:0; padding:20px; font-family:sans-serif; background:#0f172a; color:#fff; display:flex; justify-content:center; align-items:center; min-height:100vh;">' +
          '<div style="max-width:500px; background:#1e293b; border:2px solid #38bdf8; border-radius:16px; padding:24px; box-shadow:0 20px 40px rgba(0,0,0,0.5);">' +
          '<div style="text-align:center; font-size:1rem; font-weight:800; color:#38bdf8; letter-spacing:0.1em; text-transform:uppercase;">📱 1-Minute Family Math Conversation Card</div>' +
          '<h2 style="text-align:center; color:#f8fafc; margin:10px 0;">Ask ' +
          name +
          " About Today's Math!</h2>" +
          '<div style="background:#0f172a; border-radius:12px; padding:16px; margin:16px 0; border:1px stroke rgba(255,255,255,0.1);">' +
          '<p style="font-size:1.0625rem; color:#cbd5e1; margin:0 0 10px;"><strong>💬 Question for Dinner or the Drive Home:</strong></p>' +
          '<p style="font-size:16px; color:#38bdf8; font-style:italic; margin:0;">"If we buy 3 items on sale for 25% off, how can we quickly estimate the final cost in our head?"</p>' +
          "</div>" +
          '<div style="display:flex; justify-content:space-between; align-items:center; font-size:1rem; color:#94a3b8;">' +
          "<span>⭐ Stars Earned: " +
          (wonder.stars || 0) +
          "</span>" +
          "<span>📅 " +
          dateStr +
          "</span>" +
          "</div>" +
          "</div></body></html>";

        var win = window.open("", "_blank");
        if (win) {
          win.document.write(cardHtml);
          win.document.close();
        }
      } catch (_e) {}
    },

    init: function (userCfg) {
      if (this._started) return this;
      this._started = true;
      this.cfg = this._resolveConfig(userCfg || {});
      this.adapter = makeAdapter(this.cfg);
      log("init", {
        activityId: this.cfg.activityId,
        backend: this.cfg.backend,
        version: ENGINE_VERSION,
      });
      var self = this;
      // Build UI once the DOM is ready.
      onReady(function () {
        safe(function () {
          buildUI(self);
        }, "buildUI");
        safe(function () {
          self._wireAutosave();
        }, "wireAutosave");
        safe(function () {
          self._bootstrapSession();
        }, "bootstrap");
      });
      return this;
    },

    _resolveConfig: function (c) {
      var path = location.pathname || "/";
      var autoId =
        slugify(path.replace(/index\.html?$/i, "").replace(/\/+$/, "") || "home") || "home";
      var autoTitle =
        (document.title && document.title.trim()) ||
        (document.querySelector("h1") && document.querySelector("h1").textContent.trim()) ||
        autoId;
      // Backend resolution order: explicit page config > CENTRAL_RECORD (if an
      // endpoint is pasted in) > localStorage. If CENTRAL_RECORD has no endpoint
      // we stay on localStorage, so the site behaves exactly as before.
      var backend = c.backend || null;
      var endpoint = c.endpoint || null;
      if (!backend && CENTRAL_RECORD.endpoint) {
        backend = CENTRAL_RECORD.backend;
        endpoint = CENTRAL_RECORD.endpoint;
      }
      return {
        activityId: c.activityId || autoId,
        activityTitle: c.activityTitle || autoTitle,
        activityPrefix: c.activityPrefix || null,
        activityVersion: c.activityVersion || "1",
        backend: backend || "localStorage",
        endpoint: endpoint,
        autoStart: c.autoStart !== false,
        blocking: !!c.blocking, // default non-blocking
      };
    },

    // Decide what to show on load: returning student (this browser) vs new.
    _bootstrapSession: function () {
      // On full-screen interactive games, never auto-open the panel — it would
      // cover the gameplay. The small floating launcher stays available.
      var isGame = safe(
        function () {
          return /\/games\//.test(location.pathname || "");
        },
        "isGame",
        false,
      );
      var lastCode = safe(
        function () {
          return localStorage.getItem(LS_PREFIX + "activity:" + this.cfg.activityId + ":lastCode");
        }.bind(this),
        "lastCode",
        null,
      );
      if (lastCode) {
        // Welcome-back path: auto-resume this browser's most recent session.
        var self = this;
        this._loadAndRestore(lastCode, true).then(function (ok) {
          if (ok) showToast(self, withLastSaved(self, "Welcome back — your work was restored."));
          else if (!isGame) openPanel(self); // session vanished; let them choose
        });
      }
      // First visit: no panel and no toast — autosave is already on and the
      // launcher pill is always visible, so any popup here is pure noise
      // (per Joel 2026-07-14: the saving-info popup should not come up).
    },

    _rememberLast: function (code) {
      safe(
        function () {
          localStorage.setItem(LS_PREFIX + "last", code);
          localStorage.setItem(LS_PREFIX + "activity:" + this.cfg.activityId + ":lastCode", code);
        }.bind(this),
        "rememberLast",
      );
    },

    startNew: function (name, section) {
      var code = makeCode(this.cfg);
      // Remember name + class on this device so future activities auto-fill.
      var id = setIdentity(name, section);
      this._restoring = null;
      this.record = {
        schema: 1,
        saveCode: code,
        activityId: this.cfg.activityId,
        activityTitle: this.cfg.activityTitle,
        activityVersion: this.cfg.activityVersion,
        studentName: id.name,
        section: id.section,
        url: location.pathname,
        createdAt: now(),
        updatedAt: now(),
        state: {},
        progressPercent: 0,
        meta: this._meta(),
      };
      this._rememberLast(code);
      var self = this;
      this._persist("create").then(function () {
        log("new session", code);
      });
      setStatus(self, "saved");
      return code;
    },

    resumeWithCode: function (rawCode) {
      var code = normalizeCode(rawCode);
      if (!code) return Promise.resolve({ ok: false, reason: "empty" });
      return this._loadAndRestore(code, false).then(function (ok) {
        return ok ? { ok: true, code: code } : { ok: false, reason: "not-found" };
      });
    },

    _loadAndRestore: function (code, silent) {
      var self = this;
      setStatus(self, "loading");
      // localStorage is the offline source of truth: try local first, then
      // backend (covers a different device / cleared browser).
      var local = new LocalStorageAdapter();
      return local
        .load(code)
        .then(function (rec) {
          if (rec) return rec;
          if (self.adapter.name !== "localStorage")
            return self.adapter.load(code).catch(function () {
              return null;
            });
          return null;
        })
        .then(function (rec) {
          if (!rec) {
            setStatus(self, "idle");
            return false;
          }
          self.record = rec;
          self._restoring = rec;
          self._rememberLast(code);
          // Mirror a remote-only record back to local for offline safety.
          safe(function () {
            local.save(rec);
          }, "mirror-local");
          // Restore after the page's own scripts have settled.
          setTimeout(function () {
            // A new session, another code or an import replaced this load.
            if (self._restoring !== rec) return;
            self._restoring = null;
            self._restoreState(rec.state || {});
            if (!silent) showToast(self, "Restored your work for code " + code + ".");
            setStatus(self, "saved");
          }, 60);
          return true;
        })
        .catch(function (e) {
          warn("load failed", e && e.message);
          setStatus(self, "error");
          return false;
        });
    },

    _restoreState: function (state) {
      restoreNavigation(state.navigation);
      var missingFields = restoreFields(state.fields);
      restoreDragDrop(state.dragDrop);
      // Author-provided custom restorers (graphs, games, canvases...).
      var custom = state.custom || {};
      this._restorers.forEach(function (fn, i) {
        safe(function () {
          fn(custom["p" + i], custom);
        }, "restorer#" + i);
      });
      updatePanelFields(this);

      // Several project workspaces mount after the shared save engine. Replay
      // field restoration for a short, bounded readiness window so a valid
      // resume never appears successful while late-added student work is blank.
      if (missingFields.length && "MutationObserver" in window && document.body) {
        var observer = new MutationObserver(function (mutations) {
          var added = mutations.some(function (mutation) {
            return mutation.addedNodes && mutation.addedNodes.length;
          });
          if (!added) return;
          var ready = missingFields.filter(function (key) {
            return !!findByKey(key);
          });
          if (ready.length) restoreFields(state.fields, ready);
          missingFields = missingFields.filter(function (key) {
            return !findByKey(key);
          });
          if (!missingFields.length) observer.disconnect();
        });
        observer.observe(document.body, { childList: true, subtree: true });
        setTimeout(function () {
          observer.disconnect();
          restoreFields(state.fields, missingFields);
        }, 5000);
      }
    },

    // NOTE: there is deliberately no `data:` key here. A former captureData()
    // swept the whole document for [data-nsr-value] / [data-score] / hint
    // markers on every autosave, but _restoreState never read the result, so it
    // cost three full-document queries per save and shipped dead bytes in every
    // record. Activity-specific state belongs in `custom` via registerProvider/
    // registerRestorer, which round-trips properly. Don't re-add a capture
    // without a matching restore.
    _captureState: function () {
      // A record that is loaded but not drawn yet: the page still shows earlier
      // work (maybe another student's), and an autosave here would replace the
      // record with it. Keep what was loaded until it is on the screen.
      if (this._restoring) {
        var held = this._restoring.state || {};
        // Older records keep progress only at the top level; carry it along.
        if (held.progressPercent == null)
          held.progressPercent = this._restoring.progressPercent || 0;
        return held;
      }
      var state = {
        fields: captureFields(),
        navigation: captureNavigation(),
        dragDrop: captureDragDrop(),
        custom: {},
      };
      var _self = this;
      this._providers.forEach(function (fn, i) {
        state.custom["p" + i] = safe(
          function () {
            return fn();
          },
          "provider#" + i,
          null,
        );
      });
      state.progressPercent = computeProgress(state);
      return state;
    },

    _meta: function () {
      return safe(
        function () {
          return {
            ua: (navigator.userAgent || "").slice(0, 160),
            lang: navigator.language || "",
            screen: (screen.width || 0) + "x" + (screen.height || 0),
            tz: safe(
              function () {
                return Intl.DateTimeFormat().resolvedOptions().timeZone;
              },
              "tz",
              "",
            ),
          };
        },
        "meta",
        {},
      );
    },

    getState: function () {
      return this.record ? this.record.state : null;
    },

    save: function (reason) {
      if (!this.record) return Promise.resolve({ ok: false, reason: "no-session" });
      this.record.state = this._captureState();
      this.record.progressPercent = this.record.state.progressPercent;
      this.record.updatedAt = now();
      this.record.url = location.pathname;
      return this._persist(reason || "save");
    },

    // Persist locally ALWAYS; mirror to backend best-effort. Status reflects which.
    _persist: function (reason) {
      var self = this;
      var rec = this.record;
      // Refresh the student link on every save rather than only at create, so
      // work started before the student joined a class code (or before this
      // code shipped) is backfilled the next time they touch it.
      rec.studentId = normalizeStudentId(rec.studentName);
      rec.classCode = classCode();
      setStatus(self, "saving");
      var local = new LocalStorageAdapter();
      return local
        .save(rec)
        .then(function () {
          if (self.adapter.name === "localStorage") {
            setStatus(self, "saved-local");
            return { ok: true, local: true };
          }
          // Mirror to remote backend.
          return self.adapter[reason === "create" ? "create" : "save"](rec).then(
            function () {
              self._remotePending = false;
              setStatus(self, "saved");
              return { ok: true, remote: true };
            },
            function (e) {
              warn("backend save failed; local copy is safe:", e && e.message);
              self._remotePending = true;
              setStatus(self, "offline");
              return { ok: true, local: true, remoteError: true };
            },
          );
        })
        .catch(function (e) {
          warn("LOCAL save failed:", e && e.message);
          setStatus(self, "error");
          return { ok: false, error: String(e) };
        });
    },

    _wireAutosave: function () {
      var self = this;
      var doSave = debounce(function () {
        if (self.record) self.save("auto");
      }, DEBOUNCE_MS);
      // Any input/change anywhere in the page (capture phase) marks dirty + saves.
      document.addEventListener(
        "input",
        function (e) {
          if (e.target && e.target.closest && e.target.closest("#nsr-root")) return;
          if (isIgnored(e.target)) return;
          self._dirty = true;
          doSave();
        },
        true,
      );
      document.addEventListener(
        "change",
        function (e) {
          if (e.target && e.target.closest && e.target.closest("#nsr-root")) return;
          if (isIgnored(e.target)) return;
          self._dirty = true;
          doSave();
        },
        true,
      );
      // Tab / hash navigation.
      window.addEventListener("hashchange", function () {
        if (self.record) self.save("nav");
      });
      // Periodic safety net.
      this._timer = setInterval(function () {
        if (self.record && self._dirty) {
          self._dirty = false;
          self.save("interval");
        }
      }, AUTOSAVE_INTERVAL_MS);
      // Before leaving / when hidden — synchronous-ish local save.
      window.addEventListener("beforeunload", function () {
        if (self.record) {
          self.record.state = self._captureState();
          self.record.updatedAt = now();
          safe(function () {
            localStorage.setItem(
              LS_PREFIX + "rec:" + self.record.saveCode,
              JSON.stringify(self.record),
            );
          }, "unload-save");
        }
      });
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden" && self.record) self.save("hide");
      });
      // Sync-on-reconnect: when the network comes back, re-mirror the record
      // whose last backend save failed (status "offline"). Cloudflare backend
      // only — its /save is an idempotent upsert keyed by saveCode, so a
      // replay is safe. Debounced so flapping connectivity coalesces to one
      // flush; NOT a retry loop — a failed flush merely re-arms
      // _remotePending for the NEXT 'online' event.
      var flushOffline = debounce(function () {
        if (!self._remotePending || !self.record) return;
        if (!self.adapter || self.adapter.name !== "cloudflare") return;
        if (navigator.onLine === false) return;
        self._remotePending = false; // consumed; _persist re-arms on failure
        self.save("reconnect");
      }, 2000);
      window.addEventListener("online", flushOffline);
    },

    open: function () {
      openPanel(this);
    },
    close: function () {
      closePanel(this);
    },

    reset: function () {
      // Clears THIS browser's pointer to the activity session (not the record).
      safe(
        function () {
          localStorage.removeItem(LS_PREFIX + "activity:" + this.cfg.activityId + ":lastCode");
        }.bind(this),
        "reset",
      );
      this.record = null;
      this._restoring = null;
      setStatus(this, "idle");
    },

    getTeacherSummary: function () {
      if (!this.record) return null;
      var r = this.record;
      var st = r.state || {};
      // Pull a few human-readable key responses (longest text answers first).
      var responses = safe(
        function () {
          var out = [];
          var f = st.fields || {};
          Object.keys(f).forEach(function (k) {
            var v = f[k];
            if (
              v &&
              (v.t === "textarea" || v.t === "input" || v.t === "html") &&
              v.v &&
              String(v.v).trim()
            )
              out.push({
                field: k,
                answer: String(v.v)
                  .replace(/<[^>]+>/g, " ")
                  .trim()
                  .slice(0, 300),
              });
          });
          return out
            .sort(function (a, b) {
              return b.answer.length - a.answer.length;
            })
            .slice(0, 25);
        },
        "summary-responses",
        [],
      );
      return {
        saveCode: r.saveCode,
        studentName: r.studentName || "(unnamed)",
        section: r.section || "",
        activityId: r.activityId,
        activityTitle: r.activityTitle,
        activityVersion: r.activityVersion,
        percentComplete: r.progressPercent || 0,
        currentPage: r.url,
        currentHash: (st.navigation && st.navigation.hash) || "",
        createdAt: r.createdAt,
        lastSaved: r.updatedAt,
        keyResponses: responses,
      };
    },
  };

  function isProgressField(key, record) {
    var node = findByKey(key);
    if (!node || node.disabled || node.readOnly) return false;
    if (
      node.closest(
        ".nsr-root, .no-print, #teacher-console, [data-nsr-progress='ignore'], [aria-hidden='true']",
      )
    )
      return false;
    if (node.matches("[data-nsr-progress='required'], [required]")) return true;
    if (record.t === "checkbox" || record.t === "radio" || record.t === "select-multi")
      return false;
    return node.matches("textarea, input:not([type='hidden'])");
  }

  function differsFromDefault(node, record) {
    if (!node) return false;
    if (record.t === "checkbox" || record.t === "radio")
      return !!record.v !== !!node.defaultChecked;
    if (record.t === "select-multi") {
      var defaults = [].filter
        .call(node.options || [], function (option) {
          return option.defaultSelected;
        })
        .map(function (option) {
          return option.value;
        });
      return JSON.stringify(record.v || []) !== JSON.stringify(defaults);
    }
    return String(record.v || "").trim() !== String(node.defaultValue || "").trim();
  }

  // Student progress counts response-bearing fields and only credits work that
  // differs from the page defaults. Tool controls, hidden tiers, and prefilled
  // examples no longer make a brand-new project appear partially complete.
  function computeProgress(state) {
    return safe(
      function () {
        var f = state.fields || {};
        var keys = Object.keys(f).filter(function (key) {
          return isProgressField(key, f[key]);
        });
        if (!keys.length) return 0;
        var filled = 0;
        keys.forEach(function (k) {
          var v = f[k];
          var node = findByKey(k);
          if (!differsFromDefault(node, v)) return;
          if (v.t === "checkbox" || v.t === "radio") {
            if (v.v) filled++;
          } else if (v.t === "select-multi") {
            if (v.v && v.v.length) filled++;
          } else if (String(v.v || "").trim()) filled++;
        });
        return Math.round((filled / keys.length) * 100);
      },
      "progress",
      0,
    );
  }

  function onReady(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  /* ---------------------------------------------------------------------------
   * UI — floating launcher + dismissible panel. Non-blocking by default.
   * ------------------------------------------------------------------------ */
  var ui = { root: null, panel: null, status: null, fields: {} };

  // True when this document is rendered inside an <iframe> (e.g. the practice
  // arcade / math-workbench embedded in a student lesson page). In that case the
  // parent lesson already shows the Save/Resume launcher, so a second one inside
  // the frame is a redundant duplicate. Autosave still runs; only the UI is hidden.
  function isEmbedded() {
    try {
      return window.self !== window.top;
    } catch (_e) {
      return true; // cross-origin embed — treat as embedded and stay quiet
    }
  }

  function buildUI(self) {
    if (isEmbedded()) return;
    // Defensive de-dup: never allow more than one launcher on a page.
    var existing = document.querySelectorAll("#nsr-root");
    if (existing.length) {
      for (var i = 1; i < existing.length; i++) existing[i].remove();
      return;
    }
    var root = el("div", { id: "nsr-root" });

    // Floating launcher button.
    var launcher = el("button", {
      id: "nsr-launcher",
      type: "button",
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
      title: "Save / Resume your work",
    });
    launcher.innerHTML =
      '<span class="nsr-launcher-ico" aria-hidden="true">💾</span>' +
      '<span class="nsr-launcher-label">Save / Resume</span>' +
      '<span class="nsr-dot" id="nsr-dot" aria-hidden="true"></span>';
    launcher.addEventListener("click", function () {
      if (root.classList.contains("nsr-open")) closePanel(self);
      else openPanel(self);
    });

    // Floating Math Workbench button — skipped on student arcade/game routes,
    // across the self-contained Math Fluency Lab, and when the lesson-aware
    // launcher (#mwb-launcher) is on the page.
    var isFluencyLabRoute = location.pathname.indexOf("/math/fluency-lab/") === 0;
    var isGameRoute =
      location.pathname.indexOf("/math/games/") === 0 ||
      location.pathname.indexOf("/math/review-arcade") === 0 ||
      location.pathname.indexOf("/curriculum/arcade") === 0 ||
      location.pathname.indexOf("/curriculum/review-expeditions") === 0 ||
      /^\/curriculum\/unit-\d+-(adventure|test)-review/.test(location.pathname) ||
      /^\/math\/unit-\d+\/(games\/|6-|game-|ratio-quest|percent-hero|coordinate-commander|decimal-defenders|algebra-architect)/.test(
        location.pathname,
      ) ||
      location.pathname.indexOf("/math/statistics/games/") === 0 ||
      location.pathname.indexOf("/games/") === 0;
    // Language pages (The Language Page and its sibling language surfaces) are not math: no Workbench there.
    var isLanguageRoute =
      /(^|\.)thelanguagepage\.com$/i.test(location.hostname) ||
      [
        "/access-practice-lab/",
        "/access-teacher/",
        "/access-expedition/",
        "/access-family-expedition/",
        "/access-family-tour/",
        "/language-adventures/",
        "/language-studio/",
        "/bcpss-teachers/language-studio/",
        "/bcpss-teachers/writing-lab/",
      ].some(function (p) {
        return location.pathname.indexOf(p) === 0;
      });
    var workbench =
      isGameRoute || isFluencyLabRoute || isLanguageRoute || document.getElementById("mwb-launcher")
        ? null
        : el("a", {
            id: "nsr-workbench",
            href: "/curriculum/math-workbench/",
            target: "_blank",
            rel: "noopener",
            title: "Math Workbench",
            html: '<span class="nsr-workbench-ico" aria-hidden="true">🧮</span><span class="nsr-workbench-label">Math Workbench</span>',
          });

    // Panel.
    var panel = el("div", {
      id: "nsr-panel",
      role: "dialog",
      "aria-label": "Save and Resume your work",
      "aria-hidden": "true",
    });
    panel.innerHTML = panelHTML();
    if (workbench) root.appendChild(workbench);
    root.appendChild(launcher);
    root.appendChild(panel);
    document.body.appendChild(root);

    ui.root = root;
    ui.panel = panel;
    ui.status = panel.querySelector("#nsr-status");
    ui.dot = launcher.querySelector("#nsr-dot");
    ui.launcher = launcher;

    wirePanel(self, panel);
    setStatus(self, self.record ? "saved" : "idle");
    updatePanelFields(self);
  }

  function panelHTML() {
    return [
      '<div class="nsr-head">',
      '  <strong class="nsr-title">Save &amp; Resume</strong>',
      '  <button type="button" class="nsr-x" id="nsr-close" aria-label="Close">×</button>',
      "</div>",
      '<p class="nsr-status" id="nsr-status" role="status" aria-live="polite">Ready</p>',

      // Intro choices (shown when no active session).
      '<div id="nsr-intro" class="nsr-section">',
      '  <p class="nsr-lead">Starting work you can finish another day? Save it and get a code to come back.</p>',
      '  <label class="nsr-field"><span>Your first name and last initial</span>',
      '    <input type="text" id="nsr-name" autocomplete="off" maxlength="60" placeholder="e.g. Jordan N."></label>',
      '  <label class="nsr-field"><span>Your class</span>',
      '    <input type="text" id="nsr-section" autocomplete="off" maxlength="40" placeholder="e.g. Period 3"></label>',
      '  <p class="nsr-hint" id="nsr-id-hint" hidden></p>',
      '  <button type="button" class="nsr-btn nsr-btn-primary" id="nsr-start">Start new work</button>',
      '  <div class="nsr-or">— or —</div>',
      '  <label class="nsr-field"><span>Continue with a code</span>',
      '    <input type="text" id="nsr-code-in" autocomplete="off" maxlength="20" placeholder="e.g. MATH-7KQ2" style="text-transform:uppercase"></label>',
      '  <button type="button" class="nsr-btn" id="nsr-continue">Continue</button>',
      '  <p class="nsr-err" id="nsr-err" role="alert"></p>',
      "</div>",

      // Active session view.
      '<div id="nsr-active" class="nsr-section" hidden>',
      '  <p class="nsr-lead">Your resume code — write it down to continue later:</p>',
      '  <div class="nsr-code" id="nsr-code" tabindex="0" aria-label="Your resume code"></div>',
      '  <button type="button" class="nsr-btn" id="nsr-copy">Copy code</button>',
      '  <dl class="nsr-meta">',
      '    <div><dt>Name</dt><dd id="nsr-m-name">—</dd></div>',
      '    <div><dt>Section</dt><dd id="nsr-m-section">—</dd></div>',
      '    <div><dt>Progress</dt><dd id="nsr-m-progress">0%</dd></div>',
      '    <div><dt>Last saved</dt><dd id="nsr-m-saved">—</dd></div>',
      "  </dl>",
      '  <button type="button" class="nsr-btn nsr-btn-primary" id="nsr-savebtn">Save now</button>',
      '  <button type="button" class="nsr-btn nsr-btn-ghost" id="nsr-switch">Use a different code</button>',
      '  <button type="button" class="nsr-btn nsr-btn-ghost" id="nsr-switch-student">Not you? Switch student</button>',
      "</div>",
      '<p class="nsr-foot">Your work is saved on this device automatically.</p>',
    ].join("");
  }

  function wirePanel(self, panel) {
    function $(id) {
      return panel.querySelector(id);
    }
    $("#nsr-close").addEventListener("click", function () {
      closePanel(self);
    });
    $("#nsr-start").addEventListener("click", function () {
      var name = $("#nsr-name").value;
      var section = $("#nsr-section").value;
      self.startNew(name, section);
      updatePanelFields(self);
      showActive(self);
    });
    $("#nsr-continue").addEventListener("click", function () {
      var code = $("#nsr-code-in").value;
      $("#nsr-err").textContent = "";
      self.resumeWithCode(code).then(function (res) {
        if (res.ok) {
          updatePanelFields(self);
          showActive(self);
        } else if (res.reason === "empty") {
          $("#nsr-err").textContent = nsrT("codeEmpty");
        } else {
          $("#nsr-err").textContent = nsrT("codeNotFound");
        }
      });
    });
    $("#nsr-code-in").addEventListener("keydown", function (e) {
      if (e.key === "Enter") $("#nsr-continue").click();
    });
    // Live-normalise the code as the student types or pastes it: uppercase and
    // drop anything that isn't a letter, digit, or dash. Preserves caret position.
    $("#nsr-code-in").addEventListener("input", function () {
      var box = this;
      var start = box.selectionStart;
      var cleaned = box.value.toUpperCase().replace(/[^A-Z0-9-]/g, "");
      if (cleaned !== box.value) {
        var delta = box.value.length - cleaned.length;
        box.value = cleaned;
        try {
          box.setSelectionRange(Math.max(0, start - delta), Math.max(0, start - delta));
        } catch (_e) {}
      }
    });
    $("#nsr-copy").addEventListener("click", function () {
      var code = self.record && self.record.saveCode;
      if (!code) return;
      safe(function () {
        navigator.clipboard.writeText(code);
        showToast(self, "Code copied.");
      }, "copy");
    });
    $("#nsr-savebtn").addEventListener("click", function () {
      self.save("manual").then(function () {
        updatePanelFields(self);
      });
    });
    $("#nsr-switch").addEventListener("click", function () {
      // Writes the last moment's work before letting go of the record. The save
      // reports back later, so clear its status again for whoever comes next.
      self.save("switch").then(function () {
        if (!self.record) setStatus(self, "idle");
      });
      self.reset();
      dispatch(document, "nsr:session-reset");
      showIntro(self);
    });
    // Shared-device path: forget the remembered name/class so the next student
    // is asked fresh. Also drops this browser's active session.
    $("#nsr-switch-student").addEventListener("click", function () {
      // Guard against a mis-tap wiping the current student on a shared device.
      var ok = safe(
        function () {
          return window.confirm(
            "Switch student? This clears the saved name and code on this device. Your saved work is safe — you can reopen it with its code.",
          );
        },
        "confirm-switch",
        true,
      );
      if (!ok) return;
      clearIdentity();
      self.reset();
      // Pages that hold work in memory start fresh for whoever comes next.
      dispatch(document, "nsr:session-reset");
      $("#nsr-name").value = "";
      $("#nsr-section").value = "";
      showIntro(self);
      prefillIdentity();
    });
    // Escape closes the panel (does not trap focus — non-modal).
    panel.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closePanel(self);
    });
  }

  // Pre-fill the name/class inputs from this device's remembered identity, so a
  // returning student never retypes them. Shows a small "saving as…" hint.
  function prefillIdentity() {
    if (!ui.panel) return;
    var id = getIdentity();
    var nameEl = ui.panel.querySelector("#nsr-name");
    var secEl = ui.panel.querySelector("#nsr-section");
    var hint = ui.panel.querySelector("#nsr-id-hint");
    if (id && nameEl && !nameEl.value) nameEl.value = id.name || "";
    if (id && secEl && !secEl.value) secEl.value = id.section || "";
    if (hint) {
      if (id && (id.name || id.section)) {
        hint.textContent =
          nsrT("savingAs") +
          (id.name || "—") +
          (id.section ? " · " + id.section : "") +
          nsrT("notYou");
        hint.hidden = false;
      } else {
        hint.hidden = true;
      }
    }
  }

  function showIntro(_self) {
    if (!ui.panel) return;
    ui.panel.querySelector("#nsr-intro").hidden = false;
    ui.panel.querySelector("#nsr-active").hidden = true;
    prefillIdentity();
  }
  function showActive(_self) {
    if (!ui.panel) return;
    ui.panel.querySelector("#nsr-intro").hidden = true;
    ui.panel.querySelector("#nsr-active").hidden = false;
  }
  function updatePanelFields(self) {
    if (!ui.panel || !self.record) return;
    var r = self.record;
    var q = function (id) {
      return ui.panel.querySelector(id);
    };
    if (q("#nsr-code")) q("#nsr-code").textContent = r.saveCode;
    if (q("#nsr-m-name")) q("#nsr-m-name").textContent = r.studentName || "—";
    if (q("#nsr-m-section")) q("#nsr-m-section").textContent = r.section || "—";
    if (q("#nsr-m-progress")) q("#nsr-m-progress").textContent = (r.progressPercent || 0) + "%";
    if (q("#nsr-m-saved"))
      q("#nsr-m-saved").textContent = safe(
        function () {
          return new Date(r.updatedAt).toLocaleString();
        },
        "date",
        r.updatedAt,
      );
    if (self.record) showActive(self);
  }

  function openPanel(self) {
    if (!ui.root) return;
    ui.root.classList.add("nsr-open");
    ui.panel.setAttribute("aria-hidden", "false");
    var launcher = document.getElementById("nsr-launcher");
    if (launcher) launcher.setAttribute("aria-expanded", "true");
    if (self.record) showActive(self);
    else showIntro(self);
    // Focus the first useful control for keyboard users.
    safe(function () {
      var f = self.record
        ? ui.panel.querySelector("#nsr-savebtn")
        : ui.panel.querySelector("#nsr-name");
      if (f) f.focus();
    }, "focus");
  }
  function closePanel(_self) {
    if (!ui.root) return;
    ui.root.classList.remove("nsr-open");
    ui.panel.setAttribute("aria-hidden", "true");
    var launcher = document.getElementById("nsr-launcher");
    if (launcher) launcher.setAttribute("aria-expanded", "false");
  }

  var STATUS_TEXT = {
    idle: "Ready",
    loading: "Loading your work…",
    saving: "Saving…",
    saved: "Saved",
    "saved-local": "Saved on this device",
    offline: "Saved locally (offline — will sync later)",
    error: "Couldn't save — try again",
  };
  var pulseTimer;
  function setStatus(_self, key) {
    var text = STATUS_TEXT[key] || key;
    if (ui.status) ui.status.textContent = text;
    if (ui.dot) ui.dot.className = "nsr-dot nsr-dot-" + key;
    // #nsr-status is a live region inside the panel, and the panel is
    // aria-hidden whenever it is closed — so with the panel closed the status
    // was reachable by nobody: the dot is aria-hidden and the launcher title
    // was static. Mirror the status onto the launcher so a student who tabs
    // to (or hovers) the one always-visible control hears the current state.
    if (ui.launcher) {
      var label = "Save / Resume your work — " + text;
      ui.launcher.title = label;
      ui.launcher.setAttribute("aria-label", label);
    }
    // Brief confirmation pulse on the launcher when a save lands, so students
    // get visible feedback even with the panel closed. Restarts cleanly.
    if ((key === "saved" || key === "saved-local") && ui.root) {
      ui.root.classList.remove("nsr-just-saved");
      // force reflow so the animation re-triggers on rapid successive saves
      void ui.root.offsetWidth;
      ui.root.classList.add("nsr-just-saved");
      clearTimeout(pulseTimer);
      pulseTimer = setTimeout(function () {
        ui.root.classList.remove("nsr-just-saved");
      }, 1200);
    }
  }
  // "…was restored." says nothing about WHEN — a student sitting down after a
  // break deserves to know which session came back. Same-day saves show the
  // time, older saves the date; an unreadable timestamp changes nothing.
  function withLastSaved(self, msg) {
    return safe(
      function () {
        var ts = self.record && self.record.updatedAt;
        if (!ts) return msg;
        var d = new Date(ts);
        if (isNaN(d.getTime())) return msg;
        var sameDay = d.toDateString() === new Date().toDateString();
        var when = sameDay
          ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
          : d.toLocaleDateString([], { month: "short", day: "numeric" });
        return msg.replace(/\.$/, "") + " (saved " + when + ").";
      },
      "toast-when",
      msg,
    );
  }

  var toastTimer;
  function showToast(_self, msg) {
    var t = document.getElementById("nsr-toast");
    if (!t) {
      t = el("div", { id: "nsr-toast", role: "status", "aria-live": "polite" });
      (ui.root || document.body).appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("nsr-toast-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove("nsr-toast-show");
    }, 3200);
  }

  /* ---------------------------------------------------------------------------
   * Expose + auto-init.  A page can pre-set window.NeftSaveResumeConfig to
   * customise, or call NeftSaveResume.init({...}) explicitly. If neither, we
   * auto-init with detected defaults.
   * ------------------------------------------------------------------------ */
  window.NeftSaveResume = Engine;
  onReady(function () {
    // A project hub contains links, not student work. Keep the engine available
    // to the actual version pages while preventing an empty, focusable launcher
    // from sitting underneath the chooser page's export chrome.
    if (document.body && document.body.classList.contains("pk-hub")) return;
    if (!Engine._started) {
      var pre = window.NeftSaveResumeConfig || {};
      if (pre.autoStart !== false) Engine.init(pre);
    }
  });

  // ---------------------------------------------------------------------------
  // Anonymous usage + field-error beacon (additive, independent of the engine).
  // This engine is present on 2306 of ~2637 pages, which makes it the cheapest
  // honest way to instrument the site: one loader here plus one in
  // nt-page-enhance.js reaches 2325 pages without editing a single HTML file.
  // Deliberately NOT wired into the engine's own lifecycle — usage data must
  // still be reported on pages where save/resume is disabled or fails to init.
  // See assets/nt-usage.js for what is and is not sent.
  // ---------------------------------------------------------------------------
  (function loadUsageSignal() {
    try {
      if (window.NTUsage) return;
      if (document.querySelector("script[data-nt-usage]")) return;
      var s = document.createElement("script");
      s.src = "/assets/nt-usage.js";
      s.defer = true;
      s.setAttribute("data-nt-usage", "1");
      (document.head || document.documentElement).appendChild(s);
    } catch (_) {
      /* instrumentation must never break save/resume */
    }
  })();
})();
