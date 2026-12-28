// biome-ignore-all lint/correctness/noUndeclaredVariables: practiceList, problemDone and practiceBi come from homework-lab.practice.js in the same bundle scope.
/* Family homework, Learning Lab shell: momentum and phone fit (bundled with homework-lab.runtime.js by homework-lab.mjs).
   It adds no problem and no answer. Two things:
   1. After a solved problem, "Next problem" moves up to sit right under the explanation, with how many are left.
   2. On a narrow screen a tall hands-on model shows one picture at a time, with a button for each. Sliders, inputs and
      answer checks are never hidden.
   Plain ES5 like the rest of the page. */
var M = { queued: false, view: 0 };
/* Shared controls change every picture, so a section holding them always stays. A picture's own playback buttons do not. */
var CONTROLS = "input,select,textarea,[role=slider]";

/* Right under the explanation (and its "watch again" button). The explanation can sit inside the answer list, so the
   button is anchored to it and not to the problem body, or it would land above the choices. */
function placeNext(s, cta) {
  var boxes = s.querySelectorAll(".explanation-box");
  var after = boxes[boxes.length - 1];
  if (after) {
    while (after.nextElementSibling && after.nextElementSibling.classList.contains("hw-see-it"))
      after = after.nextElementSibling;
    if (after.nextElementSibling !== cta) after.parentNode.insertBefore(cta, after.nextSibling);
    return;
  }
  var body = s.querySelector(":scope > .problem-body");
  if (!body) return;
  var turn = body.querySelector(":scope > .hw-turn");
  if (turn && !(cta.compareDocumentPosition(turn) & 4)) body.insertBefore(cta, turn);
}

function momentumNext() {
  var list = practiceList();
  var left = list.filter(function (s) {
    return !problemDone(s);
  }).length;
  Array.prototype.forEach.call(document.querySelectorAll(".problem-section"), function (s) {
    var cta = s.querySelector(".hw-next-cta");
    var note = s.querySelector(".hw-next-left");
    if (!cta) {
      if (note) note.parentNode.removeChild(note);
      return;
    }
    placeNext(s, cta);
    if (!note) {
      note = document.createElement("p");
      note.className = "hw-next-left";
    }
    if (cta.nextSibling !== note) cta.parentNode.insertBefore(note, cta.nextSibling);
    var words = left
      ? practiceBi(left + " to go", left === 1 ? "Falta " + left : "Faltan " + left)
      : practiceBi("All of them are done.", "Todos están resueltos.");
    if (note.getAttribute("data-v") !== String(left)) {
      note.setAttribute("data-v", String(left));
      note.innerHTML = words;
    }
  });
}

/* Pictures take turns only with their neighbours: the first parent holding two or more of them. */
function pictureViews(stage) {
  var all = Array.prototype.filter.call(
    stage.querySelectorAll(".fm-view[aria-label], [data-fm-swap][aria-label]"),
    function (v) {
      return v.offsetHeight > 0 && !v.querySelector(CONTROLS);
    },
  );
  for (var i = 0; i < all.length; i++) {
    var group = all.filter(function (v) {
      return v.parentNode === all[i].parentNode;
    });
    if (group.length > 1) return group;
  }
  return all.slice(0, 1);
}
function momentumModel(stage) {
  Array.prototype.forEach.call(stage.querySelectorAll("[data-lab-view-off]"), function (v) {
    v.removeAttribute("data-lab-view-off");
  });
  if (!stage.offsetHeight) return;
  var bar = stage.querySelector(".hw-views");
  var views = pictureViews(stage);
  var tall = stage.offsetHeight > window.innerHeight * 1.2;
  if (window.innerWidth > 700 || views.length < 2 || !tall) {
    if (bar) {
      if (!bar.hidden)
        bar.hidden = true; /* "hidden" is observed: setting it again would redraw forever */
      bar.setAttribute(
        "data-sig",
        views
          .map(function (v) {
            return v.getAttribute("aria-label");
          })
          .join("|"),
      );
      bar.textContent = "";
    }
    return;
  }
  var names = views.map(function (v) {
    return v.getAttribute("aria-label");
  });
  if (M.view >= views.length) M.view = 0;
  if (!bar) {
    bar = document.createElement("div");
    bar.className = "hw-views";
    bar.setAttribute("role", "group");
    views[0].parentNode.insertBefore(bar, views[0]);
  }
  bar.setAttribute(
    "aria-label",
    document.body.classList.contains("lang-mode-es") ? "Elige un dibujo" : "Choose a picture",
  );
  bar.hidden = false;
  if (bar.getAttribute("data-sig") !== names.join("|") || !bar.children.length) {
    /* A picture the family just switched on (a model's own table toggle) is the one to show. */
    var before = bar.getAttribute("data-sig");
    if (before)
      names.forEach(function (name, i) {
        if (before.split("|").indexOf(name) < 0 && before.split("|").length < names.length)
          M.view = i;
      });
    bar.setAttribute("data-sig", names.join("|"));
    bar.textContent = "";
    names.forEach(function (name, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-view", i);
      b.textContent = name;
      bar.appendChild(b);
    });
  }
  views.forEach(function (v, i) {
    if (i !== M.view) v.setAttribute("data-lab-view-off", "");
    bar.children[i].setAttribute("aria-pressed", String(i === M.view));
  });
}

function momentumDraw() {
  if (M.queued) return;
  M.queued = true;
  window.requestAnimationFrame(function () {
    M.queued = false;
    momentumNext();
    Array.prototype.forEach.call(
      document.querySelectorAll("#hw_panel_explore [data-mission-stage]"),
      momentumModel,
    );
  });
}
function momentumStart() {
  if (/^(1|10)$/.test(document.documentElement.getAttribute("data-unit") || "")) return;
  document.documentElement.setAttribute("data-hw-momentum", "on");
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest(".hw-views [data-view]");
    if (!b) return;
    M.view = Number(b.getAttribute("data-view"));
    momentumDraw();
  });
  ["hw_panel_check", "hw_panel_explore"].forEach(function (id) {
    var panel = document.getElementById(id);
    if (!panel) return;
    new MutationObserver(momentumDraw).observe(panel, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden", "data-lab-off"],
    });
  });
  new MutationObserver(momentumDraw).observe(document.body, {
    attributes: true,
    attributeFilter: ["class"],
  });
  window.addEventListener("resize", momentumDraw);
  momentumDraw();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", momentumStart);
else momentumStart();
