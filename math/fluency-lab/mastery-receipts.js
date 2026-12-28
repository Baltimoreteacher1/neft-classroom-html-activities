import { ALL_SKILLS } from "./problem-bank.js";
import { qrSvg } from "../../shared/qr/qr-code.mjs";

const STRATEGIES = new Set(["visual", "decompose", "recall", "symbolic", "cra", "leitner"]);
const KNOWN_SKILLS = new Set(ALL_SKILLS.map((skill) => `${skill.grade}:${skill.id}`));
// Receipt codes are typed or scanned in by a teacher, so every field is untrusted input.
const TAG = /^[a-z][a-z0-9_]{0,47}$/;
const RECEIPT_ID = /^[a-z0-9]{0,16}$/;
const MAX_CODE_LENGTH = 4000;
export const MAX_BATCH_RECEIPTS = 200;
// Fewer receipts than this on one skill is not enough to suggest anything about a group.
export const MIN_RECEIPTS_FOR_SUGGESTION = 3;

const checksum = (text) => {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

const encodePayload = (text) => btoa(text).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
const decodePayload = (text) => atob(text.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(text.length / 4) * 4, "="));

// A short id for one practice session. It holds no name or time, only tells two sessions apart.
export const receiptIdFor = (sessionId) => checksum(String(sessionId)).toString(36);

export function makeMasteryReceipt({
  skillKeys,
  accuracy,
  strategyTags = [],
  medianLatency = null,
  errorTaxonomy = [],
  hintsUsed = 0,
  version = null,
  receiptId = "",
}) {
  const skills = [...new Set(skillKeys)].sort();
  if (!skills.length || skills.some((key) => !KNOWN_SKILLS.has(key))) {
    throw new TypeError("Receipt needs one or more known skill keys.");
  }
  if (!Number.isInteger(accuracy) || accuracy < 0 || accuracy > 100) {
    throw new RangeError("Receipt accuracy must be a whole percent from 0 to 100.");
  }
  const strategies = [...new Set(strategyTags)].sort();
  if (strategies.some((tag) => !STRATEGIES.has(tag))) {
    throw new TypeError("Receipt contains an unknown strategy tag.");
  }

  if (errorTaxonomy.some((tag) => !TAG.test(tag))) {
    throw new TypeError("Receipt contains an unreadable mistake tag.");
  }
  if (!RECEIPT_ID.test(receiptId)) {
    throw new TypeError("Receipt id must be up to 16 lowercase letters or digits.");
  }

  // Version 2 encodes telemetry: latency, misconception taxonomy, hints used. The optional receipt id is a
  // trailing field (older decoders ignore it); it tells two sessions with the same results apart.
  const isV2 = version === 2 || medianLatency !== null || errorTaxonomy.length > 0 || hintsUsed > 0 || Boolean(receiptId);
  let payload;
  if (isV2) {
    const lat = Math.round(Number(medianLatency) || 0);
    const tax = [...new Set(errorTaxonomy)].sort().join(";");
    const h = Math.round(Number(hintsUsed) || 0);
    payload = `2|${skills.join(",")}|${accuracy}|${strategies.join(",")}|${lat}|${tax}|${h}${receiptId ? `|${receiptId}` : ""}`;
  } else {
    payload = `1|${skills.join(",")}|${accuracy}|${strategies.join(",")}`;
  }

  return `EWL-${encodePayload(payload)}-${checksum(payload).toString(36).toUpperCase()}`;
}

export function decodeMasteryReceipt(code) {
  const text = String(code || "").trim();
  const match = text.length <= MAX_CODE_LENGTH && /^EWL-([A-Za-z0-9_-]+)-([A-Z0-9]+)$/i.exec(text);
  if (!match) throw new Error("Receipt code format was not recognized.");
  let payload;
  try {
    payload = decodePayload(match[1]);
  } catch {
    throw new Error("Receipt code could not be read.");
  }
  if (checksum(payload).toString(36).toUpperCase() !== match[2].toUpperCase()) {
    throw new Error("Receipt checksum does not match; check the code and try again.");
  }

  const parts = payload.split("|");
  const version = parts[0];

  if (version === "1") {
    const [_, skillList, accuracyText, strategyList, ...extra] = parts;
    const skills = [...new Set(skillList?.split(",") || [])];
    const accuracy = Number(accuracyText);
    const strategies = strategyList ? strategyList.split(",") : [];
    if (
      extra.length ||
      !skills.length ||
      skills.some((key) => !KNOWN_SKILLS.has(key)) ||
      !Number.isInteger(accuracy) ||
      accuracy < 0 ||
      accuracy > 100 ||
      strategies.some((tag) => !STRATEGIES.has(tag))
    ) {
      throw new Error("Receipt data is invalid or from an unsupported version.");
    }
    return { version: 1, skillKeys: skills, accuracy, strategyTags: strategies };
  }

  if (version === "2") {
    const [_, skillList, accuracyText, strategyList, latencyText, taxonomyText, hintsText] = parts;
    const skills = [...new Set(skillList?.split(",") || [])];
    const accuracy = Number(accuracyText);
    const strategies = strategyList ? strategyList.split(",") : [];
    const medianLatency = Number(latencyText) || 0;
    const errorTaxonomy = taxonomyText ? taxonomyText.split(";").filter(Boolean) : [];
    const hintsUsed = Number(hintsText) || 0;

    if (
      !skills.length ||
      skills.some((key) => !KNOWN_SKILLS.has(key)) ||
      !Number.isInteger(accuracy) ||
      accuracy < 0 ||
      accuracy > 100 ||
      strategies.some((tag) => !STRATEGIES.has(tag)) ||
      errorTaxonomy.some((tag) => !TAG.test(tag)) ||
      !(medianLatency >= 0 && medianLatency < Infinity) ||
      !(hintsUsed >= 0 && hintsUsed < Infinity)
    ) {
      throw new Error("Receipt data is invalid or from an unsupported version.");
    }
    return {
      version: 2,
      skillKeys: skills,
      accuracy,
      strategyTags: strategies,
      medianLatency,
      errorTaxonomy,
      hintsUsed,
    };
  }

  throw new Error("Receipt data is from an unsupported version.");
}

// Misconception Error Taxonomy Fingerprinting
export function classifyMisconception(problem, studentAnswer) {
  const ans = String(studentAnswer || "").trim();
  const correct = String(problem.answer || "").trim();
  if (!ans || ans === correct) return null;

  const a = Number(problem.operandA);
  const b = Number(problem.operandB);
  const userNum = Number(ans);

  // 1. Confusing + and × symbols
  if (problem.operator === "×" || problem.operator === "*") {
    if (userNum === a + b) return "symbol_confusion_plus_times";
  }
  if (problem.operator === "+") {
    if (userNum === a * b) return "symbol_confusion_plus_times";
  }

  // 2. Subtraction order reversal (Smaller from larger rather than subtrahend from minuend)
  if (problem.operator === "−" || problem.operator === "-") {
    if (userNum === b - a && b > a) return "subtraction_order_reversal";
  }

  // 3. Off by one (counting slip)
  if (!Number.isNaN(userNum) && !Number.isNaN(Number(correct))) {
    if (Math.abs(userNum - Number(correct)) === 1) return "off_by_one_counting";
  }

  // 4. Ten-frame bridge slip (e.g. 8+5 answered as 12 or 14)
  if (problem.operator === "+" && a + b > 10) {
    if (Math.abs(userNum - (a + b)) === 1 || userNum === 10 + b) {
      return "make_ten_bridge_slip";
    }
  }

  return "general_calculation_slip";
}

// A pasted or scanned batch. The same code twice (a double scan, a repeated paste) counts once, and the
// caller is told, so the teacher can check before reading the totals.
export function decodeReceiptBatch(text) {
  const codes = String(text || "")
    .split(/[\r\n,;\s]+/)
    .filter(Boolean);
  const seen = new Set();
  const batch = { receipts: [], invalid: 0, repeated: 0, skipped: Math.max(0, codes.length - MAX_BATCH_RECEIPTS) };
  for (const code of codes.slice(0, MAX_BATCH_RECEIPTS)) {
    let receipt;
    try {
      receipt = decodeMasteryReceipt(code);
    } catch {
      batch.invalid += 1;
      continue;
    }
    const identity = JSON.stringify(receipt) + code.split("-").slice(1, -1).join("-");
    if (seen.has(identity)) {
      batch.repeated += 1;
      continue;
    }
    seen.add(identity);
    batch.receipts.push(receipt);
  }
  return batch;
}

// Totals from receipt codes. Codes carry no name, so these are counts of receipts, never of learners, and a
// suggestion needs MIN_RECEIPTS_FOR_SUGGESTION of them on one skill.
export function aggregateClassHeatmap(receipts) {
  const heatmap = {
    totalReceipts: receipts.length,
    skills: {},
    misconceptions: {},
    suggestions: [],
    insufficient: [],
  };

  for (const receipt of receipts) {
    for (const key of receipt.skillKeys) {
      heatmap.skills[key] ||= { count: 0, totalAcc: 0, latencies: [] };
      heatmap.skills[key].count += 1;
      heatmap.skills[key].totalAcc += receipt.accuracy;
      if (receipt.medianLatency) heatmap.skills[key].latencies.push(receipt.medianLatency);
    }
    for (const tag of receipt.errorTaxonomy || []) {
      heatmap.misconceptions[tag] = (heatmap.misconceptions[tag] || 0) + 1;
    }
  }

  for (const [skillId, stat] of Object.entries(heatmap.skills)) {
    stat.avgAccuracy = Math.round(stat.totalAcc / stat.count);
    stat.medianLatency = stat.latencies.length
      ? stat.latencies.sort((a, b) => a - b)[Math.floor(stat.latencies.length / 2)]
      : null;
    const entry = { skillId, count: stat.count, accuracy: stat.avgAccuracy };
    if (stat.count < MIN_RECEIPTS_FOR_SUGGESTION) heatmap.insufficient.push(entry);
    else if (stat.avgAccuracy < 70) heatmap.suggestions.push({ kind: "small-group", ...entry });
    else if (stat.avgAccuracy < 85) heatmap.suggestions.push({ kind: "more-practice", ...entry });
  }

  return heatmap;
}

/**
 * makeReceiptQRSVG
 * A scannable QR code of the receipt, or "" when the code is too long for one (the text code still works).
 */
export function makeReceiptQRSVG(code, size = 180) {
  try {
    return qrSvg(String(code || ""), { px: size, label: "Mastery receipt QR code", large: true }).replace("<svg ", '<svg class="cra-qr-svg" ');
  } catch {
    return "";
  }
}
