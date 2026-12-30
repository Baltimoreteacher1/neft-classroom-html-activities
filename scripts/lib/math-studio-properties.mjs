// The Properties stage that opens lesson 6-6.
import { bi, stageHead } from "./math-studio-markup.mjs";

/** Simple, visual, clear reference stage for Algebraic Expression Properties (Lesson 6-6 Stage 1). */
export function propertiesStage(total) {
  const distSvg = `<svg class="ms-prop-svg" viewBox="0 0 320 96" width="320" height="96" role="img" aria-label="3 multiplies x and 3 multiplies 5 to make 3x + 15" style="background:#f8fafc">
    <defs><marker id="ms-dist-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#b45309"/></marker></defs>
    <path d="M 38 36 Q 58 8 82 34" fill="none" stroke="#b45309" stroke-width="2.5" marker-end="url(#ms-dist-arr)"/>
    <path d="M 42 36 Q 92 2 140 34" fill="none" stroke="#b45309" stroke-width="2.5" marker-end="url(#ms-dist-arr)"/>
    <rect x="20" y="40" width="32" height="32" rx="8" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>
    <text x="36" y="62" text-anchor="middle" font-size="18" font-weight="800" fill="#92400e">3</text>
    <text x="62" y="62" text-anchor="middle" font-size="22" font-weight="700" fill="#334155">(</text>
    <rect x="70" y="40" width="32" height="32" rx="8" fill="#dbeafe" stroke="#60a5fa" stroke-width="2"/>
    <text x="86" y="62" text-anchor="middle" font-size="18" font-weight="800" fill="#1e3a8a">x</text>
    <text x="114" y="62" text-anchor="middle" font-size="18" font-weight="800" fill="#334155">+</text>
    <rect x="126" y="40" width="32" height="32" rx="8" fill="#ccfbf1" stroke="#2dd4bf" stroke-width="2"/>
    <text x="142" y="62" text-anchor="middle" font-size="18" font-weight="800" fill="#115e59">5</text>
    <text x="168" y="62" text-anchor="middle" font-size="22" font-weight="700" fill="#334155">)</text>
    <text x="188" y="62" text-anchor="middle" font-size="20" font-weight="800" fill="#0f2744">=</text>
    <text x="255" y="62" text-anchor="middle" font-size="19" font-weight="800" fill="#0f2744">3x + 15</text>
    <text x="255" y="84" text-anchor="middle" font-size="12" font-weight="700" fill="#92400e">3·x + 3·5</text>
  </svg>`;

  return `<section class="ms-stage" id="properties" data-stage="properties" aria-labelledby="h-properties">
    ${stageHead(1, total, "properties", "Properties of Algebraic Expressions", "Propiedades de las expresiones algebraicas", "Three core properties let you rewrite an algebraic expression without changing its value.", "Tres propiedades clave te permiten reescribir una expresión algebraica sin cambiar su valor.")}
    <div class="ms-prop-grid">
      <article class="ms-prop-card">
        <div class="ms-prop-head">
          <h3>${bi("Commutative Property", "Propiedad conmutativa")}</h3>
          <span class="ms-prop-badge">${bi("Flip the order", "Cambia el orden")}</span>
        </div>
        <p class="ms-prop-def">${bi("You can flip the order when you add or multiply — the value stays the same.", "Puedes cambiar el orden al sumar o multiplicar — el valor queda igual.")}</p>
        <div class="ms-prop-visual">
          <div class="ms-prop-row"><span class="ms-prop-row-label">${bi("Add", "Suma")}</span><span class="ms-prop-chip ms-prop-chip--a">x</span><span>+</span><span class="ms-prop-chip ms-prop-chip--b">4</span><span class="ms-prop-arrow" aria-hidden="true">=</span><span class="ms-prop-chip ms-prop-chip--b">4</span><span>+</span><span class="ms-prop-chip ms-prop-chip--a">x</span></div>
          <div class="ms-prop-row"><span class="ms-prop-row-label">${bi("Multiply", "Multiplica")}</span><span class="ms-prop-chip ms-prop-chip--a">2</span><span>·</span><span class="ms-prop-chip ms-prop-chip--b">x</span><span class="ms-prop-arrow" aria-hidden="true">=</span><span class="ms-prop-chip ms-prop-chip--b">x</span><span>·</span><span class="ms-prop-chip ms-prop-chip--a">2</span></div>
        </div>
        <p class="ms-prop-watch"><strong>${bi("Remember:", "Recuerda:")}</strong> ${bi("Works for + and × only (not − or ÷).", "Funciona solo para + y × (no − ni ÷).")}</p>
      </article>

      <article class="ms-prop-card ms-prop-card--assoc">
        <div class="ms-prop-head">
          <h3>${bi("Associative Property", "Propiedad asociativa")}</h3>
          <span class="ms-prop-badge">${bi("Shift the grouping", "Cambia la agrupación")}</span>
        </div>
        <p class="ms-prop-def">${bi("Changing which terms are grouped in parentheses (while keeping the same order) does not change the value.", "Cambiar qué términos se agrupan entre paréntesis (manteniendo el mismo orden) no cambia el valor.")}</p>
        <div class="ms-prop-visual">
          <div class="ms-prop-row"><span class="ms-prop-row-label">${bi("Addition", "Suma")}</span><span class="ms-prop-group">(2 + 4n)</span><span>+ 7</span><span>=</span><span>2 +</span><span class="ms-prop-group">(4n + 7)</span></div>
          <div class="ms-prop-row"><span class="ms-prop-row-label">${bi("Multiplication", "Multiplicación")}</span><span class="ms-prop-group">(3 · 2)</span><span>· x</span><span>=</span><span>3 ·</span><span class="ms-prop-group">(2 · x)</span></div>
        </div>
        <p class="ms-prop-watch"><strong>${bi("Key clue:", "Pista clave:")}</strong> ${bi("The terms stay in the exact same left-to-right order — only the parentheses move.", "Los términos quedan en el mismo orden de izquierda a derecha; solo se mueven los paréntesis.")}</p>
      </article>

      <article class="ms-prop-card ms-prop-card--dist">
        <div class="ms-prop-head">
          <h3>${bi("Distributive Property", "Propiedad distributiva")}</h3>
          <span class="ms-prop-badge">${bi("Multiply every term inside", "Multiplica cada término adentro")}</span>
        </div>
        <p class="ms-prop-def">${bi("Multiply the outside number by every term inside the parentheses.", "Multiplica el número de afuera por cada término adentro del paréntesis.")}</p>
        <div class="ms-prop-visual">
          ${distSvg}
          <div class="ms-prop-row"><span class="ms-prop-row-label">${bi("Another example", "Otro ejemplo")}</span><span class="ms-prop-chip ms-prop-chip--c">4</span><span>(2n + 1)</span><span>=</span><span>4·2n + 4·1</span><span>=</span><strong>8n + 4</strong></div>
        </div>
        <p class="ms-prop-watch"><strong>${bi("Watch out:", "Cuidado:")}</strong> ${bi("Multiply BOTH terms inside — 3(x + 5) is 3x + 15, NOT 3x + 5.", "Multiplica AMBOS términos adentro: 3(x + 5) es 3x + 15, NO 3x + 5.")}</p>
      </article>
    </div>
    <div class="ms-prop-actions">
      <button type="button" class="ms-btn" data-goto="understand">${bi("Continue to Terms & Understand →", "Seguir a Términos y Comprende →")}</button>
      <button type="button" class="ms-btn ms-btn--quiet" data-goto="practice">${bi("Jump to Practice →", "Ir directo a Práctica →")}</button>
    </div>
  </section>`;
}
