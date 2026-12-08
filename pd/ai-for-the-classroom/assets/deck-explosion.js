/* The Intelligence Explosion: beat script on the City Schools template. Copy, layout, notes.
   Graphics live in ex-graphics.js, the self-editing slide in office.js, styles in explosion.css. */
(function () {
  const E = window.Engine,
    DC = window.DC,
    X = window.EX;
  const S = (o) => DC.slide(o);
  const cols = (l, r, cls = "") =>
    `<div class="ex-cols ${cls}"><div class="ex-l">${l}</div><div class="ex-r">${r}</div></div>`;
  const A = (n, html, o = {}) =>
    `<div class="${o.cls || ""}" data-at="${n}"${o.until != null ? ` data-until="${o.until}"` : ""}${o.fx ? ` data-fx="${o.fx}"` : ""}>${html}</div>`;
  const stack = (inner, cls = "") =>
    `<div class="ex-stack ${cls}">${inner}</div>`;
  const plain = (t, attrs = "") =>
    `<div class="ex-plain" ${attrs}><b class="dc-label">In plain words</b>${t}</div>`;
  const SEC = (color) => ({ layout: "section", color });

  /* ---- the penny scrubber ---- */
  const DAYS = { 0: 10, 1: 10, 2: 20, 3: 30 };
  function pennyWire(api) {
    if (api.el._penny) return api.el._penny;
    const rng = api.$(".ex-prng"),
      val = api.$(".ex-pval"),
      day = api.$(".ex-pday"),
      pct = api.$(".ex-ppct"),
      rnum = api.$(".ex-pnum"),
      chart = api.$(".ex-svg"),
      btns = api.$$(".ex-scrub button");
    const max = Math.pow(2, 29) / 100;
    let cur = 30;
    const P = {
      set(d, anim) {
        d = Math.max(1, Math.min(30, +d));
        const amt = Math.pow(2, d - 1) / 100,
          prev = Math.pow(2, cur - 1) / 100,
          p = (amt / max) * 100;
        cur = d;
        rng.value = d;
        day.textContent = rnum.textContent = "Day " + d;
        pct.textContent =
          (p < 0.01 ? "< 0.01" : p < 1 ? p.toFixed(2) : Math.round(p)) +
          "% of Day 30";
        X.pennySet(chart, d);
        X.count(val, amt, {
          from: prev,
          dur: 1.2,
          pre: "$",
          dec: 2,
          quick: !anim,
        });
        btns.forEach((b) => b.classList.toggle("on", +b.dataset.d === d));
      },
    };
    rng.addEventListener("input", () => P.set(rng.value));
    btns.forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        P.set(b.dataset.d);
        window.Interact &&
          window.Interact.sfx.play(+b.dataset.d === 29 ? "chime" : "pop");
      }),
    );
    return (api.el._penny = P);
  }
  const pennyBody =
    stack(
      `<p class="dc-lg ex-center" data-at="0" data-until="1">Nothing seems to happen for a while.</p>` +
        A(
          1,
          cols(
            `<div class="dc-label"><b class="ex-pday">Day 10</b></div><div class="ex-pval">$5.12</div><div class="dc-label dc-muted ex-ppct">100% of Day 30</div>` +
              A(
                3,
                `<div class="dc-label ex-form">1¢ × 2<sup>(day − 1)</sup></div>`,
              ),
            X.pennyChart(),
            "ex-pcols",
          ),
          { fx: "rise" },
        ),
    ) +
    A(
      3,
      `<div class="ex-prow"><span class="dc-label">Explore any day:</span><input class="ex-prng" type="range" min="1" max="30" value="30" aria-label="Day of the month, 1 to 30"><span class="dc-label ex-pnum">Day 30</span></div>` +
        `<div class="ex-btns"><button class="dc-label" data-d="1">Day 1</button><button class="dc-label" data-d="10">Day 10</button><button class="dc-label" data-d="20">Day 20</button><button class="dc-label" data-d="25">Day 25</button><button class="dc-label gold" data-d="29">Half the money?</button><button class="dc-label on" data-d="30">Day 30</button></div>`,
      { cls: "ex-scrub", fx: "rise" },
    );

  /* ---- the room prediction bar (stairs1) ---- */
  function predWire(api) {
    if (api.el._predWired) return;
    api.el._predWired = true;
    api.$$(".ex-pred button").forEach((b) =>
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        api
          .$$(".ex-pred button")
          .forEach((x) => x.classList.toggle("on", x === b));
        const g = b.dataset.g;
        api.$(".ex-pred-note").textContent =
          `Room locked in: “${g}” — press → to see the real data!`;
        api.$(".ex-res").textContent =
          g === "1 hour" ? "(Room nailed it!)" : `(Room guessed ${g}.)`;
        window.Interact && window.Interact.sfx.play("pop");
      }),
    );
  }

  /* ---- the closing word bar (bridge-2) ---- */
  function wordWire(api) {
    if (api.el._bwWired) return;
    api.el._bwWired = true;
    const inp = api.$(".ex-bw-in"),
      box = api.$(".ex-bw-pills");
    inp.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      e.stopPropagation();
      const v = inp.value.trim();
      if (!v) return;
      const sp = document.createElement("span");
      sp.className = "ex-bw-pill dc-label";
      sp.textContent = v;
      box.appendChild(sp);
      while (box.children.length > 10) box.firstChild.remove();
      inp.value = "";
      window.Interact && window.Interact.sfx.play("chime");
    });
  }

  const stairsOn = (T) => ({
    enter(api, s) {
      X.stairsSet(api.$(".ex-stairs"), ...T[s]);
    },
    step(api, s) {
      X.stairsSet(api.$(".ex-stairs"), ...T[s]);
    },
  });
  const LOOP_ON = [[], [1], [1, 2, 3], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4]];
  const loopSync = (api, s) => {
    const sv = api.$(".ex-loop");
    X.loopSet(sv, LOOP_ON[s]);
    sv.querySelector(".lp-dot").style.opacity = s >= 3 ? 1 : 0;
    if (s >= 3) X.orbit(api, sv);
  };
  const SW = [1, 1000, 1000000];
  const swarmSync = (api, s) => X.swarmDraw(api.$("canvas"), SW[s]);

  const cover = DC.cover({
    title: "The Intelligence Explosion",
    sub: "A fast tour of what is coming, and what it means on a Tuesday morning.",
    lines: [DC.presenter.name, DC.presenter.school],
    note: "AI for the Classroom · updated edition · Professional Learning.",
  }).replace(
    'class="dc-cover-sub"',
    'class="dc-cover-sub" data-at="1" data-fx="blur"',
  );

  const fact = (L, w, d, cls, i) =>
    A(
      i,
      `<div class="ex-L">${L}</div><h3>${w}</h3><p class="dc-min">${d}</p>`,
      { cls: "dc-card " + cls, fx: "rise" },
    );
  const light = (cls, t, d, i) =>
    A(i, `<div class="ex-lhead ${cls}">${t}</div><p class="dc-min">${d}</p>`, {
      cls: "dc-card ex-light",
      fx: "rise",
    });
  const src = (b, em, tail, url) =>
    `<li><b>${b}</b>, <em>${em}</em>${tail || ""}${url ? `<span class="ex-url">${url}</span>` : ""}</li>`;

  /* ---- room slides: participation beats woven in around the cinematic ones ---- */
  const TK = window.TK;
  const foot = (tier, min) =>
    `Keynote · <b>${tier}</b> · ${min}${tier === "Flex" ? " · skip from the overview (O) if behind" : ""}`;
  const ico = (d) =>
    `<svg class="ex-ico" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ARROW = `<svg class="ex-arr" viewBox="0 0 40 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h30M24 3l10 9-10 9"/></svg>`;
  const faqBy = (re) => TK.faq.find((f) => re.test(f.q));
  const notes = (...p) => p.join("\n\n");

  const DAILY = [
    ["Email suggestions", '<rect x="4" y="9" width="32" height="22" rx="3"/><path d="M5 11l15 12 15-12"/>'],
    ["Phone camera", '<rect x="4" y="12" width="32" height="22" rx="4"/><circle cx="20" cy="23" r="6"/><path d="M14 12l2-5h8l2 5"/>'],
    ["Maps", '<path d="M20 37S9 27 9 18a11 11 0 0122 0c0 9-11 19-11 19z"/><circle cx="20" cy="18" r="4"/>'],
    ["Spam filter", '<path d="M5 7h30L23 21v12l-6 3V21z"/>'],
    ["Voice assistant", '<rect x="15" y="4" width="10" height="18" rx="5"/><path d="M9 18a11 11 0 0022 0M20 29v7M13 36h14"/>'],
    ["Grammar check", '<rect x="8" y="4" width="24" height="32" rx="3"/><path d="M14 13h12M14 19h12M14 27l3 3 7-7"/>'],
  ];
  const dailyAi = {
    id: "daily-ai",
    title: "Where is AI in your day",
    dur: [7000, 3500, 3500, 3500, 3500, 3500, 3500, 6000],
    steps: 7,
    html: S({
      title: "Where is AI <em>already in your day?</em>",
      foot: foot("Core", "1 min"),
      body:
        stack(
          `<p class="dc-lg" data-at="0" data-until="7">Hands up if you used it this week.</p>` +
            A(7, `<p class="dc-lg ex-hd">You were already using it.</p>`, { fx: "rise" }),
        ) +
        `<div class="ex-grid3">${DAILY.map(([t, d], i) =>
          A(i + 1, `${ico(d)}<span class="ex-gl">${t}</span>`, { cls: "dc-card sky ex-daily", fx: "scale" }),
        ).join("")}</div>`,
    }),
    notes: notes(
      "ON SCREEN: Where is AI already in your day? Six everyday places stay hidden until you click: email suggestions, phone camera, maps, spam filter, voice assistant, grammar check.",
      "DO: Say the question, then click once per place. Hold for a hands-up after each card, and glance around so people see the other hands. Final click: the line \"You were already using it.\"",
      "ASK: \"Hands up if you used this one this week.\" At the end: \"Who had a hand up for at least four?\"",
      "SAY: \"None of us signed up for AI. It arrived inside things we already trusted. The question for today is not whether to use it. It is whether we use it on purpose.\"",
      "TIMING: 1 minute, Core. About 8 seconds per card.",
      "IF QUIET: raise your own hand first and name your own example. People copy a visible hand.",
    ),
  };

  const guessFirst = {
    id: "guess-first",
    title: "Guess first",
    dur: [7000, 5000],
    steps: 1,
    html: S({
      title: "Guess <em>first</em>",
      foot: foot("Core", "1 min"),
      body:
        `<p class="dc-lg">How long can an AI work on a task alone in 2026?</p>` +
        `<div class="dc-cols ex-abc" style="--n:3">${[
          ["A", "A minute", "1"],
          ["B", "An hour", "2"],
          ["C", "A workday", "3"],
        ]
          .map(
            ([L, t, f]) =>
              `<div class="dc-card cream"><div class="ex-L">${L}</div><h3>${t}</h3><p class="dc-min">${f} finger${f === "1" ? "" : "s"}</p></div>`,
          )
          .join("")}</div>` +
        A(
          1,
          `<p class="ex-lock"><b class="dc-pill navy">Locked</b> Hold your guess. We climb the staircase next.</p>`,
          { fx: "rise" },
        ),
    }),
    notes: notes(
      "ON SCREEN: How long can an AI work on a task alone in 2026? A: a minute. B: an hour. C: a workday. One, two or three fingers.",
      "DO: Read the question and the three options. Count to three and have everyone show fingers at chest height, so neighbors can see. Click once: \"Locked.\" Do not give the answer. The next slides do.",
      "ASK: \"Fingers on three. One, two, three.\" Then: \"Look around. Is the room split?\"",
      "SAY: \"Keep your number. In two slides you will see where it lands.\"",
      "TIMING: 1 minute, Core. The next slide has its own tap vote for 2025, so keep this one to fingers only.",
      "IF QUIET: ask for a show of hands for A, then B, then C, and count out loud.",
    ),
  };

  const DAY = [
    ["7:00 a.m.", "Plan", "an outline for today’s lesson", "what this class needs first"],
    ["8:30 a.m.", "Teach", "a text at three reading routes", "who starts on which route"],
    ["11:00 a.m.", "Check", "an exit ticket and answer key", "solve it yourself first"],
    ["3:00 p.m.", "Feedback", "comment starters for class work", "the words each child hears"],
    ["7:00 p.m.", "Families", "a note in each home language", "read it, then press send"],
  ];
  const schoolDay = {
    id: "school-day",
    title: "One day, two roles",
    dur: [5000, 4500, 4500, 4500, 4500, 6500],
    steps: 5,
    html: S({
      title: "One day, <em>two roles</em>",
      foot: foot("Core", "2 min"),
      body: `<ul class="ex-day">${DAY.map(
        ([t, w, a, y], i) =>
          `<li class="ex-dr" data-at="${i + 1}" data-fx="rise"><div class="ex-dt"><span class="dc-pill">${t}</span><span class="dc-label">${w}</span></div><p class="dc-card sky"><b>AI drafts</b> <span>${a}</span></p><p class="dc-card cream"><b>You decide</b> <span>${y}</span></p></li>`,
      ).join("")}</ul>`,
    }),
    notes: notes(
      "ON SCREEN: One school day in five rows, built one click at a time. Each row says what AI drafts and what you decide.",
      "DO: Click once per row. Read the time and the AI line, pause, then read the You decide line. Let the second half land before you click on.",
      "ASK: Before the last row: \"Which row is already the heaviest part of your week?\" Take one answer.",
      "SAY: \"Every row has two halves. AI takes the first draft. You keep the call. That split is the whole PD.\"",
      "TIMING: 2 minutes, Core. About 20 seconds per row.",
      "IF QUIET: ask for a show of hands for the row that costs them the most time, then move on. This slide is different from Tuesday 7:45 a.m. on the earlier slides: it covers a full day, not one morning.",
    ),
  };

  const RISKS = [
    ["Hallucination", "It can state a wrong fact with total confidence.", "F.A.C.T. Accuracy:", "you verify it."],
    ["Privacy", "Student details pasted in cannot be taken back.", "Session 1:", "describe the class, not the child."],
    ["Bias", "It repeats the blind spots of what it learned from.", "F.A.C.T. Context:", "does it fit these learners?"],
    ["Over-reliance", "If it did the thinking, the student did not.", "F.A.C.T. Thinking,", "plus the red light."],
    ["Unequal access", "Not every student has the same tools at home.", "Traffic light:", "approved tools, set per task."],
  ];
  const risks = {
    id: "risks",
    title: "Five honest risks",
    dur: [4000, 4500, 4500, 4500, 4500, 5500],
    steps: 5,
    html: S({
      title: "Five <em>honest risks</em>",
      foot: foot("Core", "1 min"),
      body: `<ul class="ex-day ex-risk">${RISKS.map(
        ([r, h, g, t], i) =>
          `<li class="ex-dr" data-at="${i + 1}" data-fx="rise"><span class="dc-pill navy">${r}</span><p>${h}</p>${ARROW}<p class="dc-card cream"><b>${g}</b> ${t}</p></li>`,
      ).join("")}</ul>`,
    }),
    notes: notes(
      "ON SCREEN: Five risks, each with one honest line and the guardrail from the sessions that answers it: hallucination, privacy, bias, over-reliance, unequal access.",
      "DO: Click once per risk. Read the risk, the honest line, then the guardrail. Do not soften the risk line and do not oversell the guardrail.",
      "ASK: At the end: \"Which of these five worries you most?\" One quick answer, or a show of hands per row.",
      "SAY: \"These are real. We take them seriously, and each one has a habit that goes with it. F.A.C.T. is on the very next slides.\" Say plainly that guardrails lower risk and do not remove it.",
      "TIMING: 1 minute, Core. About 10 seconds per row.",
      "IF QUIET: name the one that worries you most and why, in one sentence. Follow City Schools guidance for anything about approved tools and student information.",
    ),
  };

  const CORNERS = [
    ["Excited", "gold", "something to use Monday, and room to go further."],
    ["Curious", "honor", "a safe place to try it and ask basic questions."],
    ["Skeptical", "cream", "evidence from my own subject, and honest limits."],
    ["Worried", "sky", "clear rules on privacy and what is allowed."],
  ];
  const fourCorners = {
    id: "four-corners",
    title: "Four corners",
    dur: [6000, 4500, 4500, 4500, 5500],
    steps: 4,
    html: S({
      title: "Four <em>corners</em>",
      foot: foot("Flex", "3 min"),
      body:
        `<p class="dc-lg">Walk to the corner that fits you right now.</p>` +
        `<div class="ex-corners">${CORNERS.map(
          ([w, c, n], i) =>
            `<div class="dc-card ${c}"><h3>${w}</h3>${A(i + 1, `<p class="dc-min"><b>You need:</b> ${n}</p>`, { fx: "rise" })}</div>`,
        ).join("")}</div>`,
    }),
    notes: notes(
      "ON SCREEN: Four corners: excited, curious, skeptical, worried. Each corner reveals one line about what that group needs from today.",
      "DO: Point to the four corners of the room. If space is tight, have people point to a corner or call out a word. Click once per corner and read the card aloud to that corner.",
      "ASK: \"Pick the one that is true for you right now. There is no wrong corner.\" Then ask one person per corner: \"What put you here?\"",
      "SAY: \"Everyone in this room is right. I built today for all four of you. Skeptical and worried are the corners I most want to hear from.\"",
      "TIMING: 3 minutes, Flex. Skip with the overview (O) if you are behind.",
      "IF QUIET: stay on the Skeptical card and ask the room what would help. Do not call on anyone by name.",
    ),
  };

  const changeMind = {
    id: "change-mind",
    title: "What would change your mind",
    dur: [5000, 4500, 4500, 4500, 6000],
    steps: 4,
    html: S({
      title: "What would change <em>your mind?</em>",
      foot: foot("Flex", "2 min"),
      body: `<div class="ex-mind"><div class="ex-seat"><svg class="ex-chair" viewBox="0 0 120 140" role="img" aria-label="An empty chair" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M34 12h52v58H34zM24 70h72v18H24zM34 88v40M86 88v40"/></svg><span class="dc-label dc-muted">The skeptic’s seat</span></div><ol class="ex-ev">${[
        "Your own students’ work got better.",
        "The time saved is real.",
        "Mistakes get caught, reliably.",
      ]
        .map(
          (t, i) =>
            `<li class="dc-row" data-at="${i + 1}" data-fx="rise"><i class="dc-num">${i + 1}</i><p class="dc-lg">${t}</p></li>`,
        )
        .join("")}</ol>${A(4, `<p class="dc-card gold ex-yours"><b>What would change yours?</b> Tell a neighbor, then the room.</p>`, { cls: "ex-yw", fx: "rise" })}</div>`,
    }),
    notes: notes(
      "ON SCREEN: An empty chair, the skeptic's seat, and three kinds of evidence that could move a skeptic: your own students' work got better, the time saved is real, mistakes get caught reliably.",
      "DO: Sit in the chair, or point at it. Click once per kind of evidence. At the last click, ask the room to name theirs.",
      "ASK: \"What would you need to see? Say it to a neighbor first, then I will take two.\" Write the answers where the room can see them if you can.",
      "SAY: \"Skepticism is a good professional habit. This PD builds the three things on the screen: you will check your own class's work, time yourself, and catch mistakes with F.A.C.T.\"",
      "TIMING: 2 minutes, Flex. Skip with the overview (O) if you are behind.",
      "IF QUIET: offer one of your own that is not on the screen and ask if anyone shares it.",
    ),
  };

  const HQ = [
    /replace teachers/i,
    /cheating or lazy/i,
    /detectors/i,
    /allowed to use/i,
  ].map(faqBy);
  /* the FAQ answers are written for the facilitator; the screen shows the first sentences that speak to teachers */
  const HQ_KEEP = [2, 3, 3, 3];
  const HQ_TAIL = ["", "", "", " Check current City Schools guidance."];
  const hqText = (f, i) =>
    f.a.split(/(?<=[.?!])\s+/).slice(0, HQ_KEEP[i]).join(" ") + HQ_TAIL[i];
  const hardQuestions = {
    id: "hard-questions",
    title: "Hard questions, honest answers",
    dur: [5000, 7500, 7500, 7500, 7500],
    steps: 4,
    pages: [1, 2, 3, 4],
    html: S({
      title: "Hard questions, <em>honest answers</em>",
      foot: foot("Flex", "3 min"),
      body: `<div class="ex-hq"><ol class="ex-hq-list">${HQ.map(
        (f, i) => `<li class="dc-row"><i class="dc-num">${i + 1}</i><p class="dc-min">${f.q}</p></li>`,
      ).join("")}</ol><div class="ex-stack ex-hq-ans"><p class="dc-lg ex-hd" data-at="0" data-until="1">Pick one, or take one from the room.</p>${HQ.map(
        (f, i) => A(i + 1, `<p class="dc-min">${hqText(f, i)}</p>`, { cls: "dc-card sky", until: i + 2 }),
      ).join("")}</div></div>`,
    }),
    on: {
      enter(api, s) {
        hqSync(api, s);
      },
      step(api, s) {
        hqSync(api, s);
      },
    },
    notes: notes(
      "ON SCREEN: Four questions teachers actually ask. Click to reveal one honest answer at a time. The answers come from the facilitator FAQ.",
      "DO: Click once per question, in order. Read the answer aloud, then add one sentence of your own. Ask the room which one they most want first and say you will get to as many as time allows.",
      "ASK: \"Which of these have you been asked, or asked yourself?\" After each answer: \"What would you add?\"",
      "SAY: Say what you believe and say what is uncertain. For anything about approved tools or student information, say \"follow City Schools guidance\" and do not guess at policy.",
      "TIMING: 3 minutes, Flex, about 45 seconds per question. Skip with the overview (O) if you are behind.",
      "IF QUIET: start with the detectors question. It surprises people, and it is the one with a clear research answer.",
    ),
  };
  function hqSync(api, s) {
    api.$$(".ex-hq-list li").forEach((li, i) => li.classList.toggle("on", i + 1 === s));
  }

  const MON = ["diff-3", "family", "esol-all"].map((id) => TK.starters.find((x) => x.id === id));
  const monday = {
    id: "monday",
    title: "Pick one for Monday",
    dur: [5000, 4500, 4500, 4500, 6000],
    steps: 4,
    html: S({
      title: "Pick one <em>for Monday</em>",
      foot: foot("Flex", "1 min"),
      body:
        `<div class="dc-cols ex-mon" style="--n:3">${MON.map((m, i) => {
          const [who, what] = m.label.split(": ");
          return A(i + 1, `<span class="dc-pill">${who}</span><h3>${what.charAt(0).toUpperCase() + what.slice(1)}</h3>`, { cls: "dc-card sky", fx: "rise" });
        }).join("")}</div>` +
        A(4, `<p class="dc-lg">Each one has a ready R.T.C.F. starter. Tell a neighbor which one you will try first.</p>`, { fx: "rise" }),
    }),
    notes: notes(
      "ON SCREEN: Three small jobs to try on Monday: one text at three routes, a family update, sentence frames for multilingual learners. The starters come from the shared toolkit.",
      "DO: Click once per job and name it. At the last click, ask for fingers, one to three.",
      "ASK: \"Which one would save you the most time next week? Fingers: one, two, three.\" Then: \"Tell a neighbor when you will try it.\"",
      "SAY: \"You do not need a plan for everything. Pick one job, run it once, check it, and keep the prompt that worked.\"",
      "TIMING: 1 minute, Flex. Skip with the overview (O) if you are behind.",
      "IF QUIET: pick the family update yourself and say how long it takes you now.",
    ),
  };

  const nextParking = {
    id: "next-parking",
    title: "Parking lot and what you leave with",
    dur: [5500, 5500, 7000],
    steps: 2,
    html: S({
      title: "Parking lot <em>and what you leave with</em>",
      foot: foot("Core", "0 to 1 min"),
      body:
        `<p class="dc-card gold ex-park"><b>Questions parking lot.</b> One question per sticky note. Put it on the wall on your way out.</p>` +
        `<div class="dc-cols ex-next ex-leave" style="--n:2">` +
        A(1, `<span class="dc-pill ex-bigpill">Session 1</span><p class="dc-min">Five things you made, including a lesson and an exit ticket.</p>`, { cls: "dc-card sky", fx: "rise" }) +
        A(2, `<span class="dc-pill navy ex-bigpill">Session 2</span><p class="dc-min">A Gem you tested, and the habit of checking its sources.</p>`, { cls: "dc-card cream", fx: "rise" }) +
        `</div>`,
    }),
    notes: notes(
      "ON SCREEN: The questions parking lot, then what each session sends you home with: Session 1, five things you made. Session 2, a tested Gem and a source-checking habit.",
      "DO: Hold up a stack of sticky notes. Click once for each session and read the one-line promise.",
      "ASK: \"Anything that does not fit today? Write it down and park it.\"",
      "SAY: \"Parked questions are answered in the sessions. Nothing gets lost.\" Only say this if you will actually collect the notes.",
      "TIMING: 0 to 1 minute, Core. If you are running long, show it, say the two promises, and move on. Receipts follows for Q&A.",
      "IF QUIET: no response needed. This slide is a handoff, not a discussion.",
    ),
  };

  const INSERT = {
    title: [dailyAi],
    "receipts-2": [guessFirst],
    "dawn1-3": [schoolDay],
    "dawn1-4": [risks],
    dawn3: [fourCorners, changeMind, hardQuestions, monday],
    "bridge-2": [nextParking],
  };

  const beats = [
    E.officeBeat("office", E.officeStates.OST, {
      title: "The Default",
      html: E.officeHTML(),
      pages: [0, 3, 4],
      dur: [3000, 6200, 6200, 6200, 5200],
      notes:
        'Open on this exact slide. Let them recognize it: every PD deck they have ever sat through.\n\nPress → and let the slide start editing itself. It rewrites the agenda, shortens the forecast window, and the chart gets away from it.\n\nLine to land: "That is what planning for AI looks like. The outlook keeps getting shorter."',
    }),
    {
      id: "title",
      title: "Intelligence explosion",
      dc: { layout: "title" },
      dur: [3500, 5000],
      html: cover,
      steps: 1,
      notes:
        "Title card. Slow down here. The room just watched a slide lose control of its own forecast.\n\nFrame: this is not hype and it is not doom. It is arithmetic plus a few claims serious people argue about. We will mark which is which.",
    },
    {
      id: "linear",
      title: "Intuition is linear",
      dur: [5000, 5000],
      steps: 1,
      html: S({
        title: "Your intuition is a <em>straight line.</em>",
        body:
          X.linear() +
          `<p class="dc-lg ex-center" data-at="1" data-fx="blur">Tomorrow is today, plus a little.</p>`,
      }),
      notes:
        "Human brains extrapolate in straight lines. It served us for 200,000 years: the harvest next year looks like this year.\n\nPause on the dashed line. That is the forecast most of us carry around about technology.",
    },
    {
      id: "penny",
      title: "A penny that doubles",
      dur: [4500, 4500, 4500, 8000],
      steps: 3,
      html: S({
        title: "A penny that <em>doubles every day.</em>",
        body: pennyBody,
      }),
      on: {
        enter(api, s) {
          pennyWire(api).set(DAYS[s], false);
        },
        step(api, s) {
          pennyWire(api).set(DAYS[s], !X.quick(api));
        },
      },
      notes:
        "Warm-up the intuition with something every teacher can say in their sleep. A penny, doubled each day for 30 days.\n\nDay 10: $5.12. Day 20: $5,242.88. Day 30: $5,368,709.12. (2^29 cents = 536,870,912 cents.)\n\nINTERACTIVE: After Day 30 lands, ask the room: 'On what day was the pot HALF full?' Most people guess Day 15 or 20. Click 'Half the money?' on the slide; it jumps to Day 29 to show $2,684,354.56 — half the entire month happens on the second-to-last day.",
    },
    {
      id: "bend",
      title: "The bend",
      dur: [6500, 8000],
      steps: 1,
      html: S({
        title: "The <em>bend</em>",
        body: cols(
          stack(
            `<p class="dc-lg" data-at="0" data-until="1">At first, an exponential looks like nothing.</p>` +
              A(
                1,
                `<p class="dc-lg">Then it leaves the page.</p><div class="ex-stat"><span data-xc="5" data-suf="×">5×</span></div><p class="dc-min">per year, the growth in training compute for frontier language models since 2020 (Epoch AI)</p>`,
                { fx: "left" },
              ),
          ),
          X.bend("a"),
        ),
      }),
      on: {
        enter(api, s) {
          X.bendCtl(api.$(".ex-svg")).set(0);
          X.counters(api, s, true);
        },
        step(api, s) {
          X.counters(api, s);
        },
      },
      notes:
        "The key image: early in an exponential, the line sits under the straight line. That is why it is so easy to dismiss.\n\nStep 2: 5 to the 10th power is 9,765,625. Say clearly: this is arithmetic about a trend, not a prediction that the trend holds. Compute is one input; limits on chips, power and data are real.\n\nStep 3: the log-scale trick. Straight on a log chart means a constant multiplier every period.",
    },
    {
      id: "bend-2",
      title: "A straight line on a log scale",
      dur: 9000,
      steps: 0,
      html: S({
        title: "Straight on a <em>log scale</em>",
        body: cols(
          `<p class="dc-lg">On a log scale it is a straight line. That is the whole problem: your eye reads the wrong chart.</p>`,
          X.bend("b"),
        ),
      }),
      on: {
        enter(api) {
          const c = X.bendCtl(api.$(".ex-svg"));
          if (X.quick(api)) return c.set(1);
          api.after(900, () => c.to(1, 2400));
        },
      },
      notes:
        "The chart changes ruler. Same data, now on a log scale: the curve becomes a straight line, and the straight dashed line flattens. Straight on a log chart means a constant multiplier every period. Your eye reads the wrong chart.",
    },
    {
      id: "bend-3",
      title: "Ten years of 5x",
      dur: 9000,
      steps: 0,
      html: S({
        title: "Ten years of <em>5×</em>",
        body: cols(
          `<div class="ex-stat"><span data-xc="9765625" data-pre="×" data-dur="2.2">×9,765,625</span></div><p class="dc-min">in ten years, if 5× a year held. Arithmetic, not a forecast.</p>` +
            plain(
              "Growth that multiplies looks flat at first, then shoots up. That is why it is easy to miss until it is everywhere.",
            ),
          X.bend("c", true),
        ),
      }),
      on: {
        enter(api, s) {
          X.bendCtl(api.$(".ex-svg")).set(1);
          X.counters(api, s, true);
        },
      },
      notes:
        "5 to the 10th power is 9,765,625. Say clearly: this is arithmetic about a trend, not a prediction that the trend holds. Compute is one input; limits on chips, power and data are real.",
    },
    {
      id: "receipts",
      title: "Three numbers worth trusting",
      dur: [4500, 5500, 7000],
      steps: 2,
      html: S({
        title: "Three numbers worth <em>trusting.</em>",
        body: `<div class="dc-cols ex-cards" style="--n:3">${[
          [
            '<span data-xc="280" data-suf="×">280×</span>',
            "cheaper to run GPT-3.5-level AI between November 2022 and October 2024.",
            "Stanford AI Index, 2025",
          ],
          [
            '<span data-xc="5" data-suf="×">5×</span>',
            "more training compute each year for frontier language models, since 2020.",
            "Epoch AI",
          ],
          [
            "3–4 mo",
            "now between doublings of the task length AI can finish. The long-run figure is 7 months.",
            "METR, January 2026",
          ],
        ]
          .map(([n, t, s], i) =>
            A(
              i,
              `<div class="ex-n">${n}</div><p class="dc-min">${t}</p><p class="dc-foot dc-muted">${s}</p>`,
              { cls: "dc-card", fx: "rise" },
            ),
          )
          .join("")}</div>`,
      }),
      on: {
        enter(api, s) {
          X.counters(api, s, true);
        },
        step(api, s) {
          X.counters(api, s);
        },
      },
      notes:
        "Three receipts, each with a named source.\n\n280x: price of reaching a fixed capability level (GPT-3.5-class on MMLU), $20 per million tokens in Nov 2022 vs about $0.07 in Oct 2024, from the Stanford AI Index 2025. It measures cost of a fixed capability, not any one vendor price list.\n\n5x per year: Epoch AI, training compute of frontier language models since 2020.\n\nMETR: 7-month doubling over 2019-2025, and roughly 3 to 4 months for recent models in the January 2026 update (TH1.1). METR itself notes the trend is sensitive to task mix. Check metr.org for anything newer before you present.",
    },
    {
      id: "receipts-2",
      title: "What the three numbers add up to",
      dur: [4000, 4500, 4500, 6000],
      steps: 3,
      html: S({
        title: "What the numbers <em>add up to</em>",
        body:
          `<div class="ex-label-row"><b class="dc-label ex-plainlabel">In plain words</b></div>` +
          [
            ["280×", "Running AI keeps getting cheaper,"],
            ["5×", "the computers that train it keep getting bigger,"],
            [
              "3–4 mo",
              "and the jobs it can finish on its own keep getting longer.",
            ],
          ]
            .map(([n, t], i) =>
              A(
                i + 1,
                `<span class="dc-pill ex-pillw">${n}</span><p class="dc-lg">${t}</p>`,
                { cls: "dc-row ex-prow2", fx: "rise" },
              ),
            )
            .join(""),
      }),
      notes:
        "Say it in one breath, the way you would to a colleague at lunch: running AI keeps getting cheaper, the computers that train it keep getting bigger, and the jobs it can finish on its own keep getting longer. One number for each part.",
    },
    {
      id: "stairs1",
      title: "How long can AI work alone?",
      dur: [6500, 6000, 6500],
      steps: 2,
      html: S({
        title: "How long can an AI work on its <em>own?</em>",
        body:
          cols(
            stack(
              `<p class="dc-lg" data-at="0" data-until="1">METR measures the longest task a model finishes half the time.</p>` +
                `<p class="dc-lg" data-at="1" data-until="2">Seconds, in 2019. Minutes, by 2023.</p>` +
                `<p class="dc-lg" data-at="2">About an hour, by 2025. <span class="ex-res"></span></p>`,
            ) + `<p class="dc-foot dc-muted">METR · 50% time horizon</p>`,
            X.stairs(370, false, "", 13),
            "ex-grow",
          ) +
          stack(
            A(
              0,
              `<p class="dc-min">Before we reveal it — what does the room guess for 2025?</p><div class="ex-btns"><button class="dc-label" data-g="Seconds">Seconds</button><button class="dc-label" data-g="5 minutes">5 min</button><button class="dc-label" data-g="1 hour">1 hour</button><button class="dc-label" data-g="A full workday">Full day</button></div><p class="dc-label ex-pred-note">Tap the room’s consensus guess, then press → to check!</p>`,
              { cls: "dc-card sky ex-pred", until: 2 },
            ) +
              plain(
                "Give AI a task a person would need some time to do. This measures the longest one it can finish alone about half the time.",
                'data-at="2" data-fx="rise"',
              ),
            "ex-band",
          ),
      }),
      on: {
        enter(api, s) {
          predWire(api);
          stairsOn([
            [0, 3],
            [7, 8],
            [11, 12],
          ]).enter(api, s);
        },
        step(api, s) {
          stairsOn([
            [0, 3],
            [7, 8],
            [11, 12],
          ]).step(api, s);
        },
      },
      notes:
        'Switch from "how smart" to "how long can it work without a person." That is the measure that maps onto jobs, and onto the teacher workflow in this PD.\n\nStair 0: GPT-2 era, a couple of seconds of work. 2023: minutes. 2025: around an hour. Keep the climber moving; the sky changes as we go up.',
    },
    {
      id: "stairs2",
      title: "Every step is a doubling",
      dur: [6500, 6000, 8500],
      steps: 2,
      html: S({
        title: "Every step is a <em>doubling.</em>",
        body: cols(
          stack(
            `<p class="dc-lg" data-at="0" data-until="1">About every 7 months since 2019. Recently closer to every 3 or 4.</p>` +
              A(
                1,
                `<p class="dc-lg ex-hd">Keep the line going.</p><p class="dc-min">Hours. Then days.</p>`,
                { until: 2 },
              ) +
              A(
                2,
                `<p class="dc-lg ex-hd"><span class="nw">A workday.</span> <span class="nw">A week.</span> <span class="nw">A month.</span></p><p class="dc-min">A workday: passed in early 2026 tests. A week and a month: projections, not promises.</p>`,
              ),
          ) +
            plain(
              "Each step means AI can work on its own about twice as long as the step before.",
            ),
          X.stairs(640, true, "Each step: a doubling"),
        ),
      }),
      on: {
        enter(api, s) {
          stairsOn([
            [11, 15],
            [11, 18],
            [14, 21],
          ]).enter(api, s);
        },
        step(api, s) {
          stairsOn([
            [11, 15],
            [11, 18],
            [14, 21],
          ]).step(api, s);
        },
      },
      notes:
        "The staircase is a log scale: each step is one doubling of task length. Solid steps are measured. Ghost steps are the extrapolation.\n\nUpdate (checked December 2026): the workday step already arrived. METR estimated Claude Opus 4.6 at roughly 12 to 14.5 hours in February-March 2026 and said that is near the limit of what its task suite can measure. METR's latest trend estimate is a doubling about every 3.6 months. At that pace, a week-long task is a 2027 question; at the older 7-month pace, later. Newer per-model numbers circulate in the press; quote only figures you can find on metr.org.\n\nSay out loud: the label says projection. The point is the shape of the line, not the dates.",
    },
    {
      id: "loop1",
      title: "Now point it at itself",
      dur: [4500, 4500, 4500, 4500, 6000],
      steps: 4,
      html: S({
        title: "Now point it at <em>itself.</em>",
        body: cols(
          `<ul class="dc-list ex-loop-list"><li data-at="1">AI writes code.</li><li data-at="2">Code trains AI.</li><li data-at="3">Better AI writes better code.</li><li data-at="4"><em>Every lap is shorter than the last.</em></li></ul>` +
            plain(
              "AI is starting to help build the next, better AI. Each round makes the next round faster.",
              'data-at="4" data-fx="rise"',
            ),
          X.loop(4),
        ),
      }),
      on: {
        enter(api, s) {
          loopSync(api, s);
        },
        step(api, s) {
          loopSync(api, s);
        },
      },
      notes:
        "This is the feedback loop at the heart of the intelligence explosion.\n\nAI is already helping write the code, design the chips and run the experiments that produce the next AI. Each lap of the ring speeds up as you step through.\n\nThe diagram is an illustration of the argument, not a measurement of cycle times.",
    },
    {
      id: "loop2",
      title: "Intelligence explosion",
      dur: 9000,
      steps: 0,
      html: S({
        title: "Intelligence <em>explosion.</em>",
        body: cols(
          `<p class="ex-quote">Build a machine that out-thinks us, I. J. Good argued in 1965, and it can design a better one. After that, the loop runs without us.</p><p class="dc-foot dc-muted">I. J. Good, "Speculations Concerning the First Ultraintelligent Machine," 1965</p>`,
          X.loop(),
        ),
      }),
      on: {
        enter(api) {
          const sv = api.$(".ex-loop");
          X.loopSet(sv, [0, 1, 2, 3, 4]);
          X.orbit(api, sv);
        },
      },
      notes:
        "The idea is 60 years old. It came from a mathematician who worked with Turing at Bletchley Park.\n\nWhat changed is that the loop no longer sounds like science fiction: the first laps are visible in how labs build software and run research.",
    },
    {
      id: "swarm",
      title: "Not one genius",
      dur: [4200, 4200, 7500],
      steps: 2,
      html: S({
        title: "Not <em>one genius</em>",
        body: cols(
          [
            ["1", "1", "copy of a model, working on your problem."],
            ["1,000", "1000", "copies, by the afternoon."],
            ["1,000,000", "1000000", "copies, thinking in parallel."],
          ]
            .map(([t, n, d], i) =>
              A(
                i,
                `<div class="ex-stat xl"><span data-xc="${n}" data-dur="${i + 1}">${t}</span></div><p class="dc-lg">${d}</p>`,
                {
                  until: i + 1 > 2 ? null : i + 1,
                },
              ),
            )
            .join("")
            .replace(/^/, '<div class="ex-stack">') +
            "</div>" +
            `<p class="dc-label dc-muted">illustrative, not a measurement</p>`,
          X.swarmCanvas(),
        ),
      }),
      on: {
        enter(api, s) {
          swarmSync(api, s);
          X.counters(api, s, true);
        },
        step(api, s) {
          swarmSync(api, s);
          X.counters(api, s);
        },
      },
      notes:
        'The second half of the argument: scale. A person takes 20 years to train and cannot be duplicated. A model can be copied as many times as there is hardware to run it.\n\nThe counter is illustrative. The phrase "country of geniuses in a datacenter" is Dario Amodei\'s, from his 2024 essay.',
    },
    {
      id: "swarm-2",
      title: "Software copies. People do not.",
      dc: SEC("navy"),
      dur: [4500, 7500],
      steps: 1,
      html: S({
        title: "Software copies. <em>People do not.</em>",
        body: A(
          1,
          `<p class="ex-quote ex-qc">"A country of geniuses in a datacenter."</p><p class="dc-foot">Dario Amodei, "Machines of Loving Grace," 2024</p>`,
          { fx: "rise" },
        ),
      }),
      notes:
        'Say it slowly: software copies, people do not. Then step to the phrase "a country of geniuses in a datacenter," Dario Amodei\'s, from his 2024 essay. A person takes 20 years to train and cannot be duplicated; a model can be copied as many times as there is hardware to run it.',
    },
    {
      id: "paper1",
      title: "A century, compressed",
      dur: [8500, 7000, 7000],
      steps: 2,
      html: S({
        title: "A century, <em>compressed.</em>",
        body:
          X.century() +
          stack(
            A(
              1,
              `<p class="dc-lg">Some lab leaders argue that 50 to 100 years of biology could fit inside 5 to 10.</p><p class="dc-foot dc-muted">Amodei, 2024. An argument, not a result.</p>`,
              { until: 2 },
            ) +
              A(
                2,
                `<p class="dc-lg">Same amount of discovery. One decade of calendar.</p>`,
              ),
          ),
      }),
      notes:
        "Scroll the century: penicillin, the transistor, DNA, the Moon, the web, the genome, deep learning, ChatGPT. About 100 years of landmarks.\n\nThe claim, from Dario Amodei's essay: if AI can do much of the research, the pace of discovery in biology could compress by an order of magnitude. Label it as an argument. Many scientists doubt the speed; the bottleneck may be experiments, not thinking.",
    },
    {
      id: "horizon1",
      title: "The horizon",
      dc: SEC("navy"),
      dur: [6000, 9000],
      steps: 1,
      html: S({
        title: "Past here, <em>the maps stop.</em>",
        body:
          X.horizon() +
          A(
            1,
            `<p class="ex-sec">Nobody can forecast what a system smarter than its forecasters does next. Not the labs. Not the critics. Not this slide.</p>`,
            { fx: "blur" },
          ),
      }),
      notes:
        "Honesty beat. Name the uncertainty before someone in the room does.\n\nWhat is unknown: the date, whether the trend slows at energy or data or chip limits, and who controls the systems. Say it plainly and then keep going.",
    },
    {
      id: "horizon2",
      title: "Date vs direction",
      dur: 9000,
      steps: 0,
      html: S({
        title: "The date is a debate. <em>The direction is the story.</em>",
        body:
          X.direction() +
          `<p class="dc-min ex-hz">AI 2027, by Daniel Kokotajlo and colleagues, sketches one scenario: coding automated in 2027, AI research soon after. Critics think that is too fast. The authors call it one possible future.</p>`,
      }),
      notes:
        "Balance without hedging the main point. AI 2027 is a scenario document. Reviews so far say its direction has held up better than its timing, and some commentators put its timelines 12 to 18 months too aggressive. The authors say it is one possible future.\n\nYour line: argue about the date all you like. Plan for the direction.",
    },
    {
      id: "dawn1",
      title: "Tuesday, 7:45 a.m.",
      dur: [5500, 7000],
      steps: 1,
      html: S({
        title: "Now it is <em>Tuesday, 7:45 a.m.</em>",
        body: cols(
          `<ul class="dc-list ex-dawn-list" data-at="1" data-fx="rise"><li>Sunday planning, back in an hour.</li><li>Feedback that took a week, by the bell.</li><li>A note home, in every family’s language.</li></ul>`,
          X.sun(),
          "ex-dawn",
        ),
      }),
      notes:
        "Land the plane. Bring them back to their own room.\n\nWhat gets faster: planning, feedback, translation. What does not: knowing the child. Bloom's 2 sigma problem (1984): one-to-one tutoring beat group instruction by about two standard deviations, and the problem was cost. AI may change the cost. It does not change who decides what is right.\n\nStep 5 (TURN & TALK, 60 seconds; press W for the quick timer): each person names one Tuesday task they would hand to AI for a first draft, and one they would never hand off, with a reason. Take two answers from the room. Listen for the 'never' answers: they are the judgment calls F.A.C.T. and the traffic light protect on the next two slides.",
    },
    {
      id: "dawn1-2",
      title: "Knowing a child does not speed up",
      dur: 12000,
      steps: 0,
      html: S({
        title: "Knowing a child does not speed up.",
        body: cols(
          `<p>Bloom, 1984: students tutored one-to-one landed about two standard deviations above classroom peers. We never had enough tutors.</p>`,
          X.bells(),
        ),
      }),
      notes:
        "Bloom's 2 sigma problem (1984): one-to-one tutoring beat group instruction by about two standard deviations, and the problem was cost. Read the two curves: the tutored group sits about two standard deviations to the right. We never had enough tutors.",
    },
    {
      id: "dawn1-3",
      title: "That part is still you",
      dc: SEC("blue"),
      dur: [4500, 8000],
      steps: 1,
      html: S({
        title: "That part is <em>still you.</em>",
        body: A(
          1,
          `<p class="ex-sec">AI can make the tutor affordable. Someone still has to decide what is right for the kid.</p>`,
          { fx: "rise" },
        ),
      }),
      notes:
        "Pause on the headline, then the line under it. AI may change the cost of a tutor. It does not change who decides what is right for the child.",
    },
    {
      id: "dawn1-4",
      title: "Turn and talk",
      dur: 12000,
      steps: 0,
      html: S({
        cls: "ex-mid", title: "Turn <em>&amp; talk</em>", body:
          `<span class="dc-pill ex-bigpill">60 seconds · with a neighbor</span>` +
          `<div class="dc-cols ex-tt" style="--n:2"><div class="dc-card sky"><h3>Hand it off</h3><p>One Tuesday task you would let AI draft first.</p></div><div class="dc-card cream"><h3>Keep it human</h3><p>One you never would. Say why.</p></div></div>`,
      }),
      notes:
        "TURN & TALK, 60 seconds; press W for the quick timer. Each person names one Tuesday task they would hand to AI for a first draft, and one they would never hand off, with a reason. Take two answers from the room. Listen for the 'never' answers: they are the judgment calls F.A.C.T. and the traffic light protect on the next two slides.",
    },
    {
      id: "dawn2",
      title: "F.A.C.T.",
      dur: [5000, 4500, 4500, 4500, 6500],
      steps: 4,
      html: S({
        title: "Four checks that outlast <em>every model release.</em>",
        body: `<div class="dc-cols ex-facts" style="--n:4">${[
          ["F", "Format", "Does the output fit the task?", "blue"],
          [
            "A",
            "Accuracy",
            "Verify math, facts, sources, and translations.",
            "navy",
          ],
          ["C", "Context", "Does it fit the curriculum and learners?", "green"],
          ["T", "Thinking", "Does it preserve student reasoning?", "gold"],
        ]
          .map(([L, w, d, c], i) => fact(L, w, d, c, i + 1))
          .join("")}</div>`,
      }),
      notes:
        "From Session 2: the F.A.C.T. review. Format, Accuracy, Context, Thinking.\n\nWhy it is here: every model release changes what the tool can do. None of them changes these four questions. The Thinking check matters most: if the AI did the reasoning, the student did not.",
    },
    {
      id: "dawn3",
      title: "Traffic lights",
      dur: [4500, 5500, 5500, 5500],
      steps: 3,
      html: S({
        title: "The same tools are reaching <em>your students.</em>",
        body: `<div class="dc-cols ex-lights" style="--n:3">${[
          [
            "red",
            "Red: AI off",
            "Independent checks, tests, or tasks where the student must show unaided thinking.",
          ],
          [
            "yellow",
            "Yellow: ask first",
            "Teacher names the permitted tool and support, such as brainstorming or feedback.",
          ],
          [
            "green",
            "Green: permitted when assigned",
            "Practice or access supports with a district-enabled, age-appropriate tool. Students disclose its use.",
          ],
        ]
          .map(([c, t, d], i) => light(c, t, d, i + 1))
          .join("")}</div>`,
      }),
      notes:
        "The Traffic-Light AI Use Matrix. Tell students the color before the assignment starts.\n\nRed protects independent thinking. Yellow is assigned thought-partner use. Green is assigned practice or access, with a district-enabled age-appropriate tool, and students disclose.",
    },
    E.officeBeat("finale", E.officeStates.FST, {
      title: "The slide edits itself back",
      html: E.officeHTML(),
      pages: [1, 2, 3],
      dur: [5500, 5000, 6500, 9000],
      auto: E.officeStates.FST[1],
      notes:
        'We are back on the default slide. It is the same slide, still in its Hold on. state. Wait a beat, and it rewrites itself, this time with you in it.\n\nStep 1: it collapses to one action. Step 2: it clears and types the last line.\n\nClose on silence after "Your move."',
    }),
    {
      id: "bridge",
      title: "AI drafts. You decide.",
      dc: SEC("blue"),
      dur: 7000,
      steps: 0,
      html: S({
        title: "AI drafts. <em>You decide.</em>",
        body: `<p class="ex-sec">You don’t need to understand the math to use this well.</p>`,
      }),
      notes:
        'Bridge into the sessions. Say it plainly: you do not need to follow the math on the earlier slides to use these tools well. The curve tells us the tools will keep changing; your judgment is the part that lasts.\n\nStep 1: Session 1, Plan and Differentiate. Prompts with R.T.C.F., privacy, and checking every draft.\n\nStep 2: Session 2, Beyond Prompts. Build a Gem, test it, fix it, check a source.\n\nLine to land: "AI drafts. You decide." Then move into Session 1. The Receipts slide follows if you want it up during Q&A.',
    },
    {
      id: "bridge-2",
      title: "What comes next",
      dur: [6000, 9000],
      steps: 1,
      html: S({
        cls: "ex-mid", title: "What comes <em>next</em>", body:
          `<div class="dc-cols ex-next" style="--n:2">` +
          A(
            0,
            `<span class="dc-pill ex-bigpill">Session 1</span><h3>Plan and Differentiate</h3><p class="dc-min">Write clear R.T.C.F. prompts, keep student data private, and check every draft before it reaches students.</p>`,
            { cls: "dc-card sky", fx: "rise" },
          ) +
          A(
            1,
            `<span class="dc-pill navy ex-bigpill">Session 2</span><h3>Beyond Prompts</h3><p class="dc-min">Build a reusable Gem, test it against counts you made, and check what a source really says.</p>`,
            { cls: "dc-card cream", fx: "rise" },
          ) +
          `</div>` +
          A(
            1,
            `<input class="ex-bw-in" type="text" placeholder="One word leaving this keynote… (Enter)" aria-label="One word leaving this keynote"><div class="ex-bw-pills"></div>`,
            { cls: "ex-bw", fx: "rise" },
          ),
      }),
      on: {
        enter(api) {
          wordWire(api);
        },
      },
      notes:
        "Step 1 (first card): Session 1, Plan and Differentiate. Prompts with R.T.C.F., privacy, and checking every draft.\n\nStep 2 (second card and the word bar): Session 2, Beyond Prompts. Build a Gem, test it, fix it, check a source. Invite one word leaving this keynote; type it in and press Enter.\n\nThen move into Session 1. The Receipts slide follows if you want it up during Q&A.",
    },
    {
      id: "sources",
      title: "Receipts",
      dur: 20000,
      steps: 0,
      html: S({
        title: "Receipts.",
        body:
          `<p class="dc-label">Figures as of the January–February 2026 sources below. Check for newer data before you present.</p>` +
          `<ul class="dc-list ex-src dc-label">` +
          src(
            "METR",
            "Time Horizon 1.1",
            "",
            "metr.org/blog/2026-01-29-time-horizon-1-1",
          ) +
          src(
            "METR",
            "Impact of modelling assumptions on time horizon results",
            ", March 2026",
            "metr.org/notes/2026-03-20-impact-of-modelling-assumptions-on-time-horizon-results",
          ) +
          src(
            "METR",
            "Measuring AI Ability to Complete Long Tasks",
            ", 2025",
            "arxiv.org/abs/2503.14499",
          ) +
          src(
            "Epoch AI",
            "Training compute of frontier AI models grows by 4–5x per year",
            "",
            "epoch.ai/trends/compute",
          ) +
          src(
            "Stanford HAI",
            "AI Index 2025",
            "",
            "hai.stanford.edu/ai-index/2025-ai-index-report",
          ) +
          `</ul>`,
      }),
      notes:
        "Backup slide. Leave it up during Q&A.\n\nEvery number on the deck comes from one of these. The METR, Epoch and Stanford figures were checked against the primary pages in November 2026, and the METR staircase again in December 2026; the forecasts (AI 2027, Amodei) are arguments, and the deck labels them that way.",
    },
    {
      id: "sources-2",
      title: "Receipts for the arguments",
      dur: 20000,
      steps: 0,
      html: S({
        title: "Receipts for <em>the arguments.</em>",
        body:
          `<ul class="dc-list ex-src dc-label">` +
          src("AI Futures Project", "AI 2027", "", "ai-2027.com") +
          src(
            "I. J. Good",
            "Speculations Concerning the First Ultraintelligent Machine",
            ", 1965",
          ) +
          src(
            "Dario Amodei",
            "Machines of Loving Grace",
            ", October 2024",
            "darioamodei.com",
          ) +
          src(
            "Benjamin Bloom",
            "The 2 Sigma Problem",
            ", Educational Researcher, 1984",
          ) +
          `</ul>`,
      }),
      notes:
        "Backup slide, second half of the sources. These are the forecasts and the research behind the arguments: AI 2027, Good, Amodei and Bloom. The deck labels the forecasts as arguments. Leave it up during Q&A.",
    },
  ];

  E.deck({
    title: "The Intelligence Explosion · AI for the Classroom",
    beats: beats.flatMap((b) => [b, ...(INSERT[b.id] || [])]),
    hint: "arrow keys to move  ·  A autoplay  ·  M sound  ·  F fullscreen  ·  N notes  ·  O overview",
  });
})();
