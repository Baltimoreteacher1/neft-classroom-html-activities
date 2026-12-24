// Percent Rocket's page layout: the question, the sky and the Launch button share one screen.
// Settings move under the play area (the nodes move, so keyboard order follows what is seen).

const STYLE = `
.shell[data-game] .bar{padding:8px 14px;gap:4px 12px}
.shell[data-game] .bar-end,.shell[data-game] #round{display:none}
.shell[data-game] .mission{padding:10px 14px 0;font-size:1.06rem;font-weight:700;line-height:1.35}
.shell[data-game] .mission p{margin:0 0 4px}
.shell[data-game] .mission .hint{font-weight:400;font-size:.95rem;color:var(--warn)}
.shell[data-game] .feedback{min-height:1.5em;padding:2px 14px 4px;font-size:.98rem}
.shell[data-game] .deck{grid-template-columns:1fr;align-content:start;gap:8px;padding:8px 14px 12px}
.dial label{align-items:baseline}
.dial output{font-size:2rem;line-height:1;font-weight:900}
.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.steps.fine{grid-template-columns:repeat(6,1fr)}
.steps button{padding:6px 2px;font-size:1.05rem;font-variant-numeric:tabular-nums}
.shell[data-game] .actions button{flex:1;min-height:52px;font-size:1.2rem}
.foot{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:8px 14px;
  border-top:1px solid var(--edge);background:var(--panel)}
.shell.play[data-game] .stage{aspect-ratio:auto;height:clamp(270px,42svh,480px)}
.launching .feedback,.launching #next,.launching #checkpoint{animation:after-flight 1.7s steps(1,end) both}
@keyframes after-flight{from{opacity:0}to{opacity:1}}
.stage-tag.pct{background:none;border:0;color:#cfe0ff;padding:0 2px}
.stage-tag.gold{background:#f2c15b;border-color:#ffe3a6;color:#17324d}
.stage-tag.teal{border-color:#5fd4d0;color:#c5fbf6}
.stage-tag.you{background:#f7f4ec;border-color:#f7f4ec;color:#17324d}
.stage-tag.last{border-style:dashed;color:#dbe7fa}
.stage-tag.cloud{font-size:clamp(.85rem,2.4cqw,1.1rem);border-color:#f2c15b}
@media (max-width:859px) and (max-height:740px){
  .shell.play[data-game] .stage{height:clamp(210px,33svh,300px)}
  .shell[data-game] .bar{padding:4px 14px}
  .shell[data-game] .mission{padding-top:6px;font-size:.98rem}
  .dial.ctl{padding:6px 10px;gap:4px}
  .dial output{font-size:1.6rem}
}
@media (min-width:860px){
  .shell[data-game]{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(330px,1fr);
    grid-template-areas:"bar bar" "stage mission" "stage feedback" "stage deck" "stage offer" "foot foot" "note note";
    grid-template-rows:auto auto auto auto 1fr auto auto}
  .shell[data-game] .bar{grid-area:bar}
  .shell[data-game] .stage{grid-area:stage;align-self:start}
  .shell[data-game] .mission{grid-area:mission}
  .shell[data-game] .feedback{grid-area:feedback}
  .shell[data-game] .deck{grid-area:deck;border-top:0;background:none}
  .shell[data-game] .offer-slot{grid-area:offer}
  .shell[data-game] .foot{grid-area:foot}
  .shell[data-game] .note{grid-area:note;padding-top:6px}
  .shell.play[data-game] .stage{height:clamp(400px,66svh,560px)}
}
`;

/** The 3D stage adds its "turn motion on" offer under the sky; on a phone it belongs below Launch. */
export function tuckOffer(engine) {
  const slot = engine.shadowRoot.querySelector(".offer-slot");
  const foot = engine.shadowRoot.querySelector(".foot");
  if (slot && slot.nextElementSibling !== foot) foot.before(slot);
}

export function arrange(engine) {
  const root = engine.shadowRoot;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(STYLE);
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  const foot = document.createElement("div");
  foot.className = "foot";
  foot.append(root.querySelector(".tools"), root.querySelector(".campaign"));
  engine.$("deck").after(foot);
}
