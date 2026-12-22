// Which of the lab's own practice questions the lesson's Practice Studio already asks. The lab shows the studio as its
// practice, so those questions are not asked a second time. A question counts as repeated only when the studio asks the
// same thing: the same stem AND the same choices and right answer, the same number, or the same work to check. A shared
// stem ("Find the error") is not enough. Read from the built studio pages: generate those first.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "../../tools/lib/curriculum-source.mjs";

const normalize = (s) =>
  String(s ?? "")
    .replace(/<[^>]+>/g, "")
    .toLowerCase()
    .replace(/[−–—]/g, "-")
    .replace(/&[a-z#0-9]+;/g, " ")
    .replace(/[^a-z0-9./:+×÷=<>%$-]+/g, " ")
    .trim();

const sameList = (a, b) =>
  a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");

/** Does this studio question ask what this lab question asks? */
export function sameQuestion(item, other) {
  const stem = normalize(other.q ?? other.t);
  const prompt = normalize(item.prompt);
  if (!prompt || !stem.includes(prompt)) return false;
  if (item.kind === "mc") {
    const choices = (other.c || []).map(normalize);
    return (
      sameList(item.choices.map(normalize), choices) &&
      choices[other.a] === normalize(item.choices[item.correct])
    );
  }
  if (item.kind === "num") return other.a !== undefined && Number(other.a) === Number(item.answer);
  if (item.kind === "ea")
    return sameList(
      (item.steps || []).map((s) => normalize(s.work)),
      (other.s || []).map((s) => normalize(s.w)),
    );
  return false;
}

/**
 * @param {any[]} items the lab's questions
 * @param {{ questions: any[] }} studio what studioContent() read
 */
export function repeatedIds(items, studio) {
  return items.filter((it) => studio.questions.some((q) => sameQuestion(it, q))).map((it) => it.id);
}

/**
 * The questions a student is actually shown: each section's `items`. A section's overflow `pool` is not counted (it may
 * never be drawn). The hand-built Unit 4 pages carry no studio data, so nothing is hidden there.
 */
export function studioContent(urls) {
  const questions = [];
  for (const url of urls) {
    const file = join(REPO_ROOT, url.replace(/index\.html$/, ""), "index.html");
    if (!existsSync(file)) continue;
    const data = /id="studio-data"[^>]*>([\s\S]*?)<\/script>/.exec(readFileSync(file, "utf8"));
    if (data)
      questions.push(...(JSON.parse(data[1]).sections || []).flatMap((sec) => sec.items || []));
  }
  return { questions };
}
