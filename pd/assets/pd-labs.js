/* AI for the Classroom · the hands-on pieces of the participant pages. Runs after pd-flow.js (window.PDX).
   Prompt wording comes from window.ACTIVITIES and the TEACH moves from window.TEACH_MOVES (activities.js),
   the same file the slides and handouts read. The Session 2 class table comes from window.S2DATA. */
(() => {
  "use strict";
  const P = window.PDX;
  if (!P) throw new Error("pd-labs.js needs pd-flow.js loaded first");
  const { state, changed, setField, say, toast, copy, copied, esc, $, $$ } = P;
  const ACTS = window.ACTIVITIES || [];
  const MOVES = window.TEACH_MOVES || [];
  const act = (id) => {
    const a = ACTS.find((x) => x.id === id);
    if (!a) throw new Error(`pd-labs.js: no activity ${id} in activities.js`);
    return a;
  };
  const note = (el, kind, html) => {
    el.hidden = false;
    el.className = `pdx-feedback is-${kind}`;
    el.innerHTML = html;
  };

  /* ---------- TEACH moves (Session 1, Task 1) ---------- */
  const DEFAULT_TEACH = ["T2", "T3", "T4"];
  const MAX_TEACH = 3;
  const chosen = () =>
    (Array.isArray(state.teach) && state.teach.length ? state.teach : DEFAULT_TEACH).filter((c) =>
      MOVES.some((m) => m.code === c),
    );
  const joinList = (xs) =>
    xs.length < 2
      ? xs.join("")
      : xs.length === 2
        ? `${xs[0]} and ${xs[1]}`
        : `${xs.slice(0, -1).join(", ")}, and ${xs[xs.length - 1]}`;
  const teachClause = () =>
    `students ${joinList(MOVES.filter((m) => chosen().includes(m.code)).map((m) => m.clause))}`;

  const picker = $("[data-teach-picker]");
  if (picker) {
    picker.innerHTML = MOVES.map(
      (m) =>
        `<button type="button" class="pdx-move" data-move="${esc(m.code)}" aria-pressed="false">` +
        `<span class="pdx-move-code">${esc(m.code)}</span><b>${esc(m.name)}</b><span class="pdx-move-do">Students ${esc(m.clause.replace(/ \(T\d\)$/, ""))}</span>` +
        `</button>`,
    ).join("");
    const hint = $("[data-teach-hint]");
    const l4 = document.createElement("details");
    l4.className = "pdx-more";
    l4.innerHTML = `<summary>What Level 4 looks like for your picks</summary><ul class="pdx-l4" data-l4></ul>`;
    (hint || picker).after(l4);
    const paint = () => {
      const on = chosen();
      $$("[data-move]", picker).forEach((b) =>
        b.setAttribute("aria-pressed", String(on.includes(b.dataset.move))),
      );
      if (hint) hint.textContent = `${on.length} of ${MAX_TEACH} picked: ${on.join(", ")}.`;
      $("[data-l4]", l4).innerHTML = MOVES.filter((m) => on.includes(m.code))
        .map((m) => `<li><b>${esc(m.code)} ${esc(m.name)}:</b> ${esc(m.l4)}</li>`)
        .join("");
    };
    picker.addEventListener("click", (e) => {
      const b = e.target.closest("[data-move]");
      if (!b) return;
      const on = chosen().slice();
      const code = b.dataset.move;
      const i = on.indexOf(code);
      if (i >= 0) {
        if (on.length === 1) {
          toast("Keep at least one TEACH move.", "warn");
          return;
        }
        on.splice(i, 1);
      } else {
        if (on.length >= MAX_TEACH) {
          toast(`Three is plenty. Tap one you picked to swap it out.`, "warn");
          return;
        }
        on.push(code);
      }
      state.teach = MOVES.map((m) => m.code).filter((c) => on.includes(c));
      changed();
      say(`TEACH moves: ${state.teach.join(", ")}.`);
    });
    P.onChange(paint);
    paint();
  }

  const checkList = $("[data-teach-check]");
  if (checkList) {
    const paint = () => {
      checkList.innerHTML = MOVES.filter((m) => chosen().includes(m.code))
        .map((m) => {
          const k = `tc-${m.code}`;
          return `<li><label><input type="checkbox" data-tc="${k}"${state.f[k] ? " checked" : ""} /><span><b>${esc(m.code)} ${esc(m.name)}:</b> I can point to the step where students ${esc(m.clause.replace(/ \(T\d\)$/, ""))}.</span></label></li>`;
        })
        .join("");
    };
    checkList.addEventListener("change", (e) => {
      const k = e.target.dataset.tc;
      if (!k) return;
      state.f[k] = e.target.checked;
      P.save();
    });
    P.onChange(() => {
      if (!checkList.contains(document.activeElement)) paint();
    });
    paint();
  }
  if ($("[data-teach-picker]")) {
    P.certLine(() => {
      const on = MOVES.filter((m) => chosen().includes(m.code));
      return on.length
        ? `TEACH moves built in: ${on.map((m) => `${esc(m.code)} ${esc(m.name)}`).join(", ")}`
        : "";
    });
  }

  /* ---------- prompts built from activities.js ---------- */
  const LABELS = { GRADE: "grade", SUBJECT: "subject", TOPIC: "topic" };
  const promptText = (id) => {
    const a = act(id);
    let t = a.paste;
    if (a.teach) {
      if (!t.includes(a.teach))
        throw new Error(`activities.js: ${id}.teach must appear in its paste text`);
      t = t.replace(a.teach, teachClause());
    }
    return t;
  };
  const fieldValue = (name) => String(state.f[name] || "").trim();

  $$("[data-prompt]").forEach((box) => {
    const id = box.dataset.prompt;
    box.innerHTML =
      `<div class="pdx-prompt-head"><b>Paste this into ${esc(box.dataset.where || "Gemini")}</b>` +
      `<span class="pdx-row"><button type="button" class="pdx-btn pdx-btn-navy" data-copy-prompt>Copy</button>` +
      `<a class="pdx-btn pdx-btn-soft" href="https://gemini.google.com/" target="_blank" rel="noopener">Open Gemini <span aria-hidden="true">↗</span></a></span></div>` +
      `<p class="pdx-prompt-text" data-prompt-text></p>`;
    const out = $("[data-prompt-text]", box);
    const paint = () => {
      out.innerHTML = esc(promptText(id))
        .replace(/\[([A-Z ]+)\]/g, (_, w) => {
          const v = fieldValue(w);
          return v
            ? `<mark class="pdx-filled">${esc(v)}</mark>`
            : `<span class="pdx-blank">${esc(LABELS[w] || w.toLowerCase())}?</span>`;
        })
        .replace(/\((T\d)\)/g, '<abbr class="pdx-t" title="TEACH indicator $1">($1)</abbr>');
    };
    P.onChange(paint);
    paint();
    $("[data-copy-prompt]", box).addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      const raw = promptText(id);
      const missing = [...raw.matchAll(/\[([A-Z ]+)\]/g)]
        .map((m) => m[1])
        .filter((w) => !fieldValue(w));
      if (missing.length) {
        toast(
          `Fill in your ${joinList(missing.map((w) => LABELS[w] || w.toLowerCase()))} first.`,
          "warn",
        );
        $(`[data-field="${missing[0]}"]`)?.focus();
        return;
      }
      const text = raw.replace(/\[([A-Z ]+)\]/g, (_, w) => fieldValue(w));
      copied(btn, await copy(text));
    });
  });

  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy-activity]");
    if (b) copied(b, await copy(act(b.dataset.copyActivity)[b.dataset.copyField]));
  });

  /* plain text from activities.js, e.g. data-act-text="s2-gem:expect" */
  $$("[data-act-text]").forEach((el) => {
    const [id, field] = el.dataset.actText.split(":");
    el.textContent = act(id)[field] || "";
  });

  /* quick picks and the sample class */
  document.addEventListener("click", (e) => {
    const q = e.target.closest("[data-fill]");
    if (q) {
      setField(q.dataset.fill, q.dataset.value);
      say(`${LABELS[q.dataset.fill] || q.dataset.fill}: ${q.dataset.value}`);
    }
    if (e.target.closest("[data-sample]")) {
      const [g, sub, top] = band().sample;
      setField("GRADE", g);
      setField("SUBJECT", sub);
      setField("TOPIC", top);
      toast(`Sample filled in: ${g} ${sub}, ${top}.`);
    }
  });

  /* ---------- confidence check-in and check-out ---------- */
  $$("[data-f2f]").forEach((group) => {
    const k = group.dataset.f2f;
    const paint = () =>
      $$("button", group).forEach((b) =>
        b.setAttribute("aria-pressed", String(state.f2f[k] === b.dataset.val)),
      );
    group.addEventListener("click", (e) => {
      const b = e.target.closest("[data-val]");
      if (!b) return;
      state.f2f[k] = b.dataset.val;
      changed();
      say(`You picked ${b.dataset.val} out of 5.`);
    });
    P.onChange(paint);
    paint();
  });

  /* ---------- Session 1 warm-up: spot the mistake ---------- */
  const spot = $("[data-spot]");
  if (spot) {
    const fb = $("[data-spot-feedback]");
    spot.addEventListener("click", (e) => {
      const b = e.target.closest("[data-spot-line]");
      if (!b) return;
      $$("[data-spot-line]", spot).forEach((x) => {
        x.classList.toggle("is-wrong", x.hasAttribute("data-wrong"));
        x.classList.toggle("is-right", !x.hasAttribute("data-wrong"));
        x.setAttribute("aria-pressed", String(x === b));
      });
      const got = b.hasAttribute("data-wrong");
      note(
        fb,
        got ? "ok" : "warn",
        (got ? "<b>You caught it.</b> " : "<b>Look at line 3.</b> ") +
          "Spiders have eight legs, and they are not insects. The AI sounded just as sure on line 3 as on the others. That is why you check.",
      );
    });
  }

  /* ---------- Session 1 warm-up: which would you teach from? (K-8, by grade band) ---------- */
  const BANDS = {
    k2: {
      sample: ["1st grade", "science", "where animals live"],
      vague: "Make a worksheet about animals.",
      vagueOut: "1. Name an animal.<br>2. Draw an animal.<br>3. What is your favorite animal?",
      clear: [["Who", "I teach 1st grade science."], ["What", "Write 3 questions about where animals live."], ["Class", "Some students are learning English."], ["Format", "Add a picture idea to each one."]],
      clearOut: "1. [picture: a fish in a pond] Where does a fish live? Say: “A fish lives in a ___.”",
    },
    35: {
      sample: ["4th grade", "math", "equal fractions"],
      vague: "Make a fractions worksheet.",
      vagueOut: "1. 1/2 + 1/2 = ___<br>2. 1/3 + 1/3 = ___<br>3. 3/4 − 1/4 = ___",
      clear: [["Who", "I teach 4th grade math."], ["What", "Write 3 questions on equal fractions."], ["Class", "Some students are learning English."], ["Format", "Add a picture clue to each one."]],
      clearOut: "1. [bar model] Shade 1/2 of one bar and 2/4 of another. Are they the same size? Tell a partner: “They are the same because…”",
    },
    68: {
      sample: ["6th grade", "math", "equal ratios"],
      vague: "Make a ratios worksheet.",
      vagueOut: "1. Simplify 4:8.<br>2. Simplify 6:9.<br>3. Simplify 10:15.",
      clear: [["Who", "I teach 6th grade math."], ["What", "Write 3 word problems on equal ratios."], ["Class", "Some students are learning English."], ["Format", "Add a table to each one."]],
      clearOut: "1. A recipe uses 2 cups of rice for 3 cups of water. Fill in the table for 4 and 6 cups of rice. Tell a partner: “I know the ratio stays the same because…”",
    },
  };
  const band = () => BANDS[state.f.band] || BANDS[35];
  const ask = $("[data-ask]");
  if (ask) {
    const ab = $("[data-ab]", ask);
    const fb = $("[data-ab-note]", ask);
    const paint = () => {
      const b = band();
      $$("[data-band]", ask).forEach((x) => x.setAttribute("aria-pressed", String(BANDS[x.dataset.band] === b)));
      ab.innerHTML =
        `<div class="pdx-ab-col"><p class="pdx-label">Ask A</p><p class="pdx-ab-q">“${esc(b.vague)}”</p><p class="pdx-label">Gemini writes</p><p class="pdx-ab-out">${b.vagueOut}</p></div>` +
        `<div class="pdx-ab-col"><p class="pdx-label">Ask B</p><p class="pdx-ab-q">${b.clear.map(([k, v]) => `<span class="pdx-part"><b>${k}</b> ${esc(v)}</span>`).join(" ")}</p><p class="pdx-label">Gemini writes</p><p class="pdx-ab-out">${b.clearOut}</p></div>`;
    };
    ask.addEventListener("click", (e) => {
      const bb = e.target.closest("[data-band]");
      if (bb) {
        setField("band", bb.dataset.band);
        fb.hidden = true;
        ask.classList.remove("is-revealed");
        $$("[data-pick]", ask).forEach((x) => x.setAttribute("aria-pressed", "false"));
      }
      const pick = e.target.closest("[data-pick]");
      if (pick) {
        $$("[data-pick]", ask).forEach((x) => x.setAttribute("aria-pressed", String(x === pick)));
        ask.classList.add("is-revealed");
        const good = pick.dataset.pick === "b";
        note(
          fb,
          good ? "ok" : "warn",
          (good ? "<b>Same AI, better ask.</b> " : "<b>Look again at Ask B.</b> ") +
            "Ask B has four parts: <b>who</b> you teach, <b>what</b> to make, your <b>class</b>, and the <b>format</b>. Every box you paste today already has them. You just fill in the blanks.",
        );
      }
    });
    P.onChange(paint);
    paint();
  }


  /* ---------- Session 1: safe to paste or stop ---------- */
  const safeItems = $$("[data-safe-item]");
  if (safeItems.length) {
    const score = $("[data-safe-score]");
    const answered = new Set();
    const right = new Set();
    safeItems.forEach((item, i) => {
      item.addEventListener("click", (e) => {
        const b = e.target.closest("[data-vote]");
        if (!b) return;
        const ok = b.dataset.vote === item.dataset.answer;
        answered.add(i);
        if (ok) right.add(i);
        else right.delete(i);
        $$("[data-vote]", item).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        item.classList.toggle("is-stop", item.dataset.answer === "stop");
        item.classList.toggle("is-safe", item.dataset.answer === "safe");
        const fix = item.dataset.fix
          ? `<br><b>Ask this instead:</b> “${esc(item.dataset.fix)}”`
          : "";
        note(
          $("[data-safe-note]", item),
          ok ? "ok" : "warn",
          `<b>${item.dataset.answer === "stop" ? "Stop." : "Safe."}</b> ${esc(item.dataset.why)}${fix}`,
        );
        score.textContent =
          answered.size === safeItems.length
            ? `${right.size} of ${safeItems.length} right`
            : `${answered.size} of ${safeItems.length} done`;
      });
    });
  }

  const scan = $("[data-scan]");
  if (scan) {
    const out = $("[data-scan-out]");
    const CHECKS = [
      [
        /\b(iep|504|adhd|autism|diagnos\w*|medication|behavior plan|speech therapy)\b/i,
        "a disability, health or support-plan detail",
      ],
      [/\b(roster|student id|dob|birthday|address)\b|\b\d{6,}\b/i, "an ID, roster or record"],
      [/\b[A-Z][a-z]{2,}\s+[A-Z]\.?(?=\s|$|[,.])/, "what looks like a name and initial"],
      [/\b(he|she) (has|is|was|needs)\b/i, "one specific child"],
    ];
    scan.addEventListener("input", () => {
      const t = scan.value.trim();
      if (!t) {
        out.hidden = true;
        return;
      }
      const hits = CHECKS.filter(([re]) => re.test(t)).map(([, w]) => w);
      if (hits.length)
        note(
          out,
          "warn",
          `<b>Check before you paste.</b> It may include ${esc(joinList(hits))}. Describe the whole class instead.`,
        );
      else
        note(
          out,
          "ok",
          "<b>Nothing private spotted.</b> Still read it once more for names before you paste.",
        );
    });
  }

  /* ---------- Session 1, Task 3: same goal? ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-goal]");
    if (!b) return;
    $$("[data-goal]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const fb = $("[data-goal-note]");
    if (b.dataset.goal === "yes")
      note(
        fb,
        "ok",
        "<b>That is differentiation.</b> Easier words, the same grade-level goal. Save it to Google Docs.",
      );
    else {
      note(
        fb,
        "warn",
        '<b>Fix it in one line.</b> Paste this in the same chat: <button type="button" class="pdx-btn pdx-btn-soft pdx-btn-sm" data-copy="Keep the grade-level goal and the TEACH steps. Only make the reading easier.">Copy the fix</button>',
      );
    }
  });

  /* ---------- Session 2: names disappear ---------- */
  const redact = $("[data-redact-table]");
  if (redact) {
    const cells = $$(".pdx-cell", redact);
    const meter = $("[data-pii-meter]");
    const done = $("[data-redact-done]");
    const paint = () => {
      const left = cells.filter((c) => !c.classList.contains("is-gone")).length;
      meter.textContent = left
        ? `${left} private details showing`
        : "0 private details. Safe to paste.";
      meter.classList.toggle("is-safe", left === 0);
      done.hidden = left !== 0;
      cells.forEach((c) =>
        c.setAttribute(
          "aria-label",
          c.classList.contains("is-gone")
            ? "Blacked out. Tap to show."
            : `${c.textContent}. Tap to black out.`,
        ),
      );
    };
    const set = (list, gone) => list.forEach((c) => c.classList.toggle("is-gone", gone));
    redact.addEventListener("click", (e) => {
      const th = e.target.closest(".pdx-redact-th");
      const cell = e.target.closest(".pdx-cell");
      if (th) {
        const col = cells.filter((c) => c.dataset.col === th.dataset.col);
        set(
          col,
          col.some((c) => !c.classList.contains("is-gone")),
        );
      } else if (cell) cell.classList.toggle("is-gone");
      paint();
    });
    $("[data-redact-all]")?.addEventListener("click", () => {
      set(cells, true);
      paint();
    });
    $("[data-redact-reset]")?.addEventListener("click", () => {
      set(cells, false);
      paint();
    });
    paint();
  }

  /* ---------- Session 2: count first ---------- */
  const KEY_COUNTS = { none: 3, added: 2, flipped: 2, skipped: 1 };
  const NAMES = { none: "none", added: "added", flipped: "flipped", skipped: "skipped Q2" };
  const classTable = $("[data-class-table]");
  if (classTable) {
    const D = window.S2DATA;
    if (!D) throw new Error("pd-labs.js: Session 2 needs live-s2-more.js (window.S2DATA)");
    classTable.innerHTML =
      `<caption>Made-up class, no names. Right answers: Q1 = 9, Q2 = $5.</caption>` +
      `<thead><tr>${D.head.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead>` +
      `<tbody>${D.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>`;
    if (D.rows.length !== 8) throw new Error("pd-labs.js: the class table should have 8 students");
  }
  const countInputs = $$("[data-count]");
  if (countInputs.length) {
    const sum = $("[data-count-sum]");
    const fb = $("[data-count-note]");
    const paint = () => {
      const t = countInputs.reduce((a, i) => a + (Number.parseInt(i.value, 10) || 0), 0);
      sum.textContent = `Total: ${t} of 8`;
      sum.classList.toggle("is-ok", t === 8);
    };
    countInputs.forEach((i) => i.addEventListener("input", paint));
    $("[data-check-counts]").addEventListener("click", () => {
      const wrong = countInputs.filter(
        (i) => Number.parseInt(i.value, 10) !== KEY_COUNTS[i.dataset.count],
      );
      countInputs.forEach((i) => i.classList.toggle("is-off", wrong.includes(i)));
      if (!wrong.length) {
        note(
          fb,
          "ok",
          "<b>Exact match: 3, 2, 2, 1.</b> Keep these numbers. They are your answer key when you test your Gem.",
        );
        toast("Counts match. That is your answer key.");
      } else {
        note(
          fb,
          "warn",
          `<b>Look again at ${esc(joinList(wrong.map((i) => NAMES[i.dataset.count])))}.</b> Count one row at a time. The four numbers add up to 8.`,
        );
      }
    });
    paint();
  }
  const yours = $("[data-your-counts]");
  if (yours) {
    const paint = () => {
      const got = Object.keys(KEY_COUNTS).map((k) => `${state.f[`c-${k}`] || "?"} ${NAMES[k]}`);
      yours.textContent = got.join(" · ");
    };
    P.onChange(paint);
    paint();
  }

  /* ---------- Session 2: would you trust this ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-trust]");
    if (!b) return;
    $$("[data-trust]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const fb = $("[data-trust-note]");
    const facts =
      "Only 3 of 8 got both right: 2 added, 2 flipped, 1 skipped. The reply never names a mistake.";
    if (b.dataset.trust === "no")
      note(fb, "ok", `<b>Good call.</b> ${facts} That is why your helper counts first.`);
    else
      note(
        fb,
        "warn",
        `<b>Check it against your counts.</b> ${facts} You cannot plan a reteach from it.`,
      );
  });

  /* ---------- Session 2: pick a day ---------- */
  const days = $$("[data-day]");
  if (days.length) {
    const paint = () =>
      days.forEach((b) => b.setAttribute("aria-pressed", String(state.f.day === b.dataset.day)));
    days.forEach((b) =>
      b.addEventListener("click", () => {
        setField("day", b.dataset.day);
        toast(`Saved: Class Helper on ${b.dataset.day}.`);
      }),
    );
    P.onChange(paint);
    paint();
    P.certLine(() => (state.f.day ? `Next exit ticket: Class Helper on ${esc(state.f.day)}` : ""));
  }
  if ($("[data-save='week']"))
    P.certLine(() => (state.f.week ? `This week: ${esc(state.f.week)}` : ""));

  /* ---------- copy a sample from the page ---------- */
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy-el]");
    if (!btn) return;
    const el = $(btn.dataset.copyEl);
    if (el) P.copied(btn, await copy(el.textContent.trim()));
  });

  /* ---------- reminder: a calendar file made in the browser, nothing sent anywhere ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  $$("[data-ics-date]").forEach((input) => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    input.min = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    input.value = state.f.icsDate || input.min;
    input.addEventListener("input", () => {
      state.f.icsDate = input.value;
      changed();
    });
  });
  $$("[data-ics]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const input = $("[data-ics-date]", btn.closest(".pdx-plan"));
      const [y, m, d] = (input?.value || "").split("-").map(Number);
      if (!y) return toast("Pick a day first.", "warn");
      const day = new Date(y, m - 1, d);
      const next = new Date(y, m - 1, d + 1);
      const what = btn.dataset.icsTitle || "my AI work";
      const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//AI for the Classroom//EN",
        "BEGIN:VEVENT",
        `UID:pd-${ymd(day)}-${Math.random().toString(36).slice(2, 8)}@local`,
        `DTSTAMP:${ymd(new Date())}T000000Z`,
        `DTSTART;VALUE=DATE:${ymd(day)}`,
        `DTEND;VALUE=DATE:${ymd(next)}`,
        `SUMMARY:Use ${what}`,
        "DESCRIPTION:Plan from AI for the Classroom. Read what the AI wrote and fix mistakes before students see it. Keep student names out.",
        "END:VEVENT",
        "END:VCALENDAR",
      ];
      const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "ai-for-the-classroom-reminder.ics";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast("Reminder downloaded. Open it to add it to your calendar.");
    }),
  );
})();
