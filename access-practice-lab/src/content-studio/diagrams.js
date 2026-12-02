// Bespoke inline SVG diagrams for the 18 Content-Area Leveled Reading & Language Studio units.
// Language Atlas palette only (warm paper, Oxford navy, deep teal, ochre gold, forest green, ink). No purple/violet.

const C = {
  paper: "#faf9f6",
  surface: "#ffffff",
  ink: "#182230",
  muted: "#526071",
  border: "#d6d3cd",
  navy: "#1e3a5f",
  navyTint: "#e8eef5",
  teal: "#0f766e",
  tealTint: "#e6f4f1",
  gold: "#b45309",
  goldTint: "#fef3c7",
  forest: "#166534",
  forestTint: "#eaf5ed",
  soil: "#78553a",
};

const pick = (lang, en, es) => (lang === "es" ? es : en);

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function wrap(title, body, idPrefix) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 240" width="640" height="240" role="img" class="cs-diagram-svg" style="background:${C.paper};font-family:system-ui,-apple-system,Segoe UI,sans-serif">
  <title>${esc(title)}</title>
  <defs>
    <marker id="${idPrefix}-arr-navy" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${C.navy}" />
    </marker>
    <marker id="${idPrefix}-arr-teal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${C.teal}" />
    </marker>
    <marker id="${idPrefix}-arr-gold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${C.gold}" />
    </marker>
    <marker id="${idPrefix}-arr-forest" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${C.forest}" />
    </marker>
  </defs>
  <rect x="0" y="0" width="640" height="240" rx="12" fill="${C.paper}" />
  ${body}
</svg>`;
}

const DIAGRAMS = {
  "seeds-grow": (lang) =>
    wrap(
      pick(lang, "Four stages of how a seed grows into a plant", "Cuatro etapas de cómo crece una semilla"),
      `
      <rect x="20" y="156" width="600" height="62" rx="10" fill="#efe9df" stroke="${C.border}" />
      <line x1="20" y1="156" x2="620" y2="156" stroke="${C.soil}" stroke-width="2.5" />
      <!-- Sun -->
      <circle cx="566" cy="46" r="20" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2.5" />
      <g stroke="${C.gold}" stroke-width="2" stroke-linecap="round">
        <line x1="566" y1="16" x2="566" y2="22" /><line x1="566" y1="70" x2="566" y2="76" />
        <line x1="536" y1="46" x2="542" y2="46" /><line x1="590" y1="46" x2="596" y2="46" />
      </g>
      <!-- Stage 1: Seed -->
      <ellipse cx="90" cy="178" rx="14" ry="9" fill="${C.gold}" />
      <text x="90" y="206" text-anchor="middle" font-size="12" font-weight="700" fill="${C.ink}">1. ${esc(pick(lang, "Seed in soil", "Semilla"))}</text>
      <!-- Rain drops -->
      <path d="M210 66 C204 78 216 78 210 66 Z M234 56 C228 68 240 68 234 56 Z M254 70 C248 82 260 82 254 70 Z" fill="${C.teal}" />
      <!-- Stage 2: Roots -->
      <ellipse cx="232" cy="172" rx="13" ry="8" fill="${C.gold}" />
      <path d="M232 180 L232 196 M232 184 L220 194 M232 186 L245 196" stroke="${C.soil}" stroke-width="2.5" fill="none" stroke-linecap="round" />
      <text x="232" y="206" text-anchor="middle" font-size="12" font-weight="700" fill="${C.ink}">2. ${esc(pick(lang, "Water & roots", "Agua y raíces"))}</text>
      <!-- Stage 3: Sprout -->
      <path d="M384 156 L384 108" stroke="${C.forest}" stroke-width="4" stroke-linecap="round" />
      <ellipse cx="372" cy="116" rx="13" ry="7" transform="rotate(-24 372 116)" fill="${C.forest}" />
      <ellipse cx="396" cy="112" rx="13" ry="7" transform="rotate(24 396 112)" fill="${C.teal}" />
      <path d="M384 156 L384 192 M384 168 L368 188 M384 170 L400 188" stroke="${C.soil}" stroke-width="2.2" fill="none" />
      <text x="384" y="206" text-anchor="middle" font-size="12" font-weight="700" fill="${C.ink}">3. ${esc(pick(lang, "Green sprout", "Brote verde"))}</text>
      <!-- Stage 4: Plant -->
      <path d="M524 156 L524 84" stroke="${C.forest}" stroke-width="5" stroke-linecap="round" />
      <ellipse cx="504" cy="116" rx="18" ry="9" transform="rotate(-20 504 116)" fill="${C.forest}" />
      <ellipse cx="544" cy="108" rx="18" ry="9" transform="rotate(20 544 108)" fill="${C.forest}" />
      <ellipse cx="512" cy="88" rx="15" ry="8" transform="rotate(-15 512 88)" fill="${C.teal}" />
      <ellipse cx="536" cy="84" rx="15" ry="8" transform="rotate(15 536 84)" fill="${C.teal}" />
      <path d="M524 156 L524 194 M524 166 L504 190 M524 168 L544 190" stroke="${C.soil}" stroke-width="2.5" fill="none" />
      <text x="524" y="206" text-anchor="middle" font-size="12" font-weight="700" fill="${C.ink}">4. ${esc(pick(lang, "Leaves & sun", "Hojas y sol"))}</text>
      <!-- Arrows -->
      <line x1="132" y1="132" x2="188" y2="132" stroke="${C.navy}" stroke-width="2.2" marker-end="url(#sg-arr-navy)" />
      <line x1="276" y1="132" x2="334" y2="132" stroke="${C.navy}" stroke-width="2.2" marker-end="url(#sg-arr-navy)" />
      <line x1="426" y1="132" x2="478" y2="132" stroke="${C.navy}" stroke-width="2.2" marker-end="url(#sg-arr-navy)" />
      `,
      "sg",
    ),

  "weather-seasons": (lang) =>
    wrap(
      pick(lang, "Yearly cycle of four seasons and sunlight", "Ciclo anual de las cuatro estaciones y la luz solar"),
      `
      <rect x="24" y="28" width="136" height="176" rx="12" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="1.8" />
      <text x="92" y="54" text-anchor="middle" font-size="14" font-weight="700" fill="${C.forest}">${esc(pick(lang, "Spring", "Primavera"))}</text>
      <circle cx="92" cy="96" r="16" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <path d="M92 146 L92 120 M92 132 L80 124 M92 130 L104 122" stroke="${C.forest}" stroke-width="3" stroke-linecap="round" />
      <text x="92" y="176" text-anchor="middle" font-size="12" fill="${C.ink}">${esc(pick(lang, "Mild & rainy", "Templado"))}</text>
      <text x="92" y="192" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Days lengthen", "Días crecen"))}</text>

      <rect x="176" y="28" width="136" height="176" rx="12" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="1.8" />
      <text x="244" y="54" text-anchor="middle" font-size="14" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Summer", "Verano"))}</text>
      <circle cx="244" cy="102" r="24" fill="${C.gold}" opacity="0.22" />
      <circle cx="244" cy="102" r="16" fill="${C.gold}" />
      <text x="244" y="176" text-anchor="middle" font-size="12" fill="${C.ink}">${esc(pick(lang, "Warm / hot", "Cálido"))}</text>
      <text x="244" y="192" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Most sunlight", "Más luz solar"))}</text>

      <rect x="328" y="28" width="136" height="176" rx="12" fill="#f7ece1" stroke="${C.gold}" stroke-width="1.8" />
      <text x="396" y="54" text-anchor="middle" font-size="14" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Fall", "Otoño"))}</text>
      <path d="M396 80 C414 92 412 118 396 128 C380 118 378 92 396 80 Z" fill="${C.gold}" opacity="0.8" />
      <line x1="396" y1="88" x2="396" y2="136" stroke="${C.ink}" stroke-width="2" />
      <text x="396" y="176" text-anchor="middle" font-size="12" fill="${C.ink}">${esc(pick(lang, "Cooler air", "Más fresco"))}</text>
      <text x="396" y="192" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Days shorten", "Días cortos"))}</text>

      <rect x="480" y="28" width="136" height="176" rx="12" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="1.8" />
      <text x="548" y="54" text-anchor="middle" font-size="14" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Winter", "Invierno"))}</text>
      <g stroke="${C.navy}" stroke-width="2.5" stroke-linecap="round">
        <line x1="548" y1="82" x2="548" y2="126" />
        <line x1="526" y1="104" x2="570" y2="104" />
        <line x1="533" y1="89" x2="563" y2="119" />
        <line x1="563" y1="89" x2="533" y2="119" />
      </g>
      <text x="548" y="176" text-anchor="middle" font-size="12" fill="${C.ink}">${esc(pick(lang, "Coldest air", "Más frío"))}</text>
      <text x="548" y="192" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Least sunlight", "Menos luz"))}</text>

      <path d="M548 212 C548 232 92 232 92 212" fill="none" stroke="${C.teal}" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#ws-arr-teal)" />
      <text x="320" y="229" text-anchor="middle" font-size="11" font-weight="700" fill="${C.teal}">${esc(pick(lang, "Repeating Yearly Pattern", "Patrón anual que se repite"))}</text>
      `,
      "ws",
    ),

  "water-cycle": (lang) =>
    wrap(
      pick(lang, "The water cycle: evaporation, condensation, precipitation, collection", "El ciclo del agua: evaporación, condensación, precipitación y acumulación"),
      `
      <!-- Sun -->
      <circle cx="96" cy="54" r="24" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2.5" />
      <text x="96" y="59" text-anchor="middle" font-size="12" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Sun", "Sol"))}</text>
      <!-- Cloud -->
      <path d="M368 68 C368 48 394 42 406 54 C418 38 450 42 456 60 C474 60 480 86 458 88 L374 88 C356 88 354 70 368 68 Z" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="2.2" />
      <text x="416" y="74" text-anchor="middle" font-size="12" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Condensation", "Condensación"))}</text>
      <!-- Mountains & Land -->
      <path d="M450 184 L526 112 L612 184 Z" fill="#e6e1d8" stroke="${C.border}" stroke-width="1.5" />
      <!-- Water / Ocean -->
      <rect x="28" y="176" width="584" height="44" rx="10" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <text x="320" y="203" text-anchor="middle" font-size="13" font-weight="700" fill="${C.teal}">${esc(pick(lang, "Collection (Oceans, Lakes, Rivers)", "Acumulación (Océanos, lagos, ríos)"))}</text>
      <!-- Evaporation arrows -->
      <path d="M168 170 C168 124 218 112 246 74" fill="none" stroke="${C.gold}" stroke-width="2.6" marker-end="url(#wc-arr-gold)" />
      <path d="M210 170 C210 130 256 122 284 82" fill="none" stroke="${C.gold}" stroke-width="2.6" marker-end="url(#wc-arr-gold)" />
      <rect x="128" y="114" width="128" height="26" rx="6" fill="${C.surface}" stroke="${C.gold}" />
      <text x="192" y="131" text-anchor="middle" font-size="12" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Evaporation", "Evaporación"))}</text>
      <!-- Precipitation arrows -->
      <line x1="406" y1="94" x2="396" y2="164" stroke="${C.navy}" stroke-width="2.4" stroke-dasharray="5 4" marker-end="url(#wc-arr-navy)" />
      <line x1="444" y1="94" x2="434" y2="164" stroke="${C.navy}" stroke-width="2.4" stroke-dasharray="5 4" marker-end="url(#wc-arr-navy)" />
      <rect x="466" y="114" width="136" height="26" rx="6" fill="${C.surface}" stroke="${C.navy}" />
      <text x="534" y="131" text-anchor="middle" font-size="12" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Precipitation", "Precipitación"))}</text>
      `,
      "wc",
    ),

  "pollinators-plants": (lang) =>
    wrap(
      pick(lang, "How pollinators transfer pollen between flowers to make seeds", "Cómo los polinizadores transfieren polen entre flores"),
      `
      <!-- Flower 1 -->
      <line x1="128" y1="126" x2="128" y2="206" stroke="${C.forest}" stroke-width="5" />
      <circle cx="128" cy="84" r="16" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <circle cx="152" cy="108" r="16" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <circle cx="128" cy="132" r="16" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <circle cx="104" cy="108" r="16" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <circle cx="128" cy="108" r="15" fill="${C.gold}" />
      <text x="128" y="226" text-anchor="middle" font-size="12" font-weight="700" fill="${C.ink}">${esc(pick(lang, "1. Flower offers nectar", "1. Flor da néctar"))}</text>
      <!-- Pollinator path -->
      <path d="M168 88 Q320 18 468 88" fill="none" stroke="${C.teal}" stroke-width="2.6" stroke-dasharray="6 4" marker-end="url(#pp-arr-teal)" />
      <!-- Bee icon -->
      <ellipse cx="320" cy="54" rx="22" ry="13" fill="${C.goldTint}" stroke="${C.ink}" stroke-width="2" />
      <line x1="312" y1="42" x2="312" y2="66" stroke="${C.ink}" stroke-width="3" />
      <line x1="324" y1="42" x2="324" y2="66" stroke="${C.ink}" stroke-width="3" />
      <ellipse cx="318" cy="37" rx="10" ry="6" fill="${C.surface}" stroke="${C.teal}" stroke-width="1.6" />
      <rect x="234" y="84" width="172" height="32" rx="8" fill="${C.tealTint}" stroke="${C.teal}" />
      <text x="320" y="104" text-anchor="middle" font-size="12" font-weight="700" fill="${C.teal}">${esc(pick(lang, "2. Pollen transfers", "2. Polen se transfiere"))}</text>
      <!-- Flower 2 -->
      <line x1="512" y1="126" x2="512" y2="206" stroke="${C.forest}" stroke-width="5" />
      <circle cx="512" cy="84" r="16" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <circle cx="536" cy="108" r="16" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <circle cx="512" cy="132" r="16" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <circle cx="488" cy="108" r="16" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <circle cx="512" cy="108" r="15" fill="${C.gold}" />
      <text x="512" y="226" text-anchor="middle" font-size="12" font-weight="700" fill="${C.ink}">${esc(pick(lang, "3. Seeds & fruit form", "3. Semillas y fruta"))}</text>
      `,
      "pp",
    ),

  "energy-food-webs": (lang) =>
    wrap(
      pick(lang, "Energy flow from sun to producers, consumers, and decomposers", "Flujo de energía del sol a productores, consumidores y descomponedores"),
      `
      <!-- Sun -->
      <circle cx="72" cy="102" r="28" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2.5" />
      <text x="72" y="106" text-anchor="middle" font-size="12" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Sun", "Sol"))}</text>
      <!-- Producer -->
      <rect x="148" y="68" width="124" height="68" rx="10" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <text x="210" y="96" text-anchor="middle" font-size="13" font-weight="700" fill="${C.forest}">${esc(pick(lang, "Producers", "Productores"))}</text>
      <text x="210" y="116" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Plants & algae", "Plantas y algas"))}</text>
      <!-- Primary Consumer -->
      <rect x="316" y="34" width="126" height="58" rx="10" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <text x="379" y="59" text-anchor="middle" font-size="12" font-weight="700" fill="${C.teal}">${esc(pick(lang, "1st Consumers", "Consumidores 1°"))}</text>
      <text x="379" y="77" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Herbivores (~10%)", "Herbívoros (~10%)"))}</text>
      <!-- Top Consumer -->
      <rect x="484" y="34" width="132" height="58" rx="10" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="2" />
      <text x="550" y="59" text-anchor="middle" font-size="12" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Top Consumers", "Depredadores"))}</text>
      <text x="550" y="77" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Hawks / foxes", "Halcones / zorros"))}</text>
      <!-- Decomposers -->
      <rect x="316" y="156" width="212" height="56" rx="10" fill="${C.surface}" stroke="${C.soil}" stroke-width="2" />
      <text x="422" y="180" text-anchor="middle" font-size="13" font-weight="700" fill="${C.soil}">${esc(pick(lang, "Decomposers (Fungi & Bacteria)", "Descomponedores"))}</text>
      <text x="422" y="198" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Recycle nutrients back to soil", "Reciclan nutrientes al suelo"))}</text>
      <!-- Arrows -->
      <line x1="102" y1="102" x2="142" y2="102" stroke="${C.gold}" stroke-width="2.5" marker-end="url(#fw-arr-gold)" />
      <line x1="272" y1="90" x2="310" y2="68" stroke="${C.forest}" stroke-width="2.5" marker-end="url(#fw-arr-forest)" />
      <line x1="442" y1="63" x2="478" y2="63" stroke="${C.teal}" stroke-width="2.5" marker-end="url(#fw-arr-teal)" />
      <path d="M550 94 L550 184 L534 184" fill="none" stroke="${C.navy}" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#fw-arr-navy)" />
      <path d="M316 184 L210 184 L210 142" fill="none" stroke="${C.forest}" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#fw-arr-forest)" />
      `,
      "fw",
    ),

  "plate-tectonics": (lang) =>
    wrap(
      pick(lang, "Three types of tectonic plate boundaries where earthquakes occur", "Tres tipos de límites de placas tectónicas"),
      `
      <!-- Convergent -->
      <rect x="20" y="24" width="188" height="192" rx="10" fill="${C.surface}" stroke="${C.border}" />
      <text x="114" y="48" text-anchor="middle" font-size="13" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Convergent", "Convergente"))}</text>
      <rect x="34" y="106" width="76" height="36" rx="4" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="2" />
      <rect x="118" y="106" width="76" height="36" rx="4" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <line x1="48" y1="92" x2="98" y2="92" stroke="${C.navy}" stroke-width="2.5" marker-end="url(#pt-arr-navy)" />
      <line x1="180" y1="92" x2="130" y2="92" stroke="${C.teal}" stroke-width="2.5" marker-end="url(#pt-arr-teal)" />
      <text x="114" y="170" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Plates collide", "Placas chocan"))}</text>
      <text x="114" y="188" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Mountains & quakes", "Montañas y sismos"))}</text>

      <!-- Divergent -->
      <rect x="226" y="24" width="188" height="192" rx="10" fill="${C.surface}" stroke="${C.border}" />
      <text x="320" y="48" text-anchor="middle" font-size="13" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Divergent", "Divergente"))}</text>
      <rect x="240" y="106" width="68" height="36" rx="4" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="2" />
      <rect x="332" y="106" width="68" height="36" rx="4" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <line x1="302" y1="92" x2="252" y2="92" stroke="${C.gold}" stroke-width="2.5" marker-end="url(#pt-arr-gold)" />
      <line x1="338" y1="92" x2="388" y2="92" stroke="${C.gold}" stroke-width="2.5" marker-end="url(#pt-arr-gold)" />
      <text x="320" y="170" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Plates pull apart", "Placas se separan"))}</text>
      <text x="320" y="188" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "New crust rises", "Sube nueva corteza"))}</text>

      <!-- Transform -->
      <rect x="432" y="24" width="188" height="192" rx="10" fill="${C.surface}" stroke="${C.border}" />
      <text x="526" y="48" text-anchor="middle" font-size="13" font-weight="700" fill="${C.teal}">${esc(pick(lang, "Transform", "Transformante"))}</text>
      <rect x="454" y="84" width="144" height="28" rx="4" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="2" />
      <rect x="454" y="120" width="144" height="28" rx="4" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <line x1="474" y1="98" x2="574" y2="98" stroke="${C.navy}" stroke-width="2.2" marker-end="url(#pt-arr-navy)" />
      <line x1="574" y1="134" x2="474" y2="134" stroke="${C.teal}" stroke-width="2.2" marker-end="url(#pt-arr-teal)" />
      <text x="526" y="170" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Plates slide past", "Placas se deslizan"))}</text>
      <text x="526" y="188" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Friction & fault snap", "Fricción y falla"))}</text>
      `,
      "pt",
    ),

  "neighborhood-helpers": (lang) =>
    wrap(
      pick(lang, "Community helpers connected to a neighborhood hub", "Ayudantes comunitarios conectados al vecindario"),
      `
      <circle cx="320" cy="120" r="54" fill="${C.navy}" />
      <text x="320" y="116" text-anchor="middle" font-size="13" font-weight="700" fill="${C.surface}">${esc(pick(lang, "Our", "Nuestro"))}</text>
      <text x="320" y="134" text-anchor="middle" font-size="13" font-weight="700" fill="${C.surface}">${esc(pick(lang, "Community", "Vecindario"))}</text>
      <!-- 4 helper nodes -->
      <line x1="268" y1="96" x2="196" y2="66" stroke="${C.gold}" stroke-width="2.5" />
      <rect x="34" y="34" width="164" height="58" rx="10" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <text x="116" y="59" text-anchor="middle" font-size="13" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Firefighters", "Bomberos"))}</text>
      <text x="116" y="77" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Emergency safety", "Seguridad"))}</text>

      <line x1="372" y1="96" x2="444" y2="66" stroke="${C.teal}" stroke-width="2.5" />
      <rect x="442" y="34" width="164" height="58" rx="10" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <text x="524" y="59" text-anchor="middle" font-size="13" font-weight="700" fill="${C.teal}">${esc(pick(lang, "Nurses & Doctors", "Enfermeros"))}</text>
      <text x="524" y="77" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Health & care", "Salud y cuidado"))}</text>

      <line x1="268" y1="144" x2="196" y2="174" stroke="${C.forest}" stroke-width="2.5" />
      <rect x="34" y="148" width="164" height="58" rx="10" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <text x="116" y="173" text-anchor="middle" font-size="13" font-weight="700" fill="${C.forest}">${esc(pick(lang, "Librarians", "Bibliotecarios"))}</text>
      <text x="116" y="191" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Books & learning", "Libros y saber"))}</text>

      <line x1="372" y1="144" x2="444" y2="174" stroke="${C.navy}" stroke-width="2.5" />
      <rect x="442" y="148" width="164" height="58" rx="10" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="2" />
      <text x="524" y="173" text-anchor="middle" font-size="13" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Crossing Guards", "Guardias de cruce"))}</text>
      <text x="524" y="191" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Safe streets", "Calles seguras"))}</text>
      `,
      "nh",
    ),

  "reading-a-map": (lang) =>
    wrap(
      pick(lang, "Simple neighborhood map with map key and compass rose", "Mapa sencillo con leyenda y rosa de los vientos"),
      `
      <!-- Map canvas -->
      <rect x="24" y="24" width="388" height="192" rx="10" fill="${C.surface}" stroke="${C.navy}" stroke-width="2" />
      <!-- Roads -->
      <line x1="24" y1="120" x2="412" y2="120" stroke="${C.border}" stroke-width="14" />
      <line x1="218" y1="24" x2="218" y2="216" stroke="${C.border}" stroke-width="14" />
      <!-- Landmarks -->
      <rect x="64" y="48" width="110" height="44" rx="8" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <text x="119" y="75" text-anchor="middle" font-size="12" font-weight="700" fill="${C.forest}">${esc(pick(lang, "Park", "Parque"))}</text>
      <rect x="260" y="48" width="114" height="44" rx="8" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="2" />
      <text x="317" y="75" text-anchor="middle" font-size="12" font-weight="700" fill="${C.navy}">${esc(pick(lang, "School", "Escuela"))}</text>
      <rect x="260" y="146" width="114" height="44" rx="8" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <text x="317" y="173" text-anchor="middle" font-size="12" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Library", "Biblioteca"))}</text>
      <!-- Dotted Route -->
      <path d="M119 94 L119 120 L218 120 L218 168 L254 168" fill="none" stroke="${C.teal}" stroke-width="3" stroke-dasharray="6 4" marker-end="url(#rm-arr-teal)" />
      <!-- Compass Rose -->
      <rect x="436" y="24" width="180" height="92" rx="10" fill="${C.surface}" stroke="${C.border}" />
      <circle cx="526" cy="72" r="24" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="1.8" />
      <polygon points="526,44 532,72 526,66 520,72" fill="${C.navy}" />
      <text x="526" y="40" text-anchor="middle" font-size="11" font-weight="700" fill="${C.navy}">N</text>
      <text x="526" y="109" text-anchor="middle" font-size="11" font-weight="700" fill="${C.muted}">S</text>
      <text x="560" y="76" text-anchor="middle" font-size="11" font-weight="700" fill="${C.muted}">E</text>
      <text x="492" y="76" text-anchor="middle" font-size="11" font-weight="700" fill="${C.muted}">${esc(pick(lang, "W", "O"))}</text>
      <!-- Map Key -->
      <rect x="436" y="128" width="180" height="88" rx="10" fill="${C.surface}" stroke="${C.border}" />
      <text x="526" y="148" text-anchor="middle" font-size="12" font-weight="700" fill="${C.ink}">${esc(pick(lang, "Map Key", "Leyenda"))}</text>
      <rect x="454" y="160" width="14" height="14" rx="3" fill="${C.forestTint}" stroke="${C.forest}" />
      <text x="476" y="172" font-size="11" fill="${C.ink}">${esc(pick(lang, "Green = Park", "Verde = Parque"))}</text>
      <line x1="454" y1="194" x2="470" y2="194" stroke="${C.teal}" stroke-width="3" stroke-dasharray="4 3" />
      <text x="476" y="198" font-size="11" fill="${C.ink}">${esc(pick(lang, "Route", "Ruta"))}</text>
      `,
      "rm",
    ),

  "branches-government": (lang) =>
    wrap(
      pick(lang, "Three branches of U.S. government under the Constitution", "Tres ramas del gobierno bajo la Constitución"),
      `
      <rect x="190" y="18" width="260" height="42" rx="10" fill="${C.navy}" />
      <text x="320" y="44" text-anchor="middle" font-size="14" font-weight="700" fill="${C.surface}">${esc(pick(lang, "U.S. Constitution", "Constitución de EE. UU."))}</text>

      <line x1="250" y1="60" x2="112" y2="96" stroke="${C.navy}" stroke-width="2" />
      <line x1="320" y1="60" x2="320" y2="96" stroke="${C.navy}" stroke-width="2" />
      <line x1="390" y1="60" x2="528" y2="96" stroke="${C.navy}" stroke-width="2" />

      <rect x="24" y="96" width="176" height="104" rx="10" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <text x="112" y="124" text-anchor="middle" font-size="14" font-weight="700" fill="${C.teal}">${esc(pick(lang, "Legislative", "Legislativa"))}</text>
      <text x="112" y="148" text-anchor="middle" font-size="12" font-weight="600" fill="${C.ink}">${esc(pick(lang, "Congress", "Congreso"))}</text>
      <text x="112" y="172" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Makes the laws", "Hace las leyes"))}</text>

      <rect x="232" y="96" width="176" height="104" rx="10" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <text x="320" y="124" text-anchor="middle" font-size="14" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Executive", "Ejecutiva"))}</text>
      <text x="320" y="148" text-anchor="middle" font-size="12" font-weight="600" fill="${C.ink}">${esc(pick(lang, "President", "Presidente"))}</text>
      <text x="320" y="172" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Carries out laws", "Cumple las leyes"))}</text>

      <rect x="440" y="96" width="176" height="104" rx="10" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <text x="528" y="124" text-anchor="middle" font-size="14" font-weight="700" fill="${C.forest}">${esc(pick(lang, "Judicial", "Judicial"))}</text>
      <text x="528" y="148" text-anchor="middle" font-size="12" font-weight="600" fill="${C.ink}">${esc(pick(lang, "Supreme Court", "Corte Suprema"))}</text>
      <text x="528" y="172" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Interprets laws", "Interpreta leyes"))}</text>

      <text x="320" y="224" text-anchor="middle" font-size="12" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Checks & Balances Share Power", "Controles y equilibrios comparten el poder"))}</text>
      `,
      "bg",
    ),

  "cities-near-rivers": (lang) =>
    wrap(
      pick(lang, "Why cities grow near rivers: fresh water, fertile soil, and boat trade", "Por qué crecen las ciudades cerca de los ríos"),
      `
      <!-- River band -->
      <path d="M0 148 Q160 112 320 148 T640 142 L640 198 Q480 218 320 196 T0 198 Z" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2.5" />
      <text x="320" y="178" text-anchor="middle" font-size="13" font-weight="700" fill="${C.teal}">${esc(pick(lang, "Navigable River (Fresh Water & Boat Trade)", "Río navegable (Agua dulce y comercio en barco)"))}</text>
      <!-- Farms left -->
      <rect x="34" y="34" width="166" height="72" rx="10" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <text x="117" y="64" text-anchor="middle" font-size="13" font-weight="700" fill="${C.forest}">${esc(pick(lang, "1. Fertile Soil", "1. Tierra fértil"))}</text>
      <text x="117" y="84" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Crops feed people", "Cosechas alimentan"))}</text>
      <!-- Boats middle -->
      <rect x="236" y="34" width="166" height="72" rx="10" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <text x="319" y="64" text-anchor="middle" font-size="13" font-weight="700" fill="${C.gold}">${esc(pick(lang, "2. Transportation", "2. Transporte"))}</text>
      <text x="319" y="84" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Boats carry cargo", "Barcos llevan carga"))}</text>
      <!-- City right -->
      <rect x="438" y="34" width="166" height="72" rx="10" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="2" />
      <text x="521" y="64" text-anchor="middle" font-size="13" font-weight="700" fill="${C.navy}">${esc(pick(lang, "3. Growing City", "3. Ciudad próspera"))}</text>
      <text x="521" y="84" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Trade & jobs hub", "Centro de comercio"))}</text>
      <line x1="200" y1="70" x2="230" y2="70" stroke="${C.navy}" stroke-width="2.2" marker-end="url(#cr-arr-navy)" />
      <line x1="402" y1="70" x2="432" y2="70" stroke="${C.navy}" stroke-width="2.2" marker-end="url(#cr-arr-navy)" />
      `,
      "cr",
    ),

  "primary-secondary-sources": (lang) =>
    wrap(
      pick(lang, "Combining primary and secondary sources for stronger historical conclusions", "Combinar fuentes primarias y secundarias"),
      `
      <rect x="24" y="32" width="194" height="176" rx="10" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <text x="121" y="60" text-anchor="middle" font-size="14" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Primary Sources", "Fuentes primarias"))}</text>
      <text x="121" y="88" text-anchor="middle" font-size="12" fill="${C.ink}">${esc(pick(lang, "Diaries, letters, photos", "Diarios, cartas, fotos"))}</text>
      <text x="121" y="114" text-anchor="middle" font-size="11" fill="${C.forest}">+ ${esc(pick(lang, "Firsthand perspective", "Voz de primera mano"))}</text>
      <text x="121" y="138" text-anchor="middle" font-size="11" fill="${C.muted}">− ${esc(pick(lang, "Limited single view", "Vista parcial"))}</text>

      <rect x="422" y="32" width="194" height="176" rx="10" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <text x="519" y="60" text-anchor="middle" font-size="14" font-weight="700" fill="${C.teal}">${esc(pick(lang, "Secondary Sources", "Fuentes secundarias"))}</text>
      <text x="519" y="88" text-anchor="middle" font-size="12" fill="${C.ink}">${esc(pick(lang, "Biographies, histories", "Biografías, estudios"))}</text>
      <text x="519" y="114" text-anchor="middle" font-size="11" fill="${C.forest}">+ ${esc(pick(lang, "Big-picture context", "Contexto amplio"))}</text>
      <text x="519" y="138" text-anchor="middle" font-size="11" fill="${C.muted}">− ${esc(pick(lang, "Written afterward", "Escritas después"))}</text>

      <rect x="246" y="72" width="148" height="96" rx="12" fill="${C.navy}" />
      <text x="320" y="106" text-anchor="middle" font-size="13" font-weight="700" fill="${C.surface}">${esc(pick(lang, "Stronger", "Historia más"))}</text>
      <text x="320" y="126" text-anchor="middle" font-size="13" font-weight="700" fill="${C.surface}">${esc(pick(lang, "History", "sólida"))}</text>
      <text x="320" y="148" text-anchor="middle" font-size="11" fill="#dbeafe">${esc(pick(lang, "Corroborate both", "Corroborar ambas"))}</text>

      <line x1="218" y1="120" x2="240" y2="120" stroke="${C.gold}" stroke-width="2.5" marker-end="url(#ps-arr-gold)" />
      <line x1="422" y1="120" x2="400" y2="120" stroke="${C.teal}" stroke-width="2.5" marker-end="url(#ps-arr-teal)" />
      `,
      "ps",
    ),

  "silk-road-trade": (lang) =>
    wrap(
      pick(lang, "Silk Road relay network linking East Asia, Central Asia, and the Mediterranean", "Red de relevos de la Ruta de la Seda"),
      `
      <!-- Route arcs -->
      <path d="M108 118 Q214 54 320 118 Q426 54 532 118" fill="none" stroke="${C.gold}" stroke-width="3" />
      <path d="M108 124 Q214 186 320 124 Q426 186 532 124" fill="none" stroke="${C.teal}" stroke-width="2.5" stroke-dasharray="6 4" />
      <!-- Nodes -->
      <circle cx="108" cy="120" r="38" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="2.5" />
      <text x="108" y="116" text-anchor="middle" font-size="12" font-weight="700" fill="${C.navy}">${esc(pick(lang, "East Asia", "Asia Oriental"))}</text>
      <text x="108" y="133" text-anchor="middle" font-size="10" fill="${C.ink}">${esc(pick(lang, "Silk & paper", "Seda y papel"))}</text>

      <circle cx="320" cy="120" r="42" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2.5" />
      <text x="320" y="116" text-anchor="middle" font-size="12" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Oasis Hubs", "Oasis"))}</text>
      <text x="320" y="133" text-anchor="middle" font-size="10" fill="${C.ink}">${esc(pick(lang, "Caravan relay", "Relevo"))}</text>

      <circle cx="532" cy="120" r="38" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2.5" />
      <text x="532" y="116" text-anchor="middle" font-size="11" font-weight="700" fill="${C.teal}">${esc(pick(lang, "Mediterranean", "Mediterráneo"))}</text>
      <text x="532" y="133" text-anchor="middle" font-size="10" fill="${C.ink}">${esc(pick(lang, "Glass & spices", "Vidrio"))}</text>

      <text x="320" y="34" text-anchor="middle" font-size="12" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Goods Traded (Silk, Spices, Glass)", "Productos (Seda, especias, vidrio)"))}</text>
      <text x="320" y="216" text-anchor="middle" font-size="12" font-weight="700" fill="${C.teal}">${esc(pick(lang, "Cultural Exchange (Ideas, Math, Printing, Languages)", "Intercambio cultural (Ideas, matemáticas, idiomas)"))}</text>
      `,
      "sr",
    ),

  "beginning-middle-end": (lang) =>
    wrap(
      pick(lang, "Story arc: Beginning, Middle problem, and End solution", "Arco narrativo: principio, medio y final"),
      `
      <rect x="24" y="42" width="172" height="156" rx="12" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <text x="110" y="72" text-anchor="middle" font-size="14" font-weight="700" fill="${C.teal}">1. ${esc(pick(lang, "Beginning", "Principio"))}</text>
      <text x="110" y="106" text-anchor="middle" font-size="12" font-weight="600" fill="${C.ink}">${esc(pick(lang, "Setting & Character", "Escenario y personaje"))}</text>
      <text x="110" y="132" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Mateo brings his", "Mateo lleva su"))}</text>
      <text x="110" y="148" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "kite to the park", "cometa al parque"))}</text>

      <rect x="234" y="42" width="172" height="156" rx="12" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <text x="320" y="72" text-anchor="middle" font-size="14" font-weight="700" fill="${C.gold}">2. ${esc(pick(lang, "Middle", "Medio"))}</text>
      <text x="320" y="106" text-anchor="middle" font-size="12" font-weight="600" fill="${C.ink}">${esc(pick(lang, "Problem & Action", "Problema y acción"))}</text>
      <text x="320" y="132" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Wind tangles kite", "El viento enreda la"))}</text>
      <text x="320" y="148" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "in an oak branch", "cometa en un árbol"))}</text>

      <rect x="444" y="42" width="172" height="156" rx="12" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <text x="530" y="72" text-anchor="middle" font-size="14" font-weight="700" fill="${C.forest}">3. ${esc(pick(lang, "End", "Final"))}</text>
      <text x="530" y="106" text-anchor="middle" font-size="12" font-weight="600" fill="${C.ink}">${esc(pick(lang, "Solution", "Solución"))}</text>
      <text x="530" y="132" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "Ms. Rosa helps;", "Sra. Rosa ayuda;"))}</text>
      <text x="530" y="148" text-anchor="middle" font-size="11" fill="${C.muted}">${esc(pick(lang, "kite flies high", "la cometa vuela"))}</text>

      <line x1="196" y1="120" x2="228" y2="120" stroke="${C.navy}" stroke-width="2.6" marker-end="url(#bme-arr-navy)" />
      <line x1="406" y1="120" x2="438" y2="120" stroke="${C.navy}" stroke-width="2.6" marker-end="url(#bme-arr-navy)" />
      `,
      "bme",
    ),

  "character-changes": (lang) =>
    wrap(
      pick(lang, "Character change arc from hesitant to confident through a turning point", "Cambio de personaje a través de un punto de giro"),
      `
      <path d="M96 176 Q320 44 544 76" fill="none" stroke="${C.teal}" stroke-width="3.5" marker-end="url(#cc-arr-teal)" />
      <!-- Start -->
      <rect x="28" y="144" width="156" height="68" rx="10" fill="${C.navyTint}" stroke="${C.navy}" stroke-width="2" />
      <text x="106" y="170" text-anchor="middle" font-size="13" font-weight="700" fill="${C.navy}">${esc(pick(lang, "At First", "Al principio"))}</text>
      <text x="106" y="192" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Shy, hides in back row", "Tímida, fila trasera"))}</text>
      <!-- Turning point -->
      <circle cx="320" cy="86" r="10" fill="${C.gold}" />
      <rect x="220" y="106" width="200" height="66" rx="10" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <text x="320" y="132" text-anchor="middle" font-size="13" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Turning Point", "Punto de giro"))}</text>
      <text x="320" y="152" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Helps younger singer", "Ayuda a otro niño"))}</text>
      <!-- End -->
      <rect x="456" y="38" width="156" height="68" rx="10" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <text x="534" y="64" text-anchor="middle" font-size="13" font-weight="700" fill="${C.forest}">${esc(pick(lang, "By the End", "Al final"))}</text>
      <text x="534" y="86" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Confident & encouraging", "Segura y solidaria"))}</text>
      `,
      "cc",
    ),

  "claim-text-evidence": (lang) =>
    wrap(
      pick(lang, "Argument structure: Claim supported by Evidence, Reasoning, and Counterclaim", "Estructura del argumento: Afirmación, Evidencia, Razonamiento y Contraargumento"),
      `
      <!-- Top Claim -->
      <rect x="160" y="20" width="320" height="52" rx="10" fill="${C.navy}" />
      <text x="320" y="44" text-anchor="middle" font-size="14" font-weight="700" fill="${C.surface}">${esc(pick(lang, "CLAIM (Clear, Debatable Position)", "AFIRMACIÓN (Postura clara)"))}</text>
      <text x="320" y="62" text-anchor="middle" font-size="11" fill="#dbeafe">${esc(pick(lang, "Answers the prompt directly", "Responde directamente la pregunta"))}</text>
      <!-- Pillars -->
      <rect x="32" y="104" width="176" height="106" rx="10" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <text x="120" y="130" text-anchor="middle" font-size="13" font-weight="700" fill="${C.teal}">${esc(pick(lang, "Text Evidence", "Evidencia"))}</text>
      <text x="120" y="154" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Direct quotes, facts,", "Citas directas, hechos"))}</text>
      <text x="120" y="172" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "or specific details", "o detalles exactos"))}</text>

      <rect x="232" y="104" width="176" height="106" rx="10" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2" />
      <text x="320" y="130" text-anchor="middle" font-size="13" font-weight="700" fill="${C.forest}">${esc(pick(lang, "Reasoning", "Razonamiento"))}</text>
      <text x="320" y="154" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Explains HOW the", "Explica CÓMO prueba"))}</text>
      <text x="320" y="172" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "evidence proves claim", "tu afirmación"))}</text>

      <rect x="432" y="104" width="176" height="106" rx="10" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
      <text x="520" y="130" text-anchor="middle" font-size="13" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Counterclaim", "Contraargumento"))}</text>
      <text x="520" y="154" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "Answers another view", "Responde otra vista"))}</text>
      <text x="520" y="172" text-anchor="middle" font-size="11" fill="${C.ink}">${esc(pick(lang, "with stronger proof", "con mejor evidencia"))}</text>

      <line x1="120" y1="104" x2="210" y2="76" stroke="${C.teal}" stroke-width="2.2" marker-end="url(#ce-arr-teal)" />
      <line x1="320" y1="104" x2="320" y2="78" stroke="${C.forest}" stroke-width="2.2" marker-end="url(#ce-arr-forest)" />
      <line x1="520" y1="104" x2="430" y2="76" stroke="${C.gold}" stroke-width="2.2" marker-end="url(#ce-arr-gold)" />
      `,
      "ce",
    ),

  "sharing-equally": (lang) =>
    wrap(
      pick(lang, "12 strawberries shared equally into 4 groups of 3", "12 fresas repartidas en 4 grupos iguales de 3"),
      `
      <text x="320" y="34" text-anchor="middle" font-size="14" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Total: 12 shared equally into 4 groups = 3 per group", "Total: 12 repartidas en 4 grupos = 3 por grupo"))}</text>
      ${[0, 1, 2, 3]
        .map((i) => {
          const x = 36 + i * 148;
          return `<rect x="${x}" y="58" width="124" height="114" rx="12" fill="${C.surface}" stroke="${C.teal}" stroke-width="2" />
          <text x="${x + 62}" y="80" text-anchor="middle" font-size="12" font-weight="700" fill="${C.teal}">${esc(pick(lang, `Group ${i + 1}`, `Grupo ${i + 1}`))}</text>
          <circle cx="${x + 34}" cy="118" r="13" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
          <circle cx="${x + 62}" cy="118" r="13" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
          <circle cx="${x + 90}" cy="118" r="13" fill="${C.goldTint}" stroke="${C.gold}" stroke-width="2" />
          <text x="${x + 62}" y="156" text-anchor="middle" font-size="13" font-weight="700" fill="${C.ink}">3</text>`;
        })
        .join("")}
      <rect x="164" y="188" width="312" height="32" rx="8" fill="${C.forestTint}" stroke="${C.forest}" />
      <text x="320" y="209" text-anchor="middle" font-size="13" font-weight="700" fill="${C.forest}">3 + 3 + 3 + 3 = 12  (${esc(pick(lang, "Equal!", "¡Igual!"))})</text>
      `,
      "se",
    ),

  "comparing-fractions": (lang) =>
    wrap(
      pick(lang, "Fraction bars comparing 2/3 equals 4/6 versus 3/6 equals 1/2", "Barras de fracciones comparando 2/3 con 3/6"),
      `
      <text x="320" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Same Whole Cup: 2/3 = 4/6 is greater than 3/6 = 1/2", "Mismo entero: 2/3 = 4/6 es mayor que 3/6 = 1/2"))}</text>
      <!-- Benchmark 1/2 line -->
      <line x1="340" y1="46" x2="340" y2="206" stroke="${C.gold}" stroke-width="2.2" stroke-dasharray="5 4" />
      <text x="340" y="224" text-anchor="middle" font-size="12" font-weight="700" fill="${C.gold}">${esc(pick(lang, "Benchmark 1/2", "Referencia 1/2"))}</text>
      <!-- Row 1: 2/3 -->
      <text x="64" y="88" text-anchor="end" font-size="15" font-weight="700" fill="${C.teal}">2/3</text>
      <rect x="80" y="56" width="173" height="52" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <rect x="253" y="56" width="174" height="52" fill="${C.tealTint}" stroke="${C.teal}" stroke-width="2" />
      <rect x="427" y="56" width="173" height="52" fill="${C.surface}" stroke="${C.border}" stroke-width="2" />
      <text x="166" y="87" text-anchor="middle" font-size="13" font-weight="700" fill="${C.teal}">1/3</text>
      <text x="340" y="87" text-anchor="middle" font-size="13" font-weight="700" fill="${C.teal}">1/3</text>
      <!-- Row 2: 3/6 -->
      <text x="64" y="162" text-anchor="end" font-size="15" font-weight="700" fill="${C.navy}">3/6</text>
      ${[0, 1, 2, 3, 4, 5]
        .map((i) => {
          const x = 80 + i * 86.66;
          const shaded = i < 3;
          return `<rect x="${x.toFixed(1)}" y="130" width="86.6" height="52" fill="${shaded ? C.navyTint : C.surface}" stroke="${shaded ? C.navy : C.border}" stroke-width="2" />
          <text x="${(x + 43.3).toFixed(1)}" y="161" text-anchor="middle" font-size="12" font-weight="700" fill="${shaded ? C.navy : C.muted}">1/6</text>`;
        })
        .join("")}
      `,
      "cf",
    ),

  "ratios-unit-rates": (lang) =>
    wrap(
      pick(lang, "Comparing two store deals using unit rates: $2.00 per item vs. $1.80 per item", "Comparar ofertas con tasas unitarias"),
      `
      <text x="320" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Divide to Scale Each Ratio to 1 Item (Unit Rate)", "Divide para llevar cada razón a 1 artículo (Tasa unitaria)"))}</text>
      <!-- Store A -->
      <rect x="28" y="52" width="272" height="156" rx="12" fill="${C.surface}" stroke="${C.navy}" stroke-width="2" />
      <text x="164" y="80" text-anchor="middle" font-size="14" font-weight="700" fill="${C.navy}">${esc(pick(lang, "Store A", "Tienda A"))}</text>
      <text x="164" y="108" text-anchor="middle" font-size="13" fill="${C.ink}">${esc(pick(lang, "$6.00 for 3 notebooks", "$6.00 por 3 cuadernos"))}</text>
      <text x="164" y="136" text-anchor="middle" font-size="12" fill="${C.muted}">$6.00 ÷ 3 =</text>
      <rect x="64" y="150" width="200" height="38" rx="8" fill="${C.navyTint}" stroke="${C.navy}" />
      <text x="164" y="174" text-anchor="middle" font-size="14" font-weight="700" fill="${C.navy}">$2.00 ${esc(pick(lang, "per notebook", "por cuaderno"))}</text>

      <!-- Store B -->
      <rect x="340" y="52" width="272" height="156" rx="12" fill="${C.forestTint}" stroke="${C.forest}" stroke-width="2.4" />
      <text x="476" y="80" text-anchor="middle" font-size="14" font-weight="700" fill="${C.forest}">${esc(pick(lang, "Store B (Better Value)", "Tienda B (Mejor oferta)"))}</text>
      <text x="476" y="108" text-anchor="middle" font-size="13" fill="${C.ink}">${esc(pick(lang, "$9.00 for 5 notebooks", "$9.00 por 5 cuadernos"))}</text>
      <text x="476" y="136" text-anchor="middle" font-size="12" fill="${C.muted}">$9.00 ÷ 5 =</text>
      <rect x="376" y="150" width="200" height="38" rx="8" fill="${C.surface}" stroke="${C.forest}" stroke-width="2" />
      <text x="476" y="174" text-anchor="middle" font-size="14" font-weight="700" fill="${C.forest}">$1.80 ${esc(pick(lang, "per notebook", "por cuaderno"))}</text>
      `,
      "ru",
    ),
};

export const DIAGRAM_KEYS = Object.keys(DIAGRAMS);

/**
 * Render an inline SVG diagram for one of the 18 Content-Area Studio units.
 * @param {string} key
 * @param {"en"|"es"|"bi"} [lang="en"]
 * @returns {string}
 */
export function renderDiagramSVG(key, lang = "en") {
  const fn = DIAGRAMS[key];
  if (typeof fn === "function") return fn(lang === "es" ? "es" : "en");
  return wrap(
    pick(lang, "Content diagram", "Diagrama de contenido"),
    `<rect x="40" y="40" width="560" height="160" rx="12" fill="${C.surface}" stroke="${C.border}" />
     <text x="320" y="125" text-anchor="middle" font-size="14" fill="${C.muted}">${esc(key || "Diagram")}</text>`,
    "fb",
  );
}
