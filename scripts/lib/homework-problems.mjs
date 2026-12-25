import { existsSync, readFileSync } from "node:fs";

/* Spanish for the authored per-choice feedback, keyed by the exact English
   string (the same shape as data/homework-choices-spanish.json). Before this,
   1,067 of 1,081 multiple-choice items told a Spanish-reading family the same
   generic "Revisa tu elección" for every wrong choice while English named the
   specific mistake. */
const feedbackSpanishPath = new URL("../../data/homework-feedback-spanish.json", import.meta.url);
const FEEDBACK_ES = existsSync(feedbackSpanishPath)
  ? JSON.parse(readFileSync(feedbackSpanishPath, "utf8"))
  : {};

export function choiceFeedbackSpanish(en) {
  const key = String(en || "").trim();
  return key ? FEEDBACK_ES[key] || "" : "";
}

/** Normalize the two authored homework contracts without changing saved answer keys. */
export function matchingPairs(item) {
  return (item.pairs || []).map((pair) => ({
    term: String(pair.term ?? pair.left ?? ""),
    match: String(pair.match ?? pair.right ?? ""),
    termEs: pair.termEs ?? pair.leftEs ?? "",
    matchEs: pair.matchEs ?? pair.rightEs ?? "",
  }));
}

export function tableModel(item) {
  const headers = item.headers || item.columns || [];
  if (Array.isArray(item.rows?.[0])) {
    const edits = new Map(
      (item.editableCells || []).map((cell) => [`${cell.row}-${cell.col}`, cell]),
    );
    return {
      headers,
      headersEs: item.headersEs || [],
      rows: item.rows.map((row, r) =>
        row.map((val, c) => {
          const edit = edits.get(`${r}-${c}`);
          return {
            val: String(val ?? ""),
            valEs: item.rowsEs?.[r]?.[c],
            isEditable: Boolean(edit),
            correctValue: String(edit?.answer ?? ""),
            selfReview: edit?.selfReview === true,
            accept: [...(edit?.accept || []), ...(edit?.acceptEs || [])],
          };
        }),
      ),
    };
  }
  // Object insertion order is the authored column order. The old mapper forced
  // `answer` to the last column and moved Pattern/Check under Quotient.
  const keys =
    item.columnKeys || Object.keys(item.rows?.[0] || {}).filter((key) => !key.endsWith("Es"));
  let editKeys =
    item.editableColumns ||
    (keys.includes("answer")
      ? ["answer"]
      : keys.filter((key) =>
          [
            "solution",
            "quotient",
            "relatedSolution",
            "statistical",
            "correct",
            "circleType",
            "shadeDirection",
          ].includes(key),
        ));
  if (!editKeys.length) editKeys = keys.slice(1);
  return {
    headers,
    headersEs: item.columnsEs || [],
    rows: (item.rows || []).map((row, r) =>
      keys.map((key) => {
        const correctValue = String(row[key] ?? "");
        const isEditable = editKeys.includes(key);
        const selfReview =
          isEditable &&
          ![
            "answer",
            "solution",
            "quotient",
            "relatedSolution",
            "statistical",
            "correct",
            "circleType",
            "shadeDirection",
          ].includes(key);
        return {
          val: correctValue,
          valEs: row[`${key}Es`] || item.rowsEs?.[r]?.[key],
          correctValue,
          isEditable,
          selfReview,
        };
      }),
    ),
  };
}

const TOPIC_NUDGES = {
  ratios: [
    "Label both quantities and their units. Make a table with one known pair.",
    "Indica ambas cantidades y sus unidades. Haz una tabla con un par conocido.",
  ],
  percent: [
    "Label the whole as 100%. Mark the known part or percentage before calculating.",
    "Indica que el total es 100%. Marca la parte o el porcentaje conocido antes de calcular.",
  ],
  fractions: [
    "Draw the total in equal-sized parts. Decide whether you are finding a portion or counting groups.",
    "Dibuja el total en partes iguales. Decide si buscas una porción o cuentas grupos.",
  ],
  decimals: [
    "Estimate using nearby whole numbers, then track each place value.",
    "Estima con enteros cercanos y luego sigue cada valor posicional.",
  ],
  area: [
    "Sketch the shape. Mark a base and its perpendicular height; decide whether to split it.",
    "Dibuja la figura. Marca una base y su altura perpendicular; decide si debes dividirla.",
  ],
  "surface-area": [
    "Draw the net and label each face. Find each face area, counting every face once.",
    "Dibuja el desarrollo y nombra cada cara. Halla cada área contando cada cara una vez.",
  ],
  volume: [
    "Label length, width, and height. Count one layer, then the number of layers.",
    "Indica largo, ancho y alto. Cuenta una capa y luego el número de capas.",
  ],
  statistics: [
    "Put the data in order. Identify the measure the question asks for before calculating.",
    "Ordena los datos. Identifica la medida que pide la pregunta antes de calcular.",
  ],
  equations: [
    "Name the unknown. Write what each side means, then check by substitution.",
    "Nombra la incógnita. Escribe qué significa cada lado y comprueba sustituyendo.",
  ],
  inequalities: [
    "Mark the boundary. Test that value and a value on each side; decide whether the endpoint belongs.",
    "Marca el límite. Prueba ese valor y uno a cada lado; decide si incluyes el extremo.",
  ],
  "coordinate-plane": [
    "Read x first, then y. For distance, find the coordinate that stays the same.",
    "Lee primero x y luego y. Para la distancia, busca la coordenada que no cambia.",
  ],
  integers: [
    "Mark zero and locate each number. Distinguish its sign from its distance to zero.",
    "Marca el cero y ubica cada número. Distingue su signo de su distancia al cero.",
  ],
  expressions: [
    "Name each quantity. Translate one operation at a time, keeping parentheses where needed.",
    "Nombra cada cantidad. Traduce una operación a la vez usando paréntesis cuando haga falta.",
  ],
  exponents: [
    "Write the repeated factors before calculating; the exponent counts factors.",
    "Escribe los factores repetidos antes de calcular; el exponente cuenta los factores.",
  ],
  factors: [
    "List factor pairs systematically, or list multiples until the requested match appears.",
    "Enumera pares de factores en orden o múltiplos hasta encontrar la coincidencia pedida.",
  ],
};
export function questionGuide(item, topic = "") {
  const hints = item.hints || (item.hint ? [item.hint] : []);
  const hintsEs = item.hintsEs || (item.hintEs ? [item.hintEs] : []);
  const isPercentBar = item.visualModel?.kind === "percent-bar";
  const defaultDraw = isPercentBar
    ? `Model the percent bar: divide the whole into ${item.visualModel.parts || 4} equal parts, shade ${item.visualModel.shaded || 3} parts, and find each part's percent.`
    : hints[0] ||
      TOPIC_NUDGES[topic]?.[0] ||
      "Use this space for a sketch, labels, or calculations that explain your answer.";
  const defaultDrawEs = isPercentBar
    ? `Modela la barra de porcentaje: divide el total en ${item.visualModel.parts || 4} partes iguales, sombrea ${item.visualModel.shaded || 3} partes y halla el porcentaje de cada parte.`
    : hintsEs[0] ||
      TOPIC_NUDGES[topic]?.[1] ||
      "Usa este espacio para un dibujo, etiquetas o cálculos que expliquen tu respuesta.";
  return {
    en: hints[0] || TOPIC_NUDGES[topic]?.[0] || "Name what is given and what you need to find.",
    es: hintsEs[0] || TOPIC_NUDGES[topic]?.[1] || "Nombra los datos y lo que necesitas encontrar.",
    draw: item.drawPrompt || defaultDraw,
    drawEs: item.drawPromptEs || defaultDrawEs,
    coach: hints[1] || "What makes your answer reasonable? Use the question to check it.",
    coachEs: hintsEs[1] || "¿Por qué es razonable tu respuesta? Usa la pregunta para comprobarla.",
  };
}

/* Family Coach, three levels for one practice problem. Each level is written for
   the problem it belongs to; nothing here is a topic-wide default when the problem
   carries its own hints.
   - ask:     one question-shaped prompt for the grown-up. It names the next move,
              never the answer.
   - show:    the first representation or step (hint 1 of the problem's ladder).
   - explain: the accurate worked explanation. The page reveals it only after a
              real attempt or an explicit tap (see renderProblemHintButton).
   Returns { ask, show, explain } as { en, es } pairs. */
export function familyCoachLevels(item, topic = "") {
  const guide = questionGuide(item, topic);
  const hints = item.hints || (item.hint ? [item.hint] : []);
  const hintsEs = item.hintsEs || (item.hintEs ? [item.hintEs] : []);
  // familyReason is written for families only; it wins over the lesson's own explanation.
  return {
    ask: { en: hints[1] || guide.coach, es: hintsEs[1] || guide.coachEs },
    show: { en: hints[0] || guide.en, es: hintsEs[0] || guide.es },
    explain: item.familyReason
      ? { en: item.familyReason, es: item.familyReasonEs || guide.coachEs }
      : {
          en: item.explanation || hints[2] || guide.coach,
          es: item.explanationEs || hintsEs[2] || guide.coachEs,
        },
  };
}

/** English twin of spanishChoiceFeedback: a family reading English gets the same note after a wrong pick. */
export function englishChoiceFeedback(item) {
  return (item.choices || []).map(
    (_, index) =>
      item.choiceFeedback?.[index] ||
      (index === (item.correctIndex ?? 0)
        ? `Correct. ${item.explanation || "Explain how you know."}`
        : `Check your choice. ${item.hints?.[0] || item.explanation || "Reread the question and check the data and units."}`),
  );
}

export function spanishChoiceFeedback(item) {
  return (item.choices || []).map(
    (_, index) =>
      item.choiceFeedbackEs?.[index] ||
      (index !== (item.correctIndex ?? 0) && choiceFeedbackSpanish(item.choiceFeedback?.[index])) ||
      (index === (item.correctIndex ?? 0)
        ? `Correcto. ${item.explanationEs || "Explica cómo lo sabes."}`
        : `Revisa tu elección. ${item.hintsEs?.[0] || item.explanationEs || "Vuelve a leer la pregunta y comprueba los datos y las unidades."}`),
  );
}

/* Cards that are whole sentences ("I can't do this... yet.") cannot be
   comma-joined without printing "yet., Mistakes…". */
function joinCards(texts) {
  return texts.join(texts.some((t) => /[.!?]$/.test(String(t).trim())) ? " · " : ", ");
}

export function slugId(label, idx) {
  return (
    String(label || `cat-${idx}`)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `cat-${idx}`
  );
}

// Normalize drag-sort configs (ordering, nested categories, string categories).
export function normalizeDragSort(it) {
  const rawItems = it.items || [];
  const hasStringItems =
    Array.isArray(rawItems) && rawItems.length > 0 && typeof rawItems[0] === "string";
  const hasCorrectOrder = Array.isArray(it.correctOrder) && it.correctOrder.length > 0;
  const hasCategoryItems =
    Array.isArray(rawItems) &&
    rawItems.length > 0 &&
    typeof rawItems[0] === "object" &&
    rawItems[0]?.category;

  if (hasStringItems && (hasCorrectOrder || !hasCategoryItems)) {
    const steps = rawItems.map(String);
    const correctOrder = (it.correctOrder || steps).map(String);
    return {
      kind: "order",
      steps,
      correctOrder,
      label: it.label || it.instructions || "Put the steps in the correct order.",
      labelEs:
        it.labelEs ||
        it.instructionsEs ||
        (it.label || it.instructions ? "" : "Pon los pasos en el orden correcto."),
      hints: it.hints || [],
      hintsEs: it.hintsEs || [],
    };
  }

  let categories = Array.isArray(it.categories) ? [...it.categories] : [];
  let items = Array.isArray(it.items) ? [...it.items] : [];

  categories = categories.map((cat, idx) => {
    if (typeof cat === "string") {
      const id = slugId(cat, idx);
      return { id, label: cat, labelEs: it.categoriesEs?.[idx] };
    }
    if (cat && typeof cat === "object") {
      const label = cat.label || cat.id || `Group ${idx + 1}`;
      const id = cat.id || slugId(label, idx);
      return { id, label, labelEs: cat.labelEs, items: cat.items, itemsEs: cat.itemsEs };
    }
    return { id: `cat-${idx}`, label: `Group ${idx + 1}` };
  });

  if (!items.length && categories.some((c) => Array.isArray(c.items))) {
    items = categories.flatMap((cat) =>
      (cat.items || []).map((text, index) => ({
        text: String(text),
        textEs: cat.itemsEs?.[index],
        category: cat.id,
      })),
    );
    categories = categories.map(({ id, label, labelEs }) => ({ id, label, labelEs }));
  }

  if (!items.length && Array.isArray(it.cards) && categories.length) {
    const normCats = categories.map((cat, idx) => {
      if (typeof cat === "string") return { id: slugId(cat, idx), label: cat };
      const label = cat.label || cat.id || `Group ${idx + 1}`;
      return { id: cat.id || slugId(label, idx), label, labelEs: cat.labelEs };
    });
    categories = normCats;
    items = it.cards.map((card) => ({
      text: String(card.text || ""),
      textEs: card.textEs,
      category: normCats[card.correct]?.id || normCats[0]?.id || "",
    }));
  }

  items = items.map((item) => {
    if (typeof item === "string") return { text: item, category: "" };
    return {
      text: String(item.text || item.label || ""),
      textEs: item.textEs || item.labelEs,
      category: String(item.category || ""),
    };
  });

  return {
    kind: "sort",
    categories,
    items,
    label: it.label || it.instructions || "Sort the items into the correct groups.",
    labelEs:
      it.labelEs ||
      it.instructionsEs ||
      (it.label || it.instructions ? "" : "Clasifica los elementos en los grupos correctos."),
    hints: it.hints || [],
    hintsEs: it.hintsEs || [],
  };
}

/* The family answer key for one practice problem: what a parent needs to CHECK
   the work, in both languages, for every problem shape the page renders.
   Returns { lines: [{ en, es }], note: { en, es } | null }. `lines` is the
   answer itself (one line per match / card / cell / step); `note` is the
   explanation or, for open-response, what a strong answer should include.
   `es` falls back to "" when nothing Spanish is authored, so the renderer can
   show English in both language modes rather than a blank. The optional
   `translate(en, authoredEs)` lets the caller supply dictionary Spanish for
   table headers and cell values (the generator owns that dictionary). */
export function answerKeyLines(item, { translate } = {}) {
  const es = (en, authored) => (translate ? translate(en, authored) : authored || "");
  const lines = [];
  let note = null;
  const explanationNote = () => {
    if (item.familyReason) return { en: String(item.familyReason), es: item.familyReasonEs || "" };
    return item.explanation ? { en: String(item.explanation), es: item.explanationEs || "" } : null;
  };

  switch (item.type) {
    case "multiple-choice": {
      const idx = Number.isInteger(item.correctIndex) ? item.correctIndex : 0;
      const choice = (item.choices || [])[idx];
      if (choice != null) lines.push({ en: String(choice), es: item.choicesEs?.[idx] || "" });
      note = explanationNote();
      break;
    }
    case "matching-game": {
      for (const pair of matchingPairs(item)) {
        lines.push({
          en: `${pair.term} → ${pair.match}`,
          es:
            pair.termEs || pair.matchEs
              ? `${pair.termEs || pair.term} → ${pair.matchEs || pair.match}`
              : "",
        });
      }
      note = explanationNote();
      break;
    }
    case "drag-sort": {
      const norm = normalizeDragSort(item);
      if (norm.kind === "order") {
        norm.correctOrder.forEach((step, i) => {
          const stepEs = item.itemsEs?.[norm.steps.indexOf(step)];
          lines.push({ en: `${i + 1}. ${step}`, es: stepEs ? `${i + 1}. ${stepEs}` : "" });
        });
      } else {
        for (const cat of norm.categories) {
          const members = norm.items.filter((x) => x.category === cat.id);
          if (!members.length) continue;
          // Spanish only when every card has its own Spanish: never English cards inside a Spanish line.
          const allEs = Boolean(cat.labelEs) && members.every((m) => m.textEs);
          lines.push({
            en: `${cat.label}: ${joinCards(members.map((m) => m.text))}`,
            es: allEs ? `${cat.labelEs}: ${joinCards(members.map((m) => m.textEs))}` : "",
          });
        }
      }
      note = explanationNote();
      break;
    }
    case "fill-table": {
      const { headers, headersEs, rows } = tableModel(item);
      rows.forEach((row, rIdx) => {
        const labelCell = row.find((c) => !c.isEditable) || row[0];
        const rowLabel = labelCell?.val || `Row ${rIdx + 1}`;
        const rowLabelEs = labelCell ? es(labelCell.val, labelCell.valEs) : "";
        row.forEach((cell, cIdx) => {
          if (!cell.isEditable || !cell.correctValue) return;
          const header = headers[cIdx] || `Column ${cIdx + 1}`;
          const headerEs = es(header, headersEs[cIdx]);
          const valueEs = es(cell.correctValue, cell.valEs);
          const prefix = cell.selfReview ? "Example — " : "";
          const prefixEs = cell.selfReview ? "Ejemplo — " : "";
          lines.push({
            en: `${prefix}${rowLabel} · ${header}: ${cell.correctValue}`,
            es:
              rowLabelEs || headerEs || valueEs
                ? `${prefixEs}${rowLabelEs || rowLabel} · ${headerEs || header}: ${valueEs || cell.correctValue}`
                : "",
          });
        });
      });
      note = explanationNote();
      break;
    }
    case "error-analysis": {
      if (Number.isInteger(item.errorStep)) {
        lines.push({
          en: `The mistake is in Step ${item.errorStep + 1}.`,
          es: `El error está en el Paso ${item.errorStep + 1}.`,
        });
      }
      if (item.correctWork) {
        lines.push({
          en: `Correct work: ${item.correctWork}`,
          es: item.correctWorkEs ? `Trabajo correcto: ${item.correctWorkEs}` : "",
        });
      }
      note = explanationNote();
      break;
    }
    case "open-response": {
      const sample = item.modelAnswer || item.sampleAnswer || item.answer || item.exemplar || "";
      const sampleEs =
        item.modelAnswerEs || item.sampleAnswerEs || item.answerEs || item.exemplarEs || "";
      if (sample) lines.push({ en: String(sample), es: String(sampleEs) });
      const keywords = Array.isArray(item.keywords) ? item.keywords.filter(Boolean) : [];
      if (keywords.length) {
        const keywordsEs = Array.isArray(item.keywordsEs) ? item.keywordsEs.filter(Boolean) : [];
        lines.push({
          en: `A strong answer uses: ${keywords.join(", ")}.`,
          es: keywordsEs.length ? `Una buena respuesta usa: ${keywordsEs.join(", ")}.` : "",
        });
      }
      note = explanationNote() || {
        en: "Answers will vary. Check that the reasoning is explained in a complete sentence.",
        es: "Las respuestas varían. Revisen que el razonamiento se explique en una oración completa.",
      };
      break;
    }
    default:
      break;
  }
  return { lines, note };
}

export function renderPercentBarSvg({
  parts = 4,
  shaded = 3,
  whole = 100,
  mode = "question",
} = {}) {
  const W = 540;
  const H = 130;
  const startX = 50;
  const barY = 34;
  const barH = 46;
  const totalBarW = 440;
  const partW = totalBarW / parts;
  const shadedW = partW * shaded;
  const unitPct = whole / parts;
  const targetPct = Math.round((shaded / parts) * whole);

  if (mode === "solved") {
    const blocks = Array.from({ length: parts }, (_, i) => {
      const x = startX + i * partW;
      const isShaded = i < shaded;
      const fill = isShaded ? "var(--fm-m-part)" : "var(--fm-raised)";
      const textColor = isShaded ? "var(--fm-text-inverse)" : "var(--fm-text-muted)";
      return `<rect x="${x}" y="${barY}" width="${partW}" height="${barH}" rx="2" fill="${fill}" stroke="var(--fm-primary)" stroke-width="2"/>
  <text x="${x + partW / 2}" y="${barY + 28}" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="14" font-weight="800" fill="${textColor}">${unitPct}%</text>`;
    }).join("\n  ");

    return `<svg viewBox="0 0 ${W} ${H}" width="100%" class="hw-percent-bar-svg" style="background:white; max-width:${W}px; display:block; margin:0 auto; border-radius:8px; border:1px solid #0f766e;" role="img" aria-label="Solved percent bar: ${parts} equal parts of ${unitPct} percent each, ${shaded} parts shaded equals ${targetPct} percent" xmlns="http://www.w3.org/2000/svg">
  <title>Solved Percent Bar: ${shaded} of ${parts} parts = ${targetPct}%</title>
  <path d="M ${startX} 28 L ${startX} 18 L ${startX + shadedW / 2} 18 L ${startX + shadedW / 2} 12 L ${startX + shadedW / 2} 18 L ${startX + shadedW} 18 L ${startX + shadedW} 28" fill="none" stroke="var(--fm-m-part)" stroke-width="2" stroke-linecap="round"/>
  <rect x="${startX + shadedW / 2 - 95}" y="4" width="190" height="20" rx="5" fill="var(--fm-m-part)"/>
  <text x="${startX + shadedW / 2}" y="18" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="var(--fm-text-inverse)">
    <tspan class="lang-en">${shaded} shaded parts = ${targetPct}%</tspan><tspan class="lang-es" lang="es">${shaded} partes sombreadas = ${targetPct}%</tspan>
  </text>
  <text x="${startX + shadedW + (totalBarW - shadedW) / 2}" y="22" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="11" font-weight="700" fill="var(--fm-text-muted)">
    <tspan class="lang-en">1 part = ${unitPct}%</tspan><tspan class="lang-es" lang="es">1 parte = ${unitPct}%</tspan>
  </text>
  ${blocks}
  <rect x="${startX}" y="${barY}" width="${totalBarW}" height="${barH}" rx="4" fill="none" stroke="var(--fm-primary)" stroke-width="2.5"/>
  <line x1="${startX}" y1="80" x2="${startX}" y2="92" stroke="var(--fm-primary)" stroke-width="2"/>
  <text x="${startX}" y="108" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="13" font-weight="800" fill="var(--fm-primary)">0%</text>
  <line x1="${startX + partW}" y1="80" x2="${startX + partW}" y2="88" stroke="var(--fm-m-part)" stroke-width="1.5"/>
  <text x="${startX + partW}" y="104" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="11.5" font-weight="700" fill="var(--fm-m-part)">${unitPct}%</text>
  <line x1="${startX + 2 * partW}" y1="80" x2="${startX + 2 * partW}" y2="88" stroke="var(--fm-m-part)" stroke-width="1.5"/>
  <text x="${startX + 2 * partW}" y="104" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="11.5" font-weight="700" fill="var(--fm-m-part)">${unitPct * 2}%</text>
  <line x1="${startX + shadedW}" y1="80" x2="${startX + shadedW}" y2="95" stroke="var(--fm-m-part)" stroke-width="3"/>
  <circle cx="${startX + shadedW}" cy="80" r="3.5" fill="var(--fm-m-part)"/>
  <rect x="${startX + shadedW - 25}" y="96" width="50" height="22" rx="5" fill="var(--fm-m-part)"/>
  <text x="${startX + shadedW}" y="112" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="13" font-weight="900" fill="var(--fm-text-inverse)">${targetPct}%</text>
  <line x1="${startX + totalBarW}" y1="80" x2="${startX + totalBarW}" y2="92" stroke="var(--fm-primary)" stroke-width="2"/>
  <text x="${startX + totalBarW}" y="108" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="13" font-weight="800" fill="var(--fm-primary)">100%</text>
</svg>`;
  }

  if (mode === "workspace") {
    const blocks = Array.from({ length: parts }, (_, i) => {
      const x = startX + i * partW;
      return `<rect x="${x}" y="${barY}" width="${partW}" height="${barH}" rx="2" fill="var(--fm-raised)" stroke="var(--fm-m-whole)" stroke-width="1.5" stroke-dasharray="4 2"/>
  <text x="${x + partW / 2}" y="${barY + 28}" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="12" font-weight="700" fill="var(--fm-m-whole)">Part ${i + 1}</text>`;
    }).join("\n  ");

    return `<svg viewBox="0 0 ${W} ${H}" width="100%" class="hw-percent-bar-svg" style="background:white; max-width:${W}px; display:block; margin:0 auto; border-radius:8px; border:1px dashed #94a3b8;" role="img" aria-label="Percent bar drawing template: ${parts} equal parts to shade and label" xmlns="http://www.w3.org/2000/svg">
  <title>Percent Bar Workspace</title>
  <text x="${startX + totalBarW / 2}" y="20" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="var(--fm-m-part)">
    <tspan class="lang-en">Draw or shade 3 of the 4 equal parts below</tspan><tspan class="lang-es" lang="es">Dibuja o sombrea 3 de las 4 partes iguales abajo</tspan>
  </text>
  ${blocks}
  <rect x="${startX}" y="${barY}" width="${totalBarW}" height="${barH}" rx="4" fill="none" stroke="var(--fm-primary)" stroke-width="2"/>
  <line x1="${startX}" y1="80" x2="${startX}" y2="92" stroke="var(--fm-primary)" stroke-width="2"/>
  <text x="${startX}" y="108" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="13" font-weight="800" fill="var(--fm-primary)">0%</text>
  <line x1="${startX + partW}" y1="80" x2="${startX + partW}" y2="88" stroke="var(--fm-m-whole)" stroke-width="1.5"/>
  <line x1="${startX + 2 * partW}" y1="80" x2="${startX + 2 * partW}" y2="88" stroke="var(--fm-m-whole)" stroke-width="1.5"/>
  <line x1="${startX + 3 * partW}" y1="80" x2="${startX + 3 * partW}" y2="88" stroke="var(--fm-m-whole)" stroke-width="1.5"/>
  <line x1="${startX + totalBarW}" y1="80" x2="${startX + totalBarW}" y2="92" stroke="var(--fm-primary)" stroke-width="2"/>
  <text x="${startX + totalBarW}" y="108" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="13" font-weight="800" fill="var(--fm-primary)">100%</text>
</svg>`;
  }

  // Default: mode === "question"
  const blocks = Array.from({ length: parts }, (_, i) => {
    const x = startX + i * partW;
    const isShaded = i < shaded;
    const fill = isShaded ? "var(--fm-m-part)" : "var(--fm-raised)";
    const textColor = isShaded ? "var(--fm-text-inverse)" : "var(--fm-text-muted)";
    return `<rect x="${x}" y="${barY}" width="${partW}" height="${barH}" rx="2" fill="${fill}" stroke="var(--fm-primary)" stroke-width="2"/>
  <text x="${x + partW / 2}" y="${barY + 28}" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="13" font-weight="800" fill="${textColor}">${i + 1}</text>`;
  }).join("\n  ");

  return `<svg viewBox="0 0 ${W} ${H}" width="100%" class="hw-percent-bar-svg" style="background:white; max-width:${W}px; display:block; margin:0 auto; border-radius:8px; border:1px solid #cbd5e1;" role="img" aria-label="Percent bar with ${parts} equal parts and ${shaded} parts shaded" xmlns="http://www.w3.org/2000/svg">
  <title>Percent Bar: ${parts} equal parts, ${shaded} shaded</title>
  <path d="M ${startX} 28 L ${startX} 18 L ${startX + shadedW / 2} 18 L ${startX + shadedW / 2} 12 L ${startX + shadedW / 2} 18 L ${startX + shadedW} 18 L ${startX + shadedW} 28" fill="none" stroke="var(--fm-m-part)" stroke-width="2" stroke-linecap="round"/>
  <rect x="${startX + shadedW / 2 - 70}" y="4" width="140" height="20" rx="5" fill="var(--fm-m-part)"/>
  <text x="${startX + shadedW / 2}" y="18" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="11.5" font-weight="800" fill="var(--fm-text-inverse)">
    <tspan class="lang-en">${shaded} shaded parts</tspan><tspan class="lang-es" lang="es">${shaded} partes sombreadas</tspan>
  </text>
  <text x="${startX + shadedW + (totalBarW - shadedW) / 2}" y="22" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="11" font-weight="700" fill="var(--fm-text-muted)">
    <tspan class="lang-en">${parts - shaded} unshaded</tspan><tspan class="lang-es" lang="es">${parts - shaded} sin sombrear</tspan>
  </text>
  ${blocks}
  <rect x="${startX}" y="${barY}" width="${totalBarW}" height="${barH}" rx="4" fill="none" stroke="var(--fm-primary)" stroke-width="2.5"/>
  <line x1="${startX}" y1="80" x2="${startX}" y2="92" stroke="var(--fm-primary)" stroke-width="2"/>
  <text x="${startX}" y="108" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="13" font-weight="800" fill="var(--fm-primary)">0%</text>
  <line x1="${startX + partW}" y1="80" x2="${startX + partW}" y2="88" stroke="var(--fm-m-whole)" stroke-width="1.5"/>
  <line x1="${startX + 2 * partW}" y1="80" x2="${startX + 2 * partW}" y2="88" stroke="var(--fm-m-whole)" stroke-width="1.5"/>
  <line x1="${startX + shadedW}" y1="80" x2="${startX + shadedW}" y2="95" stroke="var(--fm-m-unknown-edge)" stroke-width="3"/>
  <circle cx="${startX + shadedW}" cy="80" r="3.5" fill="var(--fm-m-unknown)"/>
  <rect x="${startX + shadedW - 25}" y="96" width="50" height="22" rx="5" fill="var(--fm-m-unknown-tint)" stroke="var(--fm-m-unknown-edge)" stroke-width="1.5"/>
  <text x="${startX + shadedW}" y="112" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="13" font-weight="900" fill="var(--fm-m-unknown)">? %</text>
  <line x1="${startX + totalBarW}" y1="80" x2="${startX + totalBarW}" y2="92" stroke="var(--fm-primary)" stroke-width="2"/>
  <text x="${startX + totalBarW}" y="108" text-anchor="middle" font-family="Outfit, system-ui, sans-serif" font-size="13" font-weight="800" fill="var(--fm-primary)">100%</text>
</svg>`;
}

export function renderProblemVisualModel(item, mode = "question") {
  const model = item?.visualModel;
  if (!model) return "";
  if (model.kind === "percent-bar") {
    return renderPercentBarSvg({
      parts: model.parts ?? 4,
      shaded: model.shaded ?? 3,
      whole: model.whole ?? 100,
      mode,
    });
  }
  return "";
}
