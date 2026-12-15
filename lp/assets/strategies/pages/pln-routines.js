// Writing routine templates for /strategies/writing/. Every practice item is built by a fixed template from the
// teacher's own text: nothing here invents content facts. The sentence frames are English on purpose (students write
// in English); directions and labels come from i18n so they can follow the chosen language.
import { readJson } from "../../lib.js";

/** Content each routine works on. kind decides how the teacher's text is read. */
export const ROUTINES = {
  "sentence-expansion": { kind: "kernel", bank: ["who", "what", "when", "where", "why", "how"] },
  "because-but-so": { kind: "kernel", bank: ["because", "but", "so"] },
  "sentence-combining": {
    kind: "pairs",
    bank: ["and", "but", "so", "because", "although", "when", "which", "who"],
  },
  fragments: { kind: "items", bank: ["subject", "verb", "complete thought"] },
  "subordinating-conjunctions": {
    kind: "kernel",
    bank: ["although", "when", "since", "after", "unless"],
  },
  appositives: { kind: "nouns", bank: ["a", "an", "the", "which is", "who is"] },
  "question-generation": { kind: "text", bank: ["who", "what", "when", "where", "why", "how"] },
  "note-taking": { kind: "text", bank: ["&", "w/", "b/c", "→", "e.g."] },
  "single-paragraph": {
    kind: "topic",
    bank: ["first", "also", "another", "for example", "in conclusion"],
  },
  "evidence-response": {
    kind: "evidence",
    bank: ["the text states", "according to", "this shows", "this means"],
  },
  "explanation-argument": {
    kind: "claim",
    bank: ["I think", "because", "for example", "however", "for these reasons"],
  },
  revision: { kind: "draft", bank: ["because", "but", "so", "when", "although", "which"] },
};
export const ROUTINE_IDS = Object.keys(ROUTINES);

/** Starting points the teacher edits. English, accurate, written for grades 4-8. */
export const EXAMPLES = {
  kernel: {
    math: "A ratio compares two quantities.\nThe equation has two variables.\nThe rectangle's area is 24 square units.",
    science: "Plants need sunlight.\nThe ice melted.\nMagnets attract iron.",
    ela: "The narrator changed her mind.\nThe poem repeats one line.\nThe author uses a flashback.",
    "social-studies":
      "Rivers helped early cities grow.\nThe colonists protested the tax.\nTrade connected distant regions.",
  },
  pairs: {
    math: "A square has four equal sides. / A square has four right angles.\nThe bus travels 30 miles. / The trip takes one hour.\nFractions can be added. / They need a common denominator first.",
    science:
      "Water evaporates. / It rises into the air as water vapor.\nThe moon has no light of its own. / It reflects light from the sun.\nSeeds need water. / Seeds need warmth to sprout.",
    ela: "The character felt nervous. / She gave the speech anyway.\nThe story takes place in a city. / The city is crowded and loud.\nThe author describes the storm. / The description builds suspense.",
    "social-studies":
      "The Nile River flooded every year in ancient Egypt. / The floods left rich soil behind.\nThe Constitution was signed in 1787. / It replaced the Articles of Confederation.\nFarmers grew more food. / Towns grew larger.",
  },
  items: {
    math: "S: The triangle has a right angle.\nF: Because the angles add up to 180 degrees.\nF: Dividing the total by the number of groups.\nS: Each group gets four counters.",
    science:
      "S: The plant grew toward the window.\nF: When the water reaches its boiling point.\nF: The layers of rock in the canyon wall.\nS: Heat moves from warmer objects to cooler objects.",
    ela: "F: After the main character found the letter.\nS: The setting changes in chapter three.\nF: A story with a surprising ending.\nS: The narrator tells the story in first person.",
    "social-studies":
      "S: The Silk Road linked China with lands to the west.\nF: Because the soil near the river was rich.\nF: The leaders of the thirteen colonies.\nS: Citizens vote to choose their representatives.",
  },
  nouns: {
    math: "The denominator\nThe coordinate plane\nA prime number",
    science: "Photosynthesis\nThe mitochondrion\nGravity",
    ela: "The narrator\nThe protagonist\nThe theme",
    "social-studies": "George Washington\nThe Mississippi River\nAncient Egypt",
  },
  text: {
    math: "A unit rate tells how much of one quantity there is for one unit of another quantity. For example, if a car travels 120 miles in 2 hours, its unit rate is 60 miles per hour. Unit rates make it easier to compare prices, speeds and other rates.",
    science:
      "The water cycle moves water between Earth's surface and the air. Heat from the sun causes water to evaporate from oceans, lakes and rivers. The water vapor rises, cools and condenses into clouds. When the drops in the clouds grow heavy enough, they fall as precipitation.",
    ela: "A theme is a message or lesson that a story shares about life. Authors rarely state the theme directly. Readers figure it out by looking at what the characters do, what they learn and how they change by the end of the story.",
    "social-studies":
      "Ancient Egypt grew along the Nile River. Each year the river flooded and left rich soil on its banks. Farmers used this soil to grow wheat and barley. The extra food allowed cities to grow and let some people work as builders, artisans and scribes.",
  },
  topic: {
    math: "How to find the area of a rectangle",
    science: "Why plants need sunlight",
    ela: "How the main character changes in the story",
    "social-studies": "How rivers helped early civilizations grow",
  },
  evidence: {
    math: "How does a unit rate help you compare prices?\nA store sells 3 pounds of apples for $6 and 5 pounds of apples for $9. The first price is $2 per pound. The second price is $1.80 per pound. The unit rate shows that the 5-pound bag costs less for each pound.",
    science:
      "How does the sun drive the water cycle?\nThe water cycle moves water between Earth's surface and the air. Heat from the sun causes water to evaporate from oceans, lakes and rivers. The water vapor rises, cools and condenses into clouds.",
    ela: "How do readers figure out a story's theme?\nA theme is a message or lesson that a story shares about life. Authors rarely state the theme directly. Readers figure it out by looking at what the characters do, what they learn and how they change.",
    "social-studies":
      "Why was the Nile River important to ancient Egypt?\nEach year the Nile flooded and left rich soil on its banks. Farmers used this soil to grow wheat and barley. The extra food allowed cities to grow.",
  },
  claim: {
    math: "Is it better to estimate before you solve a problem?",
    science: "Should our school plant a garden to study how plants grow?",
    ela: "Was the main character's decision at the end of the story the right one?",
    "social-studies": "Was farming the most important change in early human history?",
  },
  draft: {
    math: "To find the area you multiply. The length is 8 units. The width is 5 units. The area is 40. It is square units.",
    science:
      "Plants need sunlight. They make food. They use water too. Without light they die. It is important.",
    ela: "The character is brave. She helps her friend. She is scared. At the end she is happy.",
    "social-studies":
      "The Nile was important. It flooded. The soil was good. People grew food. Egypt got big.",
  },
};

let dict = null;
/** Text in a chosen language (student page directions can differ from the interface language). */
export function tl(key, lang, params = {}) {
  dict ||= readJson("lp-i18n") || {};
  const e = dict[key];
  const s = (e && (e[lang] || e.en)) || key;
  return s.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? `{${k}}`);
}

const MAX_ITEMS = 12;
const MAX_LEN = 240;
const lines = (s) =>
  String(s || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
const base = (s) => s.replace(/[.!?\s]+$/, "");

/** Read the teacher's content for a routine. Returns {data, errors: [i18n keys]}. */
export function parseContent(id, raw, topic = "") {
  const kind = ROUTINES[id].kind;
  const text = String(raw || "").trim();
  if (!text && !(kind === "topic" && topic.trim()))
    return { data: null, errors: ["ss.pln.wr.err.empty"] };
  if (text.length > 2000) return { data: null, errors: ["ss.pln.wr.err.long"] };
  const ls = lines(text);
  if (["kernel", "items", "nouns"].includes(kind)) {
    if (ls.length > MAX_ITEMS) return { data: null, errors: ["ss.pln.wr.err.many"] };
    if (ls.some((l) => l.length > MAX_LEN)) return { data: null, errors: ["ss.pln.wr.err.line"] };
    if (kind === "items")
      return {
        data: ls.map((l) => {
          const m = /^([SF]):\s*(.+)$/i.exec(l);
          return m ? { text: m[2], key: m[1].toUpperCase() } : { text: l, key: "" };
        }),
        errors: [],
      };
    return { data: ls, errors: [] };
  }
  if (kind === "pairs") {
    if (ls.length > MAX_ITEMS) return { data: null, errors: ["ss.pln.wr.err.many"] };
    const pairs = ls.map((l) =>
      l
        .split(/\s+\/\s+/)
        .map((x) => x.trim())
        .filter(Boolean),
    );
    if (pairs.some((p) => p.length !== 2)) return { data: null, errors: ["ss.pln.wr.err.pairs"] };
    return { data: pairs, errors: [] };
  }
  if (kind === "evidence") {
    if (ls.length < 2) return { data: null, errors: ["ss.pln.wr.err.evidence"] };
    return { data: { question: ls[0], text: ls.slice(1).join(" ") }, errors: [] };
  }
  if (kind === "topic" || kind === "claim") return { data: ls[0] || topic.trim(), errors: [] };
  return { data: text, errors: [] }; // text, draft
}

const STOP = new Set(
  "because before should would could there their these those which where about after other through between always another during without people things something however therefore".split(
    " ",
  ),
);
/** Word bank: the routine's connecting words plus up to eight longer words taken from the teacher's own text. */
export function wordBank(id, raw) {
  const seen = new Set();
  const words = [];
  for (const w of String(raw || "")
    .replace(/^[SF]:/gim, "")
    .match(/[A-Za-z][A-Za-z'-]{5,}/g) || []) {
    const k = w.toLowerCase();
    if (STOP.has(k) || seen.has(k)) continue;
    seen.add(k);
    words.push(w);
    if (words.length === 8) break;
  }
  return { connectors: ROUTINES[id].bank, content: words };
}

const COMBINE_HINTS = [
  ["and", "but"],
  ["because", "so"],
  ["although", "when"],
  ["which", "who"],
];
const SUB = ["although", "when", "since", "after", "unless"];

/**
 * The student practice set. Returns {directions, show (text shown above the items or null), items: [{prompt, frame,
 * lines, label}], table (for fragments / notes) or null, checklist or null}. tier: high | moderate | light.
 */
export function practiceSet(id, data, tier, lang, topic = "") {
  const framed = tier !== "light";
  const L = (k, p) => tl(`ss.pln.wr.s.${k}`, lang, p);
  const out = { directions: L(`dir.${id}`), show: null, items: [], table: null, checklist: null };
  const item = (prompt, lines = 1, frame = "") => out.items.push({ prompt, frame, lines });
  switch (id) {
    case "because-but-so":
      for (const k of data) {
        const b = base(k);
        if (framed) {
          item(k, 0);
          item("", 1, `${b} because ______.`);
          item("", 1, `${b}, but ______.`);
          item("", 1, `${b}, so ______.`);
        } else item(`${k} ${L("open.bbs")}`, 3);
      }
      break;
    case "sentence-expansion":
      for (const k of data) {
        if (framed) {
          item(k, 0);
          for (const q of ["who", "when", "where", "why", "how"])
            item("", 1, `${L(`q.${q}`)} ______`);
          item(L("expanded"), 2);
        } else item(`${k} ${L("open.expand")}`, 2);
      }
      break;
    case "sentence-combining":
      data.forEach(([a, b], i) => {
        const hint = COMBINE_HINTS[i % COMBINE_HINTS.length];
        item(`A. ${a}  B. ${b}`, 2, framed ? L("combineWith", { a: hint[0], b: hint[1] }) : "");
      });
      break;
    case "fragments":
      out.table = {
        head: [L("col.item"), L("col.sf"), L("col.fix")],
        rows: data.map((x) => [x.text, "", ""]),
      };
      if (framed) out.items.push({ prompt: L("fragHint"), frame: "", lines: 0 });
      break;
    case "subordinating-conjunctions":
      for (const k of data) {
        const b = base(k);
        if (framed) {
          item(k, 0);
          for (const c of SUB) item("", 1, `${b} ${c} ______.`);
          item("", 1, `${L("front")} Although ______, ______.`);
        } else item(`${k} ${L("open.sub")}`, 2);
      }
      break;
    case "appositives":
      for (const n of data) {
        if (framed) item("", 1, `${n}, a ______, ______.`);
        else item(`${n}: ${L("open.appos")}`, 2);
      }
      break;
    case "question-generation":
      out.show = data;
      if (framed)
        for (const w of ["Who", "What", "When", "Where", "Why", "How"]) item("", 1, `${w} ______?`);
      else item(L("open.questions"), 3);
      break;
    case "note-taking": {
      out.show = data;
      const n = Math.min(6, Math.max(3, (data.match(/[.!?](\s|$)/g) || []).length));
      out.table = {
        head: [L("col.main"), L("col.details")],
        rows: Array.from({ length: n }, () => (framed ? ["", "• ______\n• ______"] : ["", ""])),
      };
      if (framed) out.items.push({ prompt: L("notesHint"), frame: "", lines: 0 });
      break;
    }
    case "single-paragraph":
      out.show = `${L("topic")}: ${data || topic}`;
      if (framed) {
        item(L("ts"), 1, "______ is important because ______.");
        for (const n of [1, 2, 3])
          item(
            L("detail", { n }),
            1,
            n === 1 ? "First, ______." : n === 2 ? "Also, ______." : "For example, ______.",
          );
        item(L("cs"), 1, "In conclusion, ______.");
      } else
        for (const k of ["ts", "d1", "d2", "d3", "cs"])
          item(L(k === "ts" || k === "cs" ? k : "detail", { n: k.slice(1) }), 1);
      item(L("writePara"), 6);
      break;
    case "evidence-response":
      out.show = data.text;
      item(`${L("question")}: ${data.question}`, 0);
      if (framed) {
        item("", 1, 'The text states, "______."');
        item("", 1, "This shows that ______.");
        item("", 1, "Another detail is ______. This supports the idea that ______ because ______.");
      } else item(L("open.evidence"), 5);
      break;
    case "explanation-argument":
      item(`${L("prompt")}: ${data}`, 0);
      if (framed) {
        item(L("claim"), 1, "I think ______ because ______.");
        item(L("reason1"), 1, "One reason is ______. For example, ______.");
        item(L("reason2"), 1, "Another reason is ______.");
        item(L("counter"), 1, "Some people think ______, but ______.");
        item(L("conclusion"), 1, "For these reasons, ______.");
      } else item(L("open.argue"), 6);
      break;
    case "revision":
      out.show = data;
      out.checklist = ["c1", "c2", "c3", "c4", "c5", "c6"].map((k) => L(`check.${k}`));
      if (framed) item("", 1, "I changed ______ to ______ because ______.");
      item(L("rewrite"), 6);
      break;
  }
  return out;
}
