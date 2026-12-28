/* Distribute arrows: the one shared "draw the arrows, then multiply" helper for a(b + c) problems.
   Used by the family homework pages (scripts/lib/homework-lab.assist.js, bundled into homework-lab) and by the
   Unit 6 Gearworks game (curriculum/unit-6-gearworks/gearworks.mjs, loaded as a classic script).

   The student draws an arrow from the number outside the brackets to EACH number inside (tap the outside number, then
   tap an inside number; or drag), then multiplies along each arrow. It is a scaffold, not the answer: it never prints a
   product, and the two boxes only say whether the student's own multiplication is right. It adds no problem and records
   nothing. Plain ES5, no dependencies.

   window.EWLDistributeArrows = { parse(text) -> {outside, first, sign, second} | null,
                                  mount(host, parsed, { es, bilingual, compact }) -> { destroy() } } */
(function () {
  "use strict";
  if (typeof window === "undefined" || window.EWLDistributeArrows) return;

  var PATTERN = /(\d+(?:\.\d+)?)\s*\(\s*(\d*[a-z]?)\s*([+\-−])\s*(\d*[a-z]?)\s*\)/i;
  var STYLE_ID = "ewl-dar-style";
  var CSS =
    ".dar{margin:10px 0 14px;padding:12px 14px;border-radius:14px;border:1px solid #b7d4d1;background:#eef7f6;color:#0f2238;font-family:inherit}" +
    ".dar-title{margin:0 0 6px;font-weight:800}" +
    ".dar-say{margin:6px 0;min-height:1.5em;font-weight:700}" +
    ".dar-stage{position:relative;padding:34px 4px 6px}" +
    ".dar-row{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:nowrap;font-weight:800;font-size:clamp(1.3rem,6vw,1.9rem)}" +
    ".dar-num{min-width:48px;min-height:48px;padding:2px 12px;border-radius:12px;border:2px solid #0e7c78;background:#fff;color:#0f2238;font:inherit;cursor:pointer}" +
    ".dar-num.dar-out{background:#f2c15b;border-color:#b8860b}" +
    ".dar-num[aria-pressed=true]{box-shadow:0 0 0 4px rgba(14,124,120,.35)}" +
    ".dar-num.dar-done{background:#d9f2e6;border-color:#1c8a5a}" +
    ".dar-num:focus-visible{outline:3px solid #0e7c78;outline-offset:2px}" +
    ".dar-sym{font-weight:800}" +
    ".dar-svg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2;overflow:visible}" +
    ".dar-arrow{fill:none;stroke:#0e7c78;stroke-width:3.5;stroke-linecap:round}" +
    ".dar-rubber{fill:none;stroke:#0e7c78;stroke-width:3;stroke-dasharray:6 6;stroke-linecap:round}" +
    ".dar-arrow.dar-draw{stroke-dasharray:var(--dar-len);stroke-dashoffset:var(--dar-len);animation:dar-draw .45s ease-out forwards}" +
    "@keyframes dar-draw{to{stroke-dashoffset:0}}" +
    "@media (prefers-reduced-motion:reduce){.dar-arrow.dar-draw{animation:none;stroke-dashoffset:0}}" +
    ".dar-mult{display:none;margin-top:10px}" +
    ".dar.dar-armed .dar-mult{display:block}" +
    ".dar-line{display:flex;align-items:center;gap:8px;margin:6px 0;font-weight:800;font-size:1.15rem;flex-wrap:wrap}" +
    ".dar-in{width:96px;min-height:44px;padding:4px 10px;border-radius:10px;border:2px solid #8fa3ad;background:#fff;color:#0f2238;font:inherit;text-align:center}" +
    ".dar-in:focus-visible{outline:3px solid #0e7c78;outline-offset:2px}" +
    ".dar-in.dar-ok{border-color:#1c8a5a;background:#d9f2e6}" +
    ".dar-tick{min-width:1.5em;font-weight:800;color:#1c8a5a}" +
    ".dar-reset{margin-top:6px;min-height:44px;padding:4px 14px;border-radius:10px;border:1.5px solid #8fa3ad;background:#fff;color:#0f2238;font:inherit;font-weight:700;cursor:pointer}" +
    ".dar-final{margin:8px 0 0;font-weight:700}";

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function parse(text) {
    var m = PATTERN.exec(String(text || ""));
    if (!m || !m[2] || !m[4]) return null;
    return { outside: m[1], first: m[2], sign: m[3] === "+" ? "+" : "−", second: m[4] };
  }

  /* A term like "3x" is 3 of the letter x; "x" is 1 of x; "6" is just 6. */
  function split(term) {
    var m = /^(\d*)([a-z]?)$/i.exec(term);
    return { n: m[1] === "" ? 1 : Number(m[1]), v: m[2] || "" };
  }
  function product(outside, term) {
    var t = split(term);
    var n = Math.round(Number(outside) * t.n * 1000) / 1000;
    return { n: n, v: t.v };
  }
  function squash(value) {
    return String(value)
      .toLowerCase()
      .replace(/[\s·×*]/g, "");
  }
  function matches(typed, expected) {
    var e = String(expected.n) + expected.v;
    var t = squash(typed);
    return t === e || (expected.v && expected.n === 1 && t === "1" + expected.v);
  }

  function mount(host, parsed, opts) {
    ensureStyle();
    opts = opts || {};
    var es = !!opts.es;
    function say(en, esText) {
      if (opts.bilingual)
        return (
          '<span class="lang-en">' +
          en +
          '</span><span class="lang-es" lang="es">' +
          esText +
          "</span>"
        );
      return es ? esText : en;
    }
    function plain(en, esText) {
      return es ? esText : en;
    }
    var NS = "http://www.w3.org/2000/svg";
    var arrows = {}; /* "first" | "second" -> true once drawn */
    var selected = false;
    var drag = null;

    var root = document.createElement("div");
    root.className = "dar";
    root.setAttribute("role", "group");
    root.setAttribute(
      "aria-label",
      plain("Draw the arrows, then multiply", "Dibuja las flechas y luego multiplica"),
    );
    // A bilingual page changes language later; its switch reads these two.
    if (opts.swapAria) {
      root.setAttribute("data-aria-en", "Draw the arrows, then multiply");
      root.setAttribute("data-aria-es", "Dibuja las flechas y luego multiplica");
      if (document.documentElement.lang === "es")
        root.setAttribute("aria-label", "Dibuja las flechas y luego multiplica");
    }
    root.innerHTML =
      (opts.compact
        ? ""
        : '<p class="dar-title">' +
          say("Draw the arrows, then multiply", "Dibuja las flechas y luego multiplica") +
          "</p>") +
      '<p class="dar-say" aria-live="polite"></p>' +
      '<div class="dar-stage"><svg class="dar-svg" aria-hidden="true"></svg><div class="dar-row"></div></div>' +
      '<div class="dar-mult"></div>';
    var sayEl = root.querySelector(".dar-say");
    var svg = root.querySelector(".dar-svg");
    var stage = root.querySelector(".dar-stage");
    var row = root.querySelector(".dar-row");
    var mult = root.querySelector(".dar-mult");

    function sym(text) {
      var s = document.createElement("span");
      s.className = "dar-sym";
      s.setAttribute("aria-hidden", "true");
      s.textContent = text;
      return s;
    }
    function num(text, cls, label) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "dar-num " + cls;
      b.textContent = text;
      b.setAttribute("aria-label", label);
      return b;
    }
    var outBtn = num(
      parsed.outside,
      "dar-out",
      plain("Outside number " + parsed.outside, "Número de afuera " + parsed.outside),
    );
    outBtn.setAttribute("aria-pressed", "false");
    var firstBtn = num(
      parsed.first,
      "dar-in1",
      plain("Inside number " + parsed.first, "Número de adentro " + parsed.first),
    );
    var secondBtn = num(
      parsed.second,
      "dar-in2",
      plain("Inside number " + parsed.second, "Número de adentro " + parsed.second),
    );
    row.appendChild(outBtn);
    row.appendChild(sym("("));
    row.appendChild(firstBtn);
    row.appendChild(sym(parsed.sign));
    row.appendChild(secondBtn);
    row.appendChild(sym(")"));

    function setSay() {
      var drawn = (arrows.first ? 1 : 0) + (arrows.second ? 1 : 0);
      if (drawn === 2)
        sayEl.innerHTML = say(
          "Both arrows are drawn. Now multiply along each arrow.",
          "Las dos flechas están dibujadas. Ahora multiplica por cada flecha.",
        );
      else if (!selected)
        sayEl.innerHTML = say(
          drawn === 1
            ? "One more! Tap " + parsed.outside + ", then the other number inside."
            : "Step 1: tap the outside number (" +
                parsed.outside +
                "), then tap a number inside the brackets.",
          drawn === 1
            ? "¡Una más! Toca " + parsed.outside + " y luego el otro número de adentro."
            : "Paso 1: toca el número de afuera (" +
                parsed.outside +
                ") y luego un número dentro del paréntesis.",
        );
      else
        sayEl.innerHTML = say(
          "Now tap a number inside the brackets to draw the arrow.",
          "Ahora toca un número dentro del paréntesis para dibujar la flecha.",
        );
    }

    function center(el) {
      var s = stage.getBoundingClientRect();
      var r = el.getBoundingClientRect();
      return { x: r.left - s.left + r.width / 2, top: r.top - s.top, bottom: r.bottom - s.top };
    }
    function pathFor(from, to) {
      var lift = Math.min(30, 12 + Math.abs(to.x - from.x) / 8);
      var y = Math.min(from.top, to.top) - 2;
      return (
        "M" +
        from.x +
        "," +
        y +
        " C" +
        from.x +
        "," +
        (y - lift) +
        " " +
        to.x +
        "," +
        (y - lift) +
        " " +
        to.x +
        "," +
        y
      );
    }
    function head(to) {
      var y = to.top - 2;
      return (
        "M" + (to.x - 7) + "," + (y - 9) + " L" + to.x + "," + y + " L" + (to.x + 7) + "," + (y - 9)
      );
    }
    function draw(which, animate) {
      var from = center(outBtn);
      var to = center(which === "first" ? firstBtn : secondBtn);
      var group = document.createElementNS(NS, "g");
      group.setAttribute("data-arrow", which);
      var curve = document.createElementNS(NS, "path");
      curve.setAttribute("class", "dar-arrow" + (animate ? " dar-draw" : ""));
      curve.setAttribute("d", pathFor(from, to));
      curve.style.setProperty("--dar-len", "400");
      var tip = document.createElementNS(NS, "path");
      tip.setAttribute("class", "dar-arrow");
      tip.setAttribute("d", head(to));
      group.appendChild(curve);
      group.appendChild(tip);
      svg.appendChild(group);
    }
    function redraw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      if (arrows.first) draw("first", false);
      if (arrows.second) draw("second", false);
    }

    function buildMultiply() {
      var p1 = product(parsed.outside, parsed.first);
      var p2 = product(parsed.outside, parsed.second);
      mult.innerHTML = "";
      function line(term, expected) {
        var wrap = document.createElement("div");
        wrap.className = "dar-line";
        var lab = document.createElement("span");
        lab.textContent = parsed.outside + " × " + term + " =";
        var input = document.createElement("input");
        input.type = "text";
        input.className = "dar-in";
        input.autocomplete = "off";
        input.spellcheck = false;
        input.setAttribute(
          "aria-label",
          plain(
            "Multiply " + parsed.outside + " times " + term,
            "Multiplica " + parsed.outside + " por " + term,
          ),
        );
        var tick = document.createElement("span");
        tick.className = "dar-tick";
        tick.setAttribute("aria-live", "polite");
        input.addEventListener("input", function () {
          var ok = matches(input.value, expected);
          input.classList.toggle("dar-ok", ok);
          tick.textContent = ok ? "✓" : "";
          finalLine();
        });
        wrap.appendChild(lab);
        wrap.appendChild(input);
        wrap.appendChild(tick);
        mult.appendChild(wrap);
        return input;
      }
      line(parsed.first, p1);
      line(parsed.second, p2);
      var fin = document.createElement("p");
      fin.className = "dar-final";
      mult.appendChild(fin);
      function finalLine() {
        var ok = mult.querySelectorAll(".dar-ok").length === 2;
        fin.innerHTML = ok
          ? say(
              "Join your two answers with " +
                parsed.sign +
                ". Use that to answer the question below.",
              "Une tus dos respuestas con " +
                parsed.sign +
                ". Úsalo para responder la pregunta de abajo.",
            )
          : "";
      }
      var reset = document.createElement("button");
      reset.type = "button";
      reset.className = "dar-reset";
      reset.textContent = plain("Clear arrows", "Borrar flechas");
      reset.addEventListener("click", function () {
        arrows = {};
        selected = false;
        outBtn.setAttribute("aria-pressed", "false");
        firstBtn.classList.remove("dar-done");
        secondBtn.classList.remove("dar-done");
        root.classList.remove("dar-armed");
        redraw();
        setSay();
        outBtn.focus();
      });
      mult.appendChild(reset);
    }

    function connect(which) {
      if (arrows[which]) return;
      arrows[which] = true;
      selected = false;
      outBtn.setAttribute("aria-pressed", "false");
      (which === "first" ? firstBtn : secondBtn).classList.add("dar-done");
      draw(which, true);
      if (arrows.first && arrows.second) {
        outBtn.classList.add("dar-done");
        buildMultiply();
        root.classList.add("dar-armed");
      }
      setSay();
    }
    function tapInside(which) {
      if (!selected) {
        sayEl.innerHTML = say(
          "First tap the outside number (" + parsed.outside + ").",
          "Primero toca el número de afuera (" + parsed.outside + ").",
        );
        return;
      }
      connect(which);
    }
    outBtn.addEventListener("click", function () {
      if (arrows.first && arrows.second) return;
      selected = !selected;
      outBtn.setAttribute("aria-pressed", selected ? "true" : "false");
      setSay();
    });
    firstBtn.addEventListener("click", function () {
      tapInside("first");
    });
    secondBtn.addEventListener("click", function () {
      tapInside("second");
    });

    /* Drag from the outside number onto an inside number. A plain tap still works (click handlers above).
       The window listeners exist only while a drag is in progress, so a page that remounts this leaks nothing. */
    var rubber = document.createElementNS(NS, "path");
    rubber.setAttribute("class", "dar-rubber");
    function onMove(e) {
      if (!drag) return;
      if (!drag.moved && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 8) return;
      drag.moved = true;
      var s = stage.getBoundingClientRect();
      var from = center(outBtn);
      rubber.setAttribute(
        "d",
        "M" + from.x + "," + from.top + " L" + (e.clientX - s.left) + "," + (e.clientY - s.top),
      );
      if (!rubber.parentNode) svg.appendChild(rubber);
    }
    function onUp(e) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      var moved = drag && drag.moved;
      drag = null;
      if (rubber.parentNode) rubber.parentNode.removeChild(rubber);
      if (!moved) return;
      var at = document.elementFromPoint(e.clientX, e.clientY);
      if (at === firstBtn) connect("first");
      else if (at === secondBtn) connect("second");
    }
    outBtn.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, moved: false };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });
    function onResize() {
      if (!root.isConnected) window.removeEventListener("resize", onResize);
      else redraw();
    }
    window.addEventListener("resize", onResize);

    setSay();
    host.appendChild(root);
    return {
      destroy: function () {
        window.removeEventListener("resize", onResize);
        if (root.parentNode) root.parentNode.removeChild(root);
      },
    };
  }

  window.EWLDistributeArrows = { parse: parse, mount: mount };
})();
