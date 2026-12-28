// The engine shell's own words (English and Spanish) and its shadow-root stylesheet.

export const CHROME = {
  en: {
    tier0: "Independent",
    tier1: "Guided",
    tier2: "Hands-on",
    tierGroup: "Support level",
    tierLocked: "Opens after a try",
    lang: "Español",
    langName: "Cambiar a español",
    soundOn: "Sound on",
    soundOff: "Sound off",
    next: "Next machine",
    round: "Machine {n}",
    level: "Level {n} of 4",
    levelProgress: "Level {level} · {done} of 3 machines",
    checkpoint: "Sector restored · Level {level} unlocked!",
    masteryCheckpoint: "Elite circuit cleared · A fresh wave is ready!",
    cores: "Energy cores: {n}",
    streak: "Streak: {n}",
    fever: "🔥 Fever {n}×",
    shieldSaved: " 🛡️ Shield saved your streak!",
    saved: "Progress saves on this device.",
    notSaved: "Progress stays for this visit only.",
    solvedAt: "Solved. {stars} energy cores earned.",
    tierOpened: "Guided support is ready if you want it.",
    tier2Opened: "Hands-on support is ready if you want it.",
    tierNow: "Support level: {name}.",
    controls: "Machine controls",
    status: "Status",
    inspectScene: "Drag the model to rotate it. Use the arrow keys to look around; Home resets the view.",
  },
  es: {
    tier0: "Independiente",
    tier1: "Guiado",
    tier2: "Manos a la obra",
    tierGroup: "Nivel de apoyo",
    tierLocked: "Se abre después de un intento",
    lang: "English",
    langName: "Switch to English",
    soundOn: "Sonido activado",
    soundOff: "Sonido apagado",
    next: "Siguiente máquina",
    round: "Máquina {n}",
    level: "Nivel {n} de 4",
    levelProgress: "Nivel {level} · {done} de 3 máquinas",
    checkpoint: "¡Sector restaurado · Nivel {level} desbloqueado!",
    masteryCheckpoint: "¡Circuito de élite completado · comienza otra ronda!",
    cores: "Núcleos de energía: {n}",
    streak: "Racha: {n}",
    fever: "🔥 ¡Fiebre {n}×!",
    shieldSaved: " 🛡️ ¡Tu escudo salvó tu racha!",
    saved: "El progreso se guarda en este dispositivo.",
    notSaved: "El progreso queda solo durante esta visita.",
    solvedAt: "Resuelto. Ganaste {stars} núcleos de energía.",
    tierOpened: "El apoyo guiado está listo si lo quieres.",
    tier2Opened: "El apoyo manos a la obra está listo si lo quieres.",
    tierNow: "Nivel de apoyo: {name}.",
    controls: "Controles de la máquina",
    status: "Estado",
    inspectScene: "Arrastra el modelo para girarlo. Usa las flechas para mirar alrededor; Inicio restaura la vista.",
  },
};

/** @param {number} width widest the machine grows, in CSS pixels */
export const shellStyle = (width) => `
:host{--bg:#0b1220;--panel:#111a2e;--rail:#1c2a45;--edge:#2c3e63;--ink:#e8eefc;--muted:#a9b6d3;--accent:#46c2b8;--warn:#f2b45a;--ok:#7bdc8f;--focus:#ffd166;
  display:block;max-width:${width}px;margin:0 auto;color:var(--ink);font:16px/1.45 "Atkinson Hyperlegible",system-ui,sans-serif}
*{box-sizing:border-box}
[hidden]{display:none!important}
.shell{background:var(--bg);border:1px solid var(--edge);border-radius:24px;overflow:hidden;transition:border-color .25s ease,box-shadow .25s ease;box-shadow:0 28px 80px rgba(0,0,0,.28)}
.shell[data-game="u2-circuit-breaker"]{--accent:#ffc56d;--focus:#fff0bd}
.shell[data-game="u2-pulse-matrix"]{--accent:#73e7dc;--focus:#c8fff8}
.shell[data-game="u3-ratio-mixer"]{--accent:#71e2c1;--focus:#c2ffe8}
.shell[data-game="u4-percent-cylinder"]{--accent:#68dded;--focus:#d0fbff}
.shell[data-game="u5-polyhedral-forge"]{--accent:#ffce72;--focus:#fff0bd}
.shell[data-game="u6-kinetic-slicer"]{--accent:#8de8d3;--focus:#c7fff0}
.shell[data-game="u6-assembly-matrix"]{--accent:#83e3a7;--focus:#d3ffe0}
.shell[data-game="u7-abyssal-drift"]{--accent:#65dfec;--focus:#c9fbff}
.shell[data-game="u8-aero-torque"]{--accent:#ffd16e;--focus:#fff1be}
.shell[data-game="u9-flux-plotter"]{--accent:#85e7d3;--focus:#d1fff5}
.shell.fever{border-color:#facc15;box-shadow:0 0 22px rgba(250,204,21,.22)}
.streak-pill{color:#fde68a;font-weight:800}
.bar{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--panel);border-bottom:1px solid var(--edge)}
h1{font-size:1.15rem;margin:0;letter-spacing:.02em}
.meta{display:flex;gap:12px;flex-wrap:wrap;color:var(--muted);font-size:.9rem}
.bar-end{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.game-3d{width:154px;height:116px;flex:0 0 154px;overflow:hidden;border:1px solid rgba(112,218,221,.42);border-color:var(--accent);border-radius:18px;background:radial-gradient(ellipse at 50% 44%,rgba(34,57,88,.94),#080e1b 76%);box-shadow:inset 0 0 30px rgba(86,181,220,.16),0 12px 32px rgba(0,0,0,.3)}
.game-3d canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}
.game-3d canvas:active{cursor:grabbing}
.game-3d canvas:focus-visible{outline:3px solid var(--focus);outline-offset:-4px}
.campaign{display:flex;align-items:center;gap:8px;flex:1 1 100%;color:var(--muted);font-size:.85rem}
.campaign-label{margin:0;min-width:170px}
.campaign-track{display:flex;gap:4px;width:min(220px,100%)}
.campaign-track i{height:8px;flex:1;border-radius:99px;background:var(--rail);border:1px solid var(--edge);transition:background .18s ease,box-shadow .18s ease}
.campaign-track i[aria-current="step"]{background:var(--accent);border-color:var(--accent);box-shadow:0 0 10px rgba(70,194,184,.45)}
.campaign-track i[data-complete="true"]{background:var(--ok);border-color:var(--ok)}
.checkpoint{margin:0;color:var(--warn);font-weight:800}
.checkpoint.pop{animation:checkpoint-pop .42s ease-out}
@keyframes checkpoint-pop{0%{transform:scale(.94);opacity:.35}55%{transform:scale(1.04);opacity:1}100%{transform:scale(1)}}
.tools{display:flex;gap:8px;flex-wrap:wrap}
.stage{position:relative;aspect-ratio:16/9;background:#050a14}
canvas{display:block;width:100%;height:100%}
.mission{padding:12px 16px 4px;font-size:1.05rem}
.mission p{margin:0 0 6px}
.feedback{min-height:1.6em;padding:0 16px 8px;color:var(--warn)}
.feedback.ok{color:var(--ok)}
.deck{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;padding:12px 16px 16px;background:linear-gradient(#0f1830,#0c1427);border-top:1px solid var(--edge)}
.ctl{display:flex;flex-direction:column;gap:6px;background:var(--rail);border:1px solid var(--edge);border-radius:12px;padding:10px 12px}
.ctl label{font-weight:700;font-size:.95rem;display:flex;justify-content:space-between;gap:8px}
.ctl output{font-variant-numeric:tabular-nums;color:var(--accent)}
input[type=range]{width:100%;min-height:44px;accent-color:var(--accent);background:transparent}
button{min-height:44px;min-width:44px;padding:8px 16px;border-radius:10px;border:2px solid var(--edge);background:#22345a;color:var(--ink);font:inherit;font-weight:700;cursor:pointer}
button.primary{background:var(--accent);border-color:var(--accent);color:#04201d}
button[aria-pressed=true]{border-color:var(--accent)}
button:disabled{opacity:.45;cursor:not-allowed}
.actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center;grid-column:1/-1}
fieldset{border:1px solid var(--edge);border-radius:10px;padding:4px 8px;margin:0;display:flex;gap:4px;flex-wrap:wrap}
legend{font-size:.8rem;color:var(--muted);padding:0 4px}
.tier{display:flex;align-items:center;gap:4px;min-height:44px;padding:0 8px;border-radius:8px}
.tier input{width:20px;height:20px;accent-color:var(--accent)}
.tier input:disabled+span{opacity:.5}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.note{color:var(--muted);font-size:.85rem;padding:0 16px 12px}
@media (forced-colors:active){button,.ctl,fieldset{border:1px solid CanvasText}}
@media(max-width:720px){.bar{align-items:flex-start}.bar-end{width:100%;justify-content:space-between}.campaign-label{min-width:0}.campaign-track{flex:1}.game-3d{width:116px;height:94px;flex-basis:116px}}
@media(max-width:420px){.game-3d{width:88px;height:80px;flex-basis:88px}.tools{gap:6px}}
@media(prefers-reduced-motion:reduce){.campaign-track i,.checkpoint.pop{animation:none;transition:none}}
`;
