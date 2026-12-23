/* Skill Review screens for a unit review page. Uses the adventure's own question
   widgets and checkers; it never writes to the adventure's saved game. */
(function (root) {
  "use strict";
  const RX = root.RX;
  const doc = root.document;
  const R = RX.Review;
  const esc = RX.esc;
  const HASH = "#skill-review";
  const BAR_SCREENS = ["title", "map", "results", "complete"];
  let unit, lessons, cat, store, host, bar;

  const info = (id) => lessons.find((l) => l.id === id);
  const ids = () => lessons.map((l) => l.id).filter((id) => cat[id]);
  const newSeed = () => 1 + Math.floor(Math.random() * 2147483000);
  const persist = () => R.save(root.localStorage, unit, store);
  const { button, workedHtml, today } = R;
  // `path` is a suggested pathway for this one run; it does not change the student's choice.
  const practiceButton = (id, label, kind = "btn-primary", path = "") =>
    button(
      label || `Practice Lesson ${id}`,
      "practice",
      `data-lesson="${id}" data-path="${path}"`,
      kind,
    );
  const recommendedButton = (row) =>
    row.status === "ok"
      ? practiceButton(row.lesson, "", "btn-ghost")
      : practiceButton(
          row.lesson,
          `Practice ${row.lesson} with ${R.pathway(row.pathway).label}`,
          "btn-primary",
          row.pathway,
        );
  const longDate = (iso) => {
    const [y, m, d] = String(iso).split("-").map(Number);
    return y && m && d
      ? new Date(y, m - 1, d).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
        })
      : "";
  };

  // Paint one view, wire its [data-do] buttons and move focus to its heading.
  function view(html, actions = {}) {
    host.innerHTML = `<div class="sr-top">${button("Back to the adventure", "close")}${actions.home ? button("All skills", "home") : ""}</div>${html}`;
    const all = {
      close,
      home,
      practice: (el) => practice(el.dataset.lesson, el.dataset.path),
      ...actions,
    };
    host.onclick = (e) => {
      const el = e.target.closest("[data-do]");
      if (el && typeof all[el.dataset.do] === "function")
        all[el.dataset.do](el);
    };
    const heading = host.querySelector("[data-focus]");
    if (heading) heading.focus({ preventScroll: true });
    root.scrollTo(0, 0);
  }

  function links(l) {
    const list = [
      [l.links.path, "Lesson steps"],
      [l.links.studio, "Math Studio: common mistakes"],
      [l.links.help, "Step-by-step help"],
      [l.links.lab, "Learning lab"],
      [l.links.practice, "More practice"],
      [l.links.extra, "Extra help"],
    ].filter(([href]) => href);
    return `<p class="sr-links">${list.map(([href, text]) => `<a href="${esc(href)}">${text}<span class="sr-hide"> for Lesson ${l.id}</span></a>`).join("")}</p>`;
  }

  function keyIdeas(id, open) {
    const words = (RX.VOCAB || []).filter((v) =>
      (v.lessons || []).includes(id),
    );
    if (!words.length) return "";
    return `<details class="sr-ideas" ${open ? "open" : ""}><summary>Key ideas for this lesson</summary><div class="sr-key">${words
      .map(
        (v) =>
          `<article><h3>${esc(v.term)}</h3><p>${v.def}</p>${open && v.es ? `<p class="muted" lang="es">ES (draft): ${esc(v.es)}</p>` : ""}${v.visual ? `<div class="sr-viz">${v.visual()}</div>` : ""}</article>`,
      )
      .join("")}</div></details>`;
  }

  function practiceLine({ total, firstTry, onOwn }) {
    const first = `${firstTry} of ${total} right on the first try`;
    if (!firstTry) return `${first}.`;
    if (!onOwn) return `${first}, all with a hint or example.`;
    return onOwn === firstTry
      ? `${first}, with no hint or example.`
      : `${first}. ${onOwn} of those had no hint or example.`;
  }

  // ---------- Home ----------
  function statusLine(row) {
    const done = store.practice[row.lesson];
    const parts = [];
    if (store.check) parts.push(row.reason);
    if (done) parts.push(`Last practice: ${practiceLine(done)}`);
    return parts.join(" ");
  }

  function nextPanel(rec) {
    if (!store.check) return "";
    const items = rec.next.map(
      (x) =>
        `<li><b>Lesson ${x.lesson}: ${esc(info(x.lesson).title)}.</b> ${x.reason} ${recommendedButton(x)}</li>`,
    );
    const body = items.length
      ? `<ol class="sr-next">${items.join("")}</ol>`
      : "<p>You got every first question in the quick check. It did not ask about every lesson, so try the mixed questions on your own, or choose Advanced Challenge.</p>";
    return `<section class="sr-card"><h2>What to practice next</h2><p class="muted">Based on your quick check on ${longDate(store.check.at)}.</p>${body}</section>`;
  }

  function lessonCard(row) {
    const l = info(row.lesson);
    const status = statusLine(row);
    return `<li class="sr-lesson"><h3>Lesson ${l.id}: ${esc(l.title)}</h3><p>${esc(l.canDo)}</p>${status ? `<p class="sr-status">${status}</p>` : ""}${cat[l.id] ? practiceButton(l.id) : ""}${links(l)}</li>`;
  }

  function home() {
    const rec = R.recommend(ids(), store.check && store.check.results);
    const checkSize = R.groups(ids(), 8).length;
    const last = store.rehearsal
      ? `<p>On your own, ${longDate(store.rehearsal.at)}: <b>${store.rehearsal.right} of ${store.rehearsal.total}</b> right on the first try, with no hints.</p>`
      : "";
    const mine = store.reflection
      ? `<p>Your note: “${esc(store.reflection.note || "No note")}” (${esc(store.reflection.feel)})</p>`
      : "";
    view(
      `<section class="sr-card"><p class="eyebrow">Unit ${unit} · Skill review</p><h1 tabindex="-1" data-focus>Review one skill at a time</h1>
      <p>Not sure where to start? Take the quick check. It asks one question each from up to 8 lessons, plus one more if you miss.</p>
      <fieldset class="sr-paths"><legend>How much help do you want?</legend>${R.PATHWAYS.map(
        (p) =>
          `<label class="sr-path"><input type="radio" name="sr-path" value="${p.id}" ${p.id === store.pathway ? "checked" : ""}> <span><b>${p.label}</b><br>${p.desc}</span></label>`,
      ).join("")}</fieldset>
      <div class="sr-actions">${button(`Quick check (${checkSize} skills)`, "check", "", "btn-primary")}${button("Mixed questions on your own", "rehearse")}</div></section>
      ${nextPanel(rec)}
      <section class="sr-card"><h2>All lessons in Unit ${unit}</h2><ol class="sr-lessons">${rec.rows.map(lessonCard).join("")}</ol></section>
      <section class="sr-card"><h2>Your review so far</h2>${last || "<p>No mixed questions yet.</p>"}${mine}<p class="muted">Saved on this device only. Finishing a set does not mean the skill is learned for good.</p>${button("Clear my review", "clear")}</section>`,
      {
        check,
        rehearse,
        clear: async () => {
          if (
            !(await RX.UI.confirm(
              "Clear your review?",
              "<p>This removes your review results and note from this device. Your adventure progress stays.</p>",
              "Clear",
            ))
          )
            return;
          R.clear(root.localStorage, unit);
          loadStore();
          home();
        },
      },
    );
    host.querySelectorAll('input[name="sr-path"]').forEach((inp) =>
      inp.addEventListener("change", () => {
        store.pathway = inp.value;
        persist();
      }),
    );
  }

  // ---------- Guided practice ----------
  function practice(id, pathId) {
    const l = info(id);
    if (!l || !cat[id]) return home();
    const path = R.pathway(pathId || store.pathway);
    const items = R.practiceItems(cat[id], newSeed(), path.hard);
    let i = 0;
    let own = 0;
    let firstTry = 0;
    let stuck = 0;
    let shownFirst = null;
    if (path.id === "support") {
      // Lead with a problem that has a worked example with different numbers.
      const at = items.findIndex((x) => R.example(x.key, x.seed, false));
      if (at > 0) items.unshift(items.splice(at, 1)[0]);
      shownFirst = R.example(items[0].key, items[0].seed, false);
    }
    const run = (sawExample) => {
      const note =
        stuck >= 2
          ? `<p class="sr-note">These are still tricky. <a href="${esc(l.links.help)}">Open the step-by-step help for Lesson ${id}</a>, check the <a href="${esc(l.links.studio)}">common mistakes in Math Studio</a>, or ask your teacher.</p>`
          : "";
      R.ask({ host, view, home }, items[i], {
        tag: `Guided practice · Lesson ${id}`,
        n: i + 1,
        total: items.length,
        hard: path.hard,
        feedback: true,
        help: true,
        hintOnMiss: path.id !== "challenge",
        showHint: R.hintFirst(path.id, i, stuck),
        sawExample,
        note,
        done: (result) => {
          if (result.correct && result.tries === 1) firstTry++;
          if (R.onOwn(result)) own++;
          stuck = result.correct ? 0 : stuck + 1;
          i++;
          if (i < items.length) return run(false);
          const score = { total: items.length, firstTry, onOwn: own };
          store.practice[id] = { ...score, at: today() };
          persist();
          finishPractice(l, score, path.id);
        },
      });
    };
    view(
      `<section class="sr-card"><p class="eyebrow">Guided practice · ${path.label}</p><h1 tabindex="-1" data-focus>Lesson ${id}: ${esc(l.title)}</h1><p>${esc(l.canDo)}</p>
      ${keyIdeas(id, path.id === "support")}${shownFirst ? workedHtml(shownFirst) : ""}<p>${items.length} questions. ${path.id === "support" ? "Try the last one without a hint first." : "You can ask for a hint."}</p>${button("Start", "start", "", "btn-primary")}${links(l)}</section>`,
      // The first question after a worked example is practice with help, not on your own.
      { home, start: () => run(Boolean(shownFirst)) },
    );
  }

  function finishPractice(l, score, pathId) {
    const { total, firstTry, onOwn } = score;
    view(
      `<section class="sr-card"><h1 tabindex="-1" data-focus>Practice finished</h1><p>${practiceLine(score)}</p>
      <p>${onOwn === total ? "Next, check that it still works on another day or in the mixed questions." : firstTry === total ? "Now try it without hints: take the mixed questions." : "Try three more questions on this skill."}</p>
      <div class="sr-actions">${practiceButton(l.id, "Three more questions", "btn-primary", pathId)}${button("Mixed questions on your own", "rehearse")}</div>${links(l)}</section>${reflection()}`,
      { home, rehearse, reflect },
    );
  }

  // ---------- Quick check ----------
  function check() {
    const plan = R.checkPlan(ids(), cat, newSeed());
    const results = [];
    const run = (i) => {
      if (i >= plan.length) {
        store.check = { at: today(), results };
        persist();
        return finishCheck();
      }
      const e = plan[i];
      const one = (item, note, done) =>
        R.ask({ host, view, home }, item, {
          tag: `Quick check · skill ${i + 1} of ${plan.length}`,
          n: i + 1,
          total: plan.length,
          hard: false,
          feedback: false,
          note,
          done,
        });
      one(
        { key: e.key, seed: e.seed },
        '<p class="muted">One try, no hints. This is not a grade.</p>',
        (first) => {
          if (first.correct) {
            results.push({ lesson: e.lesson, first: true, follow: null });
            return run(i + 1);
          }
          one(
            { key: e.followKey, seed: e.followSeed },
            '<p class="sr-note">Here is one more on the same skill.</p>',
            (second) => {
              results.push({
                lesson: e.lesson,
                first: false,
                follow: second.correct,
              });
              run(i + 1);
            },
          );
        },
      );
    };
    run(0);
  }

  function finishCheck() {
    const rec = R.recommend(ids(), store.check.results);
    const asked = rec.rows.filter((x) => x.status !== "unchecked");
    const skipped = rec.rows
      .filter((x) => x.status === "unchecked")
      .map((x) => x.lesson);
    view(
      `<section class="sr-card"><h1 tabindex="-1" data-focus>Quick check results</h1><ul class="sr-results">${asked
        .map(
          (x) =>
            `<li><b>Lesson ${x.lesson}: ${esc(info(x.lesson).title)}.</b> ${x.reason} ${recommendedButton(x)}</li>`,
        )
        .join(
          "",
        )}</ul>${skipped.length ? `<p>Not checked this time: Lessons ${skipped.join(", ")}.</p>` : ""}${button("See all skills", "home", "", "btn-primary")}</section>${reflection()}`,
      { home, reflect },
    );
  }

  // ---------- Independent rehearsal ----------
  function rehearse() {
    const weak = R.recommend(
      ids(),
      store.check && store.check.results,
    ).next.map((x) => x.lesson);
    const items = R.rehearsalPlan(ids(), cat, newSeed(), weak);
    const results = [];
    const run = (i) => {
      if (i >= items.length) return finishRehearsal(results);
      R.ask({ host, view, home }, items[i], {
        tag: "On your own · mixed skills",
        n: i + 1,
        total: items.length,
        hard: R.pathway(store.pathway).hard,
        feedback: false,
        note: '<p class="muted">No hints. You will see the answers at the end.</p>',
        done: (res) => {
          results.push({
            lesson: items[i].lesson,
            correct: res.correct,
            q: res.q,
          });
          run(i + 1);
        },
      });
    };
    run(0);
  }

  function finishRehearsal(results) {
    const right = results.filter((x) => x.correct).length;
    store.rehearsal = {
      at: today(),
      right,
      total: results.length,
      missed: [
        ...new Set(results.filter((x) => !x.correct).map((x) => x.lesson)),
      ],
    };
    persist();
    view(
      `<section class="sr-card"><h1 tabindex="-1" data-focus>Your mixed questions</h1><p><b>${right} of ${results.length}</b> right on the first try, with no hints.</p><ol class="sr-results">${results
        .map(
          (x) =>
            `<li><b>${x.correct ? "✓ Right" : "✗ Not yet"} · Lesson ${x.lesson}.</b><details><summary>Question and worked steps</summary><div class="q-prompt">${x.q.prompt}</div>${x.q.work || ""}<div class="worked-s">${x.q.solution}</div></details>${x.correct ? "" : practiceButton(x.lesson)}</li>`,
        )
        .join(
          "",
        )}</ol>${button("See all skills", "home", "", "btn-primary")}</section>${reflection()}`,
      { home, reflect },
    );
  }

  // ---------- Reflection ----------
  function reflection() {
    return `<section class="sr-card sr-reflect"><h2>Think about it</h2><fieldset class="sr-feel"><legend>How ready do you feel?</legend>${[
      "Not yet",
      "Getting there",
      "I can explain it",
    ]
      .map(
        (f) =>
          `<label><input type="radio" name="sr-feel" value="${f}"> ${f}</label>`,
      )
      .join(
        "",
      )}</fieldset><label for="sr-note">What was hardest? What will you do next? Do not type your name.</label><textarea id="sr-note" rows="3" maxlength="300"></textarea>${button("Save my note", "reflect")}<p role="status" class="sr-saved"></p></section>`;
  }
  function reflect() {
    const feel = host.querySelector('input[name="sr-feel"]:checked');
    const note = host.querySelector("#sr-note").value.trim();
    const status = host.querySelector(".sr-saved");
    if (!feel && !note) {
      status.textContent = "Choose how ready you feel, or write a note.";
      return;
    }
    store.reflection = {
      feel: feel ? feel.value : "no rating",
      note,
      at: today(),
    };
    status.textContent = persist()
      ? "Saved on this device."
      : "This browser could not save it.";
  }

  // ---------- Open and close ----------
  function loadStore() {
    store = R.load(root.localStorage, unit);
    if (!store.pathway)
      store.pathway = R.defaultPathway(root.localStorage, RX.UNIT.saveKey);
  }
  function syncBar() {
    const screen = doc.getElementById("screen").dataset.screen;
    bar.hidden = !host.hidden || !BAR_SCREENS.includes(screen);
  }
  function close() {
    root.history.replaceState(
      null,
      "",
      root.location.pathname + root.location.search,
    );
    route();
  }
  function route() {
    const hash = root.location.hash;
    const open = hash === HASH || hash.startsWith(`${HASH}/`);
    const wasOpen = !host.hidden;
    host.hidden = !open;
    doc.body.classList.toggle("sr-open", open);
    syncBar();
    if (!open) return;
    cat = cat || R.catalog(unit);
    loadStore();
    const lesson = hash.slice(HASH.length + 1);
    if (lesson) practice(lesson);
    else if (!wasOpen || !host.innerHTML) home();
  }

  function init() {
    unit = RX.UNIT.unit;
    lessons = (root.RX_REVIEW_LESSONS || {})[unit];
    if (!lessons) return;
    bar = doc.createElement("nav");
    bar.className = "sr-bar";
    bar.setAttribute("aria-label", "Skill review");
    bar.innerHTML = `<a class="btn btn-ghost" href="${HASH}">Skill review: practice by lesson</a>`;
    host = doc.createElement("main");
    host.id = "skill-review";
    host.className = "sr";
    host.hidden = true;
    const app = doc.getElementById("app");
    app.before(bar);
    app.after(host);
    new root.MutationObserver(syncBar).observe(doc.getElementById("screen"), {
      attributes: true,
      attributeFilter: ["data-screen"],
    });
    root.addEventListener("hashchange", route);
    // "Skip to content" points at the adventure; with the review open it must stay here.
    doc.addEventListener("click", (e) => {
      if (host.hidden || !e.target.closest?.('a[href="#screen"]')) return;
      e.preventDefault();
      host.tabIndex = -1;
      (host.querySelector("[data-focus]") || host).focus();
    });
    route();
  }
  // Runs after the adventure's own boot listener, which is registered earlier on the page.
  doc.addEventListener("DOMContentLoaded", init);
})(typeof window !== "undefined" ? window : globalThis);
