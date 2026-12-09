/* Session 1 (v4) live moments: all work with no Wi-Fi and no devices.
   spot-it: the opener. An AI-style answer key with one wrong item; the room votes with fingers.
   ask-live: the same AI with a vague ask and then a clear ask (Role, Task, Context, Format).
   safe-or-not: three prompts, the room votes thumbs up or down, then a click stamps each one.
   deck-session1.js places them. "{T}" in a note becomes the beat's minutes and clock time (PD.run). */
(function () {
  const L = window.LIVE,
    at = L.at;
  const sfx = (n) => window.Interact && window.Interact.sfx.play(n);
  const slide = (o) =>
    L.slide(Object.assign({}, o, { cls: "s1w s1-40 " + (o.cls || "") }));
  const ic = (d, cls) =>
    `<svg class="${cls || "s1-ico"}" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICO = {
    check: '<path d="M7 21l9 9L33 11"/>',
    x: '<path d="M10 10l20 20M30 10L10 30"/>',
    folder: '<path d="M4 9h12l4 5h16v20H4z"/>',
    doc: '<path d="M10 4h14l8 8v24H10zM24 4v8h8M15 20h12M15 26h12M15 32h8"/>',
    clip: '<path d="M13 8h-3v28h20V8h-3M14 5h12v7H14z"/>',
    eye: '<path d="M3 20c5-9 11-13 17-13s12 4 17 13c-5 9-11 13-17 13S8 29 3 20z"/><circle cx="20" cy="20" r="5"/>',
    chat: '<path d="M5 8h30v20H17l-8 7v-7H5z"/>',
    play: '<path d="M12 8l20 12-20 12z"/>',
    link: '<path d="M16 24l8-8M14 18l-3 3a6 6 0 008 8l3-3M26 22l3-3a6 6 0 00-8-8l-3 3"/>',
  };

  /* ================= Opener: spot the mistake (the room is the expert). One line per grade band, K-8,
   so every teacher in the room can catch it. Spiders have eight legs and are not insects. ================= */
  const KEY = [
    ["Cat, map and bag all have the short a sound.", "ok", "Right"],
    ["Water freezes at 32 degrees Fahrenheit.", "ok", "Right"],
    ["A spider is an insect, because it has six legs.", "no", "Wrong"],
  ];
  const spotIt = L.beat({
    id: "spot-it",
    title: "Live: Spot the mistake",
    steps: 5,
    pages: [3, 5],
    dur: [6000, 3000, 3000, 6000, 5000, 7000],
    notes:
      "OPEN · spot the mistake · {T}\n" +
      "BRIDGE IN: 'We just said it can be wrong and sound sure. Let's test that.'\n" +
      "SAY: 'An AI wrote this review sheet. One line is wrong. Do not shout it out.'\n" +
      "DO: Click 1, 2, 3 to show the lines. Ask for 1, 2 or 3 fingers. CLICK 4 stamps them. CLICK 5 shows the point.\n" +
      "SAY: 'Spiders have eight legs, and they are not insects. Number 3 sounded just as sure as the other two. You caught it because you are the teacher. That is the whole job today.'\n" +
      "BRIDGE OUT: 'So you check what it writes. You also get a better draft when you ask better. Watch.'\n" +
      "The answer key is a made-up sample of a common AI-style mistake. Works with no Wi-Fi.",
    html: slide({
      kicker: "Warm-up · made-up AI review sheet",
      title: "One Line Is <em>Wrong</em>",
      body:
        KEY.map(
          (k, i) =>
            `<div class="lr" ${at(i + 1, "left")}><div class="n">${i + 1}</div><q>${k[0]}</q><div class="v">${L.stamp(k[1] + " dc-label", k[2], "", "", 4)}</div></div>`,
        ).join("") +
        `<div class="s1-punch" ${at(5, "pop")}><b>It sounded just as sure when it was wrong.</b> That is why you check.</div>` +
        L.ask("Vote", "Show 1, 2 or 3 fingers for the wrong line.", null, "hand"),
    }),
  });

  /* ================= Same AI, better ask ================= */
  const RT = [
    ["Role", "Grade 4 math teacher."],
    ["Task", "3 questions on equal fractions."],
    ["Context", "Some are learning English."],
    ["Format", "A picture clue on each."],
  ];
  const askLive = L.beat({
    id: "ask-live",
    title: "Live: Same AI, better ask",
    steps: 4,
    pages: [1, 4],
    dur: [5000, 6000, 7000, 7000, 7000],
    notes:
      "OPEN · same AI, better ask · {T}\n" +
      "CLICK 1: a vague ask and what tends to come back. CLICK 2: a clear ask, four short lines. CLICK 3: the draft it gets. CLICK 4: the vote.\n" +
      "SAY: 'Same tool. The difference is what you told it. Four lines: who it is, what to make, who it is for, how it looks.'\n" +
      "SAY: 'You do not need special words. Write it the way you would ask a helpful colleague.'\n" +
      "BRIDGE OUT: 'Every prompt you paste today already has these four parts. Before we open Gemini, three rules.'\n" +
      "Both drafts are typed samples so this works with no Wi-Fi.",
    html: slide({
      kicker: "Watch · works with no Wi-Fi",
      title: "Same AI. <em>Better Ask.</em>",
      body:
        `<div class="s1-ab">` +
        `<div class="s1-lc" ${at(1, "left")}><h4 class="dc-label">Vague ask</h4><p class="s1-q">“Make a fractions worksheet.”</p>` +
        `<p class="s1-out">1. 1/2 + 1/2 = ___<br>2. 1/3 + 1/3 = ___<br>3. 3/4 − 1/4 = ___</p></div>` +
        `<div class="s1-lc s1-good" ${at(2, "right")}><h4 class="dc-label">Clear ask</h4>` +
        RT.map((r) => `<p class="s1-q"><b>${r[0]}:</b> ${r[1]}</p>`).join("") +
        `<p class="s1-out" ${at(3, "rise")}><span data-type="3" data-cps="45">Shade 1/2 of one bar and 2/4 of another. Are they the same size? Tell your partner why.</span></p></div></div>` +
        `<div ${at(4, "pop")}>${L.ask("Vote", "Hands up: which one would you teach from?", null, "up")}</div>`,
    }),
  });

  /* ================= Safe to paste? (three prompts, one slide) ================= */
  const SAFE = [
    [
      "Jaylen R. has ADHD. Write him a plan.",
      "no",
      "Stop",
      "name + needs",
      "Focus tips for students who stall.",
    ],
    ["14 of 24 students missed question 3.", "ok", "Safe", "whole class", null],
    [
      "Here is my roster. Make three groups.",
      "no",
      "Stop",
      "student records",
      "Make a 3-group rotation chart.",
    ],
  ];
  function wireSafe(api) {
    if (api.el._safeWired) return;
    api.el._safeWired = true;
    api.$$(".lr.ix-row").forEach((row) => {
      row.addEventListener("click", (e) => {
        e.stopPropagation();
        const fixBtn = e.target.closest("[data-fix]");
        const st = row.querySelector(".stamp");
        if (fixBtn) {
          const idx = +fixBtn.dataset.fix;
          const isFixed = row.classList.toggle("fixed");
          row.querySelector("q").textContent = isFixed
            ? SAFE[idx][4]
            : SAFE[idx][0];
          fixBtn.textContent = isFixed ? "Undo" : "Fix it";
          if (st) {
            st.className = `stamp ${isFixed ? "ok" : SAFE[idx][1]} dc-label on`;
            st.innerHTML = isFixed
              ? "Safe<small>about the whole class</small>"
              : `${SAFE[idx][2]}<small>${SAFE[idx][3]}</small>`;
          }
          sfx(isFixed ? "chime" : "pop");
          return;
        }
        if (st) {
          st.classList.toggle("on");
          sfx("stamp");
        }
      });
    });
  }
  const safeRound = L.beat({
    id: "safe-or-not",
    title: "Live: Safe to paste?",
    steps: 6,
    dur: [5000].concat(SAFE.flatMap(() => [3500, 3500])),
    notes:
      "STAY SAFE · safe to paste? · {T}\n" +
      "DO: Click to show a prompt. The room votes thumbs up or down. Click again to stamp it. On a Stop, click Fix it.\n" +
      "SAY: 'If it has a name or one child's needs, it stays out. Make it about the whole class.'\n" +
      "BRIDGE OUT: 'You know the rules. Now everyone opens Gemini.'\n" +
      "Works with no Wi-Fi.",
    html: slide({
      kicker: "Quick vote · three prompts",
      title: "Safe to <em>Paste?</em>",
      body:
        SAFE.map(
          (r, i) =>
            `<div class="lr ix-row" ${at(i * 2 + 1, "left")}><div class="n">${i + 1}</div><q>${r[0]}</q><div class="v">${r[4] ? `<button class="ix-fix-btn dc-label" data-fix="${i}">Fix it</button>` : ""}${L.stamp(r[1] + " dc-label", r[2], r[3], "", i * 2 + 2)}</div></div>`,
        ).join("") +
        L.ask("Vote", "Thumbs up: safe. Thumbs down: keep it out.", null, "up"),
    }),
    on: { enter: wireSafe },
  });

  window.LIVE_S1 = { ico: ic, ICO, beats: { spotIt, askLive, safeRound } };
})();
