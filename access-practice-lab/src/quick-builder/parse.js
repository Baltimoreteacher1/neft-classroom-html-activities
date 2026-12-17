// Turns what a teacher pastes into word rows. Pure text work: nothing here guesses a meaning.
//
// Each line may be  word  |  word - definition  |  word: definition | example  |  tabs  |  CSV.
export const MAX_LINES = 60;

const BULLET = /^\s*(?:[•●▪*]|\d{1,2}[.)]|[-–—])\s+/;
const HEADER = /^(word|words|term|palabra|palabras|vocabulary|vocabulario)$/i;
const tidy = (s) =>
  String(s ?? "")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f​-‏‪-‮⁦-⁩﻿]/g, "")
    .replace(/\s+/g, " ")
    .trim();
const tidyWord = (s) => tidy(s).replace(/^["“”'‘]+|["“”.,;:!?]+$/g, "").trim();

/** One CSV line into cells; quotes may hold commas and doubled quotes. */
export function csvCells(line) {
  const cells = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && !cell.trim()) {
      quoted = true;
      cell = "";
    } else if (ch === ",") {
      cells.push(cell);
      cell = "";
    } else cell += ch;
  }
  return [...cells, cell];
}

/** Where a "word - definition" or "word: definition" line splits, or null. */
function split(text) {
  const m = /\s[-–—]\s|\s?[–—]\s?|:(?!\d)\s*/.exec(text);
  return m && m.index > 0 ? [text.slice(0, m.index), text.slice(m.index + m[0].length)] : null;
}

const row = ([w, d, x]) => ({ w: tidyWord(w), d: tidy(d), x: tidy(x) });

function parseLine(line) {
  if (line.includes("\t")) return row(line.split("\t"));
  const text = line.replace(BULLET, "");
  const parts = text.split("|");
  const head = split(parts[0]);
  if (head) return row([head[0], head[1], parts.slice(1).join(" ")]);
  return row([parts[0], parts[1], parts.slice(2).join(" ")]);
}

const plain = (line) => !line.includes("\t") && !line.includes("|") && !split(line.replace(BULLET, ""));
const short = (cell) => tidy(cell).split(" ").length <= 3;

/**
 * @returns {{ rows: {w,d,x}[], repeated: string[], cut: number }}
 * `repeated` names words that came twice (the first is kept and takes a missing definition or example from the second).
 */
export function parseWordList(raw) {
  const lines = String(raw ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter((l) => l.trim());
  let found;
  const commas = lines.filter((l) => plain(l) && l.includes(","));
  const quotedCsv = lines.some((l) => /(^|,)\s*"[^"]*,[^"]*"/.test(l));
  if (quotedCsv || (commas.length && HEADER.test(tidy(csvCells(lines[0])[0]))))
    found = lines.map((l) => row(csvCells(l)));
  else
    found = lines.flatMap((l) => {
      if (!plain(l) || !l.includes(",")) return [parseLine(l)];
      const cells = csvCells(l.replace(BULLET, ""));
      // "apple, pear, plum" is a list of words; "apple, a round fruit" is a word and its meaning.
      const isList = cells.every(short) && (lines.length === 1 || cells.length > 3);
      return isList ? cells.map((c) => row([c])) : [row([cells[0], cells[1], cells.slice(2).join(",")])];
    });
  if (found.length > 1 && HEADER.test(found[0].w)) found.shift();
  const rows = [];
  const byWord = new Map();
  const repeated = [];
  for (const r of found) {
    if (!r.w) continue;
    const key = r.w.toLocaleLowerCase();
    const had = byWord.get(key);
    if (had) {
      repeated.push(r.w);
      had.d ||= r.d;
      had.x ||= r.x;
      continue;
    }
    byWord.set(key, r);
    rows.push(r);
  }
  return { rows: rows.slice(0, MAX_LINES), repeated, cut: Math.max(0, rows.length - MAX_LINES) };
}
