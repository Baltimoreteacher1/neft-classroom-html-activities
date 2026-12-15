// Likely personal identifiers in a source, for the review step. This is pattern matching: it misses things and it
// flags things that are fine, so the page says so and the teacher decides. Pure and shared by every import page.

const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|ene|abr|ago|dic)[a-zé]*";
const DATE = `(?:\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|\\d{4}-\\d{2}-\\d{2}|${MONTH}\\.? \\d{1,2},? \\d{4}|\\d{1,2} (?:de )?${MONTH}(?: de)? \\d{4})`;
const NAME = "[A-ZÀ-Ý][a-zà-ÿ'’-]+(?: [A-ZÀ-Ý]\\.)?(?: [A-ZÀ-Ý][a-zà-ÿ'’-]+){1,2}";

// Capitalized words that follow "Student" in ordinary lesson text ("Student Work Samples").
const NOT_NAMES = new Set(
  `activity activities answer answers book books choice conference copy date directions discourse discussion edition
  engagement exit first full goal goals group groups guide handout independent journal last learning lesson lessons
  materials math name names notebook notes objective objectives outcomes packet page pages partner practice progress
  reading reflection resource resources response responses sample samples self sheet sheets slide slides success talk
  task tasks teacher thinking ticket unit voice work workbook worksheet worksheets writing service services plan plans
  goals team meeting accommodations accommodation supports support the a an this will can`.split(/\s+/),
);
const isName = (s) => s.split(" ").every((w) => !NOT_NAMES.has(w.toLowerCase().replace(/[^a-z]/g, "")));

/** [kind, pattern, group holding the finding, extra test] */
const RULES = [
  ["email", /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, 0],
  ["dob", new RegExp(`(?:\\bDOB\\b|date of birth|birth ?da(?:te|y)|\\bborn(?: on)?\\b|fecha de nacimiento|nacid[oa] el)[\\s:.-]*${DATE}`, "gi"), 0],
  ["phone", /(?<![\d.-])(?:\+?1[ .-]?)?(?:\(\d{3}\) ?|\d{3}[ .-])\d{3}[.-]\d{4}(?![\d-])/g, 0],
  ["id", /\b(?:(?:student|pupil|local|state|alumno|estudiante)\s*(?:id|no\.?|number|#|n[uú]mero)|sid|sasid|lasid|id\s*(?:#|no\.?|number))\s*[:#]?\s*[A-Z]{0,3}\d{4,12}\b/gi, 0],
  // A bare run of 8 to 10 digits. Round numbers are usually mathematics.
  ["id", /(?<![\d.,$/-])\d{8,10}(?![\d.,/%-]\d|\d)/g, 0, (s) => !/0000$/.test(s)],
  ["name", new RegExp(`\\b(?:[Ss]tudent(?: [Nn]ame)?|[Nn]ame|[Pp]upil|[Pp]arent|[Gg]uardian|[Aa]lumn[oa]|[Ee]studiante|[Nn]ombre|IEP(?: for)?|504(?: [Pp]lan)?(?: for)?|[Aa]ccommodations? for|[Aa]daptaciones para)\\s*[:–-]?\\s+(${NAME})`, "g"), 1, isName],
  ["name", new RegExp(`(${NAME}) (?:has an?|is on an?|receives|needs|tiene un|recibe) (?:IEP|504|accommodations?|special education|speech|adaptaciones|PEI)`, "g"), 1, isName],
];
const NAME_COLUMN = /^(?:student(?:'?s)?(?: name)?|(?:first|last|full) name|pupil|alumn[oa]|estudiante|nombre(?: del (?:alumno|estudiante))?|apellidos?)$/i;
const ID_COLUMN = /^(?:student|local|state)? ?id(?: ?(?:#|number|no\.?))?$/i;

function inText(text) {
  const found = [];
  for (const [kind, re, g, ok] of RULES)
    for (const m of text.matchAll(re)) {
      const hit = m[g].trim();
      if (!ok || ok(hit)) found.push({ kind, text: hit });
    }
  return found;
}

/**
 * [{part, text, kind, where}]: part is the part number, text the words to remove or check, kind one of email, phone,
 * id, name, dob; where is title, text, table, notes or alt. The same finding in the same place is listed once.
 */
export function scanIdentifiers(source) {
  const out = new Map();
  const add = (part, where, f) => out.set([part, where, f.kind, f.text].join("|"), { part, where, ...f });
  for (const p of source?.parts || []) {
    const scan = (where, s) => {
      for (const f of inText(String(s || ""))) add(p.n, where, f);
    };
    scan("title", p.title);
    for (const s of p.text || []) scan("text", s);
    for (const s of p.notes || []) scan("notes", s);
    for (const i of p.images || []) scan("alt", i.alt);
    for (const rows of p.tables || []) {
      for (const r of rows) for (const c of r) scan("table", c);
      (rows[0] || []).forEach((head, col) => {
        const kind = NAME_COLUMN.test(head.trim()) ? "name" : ID_COLUMN.test(head.trim()) ? "id" : "";
        if (!kind) return;
        for (const r of rows.slice(1)) {
          const text = String(r[col] || "").trim();
          if (kind === "name" ? /^[A-ZÀ-Ý][\p{L}'’.-]+/u.test(text) : /\d{3}/.test(text))
            add(p.n, "table", { kind, text });
        }
      });
    }
  }
  return [...out.values()];
}
