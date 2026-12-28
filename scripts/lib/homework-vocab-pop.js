/* Family Math Studio: tap-a-word pictures and meanings.
 * Links every lesson word (from the lesson's own vocabulary file, then the shared glossary) in the page text to a small
 * dialog with the picture, the plain meaning and an example, and gives each practice problem a picture clue.
 * Reads definitions only; it never writes any. Nothing leaves the browser. */
var cfg = {};
try {
  cfg = JSON.parse(document.getElementById("hw_v4_cfg").textContent) || {};
} catch {
  cfg = {};
}
var SKIP =
  ".hw-hero .fm-eyebrow,script,style,svg,canvas,textarea,input,select,option,button,a,summary,label,code,pre,kbd,math,h1,h2,h3,h4,h5,h6,[contenteditable],[data-act],[role=button],[role=tab],.hw-term,.hw-vis,.hw-vpop,.no-vocab,[aria-hidden=true]";
var byKey = {},
  enRe = null,
  esRe = null,
  concept = null,
  scopes = new WeakMap(),
  pending = new Set(),
  timer = 0,
  opener = null,
  dlg = null;

function esc(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function norm(s) {
  return String(s || "")
    .trim()
    .toLowerCase();
}
function addEntry(o, fromLesson) {
  var en = String(o.term || "").trim(),
    def = String(o.def || "").trim();
  if (en.length < 2 || !def) return;
  var key = norm(en);
  if (byKey[key]) return;
  byKey[key] = {
    key: key,
    en: en,
    es: String(o.termEs || "").trim(),
    def: def,
    defEs: String(o.defEs || "").trim(),
    ex: String(o.example || "").trim(),
    img: o.img || "",
    alt: o.imgAlt || o.alt || "",
    lesson: fromLesson,
  };
}
function build() {
  var keys = Object.keys(byKey).map(function (k) {
    return byKey[k];
  });
  function re(list) {
    var words = list
      .filter(Boolean)
      .sort(function (a, b) {
        return b.length - a.length;
      })
      .map(esc);
    return words.length
      ? new RegExp("(?<![\\p{L}\\p{N}_])(" + words.join("|") + ")(?:s)?(?![\\p{L}\\p{N}_])", "giu")
      : null;
  }
  enRe = re(
    keys.map(function (e) {
      return e.en;
    }),
  );
  esRe = re(
    keys.map(function (e) {
      return e.es;
    }),
  );
}
function lookup(text, lang) {
  var t = norm(text),
    k = lang === "es" ? null : byKey[t];
  if (k) return k;
  var hit = null,
    list = Object.keys(byKey);
  for (var i = 0; i < list.length && !hit; i++) {
    var e = byKey[list[i]],
      w = norm(lang === "es" ? e.es : e.en);
    if (w && (t === w || t === w + "s")) hit = e;
  }
  return hit;
}
function langOf(node) {
  var el = node.parentElement;
  return el && el.closest(".lang-es,[lang=es]") ? "es" : "en";
}
function mode() {
  var c = document.body.classList;
  return c.contains("lang-mode-es") ? "es" : c.contains("lang-mode-bilingual") ? "both" : "en";
}

/* The picture descriptions are written in English. On a Spanish page the word beside the picture says it instead, so
   the description is left off there and comes back with English. Units 1 and 10 are held. */
function describe(img, entry) {
  img.setAttribute("data-alt-en", entry.alt || "Picture of " + entry.en);
  redescribe(img);
}
function redescribe(img) {
  var held = /^(1|10)$/.test(document.documentElement.dataset.unit || "");
  img.alt = !held && mode() === "es" ? "" : img.getAttribute("data-alt-en");
}
function wrapText(node) {
  var lang = langOf(node),
    re = lang === "es" ? esRe : enRe;
  if (!re) return;
  var text = node.nodeValue,
    near = node.parentElement.closest("section,article") || document.body;
  re.lastIndex = 0;
  var out = null,
    last = 0,
    m;
  while ((m = re.exec(text))) {
    var e = lookup(m[0], lang);
    if (!e) continue;
    var scope = e.lesson ? near : document.body,
      seen = scopes.get(scope);
    if (!seen) {
      seen = new Set();
      scopes.set(scope, seen);
    }
    var id = lang + ":" + e.key;
    if (seen.has(id)) continue;
    seen.add(id);
    out = out || document.createDocumentFragment();
    if (m.index > last) out.appendChild(document.createTextNode(text.slice(last, m.index)));
    var b = document.createElement("button");
    b.type = "button";
    b.className = "hw-term";
    b.setAttribute("data-hw-term", e.key);
    b.setAttribute("aria-haspopup", "dialog");
    b.textContent = m[0];
    out.appendChild(b);
    last = m.index + m[0].length;
  }
  if (!out) return;
  if (last < text.length) out.appendChild(document.createTextNode(text.slice(last)));
  node.parentNode.replaceChild(out, node);
}
function link(root) {
  if (!enRe || root.nodeType !== 1 || root.closest(".hw-term,.hw-vpop")) return;
  var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: function (n) {
      return n.nodeValue.trim().length > 1 && !n.parentElement.closest(SKIP)
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT;
    },
  });
  var nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(wrapText);
}

var CARDS = ".problem-section,.mission-block,.hw-colearn-card,.fp-card,.fq-quest,section.cf";
function hasPicture(el) {
  return !!el.querySelector(
    "img,canvas,figure,[role=img],.hw-visual-frame,svg[viewBox]:not([aria-hidden=true])",
  );
}
function pick(el) {
  var text = el.textContent,
    hit = null;
  if (enRe) {
    enRe.lastIndex = 0;
    var m;
    while (!hit && (m = enRe.exec(text))) hit = lookup(m[0], "en");
  }
  return hit && hit.img ? hit : concept;
}
function addPicture(card) {
  // Finish has its own trophy; a stray equation beside it explains nothing.
  if (card.closest(".fp-finish")) return;
  if (card.closest(".hw-vis") || card.textContent.trim().length < 80) return;
  if (card.querySelector(".hw-vis") || hasPicture(card)) return;
  var e = pick(card);
  if (!e || !e.img) return;
  var fig = document.createElement("figure");
  fig.className = "hw-vis";
  var b = document.createElement("button");
  b.type = "button";
  b.className = "hw-vis-btn";
  b.setAttribute("data-hw-term", e.key);
  b.setAttribute("aria-haspopup", "dialog");
  var img = document.createElement("img");
  img.src = e.img;
  describe(img, e);
  img.width = 120;
  img.height = 90;
  img.loading = "lazy";
  img.decoding = "async";
  var cap = document.createElement("span");
  cap.className = "hw-vis-cap";
  cap.innerHTML =
    '<span class="lang-en">Picture clue: </span><span class="lang-es" lang="es">Pista visual: </span>';
  [
    ["en", e.en],
    ["es", e.es || e.en],
  ].forEach(function (pair) {
    var w = document.createElement("strong");
    w.className = "lang-" + pair[0];
    w.lang = pair[0] === "es" && !e.es ? "en" : pair[0];
    w.textContent = pair[1];
    cap.appendChild(w);
  });
  b.appendChild(img);
  b.appendChild(cap);
  fig.appendChild(b);
  var head = card.querySelector(".problem-header-row,h2,h3");
  if (head) head.insertAdjacentElement("afterend", fig);
  else card.insertBefore(fig, card.firstChild);
}
function pictures(root) {
  var cards = root.matches && root.matches(CARDS) ? [root] : [];
  if (root.querySelectorAll) cards = cards.concat([].slice.call(root.querySelectorAll(CARDS)));
  cards.forEach(addPicture);
}

function ensureDialog() {
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.className = "hw-vpop";
  dlg.setAttribute("aria-labelledby", "hw-vpop-title");
  dlg.addEventListener("click", function (ev) {
    if (ev.target === dlg) dlg.close();
  });
  dlg.addEventListener("close", function () {
    if (opener && opener.isConnected) opener.focus();
    opener = null;
  });
  document.body.appendChild(dlg);
  return dlg;
}
function line(cls, text, lang) {
  var p = document.createElement("p");
  p.className = cls;
  p.textContent = text;
  if (lang) p.lang = lang;
  return p;
}
function openTerm(key, from) {
  var e = byKey[key];
  if (!e || typeof HTMLDialogElement === "undefined") return;
  var d = ensureDialog(),
    m = mode(),
    showEn = m !== "es" || !e.es,
    showEs = m !== "en" && !!e.es;
  opener = from;
  d.textContent = "";
  var close = document.createElement("button");
  close.type = "button";
  close.className = "hw-vpop-x";
  close.setAttribute("aria-label", m === "es" ? "Cerrar" : "Close");
  close.textContent = "✕";
  close.addEventListener("click", function () {
    d.close();
  });
  d.appendChild(close);
  if (e.img) {
    var img = document.createElement("img");
    img.src = e.img;
    describe(img, e);
    img.className = "hw-vpop-img";
    d.appendChild(img);
  }
  var h = document.createElement("h2");
  h.id = "hw-vpop-title";
  h.className = "hw-vpop-term";
  h.textContent = showEn ? e.en : e.es;
  if (!showEn) h.lang = "es";
  d.appendChild(h);
  if (showEn && showEs) d.appendChild(line("hw-vpop-es", e.es, "es"));
  if (showEn) d.appendChild(line("hw-vpop-def", e.def));
  if (showEs) d.appendChild(line("hw-vpop-def", e.defEs || e.def, e.defEs ? "es" : ""));
  if (e.ex) d.appendChild(line("hw-vpop-ex", (m === "es" ? "Ejemplo: " : "Example: ") + e.ex));
  d.showModal();
  close.focus();
}

document.addEventListener("click", function (ev) {
  var t = ev.target.closest && ev.target.closest("[data-hw-term]");
  if (t) openTerm(t.getAttribute("data-hw-term"), t);
});
function flush() {
  timer = 0;
  var roots = Array.from(pending);
  pending.clear();
  roots.forEach(function (r) {
    if (r.isConnected) {
      link(r);
      pictures(r);
    }
  });
}
function queue(r) {
  pending.add(r);
  if (!timer) timer = setTimeout(flush, 200);
}
function start(rows) {
  (Array.isArray(rows) ? rows : []).forEach(function (o) {
    addEntry(o, true);
  });
  concept = byKey[Object.keys(byKey)[0]] || null;
  var shared = window.__HW_VOCAB_SHARED__ || {};
  Object.keys(shared).forEach(function (k) {
    addEntry(shared[k], false);
  });
  try {
    build();
  } catch {
    return;
  }
  var root = document.querySelector("main") || document.body;
  queue(root);
  new MutationObserver(function () {
    Array.prototype.forEach.call(document.querySelectorAll("img[data-alt-en]"), redescribe);
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(function (list) {
    list.forEach(function (rec) {
      rec.addedNodes.forEach(function (n) {
        if (n.nodeType === 1 && !n.closest(".hw-term,.hw-vpop,.hw-vis")) queue(n);
      });
    });
  }).observe(root, { childList: true, subtree: true });
}
function boot() {
  if (!cfg.vocab) return start([]);
  fetch(cfg.vocab)
    .then(function (r) {
      return r.ok ? r.json() : [];
    })
    .catch(function () {
      return [];
    })
    .then(start);
}
if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", boot, { once: true });
else boot();
