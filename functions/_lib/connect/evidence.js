// What saved work shows. Pure: it reads the records the activities already save and invents nothing. A count that the
// activity did not record stays null, so a screen can say "not recorded" and never "0".

export { isWorkKey } from "../../../shared/accounts/work-keys.js";

const DOMAINS = {
  Listening: "listening",
  Speaking: "speaking",
  Reading: "reading",
  Writing: "writing",
  "Model-Test": "mixed",
};
const LAB =
  /^accessPracticeLab:v1:(?:g(K|1|2-3|3-5):)?(Listening|Speaking|Reading|Writing|Model-Test):([ABC])$/;
export const LAB_ITEM =
  /^lab:(K|1|2-3|3-5|6-8):(Listening|Speaking|Reading|Writing|Model-Test):([ABC]):([a-z0-9][a-z0-9:_-]{0,60})$/;
const TEXT_LIMIT = 8000;

const parse = (text) => {
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
};
const time = (value, now) => {
  const at = typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(at) && at > 0 ? Math.min(at, now) : null;
};
const count = (value) =>
  Number.isSafeInteger(value) && value >= 0 && value <= 1000 ? value : null;

/** Evidence rows in one saved item: [{activityId, domain, attempts, correct, total, completedAt}]. */
export function evidenceFrom(key, value, { setDomain = () => "", now = Date.now() } = {}) {
  const record = parse(value);
  if (!record) return [];
  const done = /^lp:done:([a-z0-9-]{1,90})$/.exec(key);
  if (done) {
    const domain = setDomain(done[1]);
    if (!domain) return [];
    const total = count(record.total);
    const right = count(record.right);
    const scored = total !== null && right !== null && right <= total && total > 0;
    return [
      {
        activityId: done[1],
        domain,
        attempts: 1,
        correct: scored ? right : null,
        total: scored ? total : null,
        completedAt: time(record.at, now) ?? now,
      },
    ];
  }
  const lab = LAB.exec(key);
  if (!lab) return [];
  const [, band = "6-8", domain, level] = lab;
  const complete = new Set(Array.isArray(record.complete) ? record.complete : []);
  const results = record.results && typeof record.results === "object" ? record.results : {};
  const rows = [];
  for (const [id, result] of Object.entries(results).slice(0, 400)) {
    const activityId = `lab:${band}:${domain}:${level}:${id}`;
    if (!LAB_ITEM.test(activityId) || !result || typeof result !== "object") continue;
    const history = Array.isArray(record.attemptHistory?.[id])
      ? record.attemptHistory[id].length
      : 0;
    const total = count(result.total);
    const correct = count(result.score ?? result.correct);
    const scored = total !== null && correct !== null && correct <= total && total > 0;
    const yesNo =
      !scored &&
      typeof result.ok === "boolean" &&
      result.practiced !== false &&
      result.evidence !== "draft";
    const finished = complete.has(id) && result.ok !== false && result.meaningful !== false;
    rows.push({
      activityId,
      domain: DOMAINS[domain],
      attempts: Math.max(1, history, count(record.attempts?.[id]) ?? 0),
      correct: scored ? correct : yesNo ? Number(result.ok) : null,
      total: scored ? total : yesNo ? 1 : null,
      completedAt: finished ? (time(result.date, now) ?? now) : null,
    });
  }
  return rows;
}

/** Which saved items hold the work of one activity, so a submission can be built from them. */
export function workKeysFor(activityId) {
  const lab = LAB_ITEM.exec(activityId);
  if (lab) {
    const [, band, domain, level] = lab;
    return {
      exact: [`accessPracticeLab:v1:${band === "6-8" ? "" : `g${band}:`}${domain}:${level}`],
      item: lab[4],
    };
  }
  if (/^[a-z0-9-]{1,90}$/.test(activityId))
    return {
      exact: [
        `lp:done:${activityId}`,
        `lp:retell:${activityId}`,
        `lp:notes:${activityId}`,
        `lp:mission:${activityId}`,
      ],
      // Task ids are the set id and "-t1", so the dash keeps set 1 apart from set 10.
      prefixes: [`lp:writing:${activityId}-`, `lp:said:${activityId}-`],
    };
  return { exact: [] };
}

const readable = (value) => {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(readable).filter(Boolean).join("\n");
  if (value && typeof value === "object")
    return typeof value.text === "string"
      ? value.text
      : Object.values(value).map(readable).filter(Boolean).join("\n");
  return "";
};

/** The student's own words and results for one activity: [{kind, text}]. Ids and timestamps are left out. */
export function responsesFrom(activityId, rows) {
  const { item } = workKeysFor(activityId);
  const out = [];
  const add = (kind, value) => {
    const text = readable(value).trim().slice(0, TEXT_LIMIT);
    if (text) out.push({ kind, text });
  };
  for (const { key, value } of rows) {
    const record = parse(value);
    if (item) {
      if (!record) continue;
      for (const [map, kind] of [
        ["drafts", "writing"],
        ["answers", "answer"],
        ["reflections", "reflection"],
        ["notes", "notes"],
      ])
        if (record[map] && Object.hasOwn(record[map], item)) add(kind, record[map][item]);
    } else if (key.startsWith("lp:writing:")) {
      add("writing", record?.text);
      add("plan", record?.org);
    } else if (key.startsWith("lp:said:")) {
      try {
        add("spoken-notes", JSON.parse(value));
      } catch {}
    } else if (key.startsWith("lp:retell:")) add("retell", record);
    else if (key.startsWith("lp:notes:")) add("notes", record);
    else if (key.startsWith("lp:mission:")) {
      for (const [name, text] of Object.entries(record ?? {}))
        if (/draft|text|writing|revision|response/i.test(name)) add("writing", text);
      if (record?.transfer?.text) add("transfer", record.transfer.text);
    }
  }
  return out.slice(0, 30);
}
