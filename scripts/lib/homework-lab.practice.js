/* Family homework, Learning Lab shell: the practice stage (bundled with homework-lab.runtime.js by homework-lab.mjs).
   It adds no problem and no answer. Three things:
   1. Problem trail: one dot per problem, grouped by level, in the problem bar. It reads each problem's own state, so a
      problem fixed after a miss is marked as fixed and never as a failure.
   2. "How sure are you?": an optional tap before checking, and one sentence back afterwards. Nothing is stored or sent.
   3. Calmer mistakes: the tutor and the extra help stay folded until someone opens them.
   4. A next step that follows the confidence tap: after a miss, one button opens the folded idea; after a right answer
      the student wasn't sure about, tap how they decided.
   5. "Grown-up's turn": once a problem is solved, one question a grown-up can ask with no math knowledge. Nothing is stored.
   Plain ES5 like the rest of the page. */
var P = { missed: {}, sure: {}, queued: false };

function practiceBi(en, es) {
  return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + "</span>";
}
function practiceList() {
  return typeof window.fpGetAllActiveProblems === "function"
    ? Array.prototype.slice.call(window.fpGetAllActiveProblems())
    : Array.prototype.filter.call(
        document.querySelectorAll("#hw_panel_check .problem-section"),
        function (s) {
          return !s.hidden && !s.closest(".more-practice");
        },
      );
}
function problemKey(s) {
  return s.id.replace("problem_", "");
}
function problemDone(s) {
  return s.classList.contains("correct") || s.classList.contains("reviewed");
}
/* The page already records misses for the celebration; read that record so the trail survives a reload. */
function savedMisses() {
  try {
    var ev = JSON.parse(
      window.localStorage.getItem(
        "hw_mission_evidence_" + (window.LESSON_ID || location.pathname),
      ) || "{}",
    );
    return ev.problems || {};
  } catch (_e) {
    return {};
  }
}

/* ---- 1. problem trail ---- */
function levelGroups() {
  var at = 0;
  return Array.prototype.map.call(
    document.querySelectorAll("#hw_levelstrip .hw-level"),
    function (li) {
      var size = Number((li.querySelector("small") || li).textContent.split("/").pop()) || 0;
      var name = li.querySelector("strong");
      at += size;
      return { to: at, html: name ? name.innerHTML : "" };
    },
  );
}
function trailHost() {
  var nav = document.getElementById("fp_sets_nav");
  var label = document.getElementById("fp_step_indicator");
  if (!nav || !label) return null;
  var host = nav.querySelector(".hw-trail");
  if (host) return host;
  host = document.createElement("div");
  host.className = "hw-trail";
  host.innerHTML = '<div class="hw-trail__row"></div><p class="hw-trail__status"></p>';
  nav.insertBefore(host, label);
  host.querySelector(".hw-trail__status").appendChild(label);
  var tally = document.createElement("span");
  tally.className = "hw-trail__tally";
  host.querySelector(".hw-trail__status").appendChild(tally);
  return host;
}
function buildTrail(row, list, groups) {
  var core = Array.prototype.filter.call(
    document.querySelectorAll(".problem-section"),
    function (s) {
      return !s.closest(".more-practice");
    },
  );
  row.innerHTML = "";
  var box = null;
  var last = null;
  list.forEach(function (s) {
    var pos = core.indexOf(s);
    var g = 0;
    while (g < groups.length && pos >= groups[g].to) g++;
    if (pos < 0) g = groups.length;
    if (g !== last) {
      last = g;
      box = document.createElement("div");
      box.className = "hw-trail__group";
      box.innerHTML =
        '<span class="hw-trail__name">' +
        (groups[g] ? groups[g].html : practiceBi("Extra", "Extra")) +
        '</span><span class="hw-trail__dots"></span>';
      row.appendChild(box);
    }
    var dot = document.createElement("button");
    dot.type = "button";
    dot.className = "hw-trail__dot";
    dot.setAttribute("data-trail", problemKey(s));
    dot.innerHTML = "<i></i>";
    box.lastChild.appendChild(dot);
  });
}
function drawTrail() {
  var host = trailHost();
  if (!host) return;
  var list = practiceList();
  var groups = levelGroups();
  var row = host.firstChild;
  var sig =
    list.map(problemKey).join() +
    "|" +
    groups
      .map(function (g) {
        return g.to;
      })
      .join();
  if (row.getAttribute("data-sig") !== sig) {
    buildTrail(row, list, groups);
    row.setAttribute("data-sig", sig);
  }
  var es =
    document.body.classList.contains("lang-mode-es") || document.documentElement.lang === "es";
  var saved = savedMisses();
  var solved = 0;
  var fixed = 0;
  list.forEach(function (s, i) {
    var key = problemKey(s);
    var missed = P.missed[key] || (saved[key] && saved[key].wrong > 0);
    var done = problemDone(s);
    var state = done ? (missed ? "fixed" : "done") : missed ? "open" : "new";
    if (done) solved++;
    if (state === "fixed") fixed++;
    var dot = row.querySelector('[data-trail="' + key + '"]');
    if (!dot) return;
    var here = s.classList.contains("is-active-problem");
    var words = {
      new: ["not started", "sin empezar"],
      open: ["keep trying", "sigue intentando"],
      done: ["solved", "resuelto"],
      fixed: ["fixed after another try", "corregido en otro intento"],
    }[state];
    dot.setAttribute("data-state", state);
    if (here) dot.setAttribute("aria-current", "step");
    else dot.removeAttribute("aria-current");
    dot.setAttribute(
      "aria-label",
      (es ? "Problema " : "Problem ") + (i + 1) + ", " + words[es ? 1 : 0],
    );
    var face = state === "done" ? "✓" : state === "fixed" ? "↻" : String(i + 1);
    if (dot.firstChild.textContent !== face) dot.firstChild.textContent = face;
    if (here) {
      var num = document.getElementById("fp_curr_prob_num_es");
      var total = document.getElementById("fp_total_prob_num_es");
      /* Write only on a change: rewriting the same text is still a DOM change, so the page would redraw forever. */
      if (num && num.textContent !== String(i + 1)) num.textContent = i + 1;
      if (total && total.textContent !== String(list.length)) total.textContent = list.length;
    }
  });
  var tally = solved
    ? practiceBi(
        " · " + solved + " solved" + (fixed ? ", " + fixed + " fixed after another try" : ""),
        " · " +
          solved +
          (solved === 1 ? " resuelto" : " resueltos") +
          (fixed ? ", " + fixed + " en otro intento" : ""),
      )
    : "";
  var out = host.querySelector(".hw-trail__tally");
  if (out.getAttribute("data-v") !== tally) {
    out.setAttribute("data-v", tally);
    out.innerHTML = tally;
  }
}

/* ---- 2. how sure are you? ---- */
var SURE_REPLY = {
  "yes-right": [
    "You felt sure, and it checks out. Tell someone how you knew.",
    "Respondiste con seguridad y está bien. Cuéntale a alguien cómo lo supiste.",
  ],
  "yes-wrong": [
    "You felt sure, so this one is worth a slow second look. Which part were you surest about?",
    "Respondiste con seguridad, así que vale la pena mirarlo otra vez con calma. ¿Qué parte te parecía más clara?",
  ],
  "no-right": [
    "You weren’t sure, and you got it. What helped you decide?",
    "Tenías dudas y lo lograste. ¿Qué te ayudó a decidir?",
  ],
  "no-wrong": [
    "You noticed this one was tricky. That is useful to know. Try a hint next.",
    "Notaste que este era difícil. Saberlo ayuda. Prueba una pista ahora.",
  ],
};
function addSure(s) {
  if (s.querySelector(".hw-sure") || s.getAttribute("data-problem-type") === "open-response")
    return;
  var row = s.querySelector(":scope > .problem-check-row");
  var check = row && row.querySelector(".btn-check-one");
  if (!check) return;
  var id = "hw_sure_" + problemKey(s);
  var box = document.createElement("div");
  box.className = "hw-sure";
  box.setAttribute("role", "group");
  box.setAttribute("aria-labelledby", id);
  box.innerHTML =
    '<span class="hw-sure__q" id="' +
    id +
    '">' +
    practiceBi("How sure are you?", "¿Qué tan segura es tu respuesta?") +
    "</span>" +
    '<button type="button" data-sure="yes" aria-pressed="false">' +
    practiceBi("Sure", "Segura") +
    "</button>" +
    '<button type="button" data-sure="no" aria-pressed="false">' +
    practiceBi("Not sure yet", "Todavía no") +
    "</button>";
  check.insertAdjacentElement("afterend", box);
}
function setSure(s, value) {
  P.sure[problemKey(s)] = value;
  Array.prototype.forEach.call(s.querySelectorAll(".hw-sure [data-sure]"), function (b) {
    b.setAttribute("aria-pressed", String(b.getAttribute("data-sure") === value));
  });
}
function sureReply(s, right) {
  var value = P.sure[problemKey(s)];
  var body = s.querySelector(":scope > .problem-body");
  if (!body) return;
  var line = body.querySelector(":scope > .hw-sure-reply");
  if (!line) {
    line = document.createElement("p");
    line.className = "hw-sure-reply";
    line.setAttribute("role", "status");
    body.appendChild(line);
  }
  var words = value && SURE_REPLY[value + (right ? "-right" : "-wrong")];
  line.innerHTML = words ? practiceBi(words[0], words[1]) : "";
  var old = body.querySelector(":scope > .hw-sure-next");
  if (old) old.parentNode.removeChild(old);
  if (words) {
    var next = sureNext(s, value, right);
    if (next) line.insertAdjacentElement("afterend", next);
  }
  setSure(s, null);
}

/* ---- 4. a next step that follows the confidence tap ---- */
var WHY = [
  [
    "I drew or modeled it",
    "Lo dibujé o lo modelé",
    "A picture or model is a strong way to test an idea.",
    "Un dibujo o modelo es una buena manera de probar una idea.",
  ],
  [
    "I used a rule I remembered",
    "Usé una regla que recordaba",
    "A rule you remember is a tool you can use again.",
    "Una regla que recuerdas es una herramienta que puedes volver a usar.",
  ],
  [
    "I checked it a second way",
    "Lo comprobé de otra manera",
    "Checking a second way is what careful mathematicians do.",
    "Comprobar de una segunda manera es lo que hacen los matemáticos cuidadosos.",
  ],
  [
    "I made a good estimate",
    "Hice una buena estimación",
    "An estimate is a real strategy. Next time, say what it was based on.",
    "Una estimación es una estrategia real. La próxima vez, di en qué se basó.",
  ],
];
function sureNext(s, value, right) {
  var box = document.createElement("div");
  box.className = "hw-sure-next";
  if (right && value === "no") {
    var html =
      '<p class="hw-sure-next__q" id="hw_why_' +
      problemKey(s) +
      '">' +
      practiceBi("How did you decide?", "¿Cómo lo decidiste?") +
      '</p><div class="hw-sure-next__row" role="group" aria-labelledby="hw_why_' +
      problemKey(s) +
      '">';
    WHY.forEach(function (w, i) {
      html +=
        '<button type="button" data-why="' +
        i +
        '" aria-pressed="false">' +
        practiceBi(w[0], w[1]) +
        "</button>";
    });
    box.innerHTML = html + '</div><p class="hw-sure-next__out" role="status"></p>';
    return box;
  }
  var idea = s.querySelector("[data-math-rescue]");
  var hint = s.querySelector("details[data-coach-levels]");
  var pick =
    value === "no" ? (hint ? "hint" : idea ? "idea" : "") : idea ? "idea" : hint ? "hint" : "";
  if (!right && pick) {
    box.innerHTML =
      '<button type="button" data-open-' +
      pick +
      ">" +
      (pick === "hint"
        ? practiceBi("Open a hint", "Abrir una pista")
        : practiceBi("Open a similar idea", "Abrir una idea parecida")) +
      "</button>";
    return box;
  }
  return null;
}

/* ---- 5. grown-up's turn ---- */
var TURN = [
  [
    "Where did you start, and why?",
    "¿Por dónde empezaste y por qué?",
    "Any first step, even a guess.",
    "Cualquier primer paso, aunque sea una prueba.",
  ],
  [
    "Can you show me how you did it?",
    "¿Puedes mostrarme cómo lo hiciste?",
    "A drawing, objects, or numbers they point to.",
    "Un dibujo, objetos o números que señale.",
  ],
  [
    "What would you tell a friend who got stuck?",
    "¿Qué le dirías a un amigo que se atascó?",
    "One clear tip in their own words.",
    "Un consejo claro con sus propias palabras.",
  ],
  [
    "How could we check that this makes sense?",
    "¿Cómo podemos comprobar que tiene sentido?",
    "Estimating, working backward, or trying another way.",
    "Estimar, trabajar al revés o probar de otra manera.",
  ],
  [
    "What was the trickiest part?",
    "¿Qué fue lo más difícil?",
    "Naming a spot, even loosely.",
    "Señalar un punto, aunque sea con poca precisión.",
  ],
  [
    "Where could we see this at home?",
    "¿Dónde podríamos ver esto en casa?",
    "A real example, even a rough one.",
    "Un ejemplo real, aunque sea aproximado.",
  ],
];
var TURN_FIXED = [
  "What changed when you tried again?",
  "¿Qué cambió cuando lo intentaste otra vez?",
  "Noticing a step they fixed.",
  "Notar un paso que corrigieron.",
];
/* A card belongs to the state it was made for: reset or a changed answer takes it away again. */
function sweepCards(s) {
  var good = s.classList.contains("correct");
  var bad = s.classList.contains("incorrect");
  var turn = s.querySelector(".hw-turn");
  if (turn && !problemDone(s)) turn.parentNode.removeChild(turn);
  var next = s.querySelector(".hw-sure-next");
  if (next && (next.querySelector("[data-why]") ? !good : !bad)) {
    next.parentNode.removeChild(next);
    var line = s.querySelector(".hw-sure-reply");
    if (line && !good && !bad) line.innerHTML = "";
  }
}
function addTurn(s, at) {
  if (s.querySelector(".hw-turn") || s.getAttribute("data-problem-type") === "open-response")
    return;
  var body = s.querySelector(":scope > .problem-body");
  if (!body) return;
  var t = P.missed[problemKey(s)] ? TURN_FIXED : TURN[at % TURN.length];
  var card = document.createElement("div");
  card.className = "hw-turn";
  card.innerHTML =
    '<p class="hw-turn__tag">' +
    practiceBi("Grown-up’s turn", "Turno del adulto") +
    '</p><p class="hw-turn__ask">' +
    practiceBi("Ask: “" + t[0] + "”", "Pregunta: «" + t[1] + "»") +
    '</p><p class="hw-turn__hear">' +
    practiceBi("Listen for: " + t[2], "Escucha: " + t[3]) +
    '</p><button type="button" data-talked aria-pressed="false">' +
    practiceBi("We talked it through", "Lo conversamos") +
    "</button>";
  body.appendChild(card);
}

/* ---- 3. calmer mistakes ---- */
function fold(card, en, es) {
  if (!card || card.querySelector(":scope > .hw-fold")) return;
  var b = document.createElement("button");
  b.type = "button";
  b.className = "hw-fold";
  b.setAttribute("aria-expanded", "false");
  b.innerHTML = practiceBi(en, es);
  card.insertBefore(b, card.firstChild);
  card.setAttribute("data-lab-fold", "closed");
}
function tidyProblem(s) {
  fold(
    s.querySelector("[data-math-rescue]"),
    "Work through a similar idea, step by step",
    "Practiquen una idea parecida, paso a paso",
  );
  fold(
    s.querySelector(":scope > .hw-intelligence-card"),
    "Choose another kind of help",
    "Elijan otro tipo de ayuda",
  );
  var hintRow = s.querySelector(":scope > .problem-hint-row");
  if (hintRow && !hintRow.querySelector(".hw-quick-scratch")) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hw-quick-scratch";
    btn.setAttribute("data-act", "toggleScratchpad");
    btn.innerHTML =
      '<span aria-hidden="true">✏️</span> ' + practiceBi("Open scratchpad", "Abrir pizarra");
    hintRow.appendChild(btn);
  }
}

function practiceDraw() {
  if (P.queued) return;
  P.queued = true;
  window.requestAnimationFrame(function () {
    P.queued = false;
    Array.prototype.forEach.call(document.querySelectorAll(".problem-section"), function (s) {
      addSure(s);
      tidyProblem(s);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".problem-section"), sweepCards);
    practiceList().forEach(function (s, i) {
      if (problemDone(s)) addTurn(s, i);
    });
    drawTrail();
  });
}
/* ---- 6. trade places (finish page): the student judges a tip or explains a mistake; nothing is stored ---- */
/* Feedback lines, kept here once instead of in every page. */
var TRADE_MSG = {
  yesHelp:
    '<span class="lang-en">Yes. A good tip asks a question. Say what you would ask next.</span><span class="lang-es" lang="es">Sí. Una buena pista hace una pregunta. Digan qué preguntarían después.</span>',
  yesNo:
    '<span class="lang-en">Yes. This tip skips the thinking. Say a question to ask instead.</span><span class="lang-es" lang="es">Sí. Esta pista se salta el razonamiento. Digan una pregunta para hacer en su lugar.</span>',
  tip: '<span class="lang-en">Not quite. Does it help someone think, or think for them?</span><span class="lang-es" lang="es">Todavía no. ¿Ayuda a pensar o piensa por la persona?</span>',
  fix: '<span class="lang-en">That reason fits a different answer. Try again.</span><span class="lang-es" lang="es">Esa razón es de otra respuesta. Intenten otra vez.</span>',
};
var TRADE_FIX_OK = [
  '<span class="lang-en">Yes, that is the mistake. The correct answer is </span><span class="lang-es" lang="es">Sí, ese es el error. La respuesta correcta es </span>',
  '. <span class="lang-en">Tell a grown-up how to avoid it.</span><span class="lang-es" lang="es">Cuéntale a un adulto cómo evitarlo.</span>',
];
function tradeAnswer(btn) {
  var card = btn.closest(".hw-trade__card");
  if (!card) return;
  var tip = btn.hasAttribute("data-trade-pick");
  var right = tip
    ? btn.getAttribute("data-trade-pick") === card.getAttribute("data-answer")
    : btn.getAttribute("data-trade-reason") === "1";
  Array.prototype.forEach.call(card.querySelectorAll("button[aria-pressed]"), function (b) {
    b.setAttribute("aria-pressed", String(b === btn));
  });
  card.setAttribute("data-state", right ? "right" : "try");
  var key = tip
    ? right
      ? card.getAttribute("data-answer") === "help"
        ? "yesHelp"
        : "yesNo"
      : "tip"
    : right
      ? ""
      : "fix";
  var fixOk = card.querySelector("[data-fix-ok]");
  if (fixOk) {
    if (right && !fixOk.hasAttribute("data-shown")) {
      fixOk.innerHTML = TRADE_FIX_OK[0] + fixOk.innerHTML + TRADE_FIX_OK[1];
      fixOk.setAttribute("data-shown", "");
    }
    fixOk.hidden = !right;
  }
  card.querySelector(".hw-trade__out:not([data-fix-ok])").innerHTML = key ? TRADE_MSG[key] : "";
}

function practiceClick(e) {
  var t = e.target && e.target.closest ? e.target : null;
  if (!t) return;
  var dot = t.closest("[data-trail]");
  if (dot) {
    var at = practiceList().map(problemKey).indexOf(dot.getAttribute("data-trail"));
    if (at > -1 && typeof window.fpShowProblem === "function") window.fpShowProblem(at, true);
    return;
  }
  var sure = t.closest("[data-sure]");
  if (sure) {
    var on = sure.getAttribute("aria-pressed") === "true";
    setSure(sure.closest(".problem-section"), on ? null : sure.getAttribute("data-sure"));
    return;
  }
  var why = t.closest("[data-why]");
  if (why) {
    var w = WHY[Number(why.getAttribute("data-why"))];
    Array.prototype.forEach.call(why.parentNode.querySelectorAll("[data-why]"), function (b) {
      b.setAttribute("aria-pressed", String(b === why));
    });
    why.parentNode.parentNode.querySelector(".hw-sure-next__out").innerHTML = practiceBi(
      w[2],
      w[3],
    );
    return;
  }
  var hintBtn = t.closest("[data-open-hint]");
  if (hintBtn) {
    var ladder = hintBtn.closest(".problem-section").querySelector("details[data-coach-levels]");
    if (ladder) {
      ladder.open = true;
      ladder.scrollIntoView({ block: "nearest" });
    }
    return;
  }
  var ideaBtn = t.closest("[data-open-idea]");
  if (ideaBtn) {
    var card = ideaBtn.closest(".problem-section").querySelector("[data-math-rescue] > .hw-fold");
    if (card && card.getAttribute("aria-expanded") !== "true") card.click();
    if (card) card.scrollIntoView({ block: "nearest" });
    return;
  }
  var trade = t.closest("[data-trade-pick], [data-trade-reason]");
  if (trade) {
    tradeAnswer(trade);
    return;
  }
  var talked = t.closest("[data-talked]");
  if (talked) {
    talked.setAttribute("aria-pressed", String(talked.getAttribute("aria-pressed") !== "true"));
    return;
  }
  var f = t.closest(".hw-fold");
  if (f) {
    var open = f.getAttribute("aria-expanded") !== "true";
    f.setAttribute("aria-expanded", String(open));
    f.parentNode.setAttribute("data-lab-fold", open ? "open" : "closed");
  }
}
function practiceStart() {
  var panel = document.getElementById("hw_panel_check");
  if (!panel) return;
  /* Units 1 and 10 stay as they are until Joel asks for a change there. */
  if (/^(1|10)$/.test(document.documentElement.getAttribute("data-unit") || "")) return;
  document.documentElement.setAttribute("data-hw-practice", "on");
  document.addEventListener("click", practiceClick);
  var was = {};
  Array.prototype.forEach.call(document.querySelectorAll(".problem-section"), function (s) {
    was[s.id] = s.className;
    new MutationObserver(function () {
      var before = " " + was[s.id] + " ";
      was[s.id] = s.className;
      var right = s.classList.contains("correct");
      var wrong = s.classList.contains("incorrect");
      if (wrong) P.missed[problemKey(s)] = 1;
      if ((right && before.indexOf(" correct ") < 0) || (wrong && P.sure[problemKey(s)]))
        sureReply(s, right);
      practiceDraw();
    }).observe(s, { attributes: true, attributeFilter: ["class", "hidden"] });
  });
  new MutationObserver(practiceDraw).observe(panel, { childList: true, subtree: true });
  new MutationObserver(practiceDraw).observe(document.body, {
    attributes: true,
    attributeFilter: ["class", "data-active-tab", "data-quick-more"],
  });
  practiceDraw();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", practiceStart);
else practiceStart();
