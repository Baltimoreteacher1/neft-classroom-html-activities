// @ts-nocheck — not yet type-clean. This file is INSIDE the checkJs program
// (see tsconfig.json); the marker is the debt, and removing it is the unit of
// work. tools/typecheck-ratchet.test.mjs pins the count so it can only shrink.
/* ==========================================================================
   Projects 3D — build-in-3D + WebXR AR buildables for the unit culminating
   projects. Companion to projects-3d.css. SAME contract as the VISUALS/PRO/
   GOLD layers:

     • Only activates on <body class="pro-projects"> pages.
     • Purely additive & defensive: every feature try/caught, every DOM lookup
       guarded; missing element/config = silent no-op, never a throw.
     • Idempotent: re-running (or double-injection) is a no-op.
     • Never touches the page's own globals or inputs.
     • Self-contained: three.js from the vendored /assets/vendor/three-0.160.0
       ESM build (import map below), shared/arena3d for the scene kit, and no
       external CDN. Camera, labels and AR live in build3d-stage.js.

   How it works: fetches the page's ./build3d.json —

     { "version": 1,
       "builds": [ { "step": "step-3", "kind": "net-box",
                     "title": { "en": "…", "es": "…" },
                     "why":   { "en": "…", "es": "…" },
                     "data":  { "unit": "in", "min": 1, "max": 12,
                                "default": [6, 4, 3] } } ] }

   — then per build inserts a bilingual "Build It in 3D" card with a
   <div class="p3d-mount" data-kind="…"> into the named step panel (above nav).
   The matching build3d-<kind>.js module (default export (mount, data, P3D)),
   and with it three.js, is lazy-loaded the first time a card is shown, so pages
   without a build pay nothing.

   Injected by tools/inject-projects-3d.mjs (sentinel: projects-3d).
   ========================================================================== */
(function () {
  "use strict";
  if (typeof document === "undefined") return;
  if (window.__p3dBooted) return;
  window.__p3dBooted = true;

  /* The builders import the bare name "three"; tools/inject-projects-3d.mjs puts the
     import map in every project page head. */

  /* Whitelist: only these builders may mount. Each specifier is a literal on purpose:
     the Vite dev server rewrites a computed import() into code a classic script cannot run. */
  var KINDS = {
    "net-box": function () {
      return import("/shared/projects/build3d-net-box.js");
    },
    "data-bars": function () {
      return import("/shared/projects/build3d-data-bars.js");
    },
    "floor-plan": function () {
      return import("/shared/projects/build3d-floor-plan.js");
    },
    "coord-map": function () {
      return import("/shared/projects/build3d-coord-map.js");
    },
    "tile-extrude": function () {
      return import("/shared/projects/build3d-tile-extrude.js");
    },
  };

  var COPY = {
    badge: { en: "Build it in 3D — no grade", es: "Constrúyelo en 3D — sin nota" },
    ar: { en: "📱 Walk your model (AR)", es: "📱 Recorre tu modelo (RA)" },
    reset: { en: "↺ Reset", es: "↺ Reiniciar" },
    hint: {
      en: "Drag to rotate • scroll or pinch to zoom • arrow keys also rotate.",
      es: "Arrastra para girar • desplaza o pellizca para acercar • las flechas también giran.",
    },
    noWebGL: {
      en: "3D preview needs WebGL — the tool above still works. Try a newer browser to build in 3D.",
      es: "La vista 3D necesita WebGL — la herramienta de arriba funciona. Prueba un navegador más nuevo para construir en 3D.",
    },
  };

  var lang = function () {
    return (document.documentElement.getAttribute("lang") || "en").slice(0, 2) === "es"
      ? "es"
      : "en";
  };
  var t = function (obj) {
    if (!obj) return "";
    return obj[lang()] || obj.en || "";
  };

  function ready(fn) {
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", fn, { once: true });
    else fn();
  }

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }

  var builderPromises = {};
  function loadBuilder(kind) {
    if (builderPromises[kind]) return builderPromises[kind];
    builderPromises[kind] = KINDS[kind]().catch(function (e) {
      builderPromises[kind] = null;
      throw e;
    });
    return builderPromises[kind];
  }

  /* ---- what every builder gets ------------------------------------------ */
  var P3D = {
    lang: lang,
    t: t,
    el: el,
    copy: COPY,
    /* The canvas holder, print picture and control column every builder fills. */
    shell: function (mount, alt) {
      var wrap = el("div", "p3d-wrap");
      var stageBox = el("div", "p3d-stage");
      var holder = el("div", "p3d-canvas-holder");
      var hero = el("img", "p3d-hero");
      hero.alt = alt;
      stageBox.appendChild(holder);
      stageBox.appendChild(hero);
      var side = el("div", "p3d-side");
      wrap.appendChild(stageBox);
      wrap.appendChild(side);
      mount.appendChild(wrap);
      return { holder: holder, hero: hero, side: side, actions: el("div", "p3d-actions") };
    },
    /* Builds a labelled −/+ stepper; calls onChange(value) on every change. */
    stepper: function (label, val, min, max, onChange) {
      var f = el("div", "p3d-field");
      var lab = el("label", null, label);
      f.appendChild(lab);
      var row = el("div", "p3d-step");
      var minus = el("button", "p3d-btn", "−");
      var input = el("input");
      input.type = "text";
      input.inputMode = "numeric";
      input.value = String(val);
      input.setAttribute("aria-label", label);
      var plus = el("button", "p3d-btn", "+");
      function set(v) {
        v = Math.max(min, Math.min(max, v | 0));
        input.value = String(v);
        minus.disabled = v <= min;
        plus.disabled = v >= max;
        onChange(v);
      }
      minus.addEventListener("click", function () {
        set((parseInt(input.value, 10) || min) - 1);
      });
      plus.addEventListener("click", function () {
        set((parseInt(input.value, 10) || min) + 1);
      });
      input.addEventListener("change", function () {
        set(parseInt(input.value, 10) || min);
      });
      row.appendChild(minus);
      row.appendChild(input);
      row.appendChild(plus);
      f.appendChild(row);
      set(val);
      f.set = set;
      return f;
    },
  };

  /* ---- mount cards from build3d.json ------------------------------------ */
  function insertCard(build) {
    var panel = document.getElementById(build.step);
    if (!panel) return;
    var card = el("section", "p3d-card");
    card.setAttribute("data-p3d-kind", build.kind);
    card.appendChild(el("span", "p3d-badge", t(COPY.badge)));
    if (build.title) card.appendChild(el("h4", null, t(build.title)));
    if (build.why) card.appendChild(el("p", "p3d-why", t(build.why)));
    var mount = el("div", "p3d-mount");
    mount.setAttribute("data-kind", build.kind);
    card.appendChild(mount);
    /* insert above the step's nav buttons if present, else append */
    var nav = panel.querySelector(".step-nav, .wizard-nav, .pki-nav, nav");
    if (nav && nav.parentNode === panel) panel.insertBefore(card, nav);
    else panel.appendChild(card);
    observe(mount, build);
  }

  function isVisible(node) {
    return !!(node && (node.offsetWidth || node.offsetHeight || node.getClientRects().length));
  }
  /* Mount the builder once the card actually has layout. In the project pages
     each wizard step is display:none until the student navigates to it, so an
     IntersectionObserver alone never fires (a hidden step is never "intersecting")
     and the card would sit blank. We therefore mount on the FIRST of: the step
     becoming visible (MutationObserver on the step's style/class), the card
     scrolling into view (IntersectionObserver), or a short visibility poll — and
     only when the mount has real size, so the WebGL canvas is sized correctly. */
  function observe(mount, build) {
    mount.__p3dBuild = build;
    var localIO = null,
      mo = null,
      poll = 0,
      done = false;
    function fire() {
      if (done || !isVisible(mount)) return;
      done = true;
      if (localIO) localIO.disconnect();
      if (mo) mo.disconnect();
      if (poll) {
        clearInterval(poll);
        poll = 0;
      }
      mountBuilder(mount, build);
    }
    if ("IntersectionObserver" in window) {
      localIO = new IntersectionObserver(
        function (es) {
          for (var i = 0; i < es.length; i++)
            if (es[i].isIntersecting) {
              fire();
              break;
            }
        },
        { rootMargin: "200px" },
      );
      localIO.observe(mount);
    }
    var step = document.getElementById(build.step);
    if (step && "MutationObserver" in window) {
      mo = new MutationObserver(fire);
      mo.observe(step, { attributes: true, attributeFilter: ["style", "class", "hidden"] });
    }
    poll = setInterval(fire, 300);
    setTimeout(function () {
      if (poll && !done) {
        clearInterval(poll);
        poll = 0;
      }
    }, 20000);
    fire();
  }

  function mountBuilder(mount, build) {
    if (mount.__p3dMounted) return;
    mount.__p3dMounted = true;
    loadBuilder(build.kind)
      .then(function (builder) {
        builder.default(mount, build.data || {}, P3D);
      })
      .catch(function (e) {
        console.warn("projects-3d:", e);
        mount.appendChild(el("div", "p3d-fallback", t(COPY.noWebGL)));
      });
  }

  function boot() {
    try {
      if (!document.body || !document.body.classList.contains("pro-projects")) return;
      fetch("./build3d.json", { cache: "no-cache" })
        .then(function (r) {
          return r.ok ? r.json() : null;
        })
        .then(function (cfg) {
          if (!cfg || !Array.isArray(cfg.builds)) return;
          cfg.builds.forEach(function (b) {
            if (b && b.step && b.kind && KINDS[b.kind]) {
              try {
                insertCard(b);
              } catch (_e) {}
            }
          });
        })
        .catch(function () {});
    } catch (_e) {}
  }

  ready(boot);
})();
