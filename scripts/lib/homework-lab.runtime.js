/* Family homework, Learning Lab shell: page runtime (bundled by scripts/lib/homework-lab.mjs).
   It adds no problem and no answer. Each stage panel (#hw_panel_<id>) already holds its blocks in order; this shows them
   one step card at a time with "Step n of N", a progress bar and Back / Continue, and turns the stage's optional
   celebration (certificate, photo, sign-off and badges) into the final card. Nothing is moved or cloned, so answer
   checking, hints, saved progress and print work as before. Plain ES5 like the rest of the page. */
var STEPPED = { connect: 1, explore: 1, done: 1 };
var SKIP = /(^|\s)(hw-listen-bar|fp-head|tab-flow-nav|hw-lab-progress|hw-lab-nav)(\s|$)/;
var BACK = /(^|\s)(fp-understand-cta|fp-optional)(\s|$)/;
var S = { order: [], step: {}, shown: null, enter: null };
var KEY = "ewl_lab_steps_" + (window.LESSON_ID || location.pathname);

function lsGet() {
  try {
    return JSON.parse(window.localStorage.getItem(KEY)) || {};
  } catch (_e) {
    return {};
  }
}
function lsSet() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(S.step));
  } catch (_e) {}
}
function bi(en, es) {
  return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + "</span>";
}
function reducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
function tabLabel(id) {
  var b = document.getElementById("hw_tab_" + id);
  var en = b && b.querySelector(".tab-en"),
    es = b && b.querySelector(".tab-es");
  return { en: en ? en.textContent.trim() : id, es: es ? es.textContent.trim() : id };
}

/* A block is a direct child of the panel with something to see. Empty mounts (filled later by another script) are
   skipped now and picked up the next time the stage is shown. */
function hasContent(n) {
  if (
    n.hidden ||
    /^(SCRIPT|NOSCRIPT)$/.test(n.tagName) ||
    n.tagName === "STYLE" ||
    n.tagName === "TEMPLATE"
  )
    return false;
  if (SKIP.test(n.className || "")) return false;
  return Boolean(
    n.textContent.replace(/\s+/g, "") || n.querySelector("svg, canvas, img, input, button"),
  );
}
function celebrateBlock(n) {
  return n.tagName === "DETAILS" && /(^|\s)fp-celebrate(\s|$)/.test(n.className);
}
function groups(panel) {
  var out = [];
  var carry = [];
  Array.prototype.forEach.call(panel.children, function (n) {
    if (!hasContent(n)) return;
    if (celebrateBlock(n)) {
      out.push({ els: carry.concat([n]), celebrate: true });
      carry = [];
      return;
    }
    if (
      out.length &&
      !carry.length &&
      (n.tagName === "BUTTON" || BACK.test(n.className || "")) &&
      !out[out.length - 1].celebrate
    ) {
      out[out.length - 1].els.push(n);
      return;
    }
    if (/(^|\s)family-plain-start(\s|$)/.test(n.className || "")) {
      carry.push(n);
      return;
    }
    out.push({ els: carry.concat([n]) });
    carry = [];
  });
  if (carry.length) out.push({ els: carry });
  return out;
}

function ensureChrome(panel) {
  if (!panel.querySelector(":scope > .hw-lab-progress")) {
    var prog = document.createElement("div");
    prog.className = "hw-lab-progress";
    prog.innerHTML =
      '<span class="hw-lab-progress__label" role="status" aria-live="polite"></span><div class="hw-lab-progress__bar" aria-hidden="true"><i></i></div>';
    var head =
      panel.querySelector(":scope > .fp-head") || panel.querySelector(":scope > .hw-listen-bar");
    panel.insertBefore(prog, head ? head.nextSibling : panel.firstChild);
  }
  if (!panel.querySelector(":scope > .hw-lab-nav")) {
    var nav = document.createElement("nav");
    nav.className = "hw-lab-nav";
    /* Units 1 and 10 are held. */
    if (/^(1|10)$/.test(document.documentElement.getAttribute("data-unit") || ""))
      nav.setAttribute("aria-label", "Steps");
    else {
      nav.setAttribute("data-aria-en", "Steps");
      nav.setAttribute("data-aria-es", "Pasos");
      nav.setAttribute(
        "aria-label",
        document.body.classList.contains("lang-mode-es") ? "Pasos" : "Steps",
      );
    }
    nav.innerHTML =
      '<button type="button" class="hw-lab-btn" data-lab="back">' +
      bi("Back", "Atrás") +
      "</button>" +
      '<button type="button" class="hw-lab-btn hw-lab-btn--go" data-lab="next"></button>';
    panel.appendChild(nav);
  }
}
function celebrateCard(d) {
  if (d.hasAttribute("data-lab-celebrate")) return;
  d.setAttribute("data-lab-celebrate", "");
  d.open = true;
  var t = document.createElement("h3");
  t.className = "hw-lab-celebrate-title";
  t.innerHTML = bi("Celebrate", "Celebra");
  var summary = d.querySelector(":scope > summary");
  d.insertBefore(t, summary ? summary.nextSibling : d.firstChild);
}

function render(panel, focus) {
  var id = panel.id.replace("hw_panel_", "");
  var i = S.order.indexOf(id);
  if (i < 0) return;
  headListen(panel);
  if (id === "check") arrangePractice(panel);
  ensureChrome(panel);
  var g = STEPPED[id] ? groups(panel) : [];
  var n = g.length;
  var at = S.step[id] || 0;
  if (S.enter === "last") at = n - 1;
  S.enter = null;
  at = Math.max(0, Math.min(at, n - 1));
  S.step[id] = at;
  Array.prototype.forEach.call(
    panel.querySelectorAll(":scope > [data-lab-off], :scope > [data-lab-step]"),
    function (el) {
      el.removeAttribute("data-lab-off");
      el.removeAttribute("data-lab-step");
    },
  );
  g.forEach(function (grp, k) {
    grp.els.forEach(function (el) {
      if (k !== at) el.setAttribute("data-lab-off", "");
      else if (el.tagName !== "BUTTON") el.setAttribute("data-lab-step", "");
      if (grp.celebrate && celebrateBlock(el)) celebrateCard(el);
    });
  });
  var kicker = panel.querySelector(".fp-head .fp-kicker");
  if (kicker)
    kicker.innerHTML = bi(
      "Stage " + (i + 1) + " of " + S.order.length,
      "Etapa " + (i + 1) + " de " + S.order.length,
    );
  var prog = panel.querySelector(":scope > .hw-lab-progress");
  prog.hidden = n < 2;
  if (n > 1) {
    prog.querySelector(".hw-lab-progress__label").innerHTML = bi(
      "Step " + (at + 1) + " of " + n,
      "Paso " + (at + 1) + " de " + n,
    );
    prog.querySelector("i").style.width = ((at + 1) / n) * 100 + "%";
  }
  var nav = panel.querySelector(":scope > .hw-lab-nav");
  var lastStep = n < 2 || at === n - 1;
  var next = S.order[i + 1];
  nav.querySelector('[data-lab="back"]').hidden = i === 0 && at === 0;
  var go = nav.querySelector('[data-lab="next"]');
  go.hidden = lastStep && !next;
  if (!lastStep) go.innerHTML = bi("Continue", "Continuar");
  else if (next) {
    var l = tabLabel(next);
    go.innerHTML = bi("Continue to " + l.en, "Continuar a " + l.es);
  }
  lsSet();
  if (focus) {
    /* A step that is one folded example opens on arrival; the family already asked for it by pressing Continue. */
    if (n && g[at].els.length === 1 && g[at].els[0].tagName === "DETAILS") g[at].els[0].open = true;
    panel.setAttribute("tabindex", "-1");
    panel.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
    panel.focus({ preventScroll: true });
  }
}

function visiblePanel() {
  for (var k = 0; k < S.order.length; k++) {
    var p = document.getElementById("hw_panel_" + S.order[k]);
    if (p && !p.hidden) return p;
  }
  return null;
}
function openStage(id) {
  var b = document.getElementById("hw_tab_" + id);
  if (typeof window.switchHomeworkTab === "function") window.switchHomeworkTab(id);
  else if (b) b.click();
}
function move(panel, dir) {
  var id = panel.id.replace("hw_panel_", "");
  var i = S.order.indexOf(id);
  var n = STEPPED[id] ? groups(panel).length : 1;
  var at = S.step[id] || 0;
  if (dir > 0 && at < n - 1) {
    S.step[id] = at + 1;
    return render(panel, true);
  }
  if (dir < 0 && at > 0) {
    S.step[id] = at - 1;
    return render(panel, true);
  }
  var to = S.order[i + dir];
  if (!to) return;
  if (dir > 0) S.step[to] = 0;
  else S.enter = "last";
  openStage(to);
  var p = document.getElementById("hw_panel_" + to);
  if (p && !p.hidden) render(p, true);
}

/* The Learning Lab opens on a short header and the stage bar. The story problem becomes Discover's first card, the
   time chooser moves into Practice (where it decides how many problems show), and the Studio Buddy, weekly sheet,
   Explore menu and print button fold into one "More for families" row under the stages. Nodes are moved, never cloned, so every id and handler stays the same. */
/* Practice reads time, levels, problem, then the other ways to practise. Inside a problem the question and its answers
   come first; the hint ladder joins the workspace and the answer key under the Check button. */
function placeAfter(n, ref) {
  if (n && ref && ref.nextElementSibling !== n) ref.parentNode.insertBefore(n, ref.nextSibling);
  return n || ref;
}
function arrangePractice(panel) {
  var child = function (sel) {
    return panel.querySelector(":scope > " + sel);
  };
  placeAfter(child(".hw-levelstrip"), child(".hw-mission-start"));
  placeAfter(child(".fma-agency-bar"), child(".fp-problem-dock"));
  Array.prototype.forEach.call(panel.querySelectorAll(".problem-section"), function (p) {
    var check = p.querySelector(":scope > .problem-check-row");
    if (!check) return;
    var hint = placeAfter(p.querySelector(":scope > .problem-hint-row"), check);
    placeAfter(p.querySelector(":scope > .hw-workspace-toggle"), hint);
  });
}
/* "Read this stop aloud" sits beside the stage title instead of on a line of its own. */
function headListen(panel) {
  var bar = panel.querySelector(":scope > .hw-listen-bar");
  var head = panel.querySelector(".fp-head");
  if (bar && head) head.appendChild(bar);
}
function arrange() {
  var hero = document.querySelector(".hw-hero");
  var shell = document.querySelector(".homework-tabs-shell");
  if (!hero || !shell) return;
  var connect = document.getElementById("hw_panel_" + S.order[0]);
  var practice = document.getElementById("hw_panel_check");
  var hook = hero.querySelector(".fm-hook");
  if (hook && connect) {
    var head = connect.querySelector(":scope > .fp-head");
    connect.insertBefore(hook, head ? head.nextSibling : connect.firstChild);
  }
  var action = hero.querySelector(".hw-mission-start");
  if (action && practice) {
    var phead = practice.querySelector(":scope > .fp-head");
    practice.insertBefore(action, phead ? phead.nextSibling : practice.firstChild);
  }
  /* The animated explainer follows the story problem; it used to sit above the stage's own heading. */
  var slot = connect && connect.querySelector(":scope > [data-cf-slot]");
  if (slot) {
    var before = hook || connect.querySelector(":scope > .fp-head");
    connect.insertBefore(slot, before ? before.nextSibling : connect.firstChild);
  }
  var extras = document.createElement("details");
  extras.className = "hw-lab-extras";
  extras.innerHTML =
    '<summary><h2 class="hw-lab-extras__title" id="hw_lab_extras_title">' +
    bi("More for families", "Más para familias") +
    '</h2></summary><div class="hw-lab-extras__body"><div class="hw-lab-extras__row"></div></div>';
  var body = extras.querySelector(".hw-lab-extras__body");
  var row = extras.querySelector(".hw-lab-extras__row");
  var buddy = hero.querySelector(".hw-v4-card");
  if (buddy) body.insertBefore(buddy, row);
  [
    hero.querySelector(".hw-weekly-sheet"),
    shell.querySelector(".hw-fun-zone"),
    document.querySelector(".fm-print-cta"),
  ].forEach(function (n) {
    if (n) row.appendChild(n);
  });
  if (buddy || row.children.length) shell.parentNode.insertBefore(extras, shell.nextSibling);
  var copy = hero.querySelector(".fm-hero__copy");
  if (copy && !copy.querySelector(".hw-lab-start")) {
    var go = document.createElement("div");
    go.className = "hw-lab-start";
    /* Units 1 and 10 keep the longer note until Joel asks for a change there. */
    var full = /^(1|10)$/.test(document.documentElement.getAttribute("data-unit") || "");
    go.innerHTML =
      '<button type="button" class="hw-lab-btn hw-lab-btn--start" data-lab="start">' +
      bi("Start the lesson", "Empezar la lección") +
      "</button>" +
      '<button type="button" class="hw-lab-btn hw-lab-btn--go" data-act="startFamilyPath">' +
      bi("Quick practice", "Práctica rápida") +
      "</button>" +
      '<p class="hw-lab-done">' +
      bi(
        (full ? "Done when your child has tried the practice problems. " : "") +
          "Your job: listen and ask “How do you know?” Don’t give the answer.",
        (full ? "Listo cuando su hijo(a) haya intentado los problemas de práctica. " : "") +
          "Su papel: escuchar y preguntar «¿Cómo lo sabes?». No dé la respuesta.",
      ) +
      "</p>";
    copy.appendChild(go);
  }
}
function startLesson() {
  var first = S.order[0];
  S.step[first] = 0;
  openStage(first);
  var p = document.getElementById("hw_panel_" + first);
  if (p) render(p, true);
}

function onClick(e) {
  if (e.target && e.target.closest && e.target.closest('[data-lab="start"]')) return startLesson();
  var b = e.target && e.target.closest && e.target.closest(".hw-lab-nav [data-lab]");
  if (!b) return;
  var panel = b.closest('[id^="hw_panel_"]');
  if (panel) move(panel, b.getAttribute("data-lab") === "next" ? 1 : -1);
}

/* The page head holds the body unpainted until the layout is on; lift that hold when there is nothing to build. */
function release() {
  var lift = function () {
    window.requestAnimationFrame(function () {
      document.documentElement.setAttribute("data-hw-lab-release", "1");
    });
  };
  if (document.readyState === "complete") lift();
  else window.addEventListener("load", lift);
}

function start() {
  var bar = document.querySelector(".homework-tab-bar");
  var panels = document.getElementById("hw_tab_panels");
  if (!bar || !panels) return release();
  S.order = Array.prototype.map.call(
    bar.querySelectorAll(".homework-tab-btn[data-tab]"),
    function (b) {
      return b.getAttribute("data-tab");
    },
  );
  if (!S.order.length) return release();
  S.step = lsGet();
  arrange();
  S.order.forEach(function (id) {
    var p = document.getElementById("hw_panel_" + id);
    if (p) render(p, false);
  });
  document.addEventListener("click", onClick);
  new MutationObserver(function () {
    var p = visiblePanel();
    if (p && p !== S.shown) {
      S.shown = p;
      render(p, false);
    }
  }).observe(panels, { attributes: true, attributeFilter: ["hidden"], subtree: true });
  /* Some blocks (word bridge, replay, explain studio) are filled in by other scripts after load. Re-draw the stage
     when its direct children change; render() only adds nodes the first time, so this settles at once. */
  S.order.forEach(function (id) {
    var p = document.getElementById("hw_panel_" + id);
    if (!p) return;
    var queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(function () {
        queued = false;
        render(p, false);
      });
    }).observe(p, { childList: true });
    /* A block that arrives empty and is filled in place changes only itself, so watch those until they have content. */
    if (STEPPED[id])
      Array.prototype.forEach.call(p.children, function (n) {
        if (n.tagName !== "SECTION" && n.tagName !== "DIV") return;
        if (SKIP.test(n.className || "") || hasContent(n)) return;
        var filled = new MutationObserver(function () {
          if (!hasContent(n)) return;
          filled.disconnect();
          render(p, false);
        });
        filled.observe(n, { childList: true, attributes: true, attributeFilter: ["hidden"] });
      });
  });
  S.shown = visiblePanel();
  document.documentElement.setAttribute("data-hw-lab", "on");
  release();
  window.EWLLab = {
    step: function (id) {
      return S.step[id] || 0;
    },
    total: function (id) {
      var p = document.getElementById("hw_panel_" + id);
      return p && STEPPED[id] ? groups(p).length : 1;
    },
    next: function () {
      var p = visiblePanel();
      if (p) move(p, 1);
    },
    back: function () {
      var p = visiblePanel();
      if (p) move(p, -1);
    },
  };
}

/* Start as soon as the DOM is ready, before the first paint, so the step cards never appear as a late restyle of a page
   the family has already seen (that was a layout shift near 0.9 on every page). Blocks other scripts add later are
   picked up by the observers in start(). */
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
else start();
