/* Session 1: Plan and Differentiate. Three things in one Gemini chat: a lesson planned with the TEACH rubric,
   an exit ticket, an easier version.
   Task slides come from activities.js (PD.task); the live no-device moments from live-s1.js.
   The plan at the bottom is the timing table: PD.run throws if it does not add up to 70. */
(function () {
  const PD = window.PD,
    DC = window.DC;
  const K = window.LIVE_S1;
  if (!K) throw new Error("deck-session1.js needs live-s1.js loaded first");
  const { ico, ICO, beats: LB } = K;
  const at = (n, fx) => `data-at="${n}" data-fx="${fx || "rise"}"`;
  const slide = (o) => DC.slide(Object.assign({ cls: "s1-40" }, o));
  const note = (head, ...lines) => `${head} · {T}\n${lines.join("\n")}`;
  const beat = (o) => PD.beat(o);
  const rows = (items, cls = "") =>
    `<div class="k-five">${items
      .map(
        ([t, d], i) =>
          `<div class="k-row ${cls}" ${at(i + 1, "left")}><i class="dc-num">${i + 1}</i><b>${t}</b><span>${d}</span></div>`,
      )
      .join("")}</div>`;

  const welcome = beat({
    id: "welcome",
    title: "AI for the Classroom",
    dc: { layout: "title" },
    dur: [8000],
    notes: note(
      "OPEN · title slide",
      "DO: Greet people. Ask them to open a laptop and take the handout.",
      "SAY: 'No experience needed. You will make three things, and you will keep them. Each time, use one loop: goal, draft, check, keep.'",
      "BRIDGE OUT: 'Here is what those three things are.'",
    ),
    html: DC.cover({
      title: "AI for the Classroom",
      sub: "Session 1: Plan and Differentiate",
      lines: [DC.presenter.name, DC.presenter.school],
    }),
  });

  const whatIs = beat({
    id: "what-is",
    title: "What is an AI chat tool",
    steps: 5,
    dur: [4000, 6000, 6000, 6000, 6000, 6000],
    notes: note(
      "OPEN · plain words",
      "DO: Click once per card, then once for the word 'prompt', then once for the rule.",
      "SAY: 'Gemini is a chat box. You type, it writes back. It is fast, it is sometimes wrong, and it has never met your class.'",
      "SAY (last click): 'Use it for first drafts and sorting. Keep grades, private details and final decisions for yourself.'",
      "BRIDGE OUT: 'Sometimes wrong. Let's see what that looks like.'",
    ),
    html: slide({
      title: "What Is This <em>Thing?</em>",
      sub: "Gemini is an AI chat tool: you type, it writes back.",
      body:
        `<div class="k-gr k-what">${[
          ["It drafts fast", "Lessons, questions and letters in seconds.", "sky"],
          ["It can be wrong", "And sound completely sure.", "cream"],
          ["It has not met your kids", "It only knows what you type.", "sky"],
        ]
          .map((c, i) => `<div class="dc-card ${c[2]}" ${at(i + 1)}><h3>${c[0]}</h3><p>${c[1]}</p></div>`)
          .join("")}</div>` + `<p class="s1-punch" ${at(4, "pop")}><b>Prompt</b> = what you type. Plain sentences work.</p>` +
        `<p class="s1-punch" ${at(5, "pop")}><b>Good for:</b> first drafts. <b>Not for:</b> grades or private details.</p>`,
    }),
  });

  const today = beat({
    id: "today",
    title: "Today you make three things",
    steps: 3,
    dur: [4000, 3500, 3500, 5000],
    notes: note(
      "OPEN · three things",
      "DO: Click once per row.",
      "SAY: 'Three things, one chat. Each time: paste, read, save.'",
      "ASK: 'Fist to five, how sure are you with AI today?' Remember the room. You ask again at the end.",
      "BRIDGE OUT: 'First, what is this tool we are using?'",
    ),
    html: slide({
      title: "Today You Make <em>Three Things</em>",
      body:
        rows([
          ["A lesson", "15 minutes, planned with TEACH"],
          ["An exit ticket", "with an answer key"],
          ["An easier version", "for students who need it"],
        ]) + `<p class="s1-punch"><b>Each time:</b> Goal → Draft → Check → Keep.</p>` +
        `<p class="tk-stuck dc-label"><b>Fist to five:</b> how sure are you with AI today?</p>`,
    }),
  });

  const rules = beat({
    id: "guardrails",
    title: "Three rules",
    steps: 3,
    dur: [4000, 6000, 6000, 6000],
    notes: note(
      "STAY SAFE · three rules",
      "DO: Click once per rule and read it.",
      "SAY: 'Names stay out. You check it. You decide.'",
      "SAY: 'This page saves check-ins in this browser. Anything pasted into Gemini follows your district Google account rules.'",
      "BRIDGE OUT: 'Let's practice rule one. Is each of these safe to paste?'",
    ),
    html: slide({
      title: "Three <em>Rules</em>",
      foot: "City Schools AI guidance: baltimorecityschools.org/page/ai-guidance",
      body: `<div class="k-gr">${[
        ["Keep names out", "No student names or private details.", "navy"],
        ["Check it", "Read what the AI wrote. Fix what is wrong.", "blue"],
        ["You decide", "Follow City Schools rules. You choose what students see.", "green"],
      ]
        .map(
          (g, i) =>
            `<div class="dc-card ${g[2]}" ${at(i + 1)}><span class="k-n">${i + 1}</span><h3>${g[0]}</h3><p>${g[1]}</p></div>`,
        )
        .join("")}</div>`,
    }),
  });

  const teach = beat({
    id: "teach",
    title: "Your rubric, built in",
    steps: 4,
    dur: [4000, 6000, 6000, 6000, 7000],
    notes: note(
      "TASK 1 SETUP · TEACH rubric",
      "DO: Click once per card, then once for the last line.",
      "SAY: 'Your lesson prompt asks Gemini to plan with our TEACH rubric. These three are in the box. Level 4 means students do the work, so look for what students do.'",
      "SAY: 'The participant page lets you swap in other TEACH moves, up to three.'",
      "BRIDGE OUT: 'That is Task 1. Fill in your class and go.'",
    ),
    html: slide({
      title: "Your Rubric, <em>Built In</em>",
      sub: "Gemini plans with it. You check it.",
      foot: "City Schools Instructional Framework Rubric · TEACH domain",
      body:
        `<div class="k-gr">${[
          ["T2 · Choose", "Students choose a strategy.", "navy"],
          ["T3 · Justify", "Students explain how they know.", "blue"],
          ["T4 · Revise", "Students fix their work.", "green"],
        ]
          .map((g, i) => `<div class="dc-card ${g[2]}" ${at(i + 1)}><h3>${g[0]}</h3><p>${g[1]}</p></div>`)
          .join("")}</div>` + `<p class="s1-punch" ${at(4, "pop")}><b>Check each label:</b> do students do it?</p>`,
    }),
  });

  const draft = beat({
    id: "draft",
    title: "Your first answer is a draft",
    steps: 3,
    dur: [4000, 6000, 6000, 6000],
    notes: note(
      "TASK 1 SETUP · ask for a change",
      "DO: Click once per card.",
      "SAY: 'Gemini's first answer is a draft, like a first copy from a new aide. You do not start over. You ask for one change, in plain words.'",
      "SAY: 'Your page has these as Copy buttons. Try one after you read your lesson.'",
      "BRIDGE OUT: 'Now fill in your class and make your lesson.'",
    ),
    html: slide({
      title: "Your First Answer Is a <em>Draft</em>",
      sub: "Do not start over. Ask for one change.",
      body:
        `<div class="k-gr">${[
          ["Too long?", "“Make it shorter.”", "navy"],
          ["Too general?", "“Add an example with real numbers.”", "blue"],
          ["Too easy?", "“Add a harder question for early finishers.”", "green"],
        ]
          .map((g, i) => `<div class="dc-card ${g[2]}" ${at(i + 1)}><h3>${g[0]}</h3><p>${g[1]}</p></div>`)
          .join("")}</div>`,
    }),
  });

  const show = beat({
    id: "show-one",
    title: "Show a partner",
    steps: 2,
    dur: [4000, 6000, 7000],
    notes: note(
      "HALFWAY · show a partner",
      "DO: Stand up if you can. Click once per card. Thirty seconds each way, then switch.",
      "SAY: 'Listener, ask one question: what would you change?'",
      "SAY: 'What you would change is the part no AI had. That is your expertise.'",
      "BRIDGE OUT: 'Last task: make the lesson easier to read without making it easier to learn.'",
    ),
    html: slide({
      title: "Show <em>a Partner</em>",
      sub: "Turn your screen. Thirty seconds each.",
      body:
        `<div class="k-gr k-what k-two">` +
        `<div class="dc-card sky" ${at(1, "left")}><h3>Keep</h3><p>One thing the AI got right.</p></div>` +
        `<div class="dc-card cream" ${at(2, "right")}><h3>Change</h3><p>One thing you would fix for your class.</p></div></div>` +
        `<p class="s1-punch" ${at(2, "pop")}><b>Listener asks:</b> “What would you change?”</p>`,
    }),
  });

  const done = beat({
    id: "done",
    title: "You did it",
    steps: 1,
    dur: [6000, 9000],
    notes: note(
      "WRAP · you did it",
      "SAY: 'Open Google Drive. Your three things are there. Pick one to use this week.'",
      "ASK: 'Fist to five again. Is your number higher?' CLICK, then thank the room.",
    ),
    html: slide({
      title: "You <em>Did It</em>",
      body:
        `<div class="k-five">${["A lesson with TEACH steps", "An exit ticket and key", "An easier version"]
          .map((t) => `<div class="k-row k-can"><i class="dc-num ok">${ico(ICO.check, "k-ck")}</i><b>${t}</b></div>`)
          .join("")}</div>` +
        `<p class="s1-punch" ${at(1, "pop")}><b>This week:</b> use one of them. Thank you.</p>`,
    }),
  });

  const T = (id, n, say) => PD.task(id, { n, say });
  PD.run({
    title: "AI for the Classroom · Session 1",
    plan: [
      ["Meet the tool", [[welcome, 1], [today, 2], [whatIs, 2], [LB.spotIt, 3], [LB.askLive, 3]]],
      ["Stay safe", [[rules, 2], [LB.safeRound, 4]]],
      ["Get ready", [[T("s1-ready", "Get ready", "Everyone gets to Gemini before we go on. Help your neighbor. Then: one slide on your rubric.")]]],
      ["Task 1: Lesson", [[teach, 2], [draft, 1], [T("s1-lesson", "Task 1 of 3", "Fill in your grade, subject and topic. Then check each TEACH label: do students do it?")]]],
      ["Task 2: Exit ticket", [[T("s1-ticket", "Task 2 of 3", "Same chat. Solve question 1 yourself before you trust the key. Then show a partner.")], [show, 3]]],
      ["Task 3: Easier version", [[T("s1-easy", "Task 3 of 3", "Easier words, same learning goal, same TEACH moves. Then we wrap up.")]]],
      ["Wrap up", [[done, 3]]],
    ],
  });
})();
