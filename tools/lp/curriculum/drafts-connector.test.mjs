// Starter drafts (what students may see, and when) and the public-page reader (what it may open).
import assert from "node:assert/strict";
import { test } from "node:test";
import { handleSourceImport } from "../../../functions/_lib/workspace/source-import.js";
import { isPublicName } from "../../../functions/_lib/workspace/source-import-address.js";
import { htmlToText } from "../../../functions/_lib/workspace/source-import-text.js";
import {
  CHECKS,
  DRAFT_KINDS,
  fillBlank,
  isReady,
  makeDraft,
  openBlanks,
  studentCopy,
} from "../../../lp/assets/strategies/curriculum/drafts.js";
import { extractUnits, makeCurriculum } from "../../../lp/assets/strategies/curriculum/extract.js";
import { mapLesson } from "../../../lp/assets/strategies/curriculum/language.js";
import { readText } from "../../../lp/assets/strategies/curriculum/read-source.js";

const NOW = "2026-01-05T12:00:00.000Z";
const source = readText(
  "Unit\tLesson\tGrade\tSubject\tObjective\tVocabulary\nMotion\tJuggling scarves\t2\tPE\tPerform a secret-marker cascade\trhythm; catch",
);
const curriculum = makeCurriculum(extractUnits(source), source, { now: NOW });
const [lesson] = curriculum.units[0].lessons;
lesson.map = mapLesson(lesson, null);
const BLOCKS = new Set([
  "passage",
  "audio",
  "mc",
  "order",
  "cloze",
  "short",
  "frames",
  "image",
  "rubric",
]);

test("each draft has every part, in blocks the Activity Builder knows", () => {
  for (const kind of DRAFT_KINDS) {
    const d = makeDraft(kind, { curriculum, lesson, now: NOW });
    assert.ok(
      d.student.blocks.every((b) => BLOCKS.has(b.type)),
      kind,
    );
    const titles = d.student.blocks.map((b) => b.title || b.prompt).join("|");
    for (const part of [
      /Warm-up/,
      /Words to use/,
      /Choose your support/,
      /On your own/,
      /Check yourself/,
      /at home/,
    ])
      assert.match(titles, part, kind);
    assert.ok(openBlanks(d).length > 0, `${kind} marks what the teacher must add`);
    assert.equal(d.teacher.rubric.length, 3);
  }
  assert.deepEqual(makeDraft("listening", { curriculum, lesson, now: NOW }).teacher.missing, [
    "audio",
  ]);
});

test("no student copy until every blank is filled and every check is ticked; then no teacher material in it", () => {
  const d = makeDraft("reading", { curriculum, lesson, now: NOW });
  d.teacher.key = "TEACHER KEY";
  const tick = () => {
    for (const c of CHECKS) d.checks[c] = true;
  };
  tick();
  assert.equal(studentCopy(d), null);
  for (const b of openBlanks(d)) fillBlank(d, b.what, "My words.");
  assert.equal(openBlanks(d).length, 0);
  assert.equal(studentCopy(d), null, "filling a blank clears the checks");
  tick();
  d.checks.rights = false;
  assert.equal(studentCopy(d), null);
  d.checks.rights = true;
  assert.equal(isReady(d), true);
  d.student.blocks[0].secret = "TEACHER KEY";
  const copy = studentCopy(d);
  const text = JSON.stringify(copy);
  assert.deepEqual(Object.keys(copy), ["title", "accent", "blocks"]);
  assert.ok(!/TEACHER KEY|secret|sourceId|quote|\[\[Add/.test(text));
});

const env = {
  WORKSPACE_SOURCE_IMPORT: "1",
  WORKSPACE_ENV: "local",
  WORKSPACE_SOURCE_HOSTS: "lessons.school.org, 10.0.0.1, localhost",
};
const page = new URL("https://thelanguagepage.com/api/workspace/source");
const html = (body, headers = {}, status = 200) =>
  new Response(body, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", ...headers },
  });
async function run(url, answer, over = {}) {
  const calls = [];
  const fetcher = async (href, init) => {
    calls.push({ href, init });
    return typeof answer === "function" ? answer(href, calls.length) : answer;
  };
  const out = await handleSourceImport({ env, url: page, body: { url }, fetcher, ...over });
  return { ...out, calls };
}
const OK = "https://lessons.school.org/unit-1";

test("connector: off by default, and an environment list does nothing in production", async () => {
  for (const e of [{}, { WORKSPACE_SOURCE_IMPORT: "true" }])
    assert.equal((await run(OK, html("x"), { env: e })).status, 404);
  for (const WORKSPACE_ENV of [undefined, "production"]) {
    const r = await run(OK, html("x"), { env: { ...env, WORKSPACE_ENV } });
    assert.deepEqual([r.status, r.body.error, r.calls.length], [400, "address", 0]);
  }
});

test("connector: refuses every address that is not an exact listed https site", async () => {
  for (const url of [
    "http://lessons.school.org/",
    "https://lessons.school.org:8443/",
    "https://me:pw@lessons.school.org/",
    "https://lessons.school.org./",
    "https://evil.lessons.school.org/",
    "https://lessons.school.org.evil.com/",
    "https://localhost/",
    "https://127.0.0.1/",
    "https://2130706433/",
    "https://0x7f.1/",
    "https://0177.0.0.1/",
    "https://10.0.0.1/",
    "https://[::1]/",
    "https://[::ffff:127.0.0.1]/",
    "file:///etc/passwd",
    "//lessons.school.org/",
    "",
    null,
    { href: OK },
  ]) {
    const r = await run(url, html("x"));
    assert.deepEqual([r.status, r.calls.length], [400, 0], String(url));
  }
  for (const h of ["printer.local", "db.internal", "169.254.169.254", "a", "x.localhost"])
    assert.equal(isPublicName(h), false, h);
});

test("connector: text only, no cookies sent, no markup returned", async () => {
  const r = await run(
    OK,
    html(
      "<title>t</title><h1>Unit 1</h1><script>steal()</script><p onclick=x>Ratios &amp; rates &lt;b&gt;</p><!-- hidden --><ul><li>One<li>Two</ul>",
    ),
  );
  assert.equal(r.status, 200);
  assert.equal(r.body.text, "# Unit 1\n\nRatios & rates <b>\n\nOne\nTwo");
  const { init } = r.calls[0];
  assert.equal(init.redirect, "manual");
  assert.deepEqual(Object.keys(init.headers), ["Accept"]);
});

test("connector: every redirect is checked again, three at most", async () => {
  const to = (Location) => new Response(null, { status: 302, headers: { Location } });
  assert.equal(
    (await run(OK, (_, n) => (n === 1 ? to("/unit-2") : html("<p>ok</p>")))).status,
    200,
  );
  const away = await run(OK, to("https://169.254.169.254/latest"));
  assert.deepEqual([away.body.error, away.calls.length], ["address", 1]);
  const down = await run(OK, to("http://lessons.school.org/"));
  assert.equal(down.body.error, "address");
  const loop = await run(OK, () => to("/again"));
  assert.deepEqual([loop.body.error, loop.calls.length], ["redirects", 4]);
});

test("connector: wrong type, too large, slow, failed and empty pages", async () => {
  assert.equal(
    (await run(OK, html("x", { "Content-Type": "application/pdf" }))).body.error,
    "type",
  );
  assert.equal((await run(OK, html("x", {}, 403))).body.error, "not-readable");
  assert.equal((await run(OK, html("<script>x</script>"))).body.error, "empty");
  let pulled = 0;
  const endless = new ReadableStream({
    pull(c) {
      pulled++;
      c.enqueue(new Uint8Array(100_000).fill(97));
    },
  });
  assert.equal((await run(OK, html(endless))).body.error, "size");
  assert.ok(pulled < 20);
  assert.equal((await run(OK, () => new Promise(() => {}), { timeout: 20 })).body.error, "timeout");
  assert.equal((await run(OK, () => Promise.reject(new Error("down")))).body.error, "not-readable");
});

test("markup reader: broken tags end, they do not leak or hang", () => {
  assert.equal(htmlToText("a <b title='>'>b</b> 3 < 4"), "a b 3 < 4");
  assert.equal(htmlToText("ok<script>bad()"), "ok");
  const start = Date.now();
  htmlToText("<".repeat(300_000));
  htmlToText("<script".repeat(50_000));
  assert.ok(Date.now() - start < 2000);
});
