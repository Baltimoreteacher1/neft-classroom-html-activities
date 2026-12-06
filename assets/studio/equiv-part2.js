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
   * 0. TAB 1 VISUAL LIKE TERMS GUIDE (Simple, Visual, Kid-Friendly)
   * ========================================================================= */
  const LT_EXAMPLES = [
    {
      label: "3x + 2 + 2x + 4",
      xStart: 3,
      xAdd: 2,
      xSub: 0,
      numStart: 2,
      numAdd: 4,
      xExplainEn: "3 x-tiles + 2 more x-tiles = 5x",
      xExplainEs: "3 fichas de x + 2 fichas de x = 5x",
      nExplainEn: "2 ones + 4 more ones = 6",
      nExplainEs: "2 unidades + 4 unidades = 6",
      result: "5x + 6",
      tipEn:
        "Count blue x-tiles together, then count yellow number tiles together. Keep them separate!",
      tipEs:
        "Cuenta las fichas azules de x juntas y luego las amarillas de números juntas. ¡Mantenlas separadas!",
    },
    {
      label: "4x + x + 3",
      xStart: 4,
      xAdd: 1,
      xSub: 0,
      numStart: 3,
      numAdd: 0,
      xExplainEn: "A plain x means 1x! So 4x + 1x = 5x",
      xExplainEs: "¡Una x sola significa 1x! Así que 4x + 1x = 5x",
      nExplainEn: "3 plain ones stay + 3",
      nExplainEs: "3 unidades solas quedan + 3",
      result: "5x + 3",
      tipEn: "Whenever you see a letter by itself (x), it counts as 1x.",
      tipEs: "Cuando veas una letra sola (x), cuenta como 1x.",
    },
    {
      label: "5x − 2x + 4",
      xStart: 5,
      xAdd: 0,
      xSub: 2,
      numStart: 4,
      numAdd: 0,
      xExplainEn: "Start with 5 x-tiles, take away 2 → 3x left",
      xExplainEs: "Empieza con 5 fichas de x, quita 2 → quedan 3x",
      nExplainEn: "4 plain ones stay + 4",
      nExplainEs: "4 unidades solas quedan + 4",
      result: "3x + 4",
      tipEn: "Minus means take away! Cross out 2 of the x-tiles.",
      tipEs: "¡Menos significa quitar! Tacha 2 fichas de x.",
    },
  ];

  function mountLikeTermsGuide(host) {
    let idx = 0;
    // The guide opens with problem 1. Problems 2 and 3 open straight onto the problem; the guide stays one tap away.
    let open = (window.StudioRT?.api?.state?.idx?.[1] ?? 0) === 0;

    function render() {
      if (!open) {
        host.innerHTML = `<button type="button" class="ep2-lt-reopen" data-lt-open>${bi("Show the picture guide", "Mostrar la guía visual")}</button>`;
        return;
      }
      const ex = LT_EXAMPLES[idx];
      const btns = LT_EXAMPLES.map(
        (item, i) =>
          `<button type="button" class="ep2-pill${i === idx ? " is-active" : ""}" data-lt="${i}">${esc(item.label)}</button>`,
      ).join("");

      const xTiles = [];
      for (let i = 0; i < ex.xStart; i++) {
        const gone = ex.xSub > 0 && i >= ex.xStart - ex.xSub;
        xTiles.push(`<span class="ep2-tile-x${gone ? " ep2-tile-x--gone" : ""}">x</span>`);
      }
      for (let i = 0; i < ex.xAdd; i++) xTiles.push('<span class="ep2-tile-x">x</span>');

      const nTiles = [];
      for (let i = 0; i < ex.numStart + ex.numAdd; i++)
        nTiles.push('<span class="ep2-tile-1">1</span>');

      host.innerHTML = `<section class="ep2-card" aria-label="Visual Guide to Combining Like Terms">
        <span class="ep2-kicker">${bi("Picture Guide · Simple Rules", "Guía visual · Reglas simples")}</span>
        <h3 class="ep2-title">${bi("Combining Like Terms = Put Matching Teams Together!", "Combinar términos semejantes = ¡Junta los que son del mismo equipo!")}</h3>
        <p class="ep2-sub">${bi("Think of x-tiles like apples and plain numbers like bananas. Count matching things together — never mix different teams!", "Piensa en las fichas de x como manzanas y los números solos como plátanos. ¡Cuenta juntos solo los que son iguales!")}</p>

        <div class="ep2-lt-strip">
          <div class="ep2-lt-card ep2-lt-card--yes">
            <span class="ep2-lt-tag">✓ ${bi("Can Combine", "Sí se combinan")}</span>
            <div style="font-size:1.1rem;font-weight:800"><span class="ep2-chip ep2-chip--var">4x</span> + <span class="ep2-chip ep2-chip--var">2x</span> = <strong>6x</strong></div>
            <p class="ep2-step-note">${bi("Both have x!", "¡Ambos tienen x!")}</p>
          </div>
          <div class="ep2-lt-card ep2-lt-card--yes">
            <span class="ep2-lt-tag">✓ ${bi("Can Combine", "Sí se combinan")}</span>
            <div style="font-size:1.1rem;font-weight:800"><span class="ep2-chip ep2-chip--num">3</span> + <span class="ep2-chip ep2-chip--num">5</span> = <strong>8</strong></div>
            <p class="ep2-step-note">${bi("Both are plain numbers!", "¡Ambos son números solos!")}</p>
          </div>
          <div class="ep2-lt-card ep2-lt-card--no">
            <span class="ep2-lt-tag">✗ ${bi("Keep Apart", "Quedan aparte")}</span>
            <div style="font-size:1.1rem;font-weight:800"><span class="ep2-chip ep2-chip--var">4x</span> + <span class="ep2-chip ep2-chip--num">5</span></div>
            <p class="ep2-step-note">${bi("Cannot make 9x!", "¡No se vuelve 9x!")}</p>
          </div>
          <div class="ep2-lt-card ep2-lt-card--no">
            <span class="ep2-lt-tag">✗ ${bi("Keep Apart", "Quedan aparte")}</span>
            <div style="font-size:1.1rem;font-weight:800"><span class="ep2-chip ep2-chip--var">3x</span> + <span class="ep2-chip ep2-chip--y">2y</span></div>
            <p class="ep2-step-note">${bi("Different letters!", "¡Letras diferentes!")}</p>
          </div>
        </div>

        <div class="ep2-sandbox-stage">
          <div class="ep2-step-label">${bi("Tap an example to see the tiles:", "Toca un ejemplo para ver las fichas:")}</div>
          <div class="ep2-row" style="margin:0.4rem 0 0.7rem">${btns}</div>
          <div class="ep2-expr-big">${esc(ex.label)}</div>
          <div class="ep2-lt-row">
            <div class="ep2-lt-group">
              <div class="ep2-step-label">${bi("Blue Team: x-tiles", "Equipo azul: fichas de x")}</div>
              <div class="ep2-lt-tiles">${xTiles.join("")}</div>
              <p class="ep2-step-note" style="font-weight:700">${bi(ex.xExplainEn, ex.xExplainEs)}</p>
            </div>
            <div class="ep2-lt-group">
              <div class="ep2-step-label">${bi("Yellow Team: Plain Numbers", "Equipo amarillo: números solos")}</div>
              <div class="ep2-lt-tiles">${nTiles.join("")}</div>
              <p class="ep2-step-note" style="font-weight:700">${bi(ex.nExplainEn, ex.nExplainEs)}</p>
            </div>
          </div>
          <div class="ep2-row" style="margin-top:0.5rem">
            <span class="ep2-chip ep2-chip--result" style="font-size:1.2rem">${esc(ex.label)} = ${esc(ex.result)}</span>
            <span class="ep2-step-note" style="margin:0">${bi(ex.tipEn, ex.tipEs)}</span>
          </div>
        </div>
      </section>`;
    }

    host.addEventListener("click", (e) => {
      if (e.target.closest("[data-lt-open]")) {
        open = true;
        render();
        return;
      }
      const btn = e.target.closest("[data-lt]");
      if (!btn) return;
      idx = Number(btn.dataset.lt);
      render();
    });

    window.StudioBus?.on?.("item", ({ tab, index }) => {
      if (tab !== 1) return;
      open = index === 0;
      render();
    });

    render();
  }

  /* =========================================================================
   * 1. TAB 2 VISUAL DISTRIBUTIVE PROPERTY: Draw Arrows → Multiply → Complete
   * ========================================================================= */
  const DIST_PRESETS = [
    { label: "3(x + 4)", out: "3", t1: "x", t2: "4", m1: "3 × x", m2: "3 × 4", p1: "3x", p2: "12" },
    { label: "2(x + 5)", out: "2", t1: "x", t2: "5", m1: "2 × x", m2: "2 × 5", p1: "2x", p2: "10" },
    {
      label: "4(2n + 1)",
      out: "4",
      t1: "2n",
      t2: "1",
      m1: "4 × 2n",
      m2: "4 × 1",
      p1: "8n",
      p2: "4",
    },
    { label: "5(y + 3)", out: "5", t1: "y", t2: "3", m1: "5 × y", m2: "5 × 3", p1: "5y", p2: "15" },
  ];

  function distSvg(p, showArrows) {
    const arrows = showArrows
      ? `<path d="M 52 44 Q 82 6 116 42" fill="none" stroke="#d97706" stroke-width="3.2" marker-end="url(#ep2-arr)"/>
         <path d="M 58 44 Q 130 2 198 42" fill="none" stroke="#0d9488" stroke-width="3.2" marker-end="url(#ep2-arr2)"/>`
      : "";
    return `<svg viewBox="0 0 260 96" width="260" height="96" role="img" aria-label="${esc(p.out)} multiplies ${esc(p.t1)} and ${esc(p.t2)}" style="background:#ffffff;border-radius:12px;border:1px solid #cbd5e1;display:block;max-width:100%;height:auto">
      <defs>
        <marker id="ep2-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#d97706"/></marker>
        <marker id="ep2-arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#0d9488"/></marker>
      </defs>
      ${arrows}
      <rect x="28" y="46" width="44" height="36" rx="9" fill="#fef3c7" stroke="#f59e0b" stroke-width="2.2"/>
      <text x="50" y="70" text-anchor="middle" font-size="20" font-weight="800" fill="#92400e">${esc(p.out)}</text>
      <text x="86" y="71" text-anchor="middle" font-size="26" font-weight="700" fill="#334155">(</text>
      <rect x="98" y="46" width="46" height="36" rx="9" fill="#dbeafe" stroke="#3b82f6" stroke-width="2.2"/>
      <text x="121" y="70" text-anchor="middle" font-size="20" font-weight="800" fill="#1e3a8a">${esc(p.t1)}</text>
      <text x="160" y="70" text-anchor="middle" font-size="20" font-weight="800" fill="#334155">+</text>
      <rect x="176" y="46" width="44" height="36" rx="9" fill="#ccfbf1" stroke="#14b8a6" stroke-width="2.2"/>
      <text x="198" y="70" text-anchor="middle" font-size="20" font-weight="800" fill="#115e59">${esc(p.t2)}</text>
      <text x="234" y="71" text-anchor="middle" font-size="26" font-weight="700" fill="#334155">)</text>
    </svg>`;
  }

  function mountSandbox(host) {
    let presetIdx = 0;
    let step = 1;

    function render() {
      const p = DIST_PRESETS[presetIdx];
      const presetsHtml = DIST_PRESETS.map(
        (pr, i) =>
          `<button type="button" class="ep2-pill${i === presetIdx ? " is-active" : ""}" data-preset="${i}">${esc(pr.label)}</button>`,
      ).join("");

      host.innerHTML = `<section class="ep2-card" aria-label="Distributive Property: Draw Arrows, Multiply, Complete">
        <span class="ep2-kicker">${bi("Picture Guide · 3 Easy Steps", "Guía visual · 3 pasos fáciles")}</span>
        <h3 class="ep2-title">${bi("Distributive Property: Draw Arrows → Multiply → Complete!", "Propiedad distributiva: Dibuja flechas → Multiplica → ¡Completa!")}</h3>
        <p class="ep2-sub">${bi("Pick an expression, then tap each step to see the outside number multiply BOTH terms inside.", "Elige una expresión y toca cada paso para ver el número de afuera multiplicar AMBOS términos de adentro.")}</p>
        <div class="ep2-row" role="group" aria-label="Example expressions">${presetsHtml}</div>
        <div class="ep2-sandbox-stage">
          <div style="margin:0.25rem 0 0.85rem">${distSvg(p, step >= 1)}</div>
          <ol class="ep2-step-list">
            ${
              step >= 1
                ? `<li class="ep2-step-item">
                    <div class="ep2-step-label">${bi("Step 1 · Draw Arrows", "Paso 1 · Dibuja las flechas")}</div>
                    <p class="ep2-step-note" style="margin:0;font-weight:700">${bi(`Draw an arrow from ${p.out} to ${p.t1}, and a second arrow from ${p.out} to ${p.t2}.`, `Dibuja una flecha de ${p.out} a ${p.t1}, y otra flecha de ${p.out} a ${p.t2}.`)}</p>
                  </li>`
                : ""
            }
            ${
              step >= 2
                ? `<li class="ep2-step-item">
                    <div class="ep2-step-label">${bi("Step 2 · Multiply Each Arrow", "Paso 2 · Multiplica cada flecha")}</div>
                    <div class="ep2-step-math">
                      <span class="ep2-chip ep2-chip--var">${esc(p.m1)}</span>
                      <span>+</span>
                      <span class="ep2-chip ep2-chip--y">${esc(p.m2)}</span>
                    </div>
                  </li>`
                : ""
            }
            ${
              step >= 3
                ? `<li class="ep2-step-item ep2-step-item--done">
                    <div class="ep2-step-label">${bi("Step 3 · Complete!", "Paso 3 · ¡Completa!")}</div>
                    <div class="ep2-step-math"><span class="ep2-chip ep2-chip--result">${esc(p.label)} = ${esc(p.p1)} + ${esc(p.p2)}</span></div>
                    <p class="ep2-step-note">${bi(`Don't forget the second arrow: ${p.out} × ${p.t2} = ${p.p2} (not ${p.t2})!`, `No olvides la segunda flecha: ${p.out} × ${p.t2} = ${p.p2} (¡no ${p.t2}!).`)}</p>
                  </li>`
                : ""
            }
          </ol>
          <div class="ep2-row" style="margin-top:0.85rem">
            <button type="button" class="ep2-btn" data-action="next"${step >= 3 ? " disabled" : ""}>${bi(step === 0 ? "1. Draw Arrows →" : step === 1 ? "2. Multiply →" : step === 2 ? "3. Complete! →" : "All Steps Shown ✓", step === 0 ? "1. Dibujar flechas →" : step === 1 ? "2. Multiplicar →" : step === 2 ? "3. ¡Completar! →" : "Todos los pasos ✓")}</button>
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
        step = 1;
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
   * 2. TAB 3 LEARN TOGETHER: Equivalent Algebraic Expressions (How To + Practice)
   * ========================================================================= */
  const WALK_EXAMPLES = [
    {
      titleEn: "Example 1 · 3(x + 4) & 3x + 12",
      titleEs: "Ejemplo 1 · 3(x + 4) y 3x + 12",
      qEn: "Are 3(x + 4) and 3x + 12 equivalent?",
      qEs: "¿Son equivalentes 3(x + 4) y 3x + 12?",
      steps: [
        {
          en: "Distribute 3(x + 4): draw arrows → 3 × x = 3x and 3 × 4 = 12 → 3x + 12.",
          es: "Distribuye 3(x + 4): dibuja flechas → 3 × x = 3x y 3 × 4 = 12 → 3x + 12.",
        },
        { en: "Compare: 3x + 12 matches 3x + 12!", es: "Compara: ¡3x + 12 coincide con 3x + 12!" },
        {
          en: "YES — Equivalent! (Check x = 2: both equal 18.)",
          es: "¡SÍ, son equivalentes! (Con x = 2, ambas dan 18.)",
        },
      ],
    },
    {
      titleEn: "Example 2 · 2(x + 4) + 3x & 5x + 8",
      titleEs: "Ejemplo 2 · 2(x + 4) + 3x y 5x + 8",
      qEn: "Are 2(x + 4) + 3x and 5x + 8 equivalent?",
      qEs: "¿Son equivalentes 2(x + 4) + 3x y 5x + 8?",
      steps: [
        {
          en: "Step 1 (Distribute): 2(x + 4) = 2x + 8. Now we have 2x + 8 + 3x.",
          es: "Paso 1 (Distribuye): 2(x + 4) = 2x + 8. Ahora tenemos 2x + 8 + 3x.",
        },
        {
          en: "Step 2 (Combine Like Terms): 2x + 3x = 5x, keep + 8 → 5x + 8.",
          es: "Paso 2 (Combina semejantes): 2x + 3x = 5x, conserva + 8 → 5x + 8.",
        },
        {
          en: "YES — Equivalent! Both simplify to 5x + 8.",
          es: "¡SÍ, son equivalentes! Ambas se simplifican a 5x + 8.",
        },
      ],
    },
    {
      titleEn: "Example 3 · 4(x + 2) & 4x + 2",
      titleEs: "Ejemplo 3 · 4(x + 2) y 4x + 2",
      qEn: "Are 4(x + 2) and 4x + 2 equivalent?",
      qEs: "¿Son equivalentes 4(x + 2) y 4x + 2?",
      steps: [
        {
          en: "Distribute 4(x + 2): 4 × x = 4x and 4 × 2 = 8 → 4x + 8.",
          es: "Distribuye 4(x + 2): 4 × x = 4x y 4 × 2 = 8 → 4x + 8.",
        },
        {
          en: "Compare: 4x + 8 is NOT the same as 4x + 2.",
          es: "Compara: 4x + 8 NO es igual a 4x + 2.",
        },
        {
          en: "NO — Not Equivalent! (At x = 2: 16 ≠ 10.)",
          es: "¡NO son equivalentes! (Con x = 2: 16 ≠ 10.)",
        },
      ],
    },
    {
      titleEn: "Example 4 · 2x + 3 & 5x",
      titleEs: "Ejemplo 4 · 2x + 3 y 5x",
      qEn: "Are 2x + 3 and 5x equivalent?",
      qEs: "¿Son equivalentes 2x + 3 y 5x?",
      steps: [
        {
          en: "2x and 3 are NOT like terms, so 2x + 3 cannot become 5x.",
          es: "2x y 3 NO son términos semejantes, así que 2x + 3 no puede volverse 5x.",
        },
        {
          en: "Test x = 2: 2(2) + 3 = 7, while 5(2) = 10.",
          es: "Prueba x = 2: 2(2) + 3 = 7, mientras que 5(2) = 10.",
        },
        {
          en: "NO — Not Equivalent! Different values at x = 2.",
          es: "¡NO son equivalentes! Dan valores distintos en x = 2.",
        },
      ],
    },
  ];

  const TESTER_PAIRS = [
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
    {
      label: "3(x + 2) vs 3x + 6",
      aLabel: "3(x + 2)",
      bLabel: "3x + 6",
      evalA: (x) => 3 * (x + 2),
      evalB: (x) => 3 * x + 6,
      showA: (x) => `3(${x} + 2) = 3(${x + 2}) = ${3 * (x + 2)}`,
      showB: (x) => `3(${x}) + 6 = ${3 * x} + 6 = ${3 * x + 6}`,
      equiv: true,
    },
    {
      label: "4(x + 2) vs 4x + 2",
      aLabel: "4(x + 2)",
      bLabel: "4x + 2",
      evalA: (x) => 4 * (x + 2),
      evalB: (x) => 4 * x + 2,
      showA: (x) => `4(${x} + 2) = 4(${x + 2}) = ${4 * (x + 2)}`,
      showB: (x) => `4(${x}) + 2 = ${4 * x} + 2 = ${4 * x + 2}`,
      equiv: false,
    },
    {
      label: "2x + 3 vs 5x",
      aLabel: "2x + 3",
      bLabel: "5x",
      evalA: (x) => 2 * x + 3,
      evalB: (x) => 5 * x,
      showA: (x) => `2(${x}) + 3 = ${2 * x} + 3 = ${2 * x + 3}`,
      showB: (x) => `5(${x}) = ${5 * x}`,
      equiv: false,
    },
  ];

  function mountTeachDeck(host) {
    let card = 0;
    let exIdx = 0;
    let exStep = 0;
    let pairIdx = 0;
    let xVal = 2;

    const cardTitles = [
      { en: "1. How to Tell", es: "1. Cómo saberlo" },
      { en: "2. Walk Through Together", es: "2. Hagámoslo juntos" },
      { en: "3. Live Plug-In Tester", es: "3. Probador en vivo" },
    ];

    function renderCardBody() {
      if (card === 0) {
        const balanceSvg = `<svg viewBox="0 0 340 92" width="340" height="92" role="img" aria-label="Level balance showing 2(x + 3) equals 2x + 6" style="background:#ffffff;border-radius:12px;border:1px solid #cbd5e1;display:block;max-width:100%;height:auto;margin:0.55rem 0 0.75rem">
          <line x1="65" y1="54" x2="275" y2="54" stroke="#1e3a8a" stroke-width="4" stroke-linecap="round"/>
          <polygon points="170,56 156,82 184,82" fill="#2563eb"/>
          <rect x="26" y="16" width="110" height="34" rx="9" fill="#dbeafe" stroke="#3b82f6" stroke-width="2"/>
          <text x="81" y="38" text-anchor="middle" font-size="17" font-weight="800" fill="#1e3a8a">2(x + 3)</text>
          <text x="170" y="39" text-anchor="middle" font-size="22" font-weight="900" fill="#16a34a">=</text>
          <rect x="204" y="16" width="110" height="34" rx="9" fill="#dcfce7" stroke="#22c55e" stroke-width="2"/>
          <text x="259" y="38" text-anchor="middle" font-size="17" font-weight="800" fill="#166534">2x + 6</text>
          <text x="81" y="76" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">x = 2 → 10</text>
          <text x="259" y="76" text-anchor="middle" font-size="12" font-weight="700" fill="#475569">x = 2 → 10</text>
        </svg>`;
        return `<div class="ep2-deck-card">
          <h4>${bi("Equivalent Expressions = Always Equal!", "Expresiones equivalentes = ¡Siempre iguales!")}</h4>
          <p class="ep2-sub" style="margin-bottom:0.4rem">${bi("Two expressions are equivalent when they always give the exact same value for any number you plug in for x.", "Dos expresiones son equivalentes cuando siempre dan exactamente el mismo valor para cualquier número que pongas en x.")}</p>
          ${balanceSvg}
          <div class="ep2-rule-grid">
            <div class="ep2-rule-box">
              <p><span class="ep2-rule-num">1</span><strong>${bi("Simplify Both", "Simplifica ambas")}</strong></p>
              <p class="ep2-step-note">${bi("Draw arrows + combine like terms. Same expression → Equivalent ✓", "Dibuja flechas + combina términos semejantes. Misma expresión → Equivalentes ✓")}</p>
            </div>
            <div class="ep2-rule-box">
              <p><span class="ep2-rule-num">2</span><strong>${bi("Plug In 2 Numbers", "Prueba 2 números")}</strong></p>
              <p class="ep2-step-note">${bi("Test x = 2 and x = 3. Different even once → Not Equivalent ✗", "Prueba x = 2 y x = 3. Distintas una sola vez → No equivalentes ✗")}</p>
            </div>
          </div>
        </div>`;
      }
      if (card === 1) {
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
          <ol class="ep2-step-list">${shownSteps || `<li class="ep2-step-item"><p class="ep2-step-note" style="margin:0">${bi("Ask the class: How can we test if these two expressions are equivalent? Then click Next Step!", "Pregunta a la clase: ¿Cómo podemos comprobar si estas dos expresiones son equivalentes? Luego toca Siguiente paso.")}</p></li>`}</ol>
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
                    ? `Both equal ${valA} at x = ${xVal} — Equivalent!`
                    : `Equal at x = ${xVal} — slide x to 2 or 3 to check for a trap!`,
                  pair.equiv
                    ? `¡Ambas valen ${valA} en x = ${xVal} — Equivalentes!`
                    : `Iguales en x = ${xVal} — ¡desliza x a 2 o 3 para detectar la trampa!`,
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
        <span class="ep2-kicker">${bi("Learn Together · Equivalent Expressions", "Aprendamos juntos · Expresiones equivalentes")}</span>
        <h3 class="ep2-title">${bi("How to Identify Equivalent Algebraic Expressions", "Cómo identificar expresiones algebraicas equivalentes")}</h3>
        <p class="ep2-sub">${bi("Go through these 3 quick cards together, then practice equivalent algebraic expressions below.", "Recorran estas 3 tarjetas rápidas juntos y luego practiquen expresiones algebraicas equivalentes abajo.")}</p>
        <div class="ep2-deck-nav" role="tablist" aria-label="Lesson walkthrough cards">${navBtns}</div>
        ${renderCardBody()}
        <div class="ep2-row" style="margin-top:0.85rem;justify-content:space-between">
          <button type="button" class="ep2-btn ep2-btn--quiet" data-deck-move="-1"${card === 0 ? " disabled" : ""}>← ${bi("Previous Card", "Tarjeta anterior")}</button>
          <span class="ep2-step-note" style="margin:0;font-weight:700">${bi(`Card ${card + 1} of 3`, `Tarjeta ${card + 1} de 3`)}</span>
          <button type="button" class="ep2-btn" data-deck-move="1"${card === 2 ? " disabled" : ""}>${bi("Next Card", "Siguiente tarjeta")} →</button>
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
        card = Math.max(0, Math.min(2, card + Number(btn.dataset.deckMove)));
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
      {
        a: "3(x + 4)",
        b: "3x + 12",
        fa: (x) => 3 * (x + 4),
        fb: (x) => 3 * x + 12,
        equiv: true,
        whyEn: "3 · x = 3x and 3 · 4 = 12, so 3(x + 4) = 3x + 12.",
        whyEs: "3 · x = 3x y 3 · 4 = 12, así que 3(x + 4) = 3x + 12.",
      },
      {
        a: "4(x + 2)",
        b: "4x + 2",
        fa: (x) => 4 * (x + 2),
        fb: (x) => 4 * x + 2,
        equiv: false,
        whyEn: "Trap! 4 must multiply 2 as well: 4(x + 2) = 4x + 8, not 4x + 2.",
        whyEs: "¡Trampa! El 4 también multiplica al 2: 4(x + 2) = 4x + 8, no 4x + 2.",
      },
      {
        a: "5x + 2x + 3",
        b: "7x + 3",
        fa: (x) => 5 * x + 2 * x + 3,
        fb: (x) => 7 * x + 3,
        equiv: true,
        whyEn: "Combine like terms: 5x + 2x = 7x, and keep + 3.",
        whyEs: "Combina términos semejantes: 5x + 2x = 7x, y conserva + 3.",
      },
      {
        a: "2x + 3",
        b: "5x",
        fa: (x) => 2 * x + 3,
        fb: (x) => 5 * x,
        equiv: false,
        whyEn: "Trap! 2x and 3 are NOT like terms. At x = 2, 2(2) + 3 = 7 but 5(2) = 10.",
        whyEs:
          "¡Trampa! 2x y 3 NO son términos semejantes. Con x = 2, 2(2) + 3 = 7 pero 5(2) = 10.",
      },
      {
        a: "2(x + 5) + x",
        b: "3x + 10",
        fa: (x) => 2 * (x + 5) + x,
        fb: (x) => 3 * x + 10,
        equiv: true,
        whyEn: "Distribute: 2x + 10 + x, then combine: 2x + x = 3x → 3x + 10.",
        whyEs: "Distribuye: 2x + 10 + x, luego combina: 2x + x = 3x → 3x + 10.",
      },
      {
        a: "6x + 3",
        b: "9x",
        fa: (x) => 6 * x + 3,
        fb: (x) => 9 * x,
        equiv: false,
        whyEn: "Trap! You cannot add a plain number 3 to 6x.",
        whyEs: "¡Trampa! No puedes sumar el número solo 3 con 6x.",
      },
    ],
    challenge: [
      {
        a: "2(3x + 4) + 5x",
        b: "11x + 8",
        fa: (x) => 2 * (3 * x + 4) + 5 * x,
        fb: (x) => 11 * x + 8,
        equiv: true,
        whyEn: "Distribute to get 6x + 8 + 5x, then combine 6x + 5x = 11x → 11x + 8.",
        whyEs: "Distribuye para obtener 6x + 8 + 5x y combina 6x + 5x = 11x → 11x + 8.",
      },
      {
        a: "6x − 2",
        b: "2 − 6x",
        fa: (x) => 6 * x - 2,
        fb: (x) => 2 - 6 * x,
        equiv: false,
        whyEn: "Trap! Subtraction is NOT commutative. At x = 2: 10 vs −10.",
        whyEs: "¡Trampa! La resta NO es conmutativa. Con x = 2: 10 vs −10.",
      },
      {
        a: "3(x + 4) + 2(x + 1)",
        b: "5x + 14",
        fa: (x) => 3 * (x + 4) + 2 * (x + 1),
        fb: (x) => 5 * x + 14,
        equiv: true,
        whyEn: "3x + 12 + 2x + 2 = 5x + 14.",
        whyEs: "3x + 12 + 2x + 2 = 5x + 14.",
      },
      {
        a: "4(2x + 3) + 2x",
        b: "10x + 3",
        fa: (x) => 4 * (2 * x + 3) + 2 * x,
        fb: (x) => 10 * x + 3,
        equiv: false,
        whyEn: "Trap! 4 × 3 = 12, not 3. The true simplified form is 10x + 12.",
        whyEs: "¡Trampa! 4 × 3 = 12, no 3. La forma simplificada real es 10x + 12.",
      },
      {
        a: "12x + 18",
        b: "6(2x + 3)",
        fa: (x) => 12 * x + 18,
        fb: (x) => 6 * (2 * x + 3),
        equiv: true,
        whyEn: "Distribute 6: 6 · 2x = 12x and 6 · 3 = 18. Equivalent!",
        whyEs: "Distribuye el 6: 6 · 2x = 12x y 6 · 3 = 18. ¡Equivalentes!",
      },
      {
        a: "5(x + 2) + 3x",
        b: "8x + 2",
        fa: (x) => 5 * (x + 2) + 3 * x,
        fb: (x) => 8 * x + 2,
        equiv: false,
        whyEn: "Trap! 5(x + 2) = 5x + 10, so adding 3x gives 8x + 10, not 8x + 2.",
        whyEs: "¡Trampa! 5(x + 2) = 5x + 10, así que al sumar 3x da 8x + 10, no 8x + 2.",
      },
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
    let _sSolved = false;

    function initSorter(idx = 0) {
      const rounds = SORTER_ROUNDS[diff];
      sIdx = idx % rounds.length;
      sSelected = null;
      sBins = { var: [], num: [] };
      sRemaining = rounds[sIdx].tiles.map((t, i) => ({ ...t, id: i }));
      sFeedback = null;
      _sSolved = false;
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
          _sSolved = true;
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
          bFeedback = {
            ok: true,
            en: `Both match! ${r.whyEn}`,
            es: `¡Ambas coinciden! ${r.whyEs}`,
          };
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

  function wireAutoAdvance() {
    const bus = window.StudioBus;
    const api = window.StudioRT?.api;
    if (!bus?.on || !api) return;
    let pending = null;
    const cancel = () => {
      if (pending) {
        clearTimeout(pending);
        pending = null;
      }
    };
    bus.on("section", cancel);
    bus.on("reroll", cancel);
    bus.on("solved", ({ tab, itemId, redeem }) => {
      cancel();
      if (redeem || !tab || tab < 1 || tab > 5) return;
      const startIdx = api.state.idx[tab];
      const sec = api.sections?.[tab - 1];
      if (!sec) return;
      const isLast = startIdx >= sec.items.length - 1;
      pending = setTimeout(() => {
        pending = null;
        if (api.state.activeTab !== tab || api.state.idx[tab] !== startIdx) return;
        const stage = document.getElementById(`stage-${tab}`);
        if (!stage) return;
        // Only auto-advance if the item is still solved and next-btn is present (not waiting on a why-chip).
        const nextBtn = stage.querySelector(".next-btn");
        if (!nextBtn) return;
        const y = window.scrollY;
        if (!isLast) {
          api.state.idx[tab] += 1;
          api.render(tab);
          window.scrollTo(0, y);
        } else if (tab < 5) {
          api.selectTab(tab + 1);
          const nextPanel = document.getElementById(`panel-${tab + 1}`);
          nextPanel?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 950);
    });
  }

  function boot() {
    const lt = document.querySelector('[data-ep2="liketerms"]');
    if (lt) mountLikeTermsGuide(lt);
    const sb = document.querySelector('[data-ep2="sandbox"]');
    if (sb) mountSandbox(sb);
    const tc = document.querySelector('[data-ep2="teach"]');
    if (tc) mountTeachDeck(tc);
    const gm = document.querySelector('[data-ep2="games"]');
    if (gm) mountGamesArcade(gm);
    wireAutoAdvance();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
