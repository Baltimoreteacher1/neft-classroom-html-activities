// The synthetic Grade 6 ratio lesson behind ratio-deck.pptx, .docx and .pdf. Original content written for these
// tests; it is not taken from any published curriculum, and it names no student.
export const TITLE = "Equivalent ratios with tables and double number lines";
export const OBJECTIVE = "Use ratio tables and double number lines to find equivalent ratios";

export const SLIDES = [
  {
    title: TITLE,
    lines: ["Grade 6 Mathematics", `Objective: ${OBJECTIVE}`],
    notes: [
      "Read the objective aloud. Ask students to say what they think equivalent means before you define it.",
    ],
  },
  {
    title: "Language objective",
    lines: [
      "I can explain how I know two ratios are equivalent, using the words ratio, equivalent and multiply.",
      "Equivalent ratios compare two amounts in the same way.",
    ],
  },
  {
    title: "Fruit punch for the school picnic",
    lines: [
      "A recipe uses 2 cups of concentrate for every 3 cups of water.",
      "What do you notice about the two amounts?",
    ],
    image: true,
    notes: ["Give one minute of quiet thinking time.", "Listen for students who say for every."],
  },
  {
    title: "Complete the ratio table",
    lines: ["Each column must taste the same as the first batch."],
    table: [
      ["Cups of concentrate", "2", "4", "6", "10"],
      ["Cups of water", "3", "6", "?", "?"],
    ],
    notes: ["The missing amounts are 9 and 15 cups of water."],
  },
  {
    title: "The same ratios on a graph",
    lines: ["How does the graph show that the batches have the same ratio?"],
    chart: true,
  },
  {
    title: "Find the mistake",
    lines: [
      "Riley says: I can add the same amount to both. 2 + 2 = 4 and 3 + 2 = 5, so 4 to 5 is equivalent to 2 to 3.",
      "Is Riley correct? Use the double number line to check.",
    ],
    notes: [
      "Adding the same amount to both changes the comparison. Multiplying both amounts by 2 gives 4 to 6.",
    ],
  },
  {
    title: "Explain your thinking",
    lines: [
      "How can you use a ratio table to find an equivalent ratio?",
      "The ratios are equivalent because ___.",
    ],
  },
  {
    title: "Exit problem",
    lines: [
      "A larger batch uses 8 cups of concentrate.",
      "How many cups of water keep the same taste? Show your work with a table or a double number line.",
    ],
    notes: ["Answer: 12 cups of water, because 2 x 4 = 8 and 3 x 4 = 12."],
  },
];
export const GRAPH = { labels: ["2", "4", "6", "8", "10"], values: [3, 6, 9, 12, 15] };
export const PICTURE_ALT =
  "Two measuring cups filled with red concentrate beside three measuring cups filled with water";

const HEAD = [
  "Grade",
  "Subject",
  "Unit",
  "Lesson",
  "Dates",
  "Objective",
  "Standards",
  "Vocabulary",
];
const U1 = "Unit 1: Ratios and Rates";
const U2 = "Unit 2: Dividing Fractions";
const U3 = "Unit 3: Expressions and Equations";
const row = (unit, lesson, dates, objective, standards, words) => [
  "6",
  "Math",
  unit,
  lesson,
  dates,
  objective,
  standards,
  words,
];
const what = row(
  U1,
  "Lesson 1: What is a ratio?",
  "Sep 8-9",
  "Describe the relationship between two amounts using ratio language",
  "6.RP.A.1",
  "ratio; for every; compare",
);
const equal = row(
  U1,
  `Lesson 2: ${TITLE}`,
  "Sep 10-11",
  OBJECTIVE,
  "6.RP.A.3a",
  "equivalent ratio; ratio table; double number line",
);
const tables = row(
  U1,
  "Lesson 3: Compare ratios using tables",
  "Sep 14-15",
  "Compare two ratios by finding equivalent ratios in tables",
  "6.RP.A.3a",
  "compare; equivalent ratio",
);
const rates = row(
  U1,
  "Lesson 4: Unit rates",
  "Sep 16-17",
  "Find a unit rate and use it to solve a problem",
  "6.RP.A.2",
  "unit rate; per",
);
const frac1 = row(
  U2,
  "Lesson 1: What division of fractions means",
  "Oct 5-6",
  "Explain what a quotient of fractions means using a visual model",
  "6.NS.A.1",
  "quotient; divisor; dividend",
);
const frac2 = row(
  U2,
  "Lesson 2: Divide fractions by fractions",
  "Oct 7-8",
  "Solve word problems by dividing fractions by fractions",
  "6.NS.A.1",
  "reciprocal; quotient",
);
const expr1 = row(
  U3,
  "Lesson 1: Write expressions with letters",
  "Nov 2-3",
  "Write expressions in which letters stand for numbers",
  "6.EE.A.2a",
  "variable; expression; term",
);
const expr2 = row(
  U3,
  "Lesson 2: Solve one-step equations",
  "",
  "Solve equations of the form x + p = q",
  "6.EE.B.7",
  "equation; solution",
);

export const SCOPE = [HEAD, what, equal, tables, rates, frac1, frac2, expr1, expr2];
/** Next year's file: one objective changed, two lessons swapped, one removed, one added. */
export const SCOPE_REVISED = [
  HEAD,
  what,
  equal.with(5, "Use ratio tables and double number lines to find and explain equivalent ratios"),
  rates,
  tables,
  frac2,
  frac1,
  expr1,
  row(
    U3,
    "Lesson 3: Graph inequalities",
    "Nov 6",
    "Graph an inequality on a number line",
    "6.EE.B.8",
    "inequality; number line",
  ),
];

/** Elementary plan: unit named once, then blank cells; two subjects; one lesson with no objective. */
export const ELEMENTARY = [
  ["Scope and sequence, Grade 2 (sample)", "", "", "", "", ""],
  ["Unit", "Lesson title", "Week", "Subject", "Learning goal", "Standard"],
  [
    "1. Plants and Animals",
    "What plants need",
    "Week 1",
    "Science",
    "Describe what a plant needs to grow",
    "2-LS2-1",
  ],
  ["", "How seeds travel", "Week 2", "Science", "Explain how animals help move seeds", "2-LS2-2"],
  ["", "Draw and label a habitat", "Week 3", "Science", "", ""],
  [
    "2. Stories That Teach",
    "Retell a fable",
    "Week 4",
    "ELA",
    "Retell a fable and tell its lesson",
    "RL.2.2",
  ],
  [
    "",
    "How characters respond",
    "Week 5",
    "ELA",
    "Describe how characters respond to a challenge",
    "RL.2.3",
  ],
  [
    "",
    "Juggling scarves in rhythm",
    "Week 6",
    "Physical education",
    "Perform a three-scarf cascade in time with music",
    "",
  ],
];

/** Middle school course: several units, a repeated lesson, and a lesson with no standard. */
export const MIDDLE = [
  ["Course", "Unit", "Lesson", "Pacing", "Objective", "Standards"],
  [
    "Grade 7 Science",
    "Unit 1: Matter",
    "Lesson 1: Particles in motion",
    "2 days",
    "Develop a model that explains how particles move in solids, liquids and gases",
    "MS-PS1-4",
  ],
  [
    "Grade 7 Science",
    "Unit 1: Matter",
    "Lesson 2: Heating and cooling",
    "3 days",
    "Explain what happens to particles when a substance is heated",
    "MS-PS1-4",
  ],
  [
    "Grade 7 Science",
    "Unit 1: Matter",
    "Lesson 2: Heating and cooling",
    "3 days",
    "Explain what happens to particles when a substance is heated",
    "MS-PS1-4",
  ],
  [
    "Grade 7 Science",
    "Unit 2: Ecosystems",
    "Lesson 1: Food webs",
    "2 days",
    "Argue from evidence about how a change affects a food web",
    "MS-LS2-4",
  ],
  [
    "Grade 7 Science",
    "Unit 2: Ecosystems",
    "Lesson 2: Field notes",
    "1 day",
    "Record observations of a local ecosystem",
    "",
  ],
];
