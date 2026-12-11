// Unified open-source platform engines for The Language Page:
// 1. Apache ECharts accessible visualization wrapper (with synchronized HTML data table)
// 2. InkJS branching story & dialogue engine
// 3. PDFMake structured document generator (from lp-activity/1)
// 4. Excalidraw-compatible interactive graphic organizer engine
// 5. Unified Language Intelligence & Audio controller (sentence narration + descriptive speaking self-review)

import { loadECharts, loadInkJS, loadPdfMake } from "./vendor-loader.js";

// Language Page canonical palette (strictly zero purple/violet/indigo).
export const LP_PALETTE = Object.freeze({
  navy: "#17324D",
  teal: "#1FA6A2",
  tealDark: "#147A77",
  amber: "#E0A62E",
  coral: "#B8490F",
  slate: "#4A6075",
  ink: "#24323F",
  paper: "#f3f7fb",
  white: "#FFFFFF",
  border: "#D5CFC2",
  series: ["#17324D", "#1FA6A2", "#B8490F", "#E0A62E", "#4A6075", "#147A77"],
});

function escHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// ============================================================================
// 1. APACHE ECHARTS ACCESSIBLE VISUALIZATION ENGINE
// ============================================================================

export function buildAccessibleTableHtml({ title, summary, columns, rows }) {
  const head = columns.map((col) => `<th scope="col">${escHtml(col)}</th>`).join("");
  const body = rows
    .map(
      (row) =>
        `<tr>${row
          .map((cell, idx) =>
            idx === 0 ? `<th scope="row">${escHtml(cell)}</th>` : `<td>${escHtml(cell)}</td>`,
          )
          .join("")}</tr>`,
    )
    .join("");
  return `
    <div class="lp-a11y-table-wrap">
      <p class="lp-a11y-summary">${escHtml(summary || title || "")}</p>
      <table class="lp-a11y-table">
        <caption>${escHtml(title || "Data table")}</caption>
        <thead><tr>${head}</tr></thead>
        <tbody>${body}</tbody>
      </table>
    </div>`;
}

export async function mountAccessibleChart(container, config) {
  const {
    title = "",
    summary = "",
    option = {},
    table = { columns: [], rows: [] },
    height = 280,
    toggleLabel = "Show data table",
    hideLabel = "Hide data table",
  } = config;

  container.innerHTML = "";
  const figure = document.createElement("figure");
  figure.className = "lp-echarts-figure";
  figure.style.margin = "0";

  const header = document.createElement("div");
  header.className = "lp-echarts-head";
  header.style.cssText =
    "display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px;flex-wrap:wrap;";

  const caption = document.createElement("figcaption");
  caption.style.cssText = `font-weight:700;color:${LP_PALETTE.navy};font-size:0.98rem;`;
  caption.textContent = title;
  header.appendChild(caption);

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "lp-echarts-table-toggle";
  toggleBtn.setAttribute("aria-expanded", "false");
  toggleBtn.style.cssText = `border:1px solid ${LP_PALETTE.border};background:${LP_PALETTE.white};color:${LP_PALETTE.navy};border-radius:8px;padding:4px 10px;font-size:0.82rem;font-weight:600;cursor:pointer;`;
  toggleBtn.textContent = toggleLabel;
  header.appendChild(toggleBtn);
  figure.appendChild(header);

  const canvasHost = document.createElement("div");
  canvasHost.className = "lp-echarts-canvas";
  canvasHost.setAttribute("role", "img");
  canvasHost.setAttribute("aria-label", summary || title);
  canvasHost.style.cssText = `width:100%;height:${height}px;min-height:${height}px;`;
  figure.appendChild(canvasHost);

  const tableHost = document.createElement("div");
  tableHost.className = "lp-echarts-table-panel";
  tableHost.hidden = true;
  tableHost.style.cssText = "margin-top:10px;overflow-x:auto;";
  tableHost.innerHTML = buildAccessibleTableHtml({
    title,
    summary,
    columns: table.columns || [],
    rows: table.rows || [],
  });
  figure.appendChild(tableHost);

  toggleBtn.addEventListener("click", () => {
    const nextOpen = tableHost.hidden;
    tableHost.hidden = !nextOpen;
    toggleBtn.setAttribute("aria-expanded", String(nextOpen));
    toggleBtn.textContent = nextOpen ? hideLabel : toggleLabel;
  });

  container.appendChild(figure);

  let chart = null;
  let observer = null;
  try {
    const echarts = await loadECharts();
    chart = echarts.init(canvasHost, null, { renderer: "svg" });
    const mergedOption = {
      color: LP_PALETTE.series,
      animation: !prefersReducedMotion(),
      textStyle: {
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        color: LP_PALETTE.ink,
      },
      aria: { enabled: true, decal: { show: false } },
      ...option,
    };
    chart.setOption(mergedOption);
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => chart && !chart.isDisposed() && chart.resize());
      observer.observe(canvasHost);
    }
  } catch {
    // Graceful fallback: show the accessible table directly if chart runtime cannot initialize.
    canvasHost.style.display = "none";
    tableHost.hidden = false;
    toggleBtn.hidden = true;
  }

  return {
    chart,
    dispose() {
      if (observer) observer.disconnect();
      if (chart && !chart.isDisposed()) chart.dispose();
    },
  };
}

// ============================================================================
// 2. INKJS BRANCHING STORY & DIALOGUE ENGINE
// ============================================================================

export function parseInkTags(tags = []) {
  const meta = { speaker: "", vocab: [], checkpoint: null, es: "", scene: "" };
  for (const raw of tags) {
    const tag = String(raw || "").trim();
    if (tag.startsWith("speaker:")) meta.speaker = tag.slice(8).trim();
    else if (tag.startsWith("scene:")) meta.scene = tag.slice(6).trim();
    else if (tag.startsWith("es:")) meta.es = tag.slice(3).trim();
    else if (tag.startsWith("vocab:")) {
      const [term, def] = tag.slice(6).split("|").map((s) => s.trim());
      if (term) meta.vocab.push({ term, def: def || "" });
    } else if (tag.startsWith("checkpoint:")) {
      meta.checkpoint = tag.slice(11).trim();
    }
  }
  return meta;
}

export async function createInkStoryRunner(source, options = {}) {
  const inkjs = await loadInkJS();
  let story;
  if (typeof source === "string" && !source.trim().startsWith("{")) {
    const Compiler = inkjs.Compiler;
    if (!Compiler) throw new Error("InkJS Compiler unavailable in vendored runtime.");
    story = new Compiler(source).Compile();
  } else {
    const Story = inkjs.Story;
    story = new Story(typeof source === "string" ? JSON.parse(source) : source);
  }

  if (options.savedState) {
    try {
      story.state.LoadJson(
        typeof options.savedState === "string"
          ? options.savedState
          : JSON.stringify(options.savedState),
      );
    } catch {
      // Ignore corrupt saved state and begin cleanly from start.
    }
  }

  const step = () => {
    const paragraphs = [];
    while (story.canContinue) {
      const text = story.Continue().trim();
      const tags = parseInkTags(story.currentTags || []);
      if (text) paragraphs.push({ text, tags });
    }
    const choices = (story.currentChoices || []).map((c) => ({
      index: c.index,
      text: c.text.trim(),
      tags: parseInkTags(c.tags || []),
    }));
    const ended = !story.canContinue && choices.length === 0;
    return {
      paragraphs,
      choices,
      ended,
      stateJson: story.state.ToJson(),
    };
  };

  return {
    step,
    choose(index) {
      story.ChooseChoiceIndex(index);
      return step();
    },
    reset() {
      story.ResetState();
      return step();
    },
    getStateJson() {
      return story.state.ToJson();
    },
    getVariable(name) {
      return story.variablesState?.[name];
    },
  };
}

// ============================================================================
// 3. PDFMAKE PROGRAMMATIC PDF EXPORT ENGINE (lp-activity/1 -> PDF)
// ============================================================================

export function buildActivityPdfDefinition(activity, options = {}) {
  const part = options.part === "teacher" ? "teacher" : "student";
  const lang = options.lang === "es" ? "es" : "en";
  const title = activity?.title || (lang === "es" ? "Actividad de práctica" : "Practice Activity");
  const subtitle = [
    activity?.grade ? `Grades ${activity.grade}` : "",
    activity?.domain || "",
    activity?.unit || "",
    part === "teacher" ? (lang === "es" ? "Clave del docente" : "Teacher Answer Key") : "",
  ]
    .filter(Boolean)
    .join("  •  ");

  const content = [
    {
      columns: [
        { text: "THE LANGUAGE PAGE", fontSize: 9, bold: true, color: LP_PALETTE.tealDark },
        {
          text:
            part === "student"
              ? lang === "es"
                ? "Nombre: ______________________   Fecha: __________"
                : "Name: ______________________   Date: __________"
              : lang === "es"
                ? "Guía y clave del docente"
                : "Teacher Guide & Answer Key",
          alignment: "right",
          fontSize: 9,
          color: LP_PALETTE.slate,
        },
      ],
      margin: [0, 0, 0, 8],
    },
    { text: title, fontSize: 18, bold: true, color: LP_PALETTE.navy, margin: [0, 0, 0, 3] },
  ];

  if (subtitle) {
    content.push({ text: subtitle, fontSize: 10, color: LP_PALETTE.slate, margin: [0, 0, 0, 10] });
  }
  if (activity?.instructions) {
    content.push({
      table: {
        widths: ["*"],
        body: [
          [
            {
              text: [
                { text: lang === "es" ? "Instrucciones: " : "Directions: ", bold: true, color: LP_PALETTE.navy },
                { text: String(activity.instructions), color: LP_PALETTE.ink },
              ],
              margin: [8, 6, 8, 6],
            },
          ],
        ],
      },
      layout: {
        hLineColor: () => LP_PALETTE.teal,
        vLineColor: () => LP_PALETTE.teal,
        fillColor: () => LP_PALETTE.paper,
      },
      margin: [0, 0, 0, 12],
    });
  }

  let qNum = 0;
  const blocks = Array.isArray(activity?.blocks) ? activity.blocks : [];
  for (const block of blocks) {
    if (!block || typeof block !== "object") continue;

    if (block.type === "text" || block.type === "note") {
      if (block.heading) {
        content.push({ text: block.heading, fontSize: 12, bold: true, color: LP_PALETTE.navy, margin: [0, 8, 0, 4] });
      }
      if (block.body || block.text) {
        content.push({ text: String(block.body || block.text), fontSize: 10.5, lineHeight: 1.35, margin: [0, 0, 0, 8] });
      }
    } else if (block.type === "passage") {
      content.push({
        unbreakable: false,
        stack: [
          block.title ? { text: block.title, fontSize: 12, bold: true, color: LP_PALETTE.navy, margin: [0, 4, 0, 4] } : {},
          {
            text: String(block.body || block.text || ""),
            fontSize: 10.5,
            lineHeight: 1.45,
            margin: [10, 6, 10, 8],
          },
        ],
        margin: [0, 4, 0, 10],
      });
    } else if (block.type === "vocab" && Array.isArray(block.items) && block.items.length) {
      content.push({
        text: lang === "es" ? "Vocabulario clave" : "Key Vocabulary",
        fontSize: 12,
        bold: true,
        color: LP_PALETTE.navy,
        margin: [0, 8, 0, 4],
      });
      content.push({
        table: {
          headerRows: 1,
          widths: ["28%", "44%", "28%"],
          body: [
            [
              { text: lang === "es" ? "Palabra" : "Word", bold: true, color: LP_PALETTE.white, fillColor: LP_PALETTE.navy },
              { text: lang === "es" ? "Significado" : "Meaning", bold: true, color: LP_PALETTE.white, fillColor: LP_PALETTE.navy },
              { text: lang === "es" ? "Ejemplo / Apoyo" : "Example / Support", bold: true, color: LP_PALETTE.white, fillColor: LP_PALETTE.navy },
            ],
            ...block.items.map((item) => [
              { text: String(item.word || item.term || ""), bold: true },
              { text: String(item.def || item.definition || "") },
              { text: String(item.example || item.es || "") },
            ]),
          ],
        },
        layout: "lightHorizontalLines",
        margin: [0, 0, 0, 12],
      });
    } else if (block.type === "organizer") {
      const cells = Array.isArray(block.nodes)
        ? block.nodes
        : Array.isArray(block.boxes)
          ? block.boxes
          : [
              { label: "Topic / Main Idea", text: "" },
              { label: "Key Detail 1", text: "" },
              { label: "Key Detail 2", text: "" },
              { label: "Summary / Evidence", text: "" },
            ];
      content.push({
        unbreakable: true,
        stack: [
          {
            text: block.title || (lang === "es" ? "Organizador gráfico" : "Graphic Organizer"),
            fontSize: 12,
            bold: true,
            color: LP_PALETTE.navy,
            margin: [0, 6, 0, 4],
          },
          {
            table: {
              widths: ["50%", "50%"],
              body: Array.from({ length: Math.ceil(cells.length / 2) }, (_, rowIdx) => {
                const left = cells[rowIdx * 2];
                const right = cells[rowIdx * 2 + 1];
                const formatCell = (c) =>
                  c
                    ? {
                        stack: [
                          { text: String(c.label || c.title || ""), bold: true, fontSize: 9.5, color: LP_PALETTE.tealDark },
                          {
                            text: c.text ? String(c.text) : "\n\n\n",
                            fontSize: 10,
                            margin: [0, 4, 0, 4],
                          },
                        ],
                        margin: [6, 6, 6, 6],
                      }
                    : { text: "" };
                return [formatCell(left), formatCell(right)];
              }),
            },
            layout: {
              hLineColor: () => LP_PALETTE.border,
              vLineColor: () => LP_PALETTE.border,
            },
          },
        ],
        margin: [0, 4, 0, 12],
      });
    } else if (block.type === "question") {
      qNum += 1;
      const qStack = [
        {
          text: `${qNum}. ${String(block.prompt || block.stem || "")}`,
          fontSize: 11,
          bold: true,
          color: LP_PALETTE.navy,
          margin: [0, 6, 0, 4],
        },
      ];
      if (block.frame) {
        qStack.push({
          text: `${lang === "es" ? "Apoyo de oración: " : "Sentence support: "}${block.frame}`,
          fontSize: 9.5,
          italics: true,
          color: LP_PALETTE.slate,
          margin: [12, 0, 0, 4],
        });
      }
      if (Array.isArray(block.choices) && block.choices.length) {
        const letters = ["A", "B", "C", "D", "E", "F"];
        for (let i = 0; i < block.choices.length; i += 1) {
          const ch = block.choices[i];
          const label = typeof ch === "string" ? ch : ch.text || ch.label || "";
          const isAns =
            part === "teacher" &&
            (block.answer === i || block.answer === label || (typeof ch === "object" && ch.correct));
          qStack.push({
            text: `${isAns ? "✓ " : "○ "}${letters[i] || i + 1}. ${label}`,
            fontSize: 10,
            bold: isAns,
            color: isAns ? LP_PALETTE.tealDark : LP_PALETTE.ink,
            margin: [14, 2, 0, 2],
          });
        }
      } else {
        // Generous open response lines for student writing.
        qStack.push({
          text:
            part === "teacher" && block.answer
              ? `${lang === "es" ? "Respuesta modelo: " : "Model response: "}${Array.isArray(block.answer) ? block.answer.join("; ") : String(block.answer)}`
              : "_____________________________________________________________________\n\n_____________________________________________________________________\n\n_____________________________________________________________________",
          fontSize: 10,
          color: part === "teacher" ? LP_PALETTE.tealDark : LP_PALETTE.slate,
          margin: [12, 6, 0, 8],
        });
      }
      if (part === "teacher" && block.feedback) {
        qStack.push({
          text: `${lang === "es" ? "Nota docente: " : "Teacher note: "}${block.feedback}`,
          fontSize: 9,
          color: LP_PALETTE.coral,
          margin: [12, 2, 0, 4],
        });
      }
      content.push({ unbreakable: true, stack: qStack, margin: [0, 2, 0, 8] });
    } else if (block.type === "video") {
      content.push({
        unbreakable: true,
        stack: [
          {
            text: `${lang === "es" ? "Video y transcripción: " : "Video & Transcript: "}${block.title || ""}`,
            fontSize: 11,
            bold: true,
            color: LP_PALETTE.navy,
          },
          {
            text: String(block.transcript || ""),
            fontSize: 9.5,
            color: LP_PALETTE.ink,
            margin: [8, 4, 8, 6],
          },
        ],
        margin: [0, 4, 0, 10],
      });
    } else if (block.type === "branching" || block.type === "timeline") {
      const items = Array.isArray(block.events) ? block.events : Array.isArray(block.nodes) ? block.nodes : [];
      content.push({
        unbreakable: true,
        stack: [
          {
            text: block.title || (block.type === "timeline" ? "Timeline" : "Branching Scenario"),
            fontSize: 11,
            bold: true,
            color: LP_PALETTE.navy,
          },
          ...items.map((ev, i) => ({
            text: `${i + 1}. ${ev.date ? `[${ev.date}] ` : ""}${ev.title || ev.label || ""}: ${ev.detail || ev.text || ""}`,
            fontSize: 9.5,
            margin: [10, 2, 0, 2],
          })),
        ],
        margin: [0, 4, 0, 10],
      });
    }
  }

  if (Array.isArray(activity?.rubric) && activity.rubric.length) {
    content.push({
      text: lang === "es" ? "Rúbrica de evaluación" : "Assessment Rubric",
      fontSize: 12,
      bold: true,
      color: LP_PALETTE.navy,
      margin: [0, 10, 0, 4],
      pageBreak: "before",
    });
    content.push({
      table: {
        headerRows: 1,
        widths: ["25%", "25%", "25%", "25%"],
        body: [
          ["Criterion", "Developing", "Proficient", "Advanced"].map((h) => ({
            text: h,
            bold: true,
            color: LP_PALETTE.white,
            fillColor: LP_PALETTE.navy,
          })),
          ...activity.rubric.map((r) => [
            { text: String(r.criterion || ""), bold: true },
            { text: String(r.developing || "") },
            { text: String(r.proficient || "") },
            { text: String(r.advanced || "") },
          ]),
        ],
      },
      layout: "lightHorizontalLines",
    });
  }

  return {
    info: {
      title,
      author: "The Language Page",
      subject: subtitle || "Classroom Instructional Resource",
    },
    pageSize: "LETTER",
    pageMargins: [46, 48, 46, 52],
    footer: (currentPage, pageCount) => ({
      columns: [
        { text: "The Language Page — Classroom Resource", fontSize: 8, color: LP_PALETTE.slate, margin: [46, 10, 0, 0] },
        {
          text: `${currentPage} / ${pageCount}`,
          alignment: "right",
          fontSize: 8,
          color: LP_PALETTE.slate,
          margin: [0, 10, 46, 0],
        },
      ],
    }),
    content,
  };
}

export async function downloadActivityPdf(activity, options = {}) {
  const pdfMake = await loadPdfMake();
  const docDef = buildActivityPdfDefinition(activity, options);
  const slug = String(activity?.title || "language-page-activity")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  const suffix = options.part === "teacher" ? "-teacher-key" : "-student";
  const filename = `${slug || "activity"}${suffix}.pdf`;
  const pdfDoc = pdfMake.createPdf(docDef);
  if (options.returnBlob) {
    return new Promise((resolve) => pdfDoc.getBlob(resolve));
  }
  pdfDoc.download(filename);
  return { filename, docDef };
}

// ============================================================================
// 4. EXCALIDRAW-COMPATIBLE INTERACTIVE GRAPHIC ORGANIZER ENGINE
// ============================================================================

export const ORGANIZER_TEMPLATES = Object.freeze({
  "story-map": {
    id: "story-map",
    name: "Story Map",
    es: "Mapa del cuento",
    nodes: [
      { id: "setting", label: "Setting & Characters", x: 24, y: 24, w: 280, h: 110, text: "" },
      { id: "problem", label: "Central Conflict / Problem", x: 336, y: 24, w: 280, h: 110, text: "" },
      { id: "events", label: "Key Events & Turning Point", x: 24, y: 164, w: 280, h: 120, text: "" },
      { id: "resolution", label: "Resolution & Theme", x: 336, y: 164, w: 280, h: 120, text: "" },
    ],
    edges: [
      { from: "setting", to: "problem" },
      { from: "problem", to: "events" },
      { from: "events", to: "resolution" },
    ],
  },
  "vocab-web": {
    id: "vocab-web",
    name: "Vocabulary Web (Frayer)",
    es: "Red de vocabulario (Frayer)",
    nodes: [
      { id: "word", label: "Target Academic Word", x: 210, y: 110, w: 220, h: 72, text: "" },
      { id: "def", label: "Definition in Own Words", x: 24, y: 18, w: 220, h: 80, text: "" },
      { id: "example", label: "Sentence Example", x: 396, y: 18, w: 220, h: 80, text: "" },
      { id: "nonexample", label: "Non-Example / Contrast", x: 24, y: 204, w: 220, h: 80, text: "" },
      { id: "cognate", label: "Home Language / Connection", x: 396, y: 204, w: 220, h: 80, text: "" },
    ],
    edges: [
      { from: "word", to: "def" },
      { from: "word", to: "example" },
      { from: "word", to: "nonexample" },
      { from: "word", to: "cognate" },
    ],
  },
  "twr-bbs": {
    id: "twr-bbs",
    name: "Because / But / So Planner",
    es: "Planificador Porque / Pero / Así que",
    nodes: [
      { id: "kernel", label: "Sentence Kernel", x: 24, y: 20, w: 592, h: 64, text: "" },
      { id: "because", label: "... because (reason/cause)", x: 24, y: 112, w: 184, h: 150, text: "" },
      { id: "but", label: "... but (contrast/shift)", x: 228, y: 112, w: 184, h: 150, text: "" },
      { id: "so", label: "... so (effect/result)", x: 432, y: 112, w: 184, h: 150, text: "" },
    ],
    edges: [
      { from: "kernel", to: "because" },
      { from: "kernel", to: "but" },
      { from: "kernel", to: "so" },
    ],
  },
  "tape-diagram": {
    id: "tape-diagram",
    name: "Math Tape Diagram Model",
    es: "Modelo de diagrama de cinta",
    nodes: [
      { id: "total", label: "Total / Whole Quantity", x: 24, y: 20, w: 592, h: 64, text: "" },
      { id: "part1", label: "Part A", x: 24, y: 112, w: 184, h: 82, text: "" },
      { id: "part2", label: "Part B", x: 228, y: 112, w: 184, h: 82, text: "" },
      { id: "part3", label: "Part C", x: 432, y: 112, w: 184, h: 82, text: "" },
      { id: "reasoning", label: "Mathematical Explanation", x: 24, y: 214, w: 592, h: 72, text: "" },
    ],
    edges: [],
  },
});

export function toExcalidrawJson(organizer) {
  const nodes = organizer?.nodes || [];
  const elements = [];
  let seed = 1001;
  for (const node of nodes) {
    const rectId = `rect-${node.id}`;
    const textId = `text-${node.id}`;
    elements.push({
      id: rectId,
      type: "rectangle",
      x: node.x ?? 24,
      y: node.y ?? 24,
      width: node.w ?? 220,
      height: node.h ?? 96,
      angle: 0,
      strokeColor: LP_PALETTE.navy,
      backgroundColor: LP_PALETTE.paper,
      fillStyle: "solid",
      strokeWidth: 2,
      roughness: 0,
      opacity: 100,
      seed: seed++,
      version: 1,
      isDeleted: false,
      boundElements: [{ id: textId, type: "text" }],
    });
    elements.push({
      id: textId,
      type: "text",
      x: (node.x ?? 24) + 10,
      y: (node.y ?? 24) + 10,
      width: (node.w ?? 220) - 20,
      height: (node.h ?? 96) - 20,
      text: `${node.label || ""}${node.text ? `\n${node.text}` : ""}`,
      fontSize: 16,
      fontFamily: 2,
      textAlign: "left",
      verticalAlign: "top",
      strokeColor: LP_PALETTE.ink,
      containerId: rectId,
      seed: seed++,
      version: 1,
      isDeleted: false,
    });
  }
  return {
    type: "excalidraw",
    version: 2,
    source: "https://thelanguagepage.com",
    elements,
    appState: { viewBackgroundColor: LP_PALETTE.white, gridSize: 20 },
    files: {},
  };
}

export function fromExcalidrawJson(doc) {
  const elements = Array.isArray(doc?.elements) ? doc.elements.filter((e) => !e.isDeleted) : [];
  const textByContainer = new Map();
  for (const el of elements) {
    if (el.type === "text" && el.containerId) textByContainer.set(el.containerId, el.text || "");
  }
  const nodes = elements
    .filter((el) => el.type === "rectangle" || el.type === "ellipse" || el.type === "diamond")
    .map((el, i) => {
      const rawText = textByContainer.get(el.id) || "";
      const [firstLine, ...rest] = rawText.split("\n");
      return {
        id: el.id || `node-${i + 1}`,
        label: firstLine || `Box ${i + 1}`,
        text: rest.join("\n"),
        x: Math.round(el.x || 24),
        y: Math.round(el.y || 24),
        w: Math.round(el.width || 220),
        h: Math.round(el.height || 96),
      };
    });
  return { template: "custom", nodes, edges: [] };
}

export function renderOrganizerSvg(organizer, { width = 640, height = 310 } = {}) {
  const nodes = organizer?.nodes || [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edgesSvg = (organizer?.edges || [])
    .map((e) => {
      const a = byId.get(e.from);
      const b = byId.get(e.to);
      if (!a || !b) return "";
      const x1 = (a.x || 0) + (a.w || 200) / 2;
      const y1 = (a.y || 0) + (a.h || 90) / 2;
      const x2 = (b.x || 0) + (b.w || 200) / 2;
      const y2 = (b.y || 0) + (b.h || 90) / 2;
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${LP_PALETTE.teal}" stroke-width="2" stroke-dasharray="4 3" />`;
    })
    .join("");
  const nodesSvg = nodes
    .map(
      (n) => `<g>
        <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="10" fill="${LP_PALETTE.paper}" stroke="${LP_PALETTE.navy}" stroke-width="2" />
        <text x="${n.x + 12}" y="${n.y + 24}" fill="${LP_PALETTE.tealDark}" font-size="13" font-weight="700" font-family="system-ui, sans-serif">${escHtml(n.label)}</text>
        <text x="${n.x + 12}" y="${n.y + 46}" fill="${LP_PALETTE.ink}" font-size="12" font-family="system-ui, sans-serif">${escHtml(String(n.text || "").slice(0, 72))}</text>
      </g>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="background:white">${edgesSvg}${nodesSvg}</svg>`;
}

// ============================================================================
// 5. UNIFIED LANGUAGE INTELLIGENCE & AUDIO ENGINE
// ============================================================================

const ACADEMIC_CONNECTORS = [
  "because",
  "but",
  "so",
  "although",
  "however",
  "therefore",
  "for example",
  "in addition",
  "as a result",
  "first",
  "next",
  "finally",
];

export function analyzeSpeakingResponse(transcript, options = {}) {
  const clean = String(transcript || "").trim();
  const words = clean ? clean.split(/\s+/).filter(Boolean) : [];
  const lower = clean.toLowerCase();
  const targetVocab = Array.isArray(options.targetVocab) ? options.targetVocab : [];
  const usedVocab = targetVocab.filter((w) => lower.includes(String(w).toLowerCase()));
  const missingVocab = targetVocab.filter((w) => !lower.includes(String(w).toLowerCase()));
  const usedConnectors = ACADEMIC_CONNECTORS.filter((c) => lower.includes(c));
  const sentences = clean
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const strengths = [];
  const nextSteps = [];

  if (words.length >= 12) {
    strengths.push(`You spoke a full response (${words.length} words across ${Math.max(1, sentences.length)} sentence${sentences.length === 1 ? "" : "s"}).`);
  } else if (words.length > 0) {
    nextSteps.push("Add one more detail or example so your listener gets a complete idea.");
  } else {
    nextSteps.push("Record or type your first draft, then listen back and revise.");
  }

  if (usedVocab.length) {
    strengths.push(`You used target academic vocabulary: ${usedVocab.join(", ")}.`);
  } else if (missingVocab.length) {
    nextSteps.push(`Try including a target word such as "${missingVocab[0]}" in your next try.`);
  }

  if (usedConnectors.length) {
    strengths.push(`You connected your ideas with: ${usedConnectors.join(", ")}.`);
  } else {
    nextSteps.push('Link two ideas using a connector like "because", "but", "so", or "for example".');
  }

  return {
    wordCount: words.length,
    sentenceCount: sentences.length,
    usedVocab,
    missingVocab,
    usedConnectors,
    strengths,
    nextSteps,
    fairnessNote:
      "Automated checks look only at words and structure in your transcript—never your accent or pronunciation. Use self-review or teacher feedback to judge speaking clarity.",
  };
}

export function createAudioIntelController(options = {}) {
  let rate = Number(options.rate || 1);
  let currentIndex = -1;
  let stopped = false;

  const splitSentences = (text) =>
    String(text || "")
      .replace(/\s+/g, " ")
      .trim()
      .split(/(?<=[.!?])\s+/)
      .filter(Boolean);

  const stop = () => {
    stopped = true;
    currentIndex = -1;
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  const speakSentences = (text, { lang = "en-US", onSentence, onEnd } = {}) => {
    stop();
    stopped = false;
    const sentences = splitSentences(text);
    if (!sentences.length || typeof window === "undefined" || !window.speechSynthesis) {
      onEnd?.();
      return { sentences, stop };
    }

    const playAt = (idx) => {
      if (stopped || idx >= sentences.length) {
        currentIndex = -1;
        onEnd?.();
        return;
      }
      currentIndex = idx;
      onSentence?.(idx, sentences[idx]);
      const utter = new SpeechSynthesisUtterance(sentences[idx]);
      utter.lang = lang;
      utter.rate = Math.max(0.65, Math.min(1.4, rate));
      utter.onend = () => playAt(idx + 1);
      utter.onerror = () => playAt(idx + 1);
      window.speechSynthesis.speak(utter);
    };
    playAt(0);
    return { sentences, stop };
  };

  return {
    setRate(nextRate) {
      rate = Math.max(0.65, Math.min(1.4, Number(nextRate) || 1));
    },
    getRate() {
      return rate;
    },
    getCurrentIndex() {
      return currentIndex;
    },
    splitSentences,
    speakSentences,
    stop,
  };
}
