/*
 * Delegated actions for the family homework page.
 *
 * Markup names what a control does with data attributes and never carries code:
 *   data-act="fn"            click  -> window.fn(...args)
 *   data-act-input="fn"      input  (also change, keydown, dragstart, dragend, dragover, drop)
 *   data-act="a b c"         call a, then b, then c; only `a` receives the arguments
 *   data-args='["x", 3]'     arguments; "$el" is the element, "$ev" the event, "$value" the
 *                            element's value, and a literal string that starts with "$" is
 *                            written "$$..." (see scripts/lib/homework-actions.mjs)
 *   data-prevent             preventDefault() on that event, like `return false` did
 *   data-stop                stopPropagation(), like `event.stopPropagation()` did
 *
 * One listener per event type replaces ~400 inline handlers on every page. Like inline
 * handlers, an action fires on the element and then on each ancestor that has one, until a
 * handler stops propagation.
 */
(() => {
  const EVENTS = [
    "click",
    "change",
    "input",
    "keydown",
    "dragstart",
    "dragend",
    "dragover",
    "drop",
  ];

  /** Small named behaviours that used to be inline statements. Signature: (el, ev, ...args). */
  const BUILTIN = {
    hwNoop: () => {},
    // A vocabulary flashcard: the face that is turned away leaves the tab order and the tree.
    hwFlipCard: (el) => {
      const card = el.closest(".vocab-card");
      if (!card) return;
      const flipped = card.classList.toggle("flipped");
      card.querySelector(".vocab-card-front")?.toggleAttribute("inert", flipped);
      card.querySelector(".vocab-card-back")?.toggleAttribute("inert", !flipped);
      card.querySelector(".flip-prompt")?.setAttribute("aria-expanded", String(flipped));
    },
    hwToggleClass: (el, _ev, name) => el.classList.toggle(name),
    hwPrint: () => window.print(),
    // Enter or Space on a focusable non-button activates it like a click.
    hwActivateOnKey: (el, ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        el.click();
      }
    },
    hwOpenDetails: (_el, _ev, id) => {
      const node = document.getElementById(id);
      if (node) node.open = true;
    },
    hwOpenMorePractice: (_el, _ev, tab) => {
      window.switchHomeworkTab(tab);
      document.querySelector(".more-practice")?.setAttribute("open", "");
    },
    hwCloseVocabPopup: () => window.__closeHwVocabPopup?.(),
    hwInsertSentenceStarter: (el, _ev, idx) =>
      window.insertSentenceStarter(
        idx,
        window.pickLangText(el.dataset.starterEn, el.dataset.starterEs),
      ),
    hwInsertWord: (el, _ev, idx) =>
      window.insertWord(idx, window.pickLangText(el.dataset.wordEn, el.dataset.wordEs)),
    hwSpeakProblem: (_el, _ev, idx) => {
      const stem = (lang) =>
        document.querySelector(`#problem_${idx} .problem-stem .lang-${lang}`)?.textContent || "";
      window.speakHomeworkText(stem("en"), stem("es"));
    },
    // Reads one element's English and Spanish text aloud (tap-to-reveal prompts), in the page language.
    hwSpeakById: (_el, _ev, id) => {
      const said = (lang) =>
        [...document.querySelectorAll(`#${id} .lang-${lang}`)]
          .map((node) => node.textContent.trim())
          .filter(Boolean)
          .join(" ");
      window.speakHomeworkText(said("en"), said("es"));
    },
    // Reads the grown-up's "what your student is learning" and "ask this" drawers aloud.
    hwSpeakCopilot: () => {
      const said = (lang) =>
        ["hw_copilot_learning", "hw_copilot_ask"]
          .map((id) => document.querySelector(`#${id} .lang-${lang}`)?.textContent.trim() || "")
          .filter(Boolean)
          .join(" ");
      window.speakHomeworkText(said("en"), said("es"));
    },
  };

  const resolve = (arg, el, ev) => {
    if (typeof arg !== "string" || arg[0] !== "$") return arg;
    if (arg === "$el") return el;
    if (arg === "$ev") return ev;
    if (arg === "$value") return el.value;
    return arg.slice(1);
  };

  const attrFor = (type, base) => (type === "click" ? base : `${base}-${type}`);

  function run(el, type, ev) {
    const names = el.getAttribute(attrFor(type, "data-act")).split(/\s+/).filter(Boolean);
    let raw = [];
    try {
      raw = JSON.parse(el.getAttribute(attrFor(type, "data-args")) || "[]");
    } catch (error) {
      console.error("homework action: unreadable data-args", error);
    }
    const args = raw.map((arg) => resolve(arg, el, ev));
    names.forEach((name, i) => {
      const own = BUILTIN[name];
      const fn = own || window[name];
      if (typeof fn !== "function") {
        console.error(`homework action: no function named ${name}`);
        return;
      }
      if (own) own(el, ev, ...(i === 0 ? args : []));
      else fn.apply(window, i === 0 ? args : []);
    });
    if (el.hasAttribute(attrFor(type, "data-prevent"))) ev.preventDefault();
    if (el.hasAttribute(attrFor(type, "data-stop"))) ev.stopPropagation();
  }

  for (const type of EVENTS) {
    document.addEventListener(type, (ev) => {
      const attr = attrFor(type, "data-act");
      for (let el = ev.target; el?.nodeType === 1; el = el.parentElement) {
        if (!el.hasAttribute(attr)) continue;
        run(el, type, ev);
        if (ev.cancelBubble) break;
      }
    });
  }
})();

/*
 * Stacked fractions on the family homework pages and the Learning Lab (/math/studio/<lesson>/): "7/2" is drawn as 7 over 2, and "2 1/4" as 2 and a stacked 1/4,
 * in every problem, choice, hint and explanation (Joel, 2026-11-17: "Fractions should be vertical").
 *
 * Text nodes are rewritten in place, including content the page renders later (a MutationObserver), so no
 * generator has to know about it. The slash stays in the DOM, visually hidden, so textContent (which the
 * answer checks and the read-aloud use) still reads "7/2". Inputs, drawings (SVG), code and anything marked
 * data-no-frac are left alone. A slash between dates or words, or a run like 1/2/3, is not a fraction.
 */
(() => {
  const FRACTION = /(^|[^\w/.])(\d{1,4})\/(\d{1,4})(?![\w/])/g;
  const SKIP = new Set([
    "SCRIPT",
    "STYLE",
    "TEXTAREA",
    "INPUT",
    "SELECT",
    "OPTION",
    "CODE",
    "PRE",
    "TITLE",
    "NOSCRIPT",
  ]);

  // Live models rewrite their own readouts in place; replacing those nodes would leave them updating detached copies.
  const LIVE = "[data-mission-stage], .ms-model, [data-no-frac]";

  function skipped(el) {
    if (el?.closest?.(LIVE)) return true;
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      if (SKIP.has(node.nodeName) || node.namespaceURI === "http://www.w3.org/2000/svg")
        return true;
      if (
        node.classList.contains("hw-frac") ||
        node.isContentEditable ||
        node.hasAttribute("data-no-frac")
      )
        return true;
    }
    return false;
  }

  function fractionNode(num, den) {
    const frac = document.createElement("span");
    frac.className = "hw-frac";
    const top = document.createElement("span");
    top.className = "hw-frac-num";
    top.textContent = num;
    const slash = document.createElement("span");
    slash.className = "hw-frac-slash";
    slash.textContent = "/";
    const bottom = document.createElement("span");
    bottom.className = "hw-frac-den";
    bottom.textContent = den;
    frac.append(top, slash, bottom);
    return frac;
  }

  function typesetText(node) {
    const text = node.nodeValue;
    if (!text || text.indexOf("/") < 0) return;
    FRACTION.lastIndex = 0;
    if (!FRACTION.test(text)) return;
    if (skipped(node.parentElement)) return;
    FRACTION.lastIndex = 0;
    const out = document.createDocumentFragment();
    let last = 0;
    let match = FRACTION.exec(text);
    while (match) {
      const start = match.index + match[1].length;
      out.append(text.slice(last, start), fractionNode(match[2], match[3]));
      last = start + match[2].length + 1 + match[3].length;
      match = FRACTION.exec(text);
    }
    out.append(text.slice(last));
    node.replaceWith(out);
  }

  // Drawings: a label made of numbers, symbols and short words gets its fractions stacked too, laid out with the
  // drawing kit's own width rule (assets/family-studio/picture-kit.mjs textW) around the label's anchor and baseline.
  const SVG_NS = "http://www.w3.org/2000/svg";
  const SVG_FRACTION = /(\d{1,4})\/(\d{1,4})(?![\d/])/g;
  // Real text widths from an off-screen SVG using the label's own computed font (works for labels in hidden stops,
  // whose own getComputedTextLength is 0). Falls back to the drawing kit's 0.58em-per-character rule.
  let ruler = null;
  function measure(str, font) {
    try {
      if (!ruler) {
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute(
          "style",
          "position:absolute;left:-9999px;top:0;width:0;height:0;overflow:hidden;visibility:hidden",
        );
        ruler = document.createElementNS(SVG_NS, "text");
        svg.append(ruler);
        document.body.append(svg);
      }
      ruler.setAttribute("style", `font:${font}`);
      ruler.textContent = str;
      return ruler.getComputedTextLength();
    } catch {
      return 0;
    }
  }
  let fontOf = "";
  let labelFill = "currentColor";
  const charW = (str, size) => {
    const css = fontOf.replace(/\b\d+(\.\d+)?px\b/, `${size}px`);
    return measure(str, css) || str.length * size * 0.58;
  };
  function svgText(proto, x, y, str, size, anchor) {
    const t = document.createElementNS(SVG_NS, "text");
    for (const a of proto.attributes)
      if (!/^(x|y|dx|dy|text-anchor|style)$/.test(a.name)) t.setAttribute(a.name, a.value);
    t.setAttribute("x", x.toFixed(1));
    t.setAttribute("y", y.toFixed(1));
    t.setAttribute("text-anchor", anchor);
    // The label's resolved colour, set directly: a drawing's CSS may colour labels through a child selector
    // (svg > text) that no longer matches once the pieces sit inside a group.
    t.setAttribute(
      "style",
      `${proto.getAttribute("style") || ""};font-size:${size.toFixed(1)}px;fill:${labelFill}`,
    );
    t.textContent = str;
    return t;
  }
  function stackSvgLabel(el) {
    if (el.childElementCount || el.closest(LIVE)) return;
    const str = el.textContent;
    SVG_FRACTION.lastIndex = 0;
    if (!str || !SVG_FRACTION.test(str)) return;
    const cs = getComputedStyle(el);
    labelFill = cs.fill && cs.fill !== "none" ? cs.fill : "currentColor";
    const size = parseFloat(cs.fontSize) || 14;
    fontOf = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    const f = Math.max(12, Math.round(size * 0.8));
    const parts = str.split(/(\d{1,4}\/\d{1,4})(?![\d/])/).filter((p) => p !== "");
    const isFrac = (p) => /^\d{1,4}\/\d{1,4}$/.test(p);
    const widthOf = (p) => {
      if (isFrac(p)) {
        const [n, d] = p.split("/");
        return Math.max(charW(n, f), charW(d, f)) + 4;
      }
      const spaces = p.length - p.trim().length;
      return charW(p.trim(), size) + spaces * size * 0.28;
    };
    const total = parts.reduce((sum, p) => sum + widthOf(p), 0);
    const x = parseFloat(el.getAttribute("x")) || 0;
    const y = parseFloat(el.getAttribute("y")) || 0;
    const anchor = el.getAttribute("text-anchor") || getComputedStyle(el).textAnchor || "start";
    let cx = anchor === "middle" ? x - total / 2 : anchor === "end" ? x - total : x;
    const bar = y - 0.33 * size;
    const g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("class", "hw-svg-frac");
    g.setAttribute("aria-label", str);
    for (const p of parts) {
      const w = widthOf(p);
      if (isFrac(p)) {
        const [n, d] = p.split("/");
        const mid = cx + w / 2;
        g.append(svgText(el, mid, bar - 0.22 * f, n, f, "middle"));
        // The bar is a thin rect with the label's own class, so it paints in the label's (token) colour.
        const line = document.createElementNS(SVG_NS, "rect");
        // Same paint as the label: its class, or its own fill attribute (the older mini models colour labels that
        // way), so the bar is never the default black.
        for (const a of ["class", "fill-opacity", "opacity"])
          if (el.getAttribute(a)) line.setAttribute(a, el.getAttribute(a));
        line.style.fill = labelFill;
        line.setAttribute("x", (cx + 1).toFixed(1));
        line.setAttribute("y", (bar - 0.75).toFixed(1));
        line.setAttribute("width", Math.max(1, w - 2).toFixed(1));
        line.setAttribute("height", Math.max(1.4, size / 11).toFixed(1));
        g.append(line);
        g.append(svgText(el, mid, bar + 0.94 * f, d, f, "middle"));
      } else if (p.trim()) {
        const lead = (p.length - p.trimStart().length) * size * 0.28;
        g.append(svgText(el, cx + lead, y, p.trim(), size, "start"));
      }
      cx += w;
    }
    el.replaceWith(g);
  }
  function typesetSvg(root) {
    const scope = root.nodeType === 1 ? root : root.parentElement;
    if (!scope) return;
    const svgs = scope.matches?.("svg") ? [scope] : [...scope.querySelectorAll("svg")];
    const host = scope.closest?.("svg");
    if (host) svgs.push(host);
    for (const svg of svgs) svg.querySelectorAll("text").forEach(stackSvgLabel);
  }

  function typeset(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (root.parentElement?.closest("svg")) return typesetSvg(root.parentElement);
      return typesetText(root);
    }
    if (root.nodeType !== 1) return;
    if (root.namespaceURI === SVG_NS || root.closest?.("svg")) return typesetSvg(root);
    if (skipped(root)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode())
      if (n.nodeValue.indexOf("/") >= 0) nodes.push(n);
    nodes.forEach(typesetText);
    typesetSvg(root);
  }

  let pending = new Set();
  let scheduled = false;
  function flush() {
    scheduled = false;
    const roots = pending;
    pending = new Set();
    observer.disconnect();
    roots.forEach((r) => {
      if (r.isConnected) typeset(r);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "characterData") pending.add(r.target);
      else r.addedNodes.forEach((n) => pending.add(n));
    }
    if (!scheduled && pending.size) {
      scheduled = true;
      requestAnimationFrame(flush);
    }
  });

  // The stacked-fraction rules ride with this script instead of the render-blocking stylesheets, so the page's first
  // view does not grow (data/family-performance-budget.json). Same layer and tokens as assets/design/family/.
  const CSS =
    "@layer patterns{.hw-frac{position:relative;display:inline-flex;flex-direction:column;align-items:center;" +
    "vertical-align:middle;margin-inline:.12em;line-height:1.05;font-variant-numeric:lining-nums tabular-nums}" +
    ".hw-frac-num{padding-inline:.15em;padding-block-end:.06em;border-block-end:.09em solid currentColor}" +
    ".hw-frac-den{padding-block-start:.06em}.hw-frac-slash{position:absolute;inline-size:1px;block-size:1px;" +
    "overflow:hidden;clip-path:inset(50%);white-space:nowrap}" +
    // "Coming up next:" and the full worked example open on tap; a chevron says so (they read as plain text).
    ".hw-session-more>summary,.fp-example>summary.fp-label{gap:var(--fm-space-2)}" +
    ".fp-example>summary.fp-label{justify-content:space-between;margin:0;font-size:var(--fm-fs-md);letter-spacing:0;" +
    "text-transform:none;color:var(--fm-info-ink)}" +
    ".hw-session-more>summary::after,.fp-example>summary::after{content:'';flex:none;inline-size:.55rem;" +
    "block-size:.55rem;border:solid currentColor;border-width:0 3px 3px 0;transform:rotate(45deg) translate(-2px,-2px);" +
    "transition:transform var(--fm-dur-2) var(--fm-ease)}" +
    ".hw-session-more[open]>summary::after,.fp-example[open]>summary::after{transform:rotate(-135deg) translate(-2px,-2px)}}";
  function addStyle() {
    if (document.getElementById("hw-frac-style")) return;
    const style = document.createElement("style");
    style.id = "hw-frac-style";
    style.textContent = CSS;
    document.head.append(style);
  }

  function start() {
    addStyle();
    typeset(document.body);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  window.__hwTypesetFractions = typeset;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();


/* Background knowledge sheet (scripts/lib/homework-background.mjs). */
(function () {
  var BUNDLE = '/assets/homework/homework-background-f34f3c3ec1.bundle.js';
  var LESSONS = ["2-1","2-10","2-11","2-12","2-2","2-3","2-4","2-5","2-6","2-7","2-8","2-9","3-1","3-10","3-2","3-3","3-4","3-5","3-6","3-7","3-8","3-9","4-1","4-2","4-3","4-4","4-5","5-1","5-10","5-2","5-3","5-4","5-5","5-6","5-7","5-8","5-9","6-1","6-10","6-11","6-12","6-13","6-14","6-15","6-2","6-3","6-4","6-5","6-6","6-7","6-8","6-9","7-1","7-2","7-3","7-4","7-5","7-6","7-7","7-8","7-9","8-1","8-2","8-3","8-4","8-5","8-6","8-7","9-1","9-2","9-3","9-4"];
  var LESSON = String(window.LESSON_ID || '').replace(/-part\d+$/, '');
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bi(t) { return '<span class="lang-en">' + esc(t.en) + '</span><span class="lang-es" lang="es">' + esc(t.es) + '</span>'; }
  function render(body, skills) {
    body.innerHTML = '';
    body.append(el('p', 'hw-explore-lead', bi({ en: "Tonight's lesson builds on these skills. Read one together, then try its quick check.", es: 'La lección de hoy se basa en estas destrezas. Lean una juntos y luego prueben la pregunta rápida.' })));
    skills.forEach(function (s, i) {
      var card = el('section', 'fm-card hw-bg-skill');
      var hid = 'hw_bg_skill_' + i;
      card.setAttribute('aria-labelledby', hid);
      var h = el('h3', 'hw-bg-name', '<span class="hw-bg-num" aria-hidden="true">' + (i + 1) + '</span>' + bi(s.name));
      h.id = hid;
      // Read the whole skill aloud in the page's language (the page's own speaker, so voice and speed settings apply).
      var say = function (k) { return [s.name, s.why].concat(s.steps, [{ en: 'Example. ' + s.example.en, es: 'Ejemplo. ' + s.example.es }]).map(function (t) { return t[k]; }).join('. '); };
      var listen = el('button', 'fm-btn hw-bg-listen', '🔊 ' + bi({ en: 'Listen', es: 'Escuchar' }));
      listen.type = 'button';
      listen.addEventListener('click', function () { if (typeof window.speakHomeworkText === 'function') window.speakHomeworkText(say('en'), say('es')); });
      if (typeof window.speakHomeworkText !== 'function') listen.hidden = true;
      card.append(h, el('p', 'hw-bg-why', bi(s.why)), listen);
      var ol = el('ol', 'hw-bg-steps');
      s.steps.forEach(function (st) { ol.append(el('li', '', bi(st))); });
      card.append(ol);
      card.append(el('p', 'hw-bg-example', '<strong>' + bi({ en: 'Example', es: 'Ejemplo' }) + '</strong> ' + bi(s.example)));
      if (s.model) {
        var fig = el('figure', 'hw-bg-figure');
        card.append(fig);
        drawModel(fig, s.model);
      }
      var c = s.check;
      var check = el('div', 'hw-bg-check');
      check.append(el('p', 'hw-bg-q', '<strong>' + bi({ en: 'Quick check', es: 'Pregunta rápida' }) + '</strong> ' + bi(c.q)));
      var row = el('div', 'hw-bg-options');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-labelledby', hid);
      var fb = el('p', 'hw-bg-feedback');
      fb.setAttribute('role', 'status');
      fb.setAttribute('aria-live', 'polite');
      c.options.forEach(function (opt, j) {
        var b = el('button', 'fm-btn hw-bg-option');
        b.type = 'button';
        b.textContent = opt;
        b.addEventListener('click', function () {
          row.querySelectorAll('.hw-bg-option').forEach(function (o) { o.removeAttribute('data-picked'); o.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('data-picked', j === c.correctIdx ? 'right' : 'wrong');
          b.setAttribute('aria-pressed', 'true');
          fb.setAttribute('data-result', j === c.correctIdx ? 'right' : 'wrong');
          fb.innerHTML = bi(c.feedback[j]);
        });
        row.append(b);
      });
      check.append(row, fb);
      card.append(check);
      body.append(card);
    });
    if (typeof window.__hwTypesetFractions === 'function') window.__hwTypesetFractions(body);
  }
  // Pictures are drawn on the device by the family model library (the same one the Learn stop uses), loaded
  // the first time a skill with a model is shown.
  var modelsLib = null;
  function drawModel(fig, model) {
    modelsLib = modelsLib || import('/assets/design/family/art/math-models.mjs');
    modelsLib.then(function (m) {
      fig.innerHTML = '<span class="lang-en">' + m.renderModel(model, { lang: 'en' }) + '</span><span class="lang-es" lang="es">' + m.renderModel(model, { lang: 'es' }) + '</span>';
      if (typeof window.__hwTypesetFractions === 'function') window.__hwTypesetFractions(fig);
    }).catch(function () { fig.remove(); });
  }
  function load(body) {
    if (body.getAttribute('data-bg-ready')) return;
    body.setAttribute('data-bg-ready', '1');
    var id = body.getAttribute('data-bg-lesson');
    var done = function () {
      var data = window.__HW_BACKGROUND__ && window.__HW_BACKGROUND__[id];
      if (data) render(body, data.skills);
      else body.innerHTML = '<p>' + bi({ en: 'This could not load. Check the connection and try again.', es: 'No se pudo cargar. Revisa la conexión e inténtalo otra vez.' }) + '</p>';
      if (!data) body.removeAttribute('data-bg-ready');
    };
    if (window.__HW_BACKGROUND__) return done();
    var s = document.createElement('script');
    s.src = body.getAttribute('data-bg-src');
    s.onload = done;
    s.onerror = done;
    document.head.append(s);
  }
  // Styles ride with this script (not the render-blocking sheets): tokens only, in the design system's layer.
  var CSS = '@layer patterns{' +
    '.hw-bg-body{display:grid;gap:var(--fm-space-4)}' +
    '.hw-bg-skill{display:grid;gap:var(--fm-space-3);padding:var(--fm-space-4);border:1px solid var(--fm-border);border-radius:var(--fm-radius-md);background:var(--fm-raised)}' +
    '.hw-bg-name{display:flex;align-items:center;gap:var(--fm-space-2);margin:0;font-size:var(--fm-fs-lg);color:var(--fm-text)}' +
    '.hw-bg-num{display:inline-grid;place-items:center;flex:none;inline-size:2rem;block-size:2rem;border-radius:50%;background:var(--fm-primary);color:var(--fm-on-primary);font-size:var(--fm-fs-md)}' +
    '.hw-bg-why,.hw-bg-example,.hw-bg-q,.hw-bg-feedback{margin:0}' +
    '.hw-bg-why{color:var(--fm-text-muted)}.hw-bg-listen{justify-self:start}' +
    '.hw-bg-figure{margin:0;display:grid;justify-items:center}.hw-bg-figure svg{max-inline-size:100%;block-size:auto}' +
    '.hw-bg-steps{margin:0;padding-inline-start:1.4em;list-style:decimal;display:grid;gap:var(--fm-space-1)}' +
    '.hw-bg-example{padding:var(--fm-space-3);border-radius:var(--fm-radius-sm);background:var(--fm-info-tint);color:var(--fm-text)}' +
    '.hw-bg-check{display:grid;gap:var(--fm-space-2);padding-block-start:var(--fm-space-2);border-block-start:1px solid var(--fm-border)}' +
    '.hw-bg-options{display:flex;flex-wrap:wrap;gap:var(--fm-space-2)}' +
    '.hw-bg-options>.hw-bg-option{flex:1 1 0;min-inline-size:4.5rem}' +
    '.hw-bg-option[data-picked=right]{background:var(--fm-success-tint);border-color:var(--fm-success-ink);color:var(--fm-success-ink)}' +
    '.hw-bg-option[data-picked=wrong]{background:var(--fm-error-tint);border-color:var(--fm-error-ink);color:var(--fm-error-ink)}' +
    '.hw-bg-feedback[data-result=right]{color:var(--fm-success-ink)}.hw-bg-feedback[data-result=wrong]{color:var(--fm-error-ink)}' +
    '}';
  function addStyle() {
    if (document.getElementById('hw-bg-style')) return;
    var st = document.createElement('style');
    st.id = 'hw-bg-style';
    st.textContent = CSS;
    document.head.append(st);
  }
  // The button sits under "Explore more" in the hero. It is added here, not in the page, because the heaviest
  // page's first view is exactly at its budget (data/family-performance-budget.json); it lands below Start.
  function addButton() {
    if (LESSONS.indexOf(LESSON) < 0 || document.getElementById('hw_background_button')) return;
    var anchor = document.getElementById('hw_explore_more_button');
    if (!anchor) return;
    var b = el('button', 'fm-btn fm-btn--block', bi({ en: 'Background knowledge', es: 'Conocimientos previos' }));
    b.type = 'button';
    b.id = 'hw_background_button';
    b.setAttribute('data-open-sheet', 'hw_background_sheet');
    b.setAttribute('aria-haspopup', 'dialog');
    anchor.after(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton);
  else addButton();
  // Built on the first tap, in the capture phase, so it exists before the page's sheet opener looks for it.
  function sheet(btn) {
    var d = document.getElementById('hw_background_sheet');
    if (d) return d;
    d = el('dialog', 'fm-sheet hw-background-sheet');
    d.id = 'hw_background_sheet';
    d.setAttribute('aria-labelledby', 'hw_background_title');
    d.append(el('span', 'fm-sheet__grab'));
    d.firstChild.setAttribute('aria-hidden', 'true');
    var head = el('div', 'fm-sheet__head');
    var h = el('h2', 'fm-card__title', bi({ en: 'Background knowledge', es: 'Conocimientos previos' }));
    h.id = 'hw_background_title';
    var close = document.querySelector('#hw_explore_sheet [data-close]');
    close = close ? close.cloneNode(true) : el('button', 'fm-btn fm-btn--icon', '×');
    close.type = 'button';
    close.setAttribute('data-close', '');
    if (!close.getAttribute('aria-label')) close.setAttribute('aria-label', 'Close');
    head.append(h, close);
    var bodyWrap = el('div', 'fm-sheet__body');
    var body = el('div', 'hw-bg-body');
    body.setAttribute('data-bg-body', '');
    body.setAttribute('data-bg-lesson', LESSON);
    body.setAttribute('data-bg-src', BUNDLE);
    bodyWrap.append(body);
    d.append(head, bodyWrap);
    document.body.append(d);
    return d;
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-open-sheet="hw_background_sheet"]');
    if (!btn) return;
    addStyle();
    var d = sheet(btn);
    load(d.querySelector('[data-bg-body]'));
  }, true);
})();


function journeyStorageKey() {
  return 'hw_journey_' + (window.LESSON_ID || location.pathname);
}

/* Which stop to reopen on is a fact about ONE lesson, so it is keyed like the
   journey map above. It used to be the single global 'hw_last_tab': a family
   that finished 3-5 on the Done stop then opened 3-6 for the FIRST time landed
   on its celebration + parent sign-off screen, never saw Learn/Words/Together/
   Check/Play, and updateJourneyMap immediately ticked that untouched lesson
   'done'. The old key is cleared on sight so nobody inherits that landing. */
function lastTabStorageKey() {
  return 'hw_last_tab_' + (window.LESSON_ID || location.pathname);
}

/* ── Family Game Break (Together tab) ─────────────────────────────────────
   Two content-free game engines; the content ships as the JSON island
   window.__HW_FAMGAMES__ rendered by renderFamilyGameBreak(). No timers. */
var famDom = { n: 0, next: 1, tries: 0 };
var famTf = { idx: 0, score: 0, answered: 0 };

function famGamesData() {
  var d = window.__HW_FAMGAMES__;
  return d && Array.isArray(d.pairs) && Array.isArray(d.tf) ? d : null;
}

/* Math Dominoes. The pair bank gives n twins {a, b}. Domino k reads
   [ twin of the PREVIOUS problem | this problem ], so the chain closes into a
   loop: each placed domino's right end is a problem, and the next domino must
   carry that problem's twin on its left. Starting point rotates per game. */
function famDomTiles(pairs, start) {
  var n = pairs.length;
  var tiles = [];
  for (var k = 0; k < n; k++) {
    var i = (start + k) % n;
    var prev = (i + n - 1) % n;
    tiles.push({ k: k, left: pairs[prev].b, leftEs: pairs[prev].bEs || '', right: pairs[i].a, rightEs: pairs[i].aEs || '' });
  }
  return tiles;
}

/* The game reports what happens so optional layers (two-player mode) can follow
   along without the game knowing they exist. */
function domAnnounce(type) {
  document.dispatchEvent(new CustomEvent('hw:domino', { detail: { type: type } }));
}

function resetDominoGame() {
  var data = famGamesData();
  var chain = document.getElementById('fam_dom_chain');
  var tray = document.getElementById('fam_dom_tray');
  if (!data || !chain || !tray) return;
  var n = data.pairs.length;
  var tiles = famDomTiles(data.pairs, Math.floor(Math.random() * n));
  famDom = { n: n, next: 1, tries: 0, tiles: tiles };
  var win = document.getElementById('fam_dom_win');
  if (win) win.hidden = true;
  var hint = document.getElementById('fam_dom_hint');
  if (hint) hint.textContent = '';
  chain.innerHTML = '';
  chain.appendChild(dominoTileEl(tiles[0], false));
  chain.appendChild(dominoSlotEl());
  var rest = tiles.slice(1);
  for (var m = rest.length - 1; m > 0; m--) {
    var j = Math.floor(Math.random() * (m + 1));
    var t = rest[m]; rest[m] = rest[j]; rest[j] = t;
  }
  tray.innerHTML = '';
  rest.forEach(function (tile) {
    var btn = dominoTileEl(tile, true);
    btn.addEventListener('click', function () { placeDomino(btn, tile); });
    tray.appendChild(btn);
  });
  updateDominoStatus();
  domAnnounce('reset');
}

function dominoTileEl(tile, isButton) {
  var el = document.createElement(isButton ? 'button' : 'div');
  if (isButton) el.type = 'button'; else el.setAttribute('role', 'listitem');
  el.className = 'fam-dom-tile';
  if (isButton) el.innerHTML = '<span class="hw-sr-only"><span class="lang-en">Domino tile: </span><span class="lang-es" lang="es">Ficha de dominó: </span></span>';
  var l = domHalfEl('fam-dom-half fam-dom-left', tile.left, tile.leftEs);
  var r = domHalfEl('fam-dom-half fam-dom-right', tile.right, tile.rightEs);
  el.appendChild(l);
  el.appendChild(r);
  return el;
}

/* A tile half is English; when it carries words it carries the Spanish too, shown in
   Spanish and bilingual modes. Numerals and symbols have no Spanish and stay one line. */
function domHalfEl(className, en, es) {
  var half = document.createElement('span');
  half.className = className;
  if (!es) { half.textContent = en; return half; }
  var a = document.createElement('span');
  a.className = 'lang-en';
  a.textContent = en;
  var b = document.createElement('span');
  b.className = 'lang-es';
  b.setAttribute('lang', 'es');
  b.textContent = es;
  half.appendChild(a);
  half.appendChild(b);
  return half;
}

function dominoSlotEl() {
  var el = document.createElement('span');
  el.className = 'fam-dom-slot';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = '?';
  return el;
}

function updateDominoStatus() {
  var el = document.getElementById('fam_dom_status');
  if (!el || !famDom.n) return;
  var placed = famDom.next;
  var n = famDom.n;
  setBiText(el,
    'Dominoes placed: ' + placed + ' / ' + n + ' · Wrong tries: ' + famDom.tries,
    'Fichas colocadas: ' + placed + ' / ' + n + ' · Intentos fallidos: ' + famDom.tries);
}

function placeDomino(btn, tile) {
  if (!famDom.n || btn.disabled) return;
  var chain = document.getElementById('fam_dom_chain');
  var hint = document.getElementById('fam_dom_hint');
  if (tile.k !== famDom.next) {
    famDom.tries++;
    btn.classList.remove('is-wrong');
    void btn.offsetWidth;
    btn.classList.add('is-wrong');
    if (hint) setBiText(hint,
      'Not that one. Look at the problem on the end of the chain: which answer is its twin?',
      'Esa no. Mira el problema al final de la cadena: ¿cuál es su pareja?');
    updateDominoStatus();
    domAnnounce('miss');
    return;
  }
  var slot = chain.querySelector('.fam-dom-slot');
  if (slot) slot.remove();
  btn.disabled = true;
  var placed = dominoTileEl(tile, false);
  placed.classList.add('is-new');
  chain.appendChild(placed);
  btn.remove();
  famDom.next++;
  if (hint) hint.textContent = '';
  if (typeof playCorrectSound === 'function') playCorrectSound();
  if (famDom.next >= famDom.n) {
    var win = document.getElementById('fam_dom_win');
    if (win) win.hidden = false;
    if (typeof triggerCelebration === 'function') triggerCelebration();
  } else {
    chain.appendChild(dominoSlotEl());
  }
  updateDominoStatus();
  domAnnounce('placed');
}

/* The page has three language modes (bilingual default / en / es), carried by
   CSS on .lang-en/.lang-es spans — so JS-written text uses the SAME span pair
   and inherits whichever mode the family picked, live. */
function setBiText(el, en, es) {
  if (!el) return;
  el.textContent = '';
  var a = document.createElement('span');
  a.className = 'lang-en';
  a.textContent = en;
  var b = document.createElement('span');
  b.className = 'lang-es';
  b.setAttribute('lang', 'es');
  b.textContent = es;
  el.appendChild(a);
  el.appendChild(b);
}

function renderTfQuestion() {
  var data = famGamesData();
  if (!data) return;
  var q = data.tf[famTf.idx];
  var turnEl = document.getElementById('fam_tf_turn');
  var stEl = document.getElementById('fam_tf_statement');
  var fb = document.getElementById('fam_tf_feedback');
  var doneEl = document.getElementById('fam_tf_done');
  var btnT = document.getElementById('fam_tf_true_btn');
  var btnF = document.getElementById('fam_tf_false_btn');
  if (!q) {
    if (stEl) stEl.textContent = '';
    if (turnEl) turnEl.textContent = '';
    if (btnT) btnT.hidden = true;
    if (btnF) btnF.hidden = true;
    if (fb) fb.hidden = true;
    if (doneEl) {
      doneEl.hidden = false;
      var perfect = famTf.score === data.tf.length;
      var lead = perfect ? '🏆 ' : '🎉 ';
      setBiText(
        doneEl,
        lead + 'Team score: ' + famTf.score + ' out of ' + data.tf.length + (perfect ? ' — perfect game!' : '. Read the whys together and rematch!'),
        lead + 'Resultado del equipo: ' + famTf.score + ' de ' + data.tf.length + (perfect ? ' — ¡puntuación perfecta!' : '. Revisen los porqués y jueguen otra vez.'),
      );
      if (typeof triggerCelebration === 'function' && perfect) triggerCelebration();
    }
    return;
  }
  if (doneEl) doneEl.hidden = true;
  if (btnT) { btnT.hidden = false; btnT.disabled = false; }
  if (btnF) { btnF.hidden = false; btnF.disabled = false; }
  if (fb) fb.hidden = true;
  var who = famTf.idx % 2 === 0;
  var pos = ' · ' + (famTf.idx + 1) + ' / ' + data.tf.length;
  setBiText(
    turnEl,
    (who ? "🧑‍🎓 Student's turn" : "👪 Family member's turn") + pos,
    (who ? '🧑‍🎓 Turno del estudiante' : '👪 Turno de la familia') + pos,
  );
  setBiText(stEl, q.en, q.es);
  updateTfScore();
}

function updateTfScore() {
  var el = document.getElementById('fam_tf_score');
  if (!el) return;
  var tail = famTf.score + ' / ' + famTf.answered;
  setBiText(el, 'Team score: ' + tail, 'Puntos del equipo: ' + tail);
}

function answerTf(saidTrue) {
  var data = famGamesData();
  var q = data && data.tf[famTf.idx];
  if (!q) return;
  var btnT = document.getElementById('fam_tf_true_btn');
  var btnF = document.getElementById('fam_tf_false_btn');
  if (btnT) btnT.disabled = true;
  if (btnF) btnF.disabled = true;
  var right = saidTrue === q.answer;
  famTf.answered++;
  if (right) famTf.score++;
  var verdict = document.getElementById('fam_tf_verdict');
  var why = document.getElementById('fam_tf_why');
  var fb = document.getElementById('fam_tf_feedback');
  if (verdict) {
    setBiText(
      verdict,
      right ? '✅ Correct!' : '❌ Not quite — it was ' + (q.answer ? 'TRUE.' : 'FALSE.'),
      right ? '✅ ¡Correcto!' : '❌ No exactamente — era ' + (q.answer ? 'VERDADERO.' : 'FALSO.'),
    );
    verdict.className = 'fam-tf-verdict ' + (right ? 'is-right' : 'is-wrong');
  }
  setBiText(why, q.whyEn, q.whyEs);
  if (fb) fb.hidden = false;
  if (right && typeof playCorrectSound === 'function') playCorrectSound();
  updateTfScore();
}

function nextTf() {
  famTf.idx++;
  renderTfQuestion();
}

function resetTfGame() {
  famTf = { idx: 0, score: 0, answered: 0 };
  renderTfQuestion();
}

/* ── Arcade picker: one game visible at a time ─────────────────────────── */
function showArcadeGame(id) {
  document.querySelectorAll('[data-arcade-panel]').forEach(function (p) {
    p.hidden = p.dataset.arcadePanel !== id;
  });
  document.querySelectorAll('[data-arcade-game]').forEach(function (c) {
    const on = c.dataset.arcadeGame === id;
    c.classList.toggle('is-active', on);
    c.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  // The two games that used to be tabs boot the same way they did then: the
  // quiz on first view, and the Phaser arcade iframe only once someone asks for
  // it, so it never costs the rest of the page anything.
  if (id === 'quiz' && typeof initHomeworkGame === 'function') initHomeworkGame();
  if (id === 'full') {
    var af = document.querySelector('.arcade-frame');
    if (af && !af.getAttribute('src') && af.dataset.src) af.setAttribute('src', af.dataset.src);
  }
  if (typeof playTabSwitchSound === 'function') playTabSwitchSound();
}

/* ── Sort It! — tap a card, tap a bin ──────────────────────────────────── */
var famSort = { picked: null, placed: 0, right: 0 };

function resetSortGame() {
  const data = famGamesData();
  const wrap = document.getElementById('fam_sort_cards');
  if (!data || !data.sort || !wrap) return;
  famSort = { picked: null, placed: 0, right: 0 };
  setBiText(document.getElementById('fam_sort_bin0'), data.sort.a.en, data.sort.a.es);
  setBiText(document.getElementById('fam_sort_bin1'), data.sort.b.en, data.sort.b.es);
  document.getElementById('fam_sort_bin0_count').textContent = '0';
  document.getElementById('fam_sort_bin1_count').textContent = '0';
  const fb = document.getElementById('fam_sort_feedback');
  if (fb) fb.textContent = '';
  const done = document.getElementById('fam_sort_done');
  if (done) done.hidden = true;

  const cards = data.sort.cards.slice();
  for (var i = cards.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = cards[i]; cards[i] = cards[j]; cards[j] = t;
  }
  wrap.innerHTML = '';
  cards.forEach(function (c, idx) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fam-sort-card';
    btn.textContent = c.t;
    btn.dataset.bucket = String(c.bucket);
    btn.dataset.whyEn = c.en;
    btn.dataset.whyEs = c.es;
    btn.dataset.idx = String(idx);
    btn.addEventListener('click', function () { pickSortCard(btn); });
    wrap.appendChild(btn);
  });
}

function pickSortCard(btn) {
  if (btn.classList.contains('is-placed')) return;
  document.querySelectorAll('.fam-sort-card').forEach(function (c) { c.classList.remove('is-picked'); });
  btn.classList.add('is-picked');
  famSort.picked = btn;
  setBiText(
    document.getElementById('fam_sort_feedback'),
    'Now tap the bin where "' + btn.textContent + '" belongs.',
    'Ahora toquen el cesto donde va "' + btn.textContent + '".',
  );
}

function dropSortCard(bin) {
  const data = famGamesData();
  const btn = famSort.picked;
  const fb = document.getElementById('fam_sort_feedback');
  if (!data || !btn) {
    setBiText(fb, 'Tap a card first, then tap a bin.', 'Primero toquen una tarjeta y luego un cesto.');
    return;
  }
  const correct = Number(btn.dataset.bucket) === bin;
  famSort.placed++;
  if (correct) {
    famSort.right++;
    btn.classList.add('is-placed', 'is-right');
    const countEl = document.getElementById('fam_sort_bin' + bin + '_count');
    countEl.textContent = String(Number(countEl.textContent) + 1);
    setBiText(fb, '✅ Yes — ' + btn.dataset.whyEn, '✅ Sí — ' + btn.dataset.whyEs);
    if (typeof playCorrectSound === 'function') playCorrectSound();
  } else {
    btn.classList.add('is-wrong');
    setTimeout(function () { btn.classList.remove('is-wrong'); }, 600);
    setBiText(fb, '❌ Other bin — ' + btn.dataset.whyEn, '❌ El otro cesto — ' + btn.dataset.whyEs);
  }
  btn.classList.remove('is-picked');
  famSort.picked = null;

  const remaining = document.querySelectorAll('.fam-sort-card:not(.is-placed)').length;
  if (remaining === 0) {
    const done = document.getElementById('fam_sort_done');
    if (done) {
      done.hidden = false;
      const tries = famSort.placed;
      setBiText(
        done,
        '🎉 All sorted! You placed 6 cards in ' + tries + ' tries.',
        '🎉 ¡Todo clasificado! Colocaron 6 tarjetas en ' + tries + ' intentos.',
      );
    }
    if (typeof triggerCelebration === 'function') triggerCelebration();
  }
}

/* ── Would You Rather? — vote, then reveal the mathematics ─────────────── */
var famWyr = { idx: 0, voted: false };

function resetWyrGame() {
  famWyr = { idx: 0, voted: false };
  renderWyr();
}

function renderWyr() {
  const data = famGamesData();
  if (!data || !data.wyr) return;
  const round = data.wyr[famWyr.idx];
  const a = document.getElementById('fam_wyr_a');
  const b = document.getElementById('fam_wyr_b');
  const reveal = document.getElementById('fam_wyr_reveal');
  const prog = document.getElementById('fam_wyr_progress');
  if (!round) {
    setBiText(
      prog,
      '🏆 That is every round — start over any time, or argue about the last one a while longer.',
      '🏆 Esas son todas las rondas. Empiecen de nuevo cuando quieran, o sigan discutiendo la última.',
    );
    if (a) a.hidden = true;
    if (b) b.hidden = true;
    if (reveal) reveal.hidden = true;
    return;
  }
  famWyr.voted = false;
  if (a) { a.hidden = false; a.classList.remove('is-chosen'); setBiText(a, round.a.en, round.a.es); }
  if (b) { b.hidden = false; b.classList.remove('is-chosen'); setBiText(b, round.b.en, round.b.es); }
  if (reveal) reveal.hidden = true;
  setBiText(
    prog,
    'Round ' + (famWyr.idx + 1) + ' of ' + data.wyr.length + ' · everyone votes, then say why',
    'Ronda ' + (famWyr.idx + 1) + ' de ' + data.wyr.length + ' · todos votan y dicen por qué',
  );
}

function voteWyr(which) {
  const data = famGamesData();
  const round = data && data.wyr[famWyr.idx];
  if (!round || famWyr.voted) return;
  famWyr.voted = true;
  const chosen = document.getElementById(which === 0 ? 'fam_wyr_a' : 'fam_wyr_b');
  if (chosen) chosen.classList.add('is-chosen');
  setBiText(document.getElementById('fam_wyr_why'), round.en, round.es);
  const reveal = document.getElementById('fam_wyr_reveal');
  if (reveal) reveal.hidden = false;
}

function nextWyr() {
  famWyr.idx++;
  renderWyr();
}

function initFamilyGames() {
  if (!famGamesData() || !document.getElementById('fam_game_break')) return;
  resetDominoGame();
  resetTfGame();
  resetSortGame();
  resetWyrGame();
}

/* ── Family practice paths ──────────────────────────────────────────────
   Each path is a complete, optional experience. Time values are estimates,
   never timers; the student and family can pause or stop at any point. */
var HOMEWORK_ROUTES = {
  quick: { tabs: ['connect', 'explore', 'check', 'improve', 'done'], problemLimit: 5 },
  full: { tabs: ['connect', 'explore', 'check', 'improve', 'done'], problemLimit: 0 }
};
/* One six-stage mission. The two routes differ only in how many practice problems the Practice
   stage shows: Today's mission (quick, the default) and Extended practice (full). Route ids are
   unchanged so ?route=quick links, QR codes and saved choices keep working; "core" is Extended. */
var HOMEWORK_ROUTE_DEFAULT = 'quick';
var HOMEWORK_ROUTE_ALIASES = { core: 'full' };

function normalizeHomeworkRoute(mode) {
  if (Object.prototype.hasOwnProperty.call(HOMEWORK_ROUTE_ALIASES, mode)) mode = HOMEWORK_ROUTE_ALIASES[mode];
  return Object.prototype.hasOwnProperty.call(HOMEWORK_ROUTES, mode) ? mode : HOMEWORK_ROUTE_DEFAULT;
}

function routeStorageKey() {
  return 'hw_route_' + (window.LESSON_ID || location.pathname);
}

function mountFamilyPaths() {
  var host = document.querySelector('[data-family-path-picker]');
  if (!host || host.dataset.mounted) return;
  host.dataset.mounted = '1';
  var bi = function (en, es) {
    return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + '</span>';
  };
  host.innerHTML =
    '<button type="button" class="hw-path-card is-selected" data-family-path="quick" aria-pressed="true" data-act="selectFamilyPath" data-args="[&quot;quick&quot;]">' +
      '<span class="hw-path-time">5 min</span><strong>' + bi('Quick Practice', 'Práctica rápida') + '</strong>' +
      '<span>' + bi('Problems with hints and a retry.', 'Problemas con pistas y otro intento.') + '</span></button>' +
    '<button type="button" class="hw-path-card" data-family-path="together" aria-pressed="false" data-act="selectFamilyPath" data-args="[&quot;together&quot;]">' +
      '<span class="hw-path-time">10–15 min</span><strong>' + bi('Learn Together', 'Aprender juntos') + '</strong>' +
      '<span>' + bi('Model, example, then try one.', 'Modelo, ejemplo y luego inténtalo.') + '</span></button>' +
    '<button type="button" class="hw-path-card" data-family-path="explore" aria-pressed="false" data-act="selectFamilyPath" data-args="[&quot;explore&quot;]">' +
      '<span class="hw-path-time">15–20 min</span><strong>' + bi('Explore & Play', 'Explorar y jugar') + '</strong>' +
      '<span>' + bi('Model, family mission, and lesson games.', 'Modelo, misión familiar y juegos.') + '</span></button>';
}

function familyPathStorageKey() {
  return 'hw_family_path_' + (window.LESSON_ID || location.pathname);
}

var FAMILY_PATHS = {
  /* Quick Practice opens on problem 1 (the Practice stop). The idea stop stays one tap away in the stepper. */
  quick: { en: 'Start Quick Practice', es: 'Empezar práctica rápida', tab: 'check' },
  together: { en: 'Start Learn Together', es: 'Empezar Aprender juntos', tab: 'connect' },
  explore: { en: 'Start Explore & Play', es: 'Empezar Explorar y jugar', tab: 'explore' }
};

function selectFamilyPath(path) {
  if (!Object.prototype.hasOwnProperty.call(FAMILY_PATHS, path)) path = 'quick';
  document.querySelectorAll('[data-family-path]').forEach(function (card) {
    var selected = card.getAttribute('data-family-path') === path;
    card.classList.toggle('is-selected', selected);
    card.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
  var start = document.getElementById('hw_start_button');
  var label = FAMILY_PATHS[path];
  if (start) setBiText(start, label.en, label.es);
  if (path === 'together' && typeof hwSetQuestMode === 'function') hwSetQuestMode('together');
  else if (window.__hwSetQuestMode) window.__hwSetQuestMode('solo');
  try { localStorage.setItem(familyPathStorageKey(), path); } catch (e) {}
}

function startFamilyPath() {
  var path = 'quick';
  try { path = localStorage.getItem(familyPathStorageKey()) || 'quick'; } catch (e) {}
  if (!Object.prototype.hasOwnProperty.call(FAMILY_PATHS, path)) path = 'quick';
  var activePath = '';
  try { activePath = localStorage.getItem(familyPathStorageKey() + '_active') || ''; } catch (e) {}
  if (activePath === path && document.body.dataset.activeTab && document.body.dataset.activeTab !== 'connect') {
    startHomework();
    return;
  }
  try { localStorage.setItem(familyPathStorageKey() + '_active', path); } catch (e) {}
  var tab = FAMILY_PATHS[path].tab;
  switchHomeworkTab(tab);
  startHomework();
}

function restoreFamilyPath() {
  var path = 'quick';
  try { path = localStorage.getItem(familyPathStorageKey()) || 'quick'; } catch (e) {}
  selectFamilyPath(path);
}

function activeHomeworkRoute() {
  var mode = normalizeHomeworkRoute(document.body.dataset.homeworkRoute);
  var route = HOMEWORK_ROUTES[mode];
  if (mode === 'quick') {
    return {
      tabs: route.tabs,
      problemLimit: FAMILY_PRACTICE_TIME_LIMITS[document.body.dataset.familyPracticeMinutes || '5'] || 5
    };
  }
  return route;
}

var FAMILY_PRACTICE_TIME_LIMITS = { '3': 1, '5': 5, '10': 10 };
function familyPracticeTimeStorageKey() {
  return 'hw_practice_minutes_' + (window.LESSON_ID || location.pathname);
}
function paintFamilyPracticeTime() {
  var minutes = document.body.dataset.familyPracticeMinutes || '5';
  document.querySelectorAll('[data-family-time]').forEach(function (button) {
    var selected = button.dataset.familyTime === minutes;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', selected ? 'true' : 'false');
  });
  var summary = document.getElementById('hw_time_summary');
  var limit = FAMILY_PRACTICE_TIME_LIMITS[minutes] || 5;
  setBiText(summary,
    minutes + ' minutes · up to ' + limit + ' practice ' + (limit === 1 ? 'problem' : 'problems'),
    minutes + ' minutos · hasta ' + limit + ' ' + (limit === 1 ? 'problema' : 'problemas') + ' de práctica');
}
function selectFamilyPracticeTime(minutes) {
  minutes = String(minutes);
  if (!Object.prototype.hasOwnProperty.call(FAMILY_PRACTICE_TIME_LIMITS, minutes)) minutes = '5';
  document.body.dataset.familyPracticeMinutes = minutes;
  try { localStorage.setItem(familyPracticeTimeStorageKey(), minutes); } catch (e) {}
  paintFamilyPracticeTime();
  setHomeworkRoute('quick');
}
function restoreFamilyPracticeTime() {
  var minutes = '5';
  try {
    var saved = localStorage.getItem(familyPracticeTimeStorageKey());
    if (Object.prototype.hasOwnProperty.call(FAMILY_PRACTICE_TIME_LIMITS, saved)) minutes = saved;
  } catch (e) {}
  document.body.dataset.familyPracticeMinutes = minutes;
  paintFamilyPracticeTime();
}

function setHomeworkRoute(mode, options) {
  options = options || {};
  mode = normalizeHomeworkRoute(mode);
  var route = HOMEWORK_ROUTES[mode];
  document.body.dataset.homeworkRoute = mode;

  document.querySelectorAll('[data-route-mode]').forEach(function (btn) {
    var active = btn.dataset.routeMode === mode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  var visibleIndex = 0;
  document.querySelectorAll('.homework-tab-btn').forEach(function (btn) {
    var included = route.tabs.indexOf(btn.dataset.tab) !== -1;
    btn.hidden = !included;
    if (!included) {
      btn.removeAttribute('aria-current');
      return;
    }
    visibleIndex++;
    var step = btn.querySelector('.tab-step');
    if (step) step.textContent = String(visibleIndex);
    // The accessible name is the visible label plus hidden "stop N of M" text, so it always contains what is shown.
    var stopEn = btn.querySelector('.tab-stop-of .tab-en');
    var stopEs = btn.querySelector('.tab-stop-of .tab-es');
    if (stopEn) stopEn.textContent = ' — stop ' + visibleIndex + ' of ' + route.tabs.length;
    if (stopEs) stopEs.textContent = ' — parada ' + visibleIndex + ' de ' + route.tabs.length;
  });
  document.querySelectorAll('.homework-tab-extra').forEach(function (btn) {
    // The photobooth is an optional tool, so keep it available on every
    // family-practice route, including the default Quick Practice path.
    btn.hidden = false;
  });
  var shell = document.querySelector('.homework-tabs-shell');
  if (shell) shell.dataset.tabCount = String(route.tabs.length);

  /* Every core problem, in page order (basic practice, then warm-up, then level up). The time chooser
     selects the first 1, 5, or up to 10; Extended practice still shows all problems. */
  var coreProblems = Array.prototype.filter.call(
    document.querySelectorAll(
      '.practice-tier .problem-section, .practice-tier-basic .problem-section, .practice-tier-warmup .problem-section, .practice-tier-challenge .problem-section'
    ),
    function (problem) { return !problem.closest('.more-practice'); }
  );
  if (mode !== 'quick') delete document.body.dataset.quickMore;
  var quickMore = mode === 'quick' && document.body.dataset.quickMore === '1';
  var routeLimit = route.problemLimit > 0 ? Math.min(route.problemLimit, coreProblems.length) : coreProblems.length;
  if (mode === 'quick') {
    var timedLimit = FAMILY_PRACTICE_TIME_LIMITS[document.body.dataset.familyPracticeMinutes || '5'] || 5;
    routeLimit = Math.min(timedLimit, coreProblems.length);
  }
  var limit = quickMore ? coreProblems.length : routeLimit;
  coreProblems.forEach(function (problem, index) { problem.hidden = index >= limit; });
  document.querySelectorAll('.practice-tier, .practice-tier-basic, .practice-tier-warmup, .practice-tier-challenge').forEach(function (tier) {
    if (tier.closest('.more-practice')) return;
    tier.hidden = !tier.querySelector('.problem-section:not([hidden])');
  });
  var more = document.querySelector('.more-practice');
  if (more) more.hidden = mode === 'quick';
  /* Quick practice sets problems aside, never takes them away: one tap shows the rest. */
  var optional = document.getElementById('hw_quick_optional');
  if (optional) {
    var extra = coreProblems.length - routeLimit;
    optional.hidden = !(mode === 'quick' && extra > 0);
    var optionalBtn = document.getElementById('hw_quick_optional_btn');
    if (optionalBtn) optionalBtn.setAttribute('aria-expanded', quickMore ? 'true' : 'false');
    optional.querySelectorAll('[data-hw-quick-more-label]').forEach(function (el) { el.textContent = quickMore ? 'Hide' : 'Show'; });
    optional.querySelectorAll('[data-hw-quick-more-label-es]').forEach(function (el) { el.textContent = quickMore ? 'Ocultar' : 'Mostrar'; });
    optional.querySelectorAll('[data-hw-quick-more-count], [data-hw-quick-more-count-es]').forEach(function (el) { el.textContent = String(extra); });
  }
  document.querySelectorAll('[data-hw-core-count]').forEach(function (el) { el.textContent = String(coreProblems.length); });
  if (typeof hwRenderGoal === 'function') hwRenderGoal(false);
  (window.__hwStepperPaints || []).forEach(function (paint) { paint(); });

  var note = document.getElementById('hw_route_note');
  if (note) {
    var copy = {
      quick: ["Tonight's " + (document.body.dataset.familyPracticeMinutes || '5') + '-minute plan: up to ' + routeLimit + ' practice ' + (routeLimit === 1 ? 'problem' : 'problems') + '. Stop whenever you need.', 'Plan de hoy, ' + (document.body.dataset.familyPracticeMinutes || '5') + ' minutos: hasta ' + routeLimit + ' ' + (routeLimit === 1 ? 'problema' : 'problemas') + ' de práctica. Pueden parar cuando lo necesiten.'],
      full: ['Extended practice: every practice problem. Everything is optional.', 'Práctica extendida: todos los problemas. Todo es opcional.']
    }[mode];
    setBiText(note, copy[0], copy[1]);
  }

  try {
    localStorage.setItem(routeStorageKey(), mode);
    if (!options.silent) localStorage.setItem(routeStorageKey() + '_chosen', '1');
  } catch (e) {}
  initHomeworkShareLinks();
  var current = document.body.dataset.activeTab;
  if (current && route.tabs.indexOf(current) === -1 && !options.keepTab) switchHomeworkTab(route.tabs[0]);
  else if (current) switchHomeworkTab(current);
  if (!options.silent) {
    var chooser = document.querySelector('.hw-route-chooser');
    if (chooser) chooser.classList.add('route-just-changed');
    setTimeout(function () { if (chooser) chooser.classList.remove('route-just-changed'); }, 450);
  }
}

function restoreHomeworkRoute() {
  var mode = HOMEWORK_ROUTE_DEFAULT;
  try {
    // The page also writes the default when nobody chose, and earlier defaults
    // were "core" and "full". Only a choice the family made (the _chosen flag) counts.
    if (localStorage.getItem(routeStorageKey() + '_chosen') === '1') {
      mode = normalizeHomeworkRoute(localStorage.getItem(routeStorageKey()));
    }
  } catch (e) {}
  var requested = new URLSearchParams(location.search).get('route');
  if (requested && (Object.prototype.hasOwnProperty.call(HOMEWORK_ROUTES, requested) || Object.prototype.hasOwnProperty.call(HOMEWORK_ROUTE_ALIASES, requested))) {
    mode = normalizeHomeworkRoute(requested);
  }
  restoreFamilyPracticeTime();
  setHomeworkRoute(mode, { silent: true, keepTab: true });
}

function goNextHomeworkStop(current) {
  var tabs = activeHomeworkRoute().tabs;
  var index = tabs.indexOf(current);
  var next = tabs[Math.min(index + 1, tabs.length - 1)] || tabs[0];
  switchHomeworkTab(next);
}

/* Reveal the requested rung and every earlier rung. A family cannot jump to
   the strongest nudge without also seeing the noticing and strategy prompts. */
function revealCoachStep(btn) {
  var step = btn.closest('.coach-ladder-step');
  var list = step && step.parentElement;
  if (!step || !list) return;
  var steps = Array.from(list.querySelectorAll('.coach-ladder-step'));
  var stop = steps.indexOf(step);
  steps.forEach(function (item, index) {
    if (index > stop) return;
    item.classList.add('is-revealed');
    var help = item.querySelector('.coach-step-help');
    var trigger = item.querySelector('button');
    if (help) help.hidden = false;
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
  });
  var help = step.querySelector('.coach-step-help');
  if (help) help.focus && help.focus();
}

/* ── Trackable hands-on mission ───────────────────────────────────────── */
function familyMissionStorageKey() {
  return 'hw_family_mission_' + (window.LESSON_ID || location.pathname);
}

function showFamilyMissionState(index, celebrate) {
  var cards = Array.from(document.querySelectorAll('[data-family-activity]'));
  cards.forEach(function (card, cardIndex) {
    var done = cardIndex === index;
    card.classList.toggle('is-mission-complete', done);
    var btn = card.querySelector('[data-mission-complete]');
    if (btn) {
      btn.classList.toggle('is-complete', done);
      btn.setAttribute('aria-pressed', done ? 'true' : 'false');
    }
  });
  var badge = document.getElementById('badge_achieve_mission');
  if (badge) badge.classList.toggle('is-unlocked', index >= 0);
  var status = document.getElementById('family_mission_status');
  if (status && index >= 0 && cards[index]) {
    var titleEn = cards[index].querySelector('.fam-act-titles .lang-en');
    var titleEs = cards[index].querySelector('.fam-act-titles .lang-es');
    setBiText(
      status,
      'Mission complete: ' + (titleEn ? titleEn.textContent : 'family activity') + '. Home Explorer badge unlocked!',
      'Misión completada: ' + (titleEs ? titleEs.textContent : 'actividad familiar') + '. ¡Insignia de Explorador del Hogar desbloqueada!',
    );
  }
  if (celebrate && index >= 0) {
    if (typeof triggerConfettiBurst === 'function') triggerConfettiBurst(null, null, 45);
    if (typeof playSuccessArpeggio === 'function') playSuccessArpeggio();
  }
}

function pickFamilyMission() {
  var cards = Array.from(document.querySelectorAll('[data-family-activity]'));
  if (!cards.length) return;
  var index = Math.floor(Math.random() * cards.length);
  cards.forEach(function (card, cardIndex) {
    card.open = cardIndex === index;
    card.classList.toggle('is-mission-picked', cardIndex === index);
    if (cardIndex === index) { var alternatives = card.closest('.family-mission-alternatives'); if (alternatives) alternatives.open = true; }
  });
  var titleEn = cards[index].querySelector('.fam-act-titles .lang-en');
  var titleEs = cards[index].querySelector('.fam-act-titles .lang-es');
  setBiText(
    document.getElementById('family_mission_status'),
    "Tonight's mission: " + (titleEn ? titleEn.textContent : 'family activity') + '.',
    'Misión de hoy: ' + (titleEs ? titleEs.textContent : 'actividad familiar') + '.',
  );
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  cards[index].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
}

function completeFamilyMission(index) {
  var current = -1;
  try {
    var saved = localStorage.getItem(familyMissionStorageKey());
    if (saved !== null) current = Number(saved);
  } catch (e) {}
  var next = current === index ? -1 : index;
  try {
    if (next >= 0) localStorage.setItem(familyMissionStorageKey(), String(next));
    else localStorage.removeItem(familyMissionStorageKey());
  } catch (e) {}
  showFamilyMissionState(next, next >= 0);
}

function restoreFamilyMission() {
  var index = -1;
  try {
    var saved = localStorage.getItem(familyMissionStorageKey());
    if (saved !== null) index = Number(saved);
  } catch (e) {}
  showFamilyMissionState(Number.isInteger(index) ? index : -1, false);
}

/* Tonight's Path roadmap: light up the current stop, keep a persistent check
   on every stop the family has visited for THIS lesson. */
/* Progress lives ON the tab bar now, not on a second rail underneath it: each
   tab gets a tick once it has been opened, and the hairline under the bar fills
   to the furthest stop reached. One control, one answer to "where are we". */
/* A stop is ticked when the family moves ON from it. Ticking on arrival put a
   ✓ on Learn the moment any page opened, before anything had been read. */
function updateJourneyMap(tabId, leftTabId) {
  const tabs = Array.from(document.querySelectorAll('.homework-tab-btn')).filter(function (btn) { return !btn.hidden; });
  if (!tabs.length) return;
  let visited = {};
  try { visited = JSON.parse(localStorage.getItem(journeyStorageKey()) || '{}') || {}; } catch (e) {}
  if (leftTabId && !visited[leftTabId]) {
    visited[leftTabId] = true;
    try { localStorage.setItem(journeyStorageKey(), JSON.stringify(visited)); } catch (e) {}
  }
  let furthest = -1;
  tabs.forEach(function (btn, i) {
    const id = btn.dataset.tab;
    const done = !!visited[id];
    btn.classList.toggle('is-done', done);
    if (done || id === tabId) furthest = i;
  });
  const fill = document.getElementById('hw_tab_track_fill');
  if (fill) {
    const pct = furthest <= 0 ? 0 : (furthest / (tabs.length - 1)) * 100;
    fill.style.width = pct + '%';
  }
}

/* Help is a drawer over the current stop, not a place you travel to. Opening it
   never takes a family off the problem they are stuck on. */
function toggleHelpDrawer() {
  const drawer = document.getElementById('hw_help_drawer');
  const fab = document.getElementById('hw_stuck_fab');
  if (!drawer) return;
  const open = drawer.hidden;
  drawer.hidden = !open;
  document.body.classList.toggle('hw-drawer-open', open);
  if (fab) fab.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (open) {
    drawer.querySelector('.hw-help-drawer-close')?.focus();
  } else if (fab) {
    fab.focus();
  }
}

document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  const drawer = document.getElementById('hw_help_drawer');
  if (drawer && !drawer.hidden) toggleHelpDrawer();
});

function syncHomeworkChromeHeights() {
  const status = document.querySelector('.bottom-status-bar');
  const tabBar = document.querySelector('.homework-tab-bar');
  const statusH = status ? Math.ceil(status.getBoundingClientRect().height) : 104;
  const tabH = tabBar ? Math.ceil(tabBar.getBoundingClientRect().height) : 72;
  document.documentElement.style.setProperty('--hw-status-height', statusH + 'px');
  document.documentElement.style.setProperty('--hw-tab-height', tabH + 'px');
  // Tab bar is a sticky TOP bar, so only the BOTTOM chrome needs reserving —
  // but that is the status bar AND the floating pills stacked above it. The
  // status bar now shows only on the Check stop, so on every other stop the
  // reservation was 16px and the two pills sat on top of the panel's own
  // "Next" button: on Together the Stuck? pill covered "Next: Try the
  // problems". Measure the tallest floating control's real top edge instead.
  var floatTop = 0;
  // The math keypad is a bottom-fixed control like the pills, and the tallest
  // one when it is open; left out, the last answer field on a stop sat under it.
  document.querySelectorAll('.hw-stuck-fab, #nsr-root, .mathpad:not([hidden])').forEach(function (el) {
    if (window.getComputedStyle(el).position !== 'fixed') return;
    var r = el.getBoundingClientRect();
    if (r.height) floatTop = Math.max(floatTop, Math.ceil(window.innerHeight - r.top));
  });
  document.body.style.paddingBottom = (Math.max(statusH, floatTop) + 24) + 'px';
}

/* Set once the page has restored its stop. Before that, switching tabs is the
   page booting, not the family moving: focusing and scrolling the tab button
   then opened every homework page ~970px down, past its title and the
   20/30-minute choice. */
var hwTabsBooted = false;

/* Back and Next move through the stops of the family's route, one stop at a time.
   Panels are hidden, never rebuilt, so every answer survives the move. */
function hwStopStep(delta) {
  var tabs = activeHomeworkRoute().tabs;
  var next = tabs[tabs.indexOf(document.body.dataset.activeTab) + delta];
  if (next) switchHomeworkTab(next);
}

function updateStopNav(tabId) {
  var tabs = activeHomeworkRoute().tabs;
  var i = tabs.indexOf(tabId);
  var back = document.getElementById('hw_stop_back');
  var next = document.getElementById('hw_stop_next');
  var here = document.getElementById('hw_stop_here');
  var bar = document.querySelector('.hw-stop-nav');
  if (back) back.hidden = i <= 0;
  if (next) next.hidden = i < 0 || i >= tabs.length - 1;
  if (here && i >= 0) here.textContent = (i + 1) + ' / ' + tabs.length;
  /* The one forward button names where it goes: "Next: Step 2 — Build". */
  var nextTab = document.getElementById('hw_tab_' + tabs[i + 1]);
  if (next && nextTab) {
    var nEn = nextTab.querySelector('.tab-en'), nEs = nextTab.querySelector('.tab-es');
    var spans = next.querySelectorAll('span');
    if (spans[0] && nEn) spans[0].textContent = 'Next: Step ' + (i + 2) + ' — ' + nEn.textContent + ' →';
    if (spans[1] && nEs) spans[1].textContent = 'Siguiente: Paso ' + (i + 2) + ' — ' + nEs.textContent + ' →';
  }
}

/* Practice opens on the problem, not on the stage heading and the tools above it (on a phone the first
   problem sat about 1,200px below the landing spot). Every other stop still lands on its own top. */
function hwScrollTarget(tabId, fallback) {
  if (tabId !== 'check') return fallback;
  return document.getElementById('fp_sets_nav') || fallback;
}

/* The panel finishes building after the first scroll starts (the plan card and level strip arrive and push the problems down),
   so look again once the page settles and aim at the problem if the smooth scroll stopped short. */
function hwSettleOnProblem(tabId) {
  if (tabId !== 'check') return;
  setTimeout(function () {
    var target = document.getElementById('fp_sets_nav');
    if (!target || document.body.dataset.activeTab !== 'check') return;
    var top = target.getBoundingClientRect().top;
    if (top > 200 || top < 0) target.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, 700);
}

function switchHomeworkTab(tabId) {
  const leaving = document.body.dataset.activeTab;
  const allTabs = document.querySelectorAll('.homework-tab-btn');
  const tabs = Array.from(allTabs).filter(function (btn) { return !btn.hidden; });
  const extras = document.querySelectorAll('.homework-tab-extra');
  const panels = document.querySelectorAll('[data-tab-panel]');
  let idx = 0;
  extras.forEach(function(btn) {
    const active = btn.dataset.tab === tabId;
    btn.classList.toggle('is-active', active);
    if (active) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  });
  allTabs.forEach(function(btn) {
    if (!btn.hidden) return;
    btn.classList.remove('is-active');
    btn.removeAttribute('aria-current');
  });
  tabs.forEach(function(btn, i) {
    const active = btn.dataset.tab === tabId;
    btn.classList.toggle('is-active', active);
    if (active) {
      idx = i + 1;
      btn.setAttribute('aria-current', 'step');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
  panels.forEach(function(p) {
    p.hidden = p.dataset.tabPanel !== tabId;
  });
  document.body.dataset.activeTab = tabId;
  updateStopNav(tabId);
  // Practice is inside the Check panel. Recalculate only after that panel is
  // visible so route-aware scoring sees the two or six active core problems
  // instead of treating every problem as hidden behind its tab panel.
  if (tabId === 'check' && typeof updateProgress === 'function') updateProgress();
  // The bottom bar exists on one stop, so its height changes as you move
  // between them, and the floating controls are positioned off that height.
  if (typeof syncHomeworkChromeHeights === 'function') syncHomeworkChromeHeights();
  // "3 of 6" and the minutes left describe tonight's PATH. An extra stop is not
  // on it, so idx is 0 and both readings are left showing the last numbered
  // stop the family was on, rather than reporting "0 of 6" and reading
  // tabs[-1].dataset for the time sum.
  if (idx > 0) {
    const prog = document.getElementById('hw_tab_progress');
    const total = document.querySelector('.homework-tabs-shell')?.dataset.tabCount
      || String(tabs.length);
    if (prog) prog.textContent = idx + ' of ' + total + ' / ' + idx + ' de ' + total;
    const fill = document.getElementById('tab_progress_fill');
    if (fill) fill.style.width = ((idx / parseInt(total, 10)) * 100) + '%';
    const trackFill = document.getElementById('hw_tab_track_fill');
    if (trackFill) trackFill.style.width = ((idx / parseInt(total, 10)) * 100) + '%';
  }
  if (hwTabsBooted && leaving && leaving !== tabId) {
    const panelsHost = hwScrollTarget(tabId, document.getElementById('hw_tab_panels'));
    if (panelsHost && typeof panelsHost.scrollIntoView === 'function') {
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      panelsHost.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      hwSettleOnProblem(tabId);
    }
  }

  if (typeof updateJourneyMap === 'function') updateJourneyMap(tabId, leaving !== tabId ? leaving : '');
  if (typeof playTabSwitchSound === 'function') playTabSwitchSound();
  if (tabId === 'done' && typeof updateCelebrationTab === 'function') {
    updateCelebrationTab();
  }
  if (tabId === 'words' && document.querySelector('#hw_panel_words [data-family-lazy-content]')) {
    var wordsHost = document.querySelector('#hw_panel_words [data-family-lazy-content]');
    if (!window.hwFamilyWordsLoading) {
      window.hwFamilyWordsLoading = fetch(wordsHost.dataset.src, { credentials: 'same-origin' })
        .then(function(response) { if (!response.ok) throw new Error('Vocabulary activity unavailable'); return response.text(); })
        .then(function(markup) { wordsHost.outerHTML = markup; window.hwFamilyWordsLoaded = true; })
        .catch(function() {
          wordsHost.setAttribute('role', 'alert');
          wordsHost.textContent = document.documentElement.lang === 'es'
            ? 'No se pudo cargar la actividad de palabras. Inténtalo de nuevo.'
            : 'The vocabulary activity could not load. Please try again.';
          window.hwFamilyWordsLoading = null;
        });
    }
    if (window.hwFamilyWordsLoading) window.hwFamilyWordsLoading.then(function() {
      if (document.body.dataset.activeTab === 'words' && window.hwFamilyWordsLoaded) {
        if (!window.hwVocabQuizReady && typeof startVocabQuiz === 'function') { startVocabQuiz(); window.hwVocabQuizReady = true; }
        if (typeof initHomeworkVocabPopups === 'function') initHomeworkVocabPopups();
      }
    });
  } else if (tabId === 'words' && !window.hwVocabQuizReady && typeof startVocabQuiz === 'function') { startVocabQuiz(); window.hwVocabQuizReady = true; }
  if (tabId === 'play' && !window.hwFamilyGamesReady) { initFamilyGames(); window.hwFamilyGamesReady = true; }
  if (tabId === 'photobooth' && typeof initPhotobooth === 'function') {
    initPhotobooth();
  } else if (typeof stopPhotoboothStream === 'function') {
    stopPhotoboothStream();
  }
  const activeBtn = document.getElementById('hw_tab_' + tabId);
  if (activeBtn && hwTabsBooted) {
    activeBtn.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
    activeBtn.focus({ preventScroll: true });
  }
  try { localStorage.setItem(lastTabStorageKey(), tabId); } catch(e) {}
  if (typeof initHomeworkVocabPopups === 'function') {
    initHomeworkVocabPopups();
  }
}

function openHelpModalFromBtn(btn) {
  try {
    const data = JSON.parse(btn.getAttribute('data-help') || '{}');
    openHelpModal(data);
  } catch(e) {}
}

function openHelpModal(data) {
  const overlay = document.getElementById('help_modal_overlay');
  if (!overlay) return;
  document.getElementById('help_modal_title').textContent =
    (data.titleEn || 'Help') + ' / ' + (data.titleEs || 'Ayuda');
  document.getElementById('help_modal_en').textContent = data.en || '';
  document.getElementById('help_modal_es').textContent = data.es || '';
  var vis = document.getElementById('help_modal_visual');
  if (vis) {
    if (data.visual) { vis.innerHTML = data.visual; vis.hidden = false; }
    else { vis.innerHTML = ''; vis.hidden = true; }
  }
  var frame = document.getElementById('help_modal_frame');
  if (frame) {
    if (data.frameEn || data.frameEs) {
      document.getElementById('help_modal_frame_en').textContent = data.frameEn || '';
      document.getElementById('help_modal_frame_es').textContent = data.frameEs || '';
      frame.hidden = false;
    } else {
      frame.hidden = true;
    }
  }
  overlay.hidden = false;
  document.body.classList.add('help-modal-open');
  overlay.querySelector('.help-modal-close')?.focus();
}

function closeHelpModal(ev) {
  if (ev && ev.target !== ev.currentTarget) return;
  const overlay = document.getElementById('help_modal_overlay');
  if (overlay) overlay.hidden = true;
  document.body.classList.remove('help-modal-open');
}

document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') closeHelpModal();
});

function triggerCelebration() {
  document.querySelector('.section-celebrate')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

/* The document language has to move WITH the toggle. It used to stay lang="en"
   in Spanish mode, so a screen reader read a fully Spanish page with English
   phonemes and browser auto-translate mis-fired on it. Bilingual stays "en":
   the page's own prose is English and the Spanish half already carries its own
   lang="es" on every .lang-es span. */
function syncDocumentLanguage(mode) {
  document.documentElement.lang = mode === 'es' ? 'es' : 'en';
}

/* English and Spanish are the languages this page is WRITTEN in — every string
   on it is a .lang-en / .lang-es pair. Kreyol, Portugues and Arabic were also
   offered, and picking one set a body class no stylesheet reads: the page
   stayed bilingual, so the buttons promised a translation that does not exist.
   Arabic additionally flipped the document to RTL, mirroring the layout of a
   page still written left-to-right. Removed rather than stubbed, because an
   offer a family cannot use is worse than no offer. */
function setLanguageMode(mode) {
  /* Language only. Do not clear inputs, answers, or the saved stop. */
  if (mode !== 'en' && mode !== 'es' && mode !== 'bilingual') mode = 'en';
  try { localStorage.setItem('hw_lang_mode', mode); } catch(e) {}
  document.body.classList.remove('lang-mode-bilingual', 'lang-mode-en', 'lang-mode-es');
  document.body.classList.add('lang-mode-' + mode);
  syncDocumentLanguage(mode);
  document.body.dataset.homeworkLanguage = mode;
  var saveLabel = document.querySelector('.nsr-launcher-label');
  if (saveLabel) saveLabel.textContent = mode === 'es' ? 'Guardar / Continuar' : 'Save / Resume';
  initHomeworkShareLinks();
  document.querySelectorAll('[data-aria-en]').forEach(function (el) { el.setAttribute('aria-label', mode === 'es' ? el.dataset.ariaEs : el.dataset.ariaEn); });
  document.querySelectorAll('[data-title-en]').forEach(function (el) { el.setAttribute('title', mode === 'es' ? el.dataset.titleEs : el.dataset.titleEn); });
  document.querySelectorAll('[data-placeholder-en]').forEach(function (el) { el.setAttribute('placeholder', mode === 'es' ? el.dataset.placeholderEs : el.dataset.placeholderEn); });
  document.querySelectorAll('.lang-toggle-btn').forEach(function(btn) {
    const active = btn.getAttribute('data-lang-mode') === mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  document.querySelectorAll('.hw-hud-lang-btn').forEach(function(btn) {
    const active = btn.getAttribute('data-lang-mode') === mode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function openConceptZoom(btn) {
  var wrap = btn && btn.closest('.concept-visual-wrap');
  var target = wrap && (wrap.querySelector('svg') || wrap.querySelector('img'));
  if (target && typeof window.openHomeworkLightbox === 'function') {
    window.openHomeworkLightbox(target, btn);
    return;
  }
  var svg = wrap && wrap.querySelector('svg');
  if (!svg || typeof HTMLDialogElement === 'undefined') return;
  var dlg = document.getElementById('hw_concept_zoom');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'hw_concept_zoom';
    dlg.className = 'concept-zoom-dialog';
    dlg.dataset.ariaEn = 'Enlarged picture';
    dlg.dataset.ariaEs = 'Imagen ampliada';
    dlg.setAttribute('aria-label', document.documentElement.lang === 'es' ? dlg.dataset.ariaEs : dlg.dataset.ariaEn);
    dlg.innerHTML = '<button type="button" class="concept-zoom-close" data-aria-en="Close" data-aria-es="Cerrar" aria-label="' + (document.documentElement.lang === 'es' ? 'Cerrar' : 'Close') + '"><span aria-hidden="true">✕</span> <span class="lang-en">Close</span><span class="lang-es" lang="es">Cerrar</span></button><div class="concept-zoom-body"></div>';
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.closest('.concept-zoom-close')) dlg.close();
    });
    document.body.appendChild(dlg);
  }
  var copy = svg.cloneNode(true);
  copy.removeAttribute('width');
  copy.removeAttribute('height');
  dlg.querySelector('.concept-zoom-body').replaceChildren(copy);
  dlg.showModal();
}

function preparePaperPractice() {
  hwNotice("For offline work, print now or choose Save as PDF in the print dialog. Open the saved PDF before disconnecting. This website has not downloaded an offline copy. / Para trabajar sin internet, imprime ahora o elige Guardar como PDF. Abre el PDF guardado antes de desconectarte. Este sitio no ha descargado una copia sin conexión.", 9000);
  printProblemsOnly();
}
window.preparePaperPractice = preparePaperPractice;

var currentVoiceMemoData = '';
var voiceMediaRecorder = null;
var voiceAudioChunks = [];
var voiceRecordTimer = null;
var voiceRecordSeconds = 0;

function toggleVoiceRecording() {
  if (voiceMediaRecorder && voiceMediaRecorder.state === 'recording') {
    voiceMediaRecorder.stop();
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    hwNotice("Audio recording is not supported in this browser. / La grabación no es compatible en este navegador.");
    return;
  }
  navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
    voiceAudioChunks = [];
    voiceMediaRecorder = new MediaRecorder(stream);
    voiceMediaRecorder.ondataavailable = function(e) {
      if (e.data && e.data.size > 0) voiceAudioChunks.push(e.data);
    };
    voiceMediaRecorder.onstop = function() {
      clearInterval(voiceRecordTimer);
      var timerEl = document.getElementById('voice_timer');
      if (timerEl) timerEl.style.display = 'none';
      var labelEl = document.getElementById('record_voice_label');
      if (labelEl) labelEl.innerHTML = '<span class="lang-en">Record Again</span><span class="lang-es" lang="es">Grabar otra vez</span>';
      var iconEl = document.getElementById('record_voice_icon');
      if (iconEl) iconEl.textContent = '🎙️';
      stream.getTracks().forEach(function(t) { t.stop(); });

      var blob = new Blob(voiceAudioChunks, { type: 'audio/webm' });
      var reader = new FileReader();
      reader.onload = function(evt) {
        currentVoiceMemoData = evt.target.result;
        var player = document.getElementById('voice_audio_player');
        var wrap = document.getElementById('voice_player_wrap');
        if (player && wrap) {
          player.src = currentVoiceMemoData;
          wrap.style.display = 'inline-flex';
        }
      };
      reader.readAsDataURL(blob);
    };

    voiceMediaRecorder.start();
    voiceRecordSeconds = 0;
    var timerEl = document.getElementById('voice_timer');
    if (timerEl) {
      timerEl.textContent = '0:00';
      timerEl.style.display = 'inline';
    }
    var labelEl = document.getElementById('record_voice_label');
    if (labelEl) labelEl.innerHTML = '<span class="lang-en">Stop (Recording...)</span><span class="lang-es" lang="es">Detener (Grabando...)</span>';
    var iconEl = document.getElementById('record_voice_icon');
    if (iconEl) iconEl.textContent = '⏹️';

    voiceRecordTimer = setInterval(function() {
      voiceRecordSeconds++;
      if (timerEl) {
        var m = Math.floor(voiceRecordSeconds / 60);
        var s = voiceRecordSeconds % 60;
        timerEl.textContent = m + ':' + (s < 10 ? '0' : '') + s;
      }
      if (voiceRecordSeconds >= 30) {
        if (voiceMediaRecorder && voiceMediaRecorder.state === 'recording') {
          voiceMediaRecorder.stop();
        }
      }
    }, 1000);
  }).catch(function() {
    hwNotice("Microphone access was blocked. Please allow mic permissions to record. / Se bloqueó el acceso al micrófono.");
  });
}
window.toggleVoiceRecording = toggleVoiceRecording;

function deleteVoiceRecording() {
  currentVoiceMemoData = '';
  var player = document.getElementById('voice_audio_player');
  var wrap = document.getElementById('voice_player_wrap');
  if (player && wrap) {
    player.src = '';
    wrap.style.display = 'none';
  }
}
window.deleteVoiceRecording = deleteVoiceRecording;

function toggleSignoffSubmitBtn() {
  var submitBtn = document.getElementById('submit_signoff_btn');
  if (submitBtn) submitBtn.disabled = false;
}

function homeworkShareUrl() {
  /* The lesson page, the route, the language and the class section (the hub's class
     link). A copied link carries nothing else from the address bar: no answers, no
     Canvas or SCORM launch parameters, no tracking. */
  var route = normalizeHomeworkRoute(document.body.dataset.homeworkRoute);
  var url = new URL(window.location.origin + window.location.pathname);
  var section = new URLSearchParams(window.location.search).get('section');
  if (section) url.searchParams.set('section', section);
  url.searchParams.set('route', route);
  url.searchParams.set('lang', document.body.dataset.homeworkLanguage || preferredLanguageMode());
  return url.href;
}

function copyHomeworkLink() {
  var url = homeworkShareUrl();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(function() {
      hwNotice("Link copied with your route and language. / Enlace copiado con tu ruta e idioma.");
    }).catch(function() { hwToast('Copy this link: ' + url, 'Copia este enlace: ' + url, 12000); });
  } else hwToast('Copy this link: ' + url, 'Copia este enlace: ' + url, 12000);
}

function startHomework() {
  var last = document.body.dataset.activeTab || 'connect';
  switchHomeworkTab(last);
  var panel = document.getElementById('hw_panel_' + last);
  if (!panel) return;
  hwScrollTarget(last, panel).scrollIntoView({ block: 'start', behavior: typeof hwReducedMotion === 'function' && hwReducedMotion() ? 'auto' : 'smooth' });
  hwSettleOnProblem(last);
  panel.setAttribute('tabindex', '-1');
  panel.focus({ preventScroll: true });
}

function printProblemsOnly() {
  document.body.classList.add('print-problems-only');
  window.print();
  setTimeout(function() {
    document.body.classList.remove('print-problems-only');
  }, 1000);
}

function printAnswerSheet() {
  document.body.classList.add('print-answer-sheet');
  window.print();
  setTimeout(function() {
    document.body.classList.remove('print-answer-sheet');
  }, 1000);
}
window.printAnswerSheet = printAnswerSheet;

function printRefrigeratorSheet() {
  document.body.classList.add('print-refrigerator-sheet');
  window.print();
  setTimeout(function() {
    document.body.classList.remove('print-refrigerator-sheet');
  }, 1000);
}
window.printRefrigeratorSheet = printRefrigeratorSheet;

function speakHomeworkText(enText, esText) {
  hwVoice.speak(enText, esText);
}
window.speakHomeworkText = speakHomeworkText;
window.speakSectionText = speakHomeworkText;

function selectFeeling(btn, feeling) {
  document.querySelectorAll('.btn-feeling').forEach(function(b) { b.classList.remove('is-selected'); });
  btn.classList.add('is-selected');
  var input = document.getElementById('family_feeling_input');
  if (input) input.value = feeling;
}
window.selectFeeling = selectFeeling;

var currentWorkPhotoData = '';
function previewWorkPhoto(input) {
  if (!input.files || !input.files[0]) return;
  var file = input.files[0];
  var reader = new FileReader();
  reader.onload = function(e) {
    var img = new Image();
    img.onload = function() {
      try {
        var canvas = document.createElement('canvas');
        var maxDim = 800;
        var w = img.width;
        var h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        currentWorkPhotoData = canvas.toDataURL('image/jpeg', 0.75);
      } catch (err) {
        currentWorkPhotoData = e.target.result;
      }
      var preview = document.getElementById('work_photo_preview');
      var wrap = document.getElementById('work_photo_preview_wrap');
      if (preview && wrap) {
        preview.src = currentWorkPhotoData;
        wrap.hidden = false;
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}
window.previewWorkPhoto = previewWorkPhoto;

function clearWorkPhoto() {
  currentWorkPhotoData = '';
  var input = document.getElementById('student_work_photo_input');
  if (input) input.value = '';
  var wrap = document.getElementById('work_photo_preview_wrap');
  if (wrap) wrap.hidden = true;
}
window.clearWorkPhoto = clearWorkPhoto;

function initHomeworkShareLinks() {
  var url = encodeURIComponent(homeworkShareUrl());
  var title = encodeURIComponent(document.title || "Family Math Homework");
  var textBtn = document.getElementById("hw_text_link");
  if (textBtn) textBtn.href = "sms:?&body=" + title + "%20" + url;
  var emailBtn = document.getElementById("hw_email_link");
  if (emailBtn) emailBtn.href = "mailto:?subject=" + title + "&body=" + title + "%0A%0A" + url;
}

function getFamilyStreakCount() {
  /* The certificate and the Family nights card read one record (hw_family_nights_v1). */
  return Math.max(1, hwStreakCount(new Date()));
}

function saveParentSignoff() {
  const nameVal = document.getElementById('parent_name_input')?.value.trim();
  const noteVal = document.getElementById('parent_note_input')?.value.trim();
  const reflVal = document.getElementById('parent_reflection_input')?.value.trim();
  const feelingVal = document.getElementById('family_feeling_input')?.value || 'smooth';
  const lessonId = window.LESSON_ID || 'general';
  const lessonTitle = window.LESSON_TITLE || "Tonight's Lesson";


  const signoffDate = new Date().toLocaleDateString(undefined, {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  // Signing off counts as a family night.
  hwRecordNight();
  hwRenderNights();

  const payload = {
    parentName: nameVal,
    note: noteVal,
    reflection: reflVal,
    feeling: feelingVal,
    photo: currentWorkPhotoData ? 'present' : '',
    photoData: currentWorkPhotoData || '',
    voiceMemoData: currentVoiceMemoData || '',
    date: signoffDate,
    lessonTitle: lessonTitle
  };

  var signoffSaved = false;
  try {
    localStorage.setItem('hw_parent_signoff_' + lessonId, JSON.stringify(payload));
    signoffSaved = true;
  } catch(e) {
    hwFreeSignoffMedia(lessonId);
    try {
      localStorage.setItem('hw_parent_signoff_' + lessonId, JSON.stringify(payload));
      signoffSaved = true;
    } catch(e2) {}
  }
  if (!signoffSaved) {
    hwNotice('This reflection could not be saved on this device. Copy it before leaving. / No se pudo guardar esta reflexión. Cópienla antes de salir.');
    return;
  }

  updateSignoffUI(payload);
}

function updateSignoffUI(data) {
  const nameEl = document.getElementById('display_parent_name');
  if (nameEl) nameEl.textContent = data.parentName;

  const dateEl = document.getElementById('display_signoff_date');
  if (dateEl) dateEl.textContent = data.date;

  const noteBox = document.getElementById('display_parent_note_box');
  const noteEl = document.getElementById('display_parent_note');
  if (noteBox && noteEl) {
    if (data.note) {
      noteEl.textContent = data.note;
      noteBox.hidden = false;
    } else {
      noteBox.hidden = true;
    }
  }

  const reflBox = document.getElementById('display_parent_reflection_box');
  const reflEl = document.getElementById('display_parent_reflection');
  if (reflBox && reflEl) {
    if (data.reflection) {
      reflEl.textContent = data.reflection;
      reflBox.hidden = false;
    } else {
      reflBox.hidden = true;
    }
  }

  const feelingBadge = document.getElementById('display_family_feeling_badge');
  const feelingBox = document.getElementById('display_family_feeling_box');
  if (feelingBadge && feelingBox) {
    if (data.feeling === 'challenge') {
      feelingBadge.innerHTML = '<span class="lang-en">🔴 Tough battle tonight</span><span class="lang-es" lang="es">🔴 Nos costó trabajo hoy</span>';
      feelingBox.hidden = false;
    } else if (data.feeling === 'discussion') {
      feelingBadge.innerHTML = '<span class="lang-en">🟡 Needed some discussion</span><span class="lang-es" lang="es">🟡 Con algo de ayuda</span>';
      feelingBox.hidden = false;
    } else if (data.feeling === 'smooth') {
      feelingBadge.innerHTML = '<span class="lang-en">🟢 Smooth sailing tonight</span><span class="lang-es" lang="es">🟢 ¡Muy bien hoy!</span>';
      feelingBox.hidden = false;
    } else {
      feelingBox.hidden = true;
    }
  }

  const photoBox = document.getElementById('display_family_photo_box');
  const photoEl = document.getElementById('display_family_photo');
  if (photoBox && photoEl) {
    var photoSrc = data.photoData || currentWorkPhotoData;
    if (photoSrc) {
      photoEl.src = photoSrc;
      photoBox.hidden = false;
    } else {
      photoBox.hidden = true;
    }
  }

  const voiceBox = document.getElementById('display_family_voice_box');
  const voicePlayer = document.getElementById('display_family_voice_player');
  if (voiceBox && voicePlayer) {
    var voiceSrc = data.voiceMemoData || currentVoiceMemoData;
    if (voiceSrc) {
      voicePlayer.src = voiceSrc;
      voiceBox.hidden = false;
    } else {
      voiceBox.hidden = true;
    }
  }

  const streakText = document.getElementById('display_family_streak_text');
  if (streakText) {
    var sc = getFamilyStreakCount();
    streakText.innerHTML = '<span class="lang-en">' + sc + (sc === 1 ? ' Night Streak' : ' Nights Streak') + '</span><span class="lang-es" lang="es">Racha de ' + sc + (sc === 1 ? ' noche' : ' noches') + '</span>';
  }

  const formWrap = document.getElementById('signoff_form_wrapper');
  const confWrap = document.getElementById('signoff_confirmed_wrapper');
  if (formWrap) formWrap.hidden = true;
  if (confWrap) confWrap.hidden = false;

  const printTitle = document.getElementById('print_lesson_title');
  if (printTitle) printTitle.textContent = data.lessonTitle;

  const printName = document.getElementById('print_parent_name');
  if (printName) printName.textContent = data.parentName;

  const printDate = document.getElementById('print_signoff_date');
  if (printDate) printDate.textContent = data.date.split(' at ')[0];

  const printNoteWrapper = document.getElementById('print_parent_note_wrapper');
  const printNote = document.getElementById('print_parent_note');
  if (printNoteWrapper && printNote) {
    if (data.note) {
      printNote.textContent = data.note;
      printNoteWrapper.style.display = 'block';
    } else {
      printNoteWrapper.style.display = 'none';
    }
  }

  const printCert = document.getElementById('print_only_certificate');
  if (printCert) printCert.classList.add('is-signed');
}

function editParentSignoff() {
  const formWrap = document.getElementById('signoff_form_wrapper');
  const confWrap = document.getElementById('signoff_confirmed_wrapper');
  if (formWrap) formWrap.hidden = false;
  if (confWrap) confWrap.hidden = true;

  const printCert = document.getElementById('print_only_certificate');
  if (printCert) printCert.classList.remove('is-signed');
}

/* One language at a time. A saved or linked "bilingual" predates the single
   English | Español control, so it falls through to the phone's language, as a
   first visit does. Must match the pre-paint bootstrap in generate-homework-html.mjs. */
function preferredLanguageMode() {
  var requested = new URLSearchParams(location.search).get('lang');
  if (requested === 'en' || requested === 'es' || requested === 'bilingual') return requested;
  try {
    const saved = localStorage.getItem('hw_lang_mode');
    if (saved === 'en' || saved === 'es' || saved === 'bilingual') return saved;
  } catch (e) {}
  try {
    const langs = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language || ''];
    if (langs.some(function (l) { return String(l).toLowerCase().indexOf('es') === 0; })) return 'es';
  } catch (e) {}
  return 'en';
}

function restoreParentSignoff() {
  setLanguageMode(preferredLanguageMode());

  const lessonId = window.LESSON_ID || 'general';
  try {
    const saved = localStorage.getItem('hw_parent_signoff_' + lessonId);
    if (saved) {
      const data = JSON.parse(saved);
      const nameInput = document.getElementById('parent_name_input');
      const noteInput = document.getElementById('parent_note_input');
      const reflInput = document.getElementById('parent_reflection_input');
      const checkbox = document.getElementById('parent_reviewed_checkbox');
      if (nameInput) nameInput.value = data.parentName || '';
      if (noteInput) noteInput.value = data.note || '';
      if (reflInput) reflInput.value = data.reflection || '';
      if (checkbox) checkbox.checked = true;
      toggleSignoffSubmitBtn();
      var extrasMore = document.getElementById('homework_extras_more');
      if (extrasMore) extrasMore.open = true;

      updateSignoffUI(data);
    }
  } catch(e) {}
}

function initHomeworkPage() {
  var utilities = document.getElementById("hw_utility_controls");
  var help = document.getElementById("hw_stuck_fab");
  if (utilities && help) utilities.appendChild(help);
  syncHomeworkChromeHeights();
  window.addEventListener('resize', syncHomeworkChromeHeights);
  restoreHomeworkRoute();
  initHomeworkShareLinks();
  // Measure again once fonts and images have settled: a reading taken mid
  // layout reported the status bar three times its rendered height, and the
  // floating launchers are positioned off that number.
  function placeSaveControl() {
    var save = document.getElementById('nsr-root');
    if (!utilities || !save) return false;
    utilities.appendChild(save);
    var saveLabel = save.querySelector('.nsr-launcher-label');
    if (saveLabel && document.body.dataset.homeworkLanguage === 'es') saveLabel.textContent = 'Guardar / Continuar';
    syncHomeworkChromeHeights();
    return true;
  }
  if (!placeSaveControl()) {
    var saveObserver = new MutationObserver(function () {
      if (typeof document === 'undefined' || !document || !document.getElementById) return;
      if (document.getElementById('nsr-root')) { saveObserver.disconnect(); placeSaveControl(); }
    });
    saveObserver.observe(document.body, { childList: true, subtree: true });
  }
  window.addEventListener('load', syncHomeworkChromeHeights);
  document.querySelectorAll('[data-tab-panel]').forEach(function(p, i) {
    p.hidden = i > 0;
  });
  try {
    localStorage.removeItem('hw_last_tab');
    // The photobooth is a tool beside Done, never a place to resume: a family that last used it
    // had finished, so they continue at Done.
    let last = localStorage.getItem(lastTabStorageKey());
    if (last === 'photobooth' || last === 'words' || last === 'play') last = 'done';
    const lastBtn = last ? document.getElementById('hw_tab_' + last) : null;
    if (lastBtn && !lastBtn.hidden) {
      switchHomeworkTab(last);
      setBiText(document.getElementById('hw_resume_note'), 'Welcome back. Your saved plan and answers are on this device. Continue at ' + lastBtn.querySelector('.tab-en').textContent + '.', 'Bienvenidos de nuevo. Su plan y sus respuestas están guardados en este dispositivo. Continúen en ' + lastBtn.querySelector('.tab-es').textContent + '.');
    }
    else switchHomeworkTab('connect');
  } catch(e) {}
  setTimeout(function () { hwTabsBooted = true; }, 0);
  restoreParentSignoff();
  initHomeworkShareLinks();
  mountFamilyPaths();
  restoreFamilyPath();
  var start = document.getElementById('hw_start_button');
  if (start && document.body.dataset.activeTab !== 'connect') setBiText(start, 'Continue this path', 'Continuar esta ruta');
  restoreFamilyMission();
  initHomeworkVocabPopups();
  // Family games initialize when Play is opened.
  // Entrance motion is opt-in and only after boot: its start state is
  // opacity:0, so gating it on this class means a page whose script failed
  // still shows every word instead of an empty cream rectangle.
  document.body.classList.add('hw-motion-ready');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHomeworkPage);
} else {
  initHomeworkPage();
}

// Tap-to-define vocab glossary. Mirrors the lesson engine's underlineVocabTerms +
// objective-term popup so math words in the family notes/practice get the SAME
// simple EN/ES definition + picture. All term matching (regex source + normalized
// lookup, including prime/composite-style aliases) is precomputed in Node and
// handed over as window.__HW_VOCAB_MATCH__, so the browser only walks text nodes.
function initHomeworkVocabPopups() {
  // The page inlines only this lesson's own entries; the rest of the glossary
  // is one cached file shared by every lesson (window.__HW_VOCAB_SHARED__).
  // __HW_VOCAB_SKIP__ lists the shared entries the lesson entries replace.
  var head = Array.isArray(window.__HW_VOCAB__) ? window.__HW_VOCAB__ : [];
  var shared = Array.isArray(window.__HW_VOCAB_SHARED__) ? window.__HW_VOCAB_SHARED__ : [];
  var skip = Object.create(null);
  (window.__HW_VOCAB_SKIP__ || []).forEach(function(i) { skip[i] = true; });
  // __HW_VOCAB_PATCH__ replaces single shared entries this lesson words differently (same term, same place).
  var patch = window.__HW_VOCAB_PATCH__ || {};
  var list = head.concat(shared.map(function(e, i) { return patch[i] || e; }).filter(function(_e, i) { return !skip[i]; }));
  var match = window.__HW_VOCAB_MATCH__ || null;
  var container = document.getElementById('hw_tab_panels');
  if (!container || !list.length || !match || !match.regexSource) return;
  var lookup = match.lookup || {};
  // Mirrors normalizeVocabSurface in engine/core/vocab-match.js, which built the
  // lookup keys: lowercase, collapse spaces, and undo the plural — including the
  // "-y" head that takes "-ies" ("identity properties" -> "identity property").
  function norm(s) {
    var t = String(s || '').toLowerCase().trim().replace(/s+/g, ' ');
    if (/[^aeiou]ies$/.test(t)) return t.replace(/ies$/, 'y');
    return t.replace(/s$/, '');
  }
  // Mirrors surfaceMatchesEntry: an acronym entry answers only to its exact
  // written form, so "MAD" opens the popup and "mad" in a sentence never does.
  function surfaceFits(surface, entry) {
    if (!entry || !entry.cs) return true;
    return String(surface || '').replace(/(?:es|s)$/, '') === String(entry.term);
  }
  var re = new RegExp(match.regexSource, 'gi');
  // Never rewrite inside controls, inputs, the vocab flashcards (already defined
  // there), an already-wrapped term, or the popup itself.
  var EXCL = 'button, a[href], input, textarea, select, option, label, summary, script, style, svg, code, kbd, .obj-term, .obj-popup-backdrop, .vocab-card, .vocab-container, [data-no-vocab]'
    // Headings, badges and chips are LABELS. A dotted underline inside
    // "⚡ SKILL POWER-UP" or "📖 What we're learning tonight" is not an offer of
    // help, it is a heading that has been vandalised — and "POWER" genuinely
    // became a tappable definition button on lesson 6-1 because the bank
    // defines "power" as an exponent.
    + ', h1, h2, h3, h4, .section-title, .fam-game-badge, .fam-game-h3, .step-badge'
    + ', .tier-badge, .spotlight-badge, .workbench-badge, .hw-hero, .hw-hero *'
    + ', .learning-word-chips, .homework-tab-bar, .powerup-badge, .achieve-name';
  var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode: function(node) {
      var parent = node.parentElement;
      if (!node.textContent || !node.textContent.trim() || !parent) return NodeFilter.FILTER_REJECT;
      if (parent.closest(EXCL)) return NodeFilter.FILTER_REJECT;
      re.lastIndex = 0;
      return re.test(node.textContent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });
  var nodes = [];
  for (var n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
  // ONCE PER TERM, PER PANEL. The matcher is fed the whole 349-term Grade 6
  // vocabulary bank and used to wrap EVERY occurrence of every hit, which on
  // lesson 6-1 produced 236 dotted-underline buttons — five of them inside one
  // sentence: "we use models to [divide] BOTH ways: a [whole number] divided by
  // a [fraction], and a [fraction] divided by a [whole number]". A page where
  // every other word is a control does not read as helpful, it reads as
  // technical, and the second offer of the same definition helps nobody. The
  // first sighting in each panel keeps the link; the rest stay plain text.
  var seenInPanel = Object.create(null);
  nodes.forEach(function(textNode) {
    var panel = textNode.parentElement && textNode.parentElement.closest('[data-tab-panel]');
    var panelId = (panel && panel.dataset.tabPanel) || '_';
    var text = textNode.textContent;
    var frag = document.createDocumentFragment();
    var cursor = 0, changed = false, m;
    re.lastIndex = 0;
    while ((m = re.exec(text)) !== null) {
      var key = norm(m[0]);
      var idx = Object.prototype.hasOwnProperty.call(lookup, key) ? lookup[key] : -1;
      if (idx < 0 || !surfaceFits(m[0], list[idx])) continue;
      // The matcher's word boundaries are ASCII: JS \b treats an accented
      // letter as a non-word character, so "rate" matched INSIDE the Spanish
      // "asegurate" (written with an accent) and turned the middle of a Spanish
      // sentence into a definition button. Re-check both edges against Unicode
      // letters before wrapping anything.
      var before = m.index > 0 ? text.charAt(m.index - 1) : '';
      var after = text.charAt(m.index + m[0].length);
      // Escaped twice on purpose: this file is the CSS/JS source, emitted through
      // a template literal, so a single backslash here reaches the page as none.
      if ((before && /\p{L}/u.test(before)) || (after && /\p{L}/u.test(after))) continue;
      var seenKey = panelId + '|' + key;
      if (seenInPanel[seenKey]) continue;
      seenInPanel[seenKey] = true;
      frag.appendChild(document.createTextNode(text.slice(cursor, m.index)));
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'obj-term';
      btn.setAttribute('data-term-idx', String(idx));
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.setAttribute('aria-label', document.body.classList.contains('lang-mode-es') ? m[0] + ': abrir definición' : document.body.classList.contains('lang-mode-bilingual') ? m[0] + ': open definition / abrir definición' : m[0] + ': open definition');
      btn.textContent = m[0];
      frag.appendChild(btn);
      cursor = m.index + m[0].length;
      changed = true;
    }
    if (!changed) return;
    frag.appendChild(document.createTextNode(text.slice(cursor)));
    textNode.parentNode.replaceChild(frag, textNode);
  });

  var backdrop = null, lastFocus = null, keyHandler = null;
  function closePopup() {
    var bd = window.__hwVocabBackdrop || backdrop;
    if (!bd) return;
    bd.setAttribute('hidden', '');
    bd.hidden = true;
    bd.style.display = 'none';
    document.body.classList.remove('obj-popup-open');
    if (keyHandler) { document.removeEventListener('keydown', keyHandler); keyHandler = null; }
    if (lastFocus && lastFocus.focus) {
      try { lastFocus.focus(); } catch(_e) {}
    }
    lastFocus = null;
  }
  window.__closeHwVocabPopup = closePopup;

  function getPopup() {
    if (window.__hwVocabBackdrop && document.body.contains(window.__hwVocabBackdrop)) {
      backdrop = window.__hwVocabBackdrop;
      return backdrop;
    }
    backdrop = document.createElement('div');
    backdrop.className = 'obj-popup-backdrop';
    backdrop.setAttribute('hidden', '');
    backdrop.hidden = true;
    backdrop.style.display = 'none';
    backdrop.innerHTML =
      '<div class="obj-popup" role="dialog" aria-modal="true" aria-labelledby="hw-obj-term">' +
      '<button type="button" class="obj-popup-close" aria-label="Close" data-act="hwCloseVocabPopup">&times;</button>' +
      '<h3 id="hw-obj-term" class="obj-popup-term"></h3>' +
      '<p class="obj-popup-translation"><span class="obj-popup-tr-label">Español:</span> <span class="obj-popup-tr-es" lang="es"></span></p>' +
      '<p class="obj-popup-def"></p>' +
      '<p class="obj-popup-def-es" lang="es"></p>' +
      '<details class="obj-popup-formal" hidden><summary><span class="lang-en">More precisely</span><span class="lang-es" lang="es">Con más precisión</span></summary><p class="obj-popup-formal-en"></p><p class="obj-popup-formal-es" lang="es"></p></details>' +
      '<figure class="obj-popup-visual"><img class="obj-popup-img" alt="" /><figcaption class="obj-popup-example"></figcaption></figure>' +
      '</div>';
    document.body.appendChild(backdrop);
    window.__hwVocabBackdrop = backdrop;
    backdrop.addEventListener('click', function(e) {
      if (e.target === backdrop) {
        e.preventDefault();
        e.stopPropagation();
        closePopup();
      }
    });
    var closeBtn = backdrop.querySelector('.obj-popup-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        closePopup();
      });
      closeBtn.addEventListener('touchend', function(e) {
        e.preventDefault();
        e.stopPropagation();
        closePopup();
      });
    }
    return backdrop;
  }
  function openPopup(entry) {
    if (!entry) return;
    var bd = getPopup();
    bd.querySelector('.obj-popup-term').textContent = entry.term ? String(entry.term) : '';
    var trRow = bd.querySelector('.obj-popup-translation');
    var trEs = bd.querySelector('.obj-popup-tr-es');
    if (entry.termEs) { trEs.textContent = String(entry.termEs); trRow.hidden = false; }
    else { trEs.textContent = ''; trRow.hidden = true; }
    var img = bd.querySelector('.obj-popup-img');
    if (entry.img) { img.src = entry.img; img.alt = entry.imgAlt || ''; img.hidden = false; }
    else { img.removeAttribute('src'); img.alt = ''; img.hidden = true; }
    var ex = bd.querySelector('.obj-popup-example');
    ex.textContent = entry.example ? String(entry.example) : '';
    ex.hidden = !entry.example;
    var fig = bd.querySelector('.obj-popup-visual');
    if (fig) fig.hidden = !entry.img && !entry.example;
    bd.querySelector('.obj-popup-def').textContent = entry.def ? String(entry.def) : '';
    var esEl = bd.querySelector('.obj-popup-def-es');
    if (entry.defEs) { esEl.textContent = String(entry.defEs); esEl.hidden = false; }
    else { esEl.textContent = ''; esEl.hidden = true; }
    var fm = bd.querySelector('.obj-popup-formal');
    if (fm) {
      fm.open = false;
      fm.querySelector('.obj-popup-formal-en').textContent = entry.formal ? String(entry.formal) : '';
      fm.querySelector('.obj-popup-formal-es').textContent = entry.formalEs ? String(entry.formalEs) : '';
      fm.hidden = !entry.formal && !entry.formalEs;
    }
    lastFocus = document.activeElement;
    bd.removeAttribute('hidden');
    bd.hidden = false;
    bd.style.display = 'flex';
    document.body.classList.add('obj-popup-open');
    var cb = bd.querySelector('.obj-popup-close');
    if (cb && cb.focus) cb.focus();
    var closeBtn = bd.querySelector('.obj-popup-close');
    if (closeBtn) closeBtn.setAttribute('aria-label', document.body.classList.contains('lang-mode-es') ? 'Cerrar' : document.body.classList.contains('lang-mode-bilingual') ? 'Close / Cerrar' : 'Close');
    if (keyHandler) document.removeEventListener('keydown', keyHandler);
    keyHandler = function(e) {
      if (e.key === 'Escape') { closePopup(); return; }
      if (e.key !== 'Tab') return;
      /* The popup is modal: Tab stays inside it. */
      var items = Array.prototype.filter.call(bd.querySelectorAll('button, summary, [href], [tabindex]:not([tabindex="-1"])'), function (el) { return el.offsetParent !== null; });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!bd.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keyHandler);
  }
  if (container.__hwTermClick) container.removeEventListener('click', container.__hwTermClick);
  container.__hwTermClick = function(e) {
    var btn = e.target && e.target.closest ? e.target.closest('.obj-term') : null;
    if (!btn || !container.contains(btn)) return;
    e.preventDefault();
    var idx = Number(btn.getAttribute('data-term-idx'));
    if (Number.isInteger(idx)) openPopup(list[idx]);
  };
  container.addEventListener('click', container.__hwTermClick);
}

/* ── Photobooth Studio with Math Work ─────────────────────────────────── */
/* This is a camera pointed at a notebook page on a family's phone, so every
   path that can fail has to fail politely: a denied permission, a browser with
   no getUserMedia, a tab switch mid-countdown, an iPad that will not download a
   data: URL. Two rules keep it honest — the viewfinder's three states go
   through one renderer (renderPhotoboothStage) rather than six call sites each
   toggling their own flags, and nothing here ever calls alert(), because a
   blocked dialog strands the whole homework page behind it. */
var pbState = {
  stream: null,
  facingMode: 'user',
  frame: 'champion',
  stickers: [],
  caption: '',
  capturedDataUrl: '',
  countdownTimer: null,
  flashTimer: null,
  cameraRequestId: 0,
  downloadUrl: '',
  exportRequestId: 0,
};

function pbEl(id) { return document.getElementById(id); }

function pbSection() { return document.querySelector('.section-photobooth'); }

function pbDisplayId() {
  var sec = pbSection();
  var id = sec ? sec.getAttribute('data-pb-display-id') : '';
  return id || window.LESSON_ID || '';
}

function setPhotoboothStatus(en, es, tone) {
  var box = pbEl('pb_status');
  if (!box) return;
  if (!en && !es) {
    box.hidden = true;
    box.textContent = '';
    return;
  }
  box.className = 'pb-status' + (tone ? ' is-' + tone : '');
  box.textContent = '';
  var spanEn = document.createElement('span');
  spanEn.className = 'lang-en';
  spanEn.textContent = en || '';
  var spanEs = document.createElement('span');
  spanEs.className = 'lang-es';
  spanEs.setAttribute('lang', 'es');
  spanEs.textContent = es || '';
  box.appendChild(spanEn);
  box.appendChild(spanEs);
  box.hidden = false;
}
window.setPhotoboothStatus = setPhotoboothStatus;

/* The single source of truth for what the viewfinder shows: 'idle' (the
   placeholder and its Start Camera button), 'live' (video + frame overlay,
   shutter enabled) or 'captured' (the finished composite + review buttons). */
function renderPhotoboothStage(mode) {
  var isLive = mode === 'live';
  var isShot = mode === 'captured';

  var placeholder = pbEl('pb_idle_placeholder');
  if (placeholder) placeholder.hidden = isLive || isShot;

  var video = pbEl('pb_video');
  if (video) {
    video.hidden = !isLive;
    // Only the selfie camera is mirrored. The rear camera reads the notebook
    // page, and a mirrored preview of writing is unusable.
    if (isLive && pbState.facingMode === 'user') video.classList.add('is-mirrored');
    else video.classList.remove('is-mirrored');
  }

  var overlay = pbEl('pb_frame_overlay');
  if (overlay) overlay.hidden = !isLive;

  var shot = pbEl('pb_captured_img');
  if (shot) shot.hidden = !isShot;

  var live = pbEl('pb_actions_live');
  if (live) live.hidden = isShot;

  var review = pbEl('pb_actions_review');
  if (review) review.hidden = !isShot;

  var snapBtn = pbEl('pb_snap_btn');
  if (snapBtn) snapBtn.disabled = !isLive;

  var flipBtn = pbEl('pb_flip_btn');
  if (flipBtn) flipBtn.disabled = !isLive;
}

function initPhotobooth() {
  var dEl = pbEl('pb_frame_date');
  if (dEl) {
    try {
      dEl.textContent = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch(e) {
      dEl.textContent = 'Tonight';
    }
  }
  var sName = '';
  try {
    var stored = localStorage.getItem('hw_signoff_' + (window.LESSON_ID || location.pathname));
    if (stored) {
      var parsed = JSON.parse(stored);
      if (parsed.student) sName = parsed.student;
    }
  } catch(e) {}
  var capInput = pbEl('pb_caption_input');
  if (capInput && !capInput.value && sName) {
    capInput.value = sName + ' · Math Champion!';
    updatePhotoboothCaption(capInput.value);
  }
  // Re-entering the tab must not resurrect a stale state: if a photo is still
  // held, show it; otherwise show the idle placeholder, never a dead video.
  renderPhotoboothStage(pbState.capturedDataUrl ? 'captured' : 'idle');
}
window.initPhotobooth = initPhotobooth;

function startPhotoboothCamera() {
  if (!window.isSecureContext && location.protocol !== 'file:') {
    setPhotoboothStatus(
      'This page needs a secure (https) connection to open the camera. Use "Upload Work" to pick a photo instead.',
      'Esta página necesita una conexión segura (https) para abrir la cámara. Usen "Subir Foto" para elegir una foto.',
      'warn');
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setPhotoboothStatus(
      'This browser cannot open the camera here. Tap "Upload Work" to pick a photo from your camera roll.',
      'Este navegador no puede abrir la cámara aquí. Toquen "Subir Foto" para elegir una foto del carrete.',
      'warn');
    return;
  }

  // Starting over a running stream leaves the old camera light on, so stop
  // first. stopPhotoboothStream() also clears any countdown still ticking.
  stopPhotoboothStream({ keepStage: true });
  var requestId = pbState.cameraRequestId;

  var startBtn = pbEl('pb_start_btn');
  if (startBtn) startBtn.disabled = true;
  setPhotoboothStatus('Opening the camera…', 'Abriendo la cámara…', 'info');

  var constraints = {
    video: {
      facingMode: pbState.facingMode,
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
    audio: false,
  };

  navigator.mediaDevices.getUserMedia(constraints)
    .then(function(stream) {
      if (requestId !== pbState.cameraRequestId) {
        stream.getTracks().forEach(function(track) { track.stop(); });
        return;
      }
      pbState.stream = stream;
      var video = pbEl('pb_video');
      if (video) {
        video.srcObject = stream;
        var playing = video.play();
        if (playing && playing.catch) playing.catch(function() {});
      }
      renderPhotoboothStage('live');
      setPhotoboothStatus('', '', '');
      if (startBtn) startBtn.disabled = false;
    })
    .catch(function(err) {
      if (requestId !== pbState.cameraRequestId) return;
      console.warn('Camera access denied or unavailable:', err);
      var name = (err && err.name) || '';
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        setPhotoboothStatus(
          'The camera is blocked for this site. Allow camera access in your browser settings, or tap "Upload Work" to choose a photo instead.',
          'La cámara está bloqueada para este sitio. Permitan el acceso en la configuración del navegador, o toquen "Subir Foto" para elegir una foto.',
          'warn');
      } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        setPhotoboothStatus(
          'No camera was found on this device. Tap "Upload Work" to choose a photo of the notebook page.',
          'No se encontró ninguna cámara en este dispositivo. Toquen "Subir Foto" para elegir una foto del cuaderno.',
          'warn');
      } else {
        setPhotoboothStatus(
          'The camera could not start. Tap "Upload Work" to choose a photo of the notebook page instead.',
          'No se pudo iniciar la cámara. Toquen "Subir Foto" para elegir una foto del cuaderno.',
          'warn');
      }
      renderPhotoboothStage(pbState.capturedDataUrl ? 'captured' : 'idle');
      if (startBtn) startBtn.disabled = false;
    });
}
window.startPhotoboothCamera = startPhotoboothCamera;

function cancelPhotoboothCountdown() {
  if (pbState.countdownTimer) {
    clearInterval(pbState.countdownTimer);
    pbState.countdownTimer = null;
  }
  var countdown = pbEl('pb_countdown');
  if (countdown) countdown.hidden = true;
}

function stopPhotoboothStream(opts) {
  pbState.cameraRequestId++;
  var startBtn = pbEl('pb_start_btn');
  if (startBtn) startBtn.disabled = false;
  cancelPhotoboothCountdown();
  if (pbState.stream) {
    try {
      pbState.stream.getTracks().forEach(function(t) { t.stop(); });
    } catch(e) {}
    pbState.stream = null;
  }
  var video = pbEl('pb_video');
  if (video) {
    try { video.srcObject = null; } catch(e) {}
  }
  if (opts && opts.keepStage) return;
  renderPhotoboothStage(pbState.capturedDataUrl ? 'captured' : 'idle');
}
window.stopPhotoboothStream = stopPhotoboothStream;

function flipPhotoboothCamera() {
  pbState.facingMode = (pbState.facingMode === 'user') ? 'environment' : 'user';
  startPhotoboothCamera();
}
window.flipPhotoboothCamera = flipPhotoboothCamera;

function setPhotoboothFrame(frameKey, btn) {
  pbState.frame = frameKey;
  document.querySelectorAll('.pb-frame-btn').forEach(function(b) {
    var on = b === btn;
    b.classList.toggle('is-selected', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
  });

  var overlay = pbEl('pb_frame_overlay');
  if (overlay) {
    var wasHidden = overlay.hidden;
    overlay.className = 'pb-frame-overlay frame-' + frameKey;
    overlay.hidden = wasHidden;
  }
  if (pbState.capturedDataUrl) {
    renderPhotoboothComposite();
  }
}
window.setPhotoboothFrame = setPhotoboothFrame;

function togglePhotoboothSticker(emoji) {
  var idx = pbState.stickers.indexOf(emoji);
  if (idx > -1) {
    pbState.stickers.splice(idx, 1);
  } else {
    if (pbState.stickers.length >= 6) {
      pbState.stickers.shift();
    }
    pbState.stickers.push(emoji);
  }
  renderPhotoboothStickers();
  if (pbState.capturedDataUrl) {
    renderPhotoboothComposite();
  }
}
window.togglePhotoboothSticker = togglePhotoboothSticker;

function clearPhotoboothStickers() {
  pbState.stickers = [];
  renderPhotoboothStickers();
  if (pbState.capturedDataUrl) {
    renderPhotoboothComposite();
  }
}
window.clearPhotoboothStickers = clearPhotoboothStickers;

function renderPhotoboothStickers() {
  var layer = pbEl('pb_stickers_layer');
  if (layer) {
    layer.innerHTML = '';
    pbState.stickers.forEach(function(st) {
      var span = document.createElement('span');
      span.className = 'pb-sticker-stamp';
      span.textContent = st;
      layer.appendChild(span);
    });
  }
  document.querySelectorAll('.pb-sticker-chip[data-sticker]').forEach(function(chip) {
    var on = pbState.stickers.indexOf(chip.getAttribute('data-sticker')) > -1;
    chip.classList.toggle('is-selected', on);
    chip.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function updatePhotoboothCaption(val) {
  pbState.caption = val;
  var el = pbEl('pb_frame_title');
  var fallback = pbDisplayId() ? 'Lesson ' + pbDisplayId() : "Tonight's Math Work";
  if (el) el.textContent = val || fallback;
  if (pbState.capturedDataUrl) renderPhotoboothComposite();
}
window.updatePhotoboothCaption = updatePhotoboothCaption;

function snapPhotoboothPicture() {
  var video = pbEl('pb_video');
  if (!pbState.stream || !video) {
    setPhotoboothStatus(
      'Start the camera first, or tap "Upload Work" to choose a photo.',
      'Primero inicien la cámara, o toquen "Subir Foto" para elegir una foto.',
      'warn');
    return;
  }
  if (pbState.countdownTimer) return;

  var countdown = pbEl('pb_countdown');
  var snapBtn = pbEl('pb_snap_btn');
  if (snapBtn) snapBtn.disabled = true;
  setPhotoboothStatus('', '', '');

  var count = 3;
  if (countdown) {
    countdown.textContent = String(count);
    countdown.hidden = false;
  }

  pbState.countdownTimer = setInterval(function() {
    count--;
    if (count > 0) {
      if (countdown) countdown.textContent = String(count);
      return;
    }
    cancelPhotoboothCountdown();
    var flash = pbEl('pb_flash');
    if (flash) {
      flash.hidden = false;
      flash.classList.add('is-active');
      if (pbState.flashTimer) clearTimeout(pbState.flashTimer);
      pbState.flashTimer = setTimeout(function() {
        flash.classList.remove('is-active');
        flash.hidden = true;
      }, 400);
    }
    captureFrameFromVideo(video);
  }, 1000);
}
window.snapPhotoboothPicture = snapPhotoboothPicture;

function captureFrameFromVideo(video) {
  var canvas = pbEl('pb_canvas');
  if (!video || !canvas) return;

  var w = video.videoWidth;
  var h = video.videoHeight;
  // A stream that has not delivered a frame yet reports 0×0. Drawing it would
  // bake a black rectangle and call it the student's work.
  if (!w || !h) {
    setPhotoboothStatus(
      'The camera was not ready. Give it a second and tap "Take Photo" again.',
      'La cámara no estaba lista. Esperen un segundo y toquen "Tomar Foto" otra vez.',
      'warn');
    var snapBtn = pbEl('pb_snap_btn');
    if (snapBtn) snapBtn.disabled = false;
    return;
  }

  canvas.width = w;
  canvas.height = h;
  var ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // The selfie preview is mirrored, so the capture is mirrored to match what
  // the family just saw. The rear camera is not, so writing stays readable.
  if (pbState.facingMode === 'user') {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  pbState.capturedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
  stopPhotoboothStream({ keepStage: true });
  renderPhotoboothComposite();
}

function uploadPhotoboothImage(input) {
  if (!input || !input.files || !input.files[0]) return;
  var file = input.files[0];
  if (file.type && file.type.indexOf('image/') !== 0) {
    setPhotoboothStatus(
      'That file is not a photo. Choose a picture of the notebook page.',
      'Ese archivo no es una foto. Elijan una imagen de la página del cuaderno.',
      'warn');
    input.value = '';
    return;
  }
  setPhotoboothStatus('Loading your photo…', 'Cargando la foto…', 'info');

  var reader = new FileReader();
  reader.onerror = function() {
    setPhotoboothStatus(
      'That photo could not be read. Try choosing it again.',
      'No se pudo leer esa foto. Intenten elegirla de nuevo.',
      'warn');
    input.value = '';
  };
  reader.onload = function(e) {
    var img = new Image();
    img.onerror = function() {
      setPhotoboothStatus(
        'That photo could not be opened. Try a different picture.',
        'No se pudo abrir esa foto. Prueben con otra imagen.',
        'warn');
      input.value = '';
    };
    img.onload = function() {
      var canvas = pbEl('pb_canvas');
      if (!canvas) return;
      var maxDim = 1200;
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      if (!w || !h) {
        setPhotoboothStatus(
          'That photo could not be opened. Try a different picture.',
          'No se pudo abrir esa foto. Prueben con otra imagen.',
          'warn');
        input.value = '';
        return;
      }
      if (w > maxDim || h > maxDim) {
        if (w > h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      pbState.capturedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
      stopPhotoboothStream({ keepStage: true });
      renderPhotoboothComposite();
      // Without this, picking the same file twice fires no change event and
      // the second upload silently does nothing.
      input.value = '';
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}
window.uploadPhotoboothImage = uploadPhotoboothImage;

/* Canvas has no text wrapping, so anything that could overflow the frame gets
   measured and ellipsised rather than running off the edge of the photo. */
function pbFitText(ctx, text, maxWidth) {
  var t = String(text == null ? '' : text);
  if (maxWidth <= 0) return '';
  if (ctx.measureText(t).width <= maxWidth) return t;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) {
    t = t.slice(0, -1);
  }
  while (t.length > 1 && t.charAt(t.length - 1) === ' ') t = t.slice(0, -1);
  return t + '…';
}

function renderPhotoboothComposite() {
  if (!pbState.capturedDataUrl) return;
  var img = new Image();
  img.onload = function() {
    var canvas = pbEl('pb_canvas');
    if (!canvas) return;
    var w = img.naturalWidth || img.width;
    var h = img.naturalHeight || img.height;
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    var frameColor = 'var(--fm-m-unknown)';
    if (pbState.frame === 'notebook') frameColor = 'var(--fm-m-whole)';
    else if (pbState.frame === 'stars') frameColor = 'var(--fm-m-whole)';
    else if (pbState.frame === 'polaroid') frameColor = 'var(--fm-raised)';

    var borderW = Math.max(12, Math.round(w * 0.025));
    ctx.lineWidth = borderW;
    ctx.strokeStyle = frameColor;
    ctx.strokeRect(borderW / 2, borderW / 2, w - borderW, h - borderW);

    var pad = borderW + 8;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    var bannerH = Math.max(36, Math.round(h * 0.08));
    ctx.fillStyle = frameColor;
    ctx.fillRect(0, 0, w, bannerH);
    ctx.fillStyle = (pbState.frame === 'polaroid') ? '#0f172a' : '#ffffff';
    ctx.font = 'bold ' + Math.round(bannerH * 0.5) + 'px system-ui, sans-serif';
    var displayId = pbDisplayId();
    var banner = '🏆 MATH CHAMPION' + (displayId ? ' · LESSON ' + displayId.toUpperCase() : '');
    ctx.fillText(pbFitText(ctx, banner, w - pad * 2), pad, bannerH / 2);

    var footH = Math.max(44, Math.round(h * 0.1));
    var footMid = h - footH / 2;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(0, h - footH, w, footH);

    // Stickers claim the right end of the footer first; the caption is then
    // fitted to whatever is left, so the two can never overlap.
    var stickerW = 0;
    if (pbState.stickers.length) {
      var stickerSize = Math.round(footH * 0.6);
      var stickerStep = Math.round(footH * 0.72);
      ctx.font = stickerSize + 'px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'right';
      var stX = w - pad;
      for (var s = pbState.stickers.length - 1; s >= 0; s--) {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(pbState.stickers[s], stX, footMid);
        stX -= stickerStep;
      }
      ctx.textAlign = 'left';
      stickerW = pbState.stickers.length * stickerStep;
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold ' + Math.round(footH * 0.42) + 'px system-ui, sans-serif';
    var caption = pbState.caption || "Tonight's Math Work Done Together!";
    ctx.fillText(pbFitText(ctx, caption, w - pad * 2 - stickerW), pad, footMid);

    var compositeUrl = canvas.toDataURL('image/jpeg', 0.9);
    var resImg = pbEl('pb_captured_img');
    if (resImg) resImg.src = compositeUrl;
    currentWorkPhotoData = compositeUrl;
    preparePhotoboothDownload(canvas, compositeUrl);
    renderPhotoboothStage('captured');
    setPhotoboothStatus(
      'Looking good! Download it, print it, or add it to your optional reflection.',
      '¡Se ve muy bien! Descárguenla, imprímanla o agréguenla a la reflexión opcional.',
      'ok');
  };
  img.onerror = function() {
    setPhotoboothStatus(
      'That photo could not be opened. Try taking or choosing it again.',
      'No se pudo abrir esa foto. Intenten tomarla o elegirla de nuevo.',
      'warn');
  };
  img.src = pbState.capturedDataUrl;
}

function retakePhotobooth() {
  pbState.exportRequestId++;
  if (pbState.downloadUrl) URL.revokeObjectURL(pbState.downloadUrl);
  pbState.downloadUrl = '';
  var downloadLink = pbEl('pb_download_link');
  if (downloadLink) downloadLink.removeAttribute('href');
  pbState.capturedDataUrl = '';
  currentWorkPhotoData = '';
  var resImg = pbEl('pb_captured_img');
  if (resImg) resImg.removeAttribute('src');
  var attachBtn = pbEl('pb_attach_btn');
  if (attachBtn) {
    attachBtn.innerHTML = '📎 <span class="lang-en">Add to optional reflection</span><span class="lang-es" lang="es">Añadir a la reflexión opcional</span>';
    attachBtn.disabled = false;
  }
  setPhotoboothStatus('', '', '');
  renderPhotoboothStage('idle');
  startPhotoboothCamera();
}
window.retakePhotobooth = retakePhotobooth;

// Prepare the file before the tap. A synthetic click inside toBlob's async
// callback loses the browser's user gesture and is blocked by some webviews.
function preparePhotoboothDownload(canvas, fallbackUrl) {
  var link = pbEl('pb_download_link');
  if (!link) return;
  var requestId = ++pbState.exportRequestId;
  if (pbState.downloadUrl) URL.revokeObjectURL(pbState.downloadUrl);
  pbState.downloadUrl = '';
  link.href = fallbackUrl;
  link.download = 'Math-Work-Photobooth-' + (window.LESSON_ID || 'night') + '.jpg';
  if (canvas.toBlob && URL.createObjectURL) {
    canvas.toBlob(function(blob) {
      if (!blob || requestId !== pbState.exportRequestId) return;
      pbState.downloadUrl = URL.createObjectURL(blob);
      link.href = pbState.downloadUrl;
    }, 'image/jpeg', 0.92);
  }
}

function downloadPhotoboothPhoto() {
  var link = pbEl('pb_download_link');
  if (link && link.getAttribute('href')) link.click();
}
window.downloadPhotoboothPhoto = downloadPhotoboothPhoto;

function printPhotoboothPhoto() {
  var canvas = pbEl('pb_canvas');
  if (!canvas || !pbState.capturedDataUrl) {
    setPhotoboothStatus(
      'Take or upload a photo first, then print it.',
      'Primero tomen o suban una foto, y luego imprímanla.',
      'warn');
    return;
  }

  // The print sheet is built now and hung directly off <body>. Built in place
  // it would sit inside the tab panel, where "print only this" can only be
  // expressed as visibility:hidden — which leaves every other stop of the
  // homework occupying blank pages behind the photo.
  var existing = pbEl('pb_print_portal');
  if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

  var sec = pbSection();
  var lessonLine = sec ? (sec.getAttribute('data-pb-lesson-line') || '') : '';

  var portal = document.createElement('div');
  portal.id = 'pb_print_portal';
  portal.className = 'pb-print-portal';
  portal.setAttribute('aria-hidden', 'true');

  var inner = document.createElement('div');
  inner.className = 'pb-print-inner';

  var title = document.createElement('h2');
  title.className = 'pb-print-title';
  title.textContent = 'EduWonderLab Family Math Champion · Grade 6';

  var meta = document.createElement('p');
  meta.className = 'pb-print-meta';
  meta.textContent = lessonLine;

  var wrap = document.createElement('div');
  wrap.className = 'pb-print-img-wrap';
  var photo = document.createElement('img');
  photo.className = 'pb-print-img';
  photo.alt = 'Student math work printout';
  wrap.appendChild(photo);

  var cap = document.createElement('p');
  cap.className = 'pb-print-caption';
  cap.textContent = pbState.caption || 'Student Math Notebook & Family Verification';

  var foot = document.createElement('div');
  foot.className = 'pb-print-footer';
  var footLeft = document.createElement('span');
  footLeft.textContent = 'Verified Family Practice · eduwonderlab.com';
  var footRight = document.createElement('span');
  footRight.textContent = new Date().toLocaleDateString();
  foot.appendChild(footLeft);
  foot.appendChild(footRight);

  inner.appendChild(title);
  if (lessonLine) inner.appendChild(meta);
  inner.appendChild(wrap);
  inner.appendChild(cap);
  inner.appendChild(foot);
  portal.appendChild(inner);
  document.body.appendChild(portal);

  var printed = false;
  var go = function() {
    if (printed) return;
    printed = true;
    document.body.classList.add('print-photobooth-only');
    try { window.print(); } catch(e) {}
    setTimeout(function() {
      document.body.classList.remove('print-photobooth-only');
      if (portal.parentNode) portal.parentNode.removeChild(portal);
    }, 600);
  };

  // window.print() is synchronous: fire it before the data: URL has decoded
  // and the sheet prints with an empty box where the photo should be.
  photo.onload = go;
  photo.onerror = go;
  photo.src = canvas.toDataURL('image/jpeg', 0.92);
  setTimeout(go, 2000);
}
window.printPhotoboothPhoto = printPhotoboothPhoto;

function attachPhotoboothToSignoff() {
  if (!currentWorkPhotoData) {
    setPhotoboothStatus(
      'Take or upload a photo first, then add it to the optional reflection.',
      'Primero tomen o suban una foto, y luego agréguenla a la reflexión opcional.',
      'warn');
    return;
  }
  var previewImg = pbEl('work_photo_preview');
  var previewWrap = pbEl('work_photo_preview_wrap');
  var extrasMore = document.getElementById('homework_extras_more');
  if (extrasMore) extrasMore.open = true;
  if (previewImg) previewImg.src = currentWorkPhotoData;
  if (previewWrap) previewWrap.hidden = false;

  var attachBtn = pbEl('pb_attach_btn');
  if (attachBtn) {
    attachBtn.innerHTML = '✅ <span class="lang-en">Attached!</span><span class="lang-es" lang="es">¡Adjuntado!</span>';
  }
  var certPhoto = pbEl('display_family_photo');
  var certPhotoBox = pbEl('display_family_photo_box');
  if (certPhoto) certPhoto.src = currentWorkPhotoData;
  if (certPhotoBox) certPhotoBox.hidden = false;

  setTimeout(function() {
    switchHomeworkTab('done');
    var formEl = pbEl('signoff_form_wrapper');
    if (formEl) {
      editParentSignoff();
      formEl.scrollIntoView({ behavior: 'smooth' });
    }
  }, 600);
}
window.attachPhotoboothToSignoff = attachPhotoboothToSignoff;

// Leaving the page with a live camera leaves the indicator light on. Hiding
// the tab (backgrounding the browser on a phone) counts as leaving.
window.addEventListener('pagehide', function() { stopPhotoboothStream({ keepStage: true }); });
document.addEventListener('visibilitychange', function() {
  if (document.hidden) stopPhotoboothStream({ keepStage: true });
});

/* ── Family Conversation Card: EN / ES, follows the page language until the family picks ── */
(function () {
  function initFamilyTalk() {
    var card = document.querySelector('[data-family-talk]');
    if (!card) return;
    var picked = false;
    function show(lang) {
      card.querySelectorAll('[data-pane]').forEach(function (pane) { pane.hidden = pane.dataset.pane !== lang; });
      card.querySelectorAll('[data-ft-lang]').forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.dataset.ftLang === lang));
      });
    }
    function pageLang() { return document.body.classList.contains('lang-mode-es') ? 'es' : 'en'; }
    card.querySelectorAll('[data-ft-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () { picked = true; show(btn.dataset.ftLang); });
    });
    new MutationObserver(function () { if (!picked) show(pageLang()); })
      .observe(document.body, { attributes: true, attributeFilter: ['class'] });
    show(pageLang());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initFamilyTalk);
  else initFamilyTalk();
})();


window.addEventListener("beforeprint", function () {
  document.querySelectorAll(".matching-pairs").forEach(function (pairs) {
    var select = pairs.querySelector("select");
    if (!select || pairs.parentNode.querySelector(".hw-print-choices")) return;
    var texts = Array.prototype.filter.call(select.options, function (o) { return o.value; })
      .map(function (o) { return o.textContent.trim(); });
    if (!texts.length) return;
    var list = document.createElement("ol");
    list.className = "hw-print-choices";
    texts.forEach(function (t) {
      var li = document.createElement("li");
      li.textContent = t;
      list.appendChild(li);
    });
    pairs.insertAdjacentElement("afterend", list);
  });
});
window.addEventListener("afterprint", function () {
  document.querySelectorAll(".hw-print-choices").forEach(function (n) { n.remove(); });
});


(function () {
  var OWN = /(^|\s)print-(answer-sheet|domino-sheet|refrigerator-sheet|problems-only)(\s|$)/;
  window.addEventListener("beforeprint", function () {
    if (!OWN.test(document.body.className)) document.body.classList.add("fm-print-plan");
  });
  window.addEventListener("afterprint", function () { document.body.classList.remove("fm-print-plan"); });
  document.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest("[data-print-plan]")) window.print();
  });
})();


/* Helper: smooth scroll to element accounting for sticky rail and display:contents */
function scrollStudioTo(el) {
  if (!el) return;
  var node = el;
  while (node && window.getComputedStyle(node).display === 'contents') {
    node = node.firstElementChild;
  }
  if (!node) node = el;
  var det = node.closest('details');
  if (det && !det.open) det.open = true;
  var rect = node.getBoundingClientRect();
  var targetY = window.pageYOffset + rect.top - 24;
  window.scrollTo({
    top: Math.max(0, targetY),
    behavior: 'smooth'
  });
  node.classList.remove('hw-nav-target');
  void node.offsetWidth;
  node.classList.add('hw-nav-target');
  setTimeout(function () { node.classList.remove('hw-nav-target'); }, 1400);
}

/* Studio stepper: show ONE problem at a time per .problems-container, with
   numbered dots and Back/Next. Purely a view over the existing problem
   sections — answering, checking and saving are handled by the page as before. */
function initStudioStepper() {
  var containers = document.querySelectorAll('.problems-container');
  containers.forEach(function (box) {
    if (box.dataset.stepped) return;
    var items = Array.prototype.slice.call(box.querySelectorAll(':scope > .problem-section'));
    if (items.length < 2) return;
    box.dataset.stepped = '1';
    box.classList.add('hw-stepped');
    var idx = 0;
    var bar = document.createElement('div');
    bar.className = 'hw-stepper-bar';
    var dots = document.createElement('div');
    dots.className = 'hw-stepper-dots';
    dots.setAttribute('role', 'group');
    var nav = document.createElement('div');
    nav.className = 'hw-stepper-nav';
    var back = document.createElement('button');
    back.type = 'button';
    back.innerHTML = '← <span class="lang-en">Back</span><span class="lang-es" lang="es">Atrás</span>';
    var next = document.createElement('button');
    next.type = 'button';
    next.innerHTML = '<span class="lang-en">Next</span><span class="lang-es" lang="es">Siguiente</span> →';
    /* Dots go back to any problem; the one button moves forward. Two Back/Next pairs on a step read as a loop. */
    nav.appendChild(next);
    var dotEls = items.map(function (_, i) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'hw-stepper-dot';
      d.innerHTML = '<span class="hw-sr-only"><span class="lang-en">Problem </span><span class="lang-es" lang="es">Problema </span></span>' + (i + 1);
      d.addEventListener('click', function () { show(i); });
      dots.appendChild(d);
      return d;
    });
    bar.appendChild(dots);
    bar.appendChild(nav);
    box.parentNode.insertBefore(bar, box);
    /* Today's mission shows three problems and the rest stay hidden: the stepper counts and steps
       over the ones that are on screen, so the dots always match the goal a family reads. */
    var shown = function () { return items.filter(function (it) { return !it.hidden; }); };
    function paint() {
      var visible = shown();
      if (items[idx] && items[idx].hidden && visible.length) idx = items.indexOf(visible[0]);
      var pos = visible.indexOf(items[idx]);
      items.forEach(function (it, i) {
        it.classList.toggle('is-step-current', i === idx);
        var done = it.classList.contains('correct') || it.classList.contains('reviewed');
        dotEls[i].hidden = it.hidden;
        dotEls[i].textContent = '';
        dotEls[i].innerHTML = '<span class="hw-sr-only"><span class="lang-en">Problem </span><span class="lang-es" lang="es">Problema </span></span>' + (it.getAttribute('data-role') || (visible.indexOf(it) + 1));
        dotEls[i].classList.toggle('is-done', done);
        dotEls[i].classList.toggle('is-current', i === idx);
        dotEls[i].setAttribute('aria-current', i === idx ? 'step' : 'false');
      });
      back.disabled = pos <= 0;
      next.disabled = pos >= visible.length - 1;

      // Keep rail sub-buttons in sync with stepper index
      var checkRail = document.getElementById('hw_sub_check');
      if (checkRail) {
        var subBtns = checkRail.querySelectorAll('.hw-sub-btn:not(.hw-sub-extra-btn)');
        subBtns.forEach(function (b, bIdx) {
          var active = bIdx === idx;
          b.classList.toggle('is-active', active);
          b.hidden = !!(items[bIdx] && items[bIdx].hidden);
          if (active) b.setAttribute('aria-current', 'step');
          else b.removeAttribute('aria-current');
        });
      }
    }
    function show(i) { idx = Math.max(0, Math.min(items.length - 1, i)); paint(); }
    function step(delta) {
      var visible = shown();
      var target = visible[visible.indexOf(items[idx]) + delta];
      if (target) show(items.indexOf(target));
    }
    back.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    var mo = new MutationObserver(paint);
    items.forEach(function (it) { mo.observe(it, { attributes: true, attributeFilter: ['class', 'hidden'] }); });
    window.__hwStepperPaints = (window.__hwStepperPaints || []).concat([paint]);
    show(0);
  });
}

/* A vocabulary term is a <button>, an atomic inline box, so the browser may
   break the line between it and the punctuation after it ("per hundred" then
   "; scale the..." starting the next line). Keep the first punctuation
   character with its term. */
function glueTermPunctuation() {
  document.querySelectorAll('.obj-term').forEach(function (btn) {
    var next = btn.nextSibling;
    if (!next || next.nodeType !== 3 || !/^[;:,.!?)]/.test(next.nodeValue)) return;
    if (btn.parentNode.classList && btn.parentNode.classList.contains('obj-term-glue')) return;
    var tail = next.splitText(1);
    var glue = document.createElement('span');
    glue.className = 'obj-term-glue';
    glue.style.whiteSpace = 'nowrap';
    btn.parentNode.insertBefore(glue, btn);
    glue.appendChild(btn);
    glue.appendChild(next);
    void tail;
  });
}


/* Install tab scrolling: clicking any tab button smoothly scrolls to the top of that panel */
function installStudioTabScroll() {
  if (window.__studioTabScrollInstalled) return;
  window.__studioTabScrollInstalled = true;

  document.querySelectorAll('.homework-tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tabId = btn.dataset.tab;
      window.requestAnimationFrame(function () {
        var panel = document.getElementById('hw_panel_' + tabId);
        if (panel) scrollStudioTo(panel);
      });
    });
  });

  // Also enhance any in-page buttons that switch stops (e.g. .tab-flow-nav "Continue")
  var origSwitchHomeworkTab = window.switchHomeworkTab;
  if (typeof origSwitchHomeworkTab === 'function') {
    window.switchHomeworkTab = function (tabId, opts) {
      origSwitchHomeworkTab(tabId);
      if (window.hwTabsBooted && (!opts || !opts.preventScroll)) {
        window.requestAnimationFrame(function () {
          var panel = document.getElementById('hw_panel_' + tabId);
          if (panel) scrollStudioTo(panel);
        });
      }
    };
  }
}


function initHomeworkImageZoom() {
  if (window.__hwImageZoomInitialized) return;
  window.__hwImageZoomInitialized = true;

  var dlg = document.getElementById('hw_image_lightbox');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'hw_image_lightbox';
    dlg.className = 'hw-lightbox-dialog';
    dlg.dataset.ariaEn = 'Enlarged view';
    dlg.dataset.ariaEs = 'Vista ampliada';
    dlg.setAttribute('aria-label', document.documentElement.lang === 'es' ? dlg.dataset.ariaEs : dlg.dataset.ariaEn);
    dlg.innerHTML = '<div class="hw-lightbox-inner">' +
      '<button type="button" class="hw-lightbox-close" data-aria-en="Close" data-aria-es="Cerrar" aria-label="' + (document.documentElement.lang === 'es' ? 'Cerrar' : 'Close') + '"><span aria-hidden="true">✕</span> <span class="lang-en">Close</span><span class="lang-es" lang="es">Cerrar</span></button>' +
      '<div class="hw-lightbox-stage"></div>' +
      '</div>';
    document.body.appendChild(dlg);

    dlg.addEventListener('click', function (e) {
      if (e.target === dlg || e.target.closest('.hw-lightbox-close') || e.target.closest('.hw-lightbox-stage')) {
        closeLightbox();
      }
    });

    dlg.addEventListener('close', function () {
      document.body.classList.remove('hw-lightbox-open');
      var stage = dlg.querySelector('.hw-lightbox-stage');
      if (stage) stage.replaceChildren();
      if (window.__hwLightboxOpener && window.__hwLightboxOpener.focus) {
        try { window.__hwLightboxOpener.focus(); } catch (_) {}
      }
      window.__hwLightboxOpener = null;
    });

    document.addEventListener('keydown', function (e) {
      if (dlg.open && e.key === 'Escape') {
        closeLightbox();
      }
    });
  }

  function closeLightbox() {
    if (!dlg) return;
    if (typeof dlg.close === 'function') {
      if (dlg.open) dlg.close();
    } else {
      dlg.removeAttribute('open');
      dlg.hidden = true;
      document.body.classList.remove('hw-lightbox-open');
      var stage = dlg.querySelector('.hw-lightbox-stage');
      if (stage) stage.replaceChildren();
      if (window.__hwLightboxOpener && window.__hwLightboxOpener.focus) {
        try { window.__hwLightboxOpener.focus(); } catch (_) {}
      }
      window.__hwLightboxOpener = null;
    }
  }

  function openLightbox(node, opener) {
    if (!node || !dlg) return;
    window.__hwLightboxOpener = opener || node;
    var stage = dlg.querySelector('.hw-lightbox-stage');
    stage.replaceChildren();

    if (node.tagName === 'IMG') {
      var img = document.createElement('img');
      img.src = node.currentSrc || node.src;
      img.alt = node.alt || '';
      img.className = 'hw-lightbox-img';
      stage.appendChild(img);
    } else if (node.tagName === 'svg' || node.namespaceURI === 'http://www.w3.org/2000/svg') {
      var copy = node.cloneNode(true);
      copy.removeAttribute('id');
      copy.removeAttribute('width');
      copy.removeAttribute('height');
      copy.classList.remove('is-zoomable');
      copy.classList.add('hw-lightbox-svg');
      stage.appendChild(copy);
    }
    document.body.classList.add('hw-lightbox-open');
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.hidden = false;
      dlg.setAttribute('open', '');
    }
    setTimeout(function () {
      var closeBtn = dlg.querySelector('.hw-lightbox-close');
      if (closeBtn && closeBtn.focus) {
        try { closeBtn.focus(); } catch (_) {}
      }
    }, 0);
  }

  window.openHomeworkLightbox = openLightbox;

  function wireElement(el) {
    if (!el || el.dataset.zoomable === '1') return;
    if (el.closest('.hw-lightbox-dialog, [data-no-zoom], .annotator, button, a, label, input, textarea')) return;

    if (el.tagName === 'IMG') {
      var w = el.naturalWidth || el.width || parseInt(el.getAttribute('width') || '0', 10);
      var h = el.naturalHeight || el.height || parseInt(el.getAttribute('height') || '0', 10);
      if (w > 0 && w < 48 && h > 0 && h < 48) return;
    }

    el.dataset.zoomable = '1';
    el.classList.add('is-zoomable');
    // A decorative drawing (aria-hidden) still zooms on a tap but is never a focusable button.
    var decorative = !!el.closest('[aria-hidden="true"]');
    if (!decorative && !el.getAttribute('tabindex')) el.setAttribute('tabindex', '0');
    if (!decorative && !el.getAttribute('role')) el.setAttribute('role', 'button');
    if (!decorative && !el.getAttribute('title')) {
      el.dataset.titleEn = 'Click to enlarge';
      el.dataset.titleEs = 'Clic para ampliar';
      el.setAttribute('title', document.documentElement.lang === 'es' ? el.dataset.titleEs : el.dataset.titleEn);
    }

    el.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      openLightbox(el, el);
    });

    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        openLightbox(el, el);
      }
    });
  }

  function scanAndWire(root) {
    var scope = root || document;
    var imgs = scope.querySelectorAll('.vocab-thumb, .problem-visual-img, .problem-visual-wrap img, .vq-img, .obj-popup-img, #display_family_photo, #work_photo_preview, #pb_captured_img, .concept-visual-wrap img');
    imgs.forEach(wireElement);

    var svgs = scope.querySelectorAll('.concept-visual-wrap svg, svg.concept-svg, svg.hw-model-svg, svg.hw-mini-model-svg, .hw-colearn-svg-stage svg, .concept-fallback-visual svg, svg.cf-tag, svg.cf-line');
    svgs.forEach(wireElement);

    var zoomBtns = scope.querySelectorAll('.concept-zoom-btn');
    zoomBtns.forEach(function (btn) {
      if (btn.dataset.wired) return;
      btn.dataset.wired = '1';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var wrap = btn.closest('.concept-visual-wrap');
        var target = wrap && (wrap.querySelector('svg') || wrap.querySelector('img'));
        if (target) openLightbox(target, btn);
      });
    });
  }

  scanAndWire(document);

  var Observer = (typeof window !== 'undefined' && window.MutationObserver) || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
  if (Observer) {
    var mo = new Observer(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) {
            scanAndWire(node);
          }
        });
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }
}

function bootStudioSkin() {
  initStudioStepper();
  glueTermPunctuation();
  installStudioTabScroll();
  initHomeworkImageZoom();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootStudioSkin);
} else {
  bootStudioSkin();
}


let hwGameRound = 0;
let hwGameScore = 0;
let hwGameRounds = [];
let hwGameSelectedCard = null;

function initHomeworkGame() {
  const mc = document.querySelector('.hw-game-mc[data-rounds]');
  if (mc && !mc.dataset.initialized) {
    mc.dataset.initialized = '1';
    try { hwGameRounds = JSON.parse(mc.dataset.rounds || '[]'); } catch(e) { hwGameRounds = []; }
    hwGameRound = 0; hwGameScore = 0;
    hwGameShowRound();
  }
}

function hwGameShowRound() {
  const qEl = document.getElementById('hw_game_question');
  const cEl = document.getElementById('hw_game_choices');
  const sEl = document.getElementById('hw_game_score');
  const fEl = document.getElementById('hw_game_feedback');
  const rBtn = document.getElementById('hw_game_restart');
  if (!qEl || !cEl || !hwGameRounds.length) return;
  if (hwGameRound >= hwGameRounds.length) {
    qEl.textContent = '';
    cEl.innerHTML = '';
    if (sEl) sEl.innerHTML = '<span class="lang-en">Score: ' + hwGameScore + '/' + hwGameRounds.length + '</span><span class="lang-es" lang="es">Puntaje: ' + hwGameScore + '/' + hwGameRounds.length + '</span>';
    if (fEl) {
      fEl.innerHTML = hwGameScore === hwGameRounds.length
        ? '<span class="lang-en">🎉 Perfect!</span><span class="lang-es" lang="es">🎉 ¡Perfecto!</span>' : '<span class="lang-en">Nice work!</span><span class="lang-es" lang="es">¡Buen trabajo!</span>';
      fEl.className = 'hw-game-feedback success';
    }
    if (rBtn) rBtn.hidden = false;
    if (typeof triggerCelebration === 'function') triggerCelebration();
    return;
  }
  const round = hwGameRounds[hwGameRound];
  if (sEl) sEl.innerHTML = '<span class="lang-en">Round ' + (hwGameRound + 1) + '</span><span class="lang-es" lang="es">Ronda ' + (hwGameRound + 1) + '</span>';
  qEl.textContent = round.q || '';
  cEl.innerHTML = '';
  if (fEl) { fEl.textContent = round.hint ? '💡 ' + round.hint : ''; fEl.className = 'hw-game-feedback'; }
  (round.choices || []).forEach((ch, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hw-game-choice-btn';
    btn.textContent = ch.text || ch;
    btn.onclick = function() {
      const ok = ch.isCorrect || (round.correct === idx);
      if (ok) { hwGameScore++; btn.classList.add('correct'); }
      else btn.classList.add('incorrect');
      setTimeout(function() { hwGameRound++; hwGameShowRound(); }, 600);
    };
    cEl.appendChild(btn);
  });
}

document.getElementById('hw_game_restart')?.addEventListener('click', function() {
  hwGameRound = 0; hwGameScore = 0;
  const mc = document.querySelector('.hw-game-mc[data-rounds]');
  if (mc) mc.dataset.initialized = '';
  this.hidden = true;
  initHomeworkGame();
});

function hwGameDragStart(ev) {
  ev.dataTransfer.setData('text/plain', ev.target.id);
  hwGameSelectedCard = ev.target;
}
function hwGameAllowDrop(ev) { ev.preventDefault(); }
function hwGameDrop(ev, bucket) {
  ev.preventDefault();
  const id = ev.dataTransfer.getData('text/plain');
  let card = document.getElementById(id);
  if (!card && hwGameSelectedCard) card = hwGameSelectedCard;
  if (!card) return;
  let target = ev.currentTarget;
  if (target.classList.contains('hw-game-bucket-slots') || target.id === 'hw_game_pile') {
    target.appendChild(card);
  } else if (bucket) {
    const slots = document.getElementById('bucket_' + bucket);
    if (slots) slots.appendChild(card);
  } else {
    document.getElementById('hw_game_pile')?.appendChild(card);
  }
  hwGameSelectedCard = null;
}
function hwGameTapCard(card) {
  if (hwGameSelectedCard === card) { card.style.outline = ''; hwGameSelectedCard = null; return; }
  if (hwGameSelectedCard) hwGameSelectedCard.style.outline = '';
  hwGameSelectedCard = card;
  card.style.outline = '3px solid var(--teal)';
}
document.querySelectorAll('.hw-game-bucket, #hw_game_pile').forEach(function(zone) {
  zone.addEventListener('click', function() {
    if (!hwGameSelectedCard) return;
    if (zone.classList.contains('hw-game-bucket')) {
      const slots = zone.querySelector('.hw-game-bucket-slots');
      if (slots) slots.appendChild(hwGameSelectedCard);
    } else zone.appendChild(hwGameSelectedCard);
    hwGameSelectedCard.style.outline = '';
    hwGameSelectedCard = null;
  });
});
function hwGameCheckSort() {
  const fEl = document.getElementById('hw_game_feedback');
  let ok = true;
  document.querySelectorAll('.hw-game-card').forEach(function(card) {
    const parent = card.closest('.hw-game-bucket-slots');
    const bucket = parent ? parent.id.replace('bucket_', '') : '';
    if (bucket !== card.dataset.bucket) ok = false;
  });
  if (fEl) {
    fEl.textContent = ok ? '🎉 All sorted! / ¡Todo clasificado!' : 'Try again — some cards are in the wrong bucket. / Intenten otra vez.';
    fEl.className = 'hw-game-feedback ' + (ok ? 'success' : 'error');
  }
  if (ok && typeof triggerCelebration === 'function') triggerCelebration();
}


/* Voice: read-aloud for every stop, plus hooks for voice entry into answer boxes. */
var hwVoice = (function () {
  var LISTEN_EXCLUDE = 'button, summary, label, h1, h2, h3, h4, option, select, [aria-hidden="true"], [hidden], [data-no-listen], .problem-section, .hw-answer-key, .hw-answer-sheet, .hw-domino-sheet, .vocab-card, .vocab-container, .feedback, .feedback-box, .explanation-box, .obj-popup-backdrop, .cga-feedback, .hw-listen-bar, .homework-tab-bar';
  var MIN_WORDS = 5;
  var PREFS = { en: ['en-us', 'en-gb', 'en'], es: ['es-us', 'es-mx', 'es-419', 'es-es', 'es'] };
  var token = 0;
  var active = null;
  var reading = null;

  function supported() {
    return 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  }

  function mode() {
    var c = document.body.classList;
    if (c.contains('lang-mode-es')) return 'es';
    if (c.contains('lang-mode-en')) return 'en';
    return 'both';
  }

  function voiceList() {
    try { return window.speechSynthesis.getVoices() || []; } catch (e) { return []; }
  }

  /* A voice installed for the language, local ones first. Null lets the browser fall back on utter.lang. */
  function pick(lang) {
    var list = voiceList();
    var prefs = PREFS[lang] || [];
    for (var p = 0; p < prefs.length; p++) {
      var hits = list.filter(function (v) {
        var l = String(v.lang || '').replace('_', '-').toLowerCase();
        return l === prefs[p] || l.indexOf(prefs[p] + '-') === 0;
      });
      if (hits.length) {
        var local = hits.filter(function (v) { return v.localService; });
        return (local.length ? local : hits)[0];
      }
    }
    return null;
  }

  var TAG = { en: 'en-US', es: 'es-US' };
  var FRAC_EN = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 7: ['seventh', 'sevenths'], 8: ['eighth', 'eighths'], 9: ['ninth', 'ninths'], 10: ['tenth', 'tenths'], 100: ['hundredth', 'hundredths'] };
  var FRAC_ES = { 2: ['medio', 'medios'], 3: ['tercio', 'tercios'], 4: ['cuarto', 'cuartos'], 5: ['quinto', 'quintos'], 6: ['sexto', 'sextos'], 7: ['séptimo', 'séptimos'], 8: ['octavo', 'octavos'], 9: ['noveno', 'novenos'], 10: ['décimo', 'décimos'], 100: ['centésimo', 'centésimos'] };
  var NUM_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  var NUM_ES = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
  var SYM = {
    en: { '×': ' times ', '÷': ' divided by ', '−': ' minus ', '–': ' to ', '+': ' plus ', '=': ' equals ', '≠': ' does not equal ', '≈': ' is about ', '≤': ' is less than or equal to ', '≥': ' is greater than or equal to ', '<': ' is less than ', '>': ' is greater than ', '%': ' percent', '°': ' degrees' },
    es: { '×': ' por ', '÷': ' dividido entre ', '−': ' menos ', '–': ' a ', '+': ' más ', '=': ' es igual a ', '≠': ' no es igual a ', '≈': ' es aproximadamente ', '≤': ' es menor o igual que ', '≥': ' es mayor o igual que ', '<': ' es menor que ', '>': ' es mayor que ', '%': ' por ciento', '°': ' grados' }
  };

  /* Make the page's math say what a teacher would say. A "3/4" read raw is often a date. */
  function prepare(text, lang) {
    var s = String(text || '').replace(/[\p{Extended_Pictographic}️‍]/gu, ' ');
    var es = lang === 'es';
    s = s.replace(/(\d+)\s*\/\s*(\d+)/g, function (m, a, b) {
      var n = parseInt(a, 10), d = parseInt(b, 10);
      var words = (es ? FRAC_ES : FRAC_EN)[d];
      if (!words || n < 1 || n > 9) return a + (es ? ' sobre ' : ' over ') + b;
      return (es ? NUM_ES : NUM_EN)[n] + ' ' + words[n === 1 ? 0 : 1];
    });
    var table = SYM[lang] || SYM.en;
    s = s.replace(/[×÷−–+=≠≈≤≥<>%°]/g, function (c) { return table[c] || c; });
    return s.replace(/\s+/g, ' ').trim();
  }

  /* Short utterances: some engines stop a long one after a few seconds. */
  function chunks(text) {
    var parts = text.match(/[^.!?¿¡]+[.!?]*\s*/g) || [text];
    var out = [], cur = '';
    parts.forEach(function (p) {
      if (cur && (cur + p).length > 180) { out.push(cur.trim()); cur = ''; }
      cur += p;
    });
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function rate() {
    try { if (typeof vocabSpeechRate === 'number') return vocabSpeechRate; } catch (e) {}
    return 0.9;
  }

  function mark(el, on) {
    if (el) el.classList.toggle('is-reading', on);
  }

  function stop() {
    token++;
    if (supported()) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    if (active) { active.setAttribute('aria-pressed', 'false'); active.classList.remove('is-speaking'); active = null; }
    if (reading) { mark(reading, false); reading = null; }
  }

  /* items: [{text, lang, el?}] spoken in order. Returns false when speech is unavailable. */
  function run(items, button) {
    if (!supported()) return false;
    stop();
    var mine = token;
    if (button) { active = button; button.setAttribute('aria-pressed', 'true'); button.classList.add('is-speaking'); }
    var queue = [];
    items.forEach(function (it) {
      var text = prepare(it.text, it.lang);
      if (!text) return;
      chunks(text).forEach(function (c, i, all) {
        queue.push({ text: c, lang: it.lang, el: it.el, last: i === all.length - 1 });
      });
    });
    function next() {
      if (mine !== token) return;
      var q = queue.shift();
      if (!q) { stop(); return; }
      if (q.el && q.el !== reading) {
        mark(reading, false);
        reading = q.el;
        mark(reading, true);
        try { reading.scrollIntoView({ block: 'nearest' }); } catch (e) {}
      }
      var u = new window.SpeechSynthesisUtterance(q.text);
      u.lang = TAG[q.lang] || q.lang;
      var v = pick(q.lang);
      if (v) { u.voice = v; u.lang = v.lang || u.lang; }
      u.rate = rate();
      u.onend = next;
      u.onerror = next;
      window.speechSynthesis.speak(u);
    }
    next();
    return true;
  }

  /* One sentence in English and/or Spanish, following the language the family is reading. */
  function speak(en, es, opts) {
    var m = mode();
    var items = [];
    var single = opts && opts.single;
    if (m === 'es' && es) items.push({ text: es, lang: 'es' });
    else if (m === 'en' || single || !es || es === en) items.push({ text: en || es, lang: en ? 'en' : 'es' });
    else { items.push({ text: en, lang: 'en' }); items.push({ text: es, lang: 'es' }); }
    return run(items, opts && opts.button);
  }

  function plainText(el) {
    var clone = el.cloneNode(true);
    clone.querySelectorAll('.hw-listen, .btn-read-aloud, .btn-listen-prob, .btn-listen-concept, svg, script, style, .lang-label').forEach(function (n) { n.remove(); });
    /* Chips and list items sit side by side with no space between them in the markup. */
    clone.querySelectorAll('*').forEach(function (n) { n.after(' '); });
    return clone.textContent.replace(/\s+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
  }

  function words(t) { return t ? t.split(' ').length : 0; }

  function skipped(el) {
    if (el.closest(LISTEN_EXCLUDE)) return true;
    var d = el.closest('details:not([open])');
    return !!d;
  }

  function isEs(el) { return el.classList.contains('lang-es') || el.getAttribute('lang') === 'es'; }

  /* The element to highlight: the block itself, or the paragraph around a pair of spans. */
  function hostOf(el) {
    return el.tagName === 'SPAN' && el.parentElement ? el.parentElement : el;
  }

  /* Every instruction block of a stop, in page order: [{enEl, esEl, en, es}]. A block is a
     language pair: an element marked lang-en and the Spanish sibling that follows it. */
  function collect(panel) {
    var out = [];
    panel.querySelectorAll('.lang-en').forEach(function (en) {
      if (en.parentElement && en.parentElement.closest('.lang-en')) return;
      if (skipped(en)) return;
      var es = en.nextElementSibling;
      if (es && !isEs(es)) es = null;
      var enText = plainText(en);
      var esText = es ? plainText(es) : '';
      if (words(enText) < MIN_WORDS) return;
      out.push({ enEl: hostOf(en), esEl: es ? hostOf(es) : hostOf(en), en: enText, es: esText });
    });
    return out;
  }

  function readPanel(panel, button) {
    var m = mode();
    var items = [];
    collect(panel).forEach(function (b) {
      if (m !== 'es' && b.en) items.push({ text: b.en, lang: 'en', el: b.enEl });
      if (m !== 'en' && b.es) items.push({ text: b.es, lang: 'es', el: b.esEl });
      else if (m === 'es' && b.en) items.push({ text: b.en, lang: 'en', el: b.enEl });
    });
    return run(items, button);
  }

  return { supported: supported, pick: pick, prepare: prepare, speak: speak, run: run, stop: stop, collect: collect, readPanel: readPanel, mode: mode };
})();
window.hwVoice = hwVoice;

/* A Listen button that carries its own text: data-speak-en / data-speak-es. */
document.addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('[data-speak-en]') : null;
  if (!b) return;
  if (b.classList.contains('is-speaking')) { hwVoice.stop(); return; }
  hwVoice.speak(b.getAttribute('data-speak-en'), b.getAttribute('data-speak-es'), { button: b });
});

/* One "Read this stop aloud" control at the top of every stop. */
function hwVoiceInstallBars() {
  if (!hwVoice.supported()) { document.body.classList.add('no-speech'); return; }
  document.querySelectorAll('[data-tab-panel]').forEach(function (panel) {
    if (panel.querySelector('.hw-listen-bar')) return;
    var bar = document.createElement('div');
    bar.className = 'hw-listen-bar';
    bar.setAttribute('data-no-vocab', '');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-read-aloud hw-listen hw-listen-stop';
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = '<span aria-hidden="true">🔊</span> <span class="lang-en">Read this stop aloud</span><span class="lang-es" lang="es">Leer esta etapa en voz alta</span>';
    btn.addEventListener('click', function () {
      if (btn.classList.contains('is-speaking')) { hwVoice.stop(); return; }
      hwVoice.readPanel(panel, btn);
    });
    bar.appendChild(btn);
    var title = panel.querySelector('h2.section-title');
    if (title && title.parentElement === panel) title.insertAdjacentElement('afterend', bar);
    else panel.insertBefore(bar, panel.firstChild);
  });
}

/* Answer boxes a speech-to-text layer may fill. */
var hwVoiceSpoken = null;

function hwVoiceKind(el) {
  if (el.tagName === 'TEXTAREA') return 'text';
  var key = String(el.getAttribute('data-correct') || '');
  return /^[-+0-9.,/%$ ]+$/.test(key) ? 'number' : 'text';
}

function hwVoiceLang() {
  return document.body.classList.contains('lang-mode-es') ? 'es' : 'en';
}

function hwVoiceAnnounce(en, es) {
  var live = document.getElementById('hw_voice_status');
  if (!live) {
    live = document.createElement('p');
    live.id = 'hw_voice_status';
    live.className = 'hw-voice-status';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    document.body.appendChild(live);
  }
  live.textContent = hwVoiceLang() === 'es' ? es : en;
}

function hwVoiceFill(box, transcript, lang) {
  var kind = box.getAttribute('data-voice-entry');
  var text = String(transcript || '').trim();
  if (hwVoiceSpoken) {
    text = kind === 'number' ? hwVoiceSpoken.spokenToNumberAnswer(text, lang || hwVoiceLang()) : hwVoiceSpoken.spokenToText(text, lang || hwVoiceLang());
  }
  if (kind === 'number' && !/^[-+]?[0-9][0-9.,/%$ ]*$/.test(text)) {
    hwVoiceAnnounce('I did not hear a number. Try again.', 'No escuché un número. Intenta otra vez.');
    return false;
  }
  if (!text) return false;
  var proto = Object.getPrototypeOf(box);
  var desc = Object.getOwnPropertyDescriptor(proto, 'value');
  var joined = kind === 'number' || !box.value ? text : box.value.replace(/\s+$/, '') + ' ' + text;
  if (desc && desc.set) desc.set.call(box, joined); else box.value = joined;
  box.dispatchEvent(new Event('input', { bubbles: true }));
  box.dispatchEvent(new Event('change', { bubbles: true }));
  hwVoiceAnnounce('Heard: ' + text, 'Escuché: ' + text);
  return true;
}

function hwVoiceInitEntry() {
  var boxes = Array.prototype.slice.call(document.querySelectorAll('input.table-input, textarea.open-response-textarea, textarea.error-explain-textarea, textarea.hw-work-input, #parent_reflection_input, #parent_note_input'));
  boxes.forEach(function (box) {
    box.setAttribute('data-voice-entry', hwVoiceKind(box));
    /* The shared learning-supports layer (ls-voice-answer.js) offers its microphone beside any box inside [data-ls-voice]. */
    box.setAttribute('data-ls-voice', 'on');
  });
  document.addEventListener('ewl:voice-entry', function (e) {
    var box = e.target;
    if (!box || !box.getAttribute || !box.getAttribute('data-voice-entry')) return;
    var d = e.detail || {};
    hwVoiceFill(box, d.transcript, d.lang);
  });
  var shared = window.EWLLearningSupports;
  if (shared && typeof shared.attachVoiceEntry === 'function') {
    boxes.forEach(function (box) {
      try { shared.attachVoiceEntry(box, { kind: box.getAttribute('data-voice-entry'), lang: hwVoiceLang }); } catch (err) {}
    });
  }
  document.dispatchEvent(new CustomEvent('ewl:voice-entry-targets', { detail: { boxes: boxes, lang: hwVoiceLang } }));
  try {
    import('/assets/learning-supports/ls-spoken-number.js').then(function (m) {
      if (m && typeof m.spokenToText === 'function' && typeof m.spokenToNumberAnswer === 'function') hwVoiceSpoken = m;
    }).catch(function () {});
  } catch (err) {}
}

function hwVoiceInit() {
  hwVoiceInstallBars();
  hwVoiceInitEntry();
  /* Browsers fill the voice list lazily; asking once now means the first Listen finds it. */
  if (hwVoice.supported()) { try { window.speechSynthesis.getVoices(); } catch (err) {} }
  window.addEventListener('pagehide', function () { hwVoice.stop(); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hwVoiceInit, { once: true });
else hwVoiceInit();


/* Play the Confused Grown-Up. The rounds are server-rendered; this only answers taps. */
function cgaText(el, en, es) {
  var wantEs = document.body.classList.contains('lang-mode-es');
  return wantEs && es ? es : en;
}
function cgaSay(round, en, es) {
  var out = round.querySelector('.cga-feedback');
  if (!out) return;
  if (typeof setBiText === 'function') setBiText(out, en, es || en);
  else out.textContent = en;
}
function cgaChoose(btn) {
  var round = btn.closest('.cga-round');
  if (!round || round.classList.contains('is-solved')) return;
  if (btn.getAttribute('data-cga-correct') === '1') {
    btn.classList.add('is-right');
    round.classList.add('is-solved');
    round.querySelectorAll('.cga-choice').forEach(function (b) { b.disabled = true; });
    cgaSay(round, '', '');
    var win = round.querySelector('.cga-win');
    if (win) win.hidden = false;
    if (typeof playCorrectSound === 'function') playCorrectSound();
    return;
  }
  btn.classList.add('is-wrong');
  btn.setAttribute('aria-disabled', 'true');
  var fbEn = btn.getAttribute('data-fb-en') || '';
  var fbEs = btn.getAttribute('data-fb-es') || fbEn;
  cgaSay(round, 'Not yet. ' + fbEn + ' Try another one.', 'Todavía no. ' + fbEs + ' Prueba con otra.');
}
function cgaShow(index) {
  var rounds = document.querySelectorAll('#hw_cga .cga-round');
  rounds.forEach(function (r, i) { r.hidden = i !== index; });
  var target = rounds[index];
  if (target) {
    target.querySelectorAll('.cga-choice').forEach(function (b) {
      b.disabled = false;
      b.removeAttribute('aria-disabled');
      b.classList.remove('is-wrong', 'is-right');
    });
    target.classList.remove('is-solved');
    var win = target.querySelector('.cga-win');
    if (win) win.hidden = true;
    cgaSay(target, '', '');
    var first = target.querySelector('.cga-choice');
    if (first) first.focus();
  }
}
document.addEventListener('click', function (e) {
  var t = e.target.closest ? e.target.closest('#hw_cga button') : null;
  if (!t) return;
  if (t.classList.contains('cga-choice')) {
    if (t.disabled) return;
    cgaChoose(t);
  } else if (t.classList.contains('cga-next')) {
    var rounds = Array.prototype.slice.call(document.querySelectorAll('#hw_cga .cga-round'));
    var here = rounds.indexOf(t.closest('.cga-round'));
    cgaShow(Math.min(here + 1, rounds.length - 1));
  } else if (t.classList.contains('cga-restart')) {
    cgaShow(0);
  }
});


/* Family Math Scratchpad */
var scratchpadCanvas = null;
var scratchpadCtx = null;
var isDrawing = false;
var scratchpadColor = "#12355b";
var isEraser = false;
var scratchpadReturnFocus = null;

function scratchpadScale() {
  var rect = scratchpadCanvas.getBoundingClientRect();
  return rect.width ? scratchpadCanvas.width / rect.width : 1;
}

/* Keep the backing store the size it is drawn, so full screen is crisp and never stretched. */
function fitScratchpad() {
  if (!scratchpadCanvas || !scratchpadCtx || isDrawing) return;
  var rect = scratchpadCanvas.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;
  var ratio = Math.min(window.devicePixelRatio || 1, 2);
  var w = Math.round(rect.width * ratio);
  var h = Math.round(rect.height * ratio);
  if (w === scratchpadCanvas.width && h === scratchpadCanvas.height) return;
  var snap = document.createElement("canvas");
  snap.width = scratchpadCanvas.width;
  snap.height = scratchpadCanvas.height;
  snap.getContext("2d").drawImage(scratchpadCanvas, 0, 0);
  scratchpadCanvas.width = w;
  scratchpadCanvas.height = h;
  scratchpadCtx.drawImage(snap, 0, 0, w, h);
}

function initScratchpad() {
  scratchpadCanvas = document.getElementById("hw_scratchpad_canvas");
  if (!scratchpadCanvas) return;
  scratchpadCtx = scratchpadCanvas.getContext("2d");
  var canvas = scratchpadCanvas;

  function getPos(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  function startDraw(e) {
    e.preventDefault();
    isDrawing = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    var pos = getPos(e);
    scratchpadCtx.beginPath();
    scratchpadCtx.moveTo(pos.x, pos.y);
  }
  function draw(e) {
    if (!isDrawing) return;
    e.preventDefault();
    var pos = getPos(e);
    var scale = scratchpadScale();
    scratchpadCtx.lineCap = "round";
    scratchpadCtx.lineJoin = "round";
    scratchpadCtx.globalCompositeOperation = isEraser ? "destination-out" : "source-over";
    scratchpadCtx.strokeStyle = scratchpadColor;
    scratchpadCtx.lineWidth = (isEraser ? 18 : 3.5) * scale;
    scratchpadCtx.lineTo(pos.x, pos.y);
    scratchpadCtx.stroke();
  }
  function stopDraw() {
    if (!isDrawing) return;
    isDrawing = false;
    scratchpadCtx.closePath();
  }
  canvas.addEventListener("pointerdown", startDraw);
  canvas.addEventListener("pointermove", draw);
  canvas.addEventListener("pointerup", stopDraw);
  canvas.addEventListener("pointercancel", stopDraw);
  canvas.addEventListener("pointerleave", stopDraw);
  if (window.ResizeObserver) new ResizeObserver(fitScratchpad).observe(canvas);
  fitScratchpad();
}

function setScratchpadExpanded(on) {
  var wrap = document.getElementById("hw_scratchpad_wrapper");
  if (!wrap) return;
  var wasOn = wrap.classList.contains("is-expanded");
  wrap.classList.toggle("is-expanded", on);
  document.body.classList.toggle("hw-scratchpad-open", on);
  if (on) {
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "Family Math Scratchpad");
  } else {
    wrap.removeAttribute("role");
    wrap.removeAttribute("aria-modal");
    wrap.removeAttribute("aria-label");
  }
  var btn = document.getElementById("scratchpad_expand_btn");
  if (btn) {
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    var en = btn.querySelector(".scratchpad-expand-en");
    var es = btn.querySelector(".scratchpad-expand-es");
    if (en) en.textContent = on ? "Exit full screen" : "Full screen";
    if (es) es.textContent = on ? "Salir de pantalla completa" : "Pantalla completa";
    if (on && !wasOn) btn.focus();
  }
  fitScratchpad();
}

function toggleScratchpadExpand() {
  var wrap = document.getElementById("hw_scratchpad_wrapper");
  if (wrap) setScratchpadExpanded(!wrap.classList.contains("is-expanded"));
}

function toggleScratchpad() {
  var wrap = document.getElementById("hw_scratchpad_wrapper");
  if (!wrap) return;
  var willOpen = wrap.hidden;
  wrap.hidden = !willOpen;
  if (willOpen) {
    scratchpadReturnFocus = document.activeElement;
    if (!scratchpadCtx) initScratchpad();
    /* A 220px strip is too small to draw in on a phone, so phones open full screen. */
    if (window.matchMedia && window.matchMedia("(max-width: 640px)").matches) setScratchpadExpanded(true);
    else wrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
    fitScratchpad();
  } else {
    setScratchpadExpanded(false);
    if (scratchpadReturnFocus && scratchpadReturnFocus.focus) scratchpadReturnFocus.focus();
  }
}

document.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  var wrap = document.getElementById("hw_scratchpad_wrapper");
  if (wrap && wrap.classList.contains("is-expanded")) setScratchpadExpanded(false);
});

function setScratchpadColor(color, btn) {
  scratchpadColor = color;
  isEraser = false;
  document.querySelectorAll(".color-dot").forEach(function (d) { d.classList.remove("is-active"); });
  if (btn) btn.classList.add("is-active");
  var eraserBtn = document.getElementById("scratchpad_eraser_btn");
  if (eraserBtn) eraserBtn.classList.remove("is-active");
}

function toggleScratchpadEraser() {
  isEraser = !isEraser;
  var eraserBtn = document.getElementById("scratchpad_eraser_btn");
  if (eraserBtn) eraserBtn.classList.toggle("is-active", isEraser);
  if (isEraser) {
    document.querySelectorAll(".color-dot").forEach(function (d) { d.classList.remove("is-active"); });
  } else {
    var dot = document.querySelector('.color-dot[data-color="' + scratchpadColor + '"]');
    if (dot) dot.classList.add("is-active");
  }
}

function clearScratchpad() {
  if (!scratchpadCanvas || !scratchpadCtx) return;
  scratchpadCtx.clearRect(0, 0, scratchpadCanvas.width, scratchpadCanvas.height);
}

function setScratchpadGrid(gridType, btn) {
  document.querySelectorAll(".grid-btn").forEach(function (b) { b.classList.remove("is-active"); });
  if (btn) btn.classList.add("is-active");
  var wrap = document.querySelector(".scratchpad-canvas-wrap");
  if (!wrap) return;
  Array.prototype.slice.call(wrap.classList).forEach(function (name) {
    if (name.indexOf("scratchpad-bg-") === 0) wrap.classList.remove(name);
  });
  if (gridType !== "blank") wrap.classList.add("scratchpad-bg-" + gridType);
}

/**
 * Problem Workspace: one drawing pad and one notes box under a practice problem, with optional
 * guidance a student or family can open when they do not know how to start.
 *
 * One file serves every surface. The server-side generators (family homework, family and student
 * word problems) load it in Node to write the markup, and inline it for the page; the Practice
 * Studios and the Unit 4 studios load it as a script and call NTWorkspace.html() themselves.
 *
 * Guidance never carries an answer. The five steps are the same on every problem; the one tip
 * line is authored per problem or per kind of problem by the host. A step's starter sentence is
 * added to the notes in one tap, or all five at once.
 *
 * The pad stores strokes (not pixels) in localStorage per page and problem, so a reload keeps the
 * work, undo is exact and a resize never blurs the ink. Nothing a student draws or types leaves
 * the device. The toolbar and the guide are built on the first open of a lean server-written shell
 * (`data-fw-lazy`), so a page with twenty problems does not carry twenty copies of them.
 */
(function (host) {
  "use strict";

  /** @param {any} s */
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  /**
   * Two languages in the host's own markup. "pair": the family pages' language-mode spans.
   * "studio": English with a Spanish span the studio's Español switch shows.
   * @param {string} dialect
   * @param {string} en
   * @param {string} es
   */
  const bi = (dialect, en, es) =>
    dialect === "studio"
      ? `${en}<span class="es-text" lang="es"> ${es}</span>`
      : `<span class="lang-en">${en}</span><span class="lang-es" lang="es">${es}</span>`;
  /**
   * @param {string} dialect
   * @param {{en: string, es: string}} pair
   */
  const biPair = (dialect, pair) => bi(dialect, esc(pair.en), esc(pair.es));

  /** The five steps of the guide: a question, and a sentence starter to add to the notes. */
  const GUIDE_STEPS = [
    {
      name: { en: "Know", es: "Datos" },
      ask: {
        en: "What do I know? Underline the numbers and the words that matter.",
        es: "¿Qué sé? Subraya los números y las palabras importantes.",
      },
      starter: { en: "I know ___.", es: "Sé que ___." },
    },
    {
      name: { en: "Find", es: "Pregunta" },
      ask: {
        en: "What is the question asking me to find?",
        es: "¿Qué me pide encontrar la pregunta?",
      },
      starter: { en: "I need to find ___.", es: "Necesito hallar ___." },
    },
    {
      name: { en: "Plan", es: "Plan" },
      ask: {
        en: "Which picture or operation fits? Say your plan out loud first.",
        es: "¿Qué dibujo u operación sirve? Di tu plan en voz alta primero.",
      },
      starter: { en: "My plan is to ___.", es: "Mi plan es ___." },
    },
    {
      name: { en: "Solve", es: "Resolver" },
      ask: {
        en: "Do one step at a time. Write each step so someone could follow it.",
        es: "Haz un paso a la vez. Escribe cada paso para que otra persona lo siga.",
      },
      starter: { en: "Step 1: ___", es: "Paso 1: ___" },
    },
    {
      name: { en: "Check", es: "Comprobar" },
      ask: {
        en: "Does my answer make sense? Try it another way.",
        es: "¿Tiene sentido mi respuesta? Pruébala de otra manera.",
      },
      starter: { en: "I checked by ___.", es: "Comprobé usando ___." },
    },
  ];

  const PENS = [
    { color: "#12355b", en: "Navy pen", es: "Lápiz azul marino" },
    { color: "#0f8a86", en: "Teal pen", es: "Lápiz verde azulado" },
    { color: "#b45309", en: "Amber pen", es: "Lápiz ámbar" },
    { color: "#c2410c", en: "Coral pen", es: "Lápiz coral" },
  ];

  const BACKDROPS = [
    { key: "blank", en: "Blank", es: "En blanco" },
    { key: "grid", en: "Grid", es: "Cuadrícula" },
    { key: "dots", en: "Dots", es: "Puntos" },
  ];

  /** Reveal unit → the blank stamp that unit's mathematics lives on (drawn in problem-workspace.css). */
  const STAMPS = {
    3: { key: "doubleline", en: "Double number line", es: "Recta numérica doble" },
    4: { key: "percent", en: "100 grid", es: "Cuadrícula de 100" },
    7: { key: "plane", en: "Coordinate plane", es: "Plano de coordenadas" },
  };

  /** @param {any} unit */
  const stampForUnit = (unit) => /** @type {any} */ (STAMPS)[Number(unit)] || null;

  /**
   * @param {string} d dialect
   * @param {boolean} hasModel
   * @param {any} stamp
   */
  function toolsHtml(d, hasModel, stamp) {
    const options = [
      ...(hasModel ? [{ key: "model", en: "Model", es: "Modelo" }] : []),
      ...BACKDROPS,
      ...(stamp ? [{ key: "stamp", en: stamp.en, es: stamp.es }] : []),
    ];
    /** @param {string} act @param {string} icon @param {string} en @param {string} es @param {string} [extra] */
    const tool = (act, icon, en, es, extra = "") =>
      `<button type="button" class="fw-btn" data-fw-act="${act}" ${extra}>${icon} ${bi(d, en, es)}</button>`;
    return `<div class="fw-tools" role="toolbar" aria-label="Drawing tools / Herramientas de dibujo">
          <span class="fw-pens" role="group" aria-label="Pen color / Color del lápiz">${PENS.map(
            (pen, i) =>
              `<button type="button" class="fw-btn fw-pen${i === 0 ? " is-on" : ""}" data-fw-pen="${pen.color}" aria-pressed="${i === 0}" style="--pen:${pen.color}" aria-label="${esc(pen.en)} / ${esc(pen.es)}"><span class="fw-dot" aria-hidden="true"></span></button>`,
          ).join("")}</span>
          ${tool("eraser", "🧽", "Eraser", "Borrador", 'aria-pressed="false"')}
          ${tool("undo", "↩️", "Undo", "Deshacer")}
          ${tool("clear", "🗑️", "Clear", "Borrar")}
          ${tool("big", "⤢", "Bigger", "Más grande", 'aria-pressed="false"')}
          <label class="fw-backdrop"><span class="fw-backdrop-label">${bi(d, "Page", "Página")}</span>
            <select class="fw-select" data-fw-backdrop aria-label="Page style / Estilo de página">${options
              .map((o) => `<option value="${o.key}">${esc(o.en)} · ${esc(o.es)}</option>`)
              .join("")}</select></label>
        </div>`;
  }

  /**
   * @param {string} d dialect
   * @param {{en: string, es: string} | null} tip
   */
  function guideHtml(d, tip) {
    const steps = GUIDE_STEPS.map(
      (step, i) => `<li class="fw-step">
        <div><strong>${i + 1}. ${biPair(d, step.name)}</strong> ${biPair(d, step.ask)}</div>
        <button type="button" class="fw-btn fw-add" data-fw-add data-en="${esc(step.starter.en)}" data-es="${esc(step.starter.es)}">＋ ${bi(d, "Add to my notes:", "Agregar a mis notas:")} <em>${esc(step.starter.en)}</em></button>
      </li>`,
    ).join("");
    return `<details class="fw-guide">
      <summary>💡 ${bi(d, "Need a start? Guide me (optional)", "¿Necesitas ayuda para empezar? Guíame (opcional)")}</summary>
      <div class="fw-guide-body">
        ${tip ? `<p class="fw-tip"><strong>${bi(d, "Try this:", "Prueba esto:")}</strong> ${biPair(d, tip)}</p>` : ""}
        <ol class="fw-steps">${steps}</ol>
        <button type="button" class="fw-btn fw-frame" data-fw-frame>📋 ${bi(d, "Put all five steps in my notes", "Poner los cinco pasos en mis notas")}</button>
      </div>
    </details>`;
  }

  /**
   * The workspace markup.
   *   key        unique on the page; names the saved work
   *   notesId    id and name of the notes textarea
   *   notesAttr  extra attributes for the textarea (a host's own save hook)
   *   caption    {en, es} shown over the pad
   *   tip        {en, es} the one problem-specific line in the guide, or null
   *   model      an SVG drawn under the pad (the problem's own picture), or ""
   *   stamp      {key, en, es} the unit's blank stamp (stampForUnit), or null
   *   padHtml    replaces the drawing pad (the tap-to-graph widgets keep their own surface)
   *   open       start open (a short page with few problems), otherwise closed to keep the page short
   *   dialect    "pair" (family pages, the default) or "studio"
   *   lazy       write only the shell; the toolbar and guide are built on first open
   *   hostClass  extra class on the outer element (the homework page's own workspace styling)
   * @param {any} o
   */
  function html(o) {
    const d = o.dialect || "pair";
    const hasModel = Boolean(o.model);
    const stamp = o.stamp || null;
    const tip = o.tip || null;
    const pad = o.padHtml
      ? o.padHtml
      : `${o.lazy ? "" : toolsHtml(d, hasModel, stamp)}
        <div class="hw-visual-frame fw-stage" data-fw-bg="${hasModel ? "model" : "grid"}"${stamp ? ` data-fw-stamp="${stamp.key}"` : ""}>
          ${hasModel ? `<div class="fw-model">${o.model}</div>` : ""}
          <canvas class="fw-canvas" role="img" aria-label="Drawing area. Draw with a finger, stylus or mouse. The notes box works with a keyboard. / Área de dibujo. Dibuja con el dedo, un lápiz óptico o el ratón. La caja de notas funciona con teclado."></canvas>
        </div>`;
    const lazy = Boolean(o.lazy);
    const data = lazy
      ? ` data-fw-lazy data-fw-dialect="${d}" data-fw-model="${hasModel ? 1 : 0}"${stamp ? ` data-fw-stamp-key="${stamp.key}" data-fw-stamp-en="${esc(stamp.en)}" data-fw-stamp-es="${esc(stamp.es)}"` : ""}${tip ? ` data-fw-tip-en="${esc(tip.en)}" data-fw-tip-es="${esc(tip.es)}"` : ""}`
      : "";
    return `
      <details class="${o.hostClass ? `${o.hostClass} ` : ""}fw" data-fw="${esc(o.key)}"${data}${o.open ? " open" : ""}>
        <summary><span class="fw-title">${bi(d, "✏️ Workspace: draw, type, or get a guided start", "✏️ Espacio de trabajo: dibuja, escribe o empieza con guía")}</span> <span class="fw-saved" hidden>${bi(d, "● saved", "● guardado")}</span></summary>
      <div class="hw-workspace fw-body">
        <div class="hw-visual fw-draw">
          <div class="hw-visual-caption">${biPair(d, o.caption)}</div>
          ${pad}
        </div>
        <div class="hw-work">
          <label class="hw-work-label" for="${esc(o.notesId)}">${bi(d, "📝 Show your work", "📝 Muestra tu trabajo")}</label>
          <textarea id="${esc(o.notesId)}" name="${esc(o.notesId)}" class="custom-textarea hw-work-input fw-notes" rows="5" placeholder="Step 1...  Step 2...  Step 3..."${o.notesAttr ? ` ${o.notesAttr}` : ""}></textarea>
        </div>
      </div>
      ${lazy ? "" : guideHtml(d, tip)}
      </details>`;
  }

  host.NTWorkspace = { GUIDE_STEPS, STAMPS, stampForUnit, html };

  if (typeof document === "undefined") return;

  /* ---- behavior, in the browser only ------------------------------------------------------------ */
  const MAX_SAVED = 90000;
  /** @type {WeakMap<any, any>} */
  const pads = new WeakMap();

  /** @param {string} key */
  const prefix = (key) => `fw:${location.pathname}:${key}`;
  /** @param {string} key */
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(prefix(key)) || "null");
    } catch (_e) {
      return null;
    }
  }
  /** @param {string} key @param {any} value */
  function write(key, value) {
    try {
      localStorage.setItem(prefix(key), JSON.stringify(value));
    } catch (_e) {}
  }
  const esLang = () =>
    document.body.classList.contains("lang-mode-es") || document.body.classList.contains("show-es");

  /** @returns {any} */
  const q = (/** @type {any} */ el, /** @type {string} */ sel) => el.querySelector(sel);
  /** @returns {any[]} */
  const qa = (/** @type {any} */ el, /** @type {string} */ sel) => [...el.querySelectorAll(sel)];

  /** @param {any} root */
  function showSaved(root) {
    const pad = pads.get(root);
    const notes = q(root, ".fw-notes");
    const has = (pad && pad.strokes.length) || (notes && notes.value.trim());
    const tag = q(root, ".fw-saved");
    if (tag) tag.hidden = !has;
  }

  /** @param {any} pad */
  function fit(pad) {
    const r = pad.stage.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(r.width * ratio);
    const h = Math.round(r.height * ratio);
    if (w !== pad.canvas.width || h !== pad.canvas.height) {
      pad.canvas.width = w;
      pad.canvas.height = h;
    }
    redraw(pad);
  }

  /** @param {any} pad @param {any} stroke */
  function paint(pad, stroke) {
    const c = pad.ctx;
    const w = pad.canvas.width;
    const h = pad.canvas.height;
    const p = stroke.p;
    if (!p.length) return;
    const unit = w / Math.max(pad.stage.getBoundingClientRect().width, 1);
    c.lineCap = "round";
    c.lineJoin = "round";
    c.globalCompositeOperation = stroke.c === "e" ? "destination-out" : "source-over";
    c.strokeStyle = stroke.c === "e" ? "#000" : stroke.c;
    c.lineWidth = (stroke.c === "e" ? 18 : 3.5) * unit;
    c.beginPath();
    c.moveTo((p[0] / 1000) * w, (p[1] / 1000) * h);
    if (p.length === 2) c.lineTo((p[0] / 1000) * w + 0.1, (p[1] / 1000) * h);
    for (let i = 2; i < p.length; i += 2) c.lineTo((p[i] / 1000) * w, (p[i + 1] / 1000) * h);
    c.stroke();
  }

  /** @param {any} pad */
  function redraw(pad) {
    pad.ctx.clearRect(0, 0, pad.canvas.width, pad.canvas.height);
    for (const s of pad.strokes) paint(pad, s);
  }

  /** @param {any} pad @param {any} e */
  function point(pad, e) {
    const r = pad.canvas.getBoundingClientRect();
    const x = Math.min(1000, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * 1000)));
    const y = Math.min(1000, Math.max(0, Math.round(((e.clientY - r.top) / r.height) * 1000)));
    return [x, y];
  }

  /** @param {any} pad */
  function store(pad) {
    const data = { s: pad.strokes, b: pad.stage.dataset.fwBg };
    if (JSON.stringify(data).length <= MAX_SAVED) write(pad.root.dataset.fw, data);
    showSaved(pad.root);
  }

  /** @param {any} pad @param {any} e */
  function down(pad, e) {
    e.preventDefault();
    fit(pad);
    try {
      pad.canvas.setPointerCapture(e.pointerId);
    } catch (_err) {}
    pad.current = { c: pad.eraser ? "e" : pad.color, p: point(pad, e) };
    pad.strokes.push(pad.current);
    pad.cleared = null;
    paint(pad, pad.current);
  }

  /** @param {any} pad @param {any} e */
  function move(pad, e) {
    if (!pad.current) return;
    e.preventDefault();
    const pt = point(pad, e);
    const p = pad.current.p;
    if (pt[0] === p[p.length - 2] && pt[1] === p[p.length - 1]) return;
    p.push(pt[0], pt[1]);
    redraw(pad);
  }

  /** @param {any} pad */
  function up(pad) {
    if (!pad.current) return;
    pad.current = null;
    store(pad);
  }

  /** @param {any} pad @param {string} value @param {boolean} [quiet] */
  function setBackdrop(pad, value, quiet) {
    const select = q(pad.root, "[data-fw-backdrop]");
    if (!select || !q(select, `option[value="${value}"]`)) return;
    pad.stage.dataset.fwBg = value;
    select.value = value;
    if (!quiet) store(pad);
  }

  /** @param {any} btn @param {boolean} on */
  const press = (btn, on) => btn.setAttribute("aria-pressed", on ? "true" : "false");

  /** @param {any} root */
  function makePad(root) {
    const stage = q(root, ".fw-stage");
    const canvas = stage && q(stage, ".fw-canvas");
    if (!canvas) return null;
    const saved = read(root.dataset.fw) || {};
    const pad = {
      root,
      stage,
      canvas,
      ctx: canvas.getContext("2d"),
      strokes: Array.isArray(saved.s) ? saved.s : [],
      cleared: null,
      color: "#12355b",
      eraser: false,
      current: null,
    };
    const select = q(root, "[data-fw-backdrop]");
    if (select) select.value = saved.b || stage.dataset.fwBg;
    if (saved.b) setBackdrop(pad, saved.b, true);
    pads.set(root, pad);
    canvas.addEventListener("pointerdown", (/** @type {any} */ e) => down(pad, e));
    canvas.addEventListener("pointermove", (/** @type {any} */ e) => move(pad, e));
    canvas.addEventListener("pointerup", () => up(pad));
    canvas.addEventListener("pointercancel", () => up(pad));
    canvas.addEventListener("lostpointercapture", () => up(pad));
    if (window.ResizeObserver) new ResizeObserver(() => fit(pad)).observe(stage);
    fit(pad);
    return pad;
  }

  /** Build the toolbar and the guide a lean shell left out. @param {any} root */
  function hydrate(root) {
    if (!root.hasAttribute("data-fw-lazy")) return;
    root.removeAttribute("data-fw-lazy");
    const d = root.dataset.fwDialect || "pair";
    const stamp = root.dataset.fwStampKey
      ? { key: root.dataset.fwStampKey, en: root.dataset.fwStampEn, es: root.dataset.fwStampEs }
      : null;
    const tip = root.dataset.fwTipEn
      ? { en: root.dataset.fwTipEn, es: root.dataset.fwTipEs || root.dataset.fwTipEn }
      : null;
    const probe = document.createElement("div");
    probe.innerHTML = html({
      key: "x",
      notesId: "x",
      caption: { en: "", es: "" },
      model: root.dataset.fwModel === "1" ? "x" : "",
      stamp,
      tip,
      dialect: d,
    });
    const tools = q(probe, ".fw-tools");
    const stage = q(root, ".fw-stage");
    if (tools && stage) stage.parentNode.insertBefore(tools, stage);
    const guide = q(probe, ".fw-guide");
    if (guide) root.appendChild(guide);
  }

  /** @param {any} root */
  function wake(root) {
    if (pads.has(root) || root.dataset.fwReady) return;
    root.dataset.fwReady = "1";
    hydrate(root);
    makePad(root);
    showSaved(root);
  }

  /** @param {any} pad @param {any} btn */
  function act(pad, btn) {
    const name = btn.dataset.fwAct;
    if (name === "eraser") {
      pad.eraser = !pad.eraser;
      press(btn, pad.eraser);
      for (const p of qa(pad.root, ".fw-pen")) {
        const on = !pad.eraser && p.dataset.fwPen === pad.color;
        p.classList.toggle("is-on", on);
        press(p, on);
      }
    }
    if (name === "undo") {
      if (pad.strokes.length) pad.strokes.pop();
      else if (pad.cleared) {
        pad.strokes = pad.cleared;
        pad.cleared = null;
      }
      redraw(pad);
      store(pad);
    }
    if (name === "clear" && pad.strokes.length) {
      pad.cleared = pad.strokes;
      pad.strokes = [];
      redraw(pad);
      store(pad);
    }
    if (name === "big") press(btn, pad.stage.classList.toggle("is-big"));
  }

  /** @param {any} root @param {string} text */
  function addToNotes(root, text) {
    const box = q(root, ".fw-notes");
    if (!box) return;
    box.value = box.value ? `${box.value.replace(/\s*$/, "")}\n${text}` : text;
    box.focus();
    box.dispatchEvent(new Event("input", { bubbles: true }));
  }

  /** @param {any} el */
  const starter = (el) => (esLang() && el.dataset.es ? el.dataset.es : el.dataset.en);

  document.addEventListener(
    "toggle",
    (/** @type {any} */ e) => {
      if (e.target.matches?.("details.fw") && e.target.open) wake(e.target);
    },
    true,
  );

  document.addEventListener("click", (/** @type {any} */ e) => {
    const btn = e.target.closest?.(".fw .fw-btn");
    if (!btn) return;
    const root = btn.closest(".fw");
    const pad = pads.get(root);
    if (btn.dataset.fwPen && pad) {
      pad.color = btn.dataset.fwPen;
      pad.eraser = false;
      for (const p of qa(root, ".fw-pen")) {
        p.classList.toggle("is-on", p === btn);
        press(p, p === btn);
      }
      const er = q(root, '[data-fw-act="eraser"]');
      if (er) press(er, false);
    } else if (btn.dataset.fwAct && pad) act(pad, btn);
    else if (btn.hasAttribute("data-fw-add")) addToNotes(root, starter(btn));
    else if (btn.hasAttribute("data-fw-frame"))
      addToNotes(
        root,
        qa(root, "[data-fw-add]")
          .map((b, i) => `${i + 1}. ${starter(b)}`)
          .join("\n"),
      );
  });

  document.addEventListener("change", (/** @type {any} */ e) => {
    const select = e.target.closest?.("[data-fw-backdrop]");
    if (!select) return;
    const pad = pads.get(select.closest(".fw"));
    if (pad) setBackdrop(pad, select.value);
  });

  document.addEventListener("input", (/** @type {any} */ e) => {
    const box = e.target.closest?.(".fw-notes[data-fw-persist]");
    if (!box) return;
    const root = box.closest(".fw");
    write(`${root.dataset.fw}:notes`, box.value);
    showSaved(root);
  });

  /** Wake every workspace under `scope`: open ones, and any with saved work (which opens them). @param {any} [scope] */
  function mount(scope) {
    for (const root of qa(scope || document, "details.fw")) {
      const box = q(root, ".fw-notes");
      if (box?.hasAttribute("data-fw-persist")) {
        const text = read(`${root.dataset.fw}:notes`);
        if (typeof text === "string" && !box.value) box.value = text;
      }
      const saved = read(root.dataset.fw);
      const drawn = saved && Array.isArray(saved.s) && saved.s.length;
      if (drawn || box?.value.trim()) root.open = true;
      if (root.open || drawn) wake(root);
    }
  }
  /**
   * Remove saved work: one problem's (a re-rolled problem is a new problem), or every workspace on this page
   * (a studio's "start over"). Open pads are left as they are on screen until the host re-renders them.
   * @param {string} [key]
   */
  function forget(key) {
    try {
      if (key) {
        localStorage.removeItem(prefix(key));
        localStorage.removeItem(prefix(`${key}:notes`));
        return;
      }
      for (const name of Object.keys(localStorage))
        if (name.startsWith(prefix(""))) localStorage.removeItem(name);
    } catch (_e) {}
  }
  host.NTWorkspace.forget = forget;
  host.NTWorkspace.mount = mount;
  host.NTWorkspace.wake = wake;

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", () => mount());
  else mount();
  window.addEventListener("beforeprint", () => {
    for (const root of qa(document, "details.fw")) wake(root);
  });
})(typeof window !== "undefined" ? /** @type {any} */ (window) : /** @type {any} */ (globalThis));


/* Quick route: the problems the route set aside stay one tap away. */
function toggleQuickOptional() {
  var open = document.body.dataset.quickMore === '1';
  if (open) delete document.body.dataset.quickMore; else document.body.dataset.quickMore = '1';
  setHomeworkRoute('quick', { silent: true, keepTab: true });
}


/* ── Family experience: goal, mystery, confidence, share, dialogs ─────────── */
var HW_ROUTE_TIMES = {"quick":"5","full":"25–35"};
var HW_ROUTE_DEFAULT = "quick";

/* The Learning-supports icon lives in the stop tracker's utility row on every page, so
   it never floats over the lesson text or the goal bar. */
(function () {
  var place = function () {
    var util = document.getElementById('hw_utility_controls');
    var launcher = document.querySelector('.ls-launcher');
    if (!util || !launcher) return false;
    if (launcher.parentElement !== util) util.appendChild(launcher);
    return true;
  };
  if (place()) return;
  var observer = new MutationObserver(function () { if (place()) observer.disconnect(); });
  observer.observe(document.body, { childList: true, subtree: true });
  setTimeout(function () { observer.disconnect(); }, 10000);
})();

function hwKey(name) { return 'hw_exp_' + (window.LESSON_ID || location.pathname) + '_' + name; }
function hwGet(name) { try { return localStorage.getItem(hwKey(name)); } catch (e) { return null; } }
/* Sign-off photos and voice notes (homework-guided-notes) are stored per lesson and are
   the bulk of what a device holds. When the device is full, drop them from every other
   lesson; the written reflection stays. */
function hwFreeSignoffMedia(keepLessonId) {
  try {
    for (var i = localStorage.length - 1; i >= 0; i--) {
      var key = localStorage.key(i);
      if (!key || key.indexOf('hw_parent_signoff_') !== 0 || key === 'hw_parent_signoff_' + keepLessonId) continue;
      var data = JSON.parse(localStorage.getItem(key) || '{}');
      if (!data.photoData && !data.voiceMemoData) continue;
      data.photoData = '';
      data.voiceMemoData = '';
      data.photo = '';
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch (e) {}
}
function hwSet(name, value) { try { localStorage.setItem(hwKey(name), value); } catch (e) {} }
function hwBi(en, es) {
  var cls = document.body.classList;
  if (cls.contains('lang-mode-es')) return es;
  if (cls.contains('lang-mode-bilingual')) return en + ' · ' + es;
  return en;
}
function hwReducedMotion() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
}

/* Toast and confirm: in the page, in both languages, never a native dialog that a
   phone browser can block and that only ever spoke English. */
var hwToastTimer = 0;
function hwToast(en, es, ms) {
  var el = document.getElementById('hw_toast');
  if (!el) return;
  var message = hwBi(en, es);
  el.textContent = message;
  el.hidden = false;
  /* The visible toast is hidden from screen readers; this region is always rendered, so
     a change in it is announced. */
  var live = document.getElementById('hw_toast_live');
  if (live) live.textContent = message;
  clearTimeout(hwToastTimer);
  hwToastTimer = setTimeout(function () { el.hidden = true; if (live) live.textContent = ''; }, ms || 5000);
}
function hwConfirm(en, es, yesEn, yesEs, noEn, noEs, onYes) {
  var dialog = document.getElementById('hw_dialog');
  if (!dialog || typeof dialog.showModal !== 'function') {
    if (window.confirm(hwBi(en, es))) onYes();
    return;
  }
  document.getElementById('hw_dialog_text').textContent = hwBi(en, es);
  document.getElementById('hw_dialog_yes').textContent = hwBi(yesEn, yesEs);
  document.getElementById('hw_dialog_no').textContent = hwBi(noEn, noEs);
  dialog.returnValue = '';
  dialog.onclose = function () {
    var answer = dialog.returnValue;
    dialog.returnValue = '';
    if (answer === 'yes') onYes();
  };
  dialog.showModal();
}
/* alert() replacement for strings written as "English / Español". */
function hwNotice(pair, ms) {
  var parts = String(pair).split(' / ');
  hwToast(parts[0], parts.length > 1 ? parts.slice(1).join(' / ') : parts[0], ms);
}

/* A tab panel the family is not looking at is hidden, so only a hidden ancestor
   BELOW the panel (the route's unused tier) excludes a problem. The goal, the share
   text and the Done summary all read this one list from any tab. */
function hiddenBelowPanel(el) {
  for (var n = el; n && !(n.matches && n.matches('[data-tab-panel]')); n = n.parentElement) {
    if (n.hidden) return true;
  }
  return false;
}
function activeCoreProblems() {
  return Array.prototype.filter.call(document.querySelectorAll('.problem-section'), function (section) {
    return !section.closest('.more-practice') && !hiddenBelowPanel(section);
  });
}

/* Today's practice. One definition of "done": solved, or a written answer compared with the
   key. The goal is every problem the active route shows (three in today's mission, all of them
   in extended practice), so the number a family reads is the number on the screen. */
function hwGoalSnapshot() {
  var problems = activeCoreProblems();
  var done = problems.filter(function (section) {
    return section.classList.contains('correct') || section.classList.contains('reviewed');
  }).length;
  var route = typeof activeHomeworkRoute === 'function' ? activeHomeworkRoute() : { problemLimit: 0 };
  var available = problems.length;
  var goal = route.problemLimit > 0 ? Math.min(route.problemLimit, available || route.problemLimit) : available;
  return { done: done, goal: Math.max(1, goal), available: available };
}

function hwDrawPips(el, shown, goal) {
  var html = '';
  for (var i = 0; i < goal; i++) html += '<span class="hw-pip' + (i < shown ? ' is-on' : '') + '"></span>';
  el.innerHTML = html;
  el.setAttribute('aria-label', hwBi("Tonight's goal: " + shown + ' of ' + goal, 'Meta de hoy: ' + shown + ' de ' + goal));
}

function hwCelebrate() {
  if (hwReducedMotion()) return;
  if (typeof playFanfareSound === 'function') playFanfareSound();
  if (typeof triggerConfettiBurst === 'function') triggerConfettiBurst(null, null, 90);
}

/* A solved problem stays solved after a reload: the radio the family chose is
   restored by the page, but the green "done" state is not, so tonight's meter
   would read 0 / 4 on a page they had already finished. */
var hwSolvedRestored = false;
function hwPersistSolved() {
  if (!hwSolvedRestored) return; // never overwrite saved progress before it has been read back
  var map = {};
  document.querySelectorAll('.problem-section').forEach(function (section) {
    if (section.closest('.more-practice')) return;
    var id = section.id.replace('problem_', '');
    if (section.classList.contains('correct')) map[id] = 'correct';
    else if (section.classList.contains('reviewed')) map[id] = 'reviewed';
  });
  hwSet('solved', JSON.stringify(map));
}
function hwRestoreSolved() {
  var map = {};
  try { map = JSON.parse(hwGet('solved') || '{}'); } catch (e) { map = {}; }
  Object.keys(map).forEach(function (id) {
    var section = document.getElementById('problem_' + id);
    if (section && !section.classList.contains('incorrect')) section.classList.add(map[id]);
  });
  hwSolvedRestored = true;
  var done = document.querySelector('[data-tab-panel="done"]');
  if (done && !done.hidden && typeof updateCelebrationTab === 'function') updateCelebrationTab();
}
function hwClearProgress() {
  hwSet('solved', '{}');
  hwSet('goal_met', '');
}

/* The single writer for goal progress. Called after every check, on load, and when
   the route or language changes. celebrate=false restores state without a fanfare. */
function hwRenderGoal(celebrate) {
  var snap = hwGoalSnapshot();
  var shown = Math.min(snap.done, snap.goal);
  var met = snap.done >= snap.goal;
  var text = document.getElementById('progress_text');
  if (text) text.textContent = snap.done > 0 ? shown + ' / ' + snap.goal : (document.body.classList.contains('lang-mode-es') ? 'Sin empezar' : 'Not started');
  var bar = document.getElementById('progress_bar');
  if (bar) bar.style.width = (shown / snap.goal * 100) + '%';
  document.querySelectorAll('.hw-pips').forEach(function (el) { hwDrawPips(el, shown, snap.goal); });
  document.querySelectorAll('[data-hw-goal-count]').forEach(function (el) { el.textContent = String(snap.goal); });
  document.querySelectorAll('[data-hw-goal-avail]').forEach(function (el) { el.textContent = String(snap.available); });
  var bonus = Math.max(0, snap.done - snap.goal);
  document.querySelectorAll('[data-hw-bonus]').forEach(function (el) {
    el.hidden = bonus === 0;
    var count = el.querySelector('[data-hw-bonus-count]');
    if (count) count.textContent = String(bonus);
  });
  document.body.dataset.goalMet = met ? '1' : '0';
  if (celebrate !== false) hwPersistSolved();

  var banner = document.getElementById('goal_reached_banner');
  if (banner) banner.hidden = !met;
  if (met) {
    var celebrated = hwGet('goal_met') === '1';
    if (!celebrated) {
      hwSet('goal_met', '1');
      var badge = document.getElementById('tab_badge_check');
      if (badge) badge.textContent = '★★★';
      hwRecordNight();
      hwRenderNights();
      if (celebrate !== false) {
        hwCelebrate();
        hwToast("Goal reached! You did tonight's " + snap.goal + ' problems.', '¡Meta cumplida! Hicieron los ' + snap.goal + ' problemas de hoy.');
      }
    }
  }
  hwRenderMystery(met);
}

function hwRenderMystery(unlocked) {
  var box = document.getElementById('hw_mystery');
  if (!box) return;
  box.classList.toggle('is-unlocked', !!unlocked);
  var lock = document.getElementById('hw_mystery_lock');
  if (lock) lock.textContent = unlocked ? '🔓' : '🔒';
  var status = document.getElementById('hw_mystery_status');
  var state = unlocked ? 'open' : 'locked-' + hwGoalSnapshot().goal;
  if (status && status.dataset.state !== state) {
    status.dataset.state = state;
    status.innerHTML = unlocked
      ? '<span class="lang-en"><strong>Unlocked!</strong> Go crack it.</span><span class="lang-es" lang="es"><strong>¡Desbloqueado!</strong> Ve a resolverlo.</span>'
      : '<span class="lang-en">Locked. Finish <span data-hw-goal-count>' + hwGoalSnapshot().goal + '</span> problems and it opens.</span><span class="lang-es" lang="es">Bloqueado. Termina <span data-hw-goal-count>' + hwGoalSnapshot().goal + '</span> problemas y se abre.</span>';
  }
  var open = document.getElementById('hw_mystery_open');
  if (open) open.hidden = !unlocked;
  var quick = document.body.dataset.homeworkRoute === 'quick';
  document.querySelectorAll('.hw-banner-mystery').forEach(function (el) { el.hidden = !unlocked || quick; });
}

function hwOpenMystery() {
  var box = document.getElementById('hw_mystery');
  if (!box) return;
  if (typeof switchHomeworkTab === 'function') switchHomeworkTab('check');
  setTimeout(function () {
    var target = document.getElementById(box.dataset.problem);
    if (!target) return;
    target.scrollIntoView({ behavior: hwReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.classList.add('hw-spotlight');
    setTimeout(function () { target.classList.remove('hw-spotlight'); }, 2600);
  }, 60);
}

/* Confidence: a plant that grows, asked before and after. Kept on this device. */
function hwSetConfidence(phase, level) {
  hwSet('conf_' + phase, String(level));
  hwRenderConfidence();
}
function hwRenderConfidence() {
  ['before', 'after'].forEach(function (phase) {
    var value = hwGet('conf_' + phase);
    document.querySelectorAll('.hw-conf-btn[data-conf-phase="' + phase + '"]').forEach(function (btn) {
      var on = !!value && btn.dataset.confLevel === value;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  });
  var growth = document.getElementById('hw_conf_growth');
  if (!growth) return;
  var before = parseInt(hwGet('conf_before') || '0', 10);
  var after = parseInt(hwGet('conf_after') || '0', 10);
  var icons = ['', '🌱', '🌿', '🌳'];
  if (!after) { growth.textContent = ''; return; }
  if (!before) growth.textContent = hwBi('Thank you for telling us how you feel.', 'Gracias por contarnos cómo te sientes.');
  else if (after > before) growth.textContent = hwBi('You grew from ' + icons[before] + ' to ' + icons[after] + '. That is learning!', 'Pasaste de ' + icons[before] + ' a ' + icons[after] + '. ¡Eso es aprender!');
  else if (after === before) growth.textContent = hwBi('Steady at ' + icons[after] + '. Practice keeps confidence growing.', 'Constante en ' + icons[after] + '. Practicar hace crecer la confianza.');
  else growth.textContent = hwBi('That is an honest answer. Hard things take time. You can ask Mr. Neft a question in ClassDojo.', 'Es una respuesta honesta. Lo difícil toma tiempo. Pueden hacerle una pregunta al Sr. Neft en ClassDojo.');
}

function hwRenderTonight() {
  var mode = document.body.dataset.homeworkRoute || HW_ROUTE_DEFAULT;
  var time = HW_ROUTE_TIMES[mode] || HW_ROUTE_TIMES.quick;
  document.querySelectorAll('[data-hw-tonight-time]').forEach(function (el) { el.textContent = time; });
}

/* Family nights: the dates a family finished a goal, kept on this device. A streak counts
   school nights only (Monday to Friday), so a weekend never breaks it, and an unfinished
   tonight does not break it either. Nothing here is ever sent anywhere. */
var HW_NIGHTS_KEY = 'hw_family_nights_v1';
function hwNightsRead() {
  try {
    var list = JSON.parse(localStorage.getItem(HW_NIGHTS_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}
function hwDateKey(d) {
  var month = d.getMonth() + 1;
  var day = d.getDate();
  return d.getFullYear() + '-' + (month < 10 ? '0' : '') + month + '-' + (day < 10 ? '0' : '') + day;
}
function hwRecordNight() {
  var key = hwDateKey(new Date());
  var nights = hwNightsRead();
  if (nights.indexOf(key) === -1) {
    nights.push(key);
    nights.sort();
    try { localStorage.setItem(HW_NIGHTS_KEY, JSON.stringify(nights.slice(-120))); } catch (e) {}
  }
  document.dispatchEvent(new CustomEvent('family-math-complete'));
}
/* Counts back from today. A school night that was missed ends the streak; tonight not being
   finished yet does not; a weekend is never required, and counts if the family did one. */
function hwStreakCount(today) {
  var done = {};
  hwNightsRead().forEach(function (key) { done[key] = true; });
  var cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  var count = 0;
  for (var step = 0; step < 400; step++) {
    var weekend = cursor.getDay() === 0 || cursor.getDay() === 6;
    if (done[hwDateKey(cursor)]) count++;
    else if (!weekend && step > 0) break;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1);
  }
  return count;
}
function hwRenderNights() {
  var week = document.getElementById('hw_nights_week');
  var streak = document.getElementById('hw_nights_streak');
  if (!week || !streak) return;
  var today = new Date();
  var monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  var done = {};
  hwNightsRead().forEach(function (key) { done[key] = true; });
  var es = document.body.classList.contains('lang-mode-es');
  var html = '';
  for (var i = 0; i < 5; i++) {
    var day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    var name = day.toLocaleDateString(es ? 'es' : 'en', { weekday: 'long' });
    var on = !!done[hwDateKey(day)];
    var short = day.toLocaleDateString(es ? 'es' : 'en', { weekday: 'short' }).replace('.', '');
    html += '<li class="hw-night' + (on ? ' is-on' : '') + '" aria-label="' + name + (on ? (es ? ': hecho' : ': done') : '') + '"><span aria-hidden="true">' + short + '</span></li>';
  }
  week.innerHTML = html;
  var n = hwStreakCount(today);
  streak.textContent = n === 0
    ? hwBi("Finish tonight's goal to start your family streak.", 'Cumplan la meta de hoy para empezar su racha familiar.')
    : hwBi('🔥 ' + n + (n === 1 ? ' night' : ' nights') + ' in a row', '🔥 ' + n + (n === 1 ? ' noche seguida' : ' noches seguidas'));
}

/* Share the win: the lesson name and a link, nothing else. */
function hwShareWin() {
  var snap = hwGoalSnapshot();
  var count = Math.min(snap.done, snap.goal) + ' / ' + snap.goal;
  var titleEn = window.LESSON_TITLE || 'Family Math Studio';
  var titleEs = window.LESSON_TITLE_ES || titleEn;
  var en = 'We did Family Math Studio tonight: ' + titleEn + ' (' + count + ' problems). Try it: ';
  var es = 'Hicimos el Estudio familiar de matemáticas hoy: ' + titleEs + ' (' + count + ' problemas). Pruébenlo: ';
  var url = location.origin + location.pathname;
  var text = document.body.classList.contains('lang-mode-es') ? es : document.body.classList.contains('lang-mode-bilingual') ? en + '\n' + es : en;
  var full = text + url;
  var copyInstead = function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(full).then(
        function () { hwToast('Copied. Paste it into a message.', 'Copiado. Péguenlo en un mensaje.'); },
        function () { hwToast('Could not copy. Copy the page address instead.', 'No se pudo copiar. Copien la dirección de la página.'); }
      );
    } else hwToast('Copy the page address to share it.', 'Copien la dirección de la página para compartirla.');
  };
  if (navigator.share) {
    navigator.share({ title: 'Family Math Studio', text: text, url: url }).catch(function (error) {
      if (!error || error.name !== 'AbortError') copyInstead();
    });
    return;
  }
  copyInstead();
}

/* Language switches re-run the pieces that write their own text. */
function hwWrapLanguage() {
  if (typeof setLanguageMode !== 'function' || setLanguageMode.hwWrapped) return;
  var original = setLanguageMode;
  setLanguageMode = function (mode) {
    original(mode);
    hwRenderGoal(false);
    hwRenderConfidence();
    hwRenderNights();
  };
  setLanguageMode.hwWrapped = true;
}

/* V3.0 Quick-Tap Sentence Starters for "My Math Voice" reflection fields. */
function hwInsertVoiceChip(btn) {
  if (!btn) return;
  var targetId = btn.getAttribute('data-target-input');
  var box = targetId ? document.getElementById(targetId) : null;
  if (!box) return;
  var es = document.body.classList.contains('lang-mode-es');
  var text = es ? (btn.getAttribute('data-chip-es') || btn.getAttribute('data-chip-en')) : (btn.getAttribute('data-chip-en') || '');
  if (!text) return;
  var current = String(box.value || '').trim();
  box.value = current ? current + ' ' + text : text + ' ';
  box.dispatchEvent(new Event('input', { bubbles: true }));
  box.focus();
  if (typeof toggleSignoffSubmitBtn === 'function') toggleSignoffSubmitBtn();
}
window.hwInsertVoiceChip = hwInsertVoiceChip;

/* The site-wide i18n script resets <html lang> to "en" on lessons that load it, which makes a
   screen reader read Spanish with English pronunciation. The page's language mode is the
   authority, so put it back whenever something else changes it. */
function hwHoldDocumentLanguage() {
  if (typeof MutationObserver !== 'function') return;
  new MutationObserver(function () {
    var want = document.body.classList.contains('lang-mode-es') ? 'es' : 'en';
    if (document.documentElement.lang !== want) document.documentElement.lang = want;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}

/* Hands-on model panels (assets/homework/hands-on.mjs) are the heaviest thing on the page and
   most of a visit never scrolls to them, so they load the first time a panel comes near the
   viewport. A page without a panel makes no request at all. */
(function () {
  function load() {
    var hosts = document.querySelectorAll('[data-hands-on-for]');
    if (!hosts.length) return;
    var go = function () {
      if (go.done) return;
      go.done = true;
      import('/assets/homework/hands-on.mjs').then(function (m) {
        hosts.forEach(function (h) { m.mountHandsOn(h); });
      }).catch(function () {});
    };
    /* The panel lives inside a stop that is hidden until the family opens it, so visibility alone
       can miss it: the first tap anywhere also brings it in. Either way it loads once, on use. */
    document.addEventListener('click', go, { once: true, capture: true });
    if (typeof IntersectionObserver !== 'function') return go();
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) { io.disconnect(); go(); return; }
      }
    }, { rootMargin: '300px 0px' });
    hosts.forEach(function (h) { io.observe(h); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();

document.addEventListener('DOMContentLoaded', function () {
  hwHoldDocumentLanguage();
  hwRestoreSolved();
  hwWrapLanguage();
  hwRenderTonight();
  hwRenderConfidence();
  hwRenderNights();
  setTimeout(function () { hwRenderGoal(false); }, 0);
  new MutationObserver(function () { hwRenderTonight(); hwRenderGoal(false); })
    .observe(document.body, { attributes: true, attributeFilter: ['data-homework-route'] });
});
window.addEventListener('load', function () { hwRestoreSolved(); hwRenderGoal(false); });


/* hwFlowCoreSections, hwFlowRecordPick, hwFlowImprove: homework-flow-js.mjs, same page scope. */
/* ── Family Math Mission ─────────────────────────────────────────────── */
var HW_MISSION_MODEL_URL = '/assets/family-mission/models/index.mjs';
var HW_MISSION_MODEL_CSS = '/assets/family-mission/models/models.css';
var hwMissionModel = null;
var hwMissionModelLoading = false;

function hwMissionKey(name) { return 'hw_mission_' + name + '_' + (window.LESSON_ID || location.pathname); }
function hwMissionRead(name, fallback) {
  try { var raw = localStorage.getItem(hwMissionKey(name)); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
}
function hwMissionWrite(name, value) {
  try { localStorage.setItem(hwMissionKey(name), JSON.stringify(value)); } catch (e) {}
}
function hwMissionLang() { return document.body.classList.contains('lang-mode-es') ? 'es' : 'en'; }
function hwMissionBi(en, es) { return document.body.classList.contains('lang-mode-es') ? es : en; }

/* Explore more sheet actions. The sheet is a <dialog>; closing it first returns focus to its opener. */
function hwCloseSheet() {
  var d = document.getElementById('hw_explore_sheet');
  if (d && d.open) d.close();
}
function openOptionalStop(id) {
  hwCloseSheet();
  switchHomeworkTab(id);
}
function chooseExtendedPractice() {
  hwCloseSheet();
  setHomeworkRoute('full', { keepTab: true });
  switchHomeworkTab('check');
}

/* Notice and wonder: saved as the family types, restored on reload. */
function hwMissionNotes() {
  var saved = hwMissionRead('notes', {});
  document.querySelectorAll('[data-mission-note]').forEach(function (box) {
    var id = box.getAttribute('data-mission-note');
    if (saved[id]) box.value = saved[id];
    box.addEventListener('input', function () {
      var cur = hwMissionRead('notes', {});
      cur[id] = box.value.slice(0, 280);
      hwMissionWrite('notes', cur);
    });
  });
}

/* Explore: the interactive model loads the first time the stage opens. */
function hwMissionMountModel() {
  var host = document.getElementById('hw_mission_model');
  if (!host || hwMissionModel || hwMissionModelLoading) return;
  var stage = host.querySelector('[data-mission-stage]');
  var status = host.querySelector('[data-mission-status]');
  var config;
  try { config = JSON.parse(host.getAttribute('data-config') || '{}'); } catch (e) { return; }
  hwMissionModelLoading = true;
  if (!document.querySelector('link[data-mission-models]')) {
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = HW_MISSION_MODEL_CSS;
    css.setAttribute('data-mission-models', '');
    document.head.appendChild(css);
  }
  import(HW_MISSION_MODEL_URL).then(function (mod) {
    var model = mod.mountModel(stage, host.getAttribute('data-family'), config, {
      lang: hwMissionLang(),
      onChange: function (state, note) {
        hwMissionWrite('model', model.serialize());
        var ev = hwMissionRead('evidence', {});
        ev.modelMoves = (ev.modelMoves || 0) + 1;
        hwMissionWrite('evidence', ev);
        if (status && note) status.textContent = note;
      }
    });
    var saved = null;
    try { saved = localStorage.getItem(hwMissionKey('model')); } catch (e) {}
    if (saved) { try { model.restore(JSON.parse(saved)); } catch (e) {} }
    hwMissionModel = model;
  }).catch(function () {
    /* The static picture and labs still teach; say so quietly instead of leaving a blank box. */
    if (stage) stage.textContent = hwMissionBi('The interactive model did not load. The picture above still works.', 'El modelo interactivo no cargó. El dibujo de arriba sí funciona.');
  }).then(function () { hwMissionModelLoading = false; });
}

/* See it move: the lesson's animated figure (shared/motion/figures) loads the first time Try Together opens. The numbers last tried are
   kept on this device and checked by the figure before use, so an old or damaged save can only fall back to the starting numbers. */
var HW_MOTION_FIGURES_URL = '/shared/motion/figures/index.mjs';
var HW_MOTION_MOUNT_URL = '/shared/motion/figures/mount.mjs';
var HW_MOTION_INTRO = {"badge":"<span class=\"lang-en\">See it move</span><span class=\"lang-es\" lang=\"es\">Míralo moverse</span>","title":"<span class=\"lang-en\">Predict, test, talk</span><span class=\"lang-es\" lang=\"es\">Predice, prueba, conversa</span>","steps":["<span class=\"lang-en\">Predict. Before you press anything, say what you think will happen.</span><span class=\"lang-es\" lang=\"es\">Predice. Antes de tocar nada, di qué crees que pasará.</span>","<span class=\"lang-en\">Test. Press “Watch it move,” or change a number and look again.</span><span class=\"lang-es\" lang=\"es\">Prueba. Toca “Míralo moverse” o cambia un número y mira otra vez.</span>","<span class=\"lang-en\">Talk. Did it match? What changed? What stayed the same?</span><span class=\"lang-es\" lang=\"es\">Conversa. ¿Coincidió? ¿Qué cambió? ¿Qué se quedó igual?</span>"],"help":"<span class=\"lang-en\">Grown-ups: ask “What do you notice?” and “What would happen if…?” Let your child say it first. You do not need to give the answer.</span><span class=\"lang-es\" lang=\"es\">Adultos: pregunten “¿Qué notas?” y “¿Qué pasaría si…?”. Dejen que su hijo o hija lo diga primero. No necesitan dar la respuesta.</span>"};
var hwMotionView = null;
var hwMotionLoading = false;
function hwMotionMount() {
  var host = document.getElementById('hw_motion');
  if (!host || hwMotionView || hwMotionLoading) return;
  if (!host.querySelector('[data-motion-stage]')) {
    host.className = 'hw-mission-model hw-motion';
    host.setAttribute('data-no-listen', ''); /* written after the stop opens, so the stop's Read-aloud does not race it; the figure carries its own text description */
    host.setAttribute('aria-labelledby', 'hw_motion_title');
    host.innerHTML = '<details class="hw-motion-details"><summary class="hw-motion-summary"><span class="hw-mm-badge">' + HW_MOTION_INTRO.badge + '</span><span class="hw-motion-summary__title" id="hw_motion_title">' + HW_MOTION_INTRO.title + '</span></summary><div class="hw-motion-body"><div class="hw-motion-steps"><p>' + HW_MOTION_INTRO.steps.join('</p><p>') + '</p></div><p class="hw-mm-howto">' + HW_MOTION_INTRO.help + '</p><div class="hw-mm-stage" data-motion-stage></div></div></details>';
    host.hidden = false;
  }
  var stage = host.querySelector('[data-motion-stage]');
  var key = host.getAttribute('data-k');
  var values;
  values = (host.getAttribute('data-v') || '').split(',').map(Number);
  var saved = hwMissionRead('motion', null);
  hwMotionLoading = true;
  Promise.all([import(HW_MOTION_FIGURES_URL), import(HW_MOTION_MOUNT_URL)]).then(function (mods) {
    var fig = mods[0].figureFor(key);
    if (!fig || !stage) { host.hidden = true; return; }
    if (Array.isArray(saved) && saved.length === values.length) { try { fig.build(key, saved); values = saved; } catch (e) {} }
    hwMotionView = mods[1].mountFigure(stage, fig, key, { values: values, lang: hwMissionLang(), controls: true, think: 'family', onValues: function (v) { hwMissionWrite('motion', v); } });
  }).catch(function () {
    if (stage) stage.textContent = hwMissionBi('The moving picture did not load. The other pictures on this page still work.', 'El dibujo en movimiento no cargó. Los otros dibujos de esta página sí funcionan.');
  }).then(function () { hwMotionLoading = false; });
}

/* Evidence: what the family actually did on each practice problem, kept on this device. */
function hwMissionSnapshot() {
  var ev = hwMissionRead('evidence', {});
  ev.problems = ev.problems || {};
  document.querySelectorAll('.problem-section').forEach(function (section) {
    if (section.closest('.more-practice')) return;
    var idx = section.id.replace('problem_', '');
    var done = section.classList.contains('correct') || section.classList.contains('reviewed');
    var wrong = typeof problemAttempts === 'object' ? (problemAttempts[idx] || 0) : 0;
    var hints = section.querySelectorAll('.coach-ladder-step.is-revealed').length;
    var shown = typeof revealForced === 'object' && revealForced[idx] === true;
    var prev = ev.problems[idx] || {};
    if (!done && !wrong && !hints && !prev.done) return;
    ev.problems[idx] = {
      done: !!(done || prev.done),
      wrong: Math.max(wrong, prev.wrong || 0),
      hints: Math.max(hints, prev.hints || 0),
      shown: !!(shown || prev.shown),
      picks: prev.picks || []
    };
  });
  hwMissionWrite('evidence', ev);
  return ev;
}

function hwMissionOfferFreshTry(section) {
  if (section.querySelector('.hw-fresh-try')) return;
  var idx = section.id.replace('problem_', '');
  var ev = hwMissionRead('evidence', { problems: {} });
  var p = (ev.problems || {})[idx] || {};
  if (!(p.wrong > 0 || p.shown)) return;
  var box = document.createElement('div');
  box.className = 'hw-fresh-try';
  box.setAttribute('role', 'status');
  box.innerHTML = '<p><strong><span class="lang-en">You fixed it. Now try a fresh problem to see if it sticks.</span><span class="lang-es" lang="es">Lo corrigieron. Ahora prueben un problema nuevo para ver si se les queda.</span></strong></p>' +
    '<button type="button" class="btn btn-sm btn-primary" data-act="missionFreshTry" data-args="[' + JSON.stringify(idx) + ']"><span class="lang-en">Try a fresh problem</span><span class="lang-es" lang="es">Probar un problema nuevo</span></button>';
  var anchor = section.querySelector('.explanation-box, .visual-explanation-card') || section.querySelector('.problem-body') || section;
  anchor.insertAdjacentElement('afterend', box);
}

/* A fresh problem is the next unsolved problem of this lesson. Today's mission shows three, so
   the extended set opens if the next one is not on screen. Authored items only, never invented. */
function missionFreshTry(idx) {
  var all = Array.prototype.filter.call(document.querySelectorAll('.problem-section'), function (s) { return !s.closest('.more-practice'); });
  var cur = document.getElementById('problem_' + idx);
  var from = all.indexOf(cur);
  var open = function (s) { return !s.classList.contains('correct') && !s.classList.contains('reviewed'); };
  var next = all.slice(from + 1).filter(open)[0] || all.filter(function (s) { return s !== cur && open(s); })[0];
  if (!next) { hwToast('No fresh problems left tonight. Great work!', 'No quedan problemas nuevos hoy. ¡Buen trabajo!', 5000); return; }
  if (next.hidden || next.closest('[hidden]')) setHomeworkRoute('full', { silent: true, keepTab: true });
  switchHomeworkTab('check');
  var box = next.parentElement;
  var bar = box && box.previousElementSibling;
  if (bar && bar.classList.contains('hw-stepper-bar')) {
    var items = Array.prototype.slice.call(box.querySelectorAll(':scope > .problem-section'));
    var dot = bar.querySelectorAll('.hw-stepper-dot')[items.indexOf(next)];
    if (dot) dot.click();
  }
  setTimeout(function () { next.scrollIntoView({ block: 'start', behavior: 'auto' }); }, 60);
}

/* Finish: what was practiced, one strength (only when the family's own responses support it), one
   next step. Made only of what happened: no mastery percentage, no stars for clicking. */
function hwMissionSummary() {
  var host = document.getElementById('hw_mission_summary');
  if (!host) return;
  var ev = hwMissionSnapshot();
  var core = hwFlowCoreSections();
  var coreIds = core.map(function (s) { return s.id.replace('problem_', ''); });
  var ids = Object.keys(ev.problems || {}).filter(function (k) { return coreIds.indexOf(k) > -1; });
  var solved = ids.filter(function (k) { return ev.problems[k].done; });
  var clean = solved.filter(function (k) { var p = ev.problems[k]; return !p.wrong && !p.hints && !p.shown; });
  var supported = solved.filter(function (k) { var p = ev.problems[k]; return p.wrong || p.hints || p.shown; });
  var revised = solved.filter(function (k) { return ev.problems[k].wrong > 0; });
  var total = core.length;
  var wrap = host.closest('[data-mission-evidence]');
  if (wrap) wrap.hidden = !solved.length && !ev.modelMoves;
  if (!solved.length && !ev.modelMoves) { host.innerHTML = ''; return; }
  var title = window.LESSON_TITLE || '';
  var titleEs = window.LESSON_TITLE_ES || title;
  var roleOf = function (k) { var s = document.getElementById('problem_' + k); return (s && s.getAttribute('data-role')) || ''; };
  var rows = [];
  rows.push(['You practiced', 'Practicaron', title + (solved.length ? '. You solved ' + solved.length + (total ? ' of ' + total : '') + ' problems.' : '.'), titleEs + (solved.length ? '. Resolvieron ' + solved.length + (total ? ' de ' + total : '') + ' problemas.' : '.')]);
  if (clean.length) {
    var named = clean.map(roleOf).filter(Boolean);
    rows.push(['A strength', 'Una fortaleza', 'You solved ' + (named.length ? 'problem ' + named.join(', ') : clean.length + ' without help') + (named.length ? ' without a hint or a second try.' : '.'), 'Resolvieron ' + (named.length ? 'el problema ' + named.join(', ') : clean.length + ' sin ayuda') + (named.length ? ' sin pista ni segundo intento.' : '.')]);
  } else if (revised.length) {
    rows.push(['A strength', 'Una fortaleza', 'You changed an answer and got it right.', 'Cambiaron una respuesta y la corrigieron.']);
  } else if (ev.modelMoves) {
    rows.push(['A strength', 'Una fortaleza', 'You explored the model.', 'Exploraron el modelo.']);
  }
  var next;
  if (supported.length) next = ['Try one problem like this again tomorrow, without hints.', 'Mañana prueben otro problema como este, sin pistas.'];
  else if (total && solved.length < total) next = ['Finish the rest of Your Turn, or stop here. Both are fine.', 'Terminen el resto de Tu turno o paren aquí. Ambas opciones están bien.'];
  else next = ['Look for this idea in everyday life, or finish for tonight.', 'Busquen esta idea en la vida diaria o terminen por hoy.'];
  rows.push(['Next step', 'Siguiente paso', next[0], next[1]]);
  host.innerHTML = '<dl class="hw-evidence-list"></dl>';
  var dl = host.querySelector('dl');
  rows.forEach(function (r) {
    var dt = document.createElement('dt');
    dt.innerHTML = '<span class="lang-en"></span><span class="lang-es" lang="es"></span>';
    dt.querySelector('.lang-en').textContent = r[0];
    dt.querySelector('.lang-es').textContent = r[1];
    var dd = document.createElement('dd');
    dd.innerHTML = '<span class="lang-en"></span><span class="lang-es" lang="es"></span>';
    dd.querySelector('.lang-en').textContent = r[2];
    dd.querySelector('.lang-es').textContent = r[3];
    dl.appendChild(dt);
    dl.appendChild(dd);
  });
  var pre = document.querySelector('[data-mission-prereq]');
  if (pre) pre.hidden = !supported.length;
  hwRenderMathWin(ev, solved, clean, supported, revised, total, title, titleEs);
}

function hwRenderMathWin(ev, solved, clean, supported, revised, total, title, titleEs) {
  var winHost = document.getElementById('hw_math_win');
  if (!winHost) return;
  if (!solved.length && !ev.modelMoves) { winHost.hidden = true; winHost.innerHTML = ''; return; }
  winHost.hidden = false;
  var modelEl = document.getElementById('hw_mission_model');
  var fam = modelEl ? modelEl.getAttribute('data-family') : '';
  var modelNames = {
    exponents: ['Repeated-Multiplication Exponent Builder', 'Constructor de exponentes por multiplicación repetida'],
    ratio: ['Interactive Ratio & Double Number Line Model', 'Modelo interactivo de razones y recta numérica doble'],
    percent: ['Interactive Percent Grid & Bar Model', 'Cuadrícula de porcentaje y modelo de barras interactivo'],
    partition: ['Fraction Strip & Partition Model', 'Modelo de tiras de fracciones y partición'],
    balance: ['Algebraic Balance & Expression Model', 'Balanza algebraica y modelo de expresiones'],
    numberline: ['Signed Number Line & Inequality Model', 'Recta numérica con signo y modelo de desigualdades'],
    coordinate: ['Four-Quadrant Coordinate Plane', 'Plano de coordenadas de cuatro cuadrantes'],
    area: ['Interactive Geometric Area & Net Model', 'Modelo geométrico interactivo de área y desarrollo'],
    data: ['Interactive Dot Plot & Center/Spread Lab', 'Diagrama de puntos interactivo y laboratorio de centro/dispersión']
  };
  var mPair = modelNames[fam] || ['Visual Step-by-Step Diagram', 'Diagrama visual paso a paso'];
  var rescCount = Number(ev.rescuesCompleted || 0);
  var html = '<div class="hw-math-win__head">' +
    '<span class="hw-math-win__badge"><span class="lang-en">The Math Win · Personalized Summary</span><span class="lang-es" lang="es">El logro matemático · Resumen personalizado</span></span>' +
    '<h3 class="hw-math-win__title"><span class="lang-en">What Your Math Work Demonstrated</span><span class="lang-es" lang="es">Lo que demostró tu trabajo matemático</span></h3>' +
    '</div><dl class="hw-evidence-list hw-math-win__list">' +
    '<dt><span class="lang-en">Concept demonstrated</span><span class="lang-es" lang="es">Concepto demostrado</span></dt>' +
    '<dd><span class="lang-en">' + (title || 'Grade 6 Mathematics') + ' (' + solved.length + ' solved)</span><span class="lang-es" lang="es">' + (titleEs || 'Matemáticas de 6.º grado') + ' (' + solved.length + ' resueltos)</span></dd>' +
    '<dt><span class="lang-en">Mathematical model used</span><span class="lang-es" lang="es">Modelo matemático utilizado</span></dt>' +
    '<dd><span class="lang-en">' + mPair[0] + (ev.modelMoves ? ' (' + ev.modelMoves + ' interactive moves)' : '') + '</span><span class="lang-es" lang="es">' + mPair[1] + (ev.modelMoves ? ' (' + ev.modelMoves + ' movimientos interactivos)' : '') + '</span></dd>';
  if (revised.length || rescCount > 0) {
    html += '<dt><span class="lang-en">Misconception corrected</span><span class="lang-es" lang="es">Idea errónea corregida</span></dt>' +
      '<dd><span class="lang-en">Turned an initial error into a verified solution through revision' + (rescCount ? ' and Math Rescue.' : '.') + '</span><span class="lang-es" lang="es">Transformó un error inicial en una solución verificada mediante la revisión' + (rescCount ? ' y Rescate Matemático.' : '.') + '</span></dd>';
  }
  if (clean.length) {
    html += '<dt><span class="lang-en">Independent progress</span><span class="lang-es" lang="es">Progreso independiente</span></dt>' +
      '<dd><span class="lang-en">Solved ' + clean.length + (clean.length === 1 ? ' problem' : ' problems') + ' independently on the first attempt without hints.</span><span class="lang-es" lang="es">Resolvió ' + clean.length + (clean.length === 1 ? ' problema' : ' problemas') + ' de forma independiente en el primer intento y sin pistas.</span></dd>';
  }
  html += '</dl>' +
    '<div class="hw-math-win__actions">' +
    '<button type="button" class="btn btn-sm btn-outline-primary" data-act="printRefrigeratorSheet"><span aria-hidden="true">🖨️</span> <span class="lang-en">Print Family Summary</span><span class="lang-es" lang="es">Imprimir resumen familiar</span></button>' +
    '</div>';
  winHost.innerHTML = html;
}

function hwMissionBoot() {
  hwMissionNotes();
  var observer = new MutationObserver(function (list) {
    list.forEach(function (rec) {
      var el = rec.target;
      if (el.classList && el.classList.contains('problem-section')) {
        hwMissionSnapshot();
        if (el.classList.contains('incorrect')) hwFlowRecordPick(el);
        if (el.classList.contains('correct')) hwMissionOfferFreshTry(el);
      }
    });
  });
  document.querySelectorAll('.problem-section').forEach(function (s) { observer.observe(s, { attributes: true, attributeFilter: ['class'] }); });
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.coach-ladder-step button')) setTimeout(hwMissionSnapshot, 0);
  });
  var tabWatch = new MutationObserver(function () {
    var tab = document.body.dataset.activeTab;
    if (tab === 'explore') { hwMissionMountModel(); hwMotionMount(); }
    if (tab === 'improve') hwFlowImprove();
    if (tab === 'done') hwMissionSummary();
  });
  tabWatch.observe(document.body, { attributes: true, attributeFilter: ['data-active-tab'] });
  var langWatch = new MutationObserver(function () {
    if (hwMissionModel && hwMissionModel.setLang) hwMissionModel.setLang(hwMissionLang());
    if (hwMotionView) hwMotionView.update({ lang: hwMissionLang() });
  });
  langWatch.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  if (document.body.dataset.activeTab === 'explore') { hwMissionMountModel(); hwMotionMount(); }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hwMissionBoot);
else hwMissionBoot();


/* ── Check & Improve ─────────────────────────────────────────────────── */
function hwFlowCoreSections() {
  return Array.prototype.filter.call(document.querySelectorAll('.problem-section'), function (s) {
    return !s.closest('.more-practice') && !s.hidden;
  }).slice(0, 5);
}

/* Remember what a wrong pick showed, in both languages, so Check & Improve can name it later. */
function hwFlowRecordPick(section) {
  var idx = section.id.replace('problem_', '');
  var box = section.querySelector('.mc-options');
  var sel = box && box.querySelector("input[type='radio']:checked");
  if (!sel || sel.value === box.getAttribute('data-correct')) return;
  var fb = [], fbEs = [];
  try { fb = JSON.parse(box.dataset.choiceFeedback || '[]'); fbEs = JSON.parse(box.dataset.choiceFeedbackEs || '[]'); } catch (e) {}
  var label = sel.closest('label');
  var text = label && label.querySelector('.choice-text') ? label.querySelector('.choice-text').textContent.trim() : '';
  var ev = hwMissionRead('evidence', { problems: {} });
  ev.problems = ev.problems || {};
  var p = ev.problems[idx] || {};
  p.picks = (p.picks || []).filter(function (k) { return k.text !== text; });
  p.picks.push({ text: text, en: fb[sel.value] || '', es: fbEs[sel.value] || fb[sel.value] || '' });
  p.picks = p.picks.slice(-3);
  ev.problems[idx] = p;
  hwMissionWrite('evidence', ev);
}

function hwFlowEl(tag, cls, html) {
  var el = document.createElement(tag);
  if (cls) el.className = cls;
  if (html != null) el.innerHTML = html;
  return el;
}
function hwFlowBi(en, es) {
  var wrap = document.createElement('span');
  wrap.innerHTML = '<span class="lang-en"></span><span class="lang-es" lang="es"></span>';
  wrap.querySelector('.lang-en').textContent = en;
  wrap.querySelector('.lang-es').textContent = es || en;
  return wrap.innerHTML;
}

function hwFlowImprove() {
  var host = document.getElementById('hw_improve');
  var empty = document.querySelector('[data-improve-empty]');
  if (!host) return;
  var ev = hwMissionSnapshot();
  var sections = hwFlowCoreSections();
  host.textContent = '';
  var any = false;
  var cards = [];
  sections.forEach(function (s) {
    var idx = s.id.replace('problem_', '');
    var p = (ev.problems || {})[idx] || {};
    var done = s.classList.contains('correct') || s.classList.contains('reviewed') || p.done;
    var tried = done || p.wrong > 0;
    if (tried) any = true;
    var supported = done && (p.wrong || p.hints || p.shown);
    var role = s.getAttribute('data-role') || '';
    var badge = s.querySelector('.problem-number-badge');
    var box = s.querySelector('.mc-options');
    var card = hwFlowEl('article', 'fp-review fp-review--' + (done ? (supported ? 'fixed' : 'clean') : (tried ? 'open' : 'new')));
    card.setAttribute('data-for', idx);
    var status = !tried ? ['Not tried yet', 'Todavía no lo intentas'] : !done ? ['Not yet', 'Todavía no'] : supported ? ['Fixed it', 'Lo corregiste'] : ['Got it', 'Lo lograste'];
    var head = hwFlowEl('header', 'fp-review-head', '<h3 class="fp-review-title">' + (badge ? badge.innerHTML : '') + '</h3><p class="fp-chip">' + hwFlowBi(status[0], status[1]) + '</p>');
    card.appendChild(head);
    var stem = s.querySelector('.problem-stem');
    if (stem) card.appendChild(hwFlowEl('p', 'fp-review-stem', stem.innerHTML));
    var last = (p.picks || []).slice(-1)[0];
    if (!done && last) {
      card.appendChild(hwFlowEl('p', 'fp-review-note', '<strong>' + hwFlowBi('What happened', 'Qué pasó') + '</strong> ' + hwFlowBi(last.en, last.es)));
    } else if (supported && last) {
      card.appendChild(hwFlowEl('p', 'fp-review-note', '<strong>' + hwFlowBi('What your first try showed', 'Qué mostró tu primer intento') + '</strong> ' + hwFlowBi(last.en, last.es)));
    }
    if (tried && box && (box.dataset.explanation || box.dataset.explanationEs)) {
      var why = hwFlowEl('div', 'fp-review-why', '<strong>' + hwFlowBi(supported || !done ? 'Worked reasoning' : 'Why it works', supported || !done ? 'Razonamiento resuelto' : 'Por qué funciona') + '</strong> ' + hwFlowBi(box.dataset.explanation || '', box.dataset.explanationEs || box.dataset.explanation || ''));
      var visual = s.querySelector('.hw-answer-key-visual');
      if (visual && (supported || !done)) why.appendChild(hwFlowEl('div', 'fp-review-visual', visual.innerHTML));
      card.appendChild(why);
    }
    var actions = hwFlowEl('div', 'fp-review-actions');
    var btn = function (act, label, cls) {
      return '<button type="button" class="btn ' + cls + '" data-act="' + act + '" data-args="[&quot;' + idx + '&quot;]">' + label + '</button>';
    };
    if (!tried) actions.innerHTML = btn('hwFlowFix', hwFlowBi('Go to this problem', 'Ir a este problema'), 'btn-primary');
    else if (!done) actions.innerHTML = btn('hwFlowFix', hwFlowBi('Fix my answer', 'Corregir mi respuesta'), 'btn-primary');
    else if (supported) actions.innerHTML = btn('missionFreshTry', hwFlowBi('Try a fresh problem', 'Probar un problema nuevo'), 'btn-primary');
    if (actions.innerHTML) card.appendChild(actions);
    var rank = !tried ? 3 : !done ? 0 : supported ? 1 : 2;
    cards.push({ rank: rank, order: cards.length, card: card });
  });
  /* Ten problems is a lot to read: what still needs attention first, the clean ones last and folded. */
  cards.sort(function (a, b) { return a.rank - b.rank || a.order - b.order; });
  cards.forEach(function (c) { host.appendChild(c.card); });
  if (empty) empty.hidden = any;
  host.hidden = !any;
}

/* Fix: back to the ORIGINAL problem, cleared, so the student corrects the answer they gave. */
function hwFlowFix(idx) {
  var s = document.getElementById('problem_' + idx);
  if (!s) return;
  switchHomeworkTab('check');
  if (!s.classList.contains('correct')) {
    s.querySelectorAll("input[type='radio']:checked").forEach(function (r) { r.checked = false; });
    s.querySelectorAll('.mc-option-label').forEach(function (l) { l.classList.remove('is-incorrect'); });
  }
  var box = s.parentElement;
  var bar = box && box.previousElementSibling;
  if (bar && bar.classList.contains('hw-stepper-bar')) {
    var items = Array.prototype.slice.call(box.querySelectorAll(':scope > .problem-section'));
    var dot = bar.querySelectorAll('.hw-stepper-dot')[items.indexOf(s)];
    if (dot) dot.click();
  }
  setTimeout(function () {
    s.scrollIntoView({ block: 'start', behavior: 'auto' });
    var first = s.querySelector("input[type='radio']");
    if (first) first.focus({ preventScroll: true });
  }, 60);
}

/* ── One step at a time ──────────────────────────────────────────────────
   A worked example or a Try Together problem marked data-reveal shows its first step, then one more
   step per tap. Without this script every step is simply shown; print always shows every step. */
function fpRevealSync(box) {
  var items = box.querySelectorAll('.fp-steps > li');
  var shown = Math.max(1, Math.min(items.length, parseInt(box.getAttribute('data-shown') || '1', 10)));
  items.forEach(function (li, i) { li.classList.toggle('is-later', i >= shown); });
  var done = shown >= items.length;
  var btn = box.querySelector('[data-reveal-next]');
  var all = box.querySelector('[data-reveal-all]');
  var count = box.querySelector('[data-reveal-count]');
  if (btn) btn.hidden = done;
  if (all) all.hidden = done;
  if (count) count.innerHTML = hwFlowBi('Step ' + shown + ' of ' + items.length, 'Paso ' + shown + ' de ' + items.length);
  box.querySelectorAll('[data-reveal-after]').forEach(function (n) { n.hidden = !done; });
  box.classList.toggle('is-revealed', done);
}
/* The bar is built here, not in the page: a family without the script just sees every step. */
function fpRevealBar() {
  var bar = hwFlowEl('div', 'fp-reveal-bar');
  bar.innerHTML = '<span class="fp-reveal-count" data-reveal-count aria-live="polite"></span>' +
    '<button type="button" class="btn btn-primary" data-reveal-next data-act="fpRevealStep" data-args="[&quot;$el&quot;]">' + hwFlowBi('Show the next step ↓', 'Mostrar el siguiente paso ↓') + '</button>' +
    '<button type="button" class="btn btn-outline-primary" data-reveal-all data-act="fpRevealStep" data-args="[&quot;$el&quot;,true]">' + hwFlowBi('Show all steps', 'Mostrar todos los pasos') + '</button>';
  return bar;
}
function fpRevealInit() {
  document.querySelectorAll('[data-reveal]').forEach(function (box) {
    var list = box.querySelector('.fp-steps');
    if (!list || list.children.length < 2 || box.querySelector('.fp-reveal-bar')) return;
    box.classList.add('fp-reveal');
    list.insertAdjacentElement('afterend', fpRevealBar());
    box.setAttribute('data-shown', '1');
    fpRevealSync(box);
  });
}
function fpRevealStep(el, all) {
  var box = el && el.closest('[data-reveal]');
  if (!box) return;
  var items = box.querySelectorAll('.fp-steps > li');
  var shown = all ? items.length : parseInt(box.getAttribute('data-shown') || '1', 10) + 1;
  box.setAttribute('data-shown', String(shown));
  fpRevealSync(box);
  var li = items[Math.min(shown, items.length) - 1];
  if (li) {
    li.setAttribute('tabindex', '-1');
    li.focus({ preventScroll: false });
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fpRevealInit);
else fpRevealInit();


/* ── Family Studio: Understand · Practice · Play ─────────────────────── */
var HW_STUDIO_URL = '/assets/family-studio/index.mjs';
var hwStudioPromise = null;
function hwStudio() {
  if (!hwStudioPromise) hwStudioPromise = import(HW_STUDIO_URL);
  return hwStudioPromise;
}
function openFamilyStudio(mode) {
  hwStudio().then(function (m) { m.openStudio(mode); }).catch(function () {
    /* Offline or blocked: the five steps below still teach tonight's lesson. */
    if (mode === 'play' && typeof openOptionalStop === 'function') openOptionalStop('play');
    else if (typeof switchHomeworkTab === 'function') switchHomeworkTab('connect');
  });
}
var HW_STUDIO_STEPS = ['connect', 'explore', 'check', 'improve', 'done'];
/* Practice: back to the five steps, at the step the family was on. */
function hwStudioPractice() {
  var cur = document.body.dataset.activeTab;
  if (HW_STUDIO_STEPS.indexOf(cur) < 0 && typeof switchHomeworkTab === 'function') switchHomeworkTab('connect');
  var bar = document.querySelector('.homework-tab-bar');
  if (bar) { try { bar.scrollIntoView({ block: 'start' }); } catch (e) {} }
}
(function () {
  var q = /[?&]view=(understand|play)\b/.test(location.search) || /^#(understand|play)$/.test(location.hash);
  function boot() {
    hwStudio().then(function (m) {
      if (q) m.openFromUrl();
      return m.decoratePractice();
    }).catch(function () {});
  }
  if (q) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } else {
    window.addEventListener('load', function () {
      (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(boot);
    });
  }
})();


var hwSPL = 0;
function hwLoadSP() { if (hwSPL) return Promise.resolve(); hwSPL = 1; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/assets/homework/studio-plus.css'; document.head.appendChild(l); return import('/assets/homework/studio-plus.mjs').catch(function(){}); }
function hwSetQuestMode(m) { if (window.__hwSetQuestMode) window.__hwSetQuestMode(m); else hwLoadSP().then(function(){ if (window.__hwSetQuestMode) window.__hwSetQuestMode(m); }); }
function hwRenderLearningReplay() { if (window.__hwRenderLearningReplay) window.__hwRenderLearningReplay(); }
document.addEventListener('click', function (e) { if (e.target && e.target.closest && e.target.closest('#hw_start_button, .homework-tab-btn, [data-open-sheet]')) hwLoadSP(); }, { once: true });


/* ── Levels, challenge round, celebration, Watch it ──────────────────── */
var HW_LEVELS = [{"id":"warmup","size":2,"en":"Warm-up","es":"Calentamiento","icon":"🔥"},{"id":"build","size":2,"en":"Build","es":"Construir","icon":"🧱"},{"id":"apply","size":3,"en":"Apply","es":"Aplicar","icon":"🚀"}];
var HW_MISSION_N = 5;
var HW_CELEBRATE_URL = '/assets/family-mission/celebrate/index.mjs';
var HW_CELEBRATE_CSS = '/assets/family-mission/celebrate/celebrate.css';
var HW_EXPLAIN_URL = '/assets/family-mission/explain/index.mjs';
var HW_EXPLAIN_CSS = '/assets/family-mission/explain/explain.css';
var HW_RESCUE_URL = '/assets/family-mission/rescue/index.mjs';
var HW_RESCUE_CSS = '/assets/family-mission/rescue/rescue.css';
var HW_MISSIONS_URL = '/assets/family-mission/missions/index.mjs';
var HW_MISSIONS_CSS = '/assets/family-mission/missions/missions.css';
var hwLevelsArmed = false;

function hwPracticeAllCore() {
  return Array.prototype.filter.call(document.querySelectorAll('.problem-section'), function (s) { return !s.closest('.more-practice'); });
}
function hwPracticeDone(s) {
  return s.classList.contains('correct') || s.classList.contains('reviewed');
}
function hwPracticeLink(href, id, attr) {
  if (document.querySelector('link[' + attr + ']')) return;
  var l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = href;
  l.setAttribute(attr, id || '');
  document.head.appendChild(l);
}

/* The mission's levels over however many problems this lesson has (a lesson with fewer than ten has fewer levels). */
function hwLevelRanges(total) {
  var out = [], at = 0;
  HW_LEVELS.forEach(function (lv, i) {
    var last = i === HW_LEVELS.length - 1;
    var left = Math.max(0, total - at);
    var size = last ? left : Math.min(lv.size, left);
    if (size > 0) out.push({ id: lv.id, en: lv.en, es: lv.es, icon: lv.icon, from: at, to: at + size, size: size, done: 0, complete: false });
    at += size;
  });
  return out;
}
function hwLevelStats() {
  var mission = hwPracticeAllCore().slice(0, HW_MISSION_N);
  var ranges = hwLevelRanges(mission.length);
  ranges.forEach(function (r) {
    for (var k = r.from; k < r.to; k++) if (mission[k] && hwPracticeDone(mission[k])) r.done++;
    r.complete = r.done >= r.size;
  });
  return { mission: mission, ranges: ranges };
}

function hwLevelsRender() {
  var panel = document.getElementById('hw_panel_check') || document.querySelector('[data-tab-panel="check"]');
  if (!panel) return;
  var st = hwLevelStats();
  if (!st.ranges.length) return;
  var strip = document.getElementById('hw_levelstrip');
  if (!strip) {
    strip = document.createElement('div');
    strip.id = 'hw_levelstrip';
    strip.className = 'hw-levelstrip';
    var head = panel.querySelector('.fp-head');
    if (head && head.parentNode) head.parentNode.insertBefore(strip, head.nextSibling);
    else panel.insertBefore(strip, panel.firstChild);
  }
  var saved = hwMissionRead('levels', {});
  var current = -1;
  st.ranges.forEach(function (r, i) { if (current < 0 && !r.complete) current = i; });
  var html = '<ol class="hw-levels" aria-label="' + hwMissionBi('Practice levels', 'Niveles de práctica') + '">';
  st.ranges.forEach(function (r, i) {
    var state = r.complete ? 'is-done' : i === current ? 'is-current' : 'is-next';
    html += '<li class="hw-level ' + state + '"><button type="button" class="hw-level-btn" data-act="hwGoLevel" data-args="[' + i + ']"' + (i === current ? ' aria-current="step"' : '') + '>' +
      '<span class="hw-level-ico" aria-hidden="true">' + (r.complete ? '✓' : r.icon) + '</span>' +
      '<span class="hw-level-copy"><strong>' + hwFlowBi(r.en, r.es) + '</strong>' +
      '<small>' + r.done + '/' + r.size + '</small></span>' +
      '<span class="hw-level-bar" aria-hidden="true"><i style="inline-size:' + Math.round(r.done / r.size * 100) + '%"></i></span></button></li>';
  });
  html += '</ol><div class="hw-levelup-slot" data-levelup-slot></div>';
  var slot = strip.querySelector('[data-levelup-slot]');
  var keep = slot ? slot.innerHTML : '';
  strip.innerHTML = html;
  if (keep) strip.querySelector('[data-levelup-slot]').innerHTML = keep;

  /* The level strip names the level; only a challenge problem, past the mission, carries its own tag. */
  hwPracticeAllCore().forEach(function (s, idx) {
    var chip = s.querySelector('.hw-level-chip');
    if (idx < st.mission.length) { if (chip) chip.remove(); return; }
    if (!chip) {
      chip = document.createElement('span');
      var head = s.querySelector('.problem-header-row');
      if (head) head.insertBefore(chip, head.firstChild);
      else s.insertBefore(chip, s.firstChild);
    }
    chip.className = 'hw-level-chip hw-level-chip--boss';
    chip.innerHTML = '<span aria-hidden="true">⭐</span> ' + hwFlowBi('Challenge', 'Reto');
  });

  st.ranges.forEach(function (r, i) {
    if (r.complete && !saved[r.id]) {
      saved[r.id] = true;
      hwMissionWrite('levels', saved);
      if (hwLevelsArmed) hwLevelUp(r, i, st.ranges[i + 1]);
    }
  });
}

function hwLevelUp(r, i, next) {
  var slot = document.querySelector('[data-levelup-slot]');
  if (!slot) return;
  if (!hwReducedMotion()) {
    if (typeof triggerConfettiBurst === 'function') triggerConfettiBurst(null, null, next ? 45 : 90);
    if (typeof playSuccessArpeggio === 'function') playSuccessArpeggio();
  }
  var tail = next
    ? hwFlowBi('Next up: ' + next.icon + ' ' + next.en, 'Sigue: ' + next.icon + ' ' + next.es)
    : hwFlowBi('All three levels done. Go to Finish to celebrate!', '¡Los tres niveles listos! Vayan a Terminar para celebrar.');
  slot.innerHTML = '<div class="hw-levelup" role="status"><span class="hw-levelup-ico" aria-hidden="true">' + r.icon + '</span>' +
    '<p><strong>' + hwFlowBi('Level ' + (i + 1) + ' complete: ' + r.en + '!', '¡Nivel ' + (i + 1) + ' completo: ' + r.es + '!') + '</strong> ' + tail + '</p>' +
    (next ? '<button type="button" class="btn btn-secondary" data-act="openOptionalStop" data-args="[&quot;play&quot;]">' + hwFlowBi('🎮 Game break', '🎮 Pausa de juego') + '</button>' : '<button type="button" class="btn btn-primary" data-act="switchHomeworkTab" data-args="[&quot;done&quot;]">' + hwFlowBi('Go to Finish', 'Ir a Terminar') + '</button>') + '</div>';
  if (next) setTimeout(function () { var s2 = document.querySelector('[data-levelup-slot]'); if (s2) s2.innerHTML = ''; }, 9000);
}

/* Show one problem the way the stepper and the problem track expect: the stepper dot, then the track. */
function hwShowProblemSection(s) {
  var box = s.parentElement;
  var bar = box && box.previousElementSibling;
  if (bar && bar.classList.contains('hw-stepper-bar')) {
    var items = Array.prototype.slice.call(box.querySelectorAll(':scope > .problem-section'));
    var dot = bar.querySelectorAll('.hw-stepper-dot')[items.indexOf(s)];
    if (dot) dot.click();
  }
  var active = Array.prototype.filter.call(document.querySelectorAll('#hw_panel_check .problem-section'), function (p) { return !p.hidden && !(p.closest('.more-practice') && p.closest('.more-practice').hidden); });
  var at = active.indexOf(s);
  if (at > -1 && typeof fpShowProblem === 'function') fpShowProblem(at);
}
/* A level chip jumps to that level's first problem that is not done yet. */
function hwGoLevel(i) {
  var st = hwLevelStats();
  var r = st.ranges[i];
  if (!r) return;
  var target = null;
  for (var k = r.from; k < r.to; k++) if (!hwPracticeDone(st.mission[k])) { target = st.mission[k]; break; }
  hwShowProblemSection(target || st.mission[r.from]);
}

/* After a right answer: one big button straight to the next problem (or to Finish after the last one). */
function hwPracticeNextCta() {
  var list = typeof fpGetAllActiveProblems === 'function' ? fpGetAllActiveProblems() : hwPracticeAllCore();
  var openLeft = list.filter(function (s) { return !hwPracticeDone(s); }).length;
  hwPracticeAllCore().forEach(function (s) {
    var cta = s.querySelector('.hw-next-cta');
    if (!hwPracticeDone(s)) { if (cta) cta.remove(); return; }
    var idx = s.id.replace('problem_', '');
    var html = '<button type="button" class="fm-btn fm-btn--primary fm-btn--lg fm-btn--block" data-act="hwGoToNextPractice" data-args="[' + idx + ']">' +
      (openLeft ? hwFlowBi('Next problem →', 'Siguiente problema →') : hwFlowBi('Finish and celebrate →', 'Terminar y celebrar →')) + '</button>';
    if (!cta) {
      cta = document.createElement('div');
      cta.className = 'hw-next-cta';
      cta.setAttribute('role', 'status');
      var anchor = s.querySelector('.problem-body') || s.querySelector('.problem-check-row');
      if (anchor) anchor.insertAdjacentElement('afterend', cta); else s.appendChild(cta);
    }
    if (cta.innerHTML !== html) cta.innerHTML = html;
  });
}

/* Challenge round: the deeper problems that sit after the mission. */
function hwStartChallengeRound() {
  var all = hwPracticeAllCore();
  document.body.dataset.quickMore = '1';
  if (typeof setHomeworkRoute === 'function') setHomeworkRoute('quick', { silent: true, keepTab: true });
  switchHomeworkTab('check');
  var idx = Math.min(HW_MISSION_N, all.length - 1);
  setTimeout(function () {
    if (typeof fpShowProblem === 'function') fpShowProblem(idx);
    var t = all[idx];
    if (t) t.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, 80);
}

/* ── Finish celebration ─────────────────────────────────────────────── */
var hwCelebrateCtl = null;
var hwCelebrateMod = null;
function hwCelebrateData() {
  var ev = hwMissionSnapshot();
  var st = hwLevelStats();
  var all = hwPracticeAllCore();
  var solved = 0, first = 0, fixed = 0;
  st.mission.forEach(function (s) {
    var id = s.id.replace('problem_', '');
    var p = (ev.problems || {})[id] || {};
    if (!(hwPracticeDone(s) || p.done)) return;
    solved++;
    if (!p.wrong && !p.hints && !p.shown) first++;
    if (p.wrong > 0) fixed++;
  });
  var bonus = 0;
  all.slice(HW_MISSION_N).forEach(function (s) { if (hwPracticeDone(s)) bonus++; });
  var vocab = false, played = false;
  try { vocab = typeof STORAGE_KEY !== 'undefined' && !!localStorage.getItem(STORAGE_KEY + '_vocab_won'); } catch (e) {}
  try { played = !!JSON.parse(localStorage.getItem('hw_journey_' + (window.LESSON_ID || location.pathname)) || '{}').play; } catch (e) {}
  var disp = document.querySelector('[data-pb-display-id]');
  return {
    lessonId: window.LESSON_ID || location.pathname,
    displayId: disp ? disp.getAttribute('data-pb-display-id') : (window.LESSON_ID || ''),
    title: window.LESSON_TITLE || document.title,
    titleEs: window.LESSON_TITLE_ES || window.LESSON_TITLE || document.title,
    goal: Math.max(1, st.mission.length),
    done: solved, firstTry: first, fixed: fixed, bonus: bonus,
    levels: st.ranges.map(function (r) { return { id: r.id, size: r.size, done: r.done }; }),
    modelMoves: ev.modelMoves || 0, watched: ev.watched || 0, vocabWon: vocab, played: played
  };
}
function hwCelebrateHooks() {
  return {
    confetti: function (n) { if (!hwReducedMotion() && typeof triggerConfettiBurst === 'function') triggerConfettiBurst(null, null, n); },
    fanfare: function () { if (!hwReducedMotion() && typeof playFanfareSound === 'function') playFanfareSound(); },
    saveName: function (v) { if (typeof updateCertStudentName === 'function') updateCertStudentName(v); },
    photo: function (caption) {
      switchHomeworkTab('photobooth');
      setTimeout(function () {
        var input = document.getElementById('pb_caption_input');
        if (input && !input.value) {
          input.value = caption;
          if (typeof updatePhotoboothCaption === 'function') updatePhotoboothCaption(caption);
        }
      }, 150);
    }
  };
}
function hwMissionCelebrate() {
  var host = document.getElementById('hw_celebrate');
  if (!host) return;
  var all = hwPracticeAllCore();
  document.querySelectorAll('[data-celebrate-challenge]').forEach(function (b) { b.hidden = all.length <= HW_MISSION_N; });
  var data = hwCelebrateData();
  hwPracticeLink(HW_CELEBRATE_CSS, '', 'data-celebrate-css');
  import(HW_CELEBRATE_URL).then(function (mod) {
    hwCelebrateMod = mod;
    var hooks = hwCelebrateHooks();
    var res;
    if (hwCelebrateCtl) res = hwCelebrateCtl.refresh(data);
    else { hwCelebrateCtl = mod.mountCelebration(host, data, hooks); res = hwCelebrateCtl && hwCelebrateCtl.result; }
    if (!res) return;
    var prev = Number(hwGet('ce_stars') || 0);
    if (res.earned > prev) {
      hwSet('ce_stars', String(res.earned));
      hooks.confetti(40 + res.earned * 40);
      if (res.earned >= 2) hooks.fanfare();
    }
  }).catch(function () { /* the plain summary below still tells the story */ });
}

/* ── Watch it ───────────────────────────────────────────────────────── */
var hwExplainCtl = null;
var hwExplainPromise = null;
function hwExplainLoad() {
  hwPracticeLink(HW_EXPLAIN_CSS, '', 'data-explain-css');
  if (!hwExplainPromise) hwExplainPromise = import(HW_EXPLAIN_URL);
  return hwExplainPromise;
}
function hwExplainFigure() { return document.querySelector('#hw_panel_connect .hw-colearn-svg-stage'); }
function hwExplainSteps() {
  var items = document.querySelectorAll('#hw_panel_connect .fp-example .fp-steps > li');
  return Array.prototype.map.call(items, function (li) {
    var en = li.querySelector('.lang-en'), es = li.querySelector('.lang-es');
    return { en: en ? en.textContent : li.textContent, es: es ? es.textContent : '', el: li };
  });
}
function hwExplainRecord(info) {
  if (!info || !info.started) return;
  var ev = hwMissionRead('evidence', {});
  ev.watched = (ev.watched || 0) + 1;
  hwMissionWrite('evidence', ev);
}
function hwExplainMount() {
  if (hwExplainCtl) return;
  var figure = hwExplainFigure();
  var steps = hwExplainSteps();
  if (!figure || steps.length < 2) return;
  hwExplainLoad().then(function (mod) {
    if (hwExplainCtl) return;
    hwExplainCtl = mod.mountExplainer({ figure: figure, steps: steps, lang: hwMissionLang(), onView: hwExplainRecord });
  }).catch(function () { /* the finished picture is already on the page */ });
}
function hwSeeIt() {
  var figure = hwExplainFigure();
  var steps = hwExplainSteps().map(function (s) { return { en: s.en, es: s.es }; });
  if (!figure || steps.length < 2) return;
  hwExplainLoad().then(function (mod) {
    mod.openExplainerDialog({ figure: figure, steps: steps, lang: hwMissionLang(), onView: hwExplainRecord });
  }).catch(function () {});
}
/* After a problem is checked, its explanation offers the lesson picture again. */
function hwSeeItScan() {
  if (!hwExplainFigure()) return;
  document.querySelectorAll('.problem-section').forEach(function (s) {
    var box = s.querySelector('.explanation-box, .visual-explanation-card');
    if (!box || s.querySelector('.hw-see-it')) return;
    var wrap = document.createElement('div');
    wrap.className = 'hw-see-it';
    wrap.innerHTML = '<button type="button" data-act="hwSeeIt"><span aria-hidden="true">🎬</span> ' + hwFlowBi('Watch the picture again', 'Mira el dibujo otra vez') + '</button>';
    box.insertAdjacentElement('afterend', wrap);
  });
}

function hwPracticeBoot() {
  hwLevelsRender();
  setTimeout(function () { hwLevelsArmed = true; hwLevelsRender(); }, 1200);
  hwPracticeNextCta();
  hwAdaptiveMount();
  var obs = new MutationObserver(function (list) {
    hwLevelsRender();
    hwPracticeNextCta();
    setTimeout(hwSeeItScan, 60);
    if (list && list.forEach) {
      list.forEach(function (rec) {
        var el = rec.target;
        if (el && el.classList && el.classList.contains('problem-section') && el.classList.contains('incorrect')) {
          hwRescueOnError(el);
        }
      });
    }
    if (document.body.dataset.activeTab === 'done') hwMissionCelebrate();
  });
  document.querySelectorAll('.problem-section').forEach(function (s) { obs.observe(s, { attributes: true, attributeFilter: ['class'] }); });
  var tabWatch = new MutationObserver(function () {
    var tab = document.body.dataset.activeTab;
    if (tab === 'done') hwMissionCelebrate();
    if (tab === 'connect' || tab === 'explore') hwExplainMount();
    if (tab === 'check') { hwLevelsRender(); hwAdaptiveMount(); }
    if (tab === 'apply') hwApplyMissionMount();
  });
  tabWatch.observe(document.body, { attributes: true, attributeFilter: ['data-active-tab'] });
  var langWatch = new MutationObserver(function () {
    if (hwExplainCtl && hwExplainCtl.setLang) hwExplainCtl.setLang(hwMissionLang());
    hwLevelsRender();
  });
  langWatch.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  hwExplainMount();
  if (document.body.dataset.activeTab === 'done') hwMissionCelebrate();
  if (document.body.dataset.activeTab === 'apply') hwApplyMissionMount();
}

var hwRescuePromise = null;
function hwRescueLoad() {
  hwPracticeLink(HW_RESCUE_CSS, '', 'data-rescue-css');
  if (!hwRescuePromise) hwRescuePromise = import(HW_RESCUE_URL);
  return hwRescuePromise;
}

function hwRescueOnError(section) {
  if (!section || section.querySelector('[data-math-rescue]')) return;
  var stemEl = section.querySelector('.problem-stem .lang-en, .problem-stem, .question-text');
  var stemText = stemEl ? stemEl.textContent : '';
  var pickedBtn = section.querySelector('.mc-option.selected, .mc-option.is-selected, .choice-btn.selected');
  var studentVal = pickedBtn ? pickedBtn.textContent : '';
  var inputEl = section.querySelector('input[type="text"], input[type="number"]');
  if (!studentVal && inputEl) studentVal = inputEl.value || '';
  hwRescueLoad().then(function (mod) {
    mod.mountMathRescue(section, {
      lessonId: window.LESSON_ID || '',
      stemText: stemText,
      studentAnswer: studentVal,
      correctAnswer: section.getAttribute('data-answer') || '',
      onResolved: function () {
        var ev = hwMissionRead('evidence', {});
        ev.rescuesCompleted = (ev.rescuesCompleted || 0) + 1;
        hwMissionWrite('evidence', ev);
      }
    });
  }).catch(function () {});
}

var hwAdaptiveMounted = false;
function hwAdaptiveMount() {
  if (hwAdaptiveMounted) return;
  var panel = document.getElementById('hw_panel_check');
  if (!panel) return;
  hwAdaptiveMounted = true;
  hwRescueLoad().then(function (mod) {
    var ev = hwMissionSnapshot();
    var probs = Object.keys(ev.problems || {}).map(function (k) { return ev.problems[k]; });
    var total = probs.length;
    var firstTry = probs.filter(function (p) { return p.done && !p.wrong && !p.hints; }).length;
    var hints = probs.filter(function (p) { return p.hints > 0; }).length;
    var revised = probs.filter(function (p) { return p.done && p.wrong > 0; }).length;
    mod.mountAdaptiveControls(panel, {
      lessonId: window.LESSON_ID || '',
      evidence: { totalAttempts: total, firstTryCorrect: firstTry, hintsUsed: hints, revisedAfterError: revised },
      onShowAnotherWay: function () { switchHomeworkTab('explore'); },
      onChallengeMe: function () { hwStartChallengeRound(); }
    });
  }).catch(function () {});
}

var hwApplyMissionMounted = false;
function hwApplyMissionMount() {
  if (hwApplyMissionMounted) return;
  var panel = document.getElementById('hw_panel_apply');
  if (!panel) return;
  hwApplyMissionMounted = true;
  hwPracticeLink(HW_MISSIONS_CSS, '', 'data-missions-css');
  import(HW_MISSIONS_URL).then(function (mod) {
    mod.mountFamilyMission(panel, {
      lessonId: window.LESSON_ID || '',
      title: window.LESSON_TITLE || '',
      titleEs: window.LESSON_TITLE_ES || '',
      onComplete: function (res) {
        var ev = hwMissionRead('evidence', {});
        ev.missionRounds = res && res.roundsCompleted ? res.roundsCompleted : 1;
        hwMissionWrite('evidence', ev);
      }
    });
  }).catch(function () {});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hwPracticeBoot);
else hwPracticeBoot();


(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function bi(en, es) { return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + '</span>'; }

  /* Evidence cards: tap to read the plain definition. */
  document.addEventListener('click', function (e) {
    var card = e.target.closest('[data-cf-ev]');
    if (!card) return;
    var open = card.getAttribute('aria-expanded') !== 'true';
    card.setAttribute('aria-expanded', open ? 'true' : 'false');
    card.querySelector('.cf-ev-def').hidden = !open;
  });

  /* Hunch: say what a good guess is, never penalise the other pick. */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cf-pick]');
    if (!b) return;
    var box = b.closest('[data-cf-hunch]');
    box.querySelectorAll('[data-cf-pick]').forEach(function (x) { x.classList.toggle('picked', x === b); });
    box.querySelectorAll('[data-cf-say]').forEach(function (x) { x.hidden = x.getAttribute('data-cf-say') !== b.getAttribute('data-cf-pick'); });
  });

  /* Build-up lab: split the known part into equal 10% blocks, then add blocks to reach 100%. */
  document.querySelectorAll('[data-cf-lab]').forEach(function (lab) {
    var d = JSON.parse(lab.getAttribute('data-cf-lab'));
    var svg = lab.querySelector('[data-cf-svg]'), msg = lab.querySelector('[data-cf-msg]');
    var split = lab.querySelector('[data-cf-split]'), grow = lab.querySelector('[data-cf-grow]');
    var sym = d.sym || '', known = d.blocks, state = { split: false, grown: 0 };
    function money(n) { return sym + n; }
    function draw() {
      var bw = 68, x0 = 10, rowH = 112, shown = state.split ? known + state.grown : known, g = '';
      for (var i = 0; i < 10; i++) {
        var row = i < 5 ? 0 : 1, x = x0 + (i % 5) * bw, y = 22 + row * rowH, isKnown = i < known;
        var cls = !state.split && isKnown ? 'q' : isKnown ? 'on' : i < shown ? 'new' : '';
        g += '<rect class="cf-b ' + cls + '" x="' + x + '" y="' + y + '" width="' + (bw - 6) + '" height="44" rx="6"/>';
        if (i < shown) {
          var cx = x + (bw - 6) / 2;
          g += '<text class="cf-t s" x="' + cx + '" y="' + (y - 6) + '">' + (i + 1) * 10 + '%</text>';
          g += '<text class="cf-t" x="' + cx + '" y="' + (y + 28) + '">' + (state.split ? money(d.per) : isKnown ? '?' : '') + '</text>';
          if (state.split) g += '<text class="cf-t s" x="' + cx + '" y="' + (y + 64) + '">' + money((i + 1) * d.per) + '</text>';
        }
      }
      if (!state.split) g += '<text class="cf-t" x="' + (x0 + 214) + '" y="' + (22 + rowH + 28) + '">' + d.pct + '% = ' + money(d.part) + '</text>';
      svg.innerHTML = g;
    }
    split.addEventListener('click', function () {
      state.split = true; split.disabled = true; grow.disabled = false;
      msg.innerHTML = bi('Each block is 10%. ' + money(d.part) + ' ÷ ' + known + ' = ' + money(d.per) + ', so 10% is ' + money(d.per) + '. Now add blocks.',
        'Cada bloque es el 10%. ' + money(d.part) + ' ÷ ' + known + ' = ' + money(d.per) + ', así que el 10% es ' + money(d.per) + '. Ahora agreguen bloques.');
      draw();
    });
    grow.addEventListener('click', function () {
      state.grown = Math.min(d.steps, state.grown + 1);
      var p = (known + state.grown) * 10, v = (known + state.grown) * d.per;
      msg.innerHTML = bi(p + '% is ' + money(v) + '.', 'El ' + p + '% es ' + money(v) + '.');
      if (state.grown === d.steps) {
        grow.disabled = true;
        msg.innerHTML = bi('100% is 10 blocks of ' + money(d.per) + '. The whole is ' + money(d.whole) + '. It is bigger than ' + money(d.part) + ', as a sale should make it.',
          'El 100% son 10 bloques de ' + money(d.per) + '. El entero es ' + money(d.whole) + '. Es mayor que ' + money(d.part) + ', como debe ser en una oferta.');
      }
      draw();
    });
    draw();
  });
})();


(function () {
  var LESSON = window.LESSON_ID || 'default';
  function show(el) { if (el) el.hidden = false; }
  function nudge(btn) {
    btn.classList.add('is-try-again');
    var host = btn.closest('.hw-subcard, .hw-spiral-item');
    var n = host && host.querySelector('.hw-v3-nudge');
    if (n) { n.hidden = false; }
  }
  function settle(btn, host, group) {
    group.forEach(function (b) { b.classList.remove('is-try-again'); });
    btn.classList.add('is-correct');
    var n = host && host.querySelector('.hw-v3-nudge');
    if (n) n.hidden = true;
  }
  function persona(mode) {
    var m = mode === 'copilot' ? 'copilot' : 'student';
    document.body.setAttribute('data-persona-mode', m);
    document.querySelectorAll('[data-persona-btn]').forEach(function (b) {
      var on = b.getAttribute('data-persona-btn') === m;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (m === 'copilot') { var g = document.getElementById('hw_grownup'); if (g) g.open = true; }
    try { localStorage.setItem('hw_persona_' + LESSON, m); } catch (e) {}
  }
  function selectExprPart(card, part) {
    if (!card) return;
    var active = card.getAttribute('data-selected-part') === part ? '' : part;
    card.setAttribute('data-selected-part', active);
    card.querySelectorAll('[data-expr-chip]').forEach(function (b) {
      var on = active && b.getAttribute('data-expr-chip') === active;
      b.classList.toggle('is-active', !!on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    card.querySelectorAll('[data-expr-part]').forEach(function (g) {
      var match = g.getAttribute('data-expr-part') === active;
      g.classList.toggle('is-selected', !!active && match);
      g.classList.toggle('is-dimmed', !!active && !match);
    });
    var box = card.querySelector('.hw-expr-explain');
    if (box) {
      box.hidden = !active;
      box.querySelectorAll('[data-expr-explain]').forEach(function (p) {
        p.hidden = p.getAttribute('data-expr-explain') !== active;
      });
    }
  }
  function selectExprVal(btn) {
    var box = btn.closest('.hw-expr-inspect');
    var row = btn.closest('.hw-expr-try');
    var out = box && box.querySelector('.hw-expr-val-result');
    if (!row || !out) return;
    var val = Number(btn.getAttribute('data-expr-val'));
    var coef = Number(row.getAttribute('data-expr-coef'));
    var op = row.getAttribute('data-expr-op');
    var c = Number(row.getAttribute('data-expr-const'));
    var prod = coef * val;
    var total = op === '+' ? prod + c : prod - c;
    row.querySelectorAll('[data-expr-val]').forEach(function (b) {
      var on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var es = document.body.classList.contains('lang-mode-es') || document.documentElement.lang === 'es';
    out.textContent = coef + '(' + val + ') ' + op + ' ' + c + ' = ' + prod + ' ' + op + ' ' + c + ' = ' + total +
      (es ? ' — el término variable cambia, la constante ' + c + ' queda igual.' : ' — the variable term changes, while the constant ' + c + ' stays the same.');
    out.hidden = false;
  }
  document.addEventListener('click', function (e) {
    var valBtn = e.target.closest('[data-expr-val]');
    if (valBtn) return selectExprVal(valBtn);
    var exprHit = e.target.closest('[data-expr-chip], [data-expr-part]');
    if (exprHit) {
      var part = exprHit.getAttribute('data-expr-chip') || exprHit.getAttribute('data-expr-part');
      return selectExprPart(exprHit.closest('#hw_family_bridge_60s'), part);
    }
    var t = e.target.closest('[data-persona-btn], .hw-transfer-choice-btn, .hw-glitch-step-btn, .hw-spiral-opt-btn');
    if (!t) return;
    if (t.hasAttribute('data-persona-btn')) {
      var want = t.getAttribute('data-persona-btn');
      /* The top-bar button is one switch: pressing it again turns the grown-up tips off. */
      if (want === 'copilot' && t.getAttribute('aria-pressed') === 'true') want = 'student';
      return persona(want);
    }
    if (t.classList.contains('hw-transfer-choice-btn')) {
      var tHost = t.closest('.hw-subcard');
      if (t.getAttribute('data-correct') !== '1') return nudge(t);
      settle(t, tHost, tHost.querySelectorAll('.hw-transfer-choice-btn'));
      return show(tHost.querySelector('.hw-transfer-feedback'));
    }
    if (t.classList.contains('hw-glitch-step-btn')) {
      var gHost = t.closest('.hw-subcard');
      if (t.getAttribute('data-is-glitch') !== '1') return nudge(t);
      settle(t, gHost, gHost.querySelectorAll('.hw-glitch-step-btn'));
      return show(gHost.querySelector('.hw-glitch-feedback'));
    }
    var sHost = t.closest('.hw-spiral-item');
    if (t.getAttribute('data-correct') !== '1') return nudge(t);
    settle(t, sHost, sHost.querySelectorAll('.hw-spiral-opt-btn'));
    show(sHost.querySelector('.hw-spiral-exp'));
  });
  try {
    if (localStorage.getItem('hw_persona_' + LESSON) === 'copilot') persona('copilot');
  } catch (e) {}
})();


(function () {
  var KEY = 'fm-reader-v1';
  var root = document.documentElement;
  var TEXT = ['100', '115', '130', '150'];
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(next) { try { localStorage.setItem(KEY, JSON.stringify(next)); return true; } catch (e) { return false; } }
  function current() {
    var s = load();
    return {
      theme: s.theme === 'auto' || s.theme === 'dark' || s.theme === 'contrast' ? s.theme : 'light',
      text: TEXT.indexOf(s.text) > -1 ? s.text : '100',
      spacing: s.spacing === 'more' ? 'more' : 'default',
      reading: s.reading === 'dyslexia' ? 'dyslexia' : 'default'
    };
  }
  function attr(name, on, value) { if (on) root.setAttribute(name, value); else root.removeAttribute(name); }
  function apply(o) {
    attr('data-theme', o.theme !== 'auto', o.theme);
    attr('data-text-size', o.text !== '100', o.text);
    attr('data-spacing', o.spacing === 'more', 'more');
    attr('data-reading', o.reading === 'dyslexia', 'dyslexia');
    document.querySelectorAll('input[data-fm-pref]').forEach(function (i) { i.checked = o[i.getAttribute('data-fm-pref')] === i.value; });
    document.querySelectorAll('[data-fm-switch]').forEach(function (b) {
      var on = (b.getAttribute('data-fm-switch') === 'spacing' ? o.spacing === 'more' : o.reading === 'dyslexia');
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      var state = b.querySelector('.fm-switch__state');
      if (state) state.innerHTML = on ? '<span class="lang-en">On</span><span class="lang-es" lang="es">Sí</span>' : '<span class="lang-en">Off</span><span class="lang-es" lang="es">No</span>';
    });
    var cycle = document.querySelector('[data-fm-text-cycle]');
    if (cycle) cycle.setAttribute('title', o.text + '%');
  }
  function setState(ok) {
    document.querySelectorAll('[data-fm-save]').forEach(function (el) {
      el.setAttribute('data-state', ok ? 'saved' : 'offline');
      el.innerHTML = ok
        ? '<span class="lang-en">Saved on this device</span><span class="lang-es" lang="es">Guardado en este dispositivo</span>'
        : '<span class="lang-en">Not saved: this browser blocks storage</span><span class="lang-es" lang="es">Sin guardar: este navegador bloquea el almacenamiento</span>';
    });
  }
  function change(patch) { var o = current(); Object.keys(patch).forEach(function (k) { o[k] = patch[k]; }); setState(save(o)); apply(o); }
  document.addEventListener('click', function (e) {
    var open = e.target.closest('[data-open-sheet]');
    if (open) {
      var d = document.getElementById(open.getAttribute('data-open-sheet'));
      if (d && typeof d.showModal === 'function' && !d.open) d.showModal();
      return;
    }
    var dlg = e.target.closest('dialog.fm-sheet');
    if (dlg && (e.target === dlg || e.target.closest('[data-close]'))) { dlg.close(); return; }
    var cycle = e.target.closest('[data-fm-text-cycle]');
    if (cycle) { var o = current(); change({ text: TEXT[(TEXT.indexOf(o.text) + 1) % TEXT.length] }); return; }
    var sw = e.target.closest('[data-fm-switch]');
    if (sw) {
      var k = sw.getAttribute('data-fm-switch'); var cur = current();
      change(k === 'spacing' ? { spacing: cur.spacing === 'more' ? 'default' : 'more' } : { reading: cur.reading === 'dyslexia' ? 'default' : 'dyslexia' });
      return;
    }
    var read = e.target.closest('[data-fm-read]');
    if (read && typeof window.speakHomeworkText === 'function') { window.speakHomeworkText(read.getAttribute('data-en'), read.getAttribute('data-es')); return; }
    var tip = e.target.closest('[data-fm-tip]');
    if (tip) { var host = tip.closest('.fm-tooltip'); host.setAttribute('data-open', host.getAttribute('data-open') === 'true' ? 'false' : 'true'); return; }
    document.querySelectorAll('.fm-tooltip[data-open="true"]').forEach(function (t) { t.setAttribute('data-open', 'false'); });
  });
  document.addEventListener('change', function (e) {
    var i = e.target.closest && e.target.closest('input[data-fm-pref]');
    if (!i) return;
    var patch = {}; patch[i.getAttribute('data-fm-pref')] = i.value; change(patch);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.querySelectorAll('.fm-tooltip[data-open="true"]').forEach(function (t) { t.setAttribute('data-open', 'false'); });
  });
  (function weeklySheet() {
    var card = document.querySelector('[data-ws-card]');
    if (!card) return;
    var BASE = '/curriculum/family-connections/weekly-sheet/';
    var start = '';
    function lang() { try { return localStorage.getItem('hw_lang_mode') === 'es' ? 'es' : 'en'; } catch (e) { return 'en'; } }
    function point(a) {
      var es = lang() === 'es';
      if (a.getAttribute('data-ws-link') === 'pdf' && start) {
        a.href = BASE + 'downloads/week-' + start + (es ? '-es' : '') + '.pdf';
        a.setAttribute('download', '');
      } else {
        a.href = BASE + '?lang=' + (es ? 'es' : 'en');
        a.removeAttribute('download');
      }
    }
    function pointAll() { card.querySelectorAll('[data-ws-link]').forEach(point); }
    card.addEventListener('click', function (e) { var a = e.target.closest('[data-ws-link]'); if (a) point(a); });
    pointAll();
    if (typeof fetch !== 'function') return;
    fetch(BASE + 'weeks.json').then(function (r) { return r.json(); }).then(function (data) {
      return import(BASE + 'week-pick.js').then(function (m) { start = m.weekFor(data.weeks, m.todayIso()).start; pointAll(); });
    }).catch(function () {});
  })();
  apply(current());
  var probe = false;
  try { localStorage.setItem(KEY + '-probe', '1'); localStorage.removeItem(KEY + '-probe'); probe = true; } catch (e) {}
  setState(probe);
})();


/* Math Dominoes: two players on one device, and the paper version. */
var domDuo = { on: false };

function domDuoText(en, es) {
  var span = function (cls, text, lang) {
    var s = document.createElement('span');
    s.className = cls;
    if (lang) s.setAttribute('lang', lang);
    s.textContent = text;
    return s;
  };
  var frag = document.createDocumentFragment();
  frag.appendChild(span('lang-en', en));
  frag.appendChild(span('lang-es', es, 'es'));
  return frag;
}

function domDuoSet(id, en, es) {
  var el = document.getElementById(id);
  if (!el) return;
  el.textContent = '';
  el.appendChild(domDuoText(en, es));
}

/* Student places on even turns, the grown-up on odd turns. The turn is how many
   dominoes have been placed after the first, so it stays right if the toggle is
   switched on mid-chain. */
function domDuoRender() {
  var panel = document.getElementById('fam_dom_duo_panel');
  if (!panel || !domDuo.on || typeof famDom === 'undefined' || !famDom.n) return;
  var turn = Math.max(0, famDom.next - 1);
  var done = famDom.next >= famDom.n;
  var student = turn % 2 === 0;
  panel.setAttribute('data-turn', student ? 'student' : 'grownup');
  if (done) {
    domDuoSet('fam_dom_duo_turn', '🎉 You built the loop together!', '🎉 ¡Armaron el círculo juntos!');
    domDuoSet('fam_dom_duo_coach', 'Team chain: ' + famDom.n + ' of ' + famDom.n + ' dominoes. Tell each other one thing that helped.', 'Cadena del equipo: ' + famDom.n + ' de ' + famDom.n + ' fichas. Díganse una cosa que les ayudó.');
    return;
  }
  if (student) {
    domDuoSet('fam_dom_duo_turn', "🧑‍🎓 Student's turn: pick the domino that fits next.", '🧑‍🎓 Turno del estudiante: elige la ficha que sigue.');
    domDuoSet('fam_dom_duo_coach', 'Grown-up, you are the coach: ask “How do you know it fits?” Please do not tap for them.', 'Adulto, eres el entrenador: pregunta «¿Cómo sabes que encaja?». Por favor no toques por ellos.');
  } else {
    domDuoSet('fam_dom_duo_turn', "👪 Grown-up's turn: pick a domino and think out loud.", '👪 Turno del adulto: elige una ficha y piensa en voz alta.');
    domDuoSet('fam_dom_duo_coach', 'Student, you are the coach: say “yes” or “not yet” and tell why, before the domino goes down.', 'Estudiante, eres el entrenador: di «sí» o «todavía no» y explica por qué, antes de poner la ficha.');
  }
}

/* The single-player lines talk about "wrong tries"; a team keeps one shared count of second looks. */
function domDuoTeamStatus() {
  if (!domDuo.on || typeof famDom === 'undefined' || !famDom.n) return;
  domDuoSet('fam_dom_status',
    'Team chain: ' + famDom.next + ' of ' + famDom.n + ' · Second looks: ' + famDom.tries,
    'Cadena del equipo: ' + famDom.next + ' de ' + famDom.n + ' · Segundas miradas: ' + famDom.tries);
}

function toggleDominoDuo() {
  domDuo.on = !domDuo.on;
  var btn = document.getElementById('fam_dom_duo_toggle');
  var panel = document.getElementById('fam_dom_duo_panel');
  if (btn) btn.setAttribute('aria-pressed', domDuo.on ? 'true' : 'false');
  if (panel) panel.hidden = !domDuo.on;
  document.body.classList.toggle('dom-duo-on', domDuo.on);
  if (domDuo.on) {
    domDuoRender();
    domDuoTeamStatus();
  } else if (typeof updateDominoStatus === 'function') {
    updateDominoStatus();
  }
}
window.toggleDominoDuo = toggleDominoDuo;

document.addEventListener('hw:domino', function (e) {
  if (!domDuo.on) return;
  var type = e.detail && e.detail.type;
  if (type === 'miss') {
    var hint = document.getElementById('fam_dom_hint');
    if (hint) {
      hint.textContent = '';
      hint.appendChild(domDuoText('Not that one. Talk it over together: which answer is the twin of the problem at the end of the chain?', 'Esa no. Conversen juntos: ¿cuál respuesta es la pareja del problema al final de la cadena?'));
    }
  }
  domDuoRender();
  domDuoTeamStatus();
});

/* ── Paper dominoes ───────────────────────────────────────────────────────── */
function dsheetEl(tag, cls, text) {
  var el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

function dsheetBi(tag, cls, en, es) {
  var el = dsheetEl(tag, cls);
  el.appendChild(domDuoText(en, es));
  return el;
}

function buildDominoSheet() {
  var data = typeof famGamesData === 'function' ? famGamesData() : null;
  if (!data || typeof famDomTiles !== 'function') return null;
  var tiles = famDomTiles(data.pairs, 0);
  var old = document.querySelector('.hw-domino-sheet');
  if (old) old.remove();
  var sheet = dsheetEl('section', 'hw-domino-sheet');
  sheet.setAttribute('aria-hidden', 'true');
  sheet.appendChild(dsheetBi('h2', '', 'Math Dominoes: paper version', 'Dominó matemático: versión en papel'));
  sheet.appendChild(dsheetBi('p', 'dsheet-note', 'For a student and a grown-up. No winner, no timer. Cut along the dashed lines.', 'Para un estudiante y un adulto. Sin ganador ni cronómetro. Recorten por las líneas punteadas.'));
  var rules = dsheetEl('ol');
  [
    ['Lay the START domino down. Keep the others face up in a pile.', 'Pongan la ficha de INICIO. Dejen las demás boca arriba en un montón.'],
    ['Take turns. Look at the problem on the right end of the chain. Find the domino whose LEFT side is its match, and say how you know.', 'Túrnense. Miren el problema del extremo derecho de la cadena. Busquen la ficha cuyo lado IZQUIERDO es su pareja y digan cómo lo saben.'],
    ['The other person is the coach: ask “How do you know?” before you nod. Then switch roles.', 'La otra persona es el entrenador: pregunten «¿Cómo lo saben?» antes de asentir. Luego cambien de papel.'],
    ['When the last domino matches the left side of the START domino, you built a loop together.', 'Cuando la última ficha coincide con el lado izquierdo de la ficha de INICIO, armaron un círculo juntos.']
  ].forEach(function (r) { rules.appendChild(dsheetBi('li', '', r[0], r[1])); });
  sheet.appendChild(rules);
  /* The pile is printed in a scrambled order so the sheet does not hand over the chain. */
  var pile = tiles.slice(1).reverse();
  var grid = dsheetEl('div', 'dsheet-grid');
  [tiles[0]].concat(pile).forEach(function (tile, i) {
    var cell = dsheetEl('div', 'dsheet-tile');
    if (i === 0) cell.appendChild(dsheetBi('span', 'dsheet-start', '★ START', '★ INICIO'));
    cell.appendChild(dsheetEl('span', 'dsheet-half', tile.left));
    cell.appendChild(dsheetEl('span', 'dsheet-half', tile.right));
    grid.appendChild(cell);
  });
  sheet.appendChild(grid);
  var key = dsheetEl('p', 'dsheet-key');
  key.appendChild(dsheetBi('strong', '', 'Grown-up check, chain from the START domino: ', 'Revisión del adulto, cadena desde la ficha de INICIO: '));
  key.appendChild(document.createTextNode(tiles.map(function (t) { return t.left + ' | ' + t.right; }).join('  →  ')));
  sheet.appendChild(key);
  document.body.appendChild(sheet);
  return sheet;
}

function printDominoSheet() {
  if (!buildDominoSheet()) return;
  document.body.classList.add('print-domino-sheet');
  window.print();
  setTimeout(function () { document.body.classList.remove('print-domino-sheet'); }, 1000);
}
window.printDominoSheet = printDominoSheet;


(function(){
  function init(lab){
    if(lab.dataset.questionReady)return;
    lab.dataset.questionReady='1';
    var select=lab.querySelector('[data-question-case]'),cards=Array.from(lab.querySelectorAll('[data-question-card]')),buttons=Array.from(lab.querySelectorAll('[data-question-choice]')),verdict=lab.querySelector('[data-question-verdict]');
    function reset(){cards.forEach(function(card){card.hidden=card.dataset.questionCard!==select.value;card.querySelector('[data-question-result]').hidden=true;});buttons.forEach(function(btn){btn.setAttribute('aria-pressed','false');});verdict.hidden=true;verdict.textContent='';}
    select.addEventListener('change',reset);
    buttons.forEach(function(btn){btn.addEventListener('click',function(){var card=cards.find(function(c){return c.dataset.questionCard===select.value;});if(!card)return;var correct=btn.dataset.questionChoice===card.dataset.statistical;buttons.forEach(function(b){b.setAttribute('aria-pressed',b===btn?'true':'false');});verdict.innerHTML=correct?'<span class="lang-en">Yes. Explain why using the data and expected variation.</span><span class="lang-es" lang="es">Sí. Explica por qué usando los datos y la variación esperada.</span>':'<span class="lang-en">Reconsider: what data does the question ask for, and can those answers vary?</span><span class="lang-es" lang="es">Reconsidera: ¿qué datos pide la pregunta y pueden variar esas respuestas?</span>';verdict.hidden=false;card.querySelector('[data-question-result]').hidden=false;});});
    reset();
  }
  function initAll(){document.querySelectorAll('[data-family-question-lab]').forEach(init);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAll);else initAll();
})();

(function () {
  "use strict";
  function initRatioComparison(lab) {
    var fields = ['a-cocoa', 'a-milk', 'b-cocoa', 'b-milk'].map(function(key){return lab.querySelector('[data-ratio-'+key+']');});
    function update() {
      var nums = fields.map(function(field){return Number(field.value);});
      var verdict = lab.querySelector('[data-ratio-verdict]');
      if (nums.some(function(n){return !Number.isInteger(n) || n < 1 || n > 30;})) {
        verdict.querySelector('.lang-en').textContent = 'Enter whole numbers from 1 to 30 in all four boxes.';
        verdict.querySelector('.lang-es').textContent = 'Escribe números enteros del 1 al 30 en las cuatro casillas.';
        ['a','b'].forEach(function(key){var box=lab.querySelector('[data-ratio-'+key+'-result]');box.querySelector('.lang-en').textContent='';box.querySelector('.lang-es').textContent='';lab.querySelector('[data-ratio-'+key+'-bar]').style.width='0';});
        return;
      }
      var a = nums[0] / nums[1], b = nums[2] / nums[3];
      [['a','Reyes',nums[0],nums[1],a],['b','Tran',nums[2],nums[3],b]].forEach(function(row){
        var box=lab.querySelector('[data-ratio-'+row[0]+'-result]');
        box.querySelector('.lang-en').textContent = row[2]+' ÷ '+row[3]+' = '+row[4].toFixed(2)+' tablespoons per 1 ounce';
        box.querySelector('.lang-es').textContent = row[2]+' ÷ '+row[3]+' = '+row[4].toFixed(2)+' cucharadas por 1 onza';
        lab.querySelector('[data-ratio-'+row[0]+'-bar]').style.width = (row[4]/Math.max(a,b)*100)+'%';
      });
      var common = nums[1]*nums[3], cocoaA = nums[0]*nums[3], cocoaB = nums[2]*nums[1];
      var winner = cocoaA > cocoaB ? 'Reyes' : 'Tran';
      verdict.querySelector('.lang-en').textContent = 'For '+common+' ounces of milk: Reyes uses '+cocoaA+' tablespoons; Tran uses '+cocoaB+'. '+(cocoaA===cocoaB?'Both recipes have the same cocoa strength.':winner+' has more cocoa for the same milk.');
      verdict.querySelector('.lang-es').textContent = 'Para '+common+' onzas de leche: Reyes usa '+cocoaA+' cucharadas; Tran usa '+cocoaB+'. '+(cocoaA===cocoaB?'Ambas recetas tienen la misma intensidad de cacao.':winner+' tiene más cacao para la misma cantidad de leche.');
    }
    fields.forEach(function(field){field.addEventListener('input',update);});
    update();
  }
  function initRatioComparisons(){document.querySelectorAll('[data-ratio-compare]').forEach(initRatioComparison);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initRatioComparisons);else initRatioComparisons();
  var NS = "http://www.w3.org/2000/svg";
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function svgWrap(body, label, equation) { var es = 'Modelo matemático que representa: ' + equation, current = document.body.classList.contains('lang-mode-es') ? es : label; return '<svg viewBox="0 0 560 280" role="img" aria-label="' + current + '" data-aria-en="' + label + '" data-aria-es="' + es + '"><rect x="8" y="8" width="544" height="264" rx="24" fill="var(--fm-success-tint)" stroke="var(--fm-primary)" stroke-width="3"/>' + body + '</svg>'; }
  function text(x,y,value,cls,anchor){return '<text x="'+x+'" y="'+y+'" class="'+(cls||'lab-label')+'" text-anchor="'+(anchor||'start')+'">'+value+'</text>';}
  function circle(x,y,r,cls){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+(cls||'lab-teal')+'"/>';}
  function rect(x,y,w,h,cls,rx){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(rx||0)+'" class="'+(cls||'lab-teal')+'"/>';}
  function line(x1,y1,x2,y2,cls){return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" class="'+(cls||'lab-axis')+'"/>';}
  function gridLines(x,y,cols,rows,cell){var s='';for(var c=0;c<=cols;c++)s+=line(x+c*cell,y,x+c*cell,y+rows*cell,'lab-grid');for(var r=0;r<=rows;r++)s+=line(x,y+r*cell,x+cols*cell,y+r*cell,'lab-grid');return s;}
  function dots(count,cols,startX,startY,gap){var s='';for(var i=0;i<count;i++)s+=circle(startX+(i%cols)*gap,startY+Math.floor(i/cols)*gap,Math.min(12,gap*.28),i%2?'lab-accent':'lab-teal');return s;}
  function result(svg,equation,observation,status,mini,observationEs,statusEs){return{svg:svg,equation:equation,observation:observation,observationEs:observationEs,status:status,statusEs:statusEs,mini:mini||Math.min(18,Math.max(3,parseInt(equation,10)||8))};}
  function spanishCopy(topic,v){
    if(topic==='exponents')return['El exponente indica cuántos factores iguales se usan.',v.base+' elevado a la potencia '+v.power+' es '+Math.pow(v.base,v.power)+'.'];
    if(topic==='ratios')return['Las dos cantidades se multiplican por la misma cantidad de lotes.','La razón entre las cantidades es '+(v.batches*v.blue)+' a '+(v.batches*3)+'.'];
    if(topic==='equations')return['Quitar la misma cantidad de ambos lados mantiene la balanza equilibrada.','El valor de x es '+v.unknown+'.'];
    if(topic==='inequalities')return['El punto '+v.test+(v.test>v.boundary?' pertenece':' no pertenece')+' al conjunto solución sombreado.','El punto de prueba '+v.test+(v.test>v.boundary?' sí funciona.':' no funciona.')];
    if(topic==='properties')return['Dividir el arreglo en partes no cambia la cantidad total de cuadrados.','Área total: '+(v.rows*(v.left+v.right))+' unidades cuadradas.'];
    if(topic==='expressions')return['Las fichas largas representan x; las pequeñas representan unidades.',v.coefficient+' fichas de variable y '+v.constant+' fichas de unidad.'];
    if(topic==='area')return['El área cuenta todos los cuadrados que están dentro de la figura.','Área: '+(v.width*v.height)+' unidades cuadradas.'];
    if(topic==='volume')return['Cada capa tiene largo × ancho cubos.','Volumen: '+(v.length*v.width*v.height)+' unidades cúbicas.'];
    if(topic==='surface-area')return['Las caras opuestas tienen las mismas medidas y áreas.','Área de superficie: '+(2*(v.length*v.width+v.length*v.height+v.width*v.height))+' unidades cuadradas.'];
    if(topic==='statistics')return['Una mayor dispersión aleja los puntos exteriores del centro.','Seis datos están centrados cerca de '+v.center+'.'];
    if(topic==='coordinate-plane')return['Muévete primero a lo ancho para hallar x; después sube o baja para hallar y.','Punto en ('+v.x+', '+v.y+').'];
    if(topic==='number-line')return['Los saltos positivos avanzan a la derecha; los negativos, a la izquierda.','El salto llega a '+(v.point+v.jump)+'.'];
    if(topic==='fractions')return['El denominador indica las partes iguales de cada entero; el numerador cuenta todas las partes sombreadas.',clamp(v.numerator,0,12)+' partes están sombreadas en grupos de '+v.denominator+'.'];
    if(topic==='decimals')return['Cada cuadrito representa una centésima del total.',v.hundredths+' centésimos están sombreados.'];
    if(topic==='division'){var q=Math.floor((v.dividend||1344)/(v.divisor||12)),rem=(v.dividend||1344)%(v.divisor||12);return['Algoritmo de división larga: dividir, multiplicar, restar y bajar (DMSB).',(v.dividend||1344)+' ÷ '+(v.divisor||12)+' = '+q+(rem?' con residuo '+rem:'')+' · Comprobación: '+(v.divisor||12)+' × '+q+(rem?' + '+rem:'')+' = '+(v.dividend||1344)+'.'];}
    return['Los grupos iguales conectan un dibujo con la multiplicación.',(v.groups*v.items)+' objetos en total.'];
  }
  function render(topic,v){
    var body='',eq='',obs='',status='',mini=8;
    if(topic==='exponents'){var total=Math.pow(v.base,v.power);for(var i=0;i<v.power;i++){body+=rect(70+i*105,92,72,72,i%2?'lab-accent':'lab-teal',14)+text(106+i*105,138,String(v.base),'lab-big','middle');if(i<v.power-1)body+=text(160+i*105,138,'×','lab-big','middle');}body+=text(280,220,'Multiply '+v.base+' a total of '+v.power+' times','lab-label','middle');eq=Array(v.power).fill(v.base).join(' × ')+' = '+total;obs='The exponent tells how many equal factors to use.';status=v.base+' to the power of '+v.power+' equals '+total;mini=v.power;}
    else if(topic==='ratios'){var a=v.batches*v.blue,b=v.batches*3;body+=dots(a,v.blue,90,72,36)+dots(b,3,350,72,36)+text(150,224,a+' blue','lab-big','middle')+text(410,224,b+' coral','lab-big','middle')+text(280,46,v.batches+' equivalent batch'+(v.batches===1?'':'es'),'lab-label','middle');eq=a+' : '+b+' = '+v.blue+' : 3';obs='Both parts are multiplied by the same number of batches.';status='The ratio is '+a+' to '+b;mini=Math.min(18,a+b);}
    else if(topic==='equations'){var totalEq=v.unknown+v.add;body+=line(90,105,470,105)+line(280,105,280,235)+rect(235,235,90,18,'lab-sun',6)+rect(80,125,180,70,'lab-teal',14)+rect(300,125,180,70,'lab-accent',14)+text(170,167,'x  +  '+v.add,'lab-big','middle')+text(390,167,String(totalEq),'lab-big','middle')+text(280,58,'Both sides have the same value','lab-label','middle');eq='x + '+v.add+' = '+totalEq+'  →  x = '+v.unknown;obs='Removing the same amount from both sides keeps the scale balanced.';status='The unknown value is '+v.unknown;mini=v.add;}
    else if(topic==='inequalities'){var start=70,step=42,y=145;body+=line(start,y,start+10*step,y);for(var ni=-5;ni<=5;ni++){var nx=start+(ni+5)*step;body+=line(nx,y-8,nx,y+8,'lab-axis')+text(nx,y+30,String(ni),'lab-small','middle');}var bx=start+(v.boundary+5)*step;body+='<rect x="'+bx+'" y="125" width="'+(start+10*step-bx)+'" height="40" fill="var(--fm-m-part)" opacity=".28"/>'+circle(bx,y,11,'lab-accent');var tx=start+(v.test+5)*step;body+=circle(tx,82,12,v.test>v.boundary?'lab-teal':'lab-sun')+line(tx,94,tx,126,'lab-axis')+text(280,52,'Shaded values are greater than '+v.boundary,'lab-label','middle');eq='x > '+v.boundary;obs=v.test+(v.test>v.boundary?' is':' is not')+' in the shaded solution set.';status='Test point '+v.test+(v.test>v.boundary?' works':' does not work');mini=Math.abs(v.test-v.boundary)+2;}
    else if(topic==='properties'){var cols=v.left+v.right,cell=Math.min(34,300/cols),gx=130,gy=58;body+=gridLines(gx,gy,cols,v.rows,cell);body+='<rect x="'+gx+'" y="'+gy+'" width="'+(v.left*cell)+'" height="'+(v.rows*cell)+'" fill="var(--fm-m-part)" opacity=".55"/><rect x="'+(gx+v.left*cell)+'" y="'+gy+'" width="'+(v.right*cell)+'" height="'+(v.rows*cell)+'" fill="var(--fm-m-unknown)" opacity=".55"/>';body+=text(280,245,v.rows+' rows split into '+v.left+' and '+v.right+' columns','lab-label','middle');eq=v.rows+'('+v.left+' + '+v.right+') = '+(v.rows*v.left)+' + '+(v.rows*v.right)+' = '+(v.rows*cols);obs='Splitting the array does not change its total number of squares.';status='Total area: '+(v.rows*cols)+' square units';mini=Math.min(18,v.rows*cols);}
    else if(topic==='expressions'){for(var xt=0;xt<v.coefficient;xt++)body+=rect(55+xt*76,65,54,120,xt%2?'lab-accent':'lab-teal',9)+text(82+xt*76,135,'x','lab-big','middle');body+=dots(v.constant,5,135,225,33)+text(280,42,'Algebra tiles','lab-label','middle');eq=v.coefficient+'x + '+v.constant;obs='Long tiles represent x; small tiles represent units.';status=v.coefficient+' variable tiles and '+v.constant+' unit tiles';mini=v.coefficient+v.constant;}
    else if(topic==='area'){var cellA=Math.min(30,300/v.width,150/v.height),ax=130,ay=52;body+=gridLines(ax,ay,v.width,v.height,cellA)+'<rect x="'+ax+'" y="'+ay+'" width="'+(v.width*cellA)+'" height="'+(v.height*cellA)+'" fill="var(--fm-m-part)" opacity=".38"/>';body+=text(ax+v.width*cellA/2,ay+v.height*cellA+35,v.width+' columns','lab-label','middle')+text(75,ay+v.height*cellA/2,v.height+' rows','lab-label','middle');eq=v.width+' × '+v.height+' = '+(v.width*v.height)+' square units';obs='Area counts every square inside the shape.';status='Area: '+(v.width*v.height)+' square units';mini=Math.min(18,v.width*v.height);}
    else if(topic==='volume'){var layer=v.length*v.width,totalV=layer*v.height;for(var z=0;z<v.height;z++){var ox=105+z*18,oy=165-z*30;body+='<polygon points="'+ox+','+oy+' '+(ox+v.length*38)+','+oy+' '+(ox+v.length*38+v.width*18)+','+(oy-v.width*18)+' '+(ox+v.width*18)+','+(oy-v.width*18)+'" fill="'+(z%2?'var(--fm-m-unknown)':'var(--fm-m-part)')+'" opacity=".52" stroke="var(--fm-primary)" stroke-width="2"/>';}body+=text(280,45,v.height+' layer'+(v.height===1?'':'s')+' · '+layer+' cubes each','lab-label','middle')+text(280,242,totalV+' unit cubes','lab-big','middle');eq=v.length+' × '+v.width+' × '+v.height+' = '+totalV+' cubic units';obs='Each layer has length × width cubes.';status='Volume: '+totalV+' cubic units';mini=Math.min(18,totalV);}
    else if(topic==='surface-area'){var scale=18,l=v.length*scale,w=v.width*scale,h=v.height*scale,cx=280,cy=135;body+=rect(cx-l/2,cy-h/2,l,h,'lab-teal')+rect(cx-l/2,cy-h/2-w,l,w,'lab-sun')+rect(cx-l/2,cy+h/2,l,w,'lab-sun')+rect(cx-l/2-w,cy-h/2,w,h,'lab-accent')+rect(cx+l/2,cy-h/2,w,h,'lab-accent')+rect(cx-l/2,cy+h/2+w,l,w,'lab-teal');var sa=2*(v.length*v.width+v.length*v.height+v.width*v.height);body+=text(280,45,'Six faces unfold into one net','lab-label','middle')+text(280,255,'Add every face','lab-label','middle');eq='2('+v.length+'×'+v.width+' + '+v.length+'×'+v.height+' + '+v.width+'×'+v.height+') = '+sa;obs='Opposite faces have matching dimensions and areas.';status='Surface area: '+sa+' square units';mini=6;}
    else if(topic==='statistics'){var vals=[v.center-v.spread,v.center-1,v.center,v.center,v.center+1,v.center+v.spread];var counts={},dataMin=Math.min.apply(null,vals)-1,dataMax=Math.max.apply(null,vals)+1,dataSpan=dataMax-dataMin;vals.forEach(function(n){counts[n]=(counts[n]||0)+1;});body+=line(70,220,490,220);for(var sn=dataMin;sn<=dataMax;sn++){var sx=70+(sn-dataMin)*(420/dataSpan);body+=line(sx,212,sx,228,'lab-axis')+text(sx,250,String(sn),'lab-small','middle');}Object.keys(counts).forEach(function(k){for(var di=0;di<counts[k];di++)body+=circle(70+(Number(k)-dataMin)*(420/dataSpan),195-di*32,11,Number(k)===v.center?'lab-accent':'lab-teal');});body+=text(280,45,'Data values: '+vals.join(', '),'lab-label','middle');eq='center = '+v.center+' · range = '+(Math.max.apply(null,vals)-Math.min.apply(null,vals));obs='A larger spread moves the outside dots farther from the center.';status='Six data points centered near '+v.center;mini=6;}
    else if(topic==='coordinate-plane'){var ox=280,oy=140,st=22;for(var gi=-5;gi<=5;gi++){body+=line(ox+gi*st,30,ox+gi*st,250,'lab-grid')+line(170,oy+gi*st,390,oy+gi*st,'lab-grid');}body+=line(160,oy,400,oy)+line(ox,20,ox,260);body+='<g font-size="11">'+text(ox-4,oy+14,'0','lab-small','end');for(var ci=-5;ci<=5;ci++){if(ci)body+=text(ox+ci*st,oy+14,String(ci),'lab-small','middle')+text(ox-4,oy-ci*st+4,String(ci),'lab-small','end');}body+='</g>'+circle(ox+v.x*st,oy-v.y*st,13,'lab-accent')+line(ox,oy-v.y*st,ox+v.x*st,oy-v.y*st,'lab-grid')+line(ox+v.x*st,oy,ox+v.x*st,oy-v.y*st,'lab-grid')+text(ox+v.x*st+18,oy-v.y*st-10,'('+v.x+', '+v.y+')','lab-label');eq='(x, y) = ('+v.x+', '+v.y+')';obs='Move across for x first, then move up or down for y.';status='Point at '+v.x+', '+v.y;mini=Math.abs(v.x)+Math.abs(v.y)+2;}
    else if(topic==='number-line'){var nstart=70,nstep=14,ny=150;body+=line(nstart,ny,nstart+30*nstep,ny);for(var nn=-15;nn<=15;nn++){var xx=nstart+(nn+15)*nstep;body+=line(xx,ny-7,xx,ny+7,'lab-axis');if(nn%5===0)body+=text(xx,ny+28,String(nn),'lab-small','middle');}var end=v.point+v.jump,p1=nstart+(v.point+15)*nstep,p2=nstart+(end+15)*nstep;body+=circle(p1,ny,12,'lab-teal')+circle(p2,ny,12,'lab-accent')+'<path d="M'+p1+' 115 Q'+((p1+p2)/2)+' 68 '+p2+' 115" fill="none" stroke="var(--fm-m-unknown-edge)" stroke-width="5"/>';body+=text(280,48,'Start '+v.point+' · jump '+v.jump,'lab-label','middle');eq=v.point+(v.jump>=0?' + ':' − ')+Math.abs(v.jump)+' = '+end;obs='Positive jumps move right; negative jumps move left.';status='The jump lands on '+end;mini=Math.abs(v.jump)+3;}
    else if(topic==='fractions'){var den=v.denominator,num=clamp(v.numerator,0,12),barCount=Math.max(1,Math.ceil(num/den)),bw=380/den,barH=Math.min(38,150/barCount),barGap=8,fy=64;for(var fb=0;fb<barCount;fb++){for(var fi=0;fi<den;fi++){var part=fb*den+fi;body+=rect(90+fi*bw,fy+fb*(barH+barGap),bw,barH,part<num?'lab-teal':'lab-sun',0);}}body+=text(280,42,num+' shaded parts · '+den+' equal parts per whole','lab-label','middle')+text(280,250,num+'/'+den,'lab-big','middle');eq=num+' / '+den;obs='The denominator sets equal parts in each whole; the numerator counts all shaded parts.';status=num+' parts are shaded in groups of '+den;mini=Math.min(18,Math.max(den,num));}
    else if(topic==='decimals'){var hv=v.hundredths,cellD=18,dx=190,dy=38;body+=gridLines(dx,dy,10,10,cellD);for(var hi=0;hi<hv;hi++)body+='<rect x="'+(dx+(hi%10)*cellD)+'" y="'+(dy+Math.floor(hi/10)*cellD)+'" width="'+cellD+'" height="'+cellD+'" fill="'+(hi%10===0?'var(--fm-m-unknown)':'var(--fm-m-part)')+'" opacity=".75"/>';body+=text(110,126,(hv/100).toFixed(2),'lab-big','middle')+text(450,126,hv+'%','lab-big','middle');eq=hv+'/100 = '+(hv/100).toFixed(2)+' = '+hv+'%';obs='Each small square is one hundredth of the whole grid.';status=hv+' hundredths are shaded';mini=Math.min(18,Math.ceil(hv/6));}
    else if(topic==='division'){var dNum=clamp(v.dividend||1344,10,9999),qDiv=clamp(v.divisor||12,1,99),quot=Math.floor(dNum/qDiv),rem=dNum%qDiv,curStep=clamp(v.step||4,1,4);body+=rect(30,30,500,220,'lab-sun',16);body+=text(140,88,String(qDiv),'lab-big','end')+line(150,55,150,102,'lab-axis')+line(150,55,340,55,'lab-axis')+text(165,88,String(dNum),'lab-big','start')+text(165,46,curStep>=1?String(quot):'?','lab-big','start');var stepLetters=['D','M','S','B'],stepLabels=['Divide','Multiply','Subtract','Bring down'],stepNames=['1. D — Divide: determine quotient digit','2. M — Multiply: multiply quotient digit × divisor','3. S — Subtract: find difference (must be < divisor)','4. B — Bring down: bring next digit down and repeat'];for(var si=0;si<4;si++){var px=45+si*118,py=120,isAct=(si+1)===curStep;body+=rect(px,py,110,34,isAct?'lab-accent':(si+1<curStep?'lab-teal':'lab-sun'),8)+circle(px+16,py+17,10,isAct?'lab-sun':'lab-teal')+text(px+16,py+22,stepLetters[si],'lab-small','middle')+text(px+34,py+22,stepLabels[si],'lab-small','start');}body+=text(280,188,stepNames[curStep-1],'lab-label','middle')+text(280,225,dNum+' ÷ '+qDiv+' = '+quot+(rem>0?' R '+rem:''),'lab-big','middle');eq=dNum+' ÷ '+qDiv+' = '+quot+(rem>0?' R '+rem:'');obs='Long division standard algorithm: Divide → Multiply → Subtract → Bring down (DMSB).';status=dNum+' ÷ '+qDiv+' = '+quot+(rem>0?' with remainder '+rem:'')+' · Check: '+qDiv+' × '+quot+(rem>0?' + '+rem:'')+' = '+dNum;mini=4;}
    else{var total=v.groups*v.items;for(var gr=0;gr<v.groups;gr++){body+=rect(45+gr*82,70,66,130,gr%2?'lab-accent':'lab-teal',14)+text(78+gr*82,58,'Group '+(gr+1),'lab-small','middle')+dots(v.items,2,66+gr*82,95,25);}eq=v.groups+' × '+v.items+' = '+total;obs='Equal groups connect a picture to multiplication.';status=total+' items in all';mini=Math.min(18,total);}
    var es=spanishCopy(topic,v);return result(svgWrap(body,status||'Interactive math visual',eq),eq,obs,status,mini,es[0],es[1]);
  }
  function values(lab){var out={};lab.querySelectorAll('[data-lab-input]').forEach(function(input){out[input.getAttribute('data-lab-input')]=Number(input.value);});return out;}
  function update(lab){var v=values(lab),topic=lab.getAttribute('data-visual-lab')||'fallback',r=render(topic,v);lab.querySelector('[data-lab-stage]').innerHTML=r.svg;lab.querySelector('[data-lab-equation]').textContent=r.equation;lab.querySelector('[data-lab-observation] .lang-en').textContent=r.observation;lab.querySelector('[data-lab-observation] .lang-es').textContent=r.observationEs;lab.querySelector('[data-lab-status] .lang-en').textContent=r.status;lab.querySelector('[data-lab-status] .lang-es').textContent=r.statusEs;lab.querySelectorAll('[data-lab-output]').forEach(function(o){o.value=v[o.getAttribute('data-lab-output')];o.textContent=v[o.getAttribute('data-lab-output')];});var mini=lab.querySelector('[data-lab-mini]');mini.innerHTML='';for(var i=0;i<r.mini;i++){var dot=document.createElement('span');dot.className='mini-dot';mini.appendChild(dot);}}
  function init(lab){var initial={};lab.querySelectorAll('[data-lab-input]').forEach(function(input){initial[input.getAttribute('data-lab-input')]=input.value;input.addEventListener('input',function(){lab.querySelectorAll('[data-preset]').forEach(function(b){b.classList.remove('is-active');});update(lab);});});lab.querySelectorAll('[data-preset]').forEach(function(btn){btn.addEventListener('click',function(){try{var vals=JSON.parse(btn.getAttribute('data-preset'));lab.querySelectorAll('[data-preset]').forEach(function(b){b.classList.remove('is-active');});btn.classList.add('is-active');Object.keys(vals).forEach(function(k){var inp=lab.querySelector('[data-lab-input="'+k+'"]');if(inp)inp.value=vals[k];});update(lab);}catch(e){}});});lab.querySelector('[data-lab-reset]').addEventListener('click',function(){lab.querySelectorAll('[data-preset]').forEach(function(b){b.classList.remove('is-active');});lab.querySelectorAll('[data-lab-input]').forEach(function(input){input.value=initial[input.getAttribute('data-lab-input')];});update(lab);});lab.querySelector('[data-lab-random]').addEventListener('click',function(){lab.querySelectorAll('[data-preset]').forEach(function(b){b.classList.remove('is-active');});lab.querySelectorAll('[data-lab-input]').forEach(function(input){var min=Number(input.min),max=Number(input.max);input.value=Math.floor(Math.random()*(max-min+1))+min;});update(lab);});update(lab);}
  function initAll(){document.querySelectorAll('[data-visual-lab]').forEach(function(lab){if(lab.getAttribute('data-visual-ready')||lab.querySelector('[data-lesson-model-host]'))return;lab.setAttribute('data-visual-ready','1');init(lab);});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAll);else initAll();
})();


(function(){
  function init(){document.querySelectorAll('[data-same-value]').forEach(function(lab){if(lab.dataset.ready)return;lab.dataset.ready='1';var key='hw_same_value_6-6';try{var saved=JSON.parse(localStorage.getItem(key)||'{}');if(saved.x)lab.querySelector('[data-sv-x]').value=saved.x;if(saved.frame)lab.querySelector('[data-sv-frame]').value=saved.frame;}catch(e){}
    var tiles=Array.from(lab.querySelectorAll('[data-sv-tile]'));function mark(tile,on){tile.setAttribute('aria-pressed',String(on));tile.style.backgroundColor=on?'var(--fm-success-tint)':'';tile.style.outline=on?'3px solid var(--fm-primary)':'';}tiles.forEach(function(tile,i){if(saved.selected&&saved.selected.indexOf(i)>=0)mark(tile,true);});
    function persist(){try{localStorage.setItem(key,JSON.stringify({x:lab.querySelector('[data-sv-x]').value,frame:lab.querySelector('[data-sv-frame]').value,selected:tiles.map(function(t,i){return t.getAttribute('aria-pressed')==='true'?i:-1;}).filter(function(i){return i>=0;})}));}catch(e){}}
    function values(){var x=Math.max(0,Math.min(20,Number(lab.querySelector('[data-sv-x]').value)||0));lab.querySelector('[data-sv-values]').textContent='x = '+x+': 2x + 3 = '+(2*x+3)+'; 3x + 2 = '+(3*x+2);persist();}
    lab.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-sv-tile')){mark(b,b.getAttribute('aria-pressed')!=='true');persist();return;}if(b.dataset.svAnswer){if(tiles.filter(function(t){return t.getAttribute('aria-pressed')==='true';}).length!==9){lab.querySelector('[data-sv-feedback]').textContent='Select all nine tiles in the three groups before matching an expression.';return;}lab.querySelector('[data-sv-feedback]').textContent=b.dataset.svAnswer==='3x+6'?'Correct: three x-tiles and six unit tiles make 3x + 6.':'Count all three x-tiles and all six unit tiles, then try again.';}if(b.dataset.svClaim){var x=Number(lab.querySelector('[data-sv-x]').value),valid=x!==1&&(2*x+3)!==(3*x+2);lab.querySelector('[data-sv-claim-feedback]').textContent=b.dataset.svClaim==='sometimes'&&valid?'Good revision. At x = '+x+', 2x + 3 = '+(2*x+3)+' while 3x + 2 = '+(3*x+2)+'.':'Try a value other than 1 and compare both results before revising your claim.';}if(b.dataset.svFresh){lab.querySelector('[data-sv-fresh-feedback]').textContent=b.dataset.svFresh==='different'?'Correct: at x = 2, 4x + 1 = 9 and 4(x + 1) = 12.':'At x = 2, compare 9 with 12, then revise.';}});
    lab.querySelector('[data-sv-x]').addEventListener('input',values);lab.querySelector('[data-sv-frame]').addEventListener('input',persist);values();});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();


/* ── Math keypad ─────────────────────────────────────────────────────────────
   Inserts math symbols at the caret of whichever answer field has focus. Only
   symbols the shared answer matcher understands are offered, so nothing a
   family can tap here can turn a correct answer red. */
var MATHPAD_SELECTOR =
  "input.custom-input:not([type=\"hidden\"]), input.table-input, input.ladder-input" + ", " + "textarea.custom-textarea";
var MATHPAD_OFF_KEY = "hw_mathpad_off";
var mathpadTarget = null;
var mathpadDismissed = false;

try {
  mathpadDismissed = localStorage.getItem(MATHPAD_OFF_KEY) === "1";
} catch (e) {}

function mathpadEl() {
  return document.getElementById("math_keypad");
}

function mathpadEsc(text) {
  return String(text == null ? "" : text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* Render the typed answer the way it is meant to read: 3/4 stacked, 2^3 as a
   power. Display only — the field still holds the plain text that gets graded. */
function mathpadPretty(raw) {
  var text = String(raw == null ? "" : raw);
  if (!text.trim()) return "";
  var html = mathpadEsc(text);
  html = html.replace(/(\d+(?:\.\d+)?)\s*\^\s*(-?\d+)/g, function (whole, base, power) {
    return base + "<sup>" + power + "</sup>";
  });
  html = html.replace(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/g, function (whole, num, den) {
    return (
      '<span class="mathpad-frac"><span class="mathpad-frac-num">' +
      num +
      '</span><span class="mathpad-frac-den">' +
      den +
      "</span></span>"
    );
  });
  return html;
}

function mathpadUpdatePreview() {
  var preview = document.getElementById("mathpad_preview");
  if (!preview) return;
  preview.innerHTML = mathpadTarget ? mathpadPretty(mathpadTarget.value) : "";
  preview.scrollLeft = preview.scrollWidth;
}

/* Keep the sticky Check bar and the end of the page clear of the open keypad. */
function mathpadSyncHeight() {
  var pad = mathpadEl();
  if (!pad || pad.hidden) {
    document.body.classList.remove("mathpad-open");
    document.body.style.removeProperty("--mathpad-h");
    if (typeof syncHomeworkChromeHeights === "function") syncHomeworkChromeHeights();
    return;
  }
  document.body.classList.add("mathpad-open");
  document.body.style.setProperty("--mathpad-h", pad.offsetHeight + "px");
  if (typeof syncHomeworkChromeHeights === "function") syncHomeworkChromeHeights();
}

/* A phone's on-screen keyboard shrinks the VISUAL viewport but not the layout
   viewport, so a bottom-fixed panel sits behind it. Lift the keypad by the
   difference so it rides on top of the keyboard where it can be reached. */
function mathpadSyncViewport() {
  var pad = mathpadEl();
  if (!pad) return;
  var vv = window.visualViewport;
  if (!vv) return;
  var lift = window.innerHeight - vv.height - vv.offsetTop;
  pad.style.transform = lift > 1 ? "translateY(" + -lift + "px)" : "";
}

function mathpadSetTarget(field) {
  if (mathpadTarget && mathpadTarget !== field) {
    mathpadTarget.classList.remove("mathpad-active-field");
  }
  mathpadTarget = field || null;
  if (mathpadTarget) mathpadTarget.classList.add("mathpad-active-field");
}

function showMathKeypad(field) {
  var pad = mathpadEl();
  if (!pad) return;
  mathpadSetTarget(field);
  var fab = document.getElementById("mathpad_fab");
  if (mathpadDismissed) {
    if (fab) fab.hidden = false;
    return;
  }
  if (fab) fab.hidden = true;
  pad.hidden = false;
  mathpadSyncHeight();
  mathpadSyncViewport();
  mathpadUpdatePreview();
}

function hideMathKeypad() {
  var pad = mathpadEl();
  if (!pad) return;
  mathpadDismissed = true;
  try {
    localStorage.setItem(MATHPAD_OFF_KEY, "1");
  } catch (e) {}
  pad.hidden = true;
  mathpadSyncHeight();
  var fab = document.getElementById("mathpad_fab");
  if (fab) fab.hidden = !mathpadTarget;
}

function reopenMathKeypad() {
  mathpadDismissed = false;
  try {
    localStorage.removeItem(MATHPAD_OFF_KEY);
  } catch (e) {}
  var fab = document.getElementById("mathpad_fab");
  if (fab) fab.hidden = true;
  var pad = mathpadEl();
  if (pad) {
    pad.hidden = false;
    mathpadSyncHeight();
    mathpadSyncViewport();
    mathpadUpdatePreview();
  }
  if (mathpadTarget) mathpadTarget.focus();
}

function mathpadCloseAll() {
  var pad = mathpadEl();
  if (pad) pad.hidden = true;
  var fab = document.getElementById("mathpad_fab");
  if (fab) fab.hidden = true;
  mathpadSetTarget(null);
  mathpadSyncHeight();
}

/* Splice text in at the caret and let the field's own oninput handlers
   (saveState, updateProgress) run exactly as if it had been typed. */
function mathpadInsert(text, caretBack) {
  var field = mathpadTarget;
  if (!field) return;
  var start = field.selectionStart;
  var end = field.selectionEnd;
  if (start == null || end == null) {
    start = field.value.length;
    end = start;
  }
  field.value = field.value.slice(0, start) + text + field.value.slice(end);
  var caret = start + text.length - (caretBack || 0);
  field.focus();
  try {
    field.setSelectionRange(caret, caret);
  } catch (e) {}
  field.dispatchEvent(new Event("input", { bubbles: true }));
  mathpadUpdatePreview();
}

function mathpadBackspace() {
  var field = mathpadTarget;
  if (!field) return;
  var start = field.selectionStart;
  var end = field.selectionEnd;
  if (start == null || end == null) {
    start = field.value.length;
    end = start;
  }
  if (start === end) {
    if (start === 0) return;
    start -= 1;
  }
  field.value = field.value.slice(0, start) + field.value.slice(end);
  field.focus();
  try {
    field.setSelectionRange(start, start);
  } catch (e) {}
  field.dispatchEvent(new Event("input", { bubbles: true }));
  mathpadUpdatePreview();
}

function mathpadSelectGroup(id) {
  var pad = mathpadEl();
  if (!pad) return;
  var tabs = pad.querySelectorAll(".mathpad-tab");
  for (var i = 0; i < tabs.length; i++) {
    var on = tabs[i].getAttribute("data-mathpad-group") === id;
    tabs[i].classList.toggle("is-active", on);
    tabs[i].setAttribute("aria-selected", on ? "true" : "false");
  }
  var panels = pad.querySelectorAll("[data-mathpad-panel]");
  for (var j = 0; j < panels.length; j++) {
    panels[j].hidden = panels[j].getAttribute("data-mathpad-panel") !== id;
  }
  mathpadSyncHeight();
}

(function initMathKeypad() {
  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }
  ready(function () {
    var pad = mathpadEl();
    if (!pad) return;

    /* Tapping a key must not move focus off the field being written into.
       preventDefault on mousedown is enough for that on both pointer and
       touch; cancelling touchstart would also cancel the click that follows
       it on iOS, which would leave the keypad inert on the phones most of
       these families use. */
    pad.addEventListener("mousedown", function (event) {
      if (event.target.closest(".mathpad-key, .mathpad-util, .mathpad-tab")) {
        event.preventDefault();
      }
    });

    pad.addEventListener("click", function (event) {
      var tab = event.target.closest(".mathpad-tab");
      if (tab) {
        mathpadSelectGroup(tab.getAttribute("data-mathpad-group"));
        return;
      }
      var action = event.target.closest("[data-mathpad-action]");
      if (action) {
        if (action.getAttribute("data-mathpad-action") === "backspace") mathpadBackspace();
        else hideMathKeypad();
        return;
      }
      var key = event.target.closest(".mathpad-key");
      if (!key) return;
      mathpadInsert(key.getAttribute("data-ins"), Number(key.getAttribute("data-caret")) || 0);
    });

    document.addEventListener("focusin", function (event) {
      var node = event.target;
      if (!node || !node.closest) return;
      var field = node.closest(MATHPAD_SELECTOR);
      if (field) {
        showMathKeypad(field);
      } else if (!node.closest(".mathpad, .mathpad-fab")) {
        mathpadCloseAll();
      }
    });

    document.addEventListener("input", function (event) {
      if (mathpadTarget && event.target === mathpadTarget) mathpadUpdatePreview();
    });

    window.addEventListener("resize", mathpadSyncHeight);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", mathpadSyncViewport);
      window.visualViewport.addEventListener("scroll", mathpadSyncViewport);
    }
  });
})();


/* Tonight flow boot: loads nothing unless the flow is on for this device. */
(function () {
// Tonight Mode: the pure rules of the one-card-at-a-time flow on the family homework page.
//
// No DOM, no storage, no network: the same code runs in the page (inlined into the hashed runtime by
// scripts/lib/homework-tonight.mjs), in the gate and in the tests. The page owns WHICH problems a time choice
// selects (setHomeworkRoute in the core bundle, from the lesson's authored problems); this file never selects,
// writes or scores a problem. It only decides what the flow shows around them.

const FLAG = "family_tonight_flow";
const DEVICE_KEY = "ewl-tonight";
const RING_RADIUS = 20;
const TIME_CHOICES = ["3", "5", "10"];

/** Length of the ring's circle in SVG user units. */
const ringCircumference = () => 2 * Math.PI * RING_RADIUS;

/** stroke-dashoffset that shows `done` of `total` steps (0 = empty ring, total = full ring). */
function ringOffset(done, total) {
  const n = Math.max(1, Math.floor(total) || 1);
  const d = Math.min(n, Math.max(0, Math.floor(done) || 0));
  return Number((ringCircumference() * (1 - d / n)).toFixed(3));
}

/** Index of the first card a family has not finished, -1 when every card is finished. */
function firstOpenIndex(finished) {
  return finished.findIndex((f) => !f);
}

/**
 * What "keep going" asks for after the chosen time is used up: the next longer time, then every core problem,
 * then nothing. `canShowAll` is whether the page still has core problems set aside.
 */
function nextStep(minutes, canShowAll) {
  if (minutes === "3") return "5";
  if (minutes === "5") return "10";
  return canShowAll ? "all" : null;
}

/** `?tonight=on` / `?tonight=off` from a query string, else null. */
function tonightParam(search) {
  const m = /[?&]tonight=(on|off)(?:&|#|$)/.exec(String(search ?? ""));
  return m ? m[1] : null;
}

/**
 * Whether the flow runs on this device. A device's own choice (the query string, remembered) beats the flag in
 * both directions; the flag decides only when the device has not chosen.
 */
function flowEnabled({ param, stored, flag }) {
  const choice = param || stored;
  if (choice === "on") return true;
  if (choice === "off") return false;
  return flag === true;
}

/** Fill `{name}` placeholders. Unknown names stay visible so a typo fails a test instead of printing blank. */
function fill(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (all, k) =>
    Object.prototype.hasOwnProperty.call(vars ?? {}, k) ? String(vars[k]) : all,
  );
}

/** The language a phrase peeks into: the other one. */
const otherLang = (lang) => (lang === "es" ? "en" : "es");

/**
 * The language to show a peek for, given the page's mode. Side by side already shows both, so there is
 * nothing to peek at.
 */
function peekTarget(mode) {
  if (mode === "en") return "es";
  if (mode === "es") return "en";
  return null;
}

  var url = "/assets/homework/homework-tonight-092bdfe156.bundle.js";
  var param = tonightParam(window.location.search);
  var stored = null;
  try {
    if (param) window.localStorage.setItem(DEVICE_KEY, param);
    stored = window.localStorage.getItem(DEVICE_KEY);
  } catch (e) {}
  function load() {
    var s = document.createElement('script');
    s.src = url;
    s.defer = true;
    document.head.appendChild(s);
  }
  function decide(flag) { if (flowEnabled({ param: param, stored: stored, flag: flag })) load(); }
  if (param || stored === 'on' || stored === 'off') return decide(false);
  var cached = null;
  try { cached = JSON.parse(window.sessionStorage.getItem('ewl-tonight-flag')); } catch (e) {}
  if (cached && Date.now() - cached.t < 600000) return decide(cached.v === true);
  if (typeof window.fetch !== 'function') return;
  window.fetch('/api/flags', { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (b) {
      var on = Boolean(b && b.flags && b.flags[FLAG] === true);
      try { window.sessionStorage.setItem('ewl-tonight-flag', JSON.stringify({ t: Date.now(), v: on })); } catch (e) {}
      decide(on);
    })
    .catch(function () {});
})();

// Sound engine
let soundEnabled = true;
let audioCtx = null;
let currentStreak = 0;

/* How many times each problem has been checked, so a multiple-choice question
   can coach before it answers itself.
   The page used to reveal on the FIRST wrong tap: it turned the chosen option
   red, the right one green, and printed the full walkthrough — and its own
   Parent Coach line then asked "why does the highlighted green choice fit
   best?", which only makes sense once the answer is already exposed. A family
   guessing gets the answer for free, and the page's own framing ("Ask
   questions — let your student do the thinking") stops being true at the first
   mistake. Now: attempt 1 wrong shows the trap written for THAT choice and
   invites another go; attempt 2 reveals, and so does the explicit
   "Show me how" button, because a stuck family should never have to burn a
   wrong answer to get help. */
const problemAttempts = {};
const revealForced = {};
function revealIsDue(idx) {
  return (problemAttempts[idx] || 0) >= 3 || revealForced[idx] === true;
}
function forceReveal(idx) {
  revealForced[idx] = true;
  checkProblem(idx);
}

/* The lesson's own worked example, added to Hint 2. Built with textContent, never
   innerHTML, because it is authored lesson text. */
function appendWorkedExample(host) {
  const w = window.__HW_WORKED__;
  if (!w || !w.lines || !w.lines.length) return;
  const box = document.createElement("div");
  box.className = "exp-worked";
  const head = document.createElement("strong");
  head.textContent = "📘 " + pickLangText("Worked example from tonight's lesson", "Ejemplo resuelto de la lección de esta noche") +
    (w.title ? " — " + pickLangText(w.title, w.titleEs) : "");
  box.appendChild(head);
  const list = document.createElement("ol");
  const spanish = document.body.classList.contains("lang-mode-es") && w.linesEs;
  (spanish ? w.linesEs : w.lines).forEach((line) => {
    const li = document.createElement("li");
    li.textContent = line;
    list.appendChild(li);
  });
  box.appendChild(list);
  const note = document.createElement("p");
  note.className = "exp-worked-note";
  note.textContent = pickLangText("This is a different problem. Use the same steps on yours.", "Este es otro problema. Usa los mismos pasos en el tuyo.");
  box.appendChild(note);
  host.appendChild(box);
}

/* Matching, sorting and table problems used to answer a wrong try with red marks and nothing
   else, which is a dead end at a kitchen table. Same three-step ladder as multiple choice:
   1 look again, 2 see the lesson's worked example, 3 open the answer key to compare. Only a
   real try counts: an empty problem is not an attempt. */
function hasRealAttempt(section, type) {
  if (type === "fill-table") return Array.from(section.querySelectorAll(".table-input")).some((i) => i.value.trim() !== "");
  if (type === "matching-game") return Array.from(section.querySelectorAll(".matching-select")).some((s) => s.value !== "");
  if (type === "drag-sort") return section.dataset.problemSubtype === "drag-order" || !!section.querySelector(".drag-column .drag-card");
  return false;
}

function escalateHint(section, idx, type) {
  const items = section.querySelectorAll(".table-input, .matching-select, .drag-card, .drag-order-row");
  const right = section.querySelectorAll(".table-input.is-correct, .matching-select.is-correct, .drag-card.is-correct, .drag-order-row.is-correct").length;
  const attempts = problemAttempts[idx] || 1;
  const tier = revealForced[idx] ? 3 : Math.min(3, attempts);
  const card = document.createElement("div");
  card.className = "visual-explanation-card explanation-box";
  if (tier < 3) card.classList.add("is-nudge");
  card.setAttribute("role", "status");
  const count = right + " / " + items.length + " " + pickLangText("are right.", "están bien.");
  let html = "";
  if (tier === 1) {
    html = '<div class="exp-header"><span>🤔 ' + pickLangText("Hint 1 of 3 — Look again", "Pista 1 de 3 — Mira otra vez") + '</span></div>' +
      '<div class="exp-why">' + count + " " + pickLangText("Look at the ones marked red. What is each one asking for?", "Mira las marcadas en rojo. ¿Qué pide cada una?") + '</div>' +
      '<div class="exp-coach"><strong>💬 ' + pickLangText("Parent Coach Tip:", "Consejo para el tutor:") + '</strong> ' +
      pickLangText("Ask: <em>“How did you decide on this one?”</em> Then change it and check again. The coach ladder below has more help.", "Pregunta: <em>“¿Cómo decidiste esta?”</em> Luego cámbiala y revisa otra vez. La escalera de ayuda de abajo tiene más pistas.") + '</div>';
    section.querySelector(".problem-coach-ladder")?.setAttribute("open", "");
  } else if (tier === 2) {
    html = '<div class="exp-header"><span>💡 ' + pickLangText("Hint 2 of 3 — See it worked", "Pista 2 de 3 — Míralo resuelto") + '</span></div>' +
      '<div class="exp-why">' + count + " " + pickLangText("Read the worked example, then fix the red ones.", "Lee el ejemplo resuelto y corrige las rojas.") + '</div>';
    section.querySelector(".problem-coach-ladder")?.setAttribute("open", "");
  } else {
    html = '<div class="exp-header"><span>🔍 ' + pickLangText("Hint 3 of 3 — Step by step", "Pista 3 de 3 — Paso a paso") + '</span></div>' +
      '<div class="exp-why">' + count + " " + pickLangText("The answer key is open below. Compare it with your work one step at a time, fix what is red, and check again.", "La clave de respuestas está abierta abajo. Compárenla con su trabajo paso a paso, corrijan lo rojo y revisen otra vez.") + '</div>';
    const key = section.querySelector(".hw-answer-key");
    if (key) key.open = true;
  }
  card.innerHTML = html;
  if (tier === 2) appendWorkedExample(card);
  if (tier < 3) {
    const retry = document.createElement("div");
    retry.className = "exp-retry";
    retry.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;";
    retry.innerHTML = '<button type="button" class="btn btn-sm btn-secondary hw-reveal-btn" data-act="forceReveal" data-args="[' + idx + ']">' +
      '<span class="lang-en">Show me how</span><span class="lang-es" lang="es">Muéstrame cómo</span></button>';
    card.appendChild(retry);
  }
  const resultEl = document.getElementById("problem_result_" + idx);
  if (resultEl) resultEl.insertAdjacentElement("afterend", card);
  else section.appendChild(card);
}

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  const btn = document.getElementById("sound_toggle");
  if (btn) {
    btn.textContent = soundEnabled ? "🔊" : "🔇";
    btn.title = soundEnabled ? "Mute Sound Effects" : "Unmute Sound Effects";
  }
}

function playTabSwitchSound() {
  if (!soundEnabled) return;
  try {
    initAudio();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.05);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch (e) {}
}

function playMatchSound() {
  if (!soundEnabled) return;
  try {
    initAudio();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    [440, 659.25].forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + i * 0.08);
      gain.gain.setValueAtTime(0.08, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.22);
    });
  } catch (e) {}
}

function playFanfareSound() {
  if (!soundEnabled) return;
  try {
    initAudio();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const now = audioCtx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + i * 0.1);
      gain.gain.setValueAtTime(0.09, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.4);
    });
  } catch (e) {}
}

function speakMathWord(termEn, termEs) {
  hwVoice.speak(termEn, termEs, { single: true });
}

// Confetti Particle Engine
function triggerConfettiBurst(originX, originY, count = 50) {
  if (typeof hwReducedMotion === "function" && hwReducedMotion()) return;
  try {
    let canvas = document.getElementById("hw_confetti_canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.id = "hw_confetti_canvas";
      canvas.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;";
      document.body.appendChild(canvas);
    }
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext("2d");
    const colors = ["var(--fm-m-part)", "var(--fm-m-unknown)", "var(--fm-m-unknown)", "var(--fm-primary)", "var(--fm-success)", "var(--fm-m-whole)"];
    const particles = [];
    const startX = originX || window.innerWidth / 2;
    const startY = originY || window.innerHeight / 3;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 8;
      particles.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        size: 6 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rSpeed: (Math.random() - 0.5) * 12,
        life: 1,
        decay: 0.016 + Math.random() * 0.016,
      });
    }

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let active = false;
      for (let p of particles) {
        if (p.life > 0) {
          active = true;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.22;
          p.rotation += p.rSpeed;
          p.life -= p.decay;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }
      if (active) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(frame);
  } catch (e) {}
}

// Skill Power-Up Challenge Engine
function checkSkillPowerUp(btn, choiceIdx, correctIdx) {
  const container = document.getElementById("powerup_choices");
  const feedbackBox = document.getElementById("powerup_feedback_box");
  const contentEl = document.getElementById("powerup_feedback_content");
  if (!container || !feedbackBox || !contentEl) return;

  const buttons = container.querySelectorAll(".powerup-choice-btn");
  const isCorrect = choiceIdx === correctIdx;

  if (isCorrect) {
    btn.classList.add("is-correct");
    btn.classList.remove("is-wrong");
    buttons.forEach((b) => {
      if (b !== btn) b.disabled = true;
    });
    feedbackBox.className = "powerup-feedback-box is-success";
    feedbackBox.hidden = false;
    contentEl.innerHTML = '<span class="lang-en">🎉 <strong>Power-Up Unlocked!</strong> You earned +1 Star and mastered the key concept.</span><span class="lang-es" lang="es">🎉 <strong>¡Poder Desbloqueado!</strong> Ganaste +1 Estrella y dominaste el concepto clave.</span>';
    const badge = document.getElementById("tab_badge_learn");
    if (badge) badge.textContent = "★";
    const starBadge = document.getElementById("powerup_star_badge");
    if (starBadge) {
      starBadge.classList.add("is-unlocked");
      starBadge.innerHTML = '<span class="lang-en">★ Earned!</span><span class="lang-es" lang="es">★ ¡Ganada!</span>';
    }
    if (typeof playFanfareSound === "function") playFanfareSound();
    if (typeof triggerConfettiBurst === "function") triggerConfettiBurst();
    try {
      localStorage.setItem(STORAGE_KEY + "_powerup_solved", "1");
    } catch (e) {}
  } else {
    btn.classList.add("is-wrong");
    feedbackBox.className = "powerup-feedback-box is-hint";
    feedbackBox.hidden = false;
    const hintEn = btn.dataset.hintEn || "Think carefully about the visual model!";
    const hintEs = btn.dataset.hintEs || "¡Piensa cuidadosamente en el modelo visual!";
    contentEl.innerHTML = '<span class="lang-en">💡 <strong>Almost!</strong> ' + hintEn + ' Give it another shot!</span><span class="lang-es" lang="es">💡 <strong>¡Casi!</strong> ' + hintEs + ' ¡Inténtalo de nuevo!</span>';
    if (typeof playFailureSound === "function") playFailureSound();
    setTimeout(() => btn.classList.remove("is-wrong"), 600);
  }
}

// Vocab Match & Master Challenge Engine
let selectedVocabChip = null;
let matchedVocabCount = 0;

function selectVocabMatchChip(chip) {
  if (chip.classList.contains("is-matched")) return;

  if (!selectedVocabChip) {
    selectedVocabChip = chip;
    chip.classList.add("is-selected");
    if (typeof playTabSwitchSound === "function") playTabSwitchSound();
    return;
  }

  if (selectedVocabChip === chip) {
    chip.classList.remove("is-selected");
    selectedVocabChip = null;
    return;
  }

  if (selectedVocabChip.dataset.side === chip.dataset.side) {
    selectedVocabChip.classList.remove("is-selected");
    selectedVocabChip = chip;
    chip.classList.add("is-selected");
    return;
  }

  const id1 = selectedVocabChip.dataset.vocabId;
  const id2 = chip.dataset.vocabId;
  const c1 = selectedVocabChip;
  const c2 = chip;
  selectedVocabChip = null;
  c1.classList.remove("is-selected");

  if (id1 === id2) {
    c1.classList.add("is-matched");
    c2.classList.add("is-matched");
    c1.disabled = true;
    c2.disabled = true;
    matchedVocabCount++;
    const countEl = document.getElementById("vocab_match_count");
    if (countEl) countEl.textContent = matchedVocabCount;
    if (typeof playMatchSound === "function") playMatchSound();

    const shell = document.getElementById("vocab_match_shell");
    const total = parseInt(shell?.dataset.vocabTotal || "0", 10);
    if (matchedVocabCount >= total && total > 0) {
      const winEl = document.getElementById("vocab_match_win");
      if (winEl) winEl.hidden = false;
      const badge = document.getElementById("tab_badge_words");
      if (badge) badge.textContent = "★";
      if (typeof triggerConfettiBurst === "function") triggerConfettiBurst(null, null, 70);
      if (typeof playSuccessArpeggio === "function") playSuccessArpeggio();
      try {
        localStorage.setItem(STORAGE_KEY + "_vocab_won", "1");
      } catch (e) {}
    }
  } else {
    c1.classList.add("is-mismatch");
    c2.classList.add("is-mismatch");
    if (typeof playFailureSound === "function") playFailureSound();
    setTimeout(() => {
      c1.classList.remove("is-mismatch");
      c2.classList.remove("is-mismatch");
    }, 600);
  }
}

function resetVocabMatchGame() {
  matchedVocabCount = 0;
  selectedVocabChip = null;
  const countEl = document.getElementById("vocab_match_count");
  if (countEl) countEl.textContent = "0";
  const winEl = document.getElementById("vocab_match_win");
  if (winEl) winEl.hidden = true;
  document.querySelectorAll(".vocab-match-chip").forEach((c) => {
    c.classList.remove("is-matched", "is-selected", "is-mismatch");
    c.disabled = false;
  });
}

// Word Quiz: a picture and a meaning, then three words to choose from.
const vocabQuiz = { items: [], order: [], step: 0, firstTry: 0, tried: false, loading: false };

function vocabQuizBilingual(parent, en, es) {
  const a = document.createElement("span");
  a.className = "lang-en";
  a.textContent = en;
  const b = document.createElement("span");
  b.className = "lang-es";
  b.lang = "es";
  b.textContent = es || en;
  parent.appendChild(a);
  parent.appendChild(b);
}

function vocabQuizShuffle(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function startVocabQuiz() {
  const data = document.getElementById("vocab_quiz_data");
  if (!data) return;
  if (!data.textContent.trim() && data.dataset.src) {
    if (vocabQuiz.loading) return;
    vocabQuiz.loading = true;
    fetch(data.dataset.src, { credentials: "same-origin" })
      .then((response) => {
        if (!response.ok) throw new Error("Vocabulary data unavailable");
        return response.json();
      })
      .then((items) => {
        vocabQuiz.loading = false;
        data.textContent = JSON.stringify(items);
        startVocabQuiz();
      })
      .catch(() => {
        vocabQuiz.loading = false;
        document.getElementById("vocab_quiz_feedback").textContent =
          document.documentElement.lang === "es"
            ? "No se pudo cargar el repaso de palabras. Inténtalo de nuevo."
            : "The vocabulary review could not load. Please try again.";
      });
    return;
  }
  try {
    vocabQuiz.items = JSON.parse(data.textContent);
  } catch (e) {
    vocabQuiz.items = [];
  }
  if (vocabQuiz.items.length < 2) return;
  vocabQuiz.order = vocabQuizShuffle(vocabQuiz.items.map((_, i) => i));
  vocabQuiz.step = 0;
  vocabQuiz.firstTry = 0;
  const stars = document.getElementById("vocab_quiz_stars");
  stars.textContent = "";
  vocabQuiz.order.forEach(() => {
    const star = document.createElement("span");
    star.className = "vq-star";
    star.textContent = "★";
    stars.appendChild(star);
  });
  document.getElementById("vocab_quiz_done").hidden = true;
  document.getElementById("vocab_quiz_play").hidden = false;
  showVocabQuizQuestion();
}

function showVocabQuizQuestion() {
  const index = vocabQuiz.order[vocabQuiz.step];
  const q = vocabQuiz.items[index];
  vocabQuiz.tried = false;
  const img = document.getElementById("vocab_quiz_img");
  img.hidden = !q.img;
  img.src = q.img || "";
  img.alt = q.alt || "";
  const prompt = document.getElementById("vocab_quiz_prompt");
  prompt.textContent = "";
  vocabQuizBilingual(prompt, q.def, q.defEs);
  const others = vocabQuizShuffle(vocabQuiz.items.map((_, i) => i).filter((i) => i !== index)).slice(0, 2);
  const box = document.getElementById("vocab_quiz_choices");
  box.textContent = "";
  vocabQuizShuffle([index].concat(others)).forEach((i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vq-choice";
    btn.dataset.correct = i === index ? "1" : "0";
    btn.onclick = () => answerVocabQuiz(btn);
    vocabQuizBilingual(btn, vocabQuiz.items[i].term, vocabQuiz.items[i].termEs);
    box.appendChild(btn);
  });
  document.getElementById("vocab_quiz_feedback").textContent = "";
  document.getElementById("vocab_quiz_next").hidden = true;
}

function answerVocabQuiz(btn) {
  if (btn.disabled) return;
  const feedback = document.getElementById("vocab_quiz_feedback");
  feedback.textContent = "";
  if (btn.dataset.correct !== "1") {
    vocabQuiz.tried = true;
    btn.disabled = true;
    btn.classList.add("is-wrong");
    vocabQuizBilingual(feedback, "Not quite. Look at the picture and try another word.", "Casi. Mira el dibujo y prueba otra palabra.");
    if (typeof playFailureSound === "function") playFailureSound();
    return;
  }
  document.querySelectorAll("#vocab_quiz_choices .vq-choice").forEach((c) => {
    c.disabled = true;
  });
  btn.classList.add("is-right");
  const star = document.querySelectorAll("#vocab_quiz_stars .vq-star")[vocabQuiz.step];
  if (!vocabQuiz.tried) {
    vocabQuiz.firstTry++;
    if (star) star.classList.add("is-earned");
  }
  vocabQuizBilingual(feedback, "Yes! That is it.", "¡Sí! Esa es.");
  if (typeof playMatchSound === "function") playMatchSound();
  document.getElementById("vocab_quiz_next").hidden = false;
}

function nextVocabQuiz() {
  vocabQuiz.step++;
  if (vocabQuiz.step < vocabQuiz.order.length) {
    showVocabQuizQuestion();
    return;
  }
  document.getElementById("vocab_quiz_play").hidden = true;
  document.getElementById("vocab_quiz_done").hidden = false;
  document.getElementById("vocab_quiz_score").textContent = vocabQuiz.firstTry + " / " + vocabQuiz.order.length;
  const badge = document.getElementById("tab_badge_words");
  if (badge) badge.textContent = "★";
  if (typeof triggerConfettiBurst === "function") triggerConfettiBurst(null, null, 70);
  if (typeof playSuccessArpeggio === "function") playSuccessArpeggio();
  try {
    localStorage.setItem(STORAGE_KEY + "_vocab_won", "1");
  } catch (e) {}
}

function markVocabCardKnown(idx, known) {
  const card = document.getElementById("vocab_card_" + idx);
  if (known) {
    if (card) card.classList.add("is-known");
    if (typeof playMatchSound === "function") playMatchSound();
  } else {
    if (card) card.classList.remove("is-known");
  }
  try {
    localStorage.setItem(STORAGE_KEY + "_vocab_known_" + idx, known ? "1" : "0");
    const termEl = card ? card.querySelector('.term-text') : null;
    const term = termEl ? termEl.textContent.trim() : '';
    if (term) {
      let reviewDeck = JSON.parse(localStorage.getItem('hw_vocab_review_deck') || '[]');
      if (!known) {
        if (!reviewDeck.includes(term)) reviewDeck.push(term);
      } else {
        reviewDeck = reviewDeck.filter(t => t !== term);
      }
      localStorage.setItem('hw_vocab_review_deck', JSON.stringify(reviewDeck));
    }
  } catch (e) {}
}

// Celebration & High-Five Engine
function triggerHighFive() {
  if (typeof triggerConfettiBurst === "function") triggerConfettiBurst(null, null, 90);
  if (typeof playSuccessArpeggio === "function") playSuccessArpeggio();
  const btn = document.querySelector(".btn-high-five");
  if (btn) {
    btn.classList.add("is-celebrating");
    setTimeout(() => btn.classList.remove("is-celebrating"), 1000);
  }
}

function updateCelebrationTab() {
  const problems = activeCoreProblems();
  const correctCount = problems.filter((s) => s.classList.contains("correct") || s.classList.contains("reviewed")).length;
  const practiceGoal = hwGoalSnapshot().goal;

  const bLearn = document.getElementById("badge_achieve_learn");
  const bVocab = document.getElementById("badge_achieve_vocab");
  const bPractice = document.getElementById("badge_achieve_practice");
  const bArcade = document.getElementById("badge_achieve_arcade");
  const bMission = document.getElementById("badge_achieve_mission");

  if (bLearn) bLearn.classList.add("is-unlocked");
  // Game Master is earned on the Play stop, not handed out on arrival.
  try {
    const journey = JSON.parse(localStorage.getItem("hw_journey_" + (window.LESSON_ID || location.pathname)) || "{}");
    if (bArcade && journey.play) bArcade.classList.add("is-unlocked");
  } catch (e) {}

  /* Say how much is actually done. "Finished for today" and a badge shelf
     appeared at 2/6 exactly as at 6/6. */
  const summary = document.getElementById("hw_done_summary");
  if (summary) {
    const total = problems.length;
    const left = total - correctCount;
    if (total && left <= 0) {
      summary.className = "done-summary is-complete";
      summary.innerHTML = '<span class="lang-en">✓ All ' + total + ' problems checked. Great work tonight!</span><span class="lang-es" lang="es">✓ Revisaste los ' + total + ' problemas. ¡Buen trabajo hoy!</span>';
    } else if (total) {
      summary.className = "done-summary is-partial";
      summary.innerHTML = '<span class="lang-en">You checked ' + correctCount + ' of ' + total + ' problems. ' + left + ' left to finish.</span><span class="lang-es" lang="es">Revisaste ' + correctCount + ' de ' + total + ' problemas. Faltan ' + left + '.</span>' +
        '<br><button type="button" class="btn btn-secondary" data-act="switchHomeworkTab" data-args="[&quot;check&quot;]"><span class="lang-en">Back to the problems</span><span class="lang-es" lang="es">Volver a los problemas</span></button>';
    }
  }
  /* One chip per problem, so a family sees WHICH ones are open and can jump
     straight to them instead of re-scanning the whole Check stop. */
  const list = document.getElementById("hw_done_problems");
  if (list) {
    window.__hwDoneProblems = problems;
    list.innerHTML = problems
      .map((s, i) => {
        const done = s.classList.contains("correct") || s.classList.contains("reviewed");
        return '<li><button type="button" class="done-problem-chip' + (done ? " is-done" : "") + '" data-act="jumpToHomeworkProblem" data-args="[' + i + ']" aria-label="' + (document.documentElement.lang === "es" ? "Problema " + (i + 1) + (done ? ", revisado" : ", sin revisar") : "Problem " + (i + 1) + (done ? ", checked" : ", not checked yet")) + '"><span aria-hidden="true">' + (i + 1) + (done ? " ✓" : "") + '</span></button></li>';
      })
      .join("");
  }
  if (bPractice && correctCount >= practiceGoal) bPractice.classList.add("is-unlocked");
  try {
    if (bVocab && localStorage.getItem(STORAGE_KEY + "_vocab_won")) {
      bVocab.classList.add("is-unlocked");
    }
    if (bMission && localStorage.getItem("hw_family_mission_" + (window.LESSON_ID || location.pathname)) !== null) {
      bMission.classList.add("is-unlocked");
    }
  } catch (e) {}

  if (correctCount >= practiceGoal) {
    if (typeof triggerConfettiBurst === "function") triggerConfettiBurst(null, null, 60);
  }
}

function jumpToHomeworkProblem(i) {
  const target = (window.__hwDoneProblems || [])[i];
  if (!target) return;
  switchHomeworkTab("check");
  if (typeof fpShowProblem === "function") fpShowProblem(i);
  setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
}

function updateCertStudentName(val) {
  try {
    localStorage.setItem(STORAGE_KEY + "_student_name", val);
  } catch (e) {}
}

function playSuccessArpeggio() {
  if (!soundEnabled) return;
  try {
    initAudio();
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const freqs = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5 major chord
    freqs.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + i * 0.1);

      gain.gain.setValueAtTime(0.1, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.35);
    });
  } catch (e) {
    console.error("Audio error:", e);
  }
}

function playFailureSound() {
  if (!soundEnabled) return;
  try {
    initAudio();
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const freqs = [180, 140]; // Two low warning blips
    freqs.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, now + i * 0.12);

      gain.gain.setValueAtTime(0.08, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.2);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.25);
    });
  } catch (e) {
    console.error("Audio error:", e);
  }
}

// Drag & Drop engine
function allowDrop(ev) {
  ev.preventDefault();
  const zone = ev.currentTarget;
  if (zone && zone.classList) {
    zone.classList.add("over");
  }
}

function handleDragStart(ev) {
  const card = ev.currentTarget.closest(".drag-card");
  if (!card) return;
  ev.dataTransfer.setData("text/plain", card.id);
  ev.dataTransfer.effectAllowed = "move";
  card.classList.add("dragging");
}

function handleDragEnd(ev) {
  const el = ev.currentTarget;
  if (el) el.classList.remove("dragging");
  clearDragOver();
}

function clearDragOver() {
  document.querySelectorAll(".drag-column.over, .drag-source-pile.over, .drag-column-slots.over")
    .forEach((el) => el.classList.remove("over"));
}

function handleDrop(ev, probIdx, categoryId) {
  ev.preventDefault();
  clearDragOver();
  const cardId = ev.dataTransfer.getData("text/plain") || ev.dataTransfer.getData("text");
  const card = document.getElementById(cardId);
  if (!card) return;

  document.querySelectorAll(".drag-card.dragging").forEach((el) => el.classList.remove("dragging"));

  const prefix = "card_" + probIdx + "_";
  if (!card.id.startsWith(prefix)) return;

  let targetContainer;
  if (categoryId) {
    targetContainer = document.getElementById("slots_" + probIdx + "_" + categoryId);
  } else {
    targetContainer = document.getElementById("pile_" + probIdx);
  }

  if (targetContainer) {
    targetContainer.appendChild(card);
    const select = card.querySelector(".mobile-cat-select");
    if (select) select.value = categoryId || "";
    saveState();
    updateProgress();
  }
}

function handleOrderDragStart(ev) {
  const row = ev.currentTarget.closest(".drag-order-row");
  if (!row) return;
  ev.dataTransfer.setData("text/plain", row.id);
  ev.dataTransfer.effectAllowed = "move";
  row.classList.add("dragging");
}

function handleOrderDrop(ev, probIdx) {
  ev.preventDefault();
  const list = document.getElementById("orderlist_" + probIdx);
  const rowId = ev.dataTransfer.getData("text/plain") || ev.dataTransfer.getData("text");
  const row = document.getElementById(rowId);
  if (!list || !row || !row.id.startsWith("order_" + probIdx + "_")) return;
  document.querySelectorAll(".drag-order-row.dragging").forEach((el) => el.classList.remove("dragging"));

  const afterEl = getOrderInsertBefore(list, ev.clientY);
  if (afterEl) {
    list.insertBefore(row, afterEl);
  } else {
    list.appendChild(row);
  }
  renumberOrderRows(probIdx);
  saveState();
  updateProgress();
}

function getOrderInsertBefore(list, clientY) {
  const rows = Array.from(list.querySelectorAll(".drag-order-row"));
  for (const child of rows) {
    const box = child.getBoundingClientRect();
    if (clientY < box.top + box.height / 2) return child;
  }
  return null;
}

function moveOrderRowByEl(probIdx, btn, direction) {
  const row = btn.closest(".drag-order-row");
  const list = document.getElementById("orderlist_" + probIdx);
  if (!row || !list) return;
  const rows = Array.from(list.querySelectorAll(".drag-order-row"));
  const rowIdx = rows.indexOf(row);
  const nextIdx = rowIdx + direction;
  if (nextIdx < 0 || nextIdx >= rows.length) return;
  const neighbor = rows[nextIdx];
  if (direction < 0) {
    list.insertBefore(row, neighbor);
  } else {
    list.insertBefore(neighbor, row.nextSibling);
  }
  renumberOrderRows(probIdx);
  saveState();
  updateProgress();
}

function renumberOrderRows(probIdx) {
  const list = document.getElementById("orderlist_" + probIdx);
  if (!list) return;
  list.querySelectorAll(".drag-order-row").forEach((row, idx) => {
    const num = row.querySelector(".drag-order-num");
    if (num) num.textContent = String(idx + 1);
  });
}

function restoreOrderList(probIdx, order) {
  const list = document.getElementById("orderlist_" + probIdx);
  if (!list || !Array.isArray(order)) return;
  const rows = Array.from(list.querySelectorAll(".drag-order-row"));
  const byText = new Map(rows.map((row) => [row.dataset.stepText, row]));
  list.innerHTML = "";
  order.forEach((text) => {
    const row = byText.get(text);
    if (row) {
      list.appendChild(row);
      row.classList.remove("is-correct", "is-incorrect");
    }
  });
  rows.forEach((row) => {
    if (!list.contains(row)) list.appendChild(row);
  });
  renumberOrderRows(probIdx);
}

function resetDragOrder(probIdx) {
  const workspace = document.getElementById("dragorder_" + probIdx);
  if (!workspace) return;
  let initial = [];
  try {
    initial = JSON.parse(workspace.dataset.initialOrder || "[]");
  } catch (e) {
    initial = [];
  }
  if (!initial.length) {
    shuffleOrderRows(probIdx);
  } else {
    restoreOrderList(probIdx, initial);
  }
  const pCard = document.getElementById("problem_" + probIdx);
  if (pCard) pCard.classList.remove("correct", "incorrect", "reviewed");
}

function shuffleOrderRows(probIdx) {
  const list = document.getElementById("orderlist_" + probIdx);
  if (!list) return;
  const rows = Array.from(list.querySelectorAll(".drag-order-row"));
  if (rows.length < 2) return;
  for (let i = rows.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rows[i], rows[j]] = [rows[j], rows[i]];
  }
  list.innerHTML = "";
  rows.forEach((row) => list.appendChild(row));
  if (rows.every((row, idx) => row.dataset.stepText === JSON.parse(document.getElementById("dragorder_" + probIdx).dataset.correctOrder || "[]")[idx])) {
    const last = rows.pop();
    rows.unshift(last);
    list.innerHTML = "";
    rows.forEach((row) => list.appendChild(row));
  }
  renumberOrderRows(probIdx);
}

function mobileMoveCard(select, cardId, probIdx) {
  const card = document.getElementById(cardId);
  if (!card) return;
  const categoryId = select.value;
  let targetContainer;
  if (categoryId) {
    targetContainer = document.getElementById("slots_" + probIdx + "_" + categoryId);
  } else {
    targetContainer = document.getElementById("pile_" + probIdx);
  }
  if (targetContainer) {
    targetContainer.appendChild(card);
  }
}

function resetDragSort(probIdx) {
  const pile = document.getElementById("pile_" + probIdx);
  const slots = document.querySelectorAll("[id^='slots_" + probIdx + "_']");
  slots.forEach(slot => {
    const cards = Array.from(slot.children);
    cards.forEach(card => {
      pile.appendChild(card);
      const select = card.querySelector(".mobile-cat-select");
      if (select) select.value = "";
    });
  });

  // Clean all validation classes on items of this problem
  const allCards = pile.querySelectorAll(".drag-card");
  allCards.forEach(card => {
    card.classList.remove("is-correct", "is-incorrect");
  });

  const pCard = document.getElementById("problem_" + probIdx);
  if (pCard) pCard.classList.remove("correct", "incorrect", "reviewed");
}

// Open Response Word chip inserters
function insertWord(probIdx, word) {
  const textarea = document.getElementById("open_response_" + probIdx);
  if (!textarea) return;
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const text = textarea.value;
  const before = text.substring(0, start);
  const after = text.substring(end, text.length);

  // Insert word with trailing space
  textarea.value = before + (start > 0 && text[start - 1] !== " " ? " " : "") + word + " " + after;
  textarea.focus();

  // Move cursor after the inserted word
  const newPos = start + (start > 0 && text[start - 1] !== " " ? 1 : 0) + word.length + 1;
  textarea.setSelectionRange(newPos, newPos);

  saveState();
  updateProgress();
}

function insertSentenceStarter(probIdx, starter) {
  const textarea = document.getElementById("open_response_" + probIdx);
  if (!textarea) return;
  if (textarea.value.trim() === "") {
    textarea.value = starter + " ";
  } else {
    // Append at end if not empty
    textarea.value = textarea.value.trim() + " " + starter + " ";
  }
  textarea.focus();
  const len = textarea.value.length;
  textarea.setSelectionRange(len, len);
  saveState();
  updateProgress();
}

// State Persistence (localStorage)
const STORAGE_KEY = "hw_state_lesson_" + window.LESSON_ID;

function saveState() {
  const state = {
    inputs: {},
    dragPositions: {},
    orderPositions: {}
  };

  // Save text inputs, select dropdowns, textareas, and radios
  const inputs = document.querySelectorAll(".custom-input, .custom-select, .custom-textarea, input[type='radio']:checked");
  inputs.forEach(input => {
    if (input.type === "radio") {
      state.inputs[input.name] = input.value;
    } else {
      state.inputs[input.name || input.id] = input.value;
    }
  });

  const studentNameInput = document.getElementById("student_name_input");
  if (studentNameInput && studentNameInput.value) {
    state.studentName = studentNameInput.value;
  }
  state.currentStreak = currentStreak;

  // Save drag-sort item locations
  const dragCards = document.querySelectorAll(".drag-card");
  dragCards.forEach(card => {
    const parentContainer = card.parentElement;
    if (parentContainer) {
      state.dragPositions[card.id] = parentContainer.id;
    }
  });

  document.querySelectorAll(".drag-order-list").forEach((list) => {
    const probIdx = list.id.replace("orderlist_", "");
    state.orderPositions[probIdx] = Array.from(list.querySelectorAll(".drag-order-row")).map((row) => row.dataset.stepText);
  });

  let json = JSON.stringify(state);
  try {
    const previous = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (previous && previous.instructionalEvidence) state.instructionalEvidence = previous.instructionalEvidence;
    json = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, json);
  } catch (e) {
    /* Photos and voice notes from earlier nights are the bulk of what is stored.
       Free them, keep every answer, and try once more. */
    if (typeof hwFreeSignoffMedia === "function") hwFreeSignoffMedia(window.LESSON_ID);
    try {
      localStorage.setItem(STORAGE_KEY, json);
    } catch (e2) {
      hwNotice("This device is full, so tonight's work cannot be saved here. / Este dispositivo está lleno y no se puede guardar el trabajo de hoy.");
    }
  }
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const state = JSON.parse(raw);
    window.__HW_INSTRUCTIONAL_EVIDENCE__ = state.instructionalEvidence || null;

    // Restore text inputs, selects, textareas
    if (state.inputs) {
      for (const [id, val] of Object.entries(state.inputs)) {
        const input = document.getElementById(id) || document.querySelector("[name='" + id + "']");
        if (input) {
          if (input.type === "radio") {
            const rad = document.querySelector("input[name='" + id + "'][value='" + val + "']");
            if (rad) rad.checked = true;
          } else {
            input.value = val;
          }
        }
      }
    }

    // Restored ladder choices answer back again.
    document.querySelectorAll(".ladder-choices input:checked").forEach((i) => checkLadderChoice(i, true));

    if (state.studentName) {
      const studentNameInput = document.getElementById("student_name_input");
      if (studentNameInput) studentNameInput.value = state.studentName;
    }
    if (typeof state.currentStreak === "number") {
      currentStreak = state.currentStreak;
      const streakBanner = document.getElementById("hw_streak_banner");
      const streakCount = document.getElementById("hw_streak_count");
      const streakCountEs = document.getElementById("hw_streak_count_es");
      if (streakBanner && streakCount && currentStreak >= 2) {
        streakCount.textContent = currentStreak;
        if (streakCountEs) streakCountEs.textContent = currentStreak;
        streakBanner.hidden = false;
      }
    }
    try {
      if (localStorage.getItem(STORAGE_KEY + "_powerup_solved") === "1") {
        const badge = document.getElementById("tab_badge_learn");
        if (badge) badge.textContent = "★";
        const btn = document.querySelector(".powerup-choice-btn[data-is-correct='true']");
        if (btn) btn.classList.add("is-correct");
        const starBadge = document.getElementById("powerup_star_badge");
        if (starBadge) {
          starBadge.classList.add("is-unlocked");
          starBadge.innerHTML = '<span class="lang-en">★ Earned!</span><span class="lang-es" lang="es">★ ¡Ganada!</span>';
        }
      }
      if (localStorage.getItem(STORAGE_KEY + "_vocab_won") === "1") {
        const badge = document.getElementById("tab_badge_words");
        if (badge) badge.textContent = "★";
      }
      document.querySelectorAll(".vocab-card").forEach((card) => {
        const idx = card.id.replace("vocab_card_", "");
        if (localStorage.getItem(STORAGE_KEY + "_vocab_known_" + idx) === "1") card.classList.add("is-known");
      });
    } catch(e) {}

    // Restore drag card positions
    if (state.dragPositions) {
      for (const [cardId, parentId] of Object.entries(state.dragPositions)) {
        const card = document.getElementById(cardId);
        const parent = document.getElementById(parentId);
        if (card && parent) {
          parent.appendChild(card);
          const select = card.querySelector(".mobile-cat-select");
          if (select) {
            const parts = parentId.split("_");
            if (parts.length >= 3 && parts[0] === "slots") {
              select.value = parts.slice(2).join("_");
            } else {
              select.value = "";
            }
          }
        }
      }
    }

    if (state.orderPositions) {
      for (const [probIdx, order] of Object.entries(state.orderPositions)) {
        const list = document.getElementById("orderlist_" + probIdx);
        if (!list || !Array.isArray(order)) continue;
        const rows = Array.from(list.querySelectorAll(".drag-order-row"));
        const byText = new Map(rows.map((row) => [row.dataset.stepText, row]));
        list.innerHTML = "";
        order.forEach((text) => {
          const row = byText.get(text);
          if (row) list.appendChild(row);
        });
        rows.forEach((row) => {
          if (!list.contains(row)) list.appendChild(row);
        });
        renumberOrderRows(probIdx);
      }
    }
  } catch (e) {
    console.error("Error restoring state:", e);
  }
}

// ── Shared answer matcher — generated from engine/core/answer-match.js.
// Do not edit here; edit that file and re-run the generator that emits it.
var NTAnswerMatch = (function () {
  // Single source of truth for student answer checking across the whole site —
  // lesson skill practice, Connect-check blanks, fill-in tables, homework pages,
  // and the small-group studio. Tolerant of the ways grade-6 students actually
  // type math: $ and comma formatting, fractions ("3/4"), mixed numbers
  // ("1 1/2"), × vs x, an optional variable label ("m = 4" and "4" are the same
  // answer), and optional trailing units ("24 sq. ft." and "24" are the same
  // answer) — while never crediting a bare number against a non-numeric answer
  // like "2 × 3 × 7".
  //
  // The rule this file encodes: a student is assessed on the VALUE they found,
  // not on the bookkeeping around it. Naming the variable and labelling the unit
  // are good habits worth suggesting, but they must never turn a correct answer
  // into a red X.

  // A power typed with the caret ("x^2", "4 ^ 3") and the same power typed with a superscript digit are one answer.
  // Escapes on purpose: audit:homework reads a literal superscript as "this page shows an exponents visual".
  const SUPERSCRIPT = /[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]/g;
  const toCaret = (glyph) => "^" + SUPERSCRIPT_DIGIT[glyph];
  const SUPERSCRIPT_DIGIT = {
    "\u2070": "0",
    "\u00b9": "1",
    "\u00b2": "2",
    "\u00b3": "3",
    "\u2074": "4",
    "\u2075": "5",
    "\u2076": "6",
    "\u2077": "7",
    "\u2078": "8",
    "\u2079": "9",
  };

  const norm = (value) =>
    String(value ?? "")
      .toLowerCase()
      .trim()
      // Strip accents so "área" and "area" match. NFD (canonical) only — NFKD
      // would fold a superscript power like 2^3 into "23" and let a student's
      // "23" match it. (Powers are written out here rather than as glyphs: this
      // file is inlined into every homework page, and audit:homework reads a
      // literal superscript as "this page shows an exponents visual".)
      .replace(SUPERSCRIPT, toCaret)
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/\*\*/g, "^")
      .replace(/[×·*]/g, "x")
      // Division was the one operation whose two spellings did NOT unify: "84/21"
      // normalised to "84/21" and "84 ÷ 21" stayed "84 ÷ 21", so a student who
      // typed the symbol on their keyboard instead of the one in the lesson was
      // marked wrong. Words are folded for the same reason (Joel, 2026-08-23:
      // "I don't want the tables to be so strict throughout").
      .replace(/÷/g, "/")
      .replace(/\bdivided by\b/g, "/")
      .replace(/\btimes\b/g, "x")
      .replace(/\bplus\b/g, "+")
      .replace(/\bminus\b/g, "-")
      .replace(/[−–—]/g, "-")
      .replace(/\s+/g, " ")
      .replace(/[.,;:]+$/, "")
      .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
      .replace(/\s*([x+\-=:/(),<>≤≥^])\s*/g, "$1")
      .replace(/(\d)\s*r\s*(\d)/g, "$1r$2");

  // Strict full-string numeric parse: mixed number, fraction, or plain number
  // (with optional $ prefix / % suffix). Returns null for anything else — a
  // stem like "x + 2 = 4" must never collapse to its first digit.
  const numberOf = (value) => {
    // The lesson now DISPLAYS the true minus sign (U+2212, engine/core/math-typography.js),
    // so a student can copy "−5" off the screen. It is the same number as "-5".
    const text = String(value ?? "")
      .replace(/[−–]/g, "-")
      .replace(/[$,]/g, "")
      .replace(/%\s*$/, "")
      .trim();
    const mixed = text.match(/^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (mixed) {
      const denominator = Number(mixed[4]);
      if (!denominator) return null;
      const sign = mixed[1] === "-" ? -1 : 1;
      return sign * (Number(mixed[2]) + Number(mixed[3]) / denominator);
    }
    const fraction = text.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
    if (fraction && Number(fraction[2]) !== 0) return Number(fraction[1]) / Number(fraction[2]);
    // Accept ".5" as well as "0.5" — students drop the leading zero constantly.
    const plain = text.match(/^-?(?:\d+(?:\.\d+)?|\.\d+)$/);
    return plain ? Number.parseFloat(plain[0]) : null;
  };

  // "m = 4", "m=4", "m is 4", "4 = m" and "4" are the same answer: the variable
  // label restates the question, it is not the thing being assessed. ONLY "="
  // is stripped — an inequality ("x > 5") keeps its relation, because there a
  // bare "5" really is an incomplete answer. A multi-character left side
  // ("3x = 12") is left alone: that is an equation, not a labelled value.
  const LABEL_LEADING = /^([a-z][a-z0-9]?)\s*(?:=|\bis\b)\s*(.+)$/i;
  const LABEL_TRAILING = /^(.+?)\s*=\s*([a-z][a-z0-9]?)$/i;

  const stripLabel = (value) => {
    const text = String(value ?? "").trim();
    const leading = text.match(LABEL_LEADING);
    if (leading) return leading[2].trim();
    const trailing = text.match(LABEL_TRAILING);
    if (trailing) return trailing[1].trim();
    return text;
  };

  // Units and labels are optional on both sides. "24", "24 sq. ft.",
  // "24 square feet" and "24 boxes" are the same answer. The tail is only
  // dropped when it contains a letter AND a number is left behind, so a power
  // like 2^3 written with a superscript (no letter in the tail) and a word
  // answer like "quotient" (nothing left) are never hollowed out.
  const UNIT_TAIL = /[a-z°²³.\s/]+$/i;

  // "24 sq. ft." → "24". Returns the input unchanged when there is no unit to
  // drop, so it is safe to run over any answer.
  const stripUnit = (value) => {
    const text = String(value ?? "").trim();
    if (numberOf(text) != null) return text;
    const tail = text.match(UNIT_TAIL);
    if (!tail || !/[a-z]/i.test(tail[0])) return text;
    const head = text.slice(0, text.length - tail[0].length).trim();
    return head && numberOf(head) != null ? head : text;
  };

  const numericValue = (value) => numberOf(stripUnit(value));

  /* ── Phrasing ────────────────────────────────────────────────────────────────
     An answer that DESCRIBES a move has no single spelling: "Divide both sides
     by 3", "divide by 3" and "÷ 3" are one answer. phraseKey reduces such an
     answer to what it actually names — the operation and the number — with
     filler words and word order dropped.

     Word order has to be dropped for this to work at all, and dropping it is
     only safe while there is nothing for the order to mean. So the layer is
     refused the moment either side names TWO numbers: "56 ÷ 8" and "8 ÷ 56" are
     different answers, and no amount of flexibility may say otherwise. */

  const PHRASE_FILLER = new Set([
    "a",
    "an",
    "the",
    "and",
    "then",
    "so",
    "is",
    "are",
    "be",
    "to",
    "of",
    "it",
    "by",
    "on",
    "in",
    "with",
    "for",
    "each",
    "every",
    "both",
    "side",
    "sides",
    "step",
    "steps",
    "we",
    "i",
    "you",
    "my",
    "your",
    "answer",
    "value",
    "number",
    "equation",
    "problem",
    "result",
    "over",
    "use",
    "using",
    "same",
    "get",
  ]);

  const PHRASE_OPERATIONS = [
    [/\/|\bdividing\b|\bdivide\b|\bdivision\b/g, " divide "],
    // norm() has already folded × · * into "x" AND closed the spaces around it,
    // so "× 4" arrives as "x4" and "3 × 4" as "3x4". Read that x as multiply only
    // where a digit follows it; a trailing x ("3x = 12") is the variable and must
    // survive, or a coefficient would be torn off its term.
    [
      /(?<=\d)x(?=\d)|(?<=\s)x(?=\d)|(?<=\s)x(?=\s)|\bmultiplying\b|\bmultiply\b|\bmultiplication\b/g,
      " multiply ",
    ],
    [/\+|\badding\b|\badd\b|\baddition\b/g, " add "],
    [/\bsubtracting\b|\bsubtract\b|\bsubtraction\b/g, " subtract "],
  ];

  const NUMBER_WORDS = {
    zero: "0",
    one: "1",
    two: "2",
    three: "3",
    four: "4",
    five: "5",
    six: "6",
    seven: "7",
    eight: "8",
    nine: "9",
    ten: "10",
    eleven: "11",
    twelve: "12",
  };

  function phraseKey(value) {
    // NOTE: no template literals anywhere in this file — it is inlined verbatim
    // into homework HTML inside one (scripts/homework-answer-match.mjs).
    let text = " " + norm(value) + " ";
    for (const [pattern, word] of PHRASE_OPERATIONS) text = text.replace(pattern, word);
    const tokens = text
      .split(/[^a-z0-9.]+/)
      .map((token) => NUMBER_WORDS[token] || token)
      .filter((token) => token && !PHRASE_FILLER.has(token));
    return tokens.sort().join("|");
  }

  /** How many distinct numbers a phrase names — the guard on word order above. */
  function numberCount(key) {
    return new Set(key.split("|").filter((token) => /^\d/.test(token))).size;
  }

  function phraseMatches(typed, answer) {
    // This layer exists for an answer that DESCRIBES a move in words. An answer
    // with no letters in it is notation, not description, and notation is already
    // handled by norm() — running it through a token bag can only lose
    // information. It did: phraseKey drops characters it has no token for, so
    // a power written with a superscript glyph reduced to its base, and 2^3 was
    // answered by 2. (Powers are written 2^3 here: audit:homework reads a literal
    // superscript in this file as "this page shows an exponents visual".)
    if (!/[a-z]/i.test(String(answer ?? ""))) return false;
    const answerKey = phraseKey(answer);
    const typedKey = phraseKey(typed);
    if (!answerKey || answerKey !== typedKey) return false;
    // Must name an operation — otherwise this is free prose, and two different
    // explanations built from the same words would compare equal.
    if (!/divide|multiply|add|subtract/.test(answerKey)) return false;
    return numberCount(answerKey) <= 1;
  }

  /* ── Either half of a stated equation ────────────────────────────────────────
     Work authored as "3x ÷ 3 = 21 ÷ 3" states the SAME move on both sides; a
     student who writes only the half that does the arithmetic has answered it.
     A half with no digit in it is refused, so "x = 7" is never answered by "x". */
  function equationHalves(value) {
    const text = String(value ?? "").trim();
    if (!text.includes("=")) return [];
    return text
      .split("=")
      .map((part) => part.trim())
      .filter((part) => part && /\d/.test(part));
  }

  function matchesOne(typed, answer) {
    if (answer == null) return false;
    if (norm(typed) === norm(answer)) return true;
    const typedCore = stripLabel(typed);
    const answerCore = stripLabel(answer);
    if (norm(typedCore) === norm(answerCore)) return true;
    if (phraseMatches(typed, answer)) return true;
    // Only the halves of the ANSWER are opened up. Splitting what the STUDENT
    // typed would credit "7 = 8" against 7.
    for (const half of equationHalves(answer)) {
      if (norm(typed) === norm(half)) return true;
      if (norm(typedCore) === norm(stripLabel(half))) return true;
    }
    const target = numericValue(answerCore);
    if (target == null) return false;
    const value = numericValue(typedCore);
    return value != null && Math.abs(value - target) < 1e-9;
  }

  // "answer" may be a single accepted form or an array of equivalent forms.
  function isRight(input, answer) {
    if (answer == null) return false;
    if (!String(input ?? "").trim()) return false;
    const accepted = Array.isArray(answer) ? answer : [answer];
    return accepted.some((one) => matchesOne(input, one));
  }

  // The fuller authored form ("m = 4", "24 sq. ft.") when the student's own
  // correct answer left the label or unit off. Callers use this to SUGGEST the
  // fuller form after crediting the answer — never to withhold credit. Returns
  // null when there is nothing extra worth showing.
  function fullerFormHint(input, answer) {
    const accepted = Array.isArray(answer) ? answer : [answer];
    const shown = accepted.find((a) => a != null && String(a).trim());
    if (shown == null) return null;
    const text = String(shown).trim();
    if (norm(input) === norm(text)) return null;
    // Only worth showing when the authored form adds a variable label or a unit
    // to a value the student already got right.
    const core = stripLabel(text);
    const addsLabel = core !== text;
    const addsUnit = numberOf(core) == null && numericValue(core) != null;
    return addsLabel || addsUnit ? text : null;
  }


  const sharedIsRight = isRight;
  const comparisonSymbols = (value) => String(value ?? "")
    .replace(/>=/g, "≥").replace(/<=/g, "≤");
  function simpleComparison(value) {
    const text = norm(comparisonSymbols(value));
    const parts = text.match(/^(.+?)([<>≤≥])(.+)$/);
    if (!parts) return null;
    const [, left, operator, right] = parts;
    const variable = /^[a-z][a-z0-9]?$/;
    const leftNumber = numericValue(left), rightNumber = numericValue(right);
    if (variable.test(left) && rightNumber != null) {
      return { variable: left, operator, boundary: rightNumber };
    }
    if (variable.test(right) && leftNumber != null) {
      return { variable: right, operator: {">":"<", "<":">", "≥":"≤", "≤":"≥"}[operator], boundary: leftNumber };
    }
    return null;
  }
  function equivalentHomeworkAnswer(input, answer) {
    const typed = comparisonSymbols(input), target = comparisonSymbols(answer);
    if (sharedIsRight(typed, target)) return true;
    if (typeof window !== "undefined" && typeof window.__hwAlgEq === "function" && window.__hwAlgEq(typed, target)) return true;
    const typedComparison = simpleComparison(typed), targetComparison = simpleComparison(target);
    if (typedComparison && targetComparison) {
      return typedComparison.variable === targetComparison.variable &&
        typedComparison.operator === targetComparison.operator &&
        Math.abs(typedComparison.boundary - targetComparison.boundary) < 1e-9;
    }
    // Only treat an authored equality as a numeric equivalence when every
    // side is numeric and equal. Never split or repair the student's input.
    if (!target.includes("=")) return false;
    const values = target.split("=").map((part) => numericValue(stripLabel(part.trim())));
    if (values.length < 2 || values.some((value) => value == null || Math.abs(value - values[0]) >= 1e-9)) return false;
    const studentValue = numericValue(stripLabel(typed));
    return studentValue != null && Math.abs(studentValue - values[0]) < 1e-9;
  }
  isRight = (input, answer) => {
    if (answer == null || !String(input ?? "").trim()) return false;
    return (Array.isArray(answer) ? answer : [answer]).some((value) =>
      value != null && equivalentHomeworkAnswer(input, value));
  };

  return { norm, numberOf, stripLabel, numericValue, isRight, fullerFormHint };
})();

function activeHomeworkGoal() {
  return hwGoalSnapshot().goal;
}

function updateProgress() {
  // Answers typed or chosen are saved by saveState(); what counts toward tonight's
  // goal is a problem that is solved (or compared with the key), so the meter,
  // the pips and the mystery lock all move together, from one place.
  hwRenderGoal(true);
  if (typeof fpUpdatePipsState === "function") {
    fpUpdatePipsState();
  }
}

function setProblemCheckResult(idx, isCorrect, message, tone) {
  const resultEl = document.getElementById("problem_result_" + idx);
  if (!resultEl) return;
  resultEl.textContent = message || "";
  resultEl.className = "problem-check-result";
  if (message) {
    resultEl.classList.add(tone || (isCorrect ? "is-correct" : "is-incorrect"));
  }
}

// Shared, local-only evidence enrichment. It loads only when a family checks
// work and degrades silently if the production bridge is unavailable.
const hwPendingHelp = Object.create(null);
let hwInstructionalEnginePromise;
function hwEvidenceState() {
  return {
    get() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch (e) { return {}; }
    },
    set(patch) {
      try {
        const saved = this.get();
        const next = { ...saved, ...patch };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        window.__HW_INSTRUCTIONAL_EVIDENCE__ = next.instructionalEvidence || null;
      } catch (e) { /* optional evidence cannot interrupt homework save/resume */ }
    },
  };
}

function hwChoiceEvidence(section) {
  const selected = section?.querySelector(".mc-options input[type='radio']:checked");
  if (!selected) return {};
  try {
    const entries = JSON.parse(section.querySelector(".mc-options")?.dataset.choiceEvidence || "[]");
    const item = entries[Number(selected.value)];
    const tag = typeof item?.misconception === "string" ? item.misconception.trim() : "";
    return {
      misconception: /^[a-z0-9][a-z0-9._-]{0,59}$/i.test(tag) ? tag : null,
      computationalSlip: item?.computationalSlip === true,
    };
  } catch (e) { return {}; }
}

function hwEvidenceActivity(section) {
  const topic = String(section?.dataset.topic || "lesson").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").slice(0, 80);
  return "family-homework-" + String(window.LESSON_ID || "lesson") + ":" + (topic || "lesson");
}

function hwShowInstructionalFeedback(idx, evidence, move) {
  const card = document.getElementById("problem_intelligence_" + idx);
  const section = document.getElementById("problem_" + idx);
  if (!card || !section) return;
  card.hidden = false;
  const guidance = card.querySelector("[data-intelligence-guidance]");
  const frame = card.querySelector("[data-intelligence-frame]");
  const coach = card.querySelector("[data-intelligence-coach]");
  const diagnostics = card.querySelector("[data-intelligence-diagnostics]");
  const next = card.querySelector("[data-intelligence-next]");
  const miss = evidence.kind !== "correct";
  card.dataset.nextLane = move.move === "targeted-repair" || miss ? "support" : move.move === "independent-transfer" ? "challenge" : "same-type";

  if (move.move === "check-the-calculation") {
    guidance.innerHTML = '<span class="lang-en">Check each operation and estimate whether the result makes sense.</span><span class="lang-es" lang="es">Revisa cada operación y estima si el resultado tiene sentido.</span>';
  } else if (move.move === "targeted-repair") {
    guidance.innerHTML = '<span class="lang-en">Use the model below to revisit this idea, then try a new problem.</span><span class="lang-es" lang="es">Usa el modelo de abajo para revisar esta idea y después intenta otro problema.</span>';
  } else if (move.move === "language-access") {
    guidance.innerHTML = '<span class="lang-en">Read the question in Spanish, then explain or show how you chose your step.</span><span class="lang-es" lang="es">Lee la pregunta en español y explica o muestra cómo elegiste el paso.</span>';
  } else if (move.move === "ask-targeted-math-question") {
    guidance.innerHTML = '<span class="lang-en">Look at the quantities. What changes, and what stays the same?</span><span class="lang-es" lang="es">Observa las cantidades. ¿Qué cambia y qué permanece igual?</span>';
  } else if (miss) {
    guidance.innerHTML = '<span class="lang-en">This check does not show your strategy yet. Choose the kind of help that would move you forward.</span><span class="lang-es" lang="es">Esta revisión todavía no muestra tu estrategia. Elige la ayuda que te serviría para avanzar.</span>';
  } else if (move.move === "independent-transfer") {
    guidance.innerHTML = '<span class="lang-en">You used the idea independently on a new problem. Try it again with a different example.</span><span class="lang-es" lang="es">Usaste la idea sin ayuda en un problema nuevo. Inténtalo otra vez con otro ejemplo.</span>';
  } else {
    guidance.innerHTML = '<span class="lang-en">You solved this one. Choose another problem when you are ready.</span><span class="lang-es" lang="es">Resolviste este problema. Elige otro cuando estés listo.</span>';
  }

  frame.hidden = !miss;
  frame.innerHTML = '<span class="lang-en">I noticed ___ . I chose ___ because ___.</span><span class="lang-es" lang="es">Noté ___ . Elegí ___ porque ___.</span>';
  coach.hidden = !miss;
  coach.innerHTML = '<strong><span class="lang-en">Family coach:</span><span class="lang-es" lang="es">Guía para familias:</span></strong> <span class="lang-en">Ask, “What do you notice in the model or the question?” Let the learner do the explaining.</span><span class="lang-es" lang="es">Pregunta: “¿Qué notas en el modelo o en la pregunta?” Deja que el estudiante explique.</span>';
  diagnostics.hidden = !miss || !!evidence.learnerSignal;
  next.hidden = false;
  next.innerHTML = '<span class="lang-en">' + (miss ? "Try another problem" : "Go to the next problem") + '</span><span class="lang-es" lang="es">' + (miss ? "Intentar otro problema" : "Ir al siguiente problema") + '</span>';
}

function hwRecordInstructionalEvidence(idx, section, correct, priorAttempts = 0) {
  const type = section.dataset.problemType;
  // Written explanations and self-review tables are not machine-judged as math.
  if (type === "open-response" || type === "error-analysis" || section.querySelector('[data-self-review="true"]')) return;
  hwInstructionalEnginePromise ||= import("/assets/game-studio-intelligence.js").catch(() => null);
  const authored = type === "multiple-choice" ? hwChoiceEvidence(section) : {};
  const supported = priorAttempts > 0 || revealForced[idx] === true;
  const activity = hwEvidenceActivity(section);
  const itemId = "problem-" + String(idx);
  const help = hwPendingHelp[idx] || {};
  delete hwPendingHelp[idx];
  hwInstructionalEnginePromise.then((engine) => {
    if (!engine?.recordInstructionalEvidence || !engine?.decideInstruction) return;
    const evidence = engine.recordInstructionalEvidence(hwEvidenceState(), {
      activity,
      itemId,
      correct: correct === true,
      misconception: authored.misconception,
      computationalSlip: authored.computationalSlip === true,
      supported,
      learnerSignal: help.signal,
      languageAccess: help.signal === "language-access" ? "learner-requested" : "none",
    });
    if (!evidence) return;
    const stemEs = section.querySelector(".problem-stem .lang-es")?.textContent.trim() || "";
    const stemEn = section.querySelector(".problem-stem .lang-en")?.textContent.trim() || "";
    const priorRepair = engine.readInstructionalEvidence(hwEvidenceState()).some((event) =>
      event.activity === activity && event.itemId !== itemId &&
      (event.condition === "supported" || event.kind === "misconception" || event.kind === "computational-slip"),
    );
    const move = engine.decideInstruction(evidence, {
      hasAuthoredTranslation: !!stemEs && stemEs !== stemEn,
      nextIndependent: evidence.kind === "correct" && evidence.condition === "independent" && priorRepair,
    });
    hwShowInstructionalFeedback(idx, evidence, move);
  });
}

function hwRestoreInstructionalFeedback() {
  const savedEvents = hwEvidenceState().get()?.instructionalEvidence?.events;
  if (!Array.isArray(savedEvents) || !savedEvents.length) return;
  hwInstructionalEnginePromise ||= import("/assets/game-studio-intelligence.js").catch(() => null);
  hwInstructionalEnginePromise.then((engine) => {
    if (!engine?.decideInstruction) return;
    const prefix = "family-homework-" + String(window.LESSON_ID || "lesson") + ":";
    const events = engine.readInstructionalEvidence(hwEvidenceState()).filter((event) => event.activity.startsWith(prefix));
    const latest = events.slice().reverse().find((event) => {
      const match = /^problem-(d+)$/.exec(event.itemId || "");
      const section = match && document.getElementById("problem_" + match[1]);
      return section && hwEvidenceActivity(section) === event.activity;
    });
    const match = /^problem-(d+)$/.exec(latest?.itemId || "");
    if (!match) return;
    const section = document.getElementById("problem_" + match[1]);
    const priorRepair = events.some((event) =>
      event.activity === latest.activity && event.itemId !== latest.itemId &&
      (event.condition === "supported" || event.kind === "misconception" || event.kind === "computational-slip"),
    );
    const move = engine.decideInstruction(latest, {
      nextIndependent: latest.kind === "correct" && latest.condition === "independent" && priorRepair,
    });
    hwShowInstructionalFeedback(Number(match[1]), latest, move);
  });
}

function hwChooseHelp(idx, signal) {
  if (!["calculation-check", "strategy-clarification", "language-access"].includes(signal)) return;
  hwPendingHelp[idx] = { signal };
  const section = document.getElementById("problem_" + idx);
  if (signal === "strategy-clarification") {
    const workspace = section?.querySelector(".hw-workspace-toggle");
    if (workspace) workspace.open = true;
  }
  const guidance = document.querySelector("#problem_intelligence_" + idx + " [data-intelligence-guidance]");
  if (!guidance) return;
  if (signal === "calculation-check") guidance.innerHTML = '<span class="lang-en">Recheck one operation at a time. Does your estimate agree?</span><span class="lang-es" lang="es">Revisa una operación a la vez. ¿Coincide con tu estimación?</span>';
  else if (signal === "strategy-clarification") guidance.innerHTML = '<span class="lang-en">Use the visual workspace. What does each part represent?</span><span class="lang-es" lang="es">Usa el espacio visual. ¿Qué representa cada parte?</span>';
  else {
    document.querySelector('[data-lang-mode="es"]')?.click();
    guidance.innerHTML = '<span class="lang-en">Read the authored Spanish version and use the sentence frame to explain your thinking.</span><span class="lang-es" lang="es">Lee la versión en español y usa el marco de oración para explicar tu razonamiento.</span>';
  }
}

function hwGoToNextPractice(idx) {
  const current = document.getElementById("problem_" + idx);
  if (!current) return;
  /* In order: the next problem not yet done after this one, then any earlier one still open, then Finish. */
  const list = fpGetAllActiveProblems();
  const from = list.indexOf(current);
  const open = (item) => item !== current && !item.classList.contains("correct") && !item.classList.contains("reviewed");
  const next = list.slice(from + 1).find(open) || list.slice(0, Math.max(0, from)).find(open);
  if (!next) {
    switchHomeworkTab("done");
    return;
  }
  hwShowProblem(next);
}

/* Bring a problem on screen: its stop, the extended set or bonus practice if it lives there, and
   the one-at-a-time stepper's current problem. Scrolling alone does nothing to a stepped-away problem. */
function hwShowProblem(next) {
  const bonus = next.closest(".more-practice");
  if (bonus) bonus.open = true;
  if (next.hidden) setHomeworkRoute("full", { silent: true, keepTab: true });
  const stop = next.closest("[data-tab-panel]")?.dataset.tabPanel;
  if (stop && document.body.dataset.activeTab !== stop) switchHomeworkTab(stop);
  const box = next.parentElement;
  const bar = box?.previousElementSibling;
  if (bar?.classList.contains("hw-stepper-bar")) {
    const items = [...box.querySelectorAll(":scope > .problem-section")];
    bar.querySelectorAll(".hw-stepper-dot")[items.indexOf(next)]?.click();
  }
  const at = fpGetAllActiveProblems().indexOf(next);
  if (at > -1) fpShowProblem(at);
  next.scrollIntoView({ behavior: "smooth", block: "start" });
  next.querySelector("input, select, button")?.focus({ preventScroll: true });
}

function playCheckSound(isCorrect) {
  if (isCorrect) {
    if (!soundEnabled) return;
    try {
      initAudio();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch (e) {}
  } else {
    playFailureSound();
  }
}

/* Feedback text is built in JS, so it cannot use the .lang-en/.lang-es span
   pair the rest of the page toggles. Pick the language the family is actually
   reading; fall back to English whenever no Spanish was authored. */
function pickLangText(en, es) {
  const esText = (es || "").trim();
  if (esText && document.body.classList.contains("lang-mode-es")) return esText;
  return en || "";
}


/* A workspace with saved work reopens; printing opens them all so paper
   still has room to work. */
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    document.querySelectorAll(".hw-workspace-toggle").forEach((d) => {
      const work = d.querySelector(".hw-work-input");
      const graph = d.querySelector("[data-graph-state]");
      if ((work && work.value.trim()) || (graph && graph.value)) d.open = true;
    });
  }, 0);
});
window.addEventListener("beforeprint", () => {
  document.querySelectorAll(".hw-workspace-toggle").forEach((d) => { d.open = true; });
});

/* Try Together ladder: a tapped choice answers back at once — green with the
   explanation when right, the authored reason for THAT mistake when not. */
function checkLadderChoice(input, silent) {
  const item = input.closest(".ladder-item");
  if (!item) return;
  const fbEl = item.querySelector(".ladder-feedback");
  item.querySelectorAll(".ladder-choice").forEach((l) => l.classList.remove("is-correct", "is-incorrect"));
  const right = input.dataset.correct === "true";
  input.closest(".ladder-choice")?.classList.add(right ? "is-correct" : "is-incorrect");
  if (fbEl) {
    const why = pickLangText(input.dataset.fb, input.dataset.fbEs);
    fbEl.className = "ladder-feedback " + (right ? "is-correct" : "is-incorrect");
    fbEl.textContent = right
      ? [pickLangText("✓ Yes!", "✓ ¡Sí!"), why].filter(Boolean).join(" ")
      : [pickLangText("Not quite.", "Todavía no."), why || pickLangText("Try another choice.", "Prueba otra opción.")].join(" ");
  }
  if (!silent) saveState();
}


function translateProblemOptions() {
  const es = document.body.classList.contains("lang-mode-es");
  document.querySelectorAll("option[data-text-en]").forEach(option => { option.textContent = es ? option.dataset.textEs : option.dataset.textEn; });
}
new MutationObserver(translateProblemOptions).observe(document.body, { attributes: true, attributeFilter: ["class"] });
document.addEventListener("DOMContentLoaded", translateProblemOptions);

// Tighten each lesson diagram's viewBox to its drawing, so the figure fills its card instead of a third of it.
function tightenDiagrams() {
  const fit = (svg) => {
    if (svg.dataset.tight) return;
    let box;
    try {
      box = svg.getBBox();
    } catch (e) {
      return;
    }
    if (!box.width || !box.height) return;
    const pad = Math.max(box.width, box.height) * 0.06;
    svg.setAttribute("viewBox", [box.x - pad, box.y - pad, box.width + 2 * pad, box.height + 2 * pad].join(" "));
    svg.dataset.tight = "1";
  };
  document.querySelectorAll(".family-specific-model svg").forEach((svg) => {
    if (!("ResizeObserver" in window)) return fit(svg);
    new ResizeObserver((_, ro) => {
      if (svg.getBoundingClientRect().width > 0) {
        fit(svg);
        ro.disconnect();
      }
    }).observe(svg);
  });
}
document.addEventListener("DOMContentLoaded", tightenDiagrams);

// Speech Rate & Big Idea Narration
let vocabSpeechRate = 0.9;
function toggleVocabSpeed() {
  const btn = document.getElementById("vocab_speed_btn");
  const label = document.getElementById("vocab_speed_label");
  if (vocabSpeechRate === 0.9) {
    vocabSpeechRate = 0.65;
    if (label) label.textContent = "Slow";
  } else {
    vocabSpeechRate = 0.9;
    if (label) label.textContent = "Normal";
  }
}

function speakBigIdea(textEn, textEs) {
  hwVoice.speak(textEn, textEs);
}

// Math Talk Prompt Spinner
const mathTalkList = [
  {
    qEn: "Can you show me how you see that in your work or a quick sketch?",
    qEs: "¿Puedes mostrarme cómo ves eso en tu trabajo o en un dibujo rápido?",
    fEn: "Follow-up: Point to where each number from the problem shows up.",
    fEs: "Seguimiento: Señala dónde aparece cada número del problema.",
  },
  {
    qEn: "What would happen if we doubled the numbers in this problem?",
    qEs: "¿Qué pasaría si duplicamos los números de este problema?",
    fEn: "Follow-up: Does the relationship stay the same or change?",
    fEs: "Seguimiento: ¿La relación se mantiene igual o cambia?",
  },
  {
    qEn: "What is another way we could solve or explain this together?",
    qEs: "¿De qué otra forma podríamos resolverlo o explicarlo juntos?",
    fEn: "Follow-up: Can we check it using another model or tool?",
    fEs: "Seguimiento: ¿Podemos comprobarlo usando otra herramienta o modelo?",
  },
  {
    qEn: "How would you explain this step to a 5th grader?",
    qEs: "¿Cómo le explicarías este paso a un estudiante de 5.º grado?",
    fEn: "Follow-up: What vocabulary word makes the explanation clearest?",
    fEs: "Seguimiento: ¿Qué palabra de vocabulario hace más clara la explicación?",
  },
  {
    qEn: "Before we calculate, what is a reasonable estimate for the answer?",
    qEs: "¿Antes de calcular, cuál es una estimación razonable para la respuesta?",
    fEn: "Follow-up: Should the answer be bigger or smaller than the starting numbers?",
    fEs: "Seguimiento: ¿La respuesta debe ser mayor o menor que los números iniciales?",
  }
];
let currentTalkIdx = 0;

function spinMathTalkPrompt() {
  currentTalkIdx = (currentTalkIdx + 1) % mathTalkList.length;
  const item = mathTalkList[currentTalkIdx];
  const qEn = document.getElementById("math_talk_en");
  const qEs = document.getElementById("math_talk_es");
  const fEn = document.getElementById("math_talk_follow_en");
  const fEs = document.getElementById("math_talk_follow_es");
  if (qEn) qEn.textContent = item.qEn;
  if (qEs) qEs.textContent = item.qEs;
  if (fEn) fEn.textContent = item.fEn;
  if (fEs) fEs.textContent = item.fEs;
  if (typeof playTabSwitchSound === "function") playTabSwitchSound();
  const card = document.getElementById("math_talk_card");
  if (card) {
    card.classList.add("is-spinning");
    setTimeout(() => card.classList.remove("is-spinning"), 300);
  }
}

// In-Page Workbench Tools
function openWorkbench(tool) {
  if (typeof switchHomeworkTab === "function") switchHomeworkTab("connect");
  const drawer = document.querySelector(".workbench-drawer");
  if (!drawer) return;
  if (drawer) {
    drawer.open = true;
    drawer.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const lessonTool = tool || drawer.dataset.workbenchTool || "";
  if (lessonTool && typeof switchWorkbenchTool === "function") {
    switchWorkbenchTool(lessonTool);
  }
}

function workbenchActionButton(labelEn, labelEs) {
  if (!document.querySelector(".workbench-drawer")) return "";
  return '<button type="button" class="btn btn-sm btn-outline-secondary" data-act="openWorkbench">' +
    '🧮 <span class="lang-en">' + labelEn + '</span><span class="lang-es" lang="es">' + labelEs + '</span></button>';
}

function switchWorkbenchTool(tool) {
  document.querySelectorAll(".wb-tool-tab").forEach(t => t.classList.remove("is-active"));
  document.querySelectorAll(".wb-panel").forEach(p => p.hidden = true);
  const activeTab = document.getElementById("wb_tab_" + tool);
  const activePanel = document.getElementById("wb_panel_" + tool);
  if (activeTab) activeTab.classList.add("is-active");
  if (activePanel) activePanel.hidden = false;
  if (tool === "coords") drawCoordGrid();
  if (tool === "tapes") updateTapeDiagram();
  if (typeof playTabSwitchSound === "function") playTabSwitchSound();
}

function addFractionBar(denom) {
  const stage = document.getElementById("fraction_stage_canvas");
  if (!stage) return;
  const row = document.createElement("div");
  row.className = "fraction-row";
  for (let i = 0; i < denom; i++) {
    const tile = document.createElement("div");
    tile.className = "frac-tile tile-" + denom;
    tile.textContent = "1/" + denom;
    row.appendChild(tile);
  }
  stage.appendChild(row);
  if (typeof playMatchSound === "function") playMatchSound();
}

function clearFractionBars() {
  const stage = document.getElementById("fraction_stage_canvas");
  if (!stage) return;
  stage.innerHTML = '<div class="fraction-row ref-row"><div class="frac-tile tile-1"><span class="lang-en">1 Whole (1.0)</span><span class="lang-es" lang="es">1 Entero (1.0)</span></div></div>';
}

function loadFractionComparison(type) {
  const stage = document.getElementById("fraction_stage_canvas");
  if (!stage) return;
  clearFractionBars();
  if (type === "half") {
    addFractionBar(2);
    addFractionBar(4);
  } else if (type === "third") {
    addFractionBar(3);
    addFractionBar(6);
  } else if (type === "threefourths") {
    addFractionBar(4);
    addFractionBar(8);
  }
  if (typeof playMatchSound === "function") playMatchSound();
}

function drawCoordGrid() {
  const svg = document.getElementById("interactive_coord_svg");
  if (!svg || svg.dataset.drawn) return;
  svg.dataset.drawn = "1";
  let content = "";
  for (let i = -5; i <= 5; i++) {
    const pos = i * 20;
    content += '<line x1="' + pos + '" y1="-100" x2="' + pos + '" y2="100" stroke="var(--fm-m-whole)" stroke-width="1" />';
    content += '<line x1="-100" y1="' + pos + '" x2="100" y2="' + pos + '" stroke="var(--fm-m-whole)" stroke-width="1" />';
  }
  content += '<line x1="-105" y1="0" x2="105" y2="0" stroke="var(--fm-primary)" stroke-width="2" />';
  content += '<line x1="0" y1="-105" x2="0" y2="105" stroke="var(--fm-primary)" stroke-width="2" />';
  // Every gridline numbered on the axes; the origin's 0 once, below-left.
  const tick = (x, y, v, anchor) =>
    '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '" font-size="10" font-weight="700" fill="var(--fm-text-muted)">' + (v < 0 ? "−" + -v : v) + "</text>";
  content += tick(-4, 13, 0, "end");
  for (let i = -5; i <= 5; i++) {
    if (!i) continue;
    content += tick(i * 20, 13, i, "middle") + tick(-4, -i * 20 + 4, i, "end");
  }
  content += '<circle id="coord_plot_dot" cx="0" cy="0" r="5" fill="var(--fm-m-unknown)" />';
  svg.innerHTML = content;
}

function plotCoordPoint(x, y) {
  drawCoordGrid();
  const dot = document.getElementById("coord_plot_dot");
  if (dot) {
    dot.setAttribute("cx", x * 20);
    dot.setAttribute("cy", -y * 20);
  }
  let quad = "Axes";
  let quadEs = "Ejes";
  if (x > 0 && y > 0) { quad = "Quadrant I (+, +)"; quadEs = "Cuadrante I (+, +)"; }
  else if (x < 0 && y > 0) { quad = "Quadrant II (−, +)"; quadEs = "Cuadrante II (−, +)"; }
  else if (x < 0 && y < 0) { quad = "Quadrant III (−, −)"; quadEs = "Cuadrante III (−, −)"; }
  else if (x > 0 && y < 0) { quad = "Quadrant IV (+, −)"; quadEs = "Cuadrante IV (+, −)"; }
  else if (x === 0 && y === 0) { quad = "Origin (0, 0)"; quadEs = "Origen (0, 0)"; }
  const readout = document.getElementById("coord_readout");
  if (readout) {
    readout.innerHTML = "(x: " + x + ", y: " + y + ') — <span class="lang-en">' + quad + '</span><span class="lang-es" lang="es">' + quadEs + "</span>";
  }
  if (typeof playTabSwitchSound === "function") playTabSwitchSound();
}

function clickCoordGrid(e) {
  const svg = document.getElementById("interactive_coord_svg");
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  const rawX = e.clientX - rect.left;
  const rawY = e.clientY - rect.top;
  const gridX = Math.round(((rawX / rect.width) * 240 - 120) / 20);
  const gridY = Math.round(-(((rawY / rect.height) * 240 - 120) / 20));
  const clampedX = Math.max(-5, Math.min(5, gridX));
  const clampedY = Math.max(-5, Math.min(5, gridY));
  plotCoordPoint(clampedX, clampedY);
}

function loadRatioPreset(a, b, f) {
  const slA = document.getElementById("tape_slider_a");
  const slB = document.getElementById("tape_slider_b");
  const slF = document.getElementById("tape_slider_factor");
  if (slA) slA.value = a;
  if (slB) slB.value = b;
  if (slF) slF.value = f;
  updateTapeDiagram();
  if (typeof playTabSwitchSound === "function") playTabSwitchSound();
}

function loadDecimalPreset(topStr, botStr) {
  const table = document.querySelector(".dec-grid-table tbody");
  if (!table) return;
  const rows = table.querySelectorAll("tr");
  if (rows.length < 2) return;

  function populateRow(row, valStr) {
    const inputs = row.querySelectorAll("input.dg-cell");
    inputs.forEach(inp => inp.value = "");
    const parts = String(valStr).split(".");
    const whole = parts[0] || "";
    const frac = parts[1] || "";
    if (whole.length >= 1) inputs[2].value = whole[whole.length - 1];
    if (whole.length >= 2) inputs[1].value = whole[whole.length - 2];
    if (whole.length >= 3) inputs[0].value = whole[whole.length - 3];
    if (frac.length >= 1) inputs[3].value = frac[0];
    if (frac.length >= 2) inputs[4].value = frac[1];
    if (frac.length >= 3) inputs[5].value = frac[2];
  }

  populateRow(rows[0], topStr);
  populateRow(rows[1], botStr);
  if (typeof playMatchSound === "function") playMatchSound();
}

function updateTapeDiagram() {
  const a = parseInt(document.getElementById("tape_slider_a")?.value || "3", 10);
  const b = parseInt(document.getElementById("tape_slider_b")?.value || "4", 10);
  const f = parseInt(document.getElementById("tape_slider_factor")?.value || "2", 10);
  const valA = document.getElementById("tape_val_a");
  const valB = document.getElementById("tape_val_b");
  const valF = document.getElementById("tape_val_factor");
  if (valA) valA.textContent = a * f + " (" + a + "×" + f + ")";
  if (valB) valB.textContent = b * f + " (" + b + "×" + f + ")";
  if (valF) valF.textContent = "×" + f;

  const render = document.getElementById("tape_diagram_render");
  if (!render) return;
  let html = '<div class="tape-bar-row"><span class="tape-label">Part A (' + (a*f) + '):</span><div class="tape-blocks">';
  for (let i = 0; i < a; i++) html += '<div class="tape-block tape-block-a">' + f + '</div>';
  html += '</div></div><div class="tape-bar-row"><span class="tape-label">Part B (' + (b*f) + '):</span><div class="tape-blocks">';
  for (let j = 0; j < b; j++) html += '<div class="tape-block tape-block-b">' + f + '</div>';
  html += '</div></div>';
  render.innerHTML = html;
}

function setCertRibbon(theme, btn) {
  document.querySelectorAll(".theme-btn").forEach(b => b.classList.remove("is-active"));
  if (btn) btn.classList.add("is-active");
  const cert = document.querySelector(".print-cert-card");
  if (!cert) return;
  cert.classList.remove("theme-emerald", "theme-sapphire", "theme-ruby");
  if (theme !== "gold") cert.classList.add("theme-" + theme);
  if (typeof playTabSwitchSound === "function") playTabSwitchSound();
}

function updateCertParentName(val) {
  const pName = document.getElementById("cert_parent_name");
  if (pName) pName.textContent = val || "Family Coach";
}

/* Family Coach: Explain opens after a real answer. An answer is any checked choice or
   any filled answer box in the problem; it is also re-read on load so a restored
   answer keeps Explain open. */
function unlockCoachExplain(section) {
  if (!section) return;
  section.querySelectorAll("[data-coach-explain]").forEach((btn) => {
    btn.disabled = false;
    const lock = btn.closest(".coach-explain-step")?.querySelector("[data-coach-lock]");
    if (lock) lock.hidden = true;
  });
}

function refreshCoachExplain(section) {
  if (!section) return;
  const answered = Array.from(section.querySelectorAll("input, textarea, select"))
    .filter((el) => !el.closest(".hw-workspace-toggle, .workspace-svg-wrapper"))
    .some((el) => (el.type === "radio" || el.type === "checkbox" ? el.checked : String(el.value || "").trim() !== ""));
  if (answered) unlockCoachExplain(section);
}

document.addEventListener("change", (e) => refreshCoachExplain(e.target.closest && e.target.closest(".problem-section")));
document.addEventListener("input", (e) => refreshCoachExplain(e.target.closest && e.target.closest(".problem-section")));
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".problem-section").forEach(refreshCoachExplain);
});

function checkProblem(idx, options) {
  const silent = options && options.silent;
  const priorAttempts = problemAttempts[idx] || 0;
  const section = document.getElementById("problem_" + idx);
  if (!section) return { correct: false, message: "" };
  refreshCoachExplain(section);

  const type = section.dataset.problemType;
  let isProblemCorrect = true;
  let reviewOnly = false;
  let feedbackMessage = "";

  section.classList.remove("correct", "incorrect", "reviewed");
  const explanationBoxes = section.querySelectorAll(".explanation-box, .visual-explanation-card");
  explanationBoxes.forEach((b) => b.remove());

  if (type === "multiple-choice") {
      const container = section.querySelector(".mc-options");
      const selected = container.querySelector("input[type='radio']:checked");
      const correctIdx = container.dataset.correct;
      const explanation = pickLangText(container.dataset.explanation, container.dataset.explanationEs);
      let ownHints = [];
      let ownHintsEs = [];
      try {
        ownHints = JSON.parse(container.dataset.hints || "[]");
        ownHintsEs = JSON.parse(container.dataset.hintsEs || "[]");
      } catch (e) {
        ownHints = [];
        ownHintsEs = [];
      }
      const ownHint = (n) => pickLangText(ownHints[n] || "", ownHintsEs[n] || ownHints[n] || "");
      let choiceFeedback = [];
      let choiceFeedbackEs = [];
      try {
        choiceFeedback = JSON.parse(container.dataset.choiceFeedback || "[]");
        choiceFeedbackEs = JSON.parse(container.dataset.choiceFeedbackEs || "[]");
      } catch (e) {
        choiceFeedback = [];
        choiceFeedbackEs = [];
      }

      // Reset radio option styles
      const labels = container.querySelectorAll(".mc-option-label");
      labels.forEach(l => l.classList.remove("is-correct", "is-incorrect"));

      let selectedFeedback = "";
      // A miss only counts as an attempt once an answer is actually chosen —
      // tapping Check on an empty question is not a try, and must not burn the
      // one coaching turn the student gets.
      let firstMiss = false;
      if (!selected) {
        isProblemCorrect = false;
      } else {
        const val = selected.value;
        if (val === correctIdx) {
          // Highlight selected label as correct
          const correctLabel = document.getElementById("label_q_" + idx + "_" + val);
          if (correctLabel) correctLabel.classList.add("is-correct");
        } else {
          isProblemCorrect = false;
          problemAttempts[idx] = (problemAttempts[idx] || 0) + 1;
          firstMiss = !revealIsDue(idx);
          // Highlight selected label as incorrect
          const incorrectLabel = document.getElementById("label_q_" + idx + "_" + val);
          if (incorrectLabel) incorrectLabel.classList.add("is-incorrect");
          // Show where the answer IS only once coaching has had its turn.
          if (!firstMiss) {
            const correctLabel = document.getElementById("label_q_" + idx + "_" + correctIdx);
            if (correctLabel) correctLabel.classList.add("is-correct");
          }
          const fbEn = choiceFeedback[val] || "";
          const fbEs = choiceFeedbackEs[val] || "";
          selectedFeedback = pickLangText(fbEn, fbEs);
        }
      }

      // Append visual explanation if checked
      if (selected) {
        const expDiv = document.createElement("div");
        expDiv.className = "visual-explanation-card explanation-box";
        if (isProblemCorrect) {
          let html = '<div class="exp-header"><span>✅ ' + pickLangText("Right. Why it works", "Correcto. Por qué funciona") + '</span></div>';
          const keyVisual = section.querySelector(".hw-answer-key-visual");
          if (keyVisual) {
            html += '<div class="exp-visual" style="margin:10px 0;">' + keyVisual.innerHTML + '</div>';
          }
          if (explanation) {
            html += '<div class="exp-why"><strong>💡 ' + pickLangText("Key Step:", "Paso clave:") + '</strong> ' + explanation + '</div>';
          }
          html += '<div class="exp-coach"><strong>💬 ' + pickLangText("Parent Coach Tip:", "Consejo para el tutor:") + '</strong> ' +
            pickLangText(
              'Ask your student: <em>“In your own words, why does this choice make mathematical sense?”</em>',
              'Pregunta a tu estudiante: <em>“En tus propias palabras, ¿por qué esta opción tiene sentido matemático?”</em>'
            ) + '</div>';
          expDiv.innerHTML = html;
        } else {
          const attempts = problemAttempts[idx] || 1;
          const tier = revealForced[idx] ? 3 : Math.min(3, attempts);

          if (tier === 1) {
            // Tier 1: Clarify & Trap
            expDiv.classList.add("is-nudge");
            let html = '<div class="exp-header"><span>🤔 ' + pickLangText("Not yet: what that answer shows", "Todavía no: qué muestra esa respuesta") + '</span></div>';
            if (selectedFeedback) {
              html += '<div class="exp-trap"><strong>⚠️ ' + pickLangText("What happened:", "Qué pasó:") + '</strong> ' + selectedFeedback + '</div>';
            } else {
              html += '<div class="exp-trap"><strong>⚠️ ' + pickLangText("Clarify:", "Aclaración:") + '</strong> ' +
                pickLangText("Check what quantity the question asks for and look at your units carefully.", "Revisa qué cantidad pide la pregunta y observa las unidades con atención.") + '</div>';
            }
            html += '<div class="exp-coach"><strong>💬 ' + pickLangText("Parent Coach Tip:", "Consejo para el tutor:") + '</strong> ' +
              pickLangText(
                'Ask your student: <em>“What is this problem asking you to find or compare?”</em> Then try another choice.',
                'Pregunta a tu estudiante: <em>“¿Qué te pide hallar o comparar este problema?”</em> Luego intenta otra opción.'
              ) + '</div>';
            html += '<div class="exp-retry" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;">' +
              '<button type="button" class="btn btn-sm btn-secondary hw-reveal-btn" data-act="forceReveal" data-args="[' + idx + ']">' +
              '<span class="lang-en">Show me how</span><span class="lang-es" lang="es">Muéstrame cómo</span></button>' +
              workbenchActionButton("Try with tonight's tool", "Probar con la herramienta de hoy") + '</div>';
            expDiv.innerHTML = html;
          } else if (tier === 2) {
            // Tier 2: Strategy Clue & Model
            expDiv.classList.add("is-nudge");
            let html = '<div class="exp-header"><span>💡 ' + pickLangText("Look again: a strategy clue", "Mira otra vez: una pista de estrategia") + '</span></div>';
            if (selectedFeedback) {
              html += '<div class="exp-trap"><strong>⚠️ ' + pickLangText("Remember:", "Recuerda:") + '</strong> ' + selectedFeedback + '</div>';
            }
            /* The clue is THIS problem's own second hint. The neutral line below is only for an item
               an author left without hints; it names no operation or concept. */
            html += '<div class="exp-why"><strong>🎯 ' + pickLangText("Strategy Clue:", "Pista de estrategia:") + '</strong> ' +
              (ownHint(1) || ownHint(0) || pickLangText(
                'Draw or model the situation. What does each number in the problem stand for?',
                'Dibuja o modela la situación. ¿Qué representa cada número del problema?'
              )) + '</div>';
            html += '<div class="exp-coach"><strong>💬 ' + pickLangText("Parent Coach Tip:", "Consejo para el tutor:") + '</strong> ' +
              pickLangText(
                'Ask: <em>“What does each number in the problem stand for? What is the question asking for?”</em>',
                'Pregunta: <em>“¿Qué representa cada número del problema? ¿Qué se pide encontrar?”</em>'
              ) + '</div>';
            html += '<div class="exp-retry" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;">' +
              '<button type="button" class="btn btn-sm btn-secondary hw-reveal-btn" data-act="forceReveal" data-args="[' + idx + ']">' +
              '<span class="lang-en">Show me how</span><span class="lang-es" lang="es">Muéstrame cómo</span></button>' +
              workbenchActionButton("Open tonight's tool", "Abrir la herramienta de hoy") + '</div>';
            expDiv.innerHTML = html;
            appendWorkedExample(expDiv);
          } else {
            // Tier 3: Full Step-by-Step Walkthrough
            let html = '<div class="exp-header"><span>🔍 ' + pickLangText("A worked example, step by step", "Un ejemplo resuelto, paso a paso") + '</span></div>';
            const keyVisual = section.querySelector(".hw-answer-key-visual");
            if (keyVisual) {
              html += '<div class="exp-visual" style="margin:10px 0;">' + keyVisual.innerHTML + '</div>';
            }
            if (selectedFeedback) {
              html += '<div class="exp-trap"><strong>⚠️ ' + pickLangText("Trap to avoid:", "Trampa a evitar:") + '</strong> ' + selectedFeedback + '</div>';
            }
            if (explanation) {
              html += '<div class="exp-why"><strong>💡 ' + pickLangText("Key Step & Solution:", "Paso clave y solución:") + '</strong> ' + explanation + '</div>';
            }
            html += '<div class="exp-coach"><strong>💬 ' + pickLangText("Parent Coach Tip:", "Consejo para el tutor:") + '</strong> ' +
              pickLangText(
                'Ask your student: <em>“In your own words, how does the highlighted green answer solve the problem?”</em>',
                'Pregunta a tu estudiante: <em>“En tus propias palabras, ¿cómo la respuesta verde destacada resuelve el problema?”</em>'
              ) + '</div>';
            const workbenchButton = workbenchActionButton("Model with tonight's tool", "Modelar con la herramienta de hoy");
            if (workbenchButton) html += '<div class="exp-tool" style="margin-top:8px;">' + workbenchButton + '</div>';
            expDiv.innerHTML = html;
          }
        }
        container.appendChild(expDiv);
      }

    } else if (type === "matching-game") {
      const rows = section.querySelectorAll(".matching-row");

      rows.forEach(row => {
        const select = row.querySelector(".matching-select");
        const correct = row.dataset.correct;
        const feedbackBadge = row.querySelector(".feedback-badge");

        select.classList.remove("is-correct", "is-incorrect");
        feedbackBadge.className = "feedback-badge";

        if (select.value === "") {
          isProblemCorrect = false;
          select.classList.add("is-incorrect");
          feedbackBadge.classList.add("error-cross");
        } else if (select.value === correct) {
          select.classList.add("is-correct");
          feedbackBadge.classList.add("success-check");
        } else {
          isProblemCorrect = false;
          select.classList.add("is-incorrect");
          feedbackBadge.classList.add("error-cross");
        }
      });

    } else if (type === "drag-sort") {
      if (section.dataset.problemSubtype === "drag-order") {
        const workspace = section.querySelector(".drag-order-workspace");
        const list = section.querySelector(".drag-order-list");
        let correct = [];
        try {
          correct = JSON.parse(workspace?.dataset.correctOrder || "[]");
        } catch (e) {
          correct = [];
        }
        const rows = Array.from(list?.querySelectorAll(".drag-order-row") || []);
        rows.forEach((row, i) => {
          row.classList.remove("is-correct", "is-incorrect");
          if (row.dataset.stepText === correct[i]) {
            row.classList.add("is-correct");
          } else {
            isProblemCorrect = false;
            row.classList.add("is-incorrect");
          }
        });
      } else {
        const dragCards = section.querySelectorAll(".drag-card");

        dragCards.forEach(card => {
          card.classList.remove("is-correct", "is-incorrect");
          const correctCat = card.dataset.correctCategory;
          const parentCol = card.parentElement;

          const column = card.closest(".drag-column");
          if (column) {
            const actualCat = column.dataset.categoryId;
            if (actualCat === correctCat) {
              card.classList.add("is-correct");
            } else {
              isProblemCorrect = false;
              card.classList.add("is-incorrect");
            }
          } else {
            isProblemCorrect = false;
            card.classList.add("is-incorrect");
          }
        });
      }

    } else if (type === "fill-table") {
      const inputs = section.querySelectorAll(".table-input");

      inputs.forEach(input => {
        input.parentElement.querySelector(".table-sample")?.remove();
        if (input.dataset.selfReview === "true" && input.value.trim()) {
          const sample = document.createElement("p"); sample.className = "table-sample";
          sample.textContent = pickLangText("Compare your response with this example: ", "Compara tu respuesta con este ejemplo: ") + pickLangText(input.dataset.correct, input.dataset.correctEs);
          input.parentElement.append(sample);
        }
        input.classList.remove("is-correct", "is-incorrect");
        const wrapper = input.parentElement;
        const feedbackBadge = wrapper.querySelector(".feedback-badge");
        feedbackBadge.className = "feedback-badge";

        const correctVal = input.dataset.correct;
        const studentVal = input.value;

        if (studentVal.trim() === "") {
          isProblemCorrect = false;
          input.classList.add("is-incorrect");
          feedbackBadge.classList.add("error-cross");
        } else if (input.dataset.selfReview === "true" || NTAnswerMatch.isRight(studentVal, correctVal) || (input.dataset.correctEs && NTAnswerMatch.isRight(studentVal, input.dataset.correctEs))) {
          input.classList.add("is-correct");
          feedbackBadge.classList.add("success-check");
        } else {
          isProblemCorrect = false;
          input.classList.add("is-incorrect");
          feedbackBadge.classList.add("error-cross");
        }
      });

    } else if (type === "error-analysis") {
      const select = section.querySelector(".error-step-select");
      const textarea = section.querySelector(".error-explain-textarea");
      const revealBox = section.querySelector(".reveal-box");

      // Clean select and textarea validation states
      select.classList.remove("is-correct", "is-incorrect");
      textarea.classList.remove("is-correct", "is-incorrect");

      const selectBadge = select.parentElement.querySelector(".feedback-badge");
      const textareaBadge = textarea.parentElement.querySelector(".feedback-badge");
      selectBadge.className = "feedback-badge";
      textareaBadge.className = "feedback-badge";

      const correctStep = select.dataset.correct;

      // Highlight worked steps inside paper clipboard based on selection
      const workedSteps = section.querySelectorAll(".worked-step");
      workedSteps.forEach(s => s.classList.remove("highlighted"));

      if (select.value !== "") {
        const stepElement = document.getElementById("step_q_" + idx + "_" + select.value);
        if (stepElement) stepElement.classList.add("highlighted");
      }

      // Check step selection
      if (select.value === correctStep) {
        select.classList.add("is-correct");
        selectBadge.classList.add("success-check");
      } else {
        isProblemCorrect = false;
        select.classList.add("is-incorrect");
        selectBadge.classList.add("error-cross");
      }

      // Check written explanation
      if (textarea.value.trim().length >= 15) {
        textarea.classList.add("is-correct");
        textareaBadge.classList.add("success-check");
      } else {
        isProblemCorrect = false;
        textarea.classList.add("is-incorrect");
        textareaBadge.classList.add("error-cross");
      }

      // Show correct work reference for reinforcement
      if (revealBox) {
        revealBox.style.display = "block";
      }

    } else if (type === "open-response") {
      const textarea = section.querySelector(".open-response-textarea");
      textarea.classList.remove("is-correct", "is-incorrect");
      const badge = textarea.parentElement.querySelector(".feedback-badge");
      badge.className = "feedback-badge";

      const minLen = parseInt(textarea.dataset.minLength) || 15;
      const text = textarea.value.trim();

      /* A written explanation cannot be marked right by a script. It used to
         turn green and count as correct for ANY 15+ characters — a long wrong
         answer ("12 because you add 2 six times") scored 2/6. Now a long
         enough answer is SAVED for review: neutral colour, the answer key
         opens beside it, and the only thing claimed is whether the key result
         appears in what the student wrote. */
      if (text.length >= minLen) {
        reviewOnly = true;
        let keyNumbers = [];
        try { keyNumbers = JSON.parse(textarea.dataset.keyNumbers || "[]"); } catch (e) {}
        const said = (text.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/g) || []);
        const hit = keyNumbers.find((n) => said.includes(n));
        feedbackMessage = !keyNumbers.length
          ? pickLangText("Saved. Now open the answer key below and compare your reasoning with it.", "Guardado. Ahora abre la clave de respuestas y compara tu razonamiento.")
          : hit
            ? pickLangText("Saved. Your answer includes " + hit + " — compare your reasoning with the answer key below.", "Guardado. Tu respuesta incluye " + hit + ": compara tu razonamiento con la clave de abajo.")
            : pickLangText("Saved, but the key result is not in your answer yet. Check your numbers against the answer key below.", "Guardado, pero el resultado clave todavía no aparece. Revisa tus números con la clave de abajo.");
        const key = section.querySelector(".hw-answer-key");
        if (key && !silent) key.open = true;
      } else {
        isProblemCorrect = false;
        textarea.classList.add("is-incorrect");
        badge.classList.add("error-cross");
        feedbackMessage = pickLangText("Write a bit more to explain your reasoning.", "Escribe un poco más para explicar tu razonamiento.");
      }
    }

  // Build per-problem feedback message
  if (!feedbackMessage) {
    if (type === "multiple-choice") {
      const container = section.querySelector(".mc-options");
      const explanation = pickLangText(container?.dataset.explanation, container?.dataset.explanationEs);
      if (isProblemCorrect) {
        // Name the idea the answer used: the problem's own first explanation sentence.
        var ideaMatch = explanation ? explanation.match(/^.*?[.!?](?=\s|$)/) : null;
        var idea = ideaMatch ? ideaMatch[0] : (explanation || "");
        feedbackMessage = idea
          ? pickLangText("✓ Correct. You used this idea: " + idea, "✓ Correcto. Usaste esta idea: " + idea)
          : pickLangText("✓ Correct! Read the explanation above.", "✓ ¡Correcto! Lee la explicación de arriba.");
      } else if (!section.querySelector("input[type='radio']:checked")) {
        feedbackMessage = pickLangText("Choose an answer, then check again.", "Elige una respuesta y revisa otra vez.");
      } else if (!revealIsDue(idx)) {
        const att = problemAttempts[idx] || 1;
        feedbackMessage = att === 1
          ? pickLangText("Not yet. Read what happened above, then try again.", "Todavía no. Lee qué pasó arriba e inténtalo de nuevo.")
          : pickLangText("Still tricky — review Hint 2 above and test with Math Tools.", "Casi: revisa la Pista 2 arriba y prueba con las herramientas.");
      } else {
        feedbackMessage = pickLangText(
          "Review complete — the correct choice is highlighted in green. Review the visual walkthrough above!",
          "Repaso completo: la opción correcta está resaltada en verde. ¡Revisa la solución paso a paso arriba!"
        );
      }
    } else if (type === "matching-game") {
      const rows = section.querySelectorAll(".matching-row");
      const right = Array.from(rows).filter((row) => {
        const sel = row.querySelector(".matching-select");
        return sel && sel.value === row.dataset.correct;
      }).length;
      feedbackMessage = isProblemCorrect
        ? pickLangText("All " + rows.length + " matches are correct!", "¡Las " + rows.length + " parejas son correctas!")
        : pickLangText(right + " of " + rows.length + " matches correct. Fix the red dropdowns and check again.", right + " de " + rows.length + " parejas correctas. Revisa los menús rojos e intenta otra vez.");
    } else if (type === "drag-sort") {
      if (section.dataset.problemSubtype === "drag-order") {
        const rows = section.querySelectorAll(".drag-order-row");
        const right = Array.from(rows).filter((r) => r.classList.contains("is-correct")).length;
        feedbackMessage = isProblemCorrect
          ? pickLangText("Every step is in the right sequence!", "¡Todos los pasos están en el orden correcto!")
          : pickLangText(right + " of " + rows.length + " steps in the right spot. Use ▲ ▼ to rearrange.", right + " de " + rows.length + " pasos en el lugar correcto. Usa ▲ ▼ para reordenar.");
      } else {
        const cards = section.querySelectorAll(".drag-card");
        const right = Array.from(cards).filter((c) => c.classList.contains("is-correct")).length;
        feedbackMessage = isProblemCorrect
          ? pickLangText("Every card is sorted into the correct column!", "¡Todas las tarjetas están en la columna correcta!")
          : pickLangText(right + " of " + cards.length + " cards in the right place. Move the highlighted cards.", right + " de " + cards.length + " tarjetas en el lugar correcto. Mueve las tarjetas resaltadas.");
      }
    } else if (type === "fill-table") {
      const inputs = section.querySelectorAll(".table-input");
      const right = Array.from(inputs).filter((i) => i.classList.contains("is-correct")).length;
      feedbackMessage = isProblemCorrect
        ? (section.querySelector('[data-self-review="true"]') ? pickLangText("Responses recorded. Compare your explanations with the examples; other valid explanations are possible.", "Respuestas guardadas. Compara tus explicaciones con los ejemplos; hay otras explicaciones válidas.") : pickLangText("Table complete — checked answers are correct!", "Tabla completa: las respuestas comprobadas son correctas."))
        : pickLangText(right + " of " + inputs.length + " cells checked. Revisit the red boxes.", right + " de " + inputs.length + " casillas revisadas. Revisa las casillas rojas.");
    } else if (type === "error-analysis") {
      feedbackMessage = isProblemCorrect
        ? pickLangText("You found the error and wrote an explanation. Compare it with the reference.", "Encontraste el error y escribiste una explicación. Compárala con la referencia.")
        : pickLangText("Check the step you selected and write a fuller explanation (at least 15 characters).", "Revisa el paso elegido y escribe una explicación más completa (al menos 15 caracteres).");
    } else if (type === "open-response") {
      feedbackMessage = isProblemCorrect
        ? pickLangText("Response recorded. Read it back and check that it explains your reasoning.", "Respuesta guardada. Léela y comprueba que explique tu razonamiento.")
        : pickLangText(feedbackMessage || "Add more detail or key vocabulary, then check again.", "Agrega más detalles o vocabulario y revisa otra vez.");
    }
  }

  if (!isProblemCorrect && !reviewOnly && !silent && type !== "multiple-choice" && hasRealAttempt(section, type)) {
    problemAttempts[idx] = (problemAttempts[idx] || 0) + 1;
    escalateHint(section, idx, type);
  }

  if (reviewOnly) {
    section.classList.add("reviewed");
    setProblemCheckResult(idx, true, feedbackMessage, "is-reviewed");
    if (!silent) updateScoreSummary();
    return { correct: false, done: true, message: feedbackMessage };
  }

  if (isProblemCorrect) {
    section.classList.add("correct");
    currentStreak++;
  } else {
    section.classList.add("incorrect");
    currentStreak = 0;
  }

  // Update live streak banner
  const streakBanner = document.getElementById("hw_streak_banner");
  const streakCount = document.getElementById("hw_streak_count");
  const streakCountEs = document.getElementById("hw_streak_count_es");
  if (streakBanner && streakCount) {
    if (currentStreak >= 2) {
      streakCount.textContent = currentStreak;
      if (streakCountEs) streakCountEs.textContent = currentStreak;
      streakBanner.hidden = false;
    } else {
      streakBanner.hidden = true;
    }
  }

  const shouldRecord = !silent || (options && options.recordEvidence === true);
  const hasScoredResponse = type === "multiple-choice"
    ? !!section.querySelector(".mc-options input[type='radio']:checked")
    : type === "matching-game"
      ? Array.from(section.querySelectorAll(".matching-select")).some((input) => input.value !== "")
      : type === "fill-table"
        ? Array.from(section.querySelectorAll(".table-input")).some((input) => input.value.trim() !== "")
        : type === "drag-sort"
          ? hasRealAttempt(section, type)
          : false;
  if (shouldRecord && hasScoredResponse && !reviewOnly) {
    hwRecordInstructionalEvidence(idx, section, isProblemCorrect, priorAttempts);
  }

  setProblemCheckResult(idx, isProblemCorrect, feedbackMessage);

  if (!silent) {
    playCheckSound(isProblemCorrect);
    if (isProblemCorrect) {
      triggerConfettiBurst(null, null, 40);
    }
    updateScoreSummary();
  }

  return { correct: isProblemCorrect, message: feedbackMessage };
}

function updateScoreSummary() {
  hwRenderGoal(true);
}

function checkWorksheet() {
  const problems = activeCoreProblems();
  let correctCount = 0;

  problems.forEach((section) => {
    const idx = parseInt((section.id || "").replace("problem_", ""), 10);
    if (Number.isNaN(idx)) return;
    const result = checkProblem(idx, { silent: true, recordEvidence: true });
    if (result.correct || result.done) correctCount++;
  });

  const snap = hwGoalSnapshot();
  hwRenderGoal(true);
  if (correctCount >= snap.goal) return;
  if (correctCount === problems.length && problems.length > 0) playSuccessArpeggio();
  else playFailureSound();
}

function resetWorksheet() {
  hwConfirm(
    "Reset all your work on this page?",
    "¿Borrar todo tu trabajo en esta página?",
    "Yes, reset",
    "Sí, borrar",
    "Keep my work",
    "Conservar mi trabajo",
    resetWorksheetNow,
  );
}

function resetWorksheetNow() {
  localStorage.removeItem(STORAGE_KEY);
  window.__HW_INSTRUCTIONAL_EVIDENCE__ = null;
  Object.keys(hwPendingHelp).forEach((idx) => delete hwPendingHelp[idx]);
  document.querySelectorAll(".hw-intelligence-card").forEach((card) => { card.hidden = true; });
  hwClearProgress();
  Object.keys(problemAttempts).forEach((k) => delete problemAttempts[k]);
  Object.keys(revealForced).forEach((k) => delete revealForced[k]);
  currentStreak = 0;

  // Clear normal text inputs, textareas, dropdowns, and radios
  const textareas = document.querySelectorAll("textarea");
  textareas.forEach(t => {
    t.value = "";
    t.classList.remove("is-correct", "is-incorrect");
  });

  const inputs = document.querySelectorAll("input[type='text']");
  inputs.forEach(i => {
    i.value = "";
    i.classList.remove("is-correct", "is-incorrect");
  });

  const selects = document.querySelectorAll("select:not(.mobile-cat-select)");
  selects.forEach(s => {
    s.value = "";
    s.classList.remove("is-correct", "is-incorrect");
  });

  const radios = document.querySelectorAll("input[type='radio']");
  radios.forEach(r => r.checked = false);

  const labels = document.querySelectorAll(".mc-option-label, .ladder-choice");
  labels.forEach(l => l.classList.remove("is-correct", "is-incorrect"));
  document.querySelectorAll(".ladder-feedback").forEach((el) => { el.textContent = ""; el.className = "ladder-feedback"; });

  // Clear feedback badges and sections
  const badges = document.querySelectorAll(".feedback-badge");
  badges.forEach(b => b.className = "feedback-badge");

  const sections = document.querySelectorAll(".problem-section");
  document.querySelectorAll(".problem-check-result").forEach((el) => {
    el.textContent = "";
    el.className = "problem-check-result";
  });

  sections.forEach(s => {
    s.classList.remove("correct", "incorrect", "reviewed");
    const expBoxes = s.querySelectorAll(".explanation-box");
    expBoxes.forEach(b => b.remove());

    const workedSteps = s.querySelectorAll(".worked-step");
    workedSteps.forEach(ws => ws.classList.remove("highlighted"));

    const reveal = s.querySelector(".reveal-box");
    if (reveal) reveal.style.display = "none";

    const type = s.dataset.problemType;
    if (type === "drag-sort") {
      const parts = s.id.split("_");
      const idx = parts[1];
      if (s.dataset.problemSubtype === "drag-order") {
        resetDragOrder(idx);
        shuffleOrderRows(idx);
      } else {
        resetDragSort(idx);
      }
    }
  });

  // Save blank state
  saveState();
  updateProgress();

  // Play a reset click sound
  if (soundEnabled) {
    try {
      initAudio();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(200, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }
}

// ---- Interactive tap-to-graph widgets (number line / coordinate plane / grid) ----
// Progressive enhancement: hydrates the static .hw-visual-svg fallbacks into
// structured manipulatives. State persists via the hidden [data-graph-state] input,
// which rides the existing saveState()/loadState() pipeline.
var NeftGraph = (function () {
  var SVGNS = "http://www.w3.org/2000/svg";
  function el(name, attrs) {
    var e = document.createElementNS(SVGNS, name);
    if (attrs) { for (var k in attrs) e.setAttribute(k, attrs[k]); }
    return e;
  }
  function bi(en, es) {
    return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + '</span>';
  }
  function readState(frame) {
    var inp = frame.querySelector("[data-graph-state]");
    if (!inp || !inp.value) return null;
    try { return JSON.parse(inp.value); } catch (e) { return null; }
  }
  function writeState(frame, state) {
    var inp = frame.querySelector("[data-graph-state]");
    if (inp) inp.value = state ? JSON.stringify(state) : "";
    if (typeof saveState === "function") saveState();
  }
  function setReadout(frame, html) {
    var r = frame.querySelector("[data-graph-readout]");
    if (r) r.innerHTML = html || "";
  }
  function makeBtn(html, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.innerHTML = html;
    b.addEventListener("click", onClick);
    return b;
  }

  function graphNumberInput(container, label, value) {
    var wrap = document.createElement("label");
    wrap.innerHTML = label + " ";
    var input = document.createElement("input");
    input.type = "number"; input.step = "any"; input.value = value;
    input.style.width = "6em"; input.style.minHeight = "44px";
    wrap.appendChild(input); container.appendChild(wrap);
    return input;
  }
  // en and es are separate so the label is read in one language; setLanguageMode swaps it.
  function graphHit(node, en, es, action) {
    node.setAttribute("role", "button"); node.setAttribute("tabindex", "0");
    node.dataset.ariaEn = en; node.dataset.ariaEs = es;
    node.setAttribute("aria-label", document.documentElement.lang === "es" ? es : en);
    node.addEventListener("click", action);
    node.addEventListener("keydown", function(e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); action(); }
    });
  }

  // ----- Number line: tap a tick to set the boundary, toggle open/closed, shade a ray -----
  function initNumberLine(frame) {
    var MIN = -5, MAX = 5, x0 = 24, x1 = 320, y = 46;
    var stepX = (x1 - x0) / (MAX - MIN);
    var state = readState(frame) || { v: null, closed: true, dir: null };
    var oldSvg = frame.querySelector(".hw-visual-svg");
    var svg = el("svg", { viewBox: "0 0 344 96", "class": "hw-visual-svg", role: "group", "aria-label": "Interactive number line" });
    var tickLayer = el("g"), rayLayer = el("g"), pointLayer = el("g");
    svg.appendChild(tickLayer);
    svg.appendChild(el("line", { x1: 14, y1: y, x2: 330, y2: y, stroke: "var(--fm-primary)", "stroke-width": 2 }));
    svg.appendChild(el("polygon", { points: "330," + y + " 320," + (y - 5) + " 320," + (y + 5), fill: "var(--fm-primary)" }));
    svg.appendChild(el("polygon", { points: "14," + y + " 24," + (y - 5) + " 24," + (y + 5), fill: "var(--fm-primary)" }));
    function xFor(v) { return x0 + (v - MIN) * stepX; }
    function drawTicks() {
      tickLayer.replaceChildren();
      var tickStep = Math.max(1, Math.ceil(MAX / 5));
      for (var v = MIN; v <= MAX; v += tickStep) {
        var x = xFor(v);
        tickLayer.appendChild(el("line", { x1:x, y1:y-6, x2:x, y2:y+6, stroke:"var(--fm-primary)" }));
        var lbl = el("text", { x:x, y:y+22, "text-anchor":"middle", "class":"ng-tick-lbl" });
        lbl.textContent = String(v); tickLayer.appendChild(lbl);
        (function(val, cx) {
          var hit = el("rect", { x:cx-stepX*tickStep/2, y:6, width:stepX*tickStep, height:60, "class":"ng-hit" });
          graphHit(hit, "Plot " + val, "Marcar " + val, function() { state.v=val; render(); });
          tickLayer.appendChild(hit);
        })(v,x);
      }
    }
    svg.appendChild(rayLayer);
    svg.appendChild(pointLayer);
    oldSvg.parentNode.replaceChild(svg, oldSvg);

    var controls = frame.querySelector("[data-graph-controls]");
    controls.innerHTML = "";
    var boundary = graphNumberInput(controls, bi("Boundary", "Límite"), state.v ?? "");
    boundary.addEventListener("change", function() {
      if (boundary.value === "") { state.v = null; render(); return; }
      var value = Number(boundary.value);
      if (Number.isFinite(value)) { state.v = value; render(); }
    });
    var bCircle = makeBtn("", function () { state.closed = !state.closed; render(); });
    var bLeft = makeBtn(bi('<span aria-hidden="true">◀</span> Shade left', '<span aria-hidden="true">◀</span> Sombrear izq.'), function () { state.dir = state.dir === "left" ? null : "left"; render(); });
    var bRight = makeBtn(bi('Shade right <span aria-hidden="true">▶</span>', 'Sombrear der. <span aria-hidden="true">▶</span>'), function () { state.dir = state.dir === "right" ? null : "right"; render(); });
    controls.appendChild(bCircle); controls.appendChild(bLeft); controls.appendChild(bRight);

    function render() {
      MAX = Math.max(5, Math.ceil(Math.abs(state.v || 0) / 5) * 5);
      MIN = -MAX; stepX = (x1-x0)/(MAX-MIN);
      boundary.value = state.v ?? "";
      drawTicks();
      while (rayLayer.firstChild) rayLayer.removeChild(rayLayer.firstChild);
      while (pointLayer.firstChild) pointLayer.removeChild(pointLayer.firstChild);
      bCircle.innerHTML = state.closed ? bi("● Closed", "● Cerrado") : bi("○ Open", "○ Abierto");
      bLeft.setAttribute("aria-pressed", state.dir === "left" ? "true" : "false");
      bRight.setAttribute("aria-pressed", state.dir === "right" ? "true" : "false");
      if (state.v != null) {
        var px = xFor(state.v);
        if (state.dir === "left") rayLayer.appendChild(el("line", { x1: 14, y1: y, x2: px, y2: y, "class": "ng-ray" }));
        if (state.dir === "right") rayLayer.appendChild(el("line", { x1: px, y1: y, x2: 330, y2: y, "class": "ng-ray" }));
        var pt = el("circle", { cx: px, cy: y, r: 7, "class": "ng-point" + (state.closed ? "" : " is-open") });
        pt.addEventListener("click", function () { state.closed = !state.closed; render(); });
        pointLayer.appendChild(pt);
      }
      if (state.v == null) {
        setReadout(frame, "");
      } else if (!state.dir) {
        setReadout(frame, bi("Point at " + state.v, "Punto en " + state.v));
      } else {
        var op = state.dir === "right" ? (state.closed ? "≥" : ">") : (state.closed ? "≤" : "<");
        setReadout(frame, bi("Your graph: x " + op + " " + state.v, "Tu gráfica: x " + op + " " + state.v));
      }
      writeState(frame, (state.v == null && state.dir == null) ? null : state);
    }
    frame.querySelector("[data-graph-reset]").addEventListener("click", function () {
      state = { v: null, closed: true, dir: null }; render();
    });
    render();
  }

  // ----- Coordinate plane: tap a lattice point to plot/remove an ordered pair -----
  function initCoordinatePlane(frame) {
    var MIN = -5, MAX = 5, O = 120, STEP = 20; // origin at (120,120); 5*20=100 -> 20..220
    var state = readState(frame) || { pts: [] };
    var oldSvg = frame.querySelector(".hw-visual-svg");
    var svg = el("svg", { viewBox: "0 0 240 240", "class": "hw-visual-svg", role: "group", "aria-label": "Interactive coordinate plane" });
    function sx(x) { return O + x * STEP; }
    function sy(yv) { return O - yv * STEP; }
    for (var i = MIN; i <= MAX; i++) {
      svg.appendChild(el("line", { x1: sx(i), y1: sy(MAX), x2: sx(i), y2: sy(MIN), stroke: "var(--fm-m-whole)", "stroke-width": 1 }));
      svg.appendChild(el("line", { x1: sx(MIN), y1: sy(i), x2: sx(MAX), y2: sy(i), stroke: "var(--fm-m-whole)", "stroke-width": 1 }));
    }
    svg.appendChild(el("line", { x1: O, y1: sy(MAX) - 6, x2: O, y2: sy(MIN) + 6, stroke: "var(--fm-primary)", "stroke-width": 2 }));
    svg.appendChild(el("line", { x1: sx(MIN) - 6, y1: O, x2: sx(MAX) + 6, y2: O, stroke: "var(--fm-primary)", "stroke-width": 2 }));
    var xlbl = el("text", { x: sx(MAX) + 2, y: O + 14, "class": "ng-axis-lbl" }); xlbl.textContent = "x"; svg.appendChild(xlbl);
    var ylbl = el("text", { x: O + 4, y: sy(MAX) + 2, "class": "ng-axis-lbl" }); ylbl.textContent = "y"; svg.appendChild(ylbl);
    var plotLayer = el("g"), hitLayer = el("g");
    svg.appendChild(hitLayer);
    svg.appendChild(plotLayer);
    oldSvg.parentNode.replaceChild(svg, oldSvg);

    var controls = frame.querySelector("[data-graph-controls]");
    var xInput = graphNumberInput(controls, "x", 0);
    var yInput = graphNumberInput(controls, "y", 0);
    controls.appendChild(makeBtn(bi("Plot / remove point", "Marcar / quitar punto"), function() {
      if (xInput.value === "" || yInput.value === "") return;
      var x = Number(xInput.value), y = Number(yInput.value);
      if (Number.isFinite(x) && Number.isFinite(y)) toggle(x,y);
    }));
    function drawGrid() {
      MAX = Math.max(5, ...state.pts.flat().map(function(v) { return Math.ceil(Math.abs(v)/5)*5; }));
      MIN = -MAX; STEP = 100/MAX;
      // Remove the old fixed grid and labels, keeping the plot and hit layers.
      Array.from(svg.children).forEach(function(child) {
        if (child !== plotLayer && child !== hitLayer) child.remove();
      });
      hitLayer.replaceChildren();
      var tickStep = Math.max(1, Math.ceil(MAX/5));
      for (var i=MIN; i<=MAX; i+=tickStep) {
        var shade = i === 0 ? "var(--fm-primary)" : "var(--fm-m-whole-tint)";
        svg.insertBefore(el("line", {x1:sx(i),y1:sy(MAX),x2:sx(i),y2:sy(MIN),stroke:shade}), hitLayer);
        svg.insertBefore(el("line", {x1:sx(MIN),y1:sy(i),x2:sx(MAX),y2:sy(i),stroke:shade}), hitLayer);
        // x numbers just below the x-axis, y numbers just left of the y-axis; the origin's 0 once, below-left.
        var label = el("text", {x:i ? sx(i) : O-4, y:O+14, "class":"ng-tick-lbl", "text-anchor":i ? "middle" : "end"});
        label.textContent = i; svg.insertBefore(label,hitLayer);
        if (i) {
          var yLabel = el("text", {x:O-4,y:sy(i)+4,"class":"ng-tick-lbl","text-anchor":"end"});
          yLabel.textContent=i; svg.insertBefore(yLabel,hitLayer);
        }
        for (var j=MIN; j<=MAX; j+=tickStep) {
          (function(x,y) {
            var hit = el("circle", {cx:sx(x),cy:sy(y),r:8,"class":"ng-hit"});
            graphHit(hit,"Plot ("+x+", "+y+")","Marcar ("+x+", "+y+")",function(){toggle(x,y);});
            hitLayer.appendChild(hit);
          })(i,j);
        }
      }
    }
    function toggle(x, y) {
      var idx = -1;
      for (var i = 0; i < state.pts.length; i++) { if (state.pts[i][0] === x && state.pts[i][1] === y) { idx = i; break; } }
      if (idx >= 0) state.pts.splice(idx, 1); else state.pts.push([x, y]);
      render();
    }
    function render() {
      drawGrid();
      while (plotLayer.firstChild) plotLayer.removeChild(plotLayer.firstChild);
      var parts = [];
      for (var i = 0; i < state.pts.length; i++) {
        var p = state.pts[i];
        plotLayer.appendChild(el("circle", { cx: sx(p[0]), cy: sy(p[1]), r: 4.5, "class": "ng-plot" }));
        var t = el("text", { x: sx(p[0]) + 6, y: sy(p[1]) - 5, "class": "ng-plot-lbl" });
        t.textContent = "(" + p[0] + ", " + p[1] + ")";
        plotLayer.appendChild(t);
        parts.push("(" + p[0] + ", " + p[1] + ")");
      }
      if (!parts.length) setReadout(frame, "");
      else setReadout(frame, bi("Points: " + parts.join("  "), "Puntos: " + parts.join("  ")));
      writeState(frame, state.pts.length ? state : null);
    }
    frame.querySelector("[data-graph-reset]").addEventListener("click", function () { state = { pts: [] }; render(); });
    render();
  }

  // ----- Grid: tap cells to shade a model / count square units -----
  function initGrid(frame) {
    var COLS = 12, ROWS = 6, CELL = 24, PAD = 6;
    var W = COLS * CELL + PAD * 2, H = ROWS * CELL + PAD * 2;
    var state = readState(frame) || { cells: [] };
    var on = {}; for (var i = 0; i < state.cells.length; i++) on[state.cells[i]] = true;
    var oldSvg = frame.querySelector(".hw-visual-svg");
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, "class": "hw-visual-svg", role: "group", "aria-label": "Interactive grid" });
    svg.appendChild(el("rect", { x: PAD, y: PAD, width: COLS * CELL, height: ROWS * CELL, fill: "var(--fm-raised)", stroke: "var(--fm-primary)", "stroke-width": 1.5 }));
    var cellLayer = el("g");
    svg.appendChild(cellLayer);
    for (var c = 0; c <= COLS; c++) svg.appendChild(el("line", { x1: PAD + c * CELL, y1: PAD, x2: PAD + c * CELL, y2: PAD + ROWS * CELL, stroke: "var(--fm-m-whole)", "stroke-width": 1 }));
    for (var r = 0; r <= ROWS; r++) svg.appendChild(el("line", { x1: PAD, y1: PAD + r * CELL, x2: PAD + COLS * CELL, y2: PAD + r * CELL, stroke: "var(--fm-m-whole)", "stroke-width": 1 }));
    for (var rr = 0; rr < ROWS; rr++) {
      for (var cc = 0; cc < COLS; cc++) {
        (function (row, col) {
          var key = row + "," + col;
          var rect = el("rect", { x: PAD + col * CELL, y: PAD + row * CELL, width: CELL, height: CELL, "class": "ng-cell" + (on[key] ? " is-on" : "") });
          graphHit(rect, "Square " + (row+1) + ", " + (col+1), "Cuadro " + (row+1) + ", " + (col+1), function () {
            if (on[key]) { delete on[key]; rect.setAttribute("class", "ng-cell"); }
            else { on[key] = true; rect.setAttribute("class", "ng-cell is-on"); }
            commit();
          });
          cellLayer.appendChild(rect);
        })(rr, cc);
      }
    }
    oldSvg.parentNode.replaceChild(svg, oldSvg);
    function commit() {
      var keys = Object.keys(on);
      if (!keys.length) setReadout(frame, "");
      else setReadout(frame, bi("Shaded: " + keys.length + " square units", "Sombreado: " + keys.length + " unidades cuadradas"));
      writeState(frame, keys.length ? { cells: keys } : null);
    }
    frame.querySelector("[data-graph-reset]").addEventListener("click", function () {
      on = {};
      var rects = cellLayer.querySelectorAll(".ng-cell");
      for (var i = 0; i < rects.length; i++) rects[i].setAttribute("class", "ng-cell");
      commit();
    });
    commit();
  }

  function initAll() {
    var frames = document.querySelectorAll(".hw-visual-frame.hw-interactive");
    for (var i = 0; i < frames.length; i++) {
      var f = frames[i];
      if (f.getAttribute("data-ng-ready")) continue;
      f.setAttribute("data-ng-ready", "1");
      var type = f.getAttribute("data-interactive");
      try {
        if (type === "number-line") initNumberLine(f);
        else if (type === "coordinate-plane") initCoordinatePlane(f);
        else if (type === "grid") initGrid(f);
      } catch (e) { /* fail safe: keep static fallback */ }
    }
  }
  return { initAll: initAll };
})();

// ── Family Practice: Single-Problem Pagination & Sets ──
function fpGetCoreProblems() {
  const panel = document.getElementById("hw_panel_check") || document.querySelector('[data-tab-panel="check"]');
  if (!panel) return [];
  return Array.from(panel.querySelectorAll(".problem-section")).filter((p) => !p.closest(".more-practice-wrap") && !p.closest(".more-practice"));
}

function fpGetAllActiveProblems() {
  const panel = document.getElementById("hw_panel_check") || document.querySelector('[data-tab-panel="check"]');
  if (!panel) return [];
  return Array.from(panel.querySelectorAll(".problem-section")).filter((p) => {
    const parent = p.closest(".more-practice-wrap") || p.closest(".more-practice");
    return !p.hidden && (!parent || !parent.hidden);
  });
}

function fpRenderPips(currentIdx) {
  const track = document.getElementById("fp_pips_track");
  if (!track) return;
  const problems = fpGetAllActiveProblems();
  track.innerHTML = "";
  problems.forEach((p, idx) => {
    const pip = document.createElement("button");
    pip.type = "button";
    pip.className = "fp-pip" + (idx === currentIdx ? " is-current" : "");
    if (p.classList.contains("correct") || p.classList.contains("reviewed")) {
      pip.classList.add("is-correct");
    } else if (p.classList.contains("incorrect")) {
      pip.classList.add("is-incorrect");
    }
    pip.setAttribute("aria-label", "Go to problem " + (idx + 1));
    pip.addEventListener("click", function () { fpShowProblem(idx); });
    track.appendChild(pip);
  });
}

function fpUpdatePipsState() {
  const problems = fpGetAllActiveProblems();
  const activeIdx = problems.findIndex((p) => p.classList.contains("is-active-problem"));
  fpRenderPips(activeIdx >= 0 ? activeIdx : 0);
}

function fpShowProblem(targetIdx) {
  const problems = fpGetAllActiveProblems();
  if (!problems.length) return;
  const clampedIdx = Math.max(0, Math.min(targetIdx, problems.length - 1));
  problems.forEach((p, idx) => {
    if (idx === clampedIdx) {
      p.classList.add("is-active-problem");
    } else {
      p.classList.remove("is-active-problem");
    }
  });

  const currEl = document.getElementById("fp_curr_prob_num");
  if (currEl) currEl.textContent = clampedIdx + 1;
  const totalEl = document.getElementById("fp_total_prob_num");
  if (totalEl) totalEl.textContent = problems.length;

  const activeProb = problems[clampedIdx];
  const setId = activeProb ? (activeProb.dataset.setId || "confidence") : "confidence";
  document.querySelectorAll(".fp-set-chip").forEach((chip) => {
    if (chip.dataset.set === setId) chip.classList.add("is-active");
    else chip.classList.remove("is-active");
  });

  fpRenderPips(clampedIdx);
  if (activeProb && typeof activeProb.scrollIntoView === "function") {
    activeProb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function fpNextProblem(currIdx) {
  const problems = fpGetAllActiveProblems();
  const nextIdx = (typeof currIdx === "number" ? currIdx : 0) + 1;
  if (nextIdx < problems.length) {
    fpShowProblem(nextIdx);
  } else {
    if (typeof switchHomeworkTab === "function") {
      switchHomeworkTab("done");
    }
  }
}

function fpPrevProblem(currIdx) {
  const prevIdx = (typeof currIdx === "number" ? currIdx : 1) - 1;
  if (prevIdx >= 0) {
    fpShowProblem(prevIdx);
  }
}

function fpNextCurrent() {
  const problems = fpGetAllActiveProblems();
  const activeIdx = problems.findIndex((p) => p.classList.contains("is-active-problem"));
  fpNextProblem(activeIdx >= 0 ? activeIdx : 0);
}

function fpPrevCurrent() {
  const problems = fpGetAllActiveProblems();
  const activeIdx = problems.findIndex((p) => p.classList.contains("is-active-problem"));
  fpPrevProblem(activeIdx >= 0 ? activeIdx : 0);
}

function fpSwitchSet(setName) {
  const problems = fpGetAllActiveProblems();
  const firstInSet = problems.findIndex((p) => p.dataset.setId === setName);
  if (firstInSet !== -1) {
    fpShowProblem(firstInSet);
  }
}

function fpPracticeMore() {
  const moreSection = document.querySelector(".more-practice-wrap") || document.querySelector(".more-practice");
  if (moreSection) {
    moreSection.removeAttribute("hidden");
    moreSection.style.display = "block";
  }
  if (typeof switchHomeworkTab === "function") {
    switchHomeworkTab("check");
  }
  const problems = fpGetAllActiveProblems();
  const firstMore = problems.findIndex((p) => p.dataset.setId === "more");
  if (firstMore !== -1) {
    fpShowProblem(firstMore);
  } else if (problems.length > 0) {
    fpShowProblem(problems.length - 1);
  }
}

function fpInitSingleProblemView() {
  const panel = document.getElementById("hw_panel_check") || document.querySelector('[data-tab-panel="check"]');
  if (!panel) return;
  panel.classList.add("fp-paginated-view");

  const problems = fpGetAllActiveProblems();
  if (!problems.length) return;

  if (!problems.some((p) => p.classList.contains("is-active-problem"))) {
    problems[0].classList.add("is-active-problem");
  }

  const activeIdx = problems.findIndex((p) => p.classList.contains("is-active-problem"));
  const clampedIdx = activeIdx >= 0 ? activeIdx : 0;

  const currEl = document.getElementById("fp_curr_prob_num");
  if (currEl) currEl.textContent = clampedIdx + 1;
  const totalEl = document.getElementById("fp_total_prob_num");
  if (totalEl) totalEl.textContent = problems.length;

  fpRenderPips(clampedIdx);
}

window.fpShowProblem = fpShowProblem;
window.fpNextProblem = fpNextProblem;
window.fpPrevProblem = fpPrevProblem;
window.fpNextCurrent = fpNextCurrent;
window.fpPrevCurrent = fpPrevCurrent;
window.fpSwitchSet = fpSwitchSet;
window.fpPracticeMore = fpPracticeMore;
window.fpInitSingleProblemView = fpInitSingleProblemView;
window.fpUpdatePipsState = fpUpdatePipsState;

// Initial configuration
function initializeHomeworkState() {
  const hadSavedState = !!localStorage.getItem(STORAGE_KEY);
  loadState();
  hwRestoreInstructionalFeedback();
  if (!hadSavedState) {
    document.querySelectorAll(".drag-order-workspace").forEach((workspace) => {
      const probIdx = workspace.id.replace("dragorder_", "");
      shuffleOrderRows(probIdx);
    });
  }
  updateProgress();
  NeftGraph.initAll();
  fpInitSingleProblemView();

  document.addEventListener("dragend", function() {
    document.querySelectorAll(".drag-card.dragging, .drag-order-row.dragging")
      .forEach((el) => el.classList.remove("dragging"));
    clearDragOver();
  });

  document.querySelectorAll(".drag-card").forEach((card) => {
    card.addEventListener("dragend", () => card.classList.remove("dragging"));
  });

  // Tap-to-move fallback for touch devices
  let selectedDragCard = null;
  document.querySelectorAll(".drag-card").forEach((card) => {
    card.addEventListener("click", function(e) {
      if (e.target.tagName === "SELECT" || e.target.tagName === "OPTION") return;
      e.stopPropagation();
      if (selectedDragCard === this) {
        this.style.borderColor = "var(--line)";
        selectedDragCard = null;
      } else {
        if (selectedDragCard) selectedDragCard.style.borderColor = "var(--line)";
        selectedDragCard = this;
        this.style.borderColor = "var(--teal)";
      }
    });
  });

  document.querySelectorAll(".drag-column, .drag-source-pile, .drag-column-slots").forEach((zone) => {
    zone.addEventListener("click", function(e) {
      if (!selectedDragCard) return;
      if (e.target.closest('.drag-card')) return;
      const probIdx = selectedDragCard.id.split("_")[1];
      if (this.closest('.drag-sort-workspace') !== selectedDragCard.closest('.drag-sort-workspace')) return;
      e.stopPropagation();

      let targetContainer = null;
      let categoryId = "";
      if (this.classList.contains("drag-column")) {
        categoryId = this.dataset.categoryId || "";
        targetContainer = this.querySelector(".drag-column-slots");
      } else if (this.classList.contains("drag-column-slots")) {
        categoryId = this.id.split("_").slice(2).join("_");
        targetContainer = this;
      } else if (this.classList.contains("drag-source-pile")) {
        targetContainer = this;
      }

      if (targetContainer) {
        targetContainer.appendChild(selectedDragCard);
        const select = selectedDragCard.querySelector(".mobile-cat-select");
        if (select) select.value = categoryId;
        selectedDragCard.style.borderColor = "var(--line)";
        selectedDragCard = null;
        saveState();
        updateProgress();
      }
    });
  });

  document.querySelectorAll(".drag-order-list").forEach((list) => {
    const probIdx = list.id.replace("orderlist_", "");
    list.addEventListener("dragover", allowDrop);
    list.addEventListener("drop", (ev) => handleOrderDrop(ev, probIdx));
    list.querySelectorAll(".drag-order-row").forEach((row) => {
      row.addEventListener("dragend", () => row.classList.remove("dragging"));
    });
  });
}
// Restore before images and optional resources finish loading.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeHomeworkState, { once: true });
} else {
  initializeHomeworkState();
}
