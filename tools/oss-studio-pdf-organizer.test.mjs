import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { pdfFile } from "../access-practice-lab/src/create/files.js";
import {
  buildActivityPdfDefinition,
  fromExcalidrawJson,
  LP_PALETTE,
  ORGANIZER_TEMPLATES,
  renderOrganizerSvg,
  toExcalidrawJson,
} from "../access-practice-lab/src/platform/oss-engines.js";
import {
  BLOCK_TYPES,
  cleanBlock,
  normalizeActivity,
} from "../access-practice-lab/src/studio/core/schema.js";
import { validateActivity } from "../access-practice-lab/src/studio/core/validate.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Reject purple / violet / indigo hex colors (r & b high while g is noticeably lower).
function assertNoPurpleHex(serialized, label) {
  const hexes = serialized.match(/#[0-9a-f]{6}\b/gi) || [];
  for (const hex of hexes) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const isPurple = b >= 110 && r >= 60 && b > g + 25 && r > g + 15;
    assert.equal(isPurple, false, `${label} must not contain purple/violet/indigo color ${hex}`);
  }
}

const sampleActivity = () => ({
  title: "Ecosystem Energy Flow",
  grade: "6",
  domain: "Science & Reading",
  unit: "Unit 3",
  instructions: "Read the passage, complete the organizer, and answer each question.",
  blocks: [
    { type: "passage", title: "Producers and Consumers", text: "Sunlight powers food webs." },
    {
      type: "vocab",
      items: [
        {
          word: "producer",
          def: "An organism that makes its own food",
          example: "Grass is a producer.",
        },
      ],
    },
    {
      type: "organizer",
      title: "Cause & Evidence Map",
      nodes: [
        { label: "Main Idea", text: "Energy moves from the sun to producers." },
        { label: "Key Detail 1", text: "" },
        { label: "Key Detail 2", text: "" },
        { label: "Summary", text: "" },
      ],
    },
    {
      type: "question",
      prompt: "Which organism is a producer?",
      choices: ["Hawk", "Oak tree", "Rabbit"],
      answer: 1,
      frame: "A producer is ___ because ___.",
      feedback: "Producers make food using sunlight.",
    },
    {
      type: "question",
      prompt: "Explain why decomposers matter.",
      answer: "Decomposers recycle nutrients back into the soil.",
      feedback: "Look for mention of nutrients returning to soil.",
    },
    {
      type: "timeline",
      title: "Energy Transfer Steps",
      events: [
        {
          date: "Step 1",
          title: "Sunlight reaches leaves",
          detail: "Plants capture light energy.",
        },
        {
          date: "Step 2",
          title: "Herbivores eat plants",
          detail: "Energy moves to primary consumers.",
        },
      ],
    },
    {
      type: "branching",
      title: "Park Ranger Decision",
      nodes: [{ label: "Scene 1", text: "Choose how to restore the meadow." }],
    },
  ],
  rubric: [
    {
      criterion: "Scientific Evidence",
      developing: "Names one organism.",
      proficient: "Explains energy flow with one example.",
      advanced: "Explains energy flow with multiple connected examples.",
    },
  ],
});

test("buildActivityPdfDefinition builds student copy, teacher key, rubric, and organizer with zero purple", () => {
  const activity = sampleActivity();
  const studentDef = buildActivityPdfDefinition(activity, { part: "student", lang: "en" });
  const teacherDef = buildActivityPdfDefinition(activity, { part: "teacher", lang: "en" });
  const spanishDef = buildActivityPdfDefinition(activity, { part: "teacher", lang: "es" });

  assert.equal(studentDef.pageSize, "LETTER");
  assert.equal(studentDef.info.title, "Ecosystem Energy Flow");
  assert.equal(typeof studentDef.footer, "function");
  const footer = studentDef.footer(1, 3);
  assert.equal(footer.columns[1].text, "1 / 3");

  const studentJson = JSON.stringify(studentDef);
  const teacherJson = JSON.stringify(teacherDef);
  const spanishJson = JSON.stringify(spanishDef);

  // Student copy has Name/Date header and blank response lines, no answer checkmarks or teacher notes
  assert.ok(studentJson.includes("Name: ______________________"));
  assert.ok(studentJson.includes("Cause & Evidence Map"));
  assert.ok(studentJson.includes("Assessment Rubric"));
  assert.ok(studentJson.includes("Energy Transfer Steps"));
  assert.ok(studentJson.includes("Park Ranger Decision"));
  assert.equal(studentJson.includes("✓ B. Oak tree"), false);
  assert.equal(studentJson.includes("Teacher note:"), false);

  // Teacher key includes answer markers, model response, and teacher notes
  assert.ok(teacherJson.includes("Teacher Guide & Answer Key"));
  assert.ok(teacherJson.includes("✓ B. Oak tree"));
  assert.ok(
    teacherJson.includes("Model response: Decomposers recycle nutrients back into the soil."),
  );
  assert.ok(teacherJson.includes("Teacher note: Producers make food using sunlight."));

  // Spanish labels render cleanly
  assert.ok(spanishJson.includes("Guía y clave del docente"));
  assert.ok(spanishJson.includes("Rúbrica de evaluación"));

  // Zero purple/violet/indigo anywhere
  assertNoPurpleHex(JSON.stringify(LP_PALETTE), "LP_PALETTE");
  assertNoPurpleHex(studentJson, "student PDF definition");
  assertNoPurpleHex(teacherJson, "teacher PDF definition");
});

test("toExcalidrawJson and fromExcalidrawJson round-trip all organizer templates with zero purple", () => {
  const templateIds = ["story-map", "vocab-web", "twr-bbs", "tape-diagram"];
  for (const id of templateIds) {
    const tpl = ORGANIZER_TEMPLATES[id];
    assert.ok(tpl, `template ${id} exists`);
    const populated = {
      ...tpl,
      nodes: tpl.nodes.map((n, i) => ({ ...n, text: `Sample note ${i + 1}` })),
    };
    const excalidraw = toExcalidrawJson(populated);
    assert.equal(excalidraw.type, "excalidraw");
    assert.equal(excalidraw.version, 2);
    assert.equal(excalidraw.elements.length, populated.nodes.length * 2);
    assertNoPurpleHex(JSON.stringify(excalidraw), `excalidraw:${id}`);

    const back = fromExcalidrawJson(excalidraw);
    assert.equal(back.nodes.length, populated.nodes.length);
    for (let i = 0; i < populated.nodes.length; i += 1) {
      assert.equal(back.nodes[i].label, populated.nodes[i].label);
      assert.equal(back.nodes[i].text, `Sample note ${i + 1}`);
      assert.equal(back.nodes[i].x, populated.nodes[i].x);
      assert.equal(back.nodes[i].y, populated.nodes[i].y);
      assert.equal(back.nodes[i].w, populated.nodes[i].w);
      assert.equal(back.nodes[i].h, populated.nodes[i].h);
    }
  }
});

test("renderOrganizerSvg produces safe white-background SVG with nodes and edges", () => {
  const org = {
    nodes: [
      {
        id: "a",
        label: "Cause & <Script>",
        text: 'Check "quotes" & <tags>',
        x: 20,
        y: 20,
        w: 220,
        h: 90,
      },
      { id: "b", label: "Effect", text: "Result text", x: 300, y: 20, w: 220, h: 90 },
    ],
    edges: [{ from: "a", to: "b" }],
  };
  const svg = renderOrganizerSvg(org, { width: 640, height: 310 });
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="310"'));
  assert.ok(svg.includes('style="background:white"'));
  assert.ok(svg.includes("<line "));
  assert.ok(svg.includes("Cause &amp; &lt;Script&gt;"));
  assert.equal(svg.includes("<Script>"), false);
  assertNoPurpleHex(svg, "renderOrganizerSvg");
});

test("timeline and branching blocks normalize and validate cleanly in lp-activity/1", () => {
  assert.ok(BLOCK_TYPES.includes("timeline"));
  assert.ok(BLOCK_TYPES.includes("branching"));

  // Organizer template support
  const orgValid = cleanBlock({
    type: "organizer",
    kind: "web",
    template: "story-map",
    prompts: ["Setting"],
  });
  assert.equal(orgValid.template, "story-map");
  const orgInvalid = cleanBlock({
    type: "organizer",
    kind: "web",
    template: "unknown-tpl",
    prompts: ["A"],
  });
  assert.equal(orgInvalid.template, "");

  // Valid timeline + branching activity
  const validActivity = normalizeActivity({
    title: "Civil Rights Inquiry",
    kind: "interactive",
    context: { grade: "6", subject: "Social Studies" },
    blocks: [
      {
        id: "tl1",
        type: "timeline",
        title: "Key Milestones",
        events: [
          {
            date: "1954",
            title: "Brown v. Board",
            detail: "Supreme Court rules segregation unconstitutional.",
          },
          {
            date: "1955",
            title: "Montgomery Bus Boycott",
            detail: "Community organizes for equal transit.",
          },
        ],
      },
      {
        id: "br1",
        type: "branching",
        title: "Community Meeting Dialogue",
        ink: "You enter the town hall.\n* [Ask a question] -> ask\n=== ask ===\nThank you for speaking up.\n-> END",
        transcript:
          "You enter the town hall. Choice: Ask a question. Response: Thank you for speaking up.",
      },
      {
        id: "q1",
        type: "question",
        format: "choice",
        prompt: "Which event happened first?",
        options: [
          { id: "a", text: "Brown v. Board" },
          { id: "b", text: "Montgomery Bus Boycott" },
        ],
        answer: "a",
        hint: "Check the dates on the timeline.",
        explanation: "1954 comes before 1955.",
      },
    ],
  });
  const okReport = validateActivity(validActivity);
  assert.equal(
    okReport.ok,
    true,
    `expected valid activity, got: ${JSON.stringify(okReport.errors)}`,
  );
  assert.equal(validActivity.blocks[0].type, "timeline");
  assert.equal(validActivity.blocks[0].events.length, 2);
  assert.equal(validActivity.blocks[1].type, "branching");
  assert.ok(validActivity.blocks[1].ink.includes("-> ask"));

  // Invalid timeline + branching blocks report clear errors and warnings
  const invalidActivity = normalizeActivity({
    title: "Incomplete Lesson",
    kind: "interactive",
    blocks: [
      {
        id: "tl_bad",
        type: "timeline",
        title: "Empty Timeline",
        events: [{ date: "", title: "", detail: "" }],
      },
      {
        id: "tl_nodate",
        type: "timeline",
        title: "Undated Steps",
        events: [
          { date: "", title: "First step", detail: "A" },
          { date: "", title: "Second step", detail: "B" },
        ],
      },
      {
        id: "br_bad",
        type: "branching",
        title: "",
        ink: "",
        transcript: "",
      },
    ],
  });
  const badReport = validateActivity(invalidActivity);
  assert.equal(badReport.ok, false);
  assert.ok(
    badReport.errors.some((e) => e.code === "timeline-few-events" && e.blockId === "tl_bad"),
  );
  assert.ok(
    badReport.errors.some((e) => e.code === "timeline-empty-event" && e.blockId === "tl_bad"),
  );
  assert.ok(
    badReport.warnings.some((w) => w.code === "timeline-no-date" && w.blockId === "tl_nodate"),
  );
  assert.ok(badReport.errors.some((e) => e.code === "branching-source" && e.blockId === "br_bad"));
  assert.ok(
    badReport.errors.some((e) => e.code === "branching-transcript" && e.blockId === "br_bad"),
  );
  assert.ok(
    badReport.warnings.some((w) => w.code === "branching-no-title" && w.blockId === "br_bad"),
  );
});

test("Activity Studio share, organizer editor, and Teacher Create wire PDFMake and Excalidraw exports", () => {
  assert.equal(typeof pdfFile, "function");
  const shareSrc = readFileSync(
    resolve(ROOT, "access-practice-lab/src/studio/editor/share.js"),
    "utf8",
  );
  assert.ok(shareSrc.includes("downloadActivityPdf"));
  assert.ok(shareSrc.includes("Download PDF (Student)"));
  assert.ok(shareSrc.includes("Download PDF (Teacher Key)"));
  assert.ok(shareSrc.includes("Export .excalidraw"));

  const contentSrc = readFileSync(
    resolve(ROOT, "access-practice-lab/src/studio/editor/content-panel.js"),
    "utf8",
  );
  assert.ok(contentSrc.includes("ORGANIZER_TEMPLATES"));
  assert.ok(contentSrc.includes("toExcalidrawJson"));
  assert.ok(contentSrc.includes("Export .excalidraw"));

  const panelSrc = readFileSync(resolve(ROOT, "access-practice-lab/src/create/panel.js"), "utf8");
  assert.ok(panelSrc.includes("pdfFile"));
  assert.ok(panelSrc.includes("Download PDF (Student)"));
  assert.ok(panelSrc.includes("Download PDF (Teacher Key)"));
});
