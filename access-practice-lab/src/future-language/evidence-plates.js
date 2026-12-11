// Field sketches and data strips appear only when they illustrate the question.
import { html, raw } from "../util.js";

const paper = '<rect width="244" height="88" rx="10" fill="#e9f4ef"/>';
const sun = '<circle cx="197" cy="22" r="11" fill="#e8aa32"/>';
const ground = '<path d="M0 71q54-14 114-5t130-1v23H0Z" fill="#b7d4ae"/>';
const path = '<path d="M18 88q45-25 104-22" fill="none" stroke="#faf7df" stroke-width="13"/>';
const sprout = (x, y, scale) => `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 0V-33" stroke="#285d45" stroke-width="3" /><path d="M0-11q-18-1-18-15 17-1 18 15m0-11q0-14 15-17 3 13-15 17" fill="#388359"/></g>`;
const sketches = {
  garden: [paper + sun + ground + path + sprout(143, 65, .8) + sprout(164, 66, .66), "A wide path curves toward plants in a sunny garden.", "Un camino ancho llega a las plantas en un jardín soleado."],
  growth: [paper + sun + ground + sprout(65, 69, .48) + sprout(164, 66, 1.25) + '<path d="M89 47h40m-8-6 8 6-8 6" stroke="#24455b" fill="none" stroke-width="2.5"/>', "A small sprout grows into a taller plant.", "Un brote pequeño crece y se convierte en una planta más alta."],
  bear: [paper + ground + '<g stroke="#67452c" stroke-width="5" fill="#cf9b66"><rect x="65" y="32" width="113" height="14" rx="2"/><path d="M62 53h121m-106 3v17m94-17v17"/></g><path d="M101 48q0-23 16-23t17 23Z" fill="#b3352e"/><rect x="97" y="44" width="41" height="8" rx="4" fill="#952c29"/><circle cx="117" cy="23" r="5" fill="#f2cb72"/>', "A red hat sits on the seat of a wooden bench.", "Un gorro rojo está sobre el asiento de un banco de madera."],
  tower: [paper + ground + '<g stroke="#374c52" stroke-width="2.5"><rect x="88" y="52" width="71" height="18" rx="2" fill="#e6b14f"/><rect x="99" y="34" width="49" height="18" rx="2" fill="#84b7a5"/><rect x="112" y="17" width="23" height="17" rx="2" fill="#cc7358"/></g>', "Three blocks form a tower with the widest block on the bottom.", "Tres bloques forman una torre con el bloque más ancho abajo."],
  migration: [paper + '<path d="M180 23q-34-13-52 9T70 67m3-12-4 13 15-2" fill="none" stroke="#42655c" stroke-dasharray="4 3" stroke-width="2.5"/><g transform="translate(168 28)" fill="#d98741" stroke="#433d38" stroke-width="2"><path d="M0 1q-25-25-22-5 0 9 18 11-11 14 1 11l4-10q12 13 16 2 0-5-10-7 24-11 8-16-8-3-15 14Z"/><path d="m-3-7 7 20"/></g>', "A butterfly’s route runs south.", "El recorrido de una mariposa va hacia el sur."],
};
const sketchFor = {
  "wk-sunny-garden": "garden", "w1-school-garden": "garden",
  "sk-water-sun-plant": "growth", "s1-sun-water-lab": "growth",
  "ek-lost-teddy": "bear", "e1-build-tower": "tower", "e35-library-helper": "migration",
};

function bars(I, title, values) {
  const max = Math.max(...values.map((item) => item.value));
  return html`<figure class="fl-evidence-chart"><figcaption>${I.T(...title)}</figcaption>
    <ul>${values.map(({ label, value }) => html`<li>
      <span>${I.T(...label)}</span><span class="fl-evidence-track" aria-hidden="true"><i style="width:${100 * value / max}%"></i></span>
      <strong>${value}</strong></li>`)}</ul></figure>`;
}

export function evidencePlate(m, I) {
  const chart = m.interaction?.chart;
  if (chart) {
    const series = chart.series[m.id === "fs68-eco-station" ? 1 : 0];
    return bars(I, [series.labelEn, series.labelEs], series.values.map((value, i) => ({
      label: [chart.xLabels[i], chart.xLabelsEs[i]], value,
    })));
  }
  if (m.id === "w35-neighborhood-garden") {
    return bars(I, ["Hours of direct sunlight per day", "Horas diarias de sol directo"], [
      { label: ["South clearing", "Claro del sur"], value: 7 }, { label: ["North wall", "Muro norte"], value: 2 },
    ]);
  }
  const sketch = sketches[sketchFor[m.id]];
  if (!sketch) return "";
  return html`<svg class="fl-evidence-sketch" viewBox="0 0 244 88" role="img" aria-label="${I.S(sketch[1], sketch[2])}">${raw(sketch[0])}</svg>`;
}
