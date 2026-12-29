/* Turns one week into a full class period (about 55 minutes): move, learn, practice,
   partner time, challenge, make your own, and a finish circle. */
(function (root) {
  "use strict";
  const P = root.KidsPuzzles;

  const card = (title, say, lines) => ({ type: "card", title, say, lines });
  const make = (say, rocks) => ({
    type: "make",
    say,
    rocks,
    blocks: ["U", "D", "L", "R"],
    map: ["H....", ".....", ".....", "....G"],
  });
  const show = (say, min) => ({
    type: "free",
    say,
    blocks: ["jump", "spin", "shake", "grow"],
    min,
  });

  const DANCE = { say: "Copy the dance.", blocks: ["jump", "spin", "shake", "grow"] };
  const TACO = {
    say: "Make this taco. Go in order.",
    blocks: ["shell", "meat", "cheese", "leaf", "tomato"],
  };

  /* Off-screen warm-up: students act out the idea before they tap it. */
  const WARMUPS = [
    [
      "Robot Walk",
      [
        "🧍 Stand up.",
        "🗣️ Your teacher says: step forward, back, left, or right.",
        "🤖 Move like a robot. One step for each word.",
        "🔁 Now a friend gives the words.",
      ],
    ],
    [
      "Monster Mirror",
      [
        "🧍 Stand up.",
        "👹 One person does a move: jump, spin, or shake.",
        "🪞 Everyone copies it.",
        "➕ Add one more move each time.",
      ],
    ],
    [
      "Rock Dodge",
      [
        "🎒 Put some backpacks on the floor. They are rocks!",
        "🤖 One friend is the robot.",
        "🗣️ Tell the robot which way to step.",
        "☄️ Do not touch a rock.",
      ],
    ],
    [
      "Snack Steps",
      [
        "🥪 How do you make a sandwich?",
        "1️⃣ Say the first thing.",
        "2️⃣ Say what comes next.",
        "🙃 What if we do it in the wrong order?",
      ],
    ],
    [
      "Hide the Key",
      [
        "🗝️ One friend hides a pretend key.",
        "🗣️ Give steps to find it.",
        "🚪 Then give steps to the door.",
        "🔁 Trade jobs.",
      ],
    ],
    [
      "Again, Again!",
      [
        "👏 Clap 3 times.",
        "🦘 Jump 3 times.",
        "🔁 Say it short: “do it 3 times.”",
        "💡 That is called a loop!",
      ],
    ],
    [
      "Clap Patterns",
      [
        "👏 Clap, clap, stomp.",
        "👏 Do it again.",
        "❓ What comes next?",
        "🎵 Make your own pattern for the class.",
      ],
    ],
    [
      "Silly Mistake",
      [
        "🙃 Your teacher gives steps with one silly mistake.",
        "🐞 Shout BUG when you hear it.",
        "🔧 Say how to fix it.",
        "💡 Coders call this debugging.",
      ],
    ],
    [
      "If-Then Game",
      [
        "👆 If the teacher touches their nose, you clap.",
        "🙌 If the teacher raises a hand, you stand.",
        "🪑 If the teacher turns around, you sit.",
        "🔁 Now you be the teacher.",
      ],
    ],
    [
      "Code Show-Back",
      [
        "💭 Think of your best game so far.",
        "🗣️ Tell a friend how to play it.",
        "🙋 Share one thing you can do now.",
        "🎉 Ready? Party time!",
      ],
    ],
  ];

  const PARTNER = card("Partner Time", "Time to work with a friend. No screen!", [
    "👫 One is the Coder. One is the Robot.",
    "✏️ Coder: draw 4 arrows on paper.",
    "🤖 Robot: walk the arrows.",
    "🔍 Did the Robot end where you wanted? Fix it!",
    "🔁 Trade jobs and go again.",
  ]);

  const finish = (title) =>
    card("Show and Finish", `You finished ${title}! Talk with a friend.`, [
      "😀 What was the most fun part?",
      "🐞 Did you find a mistake? How did you fix it?",
      "👀 Show a friend one puzzle you solved.",
      "🏆 Stand up and take a coder bow!",
    ]);

  const many = (count, fn) =>
    Array.from({ length: count }, (_, i) => fn(i, i / Math.max(1, count - 1)));
  const grow = (from, to, t) => Math.round(from + (to - from) * t);

  /* For each week: practice puzzle i, then challenge puzzle i. t runs 0 (first) to 1 (last). */
  const PLANS = [
    [
      (r, i, t) => P.walk(r, { cols: 4, rows: 3, steps: grow(2, 5, t) }),
      (r, i, t) => P.walk(r, { cols: 5, rows: 4, steps: grow(5, 8, t) }),
    ],
    [
      (r, i, t) => P.copy(r, { ...DANCE, length: grow(2, 4, t) }),
      (r, i, t) => P.copy(r, { ...DANCE, length: grow(4, 6, t) }),
    ],
    [
      (r, i, t) => P.walk(r, { cols: 4, rows: 3, steps: grow(3, 5, t), walls: 3 }),
      (r, i, t) => P.walk(r, { cols: 5, rows: 4, steps: grow(5, 9, t), walls: 6 }),
    ],
    [
      (r, i, t) => P.copy(r, { ...TACO, length: grow(3, 4, t) }),
      (r, i, t) => P.copy(r, { ...TACO, length: grow(4, 7, t) }),
    ],
    [
      (r, i, t) => P.walk(r, { cols: 4, rows: 3, steps: grow(3, 5, t), walls: 2, key: true }),
      (r, i, t) => P.walk(r, { cols: 5, rows: 4, steps: grow(5, 8, t), walls: 4, key: true }),
    ],
    [
      (r, i) => P.loops(r, { legs: i < 4 ? 1 : 2, long: 4 }),
      (r, i) => P.loops(r, { legs: i < 4 ? 2 : 3, long: 4 }),
    ],
    [
      (r, i, t) =>
        i % 2
          ? P.walk(r, { cols: 4, rows: 3, steps: grow(3, 6, t), walls: 3 })
          : P.pattern(r, { units: ["AB", "AAB", "ABB"] }),
      (r, i) =>
        i % 2
          ? P.loops(r, { legs: i % 4 === 1 ? 2 : 3, long: 4 })
          : P.pattern(r, { units: ["ABC", "AABB", "ABAC"] }),
    ],
    [
      (r, i, t) => P.bug(r, { cols: 4, rows: 3, steps: grow(2, 5, t) }),
      (r, i, t) => P.bug(r, { cols: 5, rows: 4, steps: grow(4, 7, t), walls: 4 }),
    ],
    [
      (r, i, t) =>
        i % 2
          ? P.walk(r, { cols: 4, rows: 3, steps: grow(3, 6, t), walls: 3 })
          : P.rule(r, { set: i / 2, rounds: 4 }),
      (r, i, t) =>
        i % 2
          ? P.bug(r, { cols: 5, rows: 4, steps: grow(4, 7, t), walls: 4 })
          : P.rule(r, { set: i / 2 + 3, rounds: 5 }),
    ],
    [
      (r, i, t) =>
        [
          () => P.walk(r, { cols: 4, rows: 3, steps: grow(3, 5, t), walls: 2 }),
          () => P.pattern(r, { units: ["AB", "AAB"] }),
          () => P.copy(r, { ...DANCE, length: 3 }),
          () => P.rule(r, { set: i, rounds: 3 }),
        ][i % 4](),
      (r, i, t) =>
        [
          () => P.loops(r, { legs: 2, long: 4 }),
          () => P.bug(r, { cols: 5, rows: 4, steps: grow(4, 6, t), walls: 3 }),
          () => P.walk(r, { cols: 5, rows: 4, steps: grow(6, 8, t), walls: 5, key: true }),
        ][i % 3](),
    ],
  ];

  const MAKERS = {
    maze: [
      make("Make your own maze! Tap squares to add rocks. Then code your way out.", 2),
      make("Make a harder maze with 4 rocks or more.", 4),
      make("Trade places! A friend makes the maze. You code it.", 5),
    ],
    dance: [
      show("Make your OWN dance with 4 moves or more. Then tap GO.", 4),
      show("Make a longer dance! Use 6 moves.", 6),
      show("Teach a friend your dance. Build it, then dance it together.", 5),
    ],
  };
  const MAZE_WEEKS = [1, 3, 5, 6, 8, 10];

  function build(week, weekNum) {
    const [practice, challenge] = PLANS[weekNum - 1];
    const [warmTitle, warmLines] = WARMUPS[weekNum - 1];
    const stops = [
      {
        name: "Learn",
        icon: "🌱",
        minutes: 8,
        list: week.levels.map((level, i) => (i < 2 ? { ...level, guide: true } : level)),
      },
      {
        name: "Move",
        icon: "🕺",
        minutes: 5,
        list: [card(warmTitle, "Warm up! Stand up and play.", warmLines)],
      },
      {
        name: "Practice",
        icon: "💪",
        minutes: 13,
        list: many(12, (i, t) => practice(P.seeded(weekNum * 1000 + i), i, t)),
      },
      { name: "Partner", icon: "👫", minutes: 7, list: [PARTNER] },
      {
        name: "Challenge",
        icon: "🚀",
        minutes: 12,
        list: many(10, (i, t) => challenge(P.seeded(weekNum * 1000 + 500 + i), i, t)),
      },
      {
        name: "Make",
        icon: "🎨",
        minutes: 7,
        list: MAKERS[MAZE_WEEKS.includes(weekNum) ? "maze" : "dance"],
      },
      { name: "Finish", icon: "🏆", minutes: 3, list: [finish(week.title)] },
    ];
    const activities = [];
    for (const stop of stops) {
      stop.from = activities.length;
      stop.count = stop.list.length;
      activities.push(...stop.list);
    }
    return { stops, activities, minutes: stops.reduce((sum, s) => sum + s.minutes, 0) };
  }

  root.KidsSession = { build };
})(typeof window === "undefined" ? globalThis : window);
