/* One Skill Review question: the adventure's widget and checker, hints, a worked
   example and feedback. Used by ui.js. */
(function (root) {
  "use strict";
  const RX = root.RX;
  const doc = root.document;
  const R = RX.Review;
  const esc = RX.esc;

  const plain = (html) => {
    const t = doc.createElement("div");
    t.innerHTML = html;
    return t.textContent;
  };
  const button = (label, action, extra = "", kind = "btn-ghost") =>
    `<button type="button" class="btn ${kind}" data-do="${action}" ${extra}>${label}</button>`;
  // ---------- One question ----------
  /**
   * opts: { tag, n, total, hard, feedback, showHint, help, done({correct,tries,hinted,sawExample,q}) }
   * feedback false: one try, nothing is revealed.
   */
  function ask({ host, view, home }, item, opts) {
    const q = RX.G.make(
      item.key,
      RX.R.make(item.seed),
      opts.hard ? { hard: true } : {},
    );
    const worked = opts.help ? R.example(item.key, item.seed, opts.hard) : null;
    let tries = 0;
    let shown = 0;
    let sawExample = Boolean(opts.sawExample);
    const sheet =
      q.reference && RX.REFERENCE_SHEET
        ? `<details class="sr-ideas"><summary>Reference sheet</summary>${RX.REFERENCE_SHEET}</details>`
        : "";
    const helpButtons = opts.help
      ? `${button("Give me a hint", "hint")}${worked ? button("Show a worked example", "example") : ""}`
      : "";
    view(
      `<div class="q-card"><div class="q-head"><span class="q-skill">${opts.tag}</span><span class="q-num">Question ${opts.n} of ${opts.total}</span></div>
      <h1 class="q-title" tabindex="-1" data-focus>${esc(q.title)}</h1><div class="q-prompt">${q.prompt}</div>${sheet}${opts.note || ""}
      <div class="sr-help" aria-live="polite"></div><div class="q-body"></div>
      <div class="q-actions"><div class="q-actions-left">${button("Read it to me", "say")}${helpButtons}</div>${button("Check", "submit", "", "btn-primary")}</div>
      <div class="q-feedback" aria-live="polite" hidden></div></div>`,
      {
        home,
        say: () => RX.UI.speak(plain(R.speechHtml(q.prompt))),
        hint: () => hint(),
        example: () => example(),
        submit: () => submit(),
        next: () =>
          opts.done({ correct: last, tries, hinted: shown > 0, sawExample, q }),
      },
    );
    const help = host.querySelector(".sr-help");
    const widget = RX.Widgets[q.type](host.querySelector(".q-body"), q, {
      submit,
    });
    let last = false;
    if (opts.showHint) hint();

    function hint() {
      if (shown >= q.hints.length) return;
      const es =
        shown === 0 && q.hintEs
          ? `<details><summary>Español (draft)</summary><p lang="es">${q.hintEs}</p></details>`
          : "";
      help.insertAdjacentHTML(
        "beforeend",
        `<div class="q-inline"><p><b>Hint ${shown + 1}.</b> ${q.hints[shown]}</p>${es}</div>`,
      );
      shown++;
    }
    function example() {
      if (help.querySelector(".worked")) return;
      sawExample = true;
      help.insertAdjacentHTML("beforeend", workedHtml(worked));
    }
    function submit() {
      const check = host.querySelector('[data-do="submit"]');
      if (!check || check.disabled) return;
      if (!widget.canSubmit())
        return RX.UI.toast("Finish answering before you check.", "warn");
      const answer = R.readMixed(widget.getAnswer());
      const res = RX.check(q, answer);
      tries++;
      last = res.correct;
      if (!opts.feedback) {
        widget.setDisabled(true);
        return opts.done({
          correct: res.correct,
          tries,
          hinted: false,
          sawExample: false,
          q,
        });
      }
      const final = res.correct || tries >= 2;
      widget.markResult({ ...res, final });
      // The widget fills in the number; some answers were asked for as a fraction.
      if (final && !res.correct && q.answerText)
        host.querySelector('.q-body input[type="text"]').value = q.answerText;
      const box = host.querySelector(".q-feedback");
      box.hidden = false;
      box.className = `q-feedback ${res.correct ? "is-ok" : final ? "is-final" : "is-retry"}`;
      if (res.correct)
        box.innerHTML = `<p><b>Correct.</b> ${(q.feedback.correct || "").replace(/^\s*Correct[.!]\s*/, "")}</p>`;
      else {
        let why;
        try {
          why =
            typeof q.feedback.wrong === "function"
              ? q.feedback.wrong(answer, res.detail || {})
              : q.feedback.wrong;
        } catch (e) {
          why = "";
        }
        box.innerHTML = `<p><b>Not yet.</b> ${why || q.hints[0] || ""}</p>${final ? `<div class="worked"><span class="worked-k">How this one works</span><div class="worked-s">${q.solution}</div></div>` : "<p>Try once more.</p>"}`;
        if (!final && opts.hintOnMiss && !shown) hint();
      }
      if (!final) return;
      widget.setDisabled(true);
      check.disabled = true;
      box.insertAdjacentHTML(
        "beforeend",
        button("Next", "next", "", "btn-primary"),
      );
      box.querySelector('[data-do="next"]').focus();
    }
  }

  const workedHtml = (ex) =>
    `<div class="worked"><span class="worked-k">Worked example · different numbers</span><div class="worked-q">${ex.prompt}</div>${ex.work || ""}<div class="worked-s">${ex.solution}</div></div>`;

  Object.assign(R, { ask, button, workedHtml });
})(typeof window !== "undefined" ? window : globalThis);
