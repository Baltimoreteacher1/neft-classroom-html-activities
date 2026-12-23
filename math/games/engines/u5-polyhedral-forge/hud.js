// Forge Run's readouts over the play field: prompt, hint, hearts, crystals, streak and win banner.
// Plain DOM so text stays sharp at any size. Screen readers get the same words from the canvas
// label and live regions, so this layer is hidden from them.
import { stageLayer } from "../core/stage3d.js";

const STYLE = `
.forge-hud{container-type:inline-size;display:flex;flex-direction:column;justify-content:space-between}
.forge-top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:8px}
.forge-card,.forge-stats{background:rgba(6,11,26,.84);border:1px solid rgba(255,206,114,.35);border-radius:14px;padding:6px 12px}
.forge-card{min-width:0;border-left:4px solid #ffce72}
.forge-hud p{margin:0}
.forge-prompt{font-weight:800;font-size:clamp(.8rem,2.1cqw,1.2rem);line-height:1.3;color:#f4f7ff}
.forge-hint{font-weight:700;font-size:clamp(.72rem,1.7cqw,1rem);color:#8ee8dc}
.forge-stats{display:flex;flex-direction:column;align-items:flex-end;white-space:nowrap;font-weight:800;font-size:clamp(.72rem,1.7cqw,1rem)}
.forge-hearts{color:#ffb8c3}
.forge-gems{color:#ffe58a}
.forge-combo{font-size:clamp(.75rem,1.8cqw,1.05rem);color:#a9ffec;font-weight:900}
.forge-foot{display:flex;flex-direction:column;align-items:center;gap:2px;padding:0 8px 2.5%;text-align:center}
.forge-win{font-weight:900;font-size:clamp(1.2rem,4cqw,2.3rem);color:#fff1a3;text-shadow:0 0 18px rgba(255,190,70,.85),0 2px 4px #000;letter-spacing:.04em}
.shell.play:not(.calm) .forge-win:not(:empty){animation:forge-win .6s cubic-bezier(.2,1.6,.4,1)}
@keyframes forge-win{from{transform:scale(.4);opacity:0}}
@container (max-width:560px){.forge-top{flex-direction:column;gap:4px;padding:5px}.forge-card{align-self:stretch;padding:4px 8px}
  .forge-stats{flex-direction:row;gap:12px;align-self:flex-end;padding:2px 10px}}
`;

export function createHud(engine) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLE);
  engine.shadowRoot.adoptedStyleSheets = [...engine.shadowRoot.adoptedStyleSheets, sheet];
  const layer = stageLayer(engine, "forge-hud");
  layer.innerHTML = `
    <div class="forge-top">
      <div class="forge-card"><p class="forge-prompt"></p><p class="forge-hint"></p></div>
      <div class="forge-stats"><span class="forge-hearts"></span><span class="forge-gems"></span></div>
    </div>
    <div class="forge-foot"><p class="forge-win"></p><p class="forge-combo"></p></div>`;
  const slot = (name) => layer.querySelector(`.forge-${name}`);
  const slots = Object.fromEntries(
    ["prompt", "hint", "hearts", "gems", "win", "combo"].map((name) => [name, slot(name)]),
  );
  return {
    /** @param {Record<string, string>} values text per slot */
    paint(values) {
      for (const [name, text] of Object.entries(values))
        if (slots[name].textContent !== text) slots[name].textContent = text;
    },
  };
}
