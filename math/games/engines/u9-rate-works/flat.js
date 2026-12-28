import { MACHINES, MACHINE_BY_ID } from "./content.js";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// The 2D fallback: the same machine parts, drawn flat. Used when WebGL is
// missing or the student picks the flat view. Same API as the 3D world.
export function flatDiagram(host, isReduced) {
  host.hidden = false;
  const partSvg = {
    lever: '<g data-part="lever"><rect x="40" y="70" width="12" height="80" rx="4"/><circle cx="46" cy="66" r="11"/></g>',
    gear: '<g data-part="gear"><circle cx="180" cy="115" r="26"/><circle class="hole" cx="180" cy="115" r="8"/></g>',
    hopper: '<g data-part="hopper"><path d="M268 80 L322 80 L306 128 L284 128 Z"/></g>',
    table:
      '<g data-part="table"><rect x="62" y="150" width="62" height="50" rx="3"/><line x1="70" y1="164" x2="116" y2="164"/><line x1="70" y1="176" x2="116" y2="176"/><line x1="70" y1="188" x2="116" y2="188"/></g>',
    plotter:
      '<g data-part="plotter"><rect x="146" y="22" width="68" height="46" rx="4"/><circle class="dot" cx="162" cy="56" r="3"/><circle class="dot" cx="178" cy="46" r="3"/><circle class="dot" cx="194" cy="36" r="3"/></g>',
    console: '<g data-part="console"><rect x="236" y="150" width="60" height="44" rx="4"/></g>',
  };
  const labels = {
    lever: [46, 44, "Crank lever"],
    gear: [180, 160, "Gear"],
    hopper: [295, 70, "Output hopper"],
    table: [93, 214, "Logbook"],
    plotter: [180, 14, "Plotter screen"],
    console: [266, 210, "Console"],
  };
  let machine = "lantern";
  let restored = new Set();
  let lit = null;
  function draw() {
    const m = MACHINE_BY_ID[machine] || MACHINES[0];
    host.innerHTML = `<figure class="rw-flat-fig">
<svg viewBox="0 0 360 230" class="rw-flat-svg${restored.has(machine) ? " restored" : ""}" aria-hidden="true">
<rect class="base" x="60" y="128" width="240" height="22" rx="6"/>
<rect class="body" x="120" y="74" width="120" height="58" rx="18"/>
<circle class="lamp" cx="180" cy="90" r="0"/>
${Object.values(partSvg).join("")}
${Object.entries(labels)
  .map(([id, [x, y, t]]) => `<text class="lbl" data-for="${id}" x="${x}" y="${y}" text-anchor="middle">${t}</text>`)
  .join("")}
</svg>
<figcaption>${esc(m.name)}${restored.has(machine) ? " · running" : ""}</figcaption></figure>
<p class="rw-lamps" aria-hidden="true">${MACHINES.map((x) => `<span class="${restored.has(x.id) ? "on" : ""}" title="${esc(x.name)}"></span>`).join("")}</p>`;
    if (lit) host.querySelectorAll(`[data-part="${lit}"], [data-for="${lit}"]`).forEach((n) => n.classList.add("on"));
  }
  const pulse = (cls, ms) =>
    new Promise((r) => {
      const svg = host.querySelector("svg");
      if (!svg || isReduced()) return r();
      svg.classList.add(cls);
      setTimeout(() => {
        svg.classList.remove(cls);
        r();
      }, ms);
    });
  draw();
  return {
    focus(id) {
      machine = id || "lantern";
      draw();
      return Promise.resolve();
    },
    highlightPart(id, part) {
      machine = id || machine;
      lit = part;
      draw();
    },
    crank: () => pulse("crank", 450),
    emit: () => Promise.resolve(),
    run: () => pulse("crank", 450),
    shift: () => pulse("crank", 450),
    jam: () => pulse("jam", 500),
    restore(id) {
      restored.add(id);
      draw();
      return pulse("glow", 600);
    },
    setRestored(ids) {
      restored = new Set(ids);
      draw();
    },
    sail: () => Promise.resolve(),
    clearCrates() {},
    setReduced() {},
    dispose() {
      host.innerHTML = "";
      host.hidden = true;
    },
  };
}
