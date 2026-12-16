// Picture to Sentence (/early/picture-writing), the K-2 writing track: the feedback checks (kind, one next step,
// invented spelling accepted, never a score, never a rewrite, no answer leak), the task schema, the deep-link
// allowlist, the early gate (3-8 rooms stay gated for K-2, existing answers unchanged), the pinned stylesheet version,
// and the page itself mounted in JSDOM the way the router mounts it (chooser, task, tiles, save, book, print page).
//   node --test tools/access-early-writing.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const LAB = new URL("../access-practice-lab/", import.meta.url);
const TASKS = JSON.parse(
  readFileSync(new URL("content/early-writing/tasks.json", LAB), "utf8"),
).tasks;

const dom = new JSDOM(
  "<!doctype html><html><head></head><body><main id='app'></main><div id='labLive'></div></body></html>",
  {
    url: "https://thelanguagepage.com/access-practice-lab/early/picture-writing?grades=K",
  },
);
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.localStorage = dom.window.localStorage;
globalThis.location = dom.window.location;
globalThis.Event = dom.window.Event;
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
const spoken = [];
dom.window.speechSynthesis = {
  speak: (u) => spoken.push(u.text),
  cancel() {},
  getVoices: () => [],
};
globalThis.speechSynthesis = dom.window.speechSynthesis;
globalThis.SpeechSynthesisUtterance = dom.window.SpeechSynthesisUtterance = class {
  constructor(t) {
    this.text = t;
  }
};
globalThis.fetch = async (url) => {
  const rel = String(url).replace(/^.*\/access-practice-lab\//, "");
  return { ok: true, json: async () => JSON.parse(readFileSync(new URL(rel, LAB), "utf8")) };
};

const check = await import("../access-practice-lab/src/early/picture-writing-check.js");
const model = await import("../access-practice-lab/src/early/picture-writing-model.js");
const scenes = await import("../access-practice-lab/src/early/scenes.js");
const gate = await import("../access-practice-lab/src/early/gate.js");
const { makeI18n } = await import("../access-practice-lab/src/i18n.js");
const { toHtml } = await import("../access-practice-lab/src/util.js");
const { CONTENT_BANDS, isEarlyBand } = await import("../access-practice-lab/src/bands.js");
const hub = await import("../access-practice-lab/src/views/early-hub.js");
const pw = await import("../access-practice-lab/src/early/picture-writing.js");

const task = (id) => TASKS.find((t) => t.id === id);
const STAGES = Object.keys(check.STAGE_SHAPE);
const allText = (r) =>
  [r.next, ...r.working]
    .filter(Boolean)
    .flatMap((m) => [m.en, m.es])
    .join("\n");

test("feedback: invented spelling counts as picture words, and spelling is never checked", () => {
  const cases = [
    ["The kid wats fr the bs.", "k-bus-stop", "K", "write", "bs"],
    ["I se red apls.", "k-market", "K", "write", "apls"],
    ["The frg hops in the pnd.", "k-pond", "K", "write", "frg"],
    ["The chld maks a snoman.", "g1-snow-day", "1", "sentence", "snoman"],
    ["The ise melts in the son.", "g1-ice-melt", "1", "sentence", "ise"],
  ];
  for (const [text, id, band, stage, attempt] of cases) {
    const r = check.checkWriting(text, { band, stage, task: task(id) });
    assert.ok(
      r.seen.pictureWords.includes(attempt),
      `${id}: "${attempt}" counts as a picture word`,
    );
    assert.equal(
      r.next,
      null,
      `${id}: a phonetic sentence with capital, verb and end mark meets every K-1 check`,
    );
    assert.doesNotMatch(allText(r), /spell/i, `${id}: nothing about spelling`);
  }
  // Across every task and stage, no check is ever about spelling, and the limits note says so.
  for (const t of TASKS)
    for (const stage of STAGES) {
      const r = check.checkWriting("the dg runz fast", { band: t.band, stage, task: t });
      assert.notEqual(r.next?.id, "spelling");
      assert.doesNotMatch(allText(r), /spell/i);
      assert.match(r.limits[0], /does not check spelling/);
    }
  assert.equal(check.soundsLike("is", "ice"), false, "a little word is itself, not an attempt");
  assert.equal(check.soundsLike("dog", "bus"), false);
});

test("feedback: one kind next step, in a fixed order, deterministic, never a score, never a rewrite", () => {
  const t = task("k-bus-stop");
  const order = [
    ["", "words"],
    ["I like dogs.", "picture"],
    ["The child at the bus.", "verb"],
    ["the child waits for the bus.", "capital"],
    ["The child waits for the bus", "end"],
  ];
  for (const [text, id] of order) {
    const a = check.checkWriting(text, { band: "K", stage: "write", task: t });
    const b = check.checkWriting(text, { band: "K", stage: "write", task: t });
    assert.deepEqual(a, b, "same writing, same feedback");
    assert.equal(a.next?.id, id, `"${text}" -> ${id}`);
    assert.deepEqual(Object.keys(a).sort(), ["limits", "next", "seen", "working"]);
    assert.doesNotMatch(JSON.stringify(a), /score|points|level|grade|wrong|incorrect/i);
  }
  const typed = "the kid wats fr the bs";
  const r = check.checkWriting(typed, { band: "K", stage: "write", task: t });
  assert.doesNotMatch(
    JSON.stringify(r),
    /\bwaits\b|\bThe kid\b|\bbus\b/,
    "no corrected copy of the writing",
  );
  const g1 = task("g1-library");
  assert.equal(
    check.checkWriting("The child picks a book.", { band: "1", stage: "expand", task: g1 }).next
      ?.id,
    "expand",
  );
  assert.equal(
    check.checkWriting("The child picks a book. It is fun.", {
      band: "1",
      stage: "connect",
      task: g1,
    }).next?.id,
    "order",
  );
  // A little word inside a bank phrase ("in the sun") is not a picture word, so "The" cannot answer "where".
  assert.equal(
    check.checkWriting("The ise melts.", { band: "1", stage: "expand", task: task("g1-ice-melt") })
      .next?.id,
    "expand",
  );
  const g2 = task("g2-set-table");
  assert.equal(
    check.checkWriting("I set the plates on the table.", {
      band: "2-3",
      stage: "because",
      task: g2,
    }).next?.id,
    "join",
  );
  assert.equal(
    check.checkWriting("First, put a plate. Last, put a cup. Next, put a fork.", {
      band: "2-3",
      stage: "sequence",
      task: g2,
    }).next?.id,
    "order",
  );
  assert.equal(
    check.checkWriting(
      "Put plates on the table. Put a fork by it. Put a cup by it. Put a napkin down.",
      { band: "2-3", stage: "paragraph", task: g2 },
    ).next?.id,
    "closing",
  );
  assert.equal(
    check.checkWriting("Put plates on the table.", { band: "2-3", stage: "paragraph", task: g2 })
      .next?.id,
    "count",
  );
});

test("feedback: no answer leak, every model meets its own band's checks", () => {
  const finalStage = { K: "write", 1: "connect", "2-3": "paragraph" };
  for (const t of TASKS) {
    const models = t.models.map((m) => m.replace(/[.!?]$/, "").toLowerCase());
    for (const stage of STAGES)
      for (const text of [
        "",
        "I see it",
        "the dg runz",
        t.frames["1"][0],
        t.models[0].split(" ").slice(0, 3).join(" "),
      ]) {
        const said = allText(
          check.checkWriting(text, { band: t.band, stage, task: t }),
        ).toLowerCase();
        for (const m of models)
          assert.ok(!said.includes(m), `${t.id} ${stage}: feedback repeats a model sentence`);
      }
    const r = check.checkWriting(t.models.join(" "), {
      band: t.band,
      stage: finalStage[t.band],
      task: t,
    });
    assert.equal(r.next, null, `${t.id}: its own model meets every check (${r.next?.id})`);
  }
});

test("task schema: 24+ original picture tasks, every band, every topic, alt text, frames for every level, models, hints", () => {
  assert.ok(TASKS.length >= 24);
  for (const band of ["K", "1", "2-3"])
    assert.ok(TASKS.filter((t) => t.band === band).length >= 8, `band ${band}`);
  for (const topic of ["school", "community", "science", "math", "social", "functional"])
    assert.ok(
      TASKS.some((t) => t.topic === topic),
      `topic ${topic}`,
    );
  for (const form of ["note", "invitation", "label", "how-to"])
    assert.ok(
      TASKS.some((t) => t.form === form),
      `functional ${form}`,
    );
  assert.equal(new Set(TASKS.map((t) => t.id)).size, TASKS.length, "unique ids");
  for (const t of TASKS)
    assert.deepEqual(
      model.taskProblems(t, { scenes: scenes.SCENES, altOf: scenes.sceneAlt }),
      [],
      t.id,
    );
  const mathWords = TASKS.filter((t) => t.topic === "math").flatMap((t) => t.bank.map((b) => b[0]));
  for (const w of ["more", "fewer", "same", "longer"])
    assert.ok(mathWords.includes(w), `math word ${w}`);
  // The validator itself catches a broken task.
  const broken = {
    ...task("k-bus-stop"),
    scene: "nope",
    frames: { 1: ["a"], 2: [], 3: [] },
    models: ["no capital"],
  };
  assert.ok(
    model.taskProblems(broken, { scenes: scenes.SCENES, altOf: scenes.sceneAlt }).length >= 3,
  );
});

test("deep links: only listed tasks for this band open; level folds the Writing Studio scale; nothing else is read", () => {
  const read = (s, band = "K") => model.readDeepLink(s, TASKS, band);
  assert.deepEqual(read("?task=k-bus-stop&level=1"), {
    taskId: "k-bus-stop",
    support: 1,
    view: "",
  });
  assert.equal(read("?task=k-bus-stop&level=4").support, 2);
  assert.equal(read("?task=k-bus-stop&level=6").support, 3);
  assert.equal(read("?task=k-bus-stop&level=9").support, 0);
  assert.equal(read("?task=k-bus-stop&level=<b>").support, 0);
  assert.equal(read("?task=g1-library").taskId, "", "another band's task does not open");
  assert.equal(read("?task=nope").taskId, "");
  assert.equal(read("?task=%3Cscript%3E").taskId, "");
  assert.equal(read("?view=book").view, "book");
  assert.equal(read("?view=admin").view, "");
  for (const n of [1, 2, 3]) {
    const link = model.taskLink("https://x.org", "/access-practice-lab", "2-3", "g2-kite", n);
    const url = new URL(link);
    assert.equal(url.pathname, "/access-practice-lab/early/picture-writing");
    assert.deepEqual(read(url.search, "2-3"), { taskId: "g2-kite", support: n, view: "" });
  }
});

test("gate: grades 3-8 rooms stay closed to K-2, existing answers unchanged, the track is open", () => {
  const can = (route) => gate.earlyCanOpen(route);
  assert.equal(can({ view: "early", id: "picture-writing" }), true);
  assert.equal(can({ view: "early", id: "sentences" }), true);
  assert.equal(can({ view: "access-prep", id: "" }), true);
  assert.equal(can({ view: "write", id: "", tab: "quick" }), true);
  assert.equal(
    can({ view: "write", id: "", tab: "" }),
    false,
    "/write stays the gate panel for K-2",
  );
  assert.equal(can({ view: "write", id: "wrt-some-task", tab: "" }), false);
  for (const view of ["reality", "missions", "mission", "exhibition", "tests", "arena", "speak"])
    assert.equal(can({ view, id: "" }), false, view);
  // 765cee2c0d opened the whole Science of Reading Studio to K-2 (dedicated K, Grade 1, Grade 2 studios), not only the path.
  assert.equal(can({ view: "science-of-reading", id: "path" }), true);
  assert.equal(can({ view: "science-of-reading", id: "" }), true);
  assert.equal(isEarlyBand("3-5"), false, "grades 3-5 are never gated");
  assert.equal(isEarlyBand("6-8"), false);
  const I = makeI18n("en", "en");
  const panel = (view) => toHtml(gate.earlyGateHTML({ band: "1", route: { view } }, I).html);
  assert.match(panel("write"), /early\/picture-writing\?grades=1/);
  assert.match(panel("write"), /write\?tab=quick&amp;grades=1|write\?tab=quick&grades=1/);
  assert.doesNotMatch(panel("reality"), /Picture to Sentence/);
});

test("stylesheet: the page loads early-writing.css through util.ensureStylesheet, token colours only", () => {
  const src = readFileSync(new URL("src/early/picture-writing.js", LAB), "utf8");
  assert.match(
    src,
    /ensureStylesheet\("early-writing\.css"\)/,
    "sync-access-shell finds the sheet from this call and keeps it offline",
  );
  const rules = readFileSync(new URL("early-writing.css", LAB), "utf8").replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
  assert.doesNotMatch(rules, /#[0-9a-f]{3,6}\b|purple|violet|magenta/i, "token colours only");
  assert.match(rules, /prefers-reduced-motion/);
  assert.match(rules, /forced-colors/);
});

function page(band, search) {
  dom.reconfigure({
    url: `https://thelanguagepage.com/access-practice-lab/early/picture-writing${search}`,
  });
  const ctx = {
    band,
    bands: CONTENT_BANDS,
    prefs: {},
    route: { view: "early", id: "picture-writing" },
    setPrefs(p) {
      Object.assign(ctx.prefs, p);
    },
    rerender: async () => draw(),
  };
  const root = document.getElementById("app");
  async function draw() {
    const out = await hub.render(ctx);
    root.innerHTML = toHtml(out.html);
    return out;
  }
  const click = async (sel) => {
    const el = root.querySelector(sel);
    assert.ok(el, `found ${sel}`);
    const handled = hub.onClick({ target: el }, ctx);
    await new Promise((r) => setTimeout(r, 0));
    return handled;
  };
  return { ctx, root, draw, click };
}

function a11yProblems(root) {
  const out = [];
  for (const b of root.querySelectorAll("button, a"))
    if (!(b.getAttribute("aria-label") || b.textContent).trim())
      out.push(`no name: ${b.outerHTML.slice(0, 80)}`);
  for (const s of root.querySelectorAll("svg[role='img']"))
    if (!s.getAttribute("aria-label")) out.push("picture without a label");
  for (const f of root.querySelectorAll("textarea, input:not([type=hidden])"))
    if (!root.querySelector(`label[for="${f.id}"]`)) out.push(`unlabelled field ${f.id}`);
  if ([...root.querySelectorAll("[draggable=true]")].length) out.push("drag found");
  return out;
}

test("page: the hub lists the track, the chooser shows this band's pictures, a task saves and resumes", async () => {
  localStorage.clear();
  assert.ok(hub.extrasFor("K").some((x) => x.id === "picture-writing"));
  assert.ok(hub.extrasFor("2-3").some((x) => x.id === "picture-writing"));
  pw._reset(null);
  let p = page("K", "?grades=K");
  await p.draw();
  assert.equal(p.root.querySelector("h1").textContent.trim(), "Picture to Sentence");
  assert.equal(
    p.root.querySelectorAll(".pw-task-card").length,
    TASKS.filter((t) => t.band === "K").length,
  );
  assert.deepEqual(a11yProblems(p.root), []);

  p = page("K", "?grades=K&task=k-bus-stop&level=5");
  await p.draw();
  assert.match(p.root.querySelector("h1").textContent, /Waiting for the Bus/);
  assert.equal(
    p.root.querySelector('[data-pw-support="3"]').getAttribute("aria-pressed"),
    "true",
    "teacher link set less help",
  );
  assert.ok(p.root.querySelector("textarea#pwIdea"), "a typing alternative to speaking");
  assert.deepEqual(a11yProblems(p.root), []);
  await p.click("[data-pw-said]");
  await p.click('[data-pw-go="1"]');
  assert.match(p.root.querySelector("#pwStageTitle").textContent, /Build it/);
  await p.click('[data-pw-tile="who:0"]');
  await p.click('[data-pw-tile="what:0"]');
  await p.click('[data-pw-tile="do:0"]');
  await p.click('[data-pw-move="2:-1"]');
  await p.click('[data-pw-end="."]');
  const strip = [...p.root.querySelectorAll(".pw-strip-item span")]
    .map((s) => s.textContent)
    .join(" ");
  assert.equal(strip, "The child waits for the bus .", "tiles reorder by button, no drag");
  await p.click("[data-pw-check]");
  assert.match(
    p.root.querySelector(".pw-feedback-region").textContent,
    /Every check for this step is met/,
  );
  assert.ok(p.root.querySelector("[data-pw-model]"), "a model is offered only after a try");
  assert.deepEqual(a11yProblems(p.root), []);

  // Resume: a fresh page on the same task opens on the same step with the same tiles.
  pw._reset(null);
  p = page("K", "?grades=K&task=k-bus-stop");
  await p.draw();
  assert.match(p.root.querySelector("#pwStageTitle").textContent, /Build it/);
  assert.equal(p.root.querySelectorAll(".pw-strip-item").length, 4);

  // Last step: write, check, put it in the book, see it there with the picture and the print page.
  await p.click('[data-pw-stage="3"]');
  const box = p.root.querySelector("#pwText");
  box.value = "The kid wats fr the bs.";
  hub.onInput({ target: box }, p.ctx);
  await p.click("[data-pw-check]");
  assert.match(
    p.root.querySelector(".pw-feedback-region").textContent,
    /You used words from the picture: bs/,
  );
  await p.click("[data-pw-finish]");
  const saved = JSON.parse(localStorage.getItem(pw.KEY));
  assert.equal(saved.book.length, 1);
  assert.equal(saved.book[0].text, "The kid wats fr the bs.", "the student's own words, unchanged");
  assert.match(
    p.root.querySelector(".pw-paper").textContent,
    /The kid wats fr the bs\./,
    "print page carries the writing",
  );
  assert.ok(p.root.querySelector(".pw-paper svg[role='img']"), "print page carries the picture");
  await p.click("[data-pw-read]");
  assert.equal(spoken.at(-1), "The kid wats fr the bs.", "read-aloud of the student's own writing");

  p = page("K", "?grades=K&view=book");
  await p.draw();
  assert.match(p.root.querySelector("h1").textContent, /My writing book/);
  assert.equal(p.root.querySelectorAll(".pw-piece").length, 1);
  assert.deepEqual(a11yProblems(p.root), []);
  await p.click("[data-pw-ask-remove]");
  await p.click("[data-pw-remove]");
  assert.equal(JSON.parse(localStorage.getItem(pw.KEY)).book.length, 0);
});

test("page: grade 1 and grades 2-3 ladders, teacher links, family line, Spanish draft note", async () => {
  localStorage.clear();
  pw._reset(null);
  let p = page("1", "?grades=1&task=g1-library");
  await p.draw();
  const steps = [...p.root.querySelectorAll(".pw-step")].map((b) =>
    b.textContent.replace(/\s+/g, " ").trim(),
  );
  assert.deepEqual(steps, [
    "1 Say it",
    "2 One sentence",
    "3 Make it bigger",
    "4 Two or three sentences",
  ]);
  const links = [...p.root.querySelectorAll("[data-pw-copy]")].map((b) => b.dataset.pwCopy);
  assert.equal(links.length, 3);
  for (const [i, l] of links.entries())
    assert.match(
      l,
      new RegExp(`/early/picture-writing\\?grades=1&task=g1-library&level=${[1, 3, 5][i]}$`),
    );
  assert.match(p.root.textContent, /For families:/);
  await p.click('[data-pw-stage="2"]');
  assert.equal(
    p.root.querySelectorAll(".pw-write .pw-ask").length,
    5,
    "Make it bigger shows the picture questions",
  );
  pw._reset(null);
  p = page("2-3", "?grades=2-3&task=g2-kite");
  await p.draw();
  const steps2 = [...p.root.querySelectorAll(".pw-step")].map((b) =>
    b.textContent.replace(/\s+/g, " ").trim(),
  );
  assert.deepEqual(steps2, [
    "1 Say it",
    "2 Because, but, so",
    "3 First, next, last",
    "4 Short paragraph",
  ]);
  await p.click('[data-pw-stage="3"]');
  assert.equal(p.root.querySelector("#pwText").getAttribute("rows"), "7");
  assert.deepEqual(a11yProblems(p.root), []);
  const I = makeI18n("bi", "en");
  p.ctx.prefs.lang = "bi";
  const html = toHtml((await pw.render(p.ctx, I)).html);
  assert.match(html, /not been reviewed by a native speaker/);
});
