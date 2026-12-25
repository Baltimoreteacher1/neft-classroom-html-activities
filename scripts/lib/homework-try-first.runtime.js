/* Family homework: problem 1 first. Built by homework-try-first.mjs into its own script, tagged on the pages named by
   curriculum/family-connections/shared/try-first.js, and run after the Learning Lab shell. It does nothing unless the
   link says ?start=problem, so a plain or ?route= link opens as it always has. It opens the Practice stop on the first
   problem not yet solved, with the question and its answers on screen. It adds no problem and no answer, and saves
   nothing. Plain ES5 like the page. */
var TRY = { moved: false, landing: false, problem: null, watching: false };

function tryBi(en, es) {
  return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + "</span>";
}
function tryEach(root, selector, fn) {
  Array.prototype.forEach.call(root.querySelectorAll(selector), fn);
}
/* switchHomeworkTab scrolls and moves focus once the page has booted. The landing does both itself, so it switches the
   way the page does while booting. */
function tryOpenPractice() {
  if (document.body.dataset.activeTab === "check") return;
  if (typeof window.switchHomeworkTab !== "function") return;
  var booted = window.hwTabsBooted;
  window.hwTabsBooted = false;
  /* With no stop to leave, the switcher does not mark Discover as visited: nobody opened it. */
  delete document.body.dataset.activeTab;
  window.switchHomeworkTab("check");
  window.hwTabsBooted = booted;
}
/* Once a family goes to another stop, drop start=problem from the address: a reload (a phone that dropped the tab)
   then reopens where they were, as a plain link does. */
function tryForgetOnLeave() {
  if (TRY.watching) return;
  TRY.watching = true;
  new MutationObserver(function (changes, observer) {
    if (document.body.dataset.activeTab === "check") return;
    observer.disconnect();
    var url = new URL(window.location.href);
    url.searchParams.delete("start");
    window.history.replaceState(window.history.state, "", url.href);
  }).observe(document.body, { attributes: true, attributeFilter: ["data-active-tab"] });
}
function tryNext() {
  var list = window.fpGetAllActiveProblems ? window.fpGetAllActiveProblems() : [];
  var open = list.filter(function (s) {
    return !window.hwPracticeDone(s);
  });
  return open[0] || list[0] || null;
}
function tryShow(p) {
  if (!window.hwShowProblemSection) return;
  /* Showing a problem smooth-scrolls it into view. The landing does its own scrolling, so hold that one back. */
  p.scrollIntoView = function () {};
  try {
    window.hwShowProblemSection(p);
  } finally {
    delete p.scrollIntoView;
  }
}
/* On a phone or a short screen (a Chromebook) the picture and the helpers wait below the Check button, the folding ones
   closed, so the answers are on screen with the question. Each is moved once: one a family opens stays open. */
function tryTidy(p) {
  if (!window.matchMedia("(max-width: 600px), (max-height: 720px)").matches) return;
  var before = p.querySelector(":scope > .problem-hint-row");
  if (!before) return;
  tryEach(
    p,
    ":scope > .problem-body > .fs-pic-problem, :scope > .problem-body > details.hw-dist-guide",
    function (el) {
      if (el.tagName === "DETAILS") {
        el.open = false;
        el.setAttribute("data-try-folded", "");
      }
      p.insertBefore(el, before);
    },
  );
}
/* One line for the grown-up above Check, and a worded way to the lesson under it. */
function tryAdd(p) {
  tryEach(document, ".hw-try-adult, .hw-try-back", function (el) {
    el.remove();
  });
  var check = p.querySelector(":scope > .problem-check-row");
  if (!check || (window.hwPracticeDone && window.hwPracticeDone(p))) return;
  var adult = document.createElement("p");
  adult.className = "hw-try-adult";
  adult.innerHTML = tryBi(
    "Grown-up: before Check, ask “How do you know?”",
    "Adulto: antes de revisar, pregunte «¿Cómo lo sabes?».",
  );
  p.insertBefore(adult, check);
  var back = document.createElement("button");
  back.type = "button";
  back.className = "hw-try-back";
  /* The Learning Lab shell already answers data-lab="start" wherever it is. */
  back.setAttribute("data-lab", "start");
  back.innerHTML = tryBi("Start the lesson", "Empezar la lección");
  p.insertBefore(back, check.nextSibling);
}
function tryAlign(p) {
  var bar = document.querySelector(".homework-tab-chrome");
  var top = p.getBoundingClientRect().top + window.pageYOffset - (bar ? bar.offsetHeight : 0) - 8;
  window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
}
/* Focus lands on the question, named with its number, so a screen reader says where it is. */
function tryFocus(p) {
  var stem = p.querySelector(".problem-stem");
  if (!stem) return;
  if (!stem.id) stem.id = "hw_try_stem";
  stem.setAttribute("tabindex", "-1");
  stem.setAttribute("role", "group");
  stem.setAttribute("aria-labelledby", "fp_step_indicator " + stem.id);
  stem.focus({ preventScroll: true });
}
function tryLand() {
  TRY.landing = true;
  tryOpenPractice();
  tryForgetOnLeave();
  var p = tryNext();
  if (!p) {
    TRY.landing = false;
    return;
  }
  TRY.problem = p;
  tryShow(p);
  tryTidy(p);
  tryAdd(p);
  window.requestAnimationFrame(function () {
    if (!TRY.moved) {
      tryAlign(p);
      tryFocus(p);
    }
    TRY.landing = false;
  });
}
/* Pictures and other blocks keep arriving for a moment. Tidy them as they come, and keep the question in place until
   the family does something. */
function tryFollow() {
  var settle = function () {
    var p = TRY.problem;
    if (!p) return;
    tryTidy(p);
    if (!TRY.moved && !TRY.landing) tryAlign(p);
  };
  var panel = document.getElementById("hw_panel_check") || document.body;
  new MutationObserver(settle).observe(panel, { childList: true, subtree: true });
  if (window.ResizeObserver) new ResizeObserver(settle).observe(document.body);
}
function tryMoved(e) {
  /* A tap on the still-blank page is impatience, not a family choosing where to look. */
  if (TRY.landing || !document.documentElement.hasAttribute("data-hw-lab-release")) return;
  if (
    e.type === "focusin" &&
    TRY.problem &&
    e.target === TRY.problem.querySelector(".problem-stem")
  )
    return;
  TRY.moved = true;
}
function tryBoot() {
  if (!/[?&]start=problem(&|$)/.test(window.location.search) || window.hwTryEarly) return;
  document.documentElement.setAttribute("data-try-first", "");
  ["pointerdown", "touchstart", "wheel", "keydown", "click", "change", "focusin"].forEach(
    function (type) {
      window.addEventListener(type, tryMoved, { capture: true, passive: true });
    },
  );
  /* A folded picture still prints, and closes again afterwards. */
  window.addEventListener("beforeprint", function () {
    tryEach(document, "details[data-try-folded]:not([open])", function (d) {
      d.setAttribute("data-try-print", "");
      d.open = true;
    });
  });
  window.addEventListener("afterprint", function () {
    tryEach(document, "details[data-try-print]", function (d) {
      d.removeAttribute("data-try-print");
      d.open = false;
    });
  });
  if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
  var again = function () {
    if (!TRY.moved) tryLand();
  };
  if (document.readyState === "complete") {
    tryLand();
    tryFollow();
    return;
  }
  /* A slow connection shows the page well before "load", so land as soon as the page's own set-up (which restores
     solved problems) has run, and settle again on load if the family has not done anything. */
  document.addEventListener("DOMContentLoaded", function () {
    window.setTimeout(function () {
      again();
      tryFollow();
    }, 0);
  });
  window.addEventListener("load", again);
}
tryBoot();
