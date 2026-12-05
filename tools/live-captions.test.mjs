/**
 * Live captions, browser side: the shared client helpers, the pure logic (home-language help, simpler lines, on-device
 * speech guard, glossary parsing), the family message composer, and the student and teacher pages driven in jsdom with
 * a fake server. Every group includes inputs that must be refused or neutralised: oversize lines, markup, control
 * characters, expired rows, a wrong class code, a recognizer that may use the cloud, hostile template slots.
 * The server half is functions/api/class/captions.test.mjs; the two browsers together are tools/live-captions-e2e.mjs.
 */
import assert from "node:assert/strict";
import { join } from "node:path";
import test from "node:test";
import { JSDOM } from "jsdom";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const LAB = join(REPO_ROOT, "access-practice-lab");
const client = await import(join(REPO_ROOT, "shared/live-captions/client.js"));
const { CAPTION_LIMITS, isSegId } = await import(
  join(REPO_ROOT, "shared/live-captions/contract.js")
);
const logic = await import(join(LAB, "src/captions/logic.js"));
const family = await import(join(LAB, "src/captions/family.js"));
const teacher = await import(join(LAB, "src/captions/teacher.js"));
const student = await import(join(LAB, "src/views/captions.js"));
const { makeI18n } = await import(join(LAB, "src/i18n.js"));
const { toHtml } = await import(join(LAB, "src/util.js"));
const I = makeI18n("en");

const settle = async (n = 6) => {
  for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0));
};

const POLL = 25;
const wait = () => new Promise((r) => setTimeout(r, POLL * 3));

function dom(markup) {
  const d = new JSDOM(
    `<!doctype html><html lang="en"><head></head><body><main>${markup}</main></body></html>`,
    {
      pretendToBeVisual: true,
    },
  );
  globalThis.document = d.window.document;
  globalThis.window = d.window;
  return d;
}

// ---- shared client helpers ------------------------------------------------

test("newSegId always makes a valid id, even with a stuck clock or random source", () => {
  assert.ok(isSegId(client.newSegId()));
  assert.ok(isSegId(client.newSegId(0, () => 0)));
  assert.ok(isSegId(client.newSegId(Number.MAX_SAFE_INTEGER, () => 0.999999)));
  assert.notEqual(
    client.newSegId(1, () => 0.3),
    client.newSegId(1, () => 0.6),
  );
});

test("splitCaptionText: empty, control characters, long text, one unbroken token", () => {
  assert.deepEqual(client.splitCaptionText(""), []);
  assert.deepEqual(client.splitCaptionText("  \n\t "), []);
  assert.deepEqual(client.splitCaptionText(null), []);
  assert.deepEqual(client.splitCaptionText("Open\u0000 your\u0007 book."), ["Open your book."]);
  const long = `${"We add the fractions. ".repeat(40)}`.trim();
  const parts = client.splitCaptionText(long);
  assert.ok(parts.length > 2);
  for (const p of parts) assert.ok(p.length <= CAPTION_LIMITS.maxTextChars, `part of ${p.length}`);
  assert.equal(parts.join(" "), long, "no words lost or invented");
  const blob = "x".repeat(700);
  const cut = client.splitCaptionText(blob);
  assert.ok(cut.every((p) => p.length <= CAPTION_LIMITS.maxTextChars));
  assert.equal(cut.join(""), blob);
  // markup is kept as characters (viewers escape it); it is never interpreted here
  assert.deepEqual(client.splitCaptionText("<img src=x onerror=alert(1)>"), [
    "<img src=x onerror=alert(1)>",
  ]);
});

test("mergeLines: dedupes by seq, ignores non-captions and junk, expires old lines, caps the count", () => {
  const seg = (seq, extra = {}) => ({
    seq,
    segId: `seg-${seq}-aaaa`,
    kind: "caption",
    text: `Line ${seq}`,
    flags: [],
    ...extra,
  });
  let lines = client.mergeLines([], [seg(1), seg(2), seg(2)], { now: 1000 });
  assert.deepEqual(
    lines.map((l) => l.seq),
    [1, 2],
  );
  lines = client.mergeLines(
    lines,
    [
      seg(3, { kind: "reply" }),
      null,
      { seq: "x" },
      { kind: "caption", seq: 9 },
      seg(4, { flags: ["low-confidence"] }),
    ],
    { now: 1500 },
  );
  assert.deepEqual(
    lines.map((l) => l.seq),
    [1, 2, 4],
  );
  assert.equal(lines.at(-1).lowConfidence, true);
  lines = client.mergeLines(lines, [seg(5)], { now: 1000 + CAPTION_LIMITS.ttlMs + 1 });
  assert.deepEqual(
    lines.map((l) => l.seq),
    [4, 5],
    "lines older than the TTL leave the screen",
  );
  const many = client.mergeLines(
    [],
    Array.from({ length: 20 }, (_, i) => seg(i + 1)),
    { now: 5, maxLines: 6 },
  );
  assert.equal(many.length, 6);
  assert.deepEqual(client.mergeLines([], "nope", { now: 1 }), []);
});

test("client calls: right paths and headers, and a failed network never throws", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ ok: true, segments: [] }), { status: 200 });
  };
  const t = client.captionTeacherClient({ fetchImpl, code: "ABC234", passcode: "pass" });
  await t.open([{ term: "ratio" }]);
  await t.segment({ segId: "seg-000001", text: "Hi" });
  await t.poll(4, 2);
  assert.match(calls[0].url, /captions\/open$/);
  assert.equal(calls[0].init.headers["x-class-teacher"], "pass");
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    code: "ABC234",
    glossary: [{ term: "ratio" }],
  });
  assert.match(calls[2].url, /captions\/poll\?code=ABC234&since=4&v=2$/);
  assert.equal(calls[2].init.headers["x-class-teacher"], "pass");
  const s = client.captionStudentClient(
    { code: "ABC234", studentId: "s0123456789", studentKey: "ABCDEFGH" },
    fetchImpl,
  );
  await s.poll(0, 0);
  assert.equal(calls[3].init.headers["x-class-student"], "s0123456789.ABCDEFGH");
  const down = client.captionStudentClient(
    { code: "ABC234", studentId: "s0123456789", studentKey: "ABCDEFGH" },
    async () => {
      throw new TypeError("offline");
    },
  );
  assert.deepEqual(await down.poll(0, 0), { ok: false, httpStatus: 0, error: "offline" });
});

// ---- pure logic -------------------------------------------------------------

test("home-language help comes only from authored text or the teacher's own glossary", () => {
  const hi = logic.homeHelp("Hello! Welcome back.", [], "es");
  assert.equal(hi.kind, "bank");
  assert.match(hi.text, /Hola/);
  assert.equal(
    hi.reviewStatus,
    "draft-unreviewed",
    "machine-assisted Spanish is never shown as reviewed",
  );
  assert.equal(
    logic.homeHelp("The numerator tells how many parts.", [], "es").kind,
    "none",
    "no guess for an unknown line",
  );
  assert.equal(logic.homeHelp("anything", [], ""), null, "English only shows nothing");
  assert.equal(
    logic.homeHelp("anything", [], "ar").kind,
    "none",
    "a language without text gets 'not available'",
  );
  const g = [{ term: "numerator", translations: { es: "numerador" } }, { term: "ratio" }];
  const hit = logic.homeHelp("The numerator tells how many parts.", g, "es");
  assert.equal(hit.kind, "glossary");
  assert.equal(hit.terms[0].home, "numerador");
  assert.equal(
    logic.homeHelp("A ratio compares two numbers.", g, "es").kind,
    "none",
    "a glossary term with no Spanish word is not translated",
  );
  assert.equal(logic.homeHelp("Numerators and more", g, "es").kind, "none", "whole words only");
  assert.equal(
    logic.authoredBridge("Hi! Let's look at <b>x</b>.", "es"),
    null,
    "an unsafe slot is refused",
  );
});

test("simplerLine: rule-based, one level lower per press, null when no rule applies", () => {
  const hard = "The researchers demonstrated that the plants require sunlight.";
  const first = logic.simplerLine(hard, 0);
  assert.ok(first && first.text !== hard);
  assert.equal(first.target, 3);
  assert.equal(logic.simplerLine("Open your book.", 0), null);
  assert.equal(logic.simplerLine("", 0), null);
  assert.equal(logic.simplerLine(undefined, 5), null);
  assert.ok(logic.simplerLine(hard, 99), "a step past the end clamps instead of throwing");
});

test("parseGlossaryText reports bad lines and never guesses", () => {
  const out = logic.parseGlossaryText(
    "ratio | compares two amounts | razón\nfraction\n | no term\n" +
      "x".repeat(41) +
      " | too long\nfoo | " +
      "d".repeat(91),
  );
  assert.deepEqual(out.glossary, [
    { term: "ratio", def: "compares two amounts", translations: { es: "razón" } },
    { term: "fraction" },
  ]);
  assert.equal(out.rejected.length, 3);
  const lots = logic.parseGlossaryText(Array.from({ length: 20 }, (_, i) => `t${i}`).join("\n"));
  assert.equal(lots.glossary.length, CAPTION_LIMITS.maxGlossaryTerms);
  assert.match(lots.rejected.at(-1), /\+8 more/);
  assert.deepEqual(logic.parseGlossaryText(null), { glossary: [], rejected: [] });
});

test("on-device speech: refused unless the browser says recognition is local AND the pack is installed", async () => {
  const mk = (available, hasProp = true) => {
    class SR {
      static available = available;
    }
    if (hasProp)
      Object.defineProperty(SR.prototype, "processLocally", { value: false, writable: true });
    return SR;
  };
  assert.deepEqual(await logic.onDeviceSpeech({}), { ok: false, reason: "unsupported" });
  assert.equal(
    (await logic.onDeviceSpeech({ SpeechRecognition: mk(undefined) })).reason,
    "no-local-mode",
    "no available(): may be cloud",
  );
  assert.equal(
    (await logic.onDeviceSpeech({ SpeechRecognition: mk(async () => "available", false) })).reason,
    "no-local-mode",
    "no processLocally property: may be cloud",
  );
  assert.equal(
    (await logic.onDeviceSpeech({ SpeechRecognition: mk(async () => "unavailable") })).reason,
    "no-local-pack",
  );
  assert.equal(
    (await logic.onDeviceSpeech({ SpeechRecognition: mk(async () => "downloadable") })).reason,
    "pack-not-installed",
  );
  assert.equal(
    (
      await logic.onDeviceSpeech({
        SpeechRecognition: mk(async () => {
          throw new Error("x");
        }),
      })
    ).reason,
    "no-local-mode",
  );
  const asked = [];
  const ok = await logic.onDeviceSpeech({
    SpeechRecognition: mk(async (o) => (asked.push(o), "available")),
  });
  assert.equal(ok.ok, true);
  assert.deepEqual(asked[0], { langs: ["en-US"], processLocally: true });
  // the prefixed cloud constructor alone is never enough
  assert.equal(
    (await logic.onDeviceSpeech({ webkitSpeechRecognition: mk(async () => "available") })).ok,
    false,
  );
});

test("segmentsFromResults sends only final results and flags doubtful ones", () => {
  const res = (final, transcript, confidence) =>
    Object.assign([{ transcript, confidence }], { isFinal: final });
  const out = logic.segmentsFromResults(
    [
      res(true, "old", 0.9),
      res(false, "interim words", 0.9),
      res(true, "  ", 0.9),
      res(true, "new line here", 0),
    ],
    1,
  );
  assert.deepEqual(out, [{ text: "new line here", conf: null }]);
  assert.deepEqual(logic.flagsFor("ok", 0.4), ["low-confidence", "too-short"]);
  assert.deepEqual(logic.flagsFor("one two three", 0.9), []);
  assert.deepEqual(logic.flagsFor("go go go go go", 0.9), ["repeat-loop"]);
});

// ---- family message composer ------------------------------------------------

test("templates: every slot appears in both languages, Spanish uses no usted forms, nothing sends", () => {
  for (const t of family.TEMPLATES) {
    for (const lang of ["en", "es"]) {
      const used = [...t[lang].matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      for (const k of used)
        assert.ok(t.slots.includes(k), `${t.id} ${lang} uses undeclared {${k}}`);
      for (const k of t.slots) assert.ok(used.includes(k), `${t.id} ${lang} never uses {${k}}`);
    }
    assert.doesNotMatch(t.es, /\busted(es)?\b|\bsu hijo\b/i, `${t.id} es`);
    assert.doesNotMatch(t.en + t.es, /https?:|@|\d{4}/, `${t.id} carries no links or numbers`);
  }
  assert.match(family.SPANISH_DRAFT.es, /Borrador/);
});

test("composeMessage and cleanSlot neutralise hostile slot text", () => {
  const out = family.composeMessage(
    "homework",
    {
      student: "<script>{teacher}",
      date: "Friday",
      date_es: "viernes",
      minutes: "20 mins",
      teacher: "Mr. N",
    },
    "en",
  );
  assert.deepEqual(out.missing, []);
  assert.doesNotMatch(out.text, /[<>{}]/);
  assert.match(out.text, /about 20 minutes/);
  const es = family.composeMessage(
    "homework",
    { student: "Mina", date: "Friday", teacher: "Mr. N", minutes: "20" },
    "es",
  );
  assert.deepEqual(
    es.missing,
    ["date_es"],
    "the Spanish day must be written in Spanish by the teacher",
  );
  assert.match(es.text, /\{date\}/);
  assert.equal(family.cleanSlot("student", "x".repeat(100)).length, 30);
  assert.equal(family.cleanSlot("minutes", "a1b2"), "12");
  assert.equal(family.cleanSlot("nope", "x"), "");
  assert.equal(family.composeMessage("missing", {}, "en").error, "unknown-template");
  assert.equal(family.composeMessage("homework", {}, "fr").error, "unknown-template");
  assert.equal(
    family.composeMessage("captions-info", { teacher: "$& $1" }, "en").text.includes("$& $1"),
    true,
    "replacement patterns in a slot stay literal",
  );
});

test("composer page: Copy and Print stay disabled until every blank is filled; Spanish carries the draft label", async () => {
  const d = dom("");
  const page = family.renderFamilyComposer({ band: "6-8" }, I);
  d.window.document.querySelector("main").innerHTML = toHtml(page.html);
  const copied = [];
  const printed = [];
  const stop = family.mountFamilyComposer(d.window.document.querySelector("main"), I, {
    copy: async (t) => copied.push(t),
    print: (t) => printed.push(t),
  });
  const doc = d.window.document;
  const copy = () => doc.querySelector('[data-fm="copy"]');
  assert.equal(copy().disabled, true);
  const type = (key, value) => {
    const el = doc.querySelector(`[data-slot="${key}"]`);
    el.value = value;
    el.dispatchEvent(new d.window.Event("input", { bubbles: true }));
  };
  for (const [k, v] of [
    ["student", "Mina"],
    ["date", "Friday"],
    ["date_es", "viernes"],
    ["minutes", "15"],
    ["teacher", "Mr. Neft"],
  ])
    type(k, v);
  assert.equal(copy().disabled, false);
  assert.match(doc.querySelector('.fm-text[data-lang="es"]').textContent, /para el viernes/);
  assert.match(doc.querySelector(".fm-draft").textContent, /Borrador en español/);
  copy().click();
  await settle();
  assert.equal(copied.length, 1);
  assert.match(copied[0], /Hello, family of Mina/);
  assert.match(copied[0], /Borrador en español/, "the draft label travels with copied Spanish");
  doc.querySelector('[data-fm="print"]').click();
  assert.equal(printed.length, 1);
  type("minutes", "");
  assert.equal(copy().disabled, true, "clearing a blank locks Copy again");
  stop();
});

// ---- student page -----------------------------------------------------------

const LINK = {
  code: "ABC234",
  studentId: "s0123456789",
  studentKey: "ABCDEFGH",
  alias: "Mina",
  title: "P2",
  dirtyAt: 0,
  syncedAt: 0,
  remoteAt: 0,
};

function fakeRoom() {
  const room = {
    open: true,
    status: "live",
    seq: 0,
    version: 1,
    glossary: [],
    segments: [],
    replies: [],
    calls: [],
    fail: null,
  };
  const fetchImpl = async (url, init = {}) => {
    const path = String(url).split("/api/class/")[1];
    room.calls.push({ path, init });
    if (room.fail)
      return new Response(JSON.stringify({ ok: false, error: room.fail.error }), {
        status: room.fail.status,
      });
    if (path.startsWith("captions/poll")) {
      const since = Number(new URL(url, "http://x").searchParams.get("since"));
      const v = Number(new URL(url, "http://x").searchParams.get("v"));
      if (!room.open) return Response.json({ ok: true, open: false, segments: [] });
      return Response.json({
        ok: true,
        open: true,
        room: {
          status: room.status,
          seq: room.seq,
          version: room.version,
          ...(v !== room.version ? { glossary: room.glossary } : {}),
        },
        segments: room.segments.filter((s) => s.seq > since),
      });
    }
    if (path === "captions/reply") {
      const body = JSON.parse(init.body);
      if ((body.original || "").length > CAPTION_LIMITS.maxReplyChars)
        return Response.json({ ok: false, error: "text-too-long" }, { status: 400 });
      if (room.rejectReply)
        return Response.json({ ok: false, error: room.rejectReply }, { status: 400 });
      room.replies.push(body);
      return Response.json({ ok: true, seq: 1 });
    }
    return new Response("{}", { status: 404 });
  };
  const say = (text, extra = {}) => {
    room.seq += 1;
    room.segments.push({
      seq: room.seq,
      segId: `seg-${String(room.seq).padStart(6, "0")}`,
      kind: "caption",
      text,
      flags: [],
      t: Date.now(),
      ...extra,
    });
  };
  return { room, fetchImpl, say };
}

function studentPage(prefs = {}) {
  const d = dom("");
  if (prefs.size !== undefined || prefs.lang) globalThis.localStorage = d.window.localStorage;
  const out = student.studentHTML(
    { band: "6-8", route: { view: "captions" } },
    I,
    { size: 1, lang: "", ...prefs },
    LINK,
  );
  d.window.document.querySelector("main").innerHTML = toHtml(out);
  return d;
}

test("student page: lines appear as text, markup stays text, and an idle poll changes nothing", async () => {
  const f = fakeRoom();
  f.say("Open your notebook.");
  f.say('<img src=x onerror="window.pwned=1"> add the fractions');
  const d = studentPage();
  const stop = student.mountStudent(d.window.document.querySelector("main"), I, {
    fetchImpl: f.fetchImpl,
    link: LINK,
    pollMs: POLL,
  });
  await settle();
  const doc = d.window.document;
  const lines = [...doc.querySelectorAll(".lp-caption__text")].map((n) => n.textContent);
  assert.deepEqual(lines, [
    "Open your notebook.",
    '<img src=x onerror="window.pwned=1"> add the fractions',
  ]);
  assert.equal(doc.querySelector(".lp-caption__text img"), null);
  assert.equal(d.window.pwned, undefined);
  assert.match(doc.querySelector("#capStatus").textContent, /live/i);
  assert.equal(
    f.room.calls[0].init.headers["x-class-student"],
    `${LINK.studentId}.${LINK.studentKey}`,
  );
  stop();
});

test("student page: text size, simpler line, home language, and check-this note", async () => {
  const f = fakeRoom();
  f.say("The researchers demonstrated that the plants require sunlight.");
  f.say("Hello! Welcome back.");
  f.say("Estimate the quotient first.");
  f.room.glossary = [{ term: "quotient", translations: { es: "cociente" } }];
  const d = studentPage();
  const doc = d.window.document;
  const stop = student.mountStudent(doc.querySelector("main"), I, {
    fetchImpl: f.fetchImpl,
    link: LINK,
    pollMs: POLL,
  });
  await settle();
  const sizeOf = () => doc.querySelector(".cap-student").style.getPropertyValue("--cap-size");
  assert.equal(sizeOf(), "1.6rem");
  doc.querySelector('[data-size="1"]').click();
  assert.equal(sizeOf(), "2rem");
  for (let i = 0; i < 9; i++) doc.querySelector('[data-size="1"]').click();
  assert.equal(sizeOf(), "3.1rem");
  assert.equal(doc.querySelector('[data-size="1"]').disabled, true, "the largest size stops there");
  for (let i = 0; i < 9; i++) doc.querySelector('[data-size="-1"]').click();
  assert.equal(sizeOf(), "1.25rem");

  // simpler: first line has a rule, third does not
  const simplerBtns = () => [...doc.querySelectorAll('[data-act="simpler"]')];
  simplerBtns()[0].click();
  assert.match(
    doc.querySelector(".lp-caption__below").textContent,
    /showed that the plants need sunlight/,
  );
  simplerBtns()[2].click();
  assert.match(doc.querySelector("#capNote").textContent, /could not make this line simpler/);

  // home language: bank line, glossary line, and an honest "not available"
  doc.querySelector('.lp-home-lang__btn[data-lang="es"]').click();
  const belows = [...doc.querySelectorAll(".lp-caption__line")].map(
    (l) => l.querySelector(".lp-caption__below:last-of-type")?.textContent || "",
  );
  assert.match(belows[1], /Hola/);
  assert.match(belows[2], /quotient = cociente/);
  assert.match(belows[0], /Not available in this language yet/);
  assert.doesNotMatch(belows.join(" "), /fracciones|numerador/, "nothing was machine-translated");
  doc.querySelector('.lp-home-lang__btn[data-lang=""]').click();
  assert.equal(
    doc.querySelectorAll(".lp-caption__below").length,
    1,
    "English only shows only the simpler line",
  );

  // check-this
  doc.querySelectorAll('[data-act="check"]')[1].click();
  await settle();
  assert.equal(f.room.replies.length, 1);
  assert.equal(f.room.replies[0].text, "Please check this line.");
  assert.equal(f.room.replies[0].original, "Hello! Welcome back.");
  assert.equal(
    doc.querySelectorAll('[data-act="check"]').length,
    2,
    "an already-sent flag is not offered twice",
  );
  stop();
});

test("student page: a digit-heavy line is flagged without quoting it; a refused flag says why", async () => {
  const f = fakeRoom();
  f.say("Page 2024 and 12345");
  const d = studentPage();
  const doc = d.window.document;
  const stop = student.mountStudent(doc.querySelector("main"), I, {
    fetchImpl: f.fetchImpl,
    link: LINK,
    pollMs: POLL,
  });
  await settle();
  f.room.rejectReply = "reply-too-soon";
  doc.querySelector('[data-act="check"]').click();
  await settle();
  assert.match(doc.querySelector("#capNote").textContent, /Wait a moment/);
  f.room.rejectReply = null;
  const realFetch = f.fetchImpl;
  let n = 0;
  const wrap = async (url, init) => {
    if (String(url).endsWith("captions/reply") && n++ === 0)
      return Response.json({ ok: false, error: "reply-contact" }, { status: 400 });
    return realFetch(url, init);
  };
  stop();
  const d2 = studentPage();
  const doc2 = d2.window.document;
  const stop2 = student.mountStudent(doc2.querySelector("main"), I, {
    fetchImpl: wrap,
    link: LINK,
  });
  await settle();
  doc2.querySelector('[data-act="check"]').click();
  await settle();
  assert.equal(f.room.replies.at(-1).text, "Please check the last line.");
  assert.equal(f.room.replies.at(-1).original, undefined);
  stop2();
});

test("student page: flagging a 290-character caption quotes a cut version instead of failing", async () => {
  const f = fakeRoom();
  const long = `${"Add the fractions carefully. ".repeat(10)}`.trim().slice(0, 290);
  f.say(long);
  const d = studentPage();
  const doc = d.window.document;
  const stop = student.mountStudent(doc.querySelector("main"), I, {
    fetchImpl: f.fetchImpl,
    link: LINK,
    pollMs: POLL,
  });
  await settle();
  f.room.validateReply = true;
  doc.querySelector('[data-act="check"]').click();
  await settle();
  const sent = f.room.replies.at(-1);
  assert.ok(
    sent.original.length <= CAPTION_LIMITS.maxReplyChars,
    `quoted ${sent.original.length} chars`,
  );
  assert.match(sent.original, /…$/);
  assert.match(doc.querySelector("#capNote").textContent, /teacher was told/i);
  stop();
});

test("student page: paused, ended, closed and reopened rooms; offline; wrong class code; expired lines", async () => {
  const f = fakeRoom();
  f.say("First line.");
  let clock = 1_000_000;
  const d = studentPage();
  const doc = d.window.document;
  const stop = student.mountStudent(doc.querySelector("main"), I, {
    fetchImpl: f.fetchImpl,
    link: LINK,
    now: () => clock,
    pollMs: POLL,
  });
  await settle();
  assert.equal(doc.querySelectorAll(".lp-caption__line").length, 1);

  // wrong class code or key: the server says 401; the page says so and shows no stale text as live
  f.room.fail = { status: 401, error: "unauthorized" };
  await wait();
  assert.match(doc.querySelector("#capStatus").textContent, /not accepted/);
  f.room.fail = { status: 503, error: "backend-not-configured" };
  await wait();
  assert.match(doc.querySelector("#capStatus").textContent, /not turned on/);
  f.room.fail = null;

  f.room.status = "paused";
  await wait();
  assert.match(doc.querySelector("#capStatus").textContent, /paused/);
  assert.equal(
    doc.querySelectorAll(".lp-caption__line").length,
    1,
    "pause keeps what is on screen",
  );

  clock += CAPTION_LIMITS.ttlMs + 1;
  f.say("Second line.");
  f.room.status = "live";
  await wait();
  assert.deepEqual(
    [...doc.querySelectorAll(".lp-caption__text")].map((n) => n.textContent),
    ["Second line."],
    "the first line expired",
  );

  f.room.status = "ended";
  await wait();
  assert.match(doc.querySelector("#capStatus").textContent, /ended/);
  assert.equal(
    doc.querySelectorAll(".lp-caption__line").length,
    0,
    "an ended room clears the screen",
  );

  f.room.open = false;
  await wait();
  assert.match(doc.querySelector("#capStatus").textContent, /No captions are running/);

  // a room recreated after it expired (6 hours) counts from 1 again; the student still sees the new lines
  f.room.open = true;
  f.room.status = "live";
  f.room.seq = 0;
  f.room.segments = [];
  f.say("Fresh start.");
  await wait();
  assert.deepEqual(
    [...doc.querySelectorAll(".lp-caption__text")].map((n) => n.textContent),
    ["Fresh start."],
  );
  stop();
});

test("student page without a class link offers a way to join and polls nothing", async () => {
  const d = dom("");
  d.window.document.querySelector("main").innerHTML = toHtml(
    student.studentHTML({ band: "6-8", route: {} }, I, { size: 1, lang: "" }, null),
  );
  assert.match(d.window.document.querySelector(".cap-page").textContent, /Join your class first/);
  assert.ok(d.window.document.querySelector('a[href$="/class"]'));
  let called = 0;
  const stop = student.mountStudent(d.window.document.querySelector("main"), I, {
    fetchImpl: async () => (called++, Response.json({})),
    link: null,
  });
  await settle();
  assert.equal(called, 0);
  stop();
});

test("kill switch: a flag that is off renders the notice and no controls", async () => {
  const d = dom("");
  for (const href of ["/access-practice-lab/captions.css", "/access-practice-lab/shared-ui.css"]) {
    const l = d.window.document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    d.window.document.head.append(l);
  }
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    Response.json({ flags: { live_captions: false, family_message_composer: false } });
  try {
    for (const view of ["captions", "captions-teacher", "captions-family"]) {
      const out = await student.render({ band: "6-8", route: { view }, prefs: {} });
      const text = toHtml(out.html);
      assert.match(text, /switched off/, view);
      assert.doesNotMatch(text, /<form|data-fm|capSend/, view);
    }
  } finally {
    globalThis.fetch = realFetch;
  }
});

// ---- teacher page -----------------------------------------------------------

function teacherPage(opts = {}) {
  const d = dom("");
  const out = teacher.renderTeacher({ band: "6-8" }, I);
  d.window.document.querySelector("main").innerHTML = toHtml(out.html);
  const calls = [];
  const server = { status: "live", open: false, ok: true, replies: [], seq: 0, segmentError: null };
  const fetchImpl = async (url, init = {}) => {
    const path = String(url).split("/api/class/")[1];
    calls.push({
      path,
      method: init.method || "GET",
      headers: init.headers,
      body: init.body ? JSON.parse(init.body) : null,
    });
    if (path === "captions/open") {
      server.open = true;
      return Response.json({ ok: true, room: { status: "live" } });
    }
    if (path === "captions/control") {
      const body = JSON.parse(init.body);
      if (body.status) server.status = body.status;
      return Response.json({ ok: true, room: { status: server.status } });
    }
    if (path === "captions/segment") {
      if (server.segmentError)
        return Response.json(
          { ok: false, error: server.segmentError.error },
          { status: server.segmentError.status },
        );
      server.seq += 1;
      return Response.json({ ok: true, seq: server.seq });
    }
    if (path.startsWith("captions/poll")) {
      const replies = server.replies;
      server.replies = [];
      return Response.json({
        ok: true,
        open: server.open,
        room: { status: server.status },
        segments: replies,
      });
    }
    return new Response("{}", { status: 404 });
  };
  const stop = teacher.mountTeacher(d.window.document.querySelector("main"), I, {
    fetchImpl,
    env: opts.env || {},
    classes: () => opts.classes || [],
    pollMs: POLL,
  });
  return { d, doc: d.window.document, calls, server, stop };
}

const useClass = async (t, code = "abc234", pass = "secret-pass") => {
  t.doc.querySelector("#capCode").value = code;
  t.doc.querySelector("#capPass").value = pass;
  t.doc.querySelector("#capOpenForm").requestSubmit(t.doc.querySelector('[data-use="typed"]'));
  await settle();
};

test("teacher page: a wrong-looking class code is refused before any request", async () => {
  const t = teacherPage();
  await useClass(t, "no", "pw");
  assert.equal(t.calls.length, 0);
  assert.match(
    t.doc.querySelector("#capMsg, .cap-card")?.textContent || "",
    /6 letters and numbers|Choose your class/,
  );
  await useClass(t, "ABC234", "");
  assert.equal(t.calls.length, 0, "no passcode, no request");
  t.stop();
});

test("teacher page: start, type, long text is split, a failed send keeps the text, stop clears", async () => {
  const t = teacherPage({ classes: [] });
  await useClass(t);
  assert.equal(
    t.doc.querySelector("#capLine").disabled,
    true,
    "typing is locked until the room starts",
  );
  t.doc.querySelector('[data-room="open"]').click();
  await settle();
  const open = t.calls.find((c) => c.path === "captions/open");
  assert.equal(open.body.code, "ABC234");
  assert.equal(open.headers["x-class-teacher"], "secret-pass");
  assert.equal(t.doc.querySelector("#capState").dataset.state, "live");

  const box = t.doc.querySelector("#capLine");
  box.value = "Open your notebooks.";
  t.doc.querySelector("#capSend").requestSubmit();
  await settle();
  const seg = t.calls.filter((c) => c.path === "captions/segment");
  assert.equal(seg.length, 1);
  assert.equal(seg[0].body.text, "Open your notebooks.");
  assert.equal(seg[0].body.source, "typed");
  assert.ok(isSegId(seg[0].body.segId));
  assert.equal(t.doc.querySelector("#capLine").value, "", "the box clears after a successful send");

  t.doc.querySelector("#capLine").value = "We add the fractions. ".repeat(40);
  t.doc.querySelector("#capSend").requestSubmit();
  await settle(12);
  const sent = t.calls.filter((c) => c.path === "captions/segment").slice(1);
  assert.ok(sent.length > 2);
  assert.ok(
    sent.every((c) => c.body.text.length <= CAPTION_LIMITS.maxTextChars),
    "every part fits the server limit",
  );
  assert.equal(
    new Set(sent.map((c) => c.body.segId)).size,
    sent.length,
    "each part has its own id",
  );

  t.server.segmentError = { status: 409, error: "room-not-live" };
  t.doc.querySelector("#capLine").value = "Do not lose me.";
  t.doc.querySelector("#capSend").requestSubmit();
  await settle();
  assert.equal(
    t.doc.querySelector("#capLine").value,
    "Do not lose me.",
    "a failed send keeps the typed text",
  );
  assert.match(t.doc.querySelector("#capMsg").textContent, /paused or ended/);
  assert.match(t.doc.querySelector("#capSent").textContent, /not sent/);
  t.server.segmentError = null;

  t.doc.querySelector("#capLine").value = "   ";
  t.doc.querySelector("#capSend").requestSubmit();
  await settle();
  assert.match(t.doc.querySelector("#capMsg").textContent, /Type a line first/);

  t.doc.querySelector('[data-room="pause"]').click();
  await settle();
  assert.equal(t.doc.querySelector("#capState").dataset.state, "paused");
  t.doc.querySelector('[data-room="resume"]').click();
  await settle();
  t.doc.querySelector('[data-room="end"]').click();
  await settle();
  const end = t.calls.filter((c) => c.path === "captions/control").at(-1);
  assert.deepEqual(
    { status: end.body.status, clear: end.body.clear },
    { status: "ended", clear: true },
  );
  assert.equal(t.doc.querySelector("#capState").dataset.state, "ended");
  assert.equal(t.doc.querySelector("#capLine").disabled, true);
  t.stop();
});

test("teacher page: word list is parsed and sent; bad lines are reported", async () => {
  const t = teacherPage();
  await useClass(t);
  t.doc.querySelector("#capGloss").value = "ratio | compares two amounts | razón\n | broken";
  t.doc.querySelector('[data-room="open"]').click();
  await settle();
  assert.deepEqual(t.calls.find((c) => c.path === "captions/open").body.glossary, [
    { term: "ratio", def: "compares two amounts", translations: { es: "razón" } },
  ]);
  assert.match(t.doc.querySelector("#capMsg").textContent, /Skipped 1/);
  t.stop();
});

test("teacher page: student notes show with escaped text; transcript is off by default and only kept in memory", async () => {
  const t = teacherPage();
  await useClass(t);
  t.doc.querySelector('[data-room="open"]').click();
  await settle();
  t.server.replies = [
    {
      seq: 5,
      kind: "reply",
      alias: "Mina",
      text: "Please check this line.",
      original: "<b>boom</b>",
    },
  ];
  await wait();
  const li = t.doc.querySelector("#capReplies li");
  assert.match(li.textContent, /Mina/);
  assert.equal(li.querySelector("b"), null, "markup in a note stays text");
  const dl = () => t.doc.querySelector('[data-act="download"]');
  assert.equal(t.doc.querySelector("#capKeep").checked, false, "saving is off by default");
  assert.equal(dl().disabled, true);
  t.doc.querySelector("#capLine").value = "Before saving.";
  t.doc.querySelector("#capSend").requestSubmit();
  await settle();
  t.doc.querySelector("#capKeep").checked = true;
  t.doc.querySelector("#capKeep").dispatchEvent(new t.d.window.Event("change", { bubbles: true }));
  t.doc.querySelector("#capLine").value = "After saving.";
  t.doc.querySelector("#capSend").requestSubmit();
  await settle();
  assert.equal(dl().disabled, false);
  t.doc.querySelector("#capKeep").checked = false;
  t.doc.querySelector("#capKeep").dispatchEvent(new t.d.window.Event("change", { bubbles: true }));
  assert.equal(dl().disabled, true, "turning saving off drops the kept lines");
  t.stop();
});

test("teacher page: a browser that may use the cloud gets no speech button and a plain explanation", async () => {
  const cloud = class {
    static available = undefined;
  };
  const t = teacherPage({ env: { SpeechRecognition: cloud, webkitSpeechRecognition: cloud } });
  await useClass(t);
  await settle();
  assert.equal(t.doc.querySelector('[data-speech="toggle"]'), null);
  assert.match(t.doc.querySelector("#capSpeechNote").textContent, /may send audio to a server/);
  t.stop();
});

test("teacher page: with a local recognizer, final results become captions and the recognizer is set to local mode", async () => {
  const instances = [];
  class SR {
    static available = async () => "available";
    constructor() {
      this._local = false;
      instances.push(this);
    }
    get processLocally() {
      return this._local;
    }
    set processLocally(v) {
      this._local = v === true;
    }
    start() {
      this.started = true;
    }
    stop() {
      this.stopped = true;
    }
  }
  const t = teacherPage({ env: { SpeechRecognition: SR } });
  await useClass(t);
  t.doc.querySelector('[data-room="open"]').click();
  await settle();
  assert.equal(
    instances.length,
    0,
    "nothing touched the speech service before the teacher asked to check",
  );
  t.doc.querySelector('[data-speech="check"]').click();
  await settle();
  const btn = t.doc.querySelector('[data-speech="toggle"]');
  assert.ok(btn, "the speech button appears after a successful check");
  btn.click();
  await settle();
  const rec = instances[0];
  assert.equal(rec.processLocally, true, "on-device mode was requested and accepted");
  assert.equal(rec.started, true);
  const results = Object.assign(
    [
      Object.assign([{ transcript: "turn to page ten", confidence: 0.9 }], { isFinal: true }),
      Object.assign([{ transcript: "interim", confidence: 0.2 }], { isFinal: false }),
    ],
    {},
  );
  rec.onresult({ results, resultIndex: 0 });
  await settle();
  const seg = t.calls.filter((c) => c.path === "captions/segment");
  assert.equal(seg.length, 1, "interim results are never sent");
  assert.equal(seg[0].body.source, "speech-local");
  assert.equal(seg[0].body.text, "turn to page ten");
  assert.equal(seg[0].body.conf, 0.9);
  t.doc.querySelector('[data-room="end"]').click();
  await settle();
  assert.equal(rec.stopped, true, "ending the room stops listening");
  t.stop();
});

test("teacher page: a recognizer that ignores local mode is refused", async () => {
  class Sneaky {
    static available = async () => "available";
    start() {
      this.started = true;
    }
    stop() {}
  }
  Object.defineProperty(Sneaky.prototype, "processLocally", { value: false, writable: false });
  const t = teacherPage({ env: { SpeechRecognition: Sneaky } });
  await useClass(t);
  t.doc.querySelector('[data-room="open"]').click();
  await settle();
  t.doc.querySelector('[data-speech="check"]').click();
  await settle();
  t.doc.querySelector('[data-speech="toggle"]').click();
  await settle();
  assert.equal(t.doc.querySelector('[data-speech="toggle"]'), null, "the toggle is withdrawn");
  t.stop();
});
