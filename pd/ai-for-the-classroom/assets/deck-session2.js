/* Session 2: Beyond Prompts. Two things: a saved helper (Gem) and a 10-minute reteach lesson you checked.
   Task slides come from activities.js (PD.task); the demo and vote slides from live-s2.js; the table from live-s2-more.js.
   The plan at the bottom is the timing table: PD.run throws if it does not add up to 70. */
(function () {
  const PD = window.PD,
    DC = window.DC,
    S2 = window.S2DATA,
    L = window.LIVE_S2;
  if (!L || !S2) throw new Error("deck-session2.js needs live-s2.js and live-s2-more.js loaded first");
  const slide = (o) => DC.slide(Object.assign({ cls: "roomy" }, o));
  const note = (head, ...lines) => `${head} · {T}\n${lines.join("\n")}`;
  const beat = (o) => PD.beat(o);
  const cards = (items) =>
    `<div class="s2-two">${items
      .map(
        ([h, p, c], i) =>
          `<div class="dc-card ${c}" data-at="${i + 1}" data-fx="${i ? "right" : "left"}"><h3>${h}</h3><p>${p}</p></div>`,
      )
      .join("")}</div>`;

  const welcome = beat({
    id: "welcome",
    title: "Beyond Prompts",
    dc: { layout: "title" },
    dur: [6000],
    notes: note(
      "OPEN · title slide",
      "DO: Hand out the handout. Ask people to open Gemini and sign in.",
      "SAY: 'No experience with Gems is needed. Anyone who missed Session 1 can use the two-minute catch-up. Each time, use one loop: goal, draft, check, keep.'",
      "BRIDGE OUT: 'Here are the two things you leave with.'",
    ),
    html: DC.cover({
      title: "Beyond Prompts",
      sub: "Session 2: Build a helper. Check its work.",
      lines: [DC.presenter.name, DC.presenter.school],
    }),
  });

  const today = beat({
    id: "today",
    title: "Today you make two things",
    steps: 2,
    dur: [4000, 6000, 6000],
    notes: note(
      "OPEN · two things",
      "SAY: 'One helper you set up once. One short reteach lesson it writes, which you check.'",
      "ASK: 'Fist to five: could you tell when an AI answer is wrong?' You ask again at the end.",
      "BRIDGE OUT: 'Your helper reads class results. So first: what never goes in.'",
    ),
    html: slide({
      title: "Today You Make <em>Two Things</em>",
      body:
        cards([
          ["1. A helper", "It remembers your rules, so you never retype them.", "sky"],
          ["2. A reteach lesson", "Ten minutes, built from class mistakes.", "cream"],
        ]) + `<p class="s2-punch"><b>Each time:</b> Goal → Draft → Check → Keep.</p>` +
        `<p class="s2-punch"><b>Fist to five:</b> could you tell when AI is wrong?</p>`,
    }),
  });

  const gemIntro = beat({
    id: "gem-intro",
    title: "What is a Gem",
    steps: 2,
    dur: [4000, 6000, 6000],
    notes: note(
      "BUILD · what is a Gem",
      "SAY: 'A Gem is instructions you save. It is like the note you leave a substitute.'",
      "BRIDGE OUT: 'Your participant page walks you through it in five steps: open, name, instructions, test, save.'",
      "IF ASKED: Google has announced that Gems will become \"skills\", for school accounts no sooner than June 1, 2027. Keep a copy of your words.",
    ),
    html: slide({
      title: "What Is a <em>Gem?</em>",
      sub: "A helper you set up once, inside Gemini.",
      body: cards([
        ["Without a Gem", "You retype your rules every single time.", "cream"],
        ["With a Gem", "Open it and paste. It already knows your rules.", "sky"],
      ]),
    }),
  });

  const show = beat({
    id: "show-one",
    title: "Show a partner",
    steps: 2,
    dur: [5000, 6000, 8000],
    notes: note("SHARE · show a partner", "SAY: 'Thirty seconds each, then switch. Listener: ask what they would change.'", "SAY: 'The second sentence is where your teaching lives.'", "BRIDGE OUT: 'Now make it real. Pick the day you will use it.'"),
    html: slide({
      title: "Show <em>a Partner</em>",
      body: cards([
        ["Start here", "“My helper suggested…”", "cream"],
        ["Then", "“I would change it, because my students…”", "sky"],
      ]) + `<p class="s2-punch"><b>Listener asks:</b> “What would you change?”</p>`,
    }),
  });

  const plan = beat({
    id: "plan",
    title: "Pick your day",
    dur: [6000],
    notes: note(
      "PLAN · pick a day",
      "SAY: 'Pick one day. Say it to your neighbor. Write it on your handout.'",
      "DO: Click a day on the slide as people call theirs out.",
      "BRIDGE OUT: 'Let's close where we started.'",
    ),
    html: slide({
      title: "Pick <em>Your Day</em>",
      body:
        `<div class="s2-mid"><p class="dc-card cream s2-mad">After my next exit ticket, I will open Class Helper on…</p>` +
        `<div class="s2-days">${["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => `<button type="button" class="ix-day" aria-pressed="false">${d}</button>`).join("")}</div></div>`,
    }),
    on: {
      enter(api) {
        if (api.el._days) return;
        api.el._days = true;
        api.$$(".ix-day").forEach((b) =>
          b.addEventListener("click", (e) => {
            e.stopPropagation();
            b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
          }),
        );
      },
    },
  });

  const close = beat({
    id: "close",
    title: "You can do this now",
    dc: { layout: "section", color: "navy" },
    steps: 1,
    dur: [6000, 9000],
    notes: note(
      "CLOSE · end on time",
      "SAY: 'You built a helper and checked it against counts you already knew. That check is what makes it safe to use.'",
      "CLICK, then ASK: 'Fist to five again. Could you tell when it is wrong?' Thank the room.",
    ),
    html: slide({
      title: "You Can <em>Do This Now</em>",
      body:
        `<p class="s2-next">AI drafts. You check it and decide what to teach.</p>` +
        `<p class="s2-next" data-at="1" data-fx="pop">Fist to five again. Thank you.</p>`,
    }),
  });

  /* The Gem's instructions are too long for a slide; teachers copy them from their page or handout.
     The slide shows what the Gem will do instead. */
  const gemJobs =
    `<div class="tsk-paste"><b class="dc-pill navy">Class Helper will</b>` +
    `<p>1. Count each mistake<br>2. Name the most common<br>3. Write a 10-minute reteach<br>4. Label T2, T3, T4</p></div>`;
  const T = (id, n, say, right) => PD.task(id, { n, say, right });
  PD.run({
    title: "AI for the Classroom · Session 2",
    plan: [
      ["Open", [[welcome, 1], [today, 2]]],
      ["Stay safe", [[L.redact, 3]]],
      [
        "Count first",
        [[T("s2-count", "Warm-up", "You count before the AI does. Your numbers are the answer key.", S2.sheet())], [L.countsBeat(), 3]],
      ],
      ["Task 1: Build", [[gemIntro, 3], [T("s2-gem", "Task 1 of 2", "Follow the five steps on your page: open, name, instructions, test, save. Rules go in the Gem; class results go in the chat.", gemJobs)]]],
      ["Task 2: Test", [[L.trust, 3], [T("s2-test", "Task 2 of 2", "Does it count what you counted? Check before you read the lesson. Then show a partner.")]]],
      ["Share and plan", [[show, 6], [plan, 5]]],
      ["Close", [[close, 5]]],
    ],
  });
})();
