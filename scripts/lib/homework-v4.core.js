// biome-ignore-all lint/correctness/noUndeclaredVariables: core and play are joined into one function scope by homework-v4.mjs, so each file uses the other's names
// biome-ignore-all lint/correctness/noUnusedVariables: functions defined here are called from the sibling file in the same scope
/* Family Math Studio 4.0, part 1 of 2: the Studio Buddy, reactions, trophy cubes and the sheet.
   Concatenated with homework-v4.play.js inside ONE function scope by scripts/lib/homework-v4.mjs, so names are shared.
   Rules this file keeps: nothing leaves the device, no timer, no streak loss, a miss never scolds, motion respects the
   reader's reduced-motion setting, every control is a real button, every drawing is aria-hidden with the text beside it. */
var cfgEl = document.getElementById("hw_v4_cfg");
var CFG = null;
try {
  CFG = JSON.parse(cfgEl.textContent);
} catch (e) {
  /* no config on this page: the layer stays off */
}
/* No top-level return: this file must parse on its own (validate:js-syntax). When off, only inert declarations run. */
var V4_ON = Boolean(CFG && !window.__hwV4);
if (V4_ON) window.__hwV4 = true;
var D = document;
var B = D.body;
var KEY = "ewl_fs4_v1";
var UNIT_GEMS = ["🌟", "📊", "⚖️", "💯", "📐", "🧮", "🧭", "📈", "🔷", "🎓"];

/* ---- device-only store ------------------------------------------------------------------------------------------ */
function loadStore() {
  try {
    var s = JSON.parse(window.localStorage.getItem(KEY));
    if (s && typeof s === "object") return s;
  } catch (e) {
    /* storage blocked or empty: the page still works */
  }
  return {};
}
var S = loadStore();
var awake = false;
S.buddy = S.buddy || { kind: "cubo", name: "" };
S.trophies = Array.isArray(S.trophies) ? S.trophies : [];
S.days = S.days || {};
S.lessons = S.lessons || {};
S.pairs = S.pairs || {};
S.remind = S.remind || { days: [1, 2, 3, 4], time: "18:00" };
function saveStore() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {
    /* full or blocked */
  }
}

/* ---- tiny helpers ----------------------------------------------------------------------------------------------- */
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function bi(en, es) {
  return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + "</span>";
}
function isEs() {
  return D.documentElement.lang === "es";
}
function pick(en, es) {
  return isEs() ? es : en;
}
function p2(n) {
  return (n < 10 ? "0" : "") + n;
}
function reduced() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {
    return false;
  }
}
function todayKey() {
  var d = new Date();
  return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
}
function labelAttrs(en, es) {
  return (
    'aria-label="' +
    esc(pick(en, es)) +
    '" data-aria-en="' +
    esc(en) +
    '" data-aria-es="' +
    esc(es) +
    '"'
  );
}
function icon(name) {
  return (
    '<svg class="fm-icon" aria-hidden="true" focusable="false"><use href="#fi-' + name + '"/></svg>'
  );
}
var live = D.createElement("div");
live.className = "hw-v4-live";
live.setAttribute("role", "status");
live.setAttribute("aria-live", "polite");
function announce(en, es) {
  live.textContent = "";
  window.setTimeout(function () {
    live.textContent = pick(en, es);
  }, 30);
}

/* ---- the buddy: four 3D characters drawn with CSS, one shared face --------------------------------------------- */
var KINDS = [
  { k: "cubo", en: "Cubo", es: "Cubo", blurb: ["a tumbling cube", "un cubo que rueda"] },
  { k: "orbi", en: "Orbi", es: "Orbi", blurb: ["a glowing orb", "una esfera brillante"] },
  { k: "prisma", en: "Prisma", es: "Prisma", blurb: ["a sparkling gem", "una gema brillante"] },
  { k: "blip", en: "Blip", es: "Blip", blurb: ["a bouncy blob", "una bolita saltarina"] },
];
function kindOf(k) {
  for (var i = 0; i < KINDS.length; i++) if (KINDS[i].k === k) return KINDS[i];
  return KINDS[0];
}
function faceHTML() {
  return '<div class="hw-v4-face"><i class="e e1"></i><i class="e e2"></i><b class="m"></b><i class="cheek c1"></i><i class="cheek c2"></i></div>';
}
function buddyHTML(extra) {
  var k = S.buddy.kind;
  var body;
  if (k === "cubo") {
    body =
      '<div class="hw-v4-body hw-v4-cubebody"><i class="f ft"></i><i class="f fb"></i><i class="f fl"></i><i class="f fr"></i><i class="f fk"></i><i class="f ff">' +
      faceHTML() +
      "</i></div>";
  } else {
    body =
      '<div class="hw-v4-body"><i class="shape"></i>' +
      faceHTML() +
      (k === "orbi" ? '<i class="ring"></i>' : "") +
      "</div>";
  }
  return (
    '<div class="hw-v4-buddy hw-v4-k-' +
    k +
    (extra ? " " + extra : "") +
    '" data-mood="sleep" data-level="0" aria-hidden="true">' +
    '<i class="hw-v4-shadow"></i><div class="hw-v4-lift">' +
    body +
    '<i class="a a-ant"></i><i class="a a-halo"></i><i class="a a-prop"></i><i class="a a-crown"></i></div>' +
    '<span class="hw-v4-zzz">z<small>z</small></span></div>'
  );
}
function allBuddies() {
  return D.querySelectorAll(".hw-v4-buddy");
}
function setMood(mood, ms) {
  Array.prototype.forEach.call(allBuddies(), function (b) {
    b.dataset.mood = mood;
    if (mood === "cheer") {
      b.classList.remove("is-hop");
      void b.offsetWidth;
      b.classList.add("is-hop");
    }
  });
  if (ms) {
    window.clearTimeout(setMood.t);
    setMood.t = window.setTimeout(function () {
      setMood(baseMood());
    }, ms);
  }
}
function baseMood() {
  return snapshot().done > 0 || awake ? "idle" : "sleep";
}

/* ---- progress: read the page's own definition of "done" ---------------------------------------------------------- */
function snapshot() {
  try {
    if (typeof hwGoalSnapshot === "function") return hwGoalSnapshot();
  } catch (e) {
    /* fall through */
  }
  var all = D.querySelectorAll(".problem-section");
  var done = D.querySelectorAll(".problem-section.correct, .problem-section.reviewed").length;
  return { done: done, goal: Math.max(1, Math.min(5, all.length)), available: all.length };
}
function levelFor(snap) {
  return snap.done <= 0 ? 0 : Math.min(4, Math.ceil((snap.done * 4) / Math.max(1, snap.goal)));
}
var SAY = {
  hello: [
    [
      "Hi! I am asleep. Wake me with one problem.",
      "¡Hola! Estoy dormido. Despiértame con un problema.",
    ],
  ],
  good: [
    ["Yes! That gave me energy.", "¡Sí! Eso me dio energía."],
    ["Nice thinking. I feel stronger.", "Buen razonamiento. Me siento más fuerte."],
    /^(1|10)$/.test(document.documentElement.getAttribute("data-unit") || "")
      ? ["You figured it out. Spin time!", "Lo resolviste. ¡A girar!"]
      : ["You figured it out!", "¡Lo resolviste!"],
    ["I like how you worked that out.", "Me gusta cómo lo resolviste."],
  ],
  think: [
    ["Hmm. Let us look at it together.", "Mmm. Miremos juntos."],
    ["Almost. Try a hint with me.", "Casi. Prueba una pista conmigo."],
  ],
  done: [["We did it! A new trophy cube!", "¡Lo logramos! ¡Un cubo trofeo nuevo!"]],
  back: [["Welcome back! Ready for more?", "¡Bienvenido de nuevo! ¿Listo para más?"]],
};
var HELD = /^(1|10)$/.test(document.documentElement.getAttribute("data-unit") || "");
var sayN = 0;
function say(group, quiet) {
  var list = SAY[group];
  var m = list[sayN++ % list.length];
  Array.prototype.forEach.call(D.querySelectorAll("[data-v4-say]"), function (el) {
    el.innerHTML = bi(esc(m[0]), esc(m[1]));
  });
  var bub = quiet ? null : D.querySelector(".hw-v4-bubble");
  if (bub) {
    bub.innerHTML = bi(esc(m[0]), esc(m[1]));
    bub.hidden = false;
    window.clearTimeout(say.t);
    say.t = window.setTimeout(function () {
      bub.hidden = true;
    }, 3400);
  }
  if (group === "done") announce(m[0], m[1]);
}
function refresh() {
  var snap = snapshot();
  var lvl = levelFor(snap);
  Array.prototype.forEach.call(allBuddies(), function (b) {
    b.dataset.level = String(lvl);
  });
  var p = Math.min(1, snap.done / Math.max(1, snap.goal));
  Array.prototype.forEach.call(D.querySelectorAll("[data-v4-meter]"), function (m) {
    m.style.setProperty("--p", String(p));
  });
  Array.prototype.forEach.call(D.querySelectorAll("[data-v4-count]"), function (m) {
    m.innerHTML = bi(
      snap.done + " of " + snap.goal + " problems",
      snap.done + " de " + snap.goal + " problemas",
    );
  });
  var chip = D.querySelector(".hw-v4-chip");
  if (chip) {
    chip.style.setProperty("--p", String(p));
    chip.setAttribute(
      "aria-label",
      pick(
        "Studio Buddy, " + snap.done + " of " + snap.goal + " problems",
        "Compañero del estudio, " + snap.done + " de " + snap.goal + " problemas",
      ),
    );
  }
  if (!D.querySelector('.hw-v4-buddy[data-mood="cheer"]')) setMood(baseMood());
}

/* ---- effects: a burst of tumbling cubes, only when motion is welcome --------------------------------------------- */
var fx = D.createElement("div");
fx.className = "hw-v4-fx";
fx.setAttribute("aria-hidden", "true");
function burst(el, count) {
  if (reduced() || !el) return;
  var host =
    dlg && dlg.open
      ? dlg
      : B; /* a modal sheet sits in the top layer, so the burst must live inside it */
  if (fx.parentNode !== host) host.appendChild(fx);
  var r = el.getBoundingClientRect();
  var cx = r.left + r.width / 2;
  var cy = r.top + r.height / 2;
  for (var i = 0; i < (count || 16); i++) {
    var c = D.createElement("i");
    var a = (Math.PI * 2 * i) / (count || 16) + Math.random() * 0.5;
    var dist = 60 + Math.random() * 90;
    c.className = "p c" + (i % 5);
    c.style.left = cx + "px";
    c.style.top = cy + "px";
    c.style.setProperty("--dx", Math.cos(a) * dist + "px");
    c.style.setProperty("--dy", Math.sin(a) * dist - 30 + "px");
    c.style.setProperty("--rz", Math.round(Math.random() * 540 - 270) + "deg");
    c.style.setProperty("--ry", Math.round(Math.random() * 720) + "deg");
    fx.appendChild(c);
    (function (n) {
      window.setTimeout(function () {
        if (n.parentNode) n.parentNode.removeChild(n);
      }, 1400);
    })(c);
  }
}

/* ---- trophy cubes: six faces carry the lesson's own words -------------------------------------------------------- */
function cubeHTML(t, big) {
  var w = t.w || [];
  var face = function (cls, inner) {
    return '<i class="tf ' + cls + '">' + inner + "</i>";
  };
  var term = function (i) {
    return w[i]
      ? '<span class="tw">' + bi(esc(w[i][0]), esc(w[i][1] || w[i][0])) + "</span>"
      : '<span class="tw">★</span>';
  };
  return (
    '<div class="hw-v4-cube' +
    (big ? " is-big" : "") +
    '" data-cube>' +
    face(
      "t-front",
      "<b>" +
        esc(t.id) +
        '</b><span aria-hidden="true">' +
        UNIT_GEMS[(t.u || 1) % UNIT_GEMS.length] +
        "</span>",
    ) +
    face("t-back", term(0)) +
    face("t-right", '<span class="tt">' + bi(esc(t.t), esc(t.te || t.t)) + "</span>") +
    face("t-left", term(1)) +
    face("t-top", '<span aria-hidden="true">★</span>') +
    face("t-bottom", term(2)) +
    "</div>"
  );
}
function trophyText(t) {
  var words = (t.w || [])
    .map(function (x) {
      return pick(x[0], x[1] || x[0]);
    })
    .join(", ");
  return pick(
    "Lesson " + t.id + ": " + t.t + ". Words on this cube: " + words + ".",
    "Lección " + t.id + ": " + (t.te || t.t) + ". Palabras de este cubo: " + words + ".",
  );
}
var vocabP = null;
function vocabItems() {
  if (!vocabP) {
    vocabP =
      CFG.vocab && typeof window.fetch === "function"
        ? window
            .fetch(CFG.vocab)
            .then(function (r) {
              return r.ok ? r.json() : [];
            })
            .catch(function () {
              return [];
            })
        : Promise.resolve([]);
  }
  return vocabP;
}
function earnTrophy() {
  if (
    S.trophies.some(function (t) {
      return t.id === CFG.id;
    })
  )
    return Promise.resolve(null);
  return vocabItems().then(function (items) {
    var words = (items || [])
      .filter(function (x) {
        return x && x.term && x.term.length <= 26;
      })
      .slice(0, 3)
      .map(function (x) {
        return [x.term, x.termEs || x.term];
      });
    var t = { id: CFG.id, u: CFG.unit, t: CFG.title, te: CFG.titleEs, w: words, d: todayKey() };
    S.trophies.push(t);
    if (S.trophies.length > 80) S.trophies.shift();
    saveStore();
    return t;
  });
}
function wireSpin(wrap) {
  var cube = wrap.querySelector("[data-cube]");
  var ax = -22;
  var ay = -32;
  var x0 = null;
  var y0 = null;
  function apply() {
    cube.style.transform = "rotateX(" + ax + "deg) rotateY(" + ay + "deg)";
  }
  wrap.addEventListener("pointerdown", function (e) {
    x0 = e.clientX;
    y0 = e.clientY;
    wrap.classList.add("is-held");
    apply();
    try {
      wrap.setPointerCapture(e.pointerId);
    } catch (er) {
      /* ok */
    }
  });
  wrap.addEventListener("pointermove", function (e) {
    if (x0 == null) return;
    ay += (e.clientX - x0) * 0.7;
    ax -= (e.clientY - y0) * 0.7;
    x0 = e.clientX;
    y0 = e.clientY;
    apply();
  });
  var up = function () {
    x0 = null;
  };
  wrap.addEventListener("pointerup", up);
  wrap.addEventListener("pointercancel", up);
  wrap.addEventListener("keydown", function (e) {
    var step = { ArrowLeft: [0, -45], ArrowRight: [0, 45], ArrowUp: [-45, 0], ArrowDown: [45, 0] }[
      e.key
    ];
    if (!step) return;
    e.preventDefault();
    wrap.classList.add("is-held");
    ax += step[0];
    ay += step[1];
    apply();
  });
  wrap.addEventListener("click", function (e) {
    if (e.target.closest("[data-v4-turn]")) {
      wrap.classList.add("is-held");
      ay += 90;
      apply();
    }
  });
}

/* ---- reward card shown the moment a session is finished ---------------------------------------------------------- */
function showReward(t) {
  var old = D.querySelector(".hw-v4-reward");
  if (old) old.parentNode.removeChild(old);
  var box = D.createElement("div");
  box.className = "hw-v4-reward fm-no-print";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", pick("New trophy cube", "Cubo trofeo nuevo"));
  box.innerHTML =
    '<div class="hw-v4-spinwrap" aria-hidden="true">' +
    cubeHTML(t, true) +
    '</div><div class="hw-v4-reward-txt"><strong>' +
    bi("New trophy cube!", "¡Cubo trofeo nuevo!") +
    "</strong><span>" +
    bi(
      "Lesson " + esc(t.id) + " is on your shelf. Spin it to review the words.",
      "La lección " + esc(t.id) + " está en tu estante. Gíralo para repasar las palabras.",
    ) +
    '</span><span class="hw-v4-reward-btns"><button type="button" class="fm-btn fm-btn--primary" data-v4-open="trophies">' +
    bi("See my shelf", "Ver mi estante") +
    '</button><button type="button" class="fm-btn" data-v4-dismiss>' +
    bi("Keep going", "Seguir") +
    "</button></span></div>";
  B.appendChild(box);
  burst(box.querySelector(".hw-v4-spinwrap"), 26);
}
function complete() {
  var rec = (S.lessons[CFG.id] = S.lessons[CFG.id] || {});
  if (rec.done) return;
  rec.done = todayKey();
  saveStore();
  setMood("cheer", 2600);
  say("done");
  earnTrophy().then(function (t) {
    if (t) showReward(t);
    updateShelfViews();
  });
}

/* ---- reacting to answers ---------------------------------------------------------------------------------------- */
var seen = {};
var armed = false;
function stateOf(sec) {
  if (sec.classList.contains("correct")) return "c";
  if (sec.classList.contains("reviewed")) return "r";
  if (sec.classList.contains("incorrect")) return "x";
  return "";
}
function baseline() {
  Array.prototype.forEach.call(D.querySelectorAll(".problem-section"), function (s) {
    seen[s.id] = stateOf(s);
  });
  armed = true;
  awake = false;
  refresh();
  if (snapshot().done > 0) {
    say("back");
  }
}
function onSection(sec) {
  var now = stateOf(sec);
  var prev = seen[sec.id] || "";
  if (now === prev) return;
  seen[sec.id] = now;
  if (!armed) return;
  // On a phone the toast lands on Check, and the answer box already says it. Units 1 and 10 are held.
  var onPhone = !HELD && matchMedia("(max-width: 599px)").matches;
  var snap = snapshot();
  if ((now === "c" || now === "r") && prev !== "c" && prev !== "r") {
    var day = todayKey();
    S.days[day] = (S.days[day] || 0) + 1;
    var rec = (S.lessons[CFG.id] = S.lessons[CFG.id] || {});
    rec.n = snap.done;
    rec.g = snap.goal;
    saveStore();
    awake = true;
    refresh();
    setMood("cheer", 1500);
    burst(D.querySelector(".hw-v4-chip") || D.querySelector(".hw-v4-stage"), 18);
    var st = D.querySelector(".hw-v4-stage");
    if (st && st.offsetParent) burst(st, 14);
    say("good", onPhone);
    if (snap.done >= snap.goal) complete();
  } else if (now === "x") {
    setMood("think", 2200);
    say("think", onPhone);
  }
}
function watchProblems() {
  var timer = null;
  var pending = {};
  var mo = new MutationObserver(function (list) {
    list.forEach(function (m) {
      var sec = m.target.closest && m.target.closest(".problem-section");
      if (sec && sec.id) pending[sec.id] = sec;
    });
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      var secs = pending;
      pending = {};
      Object.keys(secs).forEach(function (id) {
        onSection(secs[id]);
      });
      refresh();
    }, 120);
  });
  mo.observe(B, { subtree: true, attributes: true, attributeFilter: ["class"] });
}

/* ---- the sheet: tabs for Buddy, Trophies, Play, Calm, Family ---------------------------------------------------- */
var TABS = [
  ["buddy", "Buddy", "Compañero"],
  ["trophies", "Trophies", "Trofeos"],
  ["play", "Play", "Jugar"],
  ["calm", "Calm", "Calma"],
  ["family", "Family", "Familia"],
];
var dlg = null;
var PANELS = {};
function buildSheet() {
  if (dlg) return;
  dlg = D.createElement("dialog");
  dlg.className = "fm-sheet hw-v4-sheet fm-no-print";
  dlg.id = "hw_v4_sheet";
  dlg.setAttribute("aria-labelledby", "hw_v4_title");
  var tabs = TABS.map(function (t, i) {
    return (
      '<button type="button" role="tab" class="hw-v4-tab" id="hw_v4_tab_' +
      t[0] +
      '" aria-controls="hw_v4_p_' +
      t[0] +
      '" aria-selected="' +
      (i === 0) +
      '" tabindex="' +
      (i === 0 ? 0 : -1) +
      '" data-v4-tab="' +
      t[0] +
      '">' +
      bi(t[1], t[2]) +
      "</button>"
    );
  }).join("");
  var panels = TABS.map(function (t) {
    return (
      '<div role="tabpanel" class="hw-v4-panel" id="hw_v4_p_' +
      t[0] +
      '" aria-labelledby="hw_v4_tab_' +
      t[0] +
      '" hidden></div>'
    );
  }).join("");
  dlg.innerHTML =
    '<span class="fm-sheet__grab" aria-hidden="true"></span><div class="fm-sheet__head"><h2 id="hw_v4_title" class="fm-card__title">' +
    bi("Family Math Studio", "Estudio familiar de matemáticas") +
    ' <span class="hw-v4-ver">4.0</span></h2><button type="button" class="fm-btn fm-btn--icon" data-v4-close ' +
    labelAttrs("Close", "Cerrar") +
    ">" +
    icon("close") +
    '</button></div><div class="fm-sheet__body"><div role="tablist" class="hw-v4-tabs" ' +
    labelAttrs("Studio sections", "Secciones del estudio") +
    ">" +
    tabs +
    "</div>" +
    panels +
    "</div>";
  B.appendChild(dlg);
  TABS.forEach(function (t) {
    PANELS[t[0]] = D.getElementById("hw_v4_p_" + t[0]);
  });
  dlg.addEventListener("click", function (e) {
    if (e.target === dlg) closeSheet();
  });
  dlg.addEventListener("close", function () {
    if (window.hwV4Pause) window.hwV4Pause();
    setMood(baseMood());
  });
}
function selectTab(name) {
  buildSheet();
  TABS.forEach(function (t) {
    var on = t[0] === name;
    var btn = D.getElementById("hw_v4_tab_" + t[0]);
    btn.setAttribute("aria-selected", String(on));
    btn.tabIndex = on ? 0 : -1;
    PANELS[t[0]].hidden = !on;
  });
  if (window.hwV4Pause) window.hwV4Pause();
  var render = RENDER[name];
  if (render) render(PANELS[name]);
}
function openSheet(name) {
  buildSheet();
  selectTab(name || "buddy");
  if (!dlg.open) {
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  }
}
function closeSheet() {
  if (!dlg) return;
  if (typeof dlg.close === "function") dlg.close();
  else dlg.removeAttribute("open");
}
var RENDER = {};

/* Buddy tab: a big 3D stage, a nickname, four characters to choose from. */
RENDER.buddy = function (el) {
  var k = kindOf(S.buddy.kind);
  var pickers = KINDS.map(function (x) {
    var cur = x.k === S.buddy.kind;
    return (
      '<button type="button" class="hw-v4-pick" data-v4-kind="' +
      x.k +
      '" aria-pressed="' +
      cur +
      '"><span class="hw-v4-pick-art" aria-hidden="true">' +
      buddyHTML("is-mini")
        .replace("hw-v4-k-" + S.buddy.kind, "hw-v4-k-" + x.k)
        .replace(/data-mood="sleep"/, 'data-mood="idle"') +
      "</span><span>" +
      esc(x.en) +
      '</span><span class="hw-v4-sub">' +
      bi(esc(x.blurb[0]), esc(x.blurb[1])) +
      "</span></button>"
    );
  }).join("");
  el.innerHTML =
    '<div class="hw-v4-stage hw-v4-stage-lg" data-v4-stage role="button" tabindex="0" ' +
    '><span class="hw-sr-only">' +
    bi("Say hi to your buddy", "Saluda a tu compañero") +
    "</span>" +
    buddyHTML("is-lg") +
    "</div>" +
    '<p class="hw-v4-say" data-v4-say>' +
    bi("Tap me to say hi!", "¡Tócame para saludar!") +
    '</p><div class="hw-v4-meterrow"><span data-v4-count></span><span class="hw-v4-meter" data-v4-meter aria-hidden="true"><i></i></span></div>' +
    '<p class="hw-v4-note">' +
    bi(
      "Every problem you check gives " + esc(k.en) + " energy. Misses never take any away.",
      "Cada problema que revisas le da energía a " +
        esc(k.es) +
        ". Los errores nunca se la quitan.",
    ) +
    "</p>" +
    '<fieldset class="fm-field"><legend class="fm-label">' +
    bi("Choose a buddy", "Elige un compañero") +
    '</legend><div class="hw-v4-picks">' +
    pickers +
    "</div></fieldset>" +
    '<label class="fm-field"><span class="fm-label">' +
    bi(
      "A nickname for your buddy (stays on this device)",
      "Un apodo para tu compañero (se queda en este dispositivo)",
    ) +
    '</span><input type="text" class="fm-input hw-v4-name" maxlength="14" autocomplete="off" value="' +
    esc(S.buddy.name) +
    '" data-v4-name></label>';
  refresh();
};

/* Trophies tab: the shelf, with one cube enlarged to spin. */
var shelfSel = null;
RENDER.trophies = function (el) {
  var list = S.trophies.slice().reverse();
  if (!list.length) {
    el.innerHTML =
      '<div class="hw-v4-empty"><div class="hw-v4-ghost" aria-hidden="true"></div><p>' +
      bi(
        "Finish a session to earn your first trophy cube. Its sides show the words you learned.",
        "Termina una sesión para ganar tu primer cubo trofeo. Sus lados muestran las palabras que aprendiste.",
      ) +
      "</p></div>";
    return;
  }
  var cur =
    list.filter(function (t) {
      return t.id === shelfSel;
    })[0] || list[0];
  shelfSel = cur.id;
  el.innerHTML =
    '<div class="hw-v4-spinwrap hw-v4-spinwrap-lg" tabindex="0" role="group" ' +
    labelAttrs(
      "Trophy cube. Drag or use arrow keys to turn it.",
      "Cubo trofeo. Arrástralo o usa las flechas para girarlo.",
    ) +
    ">" +
    cubeHTML(cur, true) +
    '<button type="button" class="fm-btn hw-v4-turn" data-v4-turn>' +
    bi("Turn", "Girar") +
    '</button></div><p class="hw-v4-caption" role="status">' +
    esc(trophyText(cur)) +
    "</p>" +
    '<p class="hw-v4-count">' +
    bi(
      list.length + (list.length === 1 ? " trophy on this device" : " trophies on this device"),
      list.length +
        (list.length === 1 ? " trofeo en este dispositivo" : " trofeos en este dispositivo"),
    ) +
    '</p><ul class="hw-v4-shelf">' +
    list
      .map(function (t) {
        return (
          '<li><button type="button" class="hw-v4-mini" data-v4-sel="' +
          esc(t.id) +
          '" aria-pressed="' +
          (t.id === cur.id) +
          '" aria-label="' +
          esc(trophyText(t)) +
          '"><span class="hw-v4-mini-art" aria-hidden="true">' +
          cubeHTML(t, false) +
          "</span><span>" +
          esc(t.id) +
          "</span></button></li>"
        );
      })
      .join("") +
    "</ul>";
  wireSpin(el.querySelector(".hw-v4-spinwrap"));
};
function updateShelfViews() {
  if (dlg && dlg.open && !PANELS.trophies.hidden) RENDER.trophies(PANELS.trophies);
  var c = D.querySelector("[data-v4-trophy-count]");
  if (c) c.textContent = String(S.trophies.length);
}

/* ---- the home card and the top-bar chip ------------------------------------------------------------------------ */
function buildChip() {
  var more = D.getElementById("hw_more_button");
  if (!more || !more.parentNode) return;
  var chip = D.createElement("button");
  chip.type = "button";
  chip.className = "fm-btn fm-btn--icon hw-v4-chip";
  chip.setAttribute("data-v4-open", "buddy");
  chip.setAttribute("aria-haspopup", "dialog");
  chip.setAttribute("data-aria-en", "Studio Buddy");
  chip.setAttribute("data-aria-es", "Compañero del estudio");
  chip.innerHTML =
    '<svg class="hw-v4-ring" viewBox="0 0 44 44" aria-hidden="true" focusable="false"><circle class="rb" cx="22" cy="22" r="19"/><circle class="rf" cx="22" cy="22" r="19" pathLength="100"/></svg>' +
    buddyHTML("is-chip") +
    '<span class="hw-v4-bubble" hidden aria-hidden="true"></span>';
  more.parentNode.insertBefore(chip, more);
  // The toast is fixed to the screen. Older browsers would pin it to the header's size container instead.
  if (!HELD) D.body.appendChild(chip.querySelector(".hw-v4-bubble"));
}
function buildCard() {
  var anchor = D.querySelector(".hw-weekly-sheet") || D.querySelector(".fm-hero");
  if (!anchor || !anchor.parentNode) return;
  var card = D.createElement("section");
  card.className = "hw-v4-card fm-no-print";
  card.id = "hw_v4_card";
  card.setAttribute("aria-labelledby", "hw_v4_card_t");
  card.innerHTML =
    '<div class="hw-v4-stage" data-v4-stage role="button" tabindex="0" ' +
    '><span class="hw-sr-only">' +
    bi("Say hi to your buddy", "Saluda a tu compañero") +
    "</span>" +
    buddyHTML("is-card") +
    "</div>" +
    '<div class="hw-v4-card-body"><p class="hw-v4-kicker">' +
    bi("Family Math Studio 4.0", "Estudio familiar de matemáticas 4.0") +
    "</p>" +
    '<h2 id="hw_v4_card_t" class="hw-v4-card-title">' +
    bi("Your Studio Buddy", "Tu compañero del estudio") +
    "</h2>" +
    '<p class="hw-v4-say" data-v4-say>' +
    bi(
      "Hi! I am asleep. Wake me with one problem.",
      "¡Hola! Estoy dormido. Despiértame con un problema.",
    ) +
    "</p>" +
    '<div class="hw-v4-meterrow"><span data-v4-count></span><span class="hw-v4-meter" data-v4-meter aria-hidden="true"><i></i></span></div>' +
    '<div class="hw-v4-actions"><button type="button" class="fm-btn fm-btn--primary" data-v4-open="play">' +
    bi("Play Flip Pairs", "Jugar Pares") +
    "</button>" +
    '<button type="button" class="fm-btn" data-v4-open="trophies">' +
    bi("Trophies", "Trofeos") +
    " (<span data-v4-trophy-count>" +
    S.trophies.length +
    "</span>)</button>" +
    '<button type="button" class="fm-btn" data-v4-open="calm">' +
    bi("Calm minute", "Minuto de calma") +
    "</button>" +
    '<button type="button" class="fm-btn" data-v4-open="buddy">' +
    bi("Customize", "Personalizar") +
    "</button></div></div>";
  anchor.parentNode.insertBefore(card, anchor.nextSibling);
}
function buildMoreEntries() {
  var body = D.querySelector("#hw_more_sheet .fm-sheet__body");
  if (!body) return;
  var box = D.createElement("div");
  box.className = "hw-v4-more fm-stack fm-stack--sm";
  box.innerHTML =
    '<button type="button" class="fm-btn fm-btn--block" data-v4-open="buddy" data-v4-from-more>' +
    bi("Studio Buddy and trophies", "Compañero y trofeos") +
    "</button>" +
    '<button type="button" class="fm-btn fm-btn--block" data-v4-open="play" data-v4-from-more>' +
    bi("Games and calm minute", "Juegos y minuto de calma") +
    "</button>" +
    '<button type="button" class="fm-btn fm-btn--block" data-v4-open="family" data-v4-from-more>' +
    bi("Reminders and weekly recap", "Recordatorios y resumen semanal") +
    "</button>";
  body.insertBefore(box, body.firstChild);
}
function poke() {
  awake = true;
  setMood("cheer", 1300);
  Array.prototype.forEach.call(D.querySelectorAll(".hw-v4-stage"), function (st) {
    burst(st, 8);
  });
  say("good");
}

/* ---- one delegated listener for everything this layer owns ----------------------------------------------------- */
D.addEventListener("click", function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var open = t.closest("[data-v4-open]");
  if (open) {
    if (open.hasAttribute("data-v4-from-more")) {
      var more = D.getElementById("hw_more_sheet");
      if (more && more.open && more.close) more.close();
    }
    var rw = D.querySelector(".hw-v4-reward");
    if (rw && rw.parentNode) rw.parentNode.removeChild(rw);
    return openSheet(open.getAttribute("data-v4-open"));
  }
  if (t.closest("[data-v4-close]")) return closeSheet();
  if (t.closest("[data-v4-dismiss]")) {
    var r2 = t.closest(".hw-v4-reward");
    if (r2 && r2.parentNode) r2.parentNode.removeChild(r2);
    return;
  }
  var tab = t.closest("[data-v4-tab]");
  if (tab) return selectTab(tab.getAttribute("data-v4-tab"));
  var kind = t.closest("[data-v4-kind]");
  if (kind) {
    S.buddy.kind = kind.getAttribute("data-v4-kind");
    saveStore();
    Array.prototype.forEach.call(D.querySelectorAll(".hw-v4-stage, .hw-v4-chip"), function (h) {
      var b = h.querySelector(".hw-v4-buddy");
      var cls = b.className.replace(/hw-v4-k-\w+/, "hw-v4-k-" + S.buddy.kind);
      var wrapper = D.createElement("div");
      wrapper.innerHTML = buddyHTML(
        cls.indexOf("is-") >= 0 ? cls.replace(/^.*?(is-\w+).*$/, "$1") : "",
      );
      h.replaceChild(wrapper.firstChild, b);
    });
    RENDER.buddy(PANELS.buddy);
    setMood("cheer", 1200);
    refresh();
    var kk = kindOf(S.buddy.kind);
    announce(kk.en + " is your buddy now.", kk.es + " es tu compañero ahora.");
    return;
  }
  var sel = t.closest("[data-v4-sel]");
  if (sel) {
    shelfSel = sel.getAttribute("data-v4-sel");
    return RENDER.trophies(PANELS.trophies);
  }
  if (t.closest("[data-v4-stage]")) return poke();
});
D.addEventListener("keydown", function (e) {
  var st = e.target && e.target.closest && e.target.closest("[data-v4-stage]");
  if (st && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    poke();
    return;
  }
  var tab = e.target && e.target.closest && e.target.closest("[data-v4-tab]");
  if (tab && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
    var i = TABS.map(function (t) {
      return t[0];
    }).indexOf(tab.getAttribute("data-v4-tab"));
    var n = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length][0];
    selectTab(n);
    D.getElementById("hw_v4_tab_" + n).focus();
    e.preventDefault();
  }
});
D.addEventListener("input", function (e) {
  if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-v4-name")) {
    S.buddy.name = e.target.value.slice(0, 14);
    saveStore();
  }
});
D.addEventListener("pointermove", function (e) {
  var st = e.target && e.target.closest && e.target.closest(".hw-v4-stage");
  if (!st) return;
  var r = st.getBoundingClientRect();
  st.style.setProperty("--tx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(2));
  st.style.setProperty("--ty", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(2));
});

/* ---- boot ------------------------------------------------------------------------------------------------------- */
function boot() {
  B.appendChild(live);
  B.appendChild(fx);
  buildChip();
  buildCard();
  buildMoreEntries();
  refresh();
  watchProblems();
  say(
    "hello",
    true,
  ); /* the buddy card already shows the greeting; a toast would sit on the Start button on a phone */
  window.setTimeout(baseline, 1400);
}
if (V4_ON) {
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
}
