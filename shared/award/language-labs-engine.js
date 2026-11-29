// Feature 5: LANGUAGE LABS — 6 Interactive Offline Simulations that auto-generate
// Key-Language-Use-tagged language tasks from the student's actual manipulation.

export const LANGUAGE_LABS = Object.freeze([
  {
    id: "water-cycle-maker",
    gradeBand: "K-5",
    standard: "ELD-SC",
    klu: "Explain",
    skillId: "ELD-SC.EXP.W.T2",
    titleEn: "Water Cycle Maker",
    titleEs: "Creador del Ciclo del Agua",
    controls: [
      {
        id: "sun",
        labelEn: "Sun Heat",
        labelEs: "Calor del sol",
        min: 10,
        max: 100,
        defaultValue: 75,
        unit: "°",
      },
      {
        id: "ocean",
        labelEn: "Ocean Water",
        labelEs: "Agua del océano",
        min: 20,
        max: 100,
        defaultValue: 65,
        unit: "%",
      },
      {
        id: "cloud",
        labelEn: "Cloud Cooling",
        labelEs: "Enfriamiento de nubes",
        min: 10,
        max: 100,
        defaultValue: 70,
        unit: "%",
      },
    ],
    describeState(st) {
      const evap = st.sun >= 60 ? "rapid evaporation" : "slow evaporation";
      const rain =
        st.cloud >= 60 && st.sun >= 50 ? "heavy precipitation (rain)" : "light clouds without rain";
      return {
        summaryEn: `Sun ${st.sun}° + Ocean ${st.ocean}% → ${evap}; Cloud cooling ${st.cloud}% → ${rain}.`,
        promptEn: `You set sun heat to ${st.sun}° and cloud cooling to ${st.cloud}%, causing ${evap} and ${rain}. Explain what happened to the water and why.`,
        promptEs: `Pusiste el calor del sol en ${st.sun}° y el enfriamiento en ${st.cloud}%. Explica qué pasó con el agua y por qué.`,
        frameEn:
          "When I increased the sun heat to ___, the ocean water ___ because ___. Then, when the clouds cooled, ___.",
      };
    },
    renderSvg(st) {
      const sunR = 14 + Math.round((st.sun / 100) * 14);
      const rainDrops =
        st.cloud >= 60 && st.sun >= 50
          ? `<path d="M230 78 L226 96 M250 78 L246 96 M270 78 L266 96" stroke="#1d4ed8" stroke-width="2.5" stroke-linecap="round"/>`
          : "";
      const waterY = 128 - Math.round((st.ocean / 100) * 28);
      return `<svg viewBox="0 0 360 150" width="360" height="150" role="img" aria-label="Water cycle simulation" style="background:white;border:1px solid var(--aw-border);border-radius:10px;max-width:100%">
        <circle cx="52" cy="38" r="${sunR}" fill="#fbbf24"/>
        <ellipse cx="250" cy="48" rx="46" ry="20" fill="#cbd8d4"/>
        ${rainDrops}
        <path d="M90 ${waterY - 6} Q95 75 110 60" stroke="#0f766e" stroke-width="2" stroke-dasharray="4 4" fill="none"/>
        <rect x="0" y="${waterY}" width="360" height="${150 - waterY}" fill="#60a5fa" fill-opacity="0.75"/>
        <text x="12" y="142" font-size="11" fill="#13211e">Sun ${st.sun}° · Ocean ${st.ocean}% · Cooling ${st.cloud}%</text>
      </svg>`;
    },
    needs_review: true,
  },
  {
    id: "plant-lab",
    gradeBand: "K-5",
    standard: "ELD-SC",
    klu: "Explain",
    skillId: "ELD-SC.EXP.W.T1",
    titleEn: "Plant Lab",
    titleEs: "Laboratorio de Plantas",
    controls: [
      {
        id: "light",
        labelEn: "Sunlight",
        labelEs: "Luz solar",
        min: 0,
        max: 100,
        defaultValue: 80,
        unit: "%",
      },
      {
        id: "water",
        labelEn: "Water",
        labelEs: "Agua",
        min: 0,
        max: 100,
        defaultValue: 70,
        unit: "%",
      },
      {
        id: "soil",
        labelEn: "Rich Soil",
        labelEs: "Tierra fértil",
        min: 0,
        max: 100,
        defaultValue: 75,
        unit: "%",
      },
    ],
    describeState(st) {
      const growth = Math.round(
        Math.min(st.light, st.water, st.soil) * 0.8 + ((st.light + st.water + st.soil) / 3) * 0.2,
      );
      const status =
        growth >= 65
          ? "grew tall and healthy"
          : growth >= 35
            ? "grew slowly"
            : "wilted because a key need was too low";
      return {
        summaryEn: `Plant height index: ${growth}% (${status}).`,
        promptEn: `With sunlight at ${st.light}%, water at ${st.water}%, and soil at ${st.soil}%, your plant ${status}. Write a cause-and-effect report explaining why.`,
        promptEs: `Con luz en ${st.light}%, agua en ${st.water}% y tierra en ${st.soil}%, tu planta cambió. Escribe un informe de causa y efecto.`,
        frameEn:
          "My plant ___ because it received ___ sunlight and ___ water. If I change ___, then ___.",
      };
    },
    renderSvg(st) {
      const h = Math.max(14, Math.round(((st.light + st.water + st.soil) / 300) * 84));
      return `<svg viewBox="0 0 360 150" width="360" height="150" role="img" aria-label="Plant growth simulation" style="background:white;border:1px solid var(--aw-border);border-radius:10px;max-width:100%">
        <rect x="130" y="114" width="100" height="28" rx="6" fill="#b45309"/>
        <line x1="180" y1="114" x2="180" y2="${114 - h}" stroke="#047857" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="164" cy="${114 - h + 14}" rx="16" ry="8" fill="#047857"/>
        <ellipse cx="196" cy="${114 - h + 8}" rx="16" ry="8" fill="#0f766e"/>
        <text x="12" y="20" font-size="11" fill="#13211e">Light ${st.light}% · Water ${st.water}% · Soil ${st.soil}%</text>
      </svg>`;
    },
    needs_review: true,
  },
  {
    id: "neighborhood-map",
    gradeBand: "K-5",
    standard: "ELD-SS",
    klu: "Inform",
    skillId: "ELD-SS.INF.S.T2",
    titleEn: "Neighborhood Map",
    titleEs: "Mapa del Vecindario",
    controls: [
      {
        id: "start",
        labelEn: "Start Block (1=School, 2=Park, 3=Library)",
        labelEs: "Inicio (1=Escuela, 2=Parque, 3=Biblioteca)",
        min: 1,
        max: 3,
        defaultValue: 1,
        unit: "",
      },
      {
        id: "goal",
        labelEn: "Destination (1=Market, 2=Clinic, 3=Bus Stop)",
        labelEs: "Destino (1=Tienda, 2=Clínica, 3=Parada)",
        min: 1,
        max: 3,
        defaultValue: 2,
        unit: "",
      },
    ],
    describeState(st) {
      const starts = ["School", "Park", "Library"];
      const goals = ["Market", "Clinic", "Bus Stop"];
      const a = starts[(st.start || 1) - 1] || "School";
      const b = goals[(st.goal || 1) - 1] || "Clinic";
      return {
        summaryEn: `Route selected: ${a} → ${b}.`,
        promptEn: `You chose a route from the ${a} to the ${b}. Give clear directions using location words (next to, across from, north, turn right).`,
        promptEs: `Elegiste una ruta de ${a} a ${b}. Da instrucciones claras usando palabras de lugar.`,
        frameEn: "Start at the ___. Walk ___ past the ___. The ___ is across from / next to ___.",
      };
    },
    renderSvg(st) {
      const sx = 50 + ((st.start || 1) - 1) * 110;
      const gx = 70 + ((st.goal || 1) - 1) * 110;
      return `<svg viewBox="0 0 360 150" width="360" height="150" role="img" aria-label="Neighborhood grid map" style="background:white;border:1px solid var(--aw-border);border-radius:10px;max-width:100%">
        <line x1="20" y1="75" x2="340" y2="75" stroke="#cbd8d4" stroke-width="10"/>
        <rect x="28" y="20" width="64" height="36" rx="6" fill="#dbeafe"/><text x="38" y="42" font-size="11" fill="#13211e">School</text>
        <rect x="138" y="20" width="64" height="36" rx="6" fill="#d1fae5"/><text x="155" y="42" font-size="11" fill="#13211e">Park</text>
        <rect x="248" y="20" width="68" height="36" rx="6" fill="#fef3c7"/><text x="260" y="42" font-size="11" fill="#13211e">Library</text>
        <rect x="44" y="96" width="64" height="36" rx="6" fill="#ffe4e6"/><text x="54" y="118" font-size="11" fill="#13211e">Market</text>
        <rect x="154" y="96" width="64" height="36" rx="6" fill="#e6f4f1"/><text x="168" y="118" font-size="11" fill="#13211e">Clinic</text>
        <rect x="264" y="96" width="72" height="36" rx="6" fill="#f1f5f2"/><text x="272" y="118" font-size="11" fill="#13211e">Bus Stop</text>
        <path d="M${sx} 56 L${sx} 75 L${gx} 75 L${gx} 96" stroke="#0f766e" stroke-width="3" fill="none" stroke-dasharray="5 3"/>
      </svg>`;
    },
    needs_review: true,
  },
  {
    id: "fraction-kitchen",
    gradeBand: "6-8",
    standard: "ELD-MA",
    klu: "Explain",
    skillId: "ELD-MA.EXP.W.T3",
    titleEn: "Fraction Kitchen",
    titleEs: "Cocina de Fracciones",
    controls: [
      {
        id: "batches",
        labelEn: "Split or Scale (1=Half, 2=Normal, 3=Double)",
        labelEs: "Escala (1=Mitad, 2=Normal, 3=Doble)",
        min: 1,
        max: 3,
        defaultValue: 1,
        unit: "",
      },
      {
        id: "cups",
        labelEn: "Base Flour (cups)",
        labelEs: "Harina base (tazas)",
        min: 2,
        max: 6,
        defaultValue: 4,
        unit: " cups",
      },
    ],
    describeState(st) {
      const mult = st.batches === 1 ? 0.5 : st.batches === 3 ? 2 : 1;
      const multLabel =
        st.batches === 1 ? "half (1/2)" : st.batches === 3 ? "double (2×)" : "1 batch";
      const result = (st.cups * mult).toFixed(1).replace(/\.0$/, "");
      return {
        summaryEn: `${st.cups} cups × ${multLabel} = ${result} cups of flour.`,
        promptEn: `You scaled a ${st.cups}-cup recipe by ${multLabel} to get ${result} cups. Explain each calculation step using sequence language (first, next, finally).`,
        promptEs: `Ajustaste una receta de ${st.cups} tazas por ${multLabel} para obtener ${result} tazas. Explica cada paso con palabras de secuencia.`,
        frameEn:
          "First, I started with ___ cups. Next, I multiplied by ___ because ___. Finally, I measured ___ cups.",
      };
    },
    renderSvg(st) {
      const mult = st.batches === 1 ? 0.5 : st.batches === 3 ? 2 : 1;
      const fillW = Math.min(280, Math.round(st.cups * mult * 24));
      return `<svg viewBox="0 0 360 140" width="360" height="140" role="img" aria-label="Fraction Kitchen measuring bar" style="background:white;border:1px solid var(--aw-border);border-radius:10px;max-width:100%">
        <rect x="30" y="45" width="280" height="44" rx="8" fill="#f1f5f2" stroke="#13211e" stroke-width="2"/>
        <rect x="30" y="45" width="${fillW}" height="44" rx="8" fill="#0f766e" fill-opacity="0.8"/>
        <text x="30" y="114" font-size="13" fill="#13211e">Scaled amount: ${(st.cups * mult).toFixed(1).replace(/\.0$/, "")} cups</text>
      </svg>`;
    },
    needs_review: true,
  },
  {
    id: "simple-machines-workshop",
    gradeBand: "6-8",
    standard: "ELD-SC",
    klu: "Argue",
    skillId: "ELD-SC.ARG.W.T3",
    titleEn: "Simple Machines Workshop",
    titleEs: "Taller de Máquinas Simples",
    controls: [
      {
        id: "rampLen",
        labelEn: "Ramp Length (m)",
        labelEs: "Largo de la rampa (m)",
        min: 2,
        max: 8,
        defaultValue: 6,
        unit: "m",
      },
      {
        id: "pulleys",
        labelEn: "Pulley Wheels",
        labelEs: "Ruedas de polea",
        min: 1,
        max: 4,
        defaultValue: 2,
        unit: "",
      },
    ],
    describeState(st) {
      const rampForce = Math.round(60 / (st.rampLen / 2));
      const pulleyForce = Math.round(60 / st.pulleys);
      const winner = rampForce <= pulleyForce ? "the ramp" : "the pulley system";
      return {
        summaryEn: `60 N crate → Ramp force: ${rampForce} N vs Pulley force: ${pulleyForce} N.`,
        promptEn: `Your tests showed ${rampForce} N for the ${st.rampLen}m ramp and ${pulleyForce} N for the ${st.pulleys}-wheel pulley. Compare both and argue which machine is best (${winner}) using evidence.`,
        promptEs: `Tus pruebas mostraron ${rampForce} N en la rampa y ${pulleyForce} N en la polea. Compara ambas y argumenta cuál es mejor con evidencia.`,
        frameEn:
          "I argue that ___ is the best machine because it only required ___ N of force, whereas ___ required ___ N.",
      };
    },
    renderSvg(st) {
      const rampW = 60 + st.rampLen * 20;
      return `<svg viewBox="0 0 360 140" width="360" height="140" role="img" aria-label="Simple machines ramp and pulley comparison" style="background:white;border:1px solid var(--aw-border);border-radius:10px;max-width:100%">
        <polygon points="30,115 ${30 + rampW},115 ${30 + rampW},65" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
        <circle cx="290" cy="40" r="16" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2"/>
        <line x1="290" y1="56" x2="290" y2="96" stroke="#13211e" stroke-width="2"/>
        <rect x="276" y="96" width="28" height="22" fill="#0f766e"/>
        <text x="16" y="134" font-size="11" fill="#13211e">Ramp: ${st.rampLen}m · Pulleys: ${st.pulleys}</text>
      </svg>`;
    },
    needs_review: true,
  },
  {
    id: "timeline-detective",
    gradeBand: "6-8",
    standard: "ELD-SS",
    klu: "Narrate",
    skillId: "ELD-SS.NAR.W.T3",
    titleEn: "Timeline Detective",
    titleEs: "Detective de Líneas de Tiempo",
    controls: [
      {
        id: "era",
        labelEn: "Focus Event (1=Printing Press, 2=Telegraph, 3=Radio, 4=Internet)",
        labelEs: "Evento clave (1=Imprenta, 2=Telégrafo, 3=Radio, 4=Internet)",
        min: 1,
        max: 4,
        defaultValue: 2,
        unit: "",
      },
    ],
    describeState(st) {
      const events = [
        "Printing Press (1440)",
        "Telegraph (1844)",
        "Radio Broadcast (1920)",
        "Public Internet (1990s)",
      ];
      const chosen = events[(st.era || 1) - 1] || events[0];
      return {
        summaryEn: `Highlighted milestone: ${chosen}.`,
        promptEn: `You highlighted the ${chosen} on the communication timeline. Narrate how sharing information changed before and after this milestone using time words.`,
        promptEs: `Destacaste ${chosen} en la línea de tiempo. Narra cómo cambió la comunicación antes y después usando palabras de tiempo.`,
        frameEn:
          "Before the ___, people communicated by ___. After it was invented, ___ changed rapidly. Eventually, ___.",
      };
    },
    renderSvg(st) {
      const idx = (st.era || 1) - 1;
      const pts = [55, 135, 215, 295];
      const labels = ["1440", "1844", "1920", "1990s"];
      return `<svg viewBox="0 0 360 130" width="360" height="130" role="img" aria-label="Communication history timeline" style="background:white;border:1px solid var(--aw-border);border-radius:10px;max-width:100%">
        <line x1="30" y1="65" x2="330" y2="65" stroke="#13211e" stroke-width="3"/>
        ${pts.map((x, i) => `<circle cx="${x}" cy="65" r="${i === idx ? 12 : 7}" fill="${i === idx ? "#be123c" : "#0f766e"}"/><text x="${x - 16}" y="98" font-size="11" fill="#13211e">${labels[i]}</text>`).join("")}
      </svg>`;
    },
    needs_review: true,
  },
]);

export function defaultLabState(lab) {
  const st = {};
  for (const c of lab.controls) st[c.id] = c.defaultValue;
  return st;
}
