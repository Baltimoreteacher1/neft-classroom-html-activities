/* Family homework, Learning Lab shell: the practice stage (bundled with homework-lab.runtime.js by homework-lab.mjs).
   It adds no problem and no answer. Three things:
   1. Problem trail: one dot per problem, grouped by level, in the problem bar. It reads each problem's own state, so a
      problem fixed after a miss is marked as fixed and never as a failure.
   2. "How sure are you?": an optional tap before checking, and one sentence back afterwards. Nothing is stored or sent.
   3. Calmer mistakes: the tutor and the extra help stay folded until someone opens them.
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
      if (num) num.textContent = i + 1;
      if (total) total.textContent = list.length;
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
  setSure(s, null);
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
    drawTrail();
  });
}
function practiceClick(e) {
  var t = e.target && e.target.closest ? e.target : null;
  if (!t) return;
  var dot = t.closest("[data-trail]");
  if (dot) {
    var at = practiceList().map(problemKey).indexOf(dot.getAttribute("data-trail"));
    if (at > -1 && typeof window.fpShowProblem === "function") window.fpShowProblem(at);
    return;
  }
  var sure = t.closest("[data-sure]");
  if (sure) {
    var on = sure.getAttribute("aria-pressed") === "true";
    setSure(sure.closest(".problem-section"), on ? null : sure.getAttribute("data-sure"));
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
