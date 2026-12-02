/**
 * 6-6 Part 2: Equivalent Algebraic Expressions — Interactive Classroom Layer
 *
 * Mounts three interactive experiences onto /math/practice-studio/6-6/ (Regular & Challenge):
 *   1. [data-ep2="sandbox"] — Tab 1: Distributive Property + Combining Like Terms step-by-step sandbox
 *   2. [data-ep2="teach"]   — Tab 3: Simple, ESOL-friendly Teacher-Guided Walkthrough Deck + Plug-In Tester
 *   3. [data-ep2="games"]   — Tab 6: 4 interactive games (Twin Match, Truth or Trap, Term Sorter, Build-a-Twin)
 *
 * Standing classroom rules: no countdowns, no timers, bilingual EN/ES, accessible keyboard & touch targets.
 */
(() => {
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const bi = (en, es) =>
    `<span class="t-en">${esc(en)}</span>${es ? `<span class="t-es" lang="es">${esc(es)}</span>` : ""}`;
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* =========================================================================
   * 1. TAB 1 SANDBOX: Distributive Property + Combining Like Terms
   * ========================================================================= */
  const SANDBOX_PRESETS = [
    {
      label: "3(x + 4)",
      start: "3(x + 4)",
      distMath: "3 · x + 3 · 4 = 3x + 12",
      distNoteEn: "Multiply the outside 3 by BOTH terms inside the parentheses.",
      distNoteEs: "Multiplica el 3 de afuera por AMBOS términos dentro del paréntesis.",
      terms: [
        { text: "3x", kind: "var" },
        { text: "+ 12", kind: "num" },
      ],
      sortNoteEn: "3x has an x. 12 is a plain number. They are NOT like terms, so they stay separate.",
      sortNoteEs: "3x tiene una x. 12 es un número solo. NO son términos semejantes, así que quedan aparte.",
      finalExpr: "3x + 12",
      checkEn: "Check with x = 2: 3(2 + 4) = 18 and 3(2) + 12 = 18. Same value!",
      checkEs: "Comprueba con x = 2: 3(2 + 4) = 18 y 3(2) + 12 = 18. ¡El mismo valor!",
    },
    {
      label: "2(x + 5) + 3x",
      start: "2(x + 5) + 3x",
      distMath: "2 · x + 2 · 5 + 3x = 2x + 10 + 3x",
      distNoteEn: "Step 1: Distribute 2 into (x + 5) only. Bring down + 3x.",
      distNoteEs: "Paso 1: Distribuye el 2 solo en (x + 5). Baja el + 3x.",
      terms: [
        { text: "2x", kind: "var" },
        { text: "+ 3x", kind: "var" },
        { text: "+ 10", kind: "num" },
      ],
      sortNoteEn: "Step 2: Group like terms — 2x and 3x are x-terms; 10 is a plain number.",
      sortNoteEs: "Paso 2: Agrupa términos semejantes — 2x y 3x tienen x; 10 es un número solo.",
      finalExpr: "5x + 10",
      checkEn: "Check with x = 2: 2(2 + 5) + 3(2) = 14 + 6 = 20, and 5(2) + 10 = 20. Equivalent!",
      checkEs: "Comprueba con x = 2: 2(2 + 5) + 3(2) = 14 + 6 = 20, y 5(2) + 10 = 20. ¡Equivalentes!",
    },
    {
      label: "4(2n + 1) + 5",
      start: "4(2n + 1) + 5",
      distMath: "4 · 2n + 4 · 1 + 5 = 8n + 4 + 5",
      distNoteEn: "Step 1: Multiply 4 by 2n and 4 by 1. Bring down + 5.",
      distNoteEs: "Paso 1: Multiplica 4 por 2n y 4 por 1. Baja el + 5.",
      terms: [
        { text: "8n", kind: "var" },
        { text: "+ 4", kind: "num" },
        { text: "+ 5", kind: "num" },
      ],
      sortNoteEn: "Step 2: 4 and 5 are both plain numbers (like terms). 8n stays in the n-family.",
      sortNoteEs: "Paso 2: 4 y 5 son números solos (semejantes). 8n se queda en la familia de n.",
      finalExpr: "8n + 9",
      checkEn: "Check with n = 3: 4(6 + 1) + 5 = 33, and 8(3) + 9 = 33. Equivalent!",
      checkEs: "Comprueba con n = 3: 4(6 + 1) + 5 = 33, y 8(3) + 9 = 33. ¡Equivalentes!",
    },
    {
      label: "3(x + 2) + 2(x + 1)",
      start: "3(x + 2) + 2(x + 1)",
      distMath: "3x + 6 + 2x + 2",
      distNoteEn: "Step 1: Distribute BOTH parentheses: 3(x + 2) = 3x + 6 and 2(x + 1) = 2x + 2.",
      distNoteEs: "Paso 1: Distribuye AMBOS paréntesis: 3(x + 2) = 3x + 6 y 2(x + 1) = 2x + 2.",
      terms: [
        { text: "3x", kind: "var" },
        { text: "+ 2x", kind: "var" },
        { text: "+ 6", kind: "num" },
        { text: "+ 2", kind: "num" },
      ],
      sortNoteEn: "Step 2: Combine x-terms (3x + 2x = 5x) and plain numbers (6 + 2 = 8).",
      sortNoteEs: "Paso 2: Combina términos con x (3x + 2x = 5x) y números solos (6 + 2 = 8).",
      finalExpr: "5x + 8",
      checkEn: "Check with x = 2: 3(4) + 2(3) = 18, and 5(2) + 8 = 18. Equivalent!",
      checkEs: "Comprueba con x = 2: 3(4) + 2(3) = 18, y 5(2) + 8 = 18. ¡Equivalentes!",
    },
  ];

  function mountSandbox(host) {
    let presetIdx = 0;
    let step = 0;

    function render() {
      const p = SANDBOX_PRESETS[presetIdx];
      const presetsHtml = SANDBOX_PRESETS.map(
        (pr, i) =>
          `<button type="button" class="ep2-pill${i === presetIdx ? " is-active" : ""}" data-preset="${i}">${esc(pr.label)}</button>`,
      ).join("");

      const chipsHtml = p.terms
        .map(
          (t) =>
            `<span class="ep2-chip ep2-chip--${t.kind === "var" ? "var" : "num"}">${esc(t.text)}</span>`,
        )
        .join("");

      host.innerHTML = `<section class="ep2-card" aria-label="Distributive and Like Terms Sandbox">
        <span class="ep2-kicker">${bi("Interactive Warm-Up", "Calentamiento interactivo")}</span>
        <h3 class="ep2-title">${bi("See Both Tools Work Together: Distribute → Combine", "Mira las dos herramientas juntas: Distribuir → Combinar")}</h3>
        <p class="ep2-sub">${bi("Pick an expression, then tap Next Step to watch how distributing and combining like terms create an equivalent expression.", "Elige una expresión y toca Siguiente paso para ver cómo distribuir y combinar términos semejantes crea una expresión equivalente.")}</p>
        <div class="ep2-row" role="group" aria-label="Example expressions">${presetsHtml}</div>
        <div class="ep2-sandbox-stage">
          <div class="ep2-step-label">${bi("Starting Expression", "Expresión inicial")}</div>
          <div class="ep2-expr-big">${esc(p.start)}</div>
          <ol class="ep2-step-list">
            ${
              step >= 1
                ? `<li class="ep2-step-item">
                    <div class="ep2-step-label">${bi("Step 1 · Distribute", "Paso 1 · Distribuir")}</div>
                    <div class="ep2-step-math">${esc(p.distMath)}</div>
                    <p class="ep2-step-note">${bi(p.distNoteEn, p.distNoteEs)}</p>
                  </li>`
                : ""
            }
            ${
              step >= 2
                ? `<li class="ep2-step-item">
                    <div class="ep2-step-label">${bi("Step 2 · Color-Code Like Terms", "Paso 2 · Agrupar términos semejantes")}</div>
                    <div class="ep2-step-math">${chipsHtml}</div>
                    <p class="ep2-step-note">${bi(p.sortNoteEn, p.sortNoteEs)}</p>
                  </li>`
                : ""
            }
            ${
              step >= 3
                ? `<li class="ep2-step-item ep2-step-item--done">
                    <div class="ep2-step-label">${bi("Step 3 · Equivalent Simplified Expression", "Paso 3 · Expresión equivalente simplificada")}</div>
                    <div class="ep2-step-math"><span class="ep2-chip ep2-chip--result">${esc(p.start)} = ${esc(p.finalExpr)}</span></div>
                    <p class="ep2-step-note">${bi(p.checkEn, p.checkEs)}</p>
                  </li>`
                : ""
            }
          </ol>
          <div class="ep2-row" style="margin-top:0.85rem">
            <button type="button" class="ep2-btn" data-action="next"${step >= 3 ? " disabled" : ""}>${bi(step === 0 ? "Step 1: Distribute →" : step === 1 ? "Step 2: Group Like Terms →" : step === 2 ? "Step 3: Combine! →" : "All Steps Shown ✓", step === 0 ? "Paso 1: Distribuir →" : step === 1 ? "Paso 2: Agrupar semejantes →" : step === 2 ? "Paso 3: ¡Combinar! →" : "Todos los pasos ✓")}</button>
            <button type="button" class="ep2-btn ep2-btn--quiet" data-action="all">${bi("Show All", "Mostrar todo")}</button>
            <button type="button" class="ep2-btn ep2-btn--quiet" data-action="reset">${bi("Reset", "Reiniciar")}</button>
          </div>
        </div>
      </section>`;
    }

    host.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.preset !== undefined) {
        presetIdx = Number(btn.dataset.preset);
        step = 0;
        render();
      } else if (btn.dataset.action === "next") {
        step = Math.min(3, step + 1);
        render();
      } else if (btn.dataset.action === "all") {
        step = 3;
        render();
      } else if (btn.dataset.action === "reset") {
        step = 0;
        render();
      }
    });

    render();
  }

  /* =========================================================================
   * 2. TAB 3 TEACH DECK: Simple Teacher-Guided Walkthrough + Plug-In Tester
   * ========================================================================= */
  const WALK_EXAMPLES = [
    {
      titleEn: "Example 1 · Distribute",
      titleEs: "Ejemplo 1 · Distribuir",
      qEn: "Are 4(x + 2) and 4x + 8 equivalent?",
      qEs: "¿Son equivalentes 4(x + 2) y 4x + 8?",
      steps: [
        { en: "Multiply 4 by BOTH terms inside: 4 · x = 4x and 4 · 2 = 8.", es: "Multiplica 4 por AMBOS términos de adentro: 4 · x = 4x y 4 · 2 = 8." },
        { en: "4(x + 2) becomes 4x + 8 — exact match!", es: "4(x + 2) se convierte en 4x + 8 — ¡coinciden exactamente!" },
        { en: "Double-check with x = 3: 4(3 + 2) = 20 and 4(3) + 8 = 20. YES, equivalent!", es: "Comprueba con x = 3: 4(3 + 2) = 20 y 4(3) + 8 = 20. ¡SÍ, son equivalentes!" },
      ],
    },
    {
      titleEn: "Example 2 · Combine Like Terms",
      titleEs: "Ejemplo 2 · Términos semejantes",
      qEn: "Are 3x + 5 + 2x + 1 and 5x + 6 equivalent?",
      qEs: "¿Son equivalentes 3x + 5 + 2x + 1 y 5x + 6?",
      steps: [
        { en: "Group the x-terms: 3x + 2x = 5x.", es: "Agrupa los términos con x: 3x + 2x = 5x." },
        { en: "Group the plain numbers: 5 + 1 = 6.", es: "Agrupa los números solos: 5 + 1 = 6." },
        { en: "Together that gives 5x + 6. Both expressions simplify to 5x + 6. YES, equivalent!", es: "Juntos dan 5x + 6. Ambas expresiones se simplifican a 5x + 6. ¡SÍ, son equivalentes!" },
      ],
    },
    {
      titleEn: "Example 3 · Both Together",
      titleEs: "Ejemplo 3 · Los dos juntos",
      qEn: "Are 2(x + 4) + 3x and 5x + 8 equivalent?",
      qEs: "¿Son equivalentes 2(x + 4) + 3x y 5x + 8?",
      steps: [
        { en: "First, distribute the 2: 2(x + 4) = 2x + 8. Now we have 2x + 8 + 3x.", es: "Primero distribuye el 2: 2(x + 4) = 2x + 8. Ahora tenemos 2x + 8 + 3x." },
        { en: "Next, combine like terms: 2x + 3x = 5x. Keep the + 8.", es: "Luego combina términos semejantes: 2x + 3x = 5x. Conserva el + 8." },
        { en: "We get 5x + 8 — exact match! YES, equivalent!", es: "Nos da 5x + 8 — ¡coincidencia exacta! ¡SÍ, son equivalentes!" },
      ],
    },
    {
      titleEn: "Example 4 · Catch the Trap!",
      titleEs: "Ejemplo 4 · ¡Atrapa la trampa!",
      qEn: "Are 3(x + 5) and 3x + 5 equivalent?",
      qEs: "¿Son equivalentes 3(x + 5) y 3x + 5?",
      steps: [
        { en: "Distribute 3 to BOTH terms: 3 · x = 3x and 3 · 5 = 15, so 3(x + 5) = 3x + 15.", es: "Distribuye el 3 a AMBOS términos: 3 · x = 3x y 3 · 5 = 15, así que 3(x + 5) = 3x + 15." },
        { en: "Compare: 3x + 15 is NOT the same as 3x + 5.", es: "Compara: 3x + 15 NO es lo mismo que 3x + 5." },
        { en: "Prove it with x = 2: 3(2 + 5) = 21, but 3(2) + 5 = 11. Different values → NOT equivalent!", es: "Pruébalo con x = 2: 3(2 + 5) = 21, pero 3(2) + 5 = 11. Valores distintos → ¡NO son equivalentes!" },
      ],
    },
  ];

  const TESTER_PAIRS = [
    {
      label: "2(x + 3) vs 2x + 6",
      aLabel: "2(x + 3)",
      bLabel: "2x + 6",
      evalA: (x) => 2 * (x + 3),
      evalB: (x) => 2 * x + 6,
      showA: (x) => `2(${x} + 3) = 2(${x + 3}) = ${2 * (x + 3)}`,
      showB: (x) => `2(${x}) + 6 = ${2 * x} + 6 = ${2 * x + 6}`,
      equiv: true,
    },
    {
      label: "3x + 2x + 4 vs 5x + 4",
      aLabel: "3x + 2x + 4",
      bLabel: "5x + 4",
      evalA: (x) => 3 * x + 2 * x + 4,
      evalB: (x) => 5 * x + 4,
      showA: (x) => `3(${x}) + 2(${x}) + 4 = ${3 * x} + ${2 * x} + 4 = ${5 * x + 4}`,
      showB: (x) => `5(${x}) + 4 = ${5 * x} + 4 = ${5 * x + 4}`,
      equiv: true,
    },
    {
      label: "2x + 3 vs 5x (1-Number Trap!)",
      aLabel: "2x + 3",
      bLabel: "5x",
      evalA: (x) => 2 * x + 3,
      evalB: (x) => 5 * x,
      showA: (x) => `2(${x}) + 3 = ${2 * x} + 3 = ${2 * x + 3}`,
      showB: (x) => `5(${x}) = ${5 * x}`,
      equiv: false,
    },
    {
      label: "3(x + 4) vs 3x + 4 (Trap!)",
      aLabel: "3(x + 4)",
      bLabel: "3x + 4",
      evalA: (x) => 3 * (x + 4),
      evalB: (x) => 3 * x + 4,
      showA: (x) => `3(${x} + 4) = 3(${x + 4}) = ${3 * (x + 4)}`,
      showB: (x) => `3(${x}) + 4 = ${3 * x} + 4 = ${3 * x + 4}`,
      equiv: false,
    },
    {
      label: "2(x + 4) + 3x vs 5x + 8",
      aLabel: "2(x + 4) + 3x",
      bLabel: "5x + 8",
      evalA: (x) => 2 * (x + 4) + 3 * x,
      evalB: (x) => 5 * x + 8,
      showA: (x) => `2(${x} + 4) + 3(${x}) = ${2 * (x + 4)} + ${3 * x} = ${5 * x + 8}`,
      showB: (x) => `5(${x}) + 8 = ${5 * x} + 8 = ${5 * x + 8}`,
      equiv: true,
    },
  ];

  function mountTeachDeck(host) {
    let card = 0;
    let exIdx = 0;
    let exStep = 0;
    let pairIdx = 0;
    let xVal = 2;

    const cardTitles = [
      { en: "1. What Does Equivalent Mean?", es: "1. ¿Qué significa equivalente?" },
      { en: "2. 3 Easy Steps", es: "2. 3 pasos fáciles" },
      { en: "3. Walk Through Together", es: "3. Hagámoslo juntos" },
      { en: "4. Live Plug-In Tester", es: "4. Probador en vivo" },
    ];

    function renderCardBody() {
      if (card === 0) {
        return `<div class="ep2-deck-card">
          <h4>${bi("Equivalent Expressions = Same Value, Every Time!", "Expresiones equivalentes = ¡El mismo valor siempre!")}</h4>
          <p>${bi("Two algebraic expressions are equivalent if they ALWAYS give the exact same answer — no matter what number you plug in for x. They can look different on the outside, but they mean the same thing!", "Dos expresiones algebraicas son equivalentes si SIEMPRE dan el mismo resultado, sin importar qué número pongas en x. Pueden verse distintas por fuera, ¡pero valen lo mismo!")}</p>
          <table class="ep2-table" aria-label="Equivalent expressions comparison table">
            <thead>
              <tr>
                <th>${bi("Test Value", "Valor de prueba")}</th>
                <th>2(x + 3)</th>
                <th>2x + 6</th>
                <th>2x + 3 ${bi("(Trap!)", "(¡Trampa!)")}</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><strong>x = 1</strong></td><td>2(4) = <strong>8</strong></td><td>2 + 6 = <strong>8</strong></td><td>2 + 3 = 5 ✗</td></tr>
              <tr><td><strong>x = 2</strong></td><td>2(5) = <strong>10</strong></td><td>4 + 6 = <strong>10</strong></td><td>4 + 3 = 7 ✗</td></tr>
              <tr><td><strong>x = 5</strong></td><td>2(8) = <strong>16</strong></td><td>10 + 6 = <strong>16</strong></td><td>10 + 3 = 13 ✗</td></tr>
            </tbody>
          </table>
          <p class="ep2-step-note" style="margin-top:0.65rem"><span class="ep2-match-badge ep2-match-badge--ok">✓ ${bi("2(x + 3) and 2x + 6 are EQUIVALENT", "2(x + 3) y 2x + 6 son EQUIVALENTES")}</span></p>
        </div>`;
      }
      if (card === 1) {
        return `<div class="ep2-deck-card">
          <h4>${bi("3 Simple Ways to Check If Two Expressions Are Equivalent", "3 formas simples de comprobar si dos expresiones son equivalentes")}</h4>
          <div class="ep2-rule-grid">
            <div class="ep2-rule-box">
              <p><span class="ep2-rule-num">1</span><strong>${bi("Distribute First", "Distribuye primero")}</strong></p>
              <p class="ep2-step-note">${bi("See parentheses? Multiply the outside number by EVERY term inside: 3(x + 4) = 3x + 12.", "¿Ves paréntesis? Multiplica el número de afuera por CADA término adentro: 3(x + 4) = 3x + 12.")}</p>
            </div>
            <div class="ep2-rule-box">
              <p><span class="ep2-rule-num">2</span><strong>${bi("Combine Like Terms", "Combina términos semejantes")}</strong></p>
              <p class="ep2-step-note">${bi("Put x-terms with x-terms and plain numbers with plain numbers: 4x + 2 + 3x = 7x + 2.", "Junta términos con x y números solos por separado: 4x + 2 + 3x = 7x + 2.")}</p>
            </div>
            <div class="ep2-rule-box">
              <p><span class="ep2-rule-num">3</span><strong>${bi("Plug In TWO Numbers", "Prueba DOS números")}</strong></p>
              <p class="ep2-step-note">${bi("Test x = 2 AND x = 3. If they give DIFFERENT answers even once, they are NOT equivalent!", "Prueba x = 2 Y x = 3. Si dan respuestas DISTINTAS una sola vez, ¡NO son equivalentes!")}</p>
            </div>
          </div>
          <div class="ep2-callout">
            <strong>⚠️ ${bi("Watch out for the 1-Number Trap!", "¡Cuidado con la trampa de un solo número!")}</strong>
            ${bi("Try 2x + 3 and 5x. At x = 1, BOTH equal 5! But at x = 2, 2(2) + 3 = 7 while 5(2) = 10. One lucky match is NOT enough!", "Prueba 2x + 3 y 5x. Con x = 1, ¡AMBAS dan 5! Pero con x = 2, 2(2) + 3 = 7 y 5(2) = 10. ¡Una coincidencia no basta!")}
          </div>
        </div>`;
      }
      if (card === 2) {
        const ex = WALK_EXAMPLES[exIdx];
        const exBtns = WALK_EXAMPLES.map(
          (e, i) =>
            `<button type="button" class="ep2-pill${i === exIdx ? " is-active" : ""}" data-ex="${i}">${bi(e.titleEn, e.titleEs)}</button>`,
        ).join("");
        const shownSteps = ex.steps
          .slice(0, exStep)
          .map(
            (st, idx) =>
              `<li class="ep2-step-item${idx === ex.steps.length - 1 ? " ep2-step-item--done" : ""}"><div class="ep2-step-label">${bi(`Step ${idx + 1}`, `Paso ${idx + 1}`)}</div><p style="margin:0.15rem 0 0;font-weight:700">${bi(st.en, st.es)}</p></li>`,
          )
          .join("");
        return `<div class="ep2-deck-card">
          <h4>${bi("Walk Through Together (Tap Next Step as a Class)", "Hagámoslo juntos (toca Siguiente paso en clase)")}</h4>
          <div class="ep2-row" style="margin-bottom:0.75rem">${exBtns}</div>
          <div class="ep2-expr-big">${bi(ex.qEn, ex.qEs)}</div>
          <ol class="ep2-step-list">${shownSteps || `<li class="ep2-step-item"><p class="ep2-step-note" style="margin:0">${bi("Ask the class what to do first, then click Next Step!", "Pregunta a la clase qué hacer primero y luego toca Siguiente paso.")}</p></li>`}</ol>
          <div class="ep2-row" style="margin-top:0.85rem">
            <button type="button" class="ep2-btn" data-ex-act="next"${exStep >= ex.steps.length ? " disabled" : ""}>${bi(exStep >= ex.steps.length ? "Done ✓" : "Next Step →", exStep >= ex.steps.length ? "Listo ✓" : "Siguiente paso →")}</button>
            <button type="button" class="ep2-btn ep2-btn--quiet" data-ex-act="all">${bi("Show All Steps", "Mostrar todos")}</button>
            <button type="button" class="ep2-btn ep2-btn--quiet" data-ex-act="reset">${bi("Hide Steps", "Ocultar pasos")}</button>
          </div>
        </div>`;
      }
      const pair = TESTER_PAIRS[pairIdx];
      const valA = pair.evalA(xVal);
      const valB = pair.evalB(xVal);
      const match = valA === valB;
      const pairBtns = TESTER_PAIRS.map(
        (pr, i) =>
          `<button type="button" class="ep2-pill${i === pairIdx ? " is-active" : ""}" data-pair="${i}">${esc(pr.label)}</button>`,
      ).join("");
      return `<div class="ep2-deck-card">
        <h4>${bi("Live Plug-In Tester: Slide x to Check Equivalence!", "Probador en vivo: ¡Desliza x para comprobar equivalencia!")}</h4>
        <div class="ep2-row" style="margin-bottom:0.75rem">${pairBtns}</div>
        <div class="ep2-slider-wrap">
          <label for="ep2-x-slider"><strong>${bi("Test value x =", "Valor de prueba x =")} <span id="ep2-x-readout">${xVal}</span></strong></label>
          <input id="ep2-x-slider" type="range" min="1" max="6" value="${xVal}" data-x-slider>
        </div>
        <div class="ep2-tester-grid">
          <div class="ep2-tester-box">
            <div class="ep2-step-label">${bi("Expression A", "Expresión A")}</div>
            <div style="font-size:1.2rem;font-weight:800">${esc(pair.aLabel)}</div>
            <div class="ep2-step-note">${esc(pair.showA(xVal))}</div>
            <div class="ep2-tester-val">${valA}</div>
          </div>
          <div class="ep2-tester-box">
            <div class="ep2-step-label">${bi("Expression B", "Expresión B")}</div>
            <div style="font-size:1.2rem;font-weight:800">${esc(pair.bLabel)}</div>
            <div class="ep2-step-note">${esc(pair.showB(xVal))}</div>
            <div class="ep2-tester-val">${valB}</div>
          </div>
        </div>
        <div style="text-align:center">
          ${
            match
              ? `<span class="ep2-match-badge ep2-match-badge--ok">✓ ${bi(
                  pair.equiv
                    ? `Match at x = ${xVal}! Try another x — they ALWAYS match (Equivalent!).`
                    : `Match at x = ${xVal} — WAIT! Slide x to 2 or 3 to check for the 1-Number Trap!`,
                  pair.equiv
                    ? `¡Coinciden en x = ${xVal}! Prueba otra x — SIEMPRE coinciden (¡Equivalentes!).`
                    : `Coinciden en x = ${xVal} — ¡ESPERA! Desliza x a 2 o 3 para evitar la trampa de un solo número.`,
                )}</span>`
              : `<span class="ep2-match-badge ep2-match-badge--no">✗ ${bi(`Different at x = ${xVal} (${valA} ≠ ${valB}) — NOT Equivalent!`, `Distintos en x = ${xVal} (${valA} ≠ ${valB}) — ¡NO son equivalentes!`)}</span>`
          }
        </div>
      </div>`;
    }

    function render() {
      const navBtns = cardTitles
        .map(
          (c, i) =>
            `<button type="button" class="ep2-pill${i === card ? " is-active" : ""}" data-card="${i}">${bi(c.en, c.es)}</button>`,
        )
        .join("");
      host.innerHTML = `<section class="ep2-card ep2-card--teach" aria-label="Learn Together: Equivalent Algebraic Expressions">
        <span class="ep2-kicker">${bi("Teacher & Class Walkthrough", "Guía para clase")}</span>
        <h3 class="ep2-title">${bi("Learn Together: Identifying Equivalent Expressions in Simple Terms", "Aprendamos juntos: Identificar expresiones equivalentes en palabras simples")}</h3>
        <p class="ep2-sub">${bi("Go through these 4 quick cards together before trying the practice problems below.", "Recorre estas 4 tarjetas rápidas en clase antes de hacer los problemas de práctica de abajo.")}</p>
        <div class="ep2-deck-nav" role="tablist" aria-label="Lesson walkthrough cards">${navBtns}</div>
        ${renderCardBody()}
        <div class="ep2-row" style="margin-top:0.85rem;justify-content:space-between">
          <button type="button" class="ep2-btn ep2-btn--quiet" data-deck-move="-1"${card === 0 ? " disabled" : ""}>← ${bi("Previous Card", "Tarjeta anterior")}</button>
          <span class="ep2-step-note" style="margin:0;font-weight:700">${bi(`Card ${card + 1} of 4`, `Tarjeta ${card + 1} de 4`)}</span>
          <button type="button" class="ep2-btn" data-deck-move="1"${card === 3 ? " disabled" : ""}>${bi("Next Card", "Siguiente tarjeta")} →</button>
        </div>
      </section>`;
    }

    host.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.card !== undefined) {
        card = Number(btn.dataset.card);
        render();
      } else if (btn.dataset.deckMove) {
        card = Math.max(0, Math.min(3, card + Number(btn.dataset.deckMove)));
        render();
      } else if (btn.dataset.ex !== undefined) {
        exIdx = Number(btn.dataset.ex);
        exStep = 0;
        render();
      } else if (btn.dataset.exAct) {
        const ex = WALK_EXAMPLES[exIdx];
        if (btn.dataset.exAct === "next") exStep = Math.min(ex.steps.length, exStep + 1);
        else if (btn.dataset.exAct === "all") exStep = ex.steps.length;
        else exStep = 0;
        render();
      } else if (btn.dataset.pair !== undefined) {
        pairIdx = Number(btn.dataset.pair);
        render();
      }
    });

    host.addEventListener("input", (e) => {
      if (e.target.matches("[data-x-slider]")) {
        xVal = Number(e.target.value);
        render();
      }
    });

    render();
  }

  /* =========================================================================
   * 3. TAB 6 GAMES ARCADE: 4 Classroom-Friendly Games (NO Timers!)
   * ========================================================================= */
  const MATCH_DECKS = {
    regular: [
      { a: "2(x + 3)", b: "2x + 6" },
      { a: "3x + 4x", b: "7x" },
      { a: "5(n + 2)", b: "5n + 10" },
      { a: "4x + 5 + 2x", b: "6x + 5" },
      { a: "3(y + 4)", b: "3y + 12" },
      { a: "8m − 3m + 1", b: "5m + 1" },
      { a: "4(x + 1)", b: "4x + 4" },
      { a: "6a + a + 3", b: "7a + 3" },
    ],
    challenge: [
      { a: "2(3x + 4) + 5x", b: "11x + 8" },
      { a: "3(x + 2) + 2(x + 5)", b: "5x + 16" },
      { a: "6x + 12", b: "6(x + 2)" },
      { a: "4(2n + 3) − 3n", b: "5n + 12" },
      { a: "5(y + 4) + y − 6", b: "6y + 14" },
      { a: "8x + 4", b: "4(2x + 1)" },
      { a: "7m − 2m + 3(m + 1)", b: "8m + 3" },
      { a: "2(4a + 5) + 3a", b: "11a + 10" },
    ],
  };

  const TRUTH_ROUNDS = {
    regular: [
      { a: "3(x + 4)", b: "3x + 12", fa: (x) => 3 * (x + 4), fb: (x) => 3 * x + 12, equiv: true, whyEn: "3 · x = 3x and 3 · 4 = 12, so 3(x + 4) = 3x + 12.", whyEs: "3 · x = 3x y 3 · 4 = 12, así que 3(x + 4) = 3x + 12." },
      { a: "4(x + 2)", b: "4x + 2", fa: (x) => 4 * (x + 2), fb: (x) => 4 * x + 2, equiv: false, whyEn: "Trap! 4 must multiply 2 as well: 4(x + 2) = 4x + 8, not 4x + 2.", whyEs: "¡Trampa! El 4 también multiplica al 2: 4(x + 2) = 4x + 8, no 4x + 2." },
      { a: "5x + 2x + 3", b: "7x + 3", fa: (x) => 5 * x + 2 * x + 3, fb: (x) => 7 * x + 3, equiv: true, whyEn: "Combine like terms: 5x + 2x = 7x, and keep + 3.", whyEs: "Combina términos semejantes: 5x + 2x = 7x, y conserva + 3." },
      { a: "2x + 3", b: "5x", fa: (x) => 2 * x + 3, fb: (x) => 5 * x, equiv: false, whyEn: "Trap! 2x and 3 are NOT like terms. At x = 2, 2(2) + 3 = 7 but 5(2) = 10.", whyEs: "¡Trampa! 2x y 3 NO son términos semejantes. Con x = 2, 2(2) + 3 = 7 pero 5(2) = 10." },
      { a: "2(x + 5) + x", b: "3x + 10", fa: (x) => 2 * (x + 5) + x, fb: (x) => 3 * x + 10, equiv: true, whyEn: "Distribute: 2x + 10 + x, then combine: 2x + x = 3x → 3x + 10.", whyEs: "Distribuye: 2x + 10 + x, luego combina: 2x + x = 3x → 3x + 10." },
      { a: "6x + 3", b: "9x", fa: (x) => 6 * x + 3, fb: (x) => 9 * x, equiv: false, whyEn: "Trap! You cannot add a plain number 3 to 6x.", whyEs: "¡Trampa! No puedes sumar el número solo 3 con 6x." },
    ],
    challenge: [
      { a: "2(3x + 4) + 5x", b: "11x + 8", fa: (x) => 2 * (3 * x + 4) + 5 * x, fb: (x) => 11 * x + 8, equiv: true, whyEn: "Distribute to get 6x + 8 + 5x, then combine 6x + 5x = 11x → 11x + 8.", whyEs: "Distribuye para obtener 6x + 8 + 5x y combina 6x + 5x = 11x → 11x + 8." },
      { a: "6x − 2", b: "2 − 6x", fa: (x) => 6 * x - 2, fb: (x) => 2 - 6 * x, equiv: false, whyEn: "Trap! Subtraction is NOT commutative. At x = 2: 10 vs −10.", whyEs: "¡Trampa! La resta NO es conmutativa. Con x = 2: 10 vs −10." },
      { a: "3(x + 4) + 2(x + 1)", b: "5x + 14", fa: (x) => 3 * (x + 4) + 2 * (x + 1), fb: (x) => 5 * x + 14, equiv: true, whyEn: "3x + 12 + 2x + 2 = 5x + 14.", whyEs: "3x + 12 + 2x + 2 = 5x + 14." },
      { a: "4(2x + 3) + 2x", b: "10x + 3", fa: (x) => 4 * (2 * x + 3) + 2 * x, fb: (x) => 10 * x + 3, equiv: false, whyEn: "Trap! 4 × 3 = 12, not 3. The true simplified form is 10x + 12.", whyEs: "¡Trampa! 4 × 3 = 12, no 3. La forma simplificada real es 10x + 12." },
      { a: "12x + 18", b: "6(2x + 3)", fa: (x) => 12 * x + 18, fb: (x) => 6 * (2 * x + 3), equiv: true, whyEn: "Distribute 6: 6 · 2x = 12x and 6 · 3 = 18. Equivalent!", whyEs: "Distribuye el 6: 6 · 2x = 12x y 6 · 3 = 18. ¡Equivalentes!" },
      { a: "5(x + 2) + 3x", b: "8x + 2", fa: (x) => 5 * (x + 2) + 3 * x, fb: (x) => 8 * x + 2, equiv: false, whyEn: "Trap! 5(x + 2) = 5x + 10, so adding 3x gives 8x + 10, not 8x + 2.", whyEs: "¡Trampa! 5(x + 2) = 5x + 10, así que al sumar 3x da 8x + 10, no 8x + 2." },
    ],
  };

  const SORTER_ROUNDS = {
    regular: [
      {
        expr: "4x + 3 + 2x + 5",
        tiles: [
          { t: "4x", bin: "var" },
          { t: "+ 3", bin: "num" },
          { t: "+ 2x", bin: "var" },
          { t: "+ 5", bin: "num" },
        ],
        choices: ["6x + 8", "14x", "8x + 8", "6x + 2"],
        ans: 0,
      },
      {
        expr: "5n + 2 + n + 7",
        tiles: [
          { t: "5n", bin: "var" },
          { t: "+ 2", bin: "num" },
          { t: "+ n", bin: "var" },
          { t: "+ 7", bin: "num" },
        ],
        choices: ["5n + 9", "6n + 9", "15n", "6n + 5"],
        ans: 1,
      },
      {
        expr: "7x + 4 + 3x + 1",
        tiles: [
          { t: "7x", bin: "var" },
          { t: "+ 4", bin: "num" },
          { t: "+ 3x", bin: "var" },
          { t: "+ 1", bin: "num" },
        ],
        choices: ["10x + 5", "15x", "10x² + 5", "21x + 5"],
        ans: 0,
      },
    ],
    challenge: [
      {
        expr: "9x + 7 − 3x − 2",
        tiles: [
          { t: "9x", bin: "var" },
          { t: "+ 7", bin: "num" },
          { t: "− 3x", bin: "var" },
          { t: "− 2", bin: "num" },
        ],
        choices: ["12x + 9", "6x + 5", "6x + 9", "11x"],
        ans: 1,
      },
      {
        expr: "8n − n + 10 − 4",
        tiles: [
          { t: "8n", bin: "var" },
          { t: "− n", bin: "var" },
          { t: "+ 10", bin: "num" },
          { t: "− 4", bin: "num" },
        ],
        choices: ["7n + 6", "8n + 6", "7n + 14", "13n"],
        ans: 0,
      },
      {
        expr: "6x + 5 + 4x − 3 + x",
        tiles: [
          { t: "6x", bin: "var" },
          { t: "+ 5", bin: "num" },
          { t: "+ 4x", bin: "var" },
          { t: "− 3", bin: "num" },
          { t: "+ x", bin: "var" },
        ],
        choices: ["10x + 2", "11x + 8", "11x + 2", "13x"],
        ans: 2,
      },
    ],
  };

  const TWIN_ROUNDS = {
    regular: [
      {
        target: "6x + 12",
        opts: [
          { t: "6(x + 2)", ok: true },
          { t: "4x + 12 + 2x", ok: true },
          { t: "6(x + 12)", ok: false },
          { t: "18x", ok: false },
        ],
        whyEn: "6(x + 2) = 6x + 12 and 4x + 12 + 2x = 6x + 12.",
        whyEs: "6(x + 2) = 6x + 12 y 4x + 12 + 2x = 6x + 12.",
      },
      {
        target: "4n + 8",
        opts: [
          { t: "4(n + 2)", ok: true },
          { t: "2n + 5 + 2n + 3", ok: true },
          { t: "4(n + 8)", ok: false },
          { t: "12n", ok: false },
        ],
        whyEn: "4(n + 2) = 4n + 8 and 2n + 5 + 2n + 3 = 4n + 8.",
        whyEs: "4(n + 2) = 4n + 8 y 2n + 5 + 2n + 3 = 4n + 8.",
      },
      {
        target: "5x + 10",
        opts: [
          { t: "5(x + 2)", ok: true },
          { t: "3x + 10 + 2x", ok: true },
          { t: "5(x + 5)", ok: false },
          { t: "15x", ok: false },
        ],
        whyEn: "5(x + 2) = 5x + 10 and 3x + 10 + 2x = 5x + 10.",
        whyEs: "5(x + 2) = 5x + 10 y 3x + 10 + 2x = 5x + 10.",
      },
    ],
    challenge: [
      {
        target: "8x + 12",
        opts: [
          { t: "4(2x + 3)", ok: true },
          { t: "2(3x + 6) + 2x", ok: true },
          { t: "4(2x + 12)", ok: false },
          { t: "2(4x + 3) + 3", ok: false },
        ],
        whyEn: "4(2x + 3) = 8x + 12 and 2(3x + 6) + 2x = 6x + 12 + 2x = 8x + 12.",
        whyEs: "4(2x + 3) = 8x + 12 y 2(3x + 6) + 2x = 6x + 12 + 2x = 8x + 12.",
      },
      {
        target: "9n + 15",
        opts: [
          { t: "3(3n + 5)", ok: true },
          { t: "2(3n + 6) + 3n + 3", ok: true },
          { t: "3(3n + 15)", ok: false },
          { t: "9(n + 5)", ok: false },
        ],
        whyEn: "3(3n + 5) = 9n + 15 and 6n + 12 + 3n + 3 = 9n + 15.",
        whyEs: "3(3n + 5) = 9n + 15 y 6n + 12 + 3n + 3 = 9n + 15.",
      },
      {
        target: "10x + 6",
        opts: [
          { t: "2(5x + 3)", ok: true },
          { t: "3(2x + 2) + 4x", ok: true },
          { t: "5(2x + 6)", ok: false },
          { t: "2(5x + 6)", ok: false },
        ],
        whyEn: "2(5x + 3) = 10x + 6 and 6x + 6 + 4x = 10x + 6.",
        whyEs: "2(5x + 3) = 10x + 6 y 6x + 6 + 4x = 10x + 6.",
      },
    ],
  };

  function mountGamesArcade(host) {
    let diff = host.dataset.mode === "challenge" ? "challenge" : "regular";
    let game = "match";

    // Game 1 state: Twin Match
    let mCards = [];
    let mPicked = [];
    let mMatched = new Set();
    let mWrong = [];
    let mTries = 0;

    function initMatch() {
      const count = diff === "challenge" ? 6 : 4;
      const chosen = shuffle(MATCH_DECKS[diff]).slice(0, count);
      const flat = [];
      chosen.forEach((p, idx) => {
        flat.push({ id: `a${idx}`, pair: idx, text: p.a });
        flat.push({ id: `b${idx}`, pair: idx, text: p.b });
      });
      mCards = shuffle(flat);
      mPicked = [];
      mMatched = new Set();
      mWrong = [];
      mTries = 0;
    }

    // Game 2 state: Truth or Trap
    let tIdx = 0;
    let tScore = 0;
    let tStreak = 0;
    let tTested = [];
    let tResult = null;

    function initTruth() {
      tIdx = 0;
      tScore = 0;
      tStreak = 0;
      tTested = [];
      tResult = null;
    }

    // Game 3 state: Term Sorter
    let sIdx = 0;
    let sSelected = null;
    let sBins = { var: [], num: [] };
    let sRemaining = [];
    let sFeedback = null;
    let sSolved = false;

    function initSorter(idx = 0) {
      const rounds = SORTER_ROUNDS[diff];
      sIdx = idx % rounds.length;
      sSelected = null;
      sBins = { var: [], num: [] };
      sRemaining = rounds[sIdx].tiles.map((t, i) => ({ ...t, id: i }));
      sFeedback = null;
      sSolved = false;
    }

    // Game 4 state: Build-a-Twin
    let bIdx = 0;
    let bPicked = new Set();
    let bFeedback = null;

    function initTwin(idx = 0) {
      const rounds = TWIN_ROUNDS[diff];
      bIdx = idx % rounds.length;
      bPicked = new Set();
      bFeedback = null;
    }

    initMatch();
    initTruth();
    initSorter(0);
    initTwin(0);

    function renderGame() {
      if (game === "match") {
        const totalPairs = mCards.length / 2;
        const done = mMatched.size === totalPairs;
        const grid = mCards
          .map((c, idx) => {
            const isMatched = mMatched.has(c.pair);
            const isPicked = mPicked.includes(idx);
            const isWrong = mWrong.includes(idx);
            const cls = isMatched
              ? " is-matched"
              : isWrong
                ? " is-wrong"
                : isPicked
                  ? " is-picked"
                  : "";
            return `<button type="button" class="ep2-mcard${cls}" data-mcard="${idx}"${isMatched ? " disabled" : ""}>${esc(c.text)}</button>`;
          })
          .join("");
        return `<div class="ep2-game-stage">
          <div class="ep2-game-hud">
            <span>🃏 ${bi(`Matched: ${mMatched.size} / ${totalPairs}`, `Emparejados: ${mMatched.size} / ${totalPairs}`)} · ${bi(`Moves: ${mTries}`, `Intentos: ${mTries}`)}</span>
            <button type="button" class="ep2-btn ep2-btn--quiet" data-m-reset>${bi("New Shuffled Board", "Nuevo tablero")}</button>
          </div>
          <p class="ep2-sub">${bi("Tap two expressions that are equivalent to match them!", "¡Toca dos expresiones equivalentes para emparejarlas!")}</p>
          <div class="ep2-match-grid">${grid}</div>
          ${done ? `<div class="ep2-feedback ep2-feedback--ok">🎉 ${bi(`Awesome! You matched all ${totalPairs} equivalent pairs in ${mTries} moves!`, `¡Genial! Emparejaste los ${totalPairs} pares equivalentes en ${mTries} intentos.`)}</div>` : ""}
        </div>`;
      }

      if (game === "truth") {
        const rounds = TRUTH_ROUNDS[diff];
        const r = rounds[tIdx % rounds.length];
        const testsHtml = tTested
          .map(
            (x) =>
              `<span class="ep2-match-badge ${r.fa(x) === r.fb(x) ? "ep2-match-badge--ok" : "ep2-match-badge--no"}">x = ${x}: ${r.fa(x)} ${r.fa(x) === r.fb(x) ? "=" : "≠"} ${r.fb(x)}</span>`,
          )
          .join(" ");
        return `<div class="ep2-game-stage">
          <div class="ep2-game-hud">
            <span>🎯 ${bi(`Round ${(tIdx % rounds.length) + 1} of ${rounds.length}`, `Ronda ${(tIdx % rounds.length) + 1} de ${rounds.length}`)} · ${bi(`Score: ${tScore}`, `Puntos: ${tScore}`)} · 🔥 ${tStreak}</span>
            <button type="button" class="ep2-btn ep2-btn--quiet" data-t-next>${bi("Next Pair →", "Siguiente par →")}</button>
          </div>
          <p class="ep2-sub">${bi("Are these two expressions equivalent (Truth) or not equivalent (Trap)? Use the Test buttons if you want to check!", "¿Son equivalentes estas dos expresiones (Verdad) o no (Trampa)? ¡Usa los botones de prueba si quieres comprobar!")}</p>
          <div class="ep2-vs-row">
            <div class="ep2-vs-box">${esc(r.a)}</div>
            <div class="ep2-vs-mid">vs</div>
            <div class="ep2-vs-box">${esc(r.b)}</div>
          </div>
          <div class="ep2-row" style="margin-bottom:0.75rem">
            <button type="button" class="ep2-btn ep2-btn--quiet" data-t-test="2">🔍 ${bi("Test x = 2", "Probar x = 2")}</button>
            <button type="button" class="ep2-btn ep2-btn--quiet" data-t-test="3">🔍 ${bi("Test x = 3", "Probar x = 3")}</button>
            ${testsHtml}
          </div>
          <div class="ep2-row">
            <button type="button" class="ep2-btn ep2-btn--ok" data-t-guess="true"${tResult ? " disabled" : ""}>✓ ${bi("Equivalent (Truth)", "Equivalentes (Verdad)")}</button>
            <button type="button" class="ep2-btn ep2-btn--warn" data-t-guess="false"${tResult ? " disabled" : ""}>✗ ${bi("Not Equivalent (Trap)", "No equivalentes (Trampa)")}</button>
          </div>
          ${
            tResult
              ? `<div class="ep2-feedback ${tResult.ok ? "ep2-feedback--ok" : "ep2-feedback--no"}">
                  ${tResult.ok ? "✓ " : "✗ "}${bi(r.whyEn, r.whyEs)}
                </div>`
              : ""
          }
        </div>`;
      }

      if (game === "sorter") {
        const rounds = SORTER_ROUNDS[diff];
        const r = rounds[sIdx];
        const allSorted = sRemaining.length === 0;
        const poolHtml = sRemaining
          .map(
            (tile) =>
              `<button type="button" class="ep2-tile-btn${sSelected === tile.id ? " is-selected" : ""}" data-stile="${tile.id}">${esc(tile.t)}</button>`,
          )
          .join("");
        const varHtml = sBins.var
          .map((t) => `<span class="ep2-chip ep2-chip--var">${esc(t.t)}</span>`)
          .join("");
        const numHtml = sBins.num
          .map((t) => `<span class="ep2-chip ep2-chip--num">${esc(t.t)}</span>`)
          .join("");
        const combineHtml = allSorted
          ? `<div style="margin-top:0.85rem">
              <p style="font-weight:700;margin:0 0 0.5rem">${bi("Now combine each bin! Which simplified expression matches?", "¡Ahora combina cada grupo! ¿Qué expresión simplificada coincide?")}</p>
              <div class="ep2-row">
                ${r.choices.map((ch, i) => `<button type="button" class="ep2-pill" data-schoice="${i}">${esc(ch)}</button>`).join("")}
              </div>
            </div>`
          : "";
        return `<div class="ep2-game-stage">
          <div class="ep2-game-hud">
            <span>🧺 ${bi(`Puzzle ${sIdx + 1} of ${rounds.length}`, `Reto ${sIdx + 1} de ${rounds.length}`)}</span>
            <button type="button" class="ep2-btn ep2-btn--quiet" data-s-next>${bi("Next Expression →", "Siguiente expresión →")}</button>
          </div>
          <p class="ep2-sub">${bi("1) Tap a term tile, then tap the matching bin. 2) Combine like terms!", "1) Toca una ficha de término y luego el contenedor correcto. 2) ¡Combina términos semejantes!")}</p>
          <div class="ep2-expr-big">${esc(r.expr)}</div>
          <div class="ep2-row" style="min-height:48px">${poolHtml || `<span class="ep2-match-badge ep2-match-badge--ok">✓ ${bi("All terms sorted!", "¡Todos los términos clasificados!")}</span>`}</div>
          <div class="ep2-bins">
            <div class="ep2-bin">
              <h5>${bi("Variable Terms (x or n)", "Términos con variable (x o n)")}</h5>
              <div class="ep2-bin-chips">${varHtml}</div>
              ${!allSorted ? `<button type="button" class="ep2-btn ep2-btn--quiet" style="margin-top:0.5rem" data-sbin="var">+ ${bi("Put in Variable Bin", "Poner en Variable")}</button>` : ""}
            </div>
            <div class="ep2-bin">
              <h5>${bi("Plain Numbers (Constants)", "Números solos (Constantes)")}</h5>
              <div class="ep2-bin-chips">${numHtml}</div>
              ${!allSorted ? `<button type="button" class="ep2-btn ep2-btn--quiet" style="margin-top:0.5rem" data-sbin="num">+ ${bi("Put in Number Bin", "Poner en Números")}</button>` : ""}
            </div>
          </div>
          ${combineHtml}
          ${sFeedback ? `<div class="ep2-feedback ${sFeedback.ok ? "ep2-feedback--ok" : "ep2-feedback--no"}">${bi(sFeedback.en, sFeedback.es)}</div>` : ""}
        </div>`;
      }

      // Game 4: Build-a-Twin
      const rounds = TWIN_ROUNDS[diff];
      const r = rounds[bIdx];
      const optsHtml = r.opts
        .map(
          (o, i) =>
            `<button type="button" class="ep2-twin-opt${bPicked.has(i) ? " is-picked" : ""}" data-bopt="${i}">${esc(o.t)}</button>`,
        )
        .join("");
      return `<div class="ep2-game-stage">
        <div class="ep2-game-hud">
          <span>🏗️ ${bi(`Target ${bIdx + 1} of ${rounds.length}`, `Meta ${bIdx + 1} de ${rounds.length}`)}</span>
          <button type="button" class="ep2-btn ep2-btn--quiet" data-b-next>${bi("Next Target →", "Siguiente meta →")}</button>
        </div>
        <p class="ep2-sub">${bi("Pick the TWO expressions below that are BOTH equivalent to the target!", "¡Elige las DOS expresiones de abajo que son equivalentes a la meta!")}</p>
        <div style="text-align:center;margin:0.5rem 0"><span class="ep2-chip ep2-chip--result" style="font-size:1.35rem;padding:0.4rem 1rem">${bi("Target:", "Meta:")} ${esc(r.target)}</span></div>
        <div class="ep2-twin-grid">${optsHtml}</div>
        <div class="ep2-row">
          <button type="button" class="ep2-btn" data-b-check${bPicked.size !== 2 ? " disabled" : ""}>${bi("Check My 2 Twins", "Comprobar mis 2 gemelas")}</button>
        </div>
        ${bFeedback ? `<div class="ep2-feedback ${bFeedback.ok ? "ep2-feedback--ok" : "ep2-feedback--no"}">${bi(bFeedback.en, bFeedback.es)}</div>` : ""}
      </div>`;
    }

    function render() {
      const gameTabs = [
        { id: "match", en: "🃏 Twin Match", es: "🃏 Parejas gemelas" },
        { id: "truth", en: "🎯 Truth or Trap?", es: "🎯 ¿Verdad o trampa?" },
        { id: "sorter", en: "🧺 Term Sorter", es: "🧺 Clasificador" },
        { id: "twin", en: "🏗️ Build-a-Twin", es: "🏗️ Crea gemelas" },
      ]
        .map(
          (g) =>
            `<button type="button" class="ep2-pill${game === g.id ? " is-active" : ""}" data-game="${g.id}">${bi(g.en, g.es)}</button>`,
        )
        .join("");

      host.innerHTML = `<section class="ep2-card ep2-card--arcade" aria-label="Equivalent Expressions Games Arcade">
        <div class="ep2-arcade-top">
          <div>
            <span class="ep2-kicker ep2-kicker--amber">${bi("No Timer · Play & Learn", "Sin cronómetro · Juega y aprende")}</span>
            <h3 class="ep2-title">${bi("Games & Fun Activities", "Juegos y actividades divertidas")}</h3>
          </div>
          <div class="ep2-row" role="group" aria-label="Game difficulty">
            <button type="button" class="ep2-pill${diff === "regular" ? " is-active" : ""}" data-diff="regular">📘 ${bi("Regular", "Regular")}</button>
            <button type="button" class="ep2-pill${diff === "challenge" ? " is-active" : ""}" data-diff="challenge">🚀 ${bi("Challenge", "Reto")}</button>
          </div>
        </div>
        <div class="ep2-game-tabs" role="tablist" aria-label="Choose a game">${gameTabs}</div>
        ${renderGame()}
      </section>`;
    }

    host.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.diff) {
        diff = btn.dataset.diff;
        initMatch();
        initTruth();
        initSorter(0);
        initTwin(0);
        render();
        return;
      }
      if (btn.dataset.game) {
        game = btn.dataset.game;
        render();
        return;
      }
      // Game 1 handlers
      if (btn.dataset.mReset !== undefined) {
        initMatch();
        render();
        return;
      }
      if (btn.dataset.mcard !== undefined) {
        const idx = Number(btn.dataset.mcard);
        if (mWrong.length) mWrong = [];
        if (mPicked.includes(idx) || mMatched.has(mCards[idx].pair)) return;
        mPicked.push(idx);
        if (mPicked.length === 2) {
          mTries++;
          const [a, b] = mPicked;
          if (mCards[a].pair === mCards[b].pair) {
            mMatched.add(mCards[a].pair);
            mPicked = [];
          } else {
            mWrong = [a, b];
            mPicked = [];
          }
        }
        render();
        return;
      }
      // Game 2 handlers
      if (btn.dataset.tTest) {
        const x = Number(btn.dataset.tTest);
        if (!tTested.includes(x)) tTested.push(x);
        render();
        return;
      }
      if (btn.dataset.tGuess) {
        const guess = btn.dataset.tGuess === "true";
        const r = TRUTH_ROUNDS[diff][tIdx % TRUTH_ROUNDS[diff].length];
        const ok = guess === r.equiv;
        if (ok) {
          tScore++;
          tStreak++;
        } else {
          tStreak = 0;
        }
        tResult = { ok };
        render();
        return;
      }
      if (btn.dataset.tNext !== undefined) {
        tIdx++;
        tTested = [];
        tResult = null;
        render();
        return;
      }
      // Game 3 handlers
      if (btn.dataset.sNext !== undefined) {
        initSorter(sIdx + 1);
        render();
        return;
      }
      if (btn.dataset.stile !== undefined) {
        sSelected = Number(btn.dataset.stile);
        sFeedback = null;
        render();
        return;
      }
      if (btn.dataset.sbin) {
        const bin = btn.dataset.sbin;
        if (sSelected === null && sRemaining.length) sSelected = sRemaining[0].id;
        const tile = sRemaining.find((t) => t.id === sSelected);
        if (!tile) return;
        if (tile.bin === bin) {
          sBins[bin].push(tile);
          sRemaining = sRemaining.filter((t) => t.id !== tile.id);
          sSelected = sRemaining.length ? sRemaining[0].id : null;
          sFeedback = null;
        } else {
          sFeedback = {
            ok: false,
            en: `${tile.t} belongs in the other bin! Variable terms have a letter; plain numbers have no letter.`,
            es: `¡${tile.t} va en el otro contenedor! Los términos con variable tienen letra; los números solos no tienen letra.`,
          };
        }
        render();
        return;
      }
      if (btn.dataset.schoice !== undefined) {
        const pick = Number(btn.dataset.schoice);
        const r = SORTER_ROUNDS[diff][sIdx];
        if (pick === r.ans) {
          sSolved = true;
          sFeedback = {
            ok: true,
            en: `Nice! ${r.expr} simplifies to ${r.choices[r.ans]}.`,
            es: `¡Bien hecho! ${r.expr} se simplifica a ${r.choices[r.ans]}.`,
          };
        } else {
          sFeedback = {
            ok: false,
            en: "Not quite — add or subtract the coefficients in each bin separately, and keep the variable term and plain number separate.",
            es: "Todavía no — suma o resta los coeficientes de cada contenedor por separado, y mantén aparte la variable y el número solo.",
          };
        }
        render();
        return;
      }
      // Game 4 handlers
      if (btn.dataset.bNext !== undefined) {
        initTwin(bIdx + 1);
        render();
        return;
      }
      if (btn.dataset.bopt !== undefined) {
        const i = Number(btn.dataset.bopt);
        if (bPicked.has(i)) bPicked.delete(i);
        else if (bPicked.size < 2) bPicked.add(i);
        bFeedback = null;
        render();
        return;
      }
      if (btn.dataset.bCheck !== undefined) {
        const r = TWIN_ROUNDS[diff][bIdx];
        const allOk = [...bPicked].every((i) => r.opts[i].ok) && bPicked.size === 2;
        if (allOk) {
          bFeedback = { ok: true, en: `Both match! ${r.whyEn}`, es: `¡Ambas coinciden! ${r.whyEs}` };
        } else {
          bFeedback = {
            ok: false,
            en: "One or both picks are not equivalent to the target. Try distributing or combining like terms on each choice!",
            es: "Una o ambas opciones no son equivalentes a la meta. ¡Intenta distribuir o combinar términos semejantes en cada opción!",
          };
        }
        render();
      }
    });

    render();
  }

  function boot() {
    const sb = document.querySelector('[data-ep2="sandbox"]');
    if (sb) mountSandbox(sb);
    const tc = document.querySelector('[data-ep2="teach"]');
    if (tc) mountTeachDeck(tc);
    const gm = document.querySelector('[data-ep2="games"]');
    if (gm) mountGamesArcade(gm);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
