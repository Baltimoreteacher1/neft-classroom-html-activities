// Synthetic demo class for the guided first use. Invented nicknames, no real students. Lives in memory only:
// demo mode never writes the Teacher Hub roster or official results (data.js keeps demo state apart).
const C = "Demo · Period 2";
const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

// [alias, grade, overall, L, S, R, W, yearsUs, yearsEsol, interrupted, homeLanguage, exitDate, refusal]
const ROWS = [
  ["Ari", 7, 1.4, 1.8, 1.2, 1.5, 1.3, 0, 0, false, "Spanish", "", false],
  ["Bo", 7, 1.6, 2.0, 1.4, 1.6, 1.5, 1, 1, true, "Pashto", "", false],
  ["Cam", 7, 2.4, 3.1, 2.0, 2.2, 1.9, 2, 2, false, "Spanish", "", false],
  ["Dee", 7, 2.9, 3.4, 2.6, 2.9, 2.5, 3, 3, false, "Arabic", "", false],
  ["Eli", 7, 3.3, 4.0, 3.1, 3.2, 2.8, 4, 4, false, "Spanish", "", false],
  ["Fen", 7, 3.6, 4.2, 3.8, 3.4, 3.1, 5, 5, false, "Vietnamese", "", false],
  ["Gus", 7, 3.8, 4.5, 4.1, 3.5, 3.3, 7, 7, false, "Spanish", "", false],
  ["Hal", 7, 4.1, 4.6, 4.4, 4.0, 3.6, 6, 6, false, "Spanish", "", false],
  ["Ivy", 7, 4.6, 5.0, 4.7, 4.5, 4.2, 6, 6, false, "French", "", true],
  ["Jo", 7, 4.9, 5.2, 4.9, 4.8, 4.6, 8, 5, false, "Spanish", daysAgo(300), false],
  ["Kai", 7, null, null, null, null, null, 0, 0, false, "Dari", "", false],
  ["Lu", 7, 2.1, 2.6, 1.9, 2.0, 1.8, 1, 1, false, "Spanish", "", false],
];
const DOMAINS = ["Listening", "Speaking", "Reading", "Writing"];

export function demoSeed() {
  const now = new Date().toISOString();
  const roster = [];
  const official = {};
  const profiles = {};
  for (const [
    alias,
    grade,
    overall,
    L,
    S,
    R,
    W,
    yearsUs,
    yearsEsol,
    interrupted,
    homeLanguage,
    exitDate,
    refusal,
  ] of ROWS) {
    const id = `${C}|${alias}|6-8`;
    roster.push({
      id,
      section: C,
      alias,
      band: "6-8",
      created: now,
      addedAt: now,
      records: {},
      readingLog: [],
    });
    if (overall !== null)
      official[id] = [
        {
          year: "2025-26",
          levels: Object.fromEntries(DOMAINS.map((d, i) => [d, [L, S, R, W][i]])),
          overall,
        },
      ];
    profiles[id] = {
      grade,
      yearsUs,
      yearsEsol,
      interrupted,
      homeLanguage,
      exitDate,
      refusal,
      demo: true,
    };
  }
  // Kai has no official score yet; the teacher has observed speaking.
  profiles[`${C}|Kai|6-8`].teacherLevels = { Speaking: { value: 1.5, date: daysAgo(5) } };
  const goal = (sid, domain, text, ev, due) => ({
    id: `g-${sid.split("|")[1]}-${domain}`,
    studentId: sid,
    domain,
    text,
    criteria: "Two pieces of work in a row rated Meets.",
    created: daysAgo(40),
    due,
    met: false,
    evidence: ev,
  });
  return {
    roster,
    official,
    state: {
      classes: [C],
      profiles,
      prefs: { section: C, onboarded: true },
      saved: ["think-pair-share", "because-but-so", "sentence-expansion"],
      goals: [
        goal(
          `${C}|Cam|6-8`,
          "Writing",
          "Write a two-sentence explanation using because or so.",
          [
            { date: daysAgo(20), rating: "not-yet", note: "Single clauses only.", kind: "work" },
            {
              date: daysAgo(9),
              rating: "approaching",
              note: "Used because once with a frame.",
              kind: "work",
              revisionOf: daysAgo(20),
            },
          ],
          daysAgo(-10),
        ),
        goal(
          `${C}|Eli|6-8`,
          "Speaking",
          "Explain a math step to a partner with sequence words.",
          [
            {
              date: daysAgo(14),
              rating: "meets",
              note: "First, then, finally.",
              kind: "observation",
            },
            {
              date: daysAgo(4),
              rating: "meets",
              note: "Without the frame card.",
              kind: "observation",
            },
          ],
          daysAgo(-20),
        ),
        goal(
          `${C}|Ari|6-8`,
          "Listening",
          "Follow two-step oral directions in science lab.",
          [],
          daysAgo(-6),
        ),
      ],
      planner: [
        { id: "p-demo-1", date: today(), slug: "think-pair-share", note: "Ratios warm-up" },
        { id: "p-demo-2", date: today(), slug: "because-but-so", note: "Exit ticket" },
      ],
    },
  };
}
