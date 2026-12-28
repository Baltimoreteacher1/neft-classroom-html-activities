// Shell chrome for the Math Gaming Runtime: the shared strings (EN/ES), the
// stylesheet and the shadow-DOM template. The stage owns the viewport; every
// other surface is an overlay that appears only when it is needed.

import { PAL } from "./palette.js";
import { BASE_H, BASE_W } from "./layout.js";

// The stage's size in world units. Live bindings: the shell sets them from
// layout.js when the screen changes shape, and every game's drawing follows.
export let W = BASE_W;
export let H = BASE_H;
export function setView(w, h) {
  W = w;
  H = h;
}

export const CHROME = {
  en: {
    start: "Start",
    continue: "Continue",
    newGame: "Start over",
    resume: "Resume",
    restart: "Restart level",
    checkpoint: "Back to checkpoint",
    settings: "Settings",
    controls: "Controls",
    close: "Close",
    back: "Back",
    pause: "Pause",
    paused: "Paused",
    lang: "Español",
    langName: "Cambiar a español",
    sfx: "Effects",
    music: "Music",
    voice: "Spoken directions",
    reduced: "Reduced motion",
    lowfx: "Low graphics",
    contrast: "High contrast",
    guide: "Guide me there",
    guideHelp: "Wren travels to the next machine alone. You make every math decision.",
    remap: "Press a key for {action}",
    aLEFT: "Left",
    aRIGHT: "Right",
    aUP: "Up",
    aDOWN: "Down",
    aJUMP: "Jump",
    aDASH: "Dash",
    aACT: "Use",
    use: "Use",
    usePrompt: "{key} · {what}",
    goTo: "Go to: {what}",
    timeMachine: "Time Machine",
    rewind: "Rewind",
    rewindTo: "Rewind to before “{label}”",
    rewound: "Rewound. The first path is saved. Try a different idea.",
    timelineEmpty: "No decisions yet. Every math decision you make lands here.",
    timelineHelp: "Each mark is a math decision. Pick one to go back to just before it.",
    branch: "Path {n}",
    thisPath: "You are here",
    compare: "Compare paths",
    comparePick: "Pick another path to compare with this one.",
    replay: "Replay this path",
    replaying: "Replaying your path…",
    stopReplay: "Stop replay",
    worked: "worked",
    failed: "did not work",
    pending: "in progress",
    firstFail: "This is the step that changed the result.",
    shift: "Reality Shift",
    shiftOpen: "Open a second reality",
    shiftSwitch: "Switch reality",
    shiftClose: "Return to the first reality",
    realityA: "First reality",
    realityB: "Shifted reality",
    investigate: "Investigate",
    changed: "What changed",
    invariant: "What stayed the same",
    predict: "Make a prediction",
    predictLocked: "Prediction saved. Watch what happens.",
    predictHeld: "Your prediction held.",
    predictOff: "The world did something else. What changed your mind?",
    explain: "Explain",
    explainHelp: "Say it your way. A sentence starter is there if you want one.",
    explainSave: "Save my explanation",
    explainSkip: "Not now",
    levelDone: "Level complete",
    next: "Next level",
    finish: "Finish",
    replayLevel: "Play this level again",
    allDone: "You finished every level.",
    evDecisions: "Math decisions: {n}",
    evRevised: "Ideas you fixed: {n}",
    evPredict: "Predictions: {n}",
    evTransfer: "Ori passed a new task: {n}",
    evDemos: "Things you showed Ori: {n}",
    evExplain: "Explanations you wrote: {n}",
    evIndependent: "On your own: {n}",
    saved: "Progress saves on this device.",
    notSaved: "Progress stays for this visit only.",
    checkpointHit: "Checkpoint",
    levelOf: "Level {n} of {total}",
    skip: "Skip to the game",
    loading: "Loading…",
    oriName: "Ori",
    wrenName: "Wren",
    touchPad: "Touch controls",
    mapTitle: "Levels",
    locked: "Finish the level before this one to open it.",
    howTo: "How to play",
    moveHint: "Move: arrow keys or A / D. Jump: Space. Dash: Shift. Use: E.",
    calm: "There is no clock. Take the time you need.",
  },
  es: {
    start: "Comenzar",
    continue: "Continuar",
    newGame: "Empezar de nuevo",
    resume: "Seguir",
    restart: "Reiniciar nivel",
    checkpoint: "Volver al punto de control",
    settings: "Ajustes",
    controls: "Controles",
    close: "Cerrar",
    back: "Atrás",
    pause: "Pausa",
    paused: "En pausa",
    lang: "English",
    langName: "Switch to English",
    sfx: "Efectos",
    music: "Música",
    voice: "Instrucciones habladas",
    reduced: "Menos movimiento",
    lowfx: "Gráficos simples",
    contrast: "Alto contraste",
    guide: "Llévame allí",
    guideHelp: "Wren viaja sola hasta la próxima máquina. Tú tomas cada decisión matemática.",
    remap: "Presiona una tecla para {action}",
    aLEFT: "Izquierda",
    aRIGHT: "Derecha",
    aUP: "Arriba",
    aDOWN: "Abajo",
    aJUMP: "Saltar",
    aDASH: "Impulso",
    aACT: "Usar",
    use: "Usar",
    usePrompt: "{key} · {what}",
    goTo: "Ir a: {what}",
    timeMachine: "Máquina del Tiempo",
    rewind: "Rebobinar",
    rewindTo: "Rebobinar hasta antes de «{label}»",
    rewound: "Rebobinaste. El primer camino quedó guardado. Prueba otra idea.",
    timelineEmpty: "Aún no hay decisiones. Cada decisión matemática aparece aquí.",
    timelineHelp: "Cada marca es una decisión matemática. Elige una para volver justo antes.",
    branch: "Camino {n}",
    thisPath: "Estás aquí",
    compare: "Comparar caminos",
    comparePick: "Elige otro camino para compararlo con este.",
    replay: "Repetir este camino",
    replaying: "Repitiendo tu camino…",
    stopReplay: "Detener",
    worked: "funcionó",
    failed: "no funcionó",
    pending: "en curso",
    firstFail: "Este es el paso que cambió el resultado.",
    shift: "Cambio de Realidad",
    shiftOpen: "Abrir una segunda realidad",
    shiftSwitch: "Cambiar de realidad",
    shiftClose: "Volver a la primera realidad",
    realityA: "Primera realidad",
    realityB: "Realidad cambiada",
    investigate: "Investigar",
    changed: "Lo que cambió",
    invariant: "Lo que quedó igual",
    predict: "Haz una predicción",
    predictLocked: "Predicción guardada. Mira lo que pasa.",
    predictHeld: "Tu predicción se cumplió.",
    predictOff: "El mundo hizo otra cosa. ¿Qué te hizo cambiar de idea?",
    explain: "Explica",
    explainHelp: "Dilo a tu manera. Hay un inicio de oración si lo quieres.",
    explainSave: "Guardar mi explicación",
    explainSkip: "Ahora no",
    levelDone: "Nivel completado",
    next: "Siguiente nivel",
    finish: "Terminar",
    replayLevel: "Jugar este nivel otra vez",
    allDone: "Terminaste todos los niveles.",
    evDecisions: "Decisiones matemáticas: {n}",
    evRevised: "Ideas que corregiste: {n}",
    evPredict: "Predicciones: {n}",
    evTransfer: "Ori resolvió una tarea nueva: {n}",
    evDemos: "Cosas que le mostraste a Ori: {n}",
    evExplain: "Explicaciones que escribiste: {n}",
    evIndependent: "Por tu cuenta: {n}",
    saved: "El progreso se guarda en este dispositivo.",
    notSaved: "El progreso queda solo durante esta visita.",
    checkpointHit: "Punto de control",
    levelOf: "Nivel {n} de {total}",
    skip: "Ir al juego",
    loading: "Cargando…",
    oriName: "Ori",
    wrenName: "Wren",
    touchPad: "Controles táctiles",
    mapTitle: "Niveles",
    locked: "Termina el nivel anterior para abrir este.",
    howTo: "Cómo jugar",
    moveHint: "Mover: flechas o A / D. Saltar: Espacio. Impulso: Shift. Usar: E.",
    calm: "No hay reloj. Tómate el tiempo que necesites.",
  },
};

export const STYLE = `
:host{--navy:${PAL.navy};--navy2:${PAL.navy2};--navy3:${PAL.navy3};--teal:${PAL.teal};--glow:${PAL.tealGlow};--gold:${PAL.gold};--terra:${PAL.terra};--sage:${PAL.sage};--cream:${PAL.cream};--ink:${PAL.ink};--muted:${PAL.muted};--ok:${PAL.ok};--focus:#ffd166;
  display:block;color:var(--ink);font:16px/1.45 "Atkinson Hyperlegible",system-ui,sans-serif}
*{box-sizing:border-box}
[hidden]{display:none!important}
.frame{position:relative;width:min(100vw,calc(100dvh*16/9));margin:0 auto;aspect-ratio:16/9;background:#04141c;overflow:hidden;overflow:clip;container-type:inline-size}
canvas{display:block;width:100%;height:100%;outline:none}
canvas:focus-visible{box-shadow:inset 0 0 0 3px var(--focus)}
/* Buttons are enamel keys: a lit top edge, a thick bottom one, and they go down when pressed. */
button{font:inherit;font-weight:700;color:var(--ink);background:linear-gradient(180deg,#215069,#143a50 55%,#0f2e41);border:1px solid #2f667f;border-radius:12px;min-height:44px;min-width:44px;padding:8px 16px;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,248,224,.28),0 3px 0 #061b27,0 6px 14px rgba(2,13,18,.35);transition:transform .08s,box-shadow .08s,filter .12s}
button:hover:not(:disabled){filter:brightness(1.12)}
button:active:not(:disabled){transform:translateY(3px);box-shadow:inset 0 1px 0 rgba(255,248,224,.18),0 0 0 #061b27}
button.primary{background:linear-gradient(180deg,#7fe6da,#2fb8b0 52%,#1fa6a2);border-color:#8df0e4;color:#04201d;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 3px 0 #0b5a57,0 6px 14px rgba(2,13,18,.35)}
button.gold{background:linear-gradient(180deg,#ffdc8a,#f2b84b 55%,#e0a236);border-color:#ffe2a0;color:#2a1a02;box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 3px 0 #87590f,0 6px 14px rgba(2,13,18,.35)}
button.ghost{background:transparent;box-shadow:none}
button[aria-pressed=true]{border-color:var(--glow);box-shadow:0 0 0 1px var(--glow) inset}
button:disabled{opacity:.45;cursor:not-allowed}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
/* HUD: minimal, at the edges */
.hud{position:absolute;inset:0;pointer-events:none;display:grid;grid-template:auto 1fr auto/1fr auto;padding:1.2cqw;gap:1cqw}
.hud>*{pointer-events:auto}
.objective{grid-area:1/1;justify-self:start;max-width:62cqw;background:linear-gradient(90deg,rgba(7,27,38,.92),rgba(7,27,38,.8));border:1px solid rgba(47,102,127,.6);border-left:4px solid var(--gold);border-radius:4px 14px 14px 4px;padding:.7cqw 1.5cqw;font-size:clamp(14px,1.75cqw,19px);font-weight:700;box-shadow:0 4px 16px rgba(2,13,18,.35)}
.objective small{display:block;color:var(--muted);font-weight:400;font-size:max(14px,.76em)}
.tools{grid-area:1/2;display:flex;gap:.8cqw;align-items:flex-start}
.tools button{padding:6px 12px;font-size:clamp(14px,1.5cqw,15px)}
.reality{grid-area:2/1;align-self:start;justify-self:start;background:rgba(7,27,38,.82);border:1px solid var(--terra);border-radius:999px;padding:.3cqw 1.2cqw;font-size:clamp(14px,1.4cqw,15px);font-weight:700;color:var(--gold)}
.caption{grid-area:3/1/4/3;justify-self:center;max-width:78cqw;display:flex;gap:12px;align-items:center;background:linear-gradient(180deg,rgba(18,52,74,.95),rgba(7,27,38,.95));border:1px solid rgba(47,102,127,.8);border-radius:22px 22px 22px 6px;padding:.6cqw 1.6cqw .6cqw .7cqw;font-size:clamp(15px,1.75cqw,20px);line-height:1.35;box-shadow:inset 0 1px 0 rgba(255,248,224,.16),0 8px 26px rgba(2,13,18,.45);animation:say .26s cubic-bezier(.2,1.5,.5,1)}
@keyframes say{from{transform:translateY(14px) scale(.96)}to{transform:none}}
.caption svg{flex:0 0 auto;width:clamp(38px,3.8cqw,52px);height:clamp(38px,3.8cqw,52px);display:none}
.caption.ori svg.fOri,.caption.wren svg.fWren{display:block}
.caption:not(.ori):not(.wren){padding-left:1.6cqw}
.caption b{color:var(--gold);white-space:nowrap}
.caption.ori b{color:var(--glow)}
.prompt{position:absolute;left:50%;bottom:15%;transform:translateX(-50%);background:linear-gradient(180deg,#1d4a61,#0b2a3a);border:2px solid var(--gold);border-radius:999px;padding:6px 20px;font-weight:700;font-size:clamp(14px,1.6cqw,16px);pointer-events:auto;cursor:pointer;color:var(--ink)}
.toast{position:absolute;left:50%;top:16%;transform:translateX(-50%);background:rgba(7,27,38,.92);border:1px solid var(--gold);border-radius:12px;padding:8px 18px;font-weight:700;color:var(--gold)}
/* Touch controls */
.touch{position:absolute;inset:auto 0 0 0;display:flex;justify-content:space-between;padding:2cqw;pointer-events:none}
.touch div{display:flex;gap:1.4cqw;pointer-events:auto}
.touch button{width:clamp(52px,9cqw,76px);height:clamp(52px,9cqw,76px);border-radius:50%;background:rgba(18,52,74,.6);font-size:1.3em;touch-action:none;user-select:none;-webkit-user-select:none}
.prompt:active:not(:disabled){transform:translate(-50%,3px)}
/* Overlays: title, pause, panels */
.veil{position:absolute;inset:0;display:grid;place-items:center;background:rgba(3,16,22,.72);padding:2cqw;overflow:auto}
/* The title is the living scene with the hero in it; the words stand beside, over a soft shade. */
.veil.title{place-items:center end;padding:3cqw 5cqw;background:linear-gradient(90deg,rgba(3,16,22,0) 34%,rgba(3,16,22,.72) 60%,rgba(3,16,22,.86))}
.frame[data-title=left] .veil.title{place-items:center start;background:linear-gradient(270deg,rgba(3,16,22,0) 34%,rgba(3,16,22,.72) 62%,rgba(3,16,22,.86))}
.veil.done{place-items:center end;padding:2cqw 3.4cqw;background:linear-gradient(90deg,rgba(3,16,22,0) 40%,rgba(3,16,22,.66))}
.card{width:min(92cqw,560px);max-height:100%;overflow:auto;background:radial-gradient(circle at 14px 14px,#e9c67a 0 2px,#7a5a22 2.6px 4px,transparent 4.6px),radial-gradient(circle at calc(100% - 14px) 14px,#e9c67a 0 2px,#7a5a22 2.6px 4px,transparent 4.6px),linear-gradient(180deg,#17415a,#0d2b3d 40%,#0a2230);border:1px solid #3a7690;border-radius:18px;padding:clamp(14px,2.4cqw,28px);box-shadow:inset 0 1px 0 rgba(255,248,224,.25),0 0 0 4px rgba(6,27,39,.85),0 22px 60px rgba(0,0,0,.55);animation:rise .32s cubic-bezier(.2,1.3,.4,1)}
@keyframes rise{from{transform:translateY(22px) scale(.97)}to{transform:none}}
.veil.done .card{width:min(44cqw,480px)}
.frame[data-view=stack] .veil.done .card{width:100%}
.eyebrow{color:var(--gold);font-weight:700}
.card h2.big{font-size:clamp(26px,3.6cqw,44px);line-height:1;margin:0 0 .4em;color:#fff6e0;text-shadow:0 2px 0 #b9782a}
.found{font-size:1.12em;color:var(--cream);background:#061b27;border-left:4px solid var(--teal);border-radius:4px 12px 12px 4px;padding:10px 14px}
.tally{list-style:none;margin:12px 0 16px;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.tally li{background:rgba(111,227,216,.12);border-radius:999px;padding:4px 12px;font-size:15px}
.card.wide{width:min(94cqw,760px)}
.card h2{margin:0 0 .5em;font-size:clamp(18px,2.6cqw,26px);letter-spacing:.01em}
.card h3{margin:1em 0 .4em;font-size:1rem;color:var(--gold)}
.card p{margin:.4em 0}
.titleblock{width:min(46cqw,620px);text-align:left}
.titleblock h1{margin:0;font-size:clamp(28px,5.6cqw,78px);line-height:.98;letter-spacing:.005em;font-weight:800;text-wrap:balance;color:#fff6e0;text-shadow:0 2px 0 #b9782a,0 5px 0 rgba(4,20,28,.75),0 14px 34px rgba(0,0,0,.55)}
.titleblock .row.center{justify-content:flex-start}
.titleblock #start{min-height:56px;padding:10px 34px;font-size:1.25em;border-radius:16px}
.titleblock .levels{margin-top:18px}
.titleblock .muted{margin:.7em 0 0;color:#cfe0e4;font-size:15px}
.titleblock h1 span{color:var(--gold)}
.titleblock p{color:var(--cream);font-size:clamp(15px,1.75cqw,21px);line-height:1.4;margin:.8em 0 1.2em;max-width:42ch}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.row.center{justify-content:center}
.stack{display:grid;gap:10px}
.muted{color:var(--muted);font-size:.9em}
.field{display:grid;grid-template-columns:1fr auto;gap:6px 12px;align-items:center;padding:6px 0;border-bottom:1px solid rgba(169,194,205,.15)}
.field input[type=range]{width:min(42cqw,220px);min-height:44px;accent-color:var(--teal)}
.field input[type=checkbox]{width:24px;height:24px;accent-color:var(--teal)}
.keys{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
/* Instrument panel: the mathematics, docked to the side of the stage */
.panel{position:absolute;top:0;right:0;bottom:0;width:min(46cqw,430px);min-width:min(100%,300px);background:linear-gradient(90deg,rgba(2,13,18,.5),transparent 14px),linear-gradient(180deg,#17415a,#0d2b3d 45%,#0a2230);border-left:4px solid #c9932f;box-shadow:inset 2px 0 0 rgba(255,226,170,.5),-14px 0 40px rgba(2,13,18,.45);padding:clamp(12px,1.8cqw,24px);overflow:auto;display:flex;flex-direction:column;gap:12px;animation:slide .24s cubic-bezier(.2,1.1,.4,1)}
@keyframes slide{from{transform:translateX(36px)}to{transform:none}}
.panel h2{margin:0;font-size:clamp(17px,2.2cqw,22px)}
.panel .math{font-size:clamp(20px,3.2cqw,32px);font-weight:700;font-variant-numeric:tabular-nums;text-align:center;background:linear-gradient(180deg,#061b27,#0c2c3c);border:1px solid #2f667f;box-shadow:inset 0 3px 10px rgba(0,0,0,.5);border-radius:12px;padding:10px;min-height:2.2em}
.panel .math sup{font-size:.62em;color:var(--gold)}
.panel .note{color:var(--cream);font-size:.95em}
.stepper{display:grid;grid-template-columns:1fr auto auto auto;gap:8px;align-items:center}
.stepper button{border-radius:50%;width:52px;height:52px;padding:0;font-size:1.5em;line-height:1}
.stepper output{min-width:2.4em;text-align:center;font-size:1.75em;padding:2px 0;border-radius:10px;background:#061b27;box-shadow:inset 0 3px 8px rgba(0,0,0,.55);font-weight:700;font-variant-numeric:tabular-nums;color:var(--glow)}
.slotrow{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center}
.panel select{min-height:44px;padding:6px 10px;font:inherit;font-weight:700;color:var(--cream);background:var(--navy);border:1px solid var(--navy3);border-radius:10px}
.panel select:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chips button{padding:6px 12px}
.model{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;min-height:48px;background:var(--navy);border:1px dashed var(--navy3);border-radius:12px;padding:8px}
.model i{display:grid;place-items:center;min-width:34px;height:34px;border-radius:8px;background:var(--teal);color:#04201d;font-style:normal;font-weight:700}
.model i.op{background:transparent;color:var(--muted);min-width:14px}
textarea{width:100%;min-height:84px;font:inherit;color:var(--ink);background:var(--navy);border:2px solid var(--navy3);border-radius:10px;padding:8px}
/* Time Machine */
.track{display:flex;gap:6px;overflow-x:auto;padding:10px 4px;align-items:stretch}
.node{flex:0 0 auto;display:grid;gap:2px;justify-items:start;text-align:left;max-width:190px;border-left:4px solid var(--muted)}
.node.ok{border-left-color:var(--ok)}
.node.bad{border-left-color:var(--terra)}
.node.fail1{box-shadow:0 0 0 2px var(--terra)}
.node small{color:var(--muted);font-weight:400}
.paths{display:grid;gap:8px}
.cmp{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.cmp>div{background:var(--navy);border:1px solid var(--navy3);border-radius:12px;padding:10px}
table{border-collapse:collapse;width:100%}
th,td{padding:6px 8px;border-bottom:1px solid rgba(169,194,205,.2);text-align:left;font-variant-numeric:tabular-nums}
th{color:var(--muted);font-weight:700;font-size:.9em}
/* Reality tint + rewind sweep */
.frame[data-reality="1"] canvas{filter:hue-rotate(-28deg) saturate(1.15)}
.sweep{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(111,227,216,.35),transparent);animation:sweep .5s ease-out}
@keyframes sweep{from{transform:translateX(100%)}to{transform:translateX(-100%)}}
.pop{animation:pop .3s ease-out}
@keyframes pop{from{transform:translateX(-50%) scale(.9);opacity:.4}to{transform:translateX(-50%) scale(1);opacity:1}}
:host([data-contrast]) .objective,:host([data-contrast]) .caption,:host([data-contrast]) .card,:host([data-contrast]) .panel{background:#000;border-color:#fff;color:#fff}
:host([data-contrast]) .muted,:host([data-contrast]) .node small,:host([data-contrast]) th{color:#fff}
:host([data-contrast]) button{background:#000;border-color:#fff;color:#fff;box-shadow:none}
:host([data-contrast]) .stepper output,:host([data-contrast]) .panel .math{background:#000;color:#fff}
:host([data-contrast]) .veil.title{background:rgba(0,0,0,.86)}
:host([data-contrast]) .titleblock h1{text-shadow:none;color:#fff}
:host([data-contrast]) button.primary,:host([data-contrast]) button.gold{background:#ffd166;border-color:#ffd166;color:#000}
:host([data-reduced]) .sweep,:host([data-reduced]) .pop,:host([data-reduced]) .caption,:host([data-reduced]) .card,:host([data-reduced]) .panel,:host([data-reduced]) button{animation:none;transition:none}
@media(prefers-reduced-motion:reduce){.sweep,.pop,.caption,.card,.panel,button{animation:none;transition:none}}
@media(forced-colors:active){button,.card,.panel,.objective,.caption{border:1px solid CanvasText}}
/* What is said while a console is open stays clear of the console. */
.frame:has(.panel:not([hidden])) .caption{justify-self:start;max-width:calc(100cqw - min(46cqw,430px) - 3.6cqw)}
/* Phones and tablets (layout.js): the shell places the stage in px and the rest fits around it.
   stack = objective bar, stage, captions, touch controls; side = touch controls beside the stage. */
.frame[data-view=stack],.frame[data-view=side]{width:100vw;height:var(--vh);aspect-ratio:auto}
.frame[data-view=stack]{background:var(--navy)}
.frame[data-view=stack] canvas,.frame[data-view=side] canvas{position:absolute;left:var(--sx);top:var(--sy);width:var(--sw);height:var(--sh)}
.frame[data-view=side] .hud{display:block;padding:0}
.frame[data-view=side] .objective{position:absolute;left:4px;top:4px;width:calc(var(--sx) - 10px);max-width:none;padding:6px 8px;font-size:14px;line-height:1.25}
.frame[data-view=side] .tools{position:absolute;right:0;top:6px;width:calc(100% - var(--sx) - var(--sw));flex-direction:column;align-items:center;gap:4px}
.frame[data-view=side] .tools button{padding:4px 8px}
.frame[data-view=side] .reality{position:absolute;left:calc(var(--sx) + 8px);top:8px}
.frame[data-view=side] .hud>.caption#caption{position:absolute;left:calc(var(--sx) + (var(--sw) - var(--cover))/2);bottom:8px;transform:translateX(-50%);width:max-content;max-width:calc(var(--sw) - var(--cover) - 16px);padding:6px 12px;font-size:16px;line-height:1.3}
.frame[data-view=side] .prompt,.frame[data-view=side] .toast{left:calc(var(--sx) + var(--sw)/2)}
.frame[data-view=side] .touch{top:0;align-items:end;padding:0 8px 10px}
.frame[data-view=side] .touch div{gap:6px}
.frame[data-view=side] .touch div:first-child{display:grid;grid-template-columns:1fr 1fr;justify-items:center}
.frame[data-view=side] .touch div:first-child [data-bit="4"],.frame[data-view=side] .touch div:first-child [data-bit="8"]{grid-column:1/3}
.frame[data-view=side] .touch div:last-child{flex-direction:column-reverse;align-items:center}
.frame[data-view=side] .touch button{width:56px;height:clamp(44px,14vh,56px);background:var(--navy2)}
.frame[data-view=stack] .hud{inset:0 0 auto;height:calc(var(--bar) + var(--sh) + var(--strip));grid-template:var(--bar) var(--sh) var(--strip)/1fr auto;padding:0;gap:0}
.frame[data-view=stack] .objective{justify-self:stretch;align-self:start;max-width:none;min-height:calc(var(--bar) - 8px);margin:4px 0 0 4px;padding:6px 10px;font-size:clamp(14px,1.9cqw,18px);line-height:1.25}
.objective small{overflow:hidden;text-overflow:ellipsis}
.frame[data-view=stack] .objective small{white-space:nowrap}
.frame[data-view=stack] .tools{gap:4px;padding:4px}
.frame[data-view=stack] .tools button{padding:6px 8px}
.frame[data-view=side] .tools button span{display:none}
@container (max-width:620px){.tools button span{display:none}}
.frame[data-view=stack] .reality{margin:6px}
.frame[data-view=stack] .caption{align-self:start;max-width:none;margin:8px;gap:10px;padding:8px 12px;font-size:clamp(16px,1.9cqw,19px);line-height:1.35}
.frame[data-view=stack][data-strip="0"] .caption{grid-area:2/1/3/3;align-self:end}
.frame[data-view=stack][data-strip="0"]:has(.prompt:not([hidden])) .caption{margin-bottom:64px}
.frame[data-view=stack] .prompt{bottom:calc(var(--vh) - var(--sy) - var(--sh) + 12px);max-width:94%}
.frame[data-view=stack] .toast{top:calc(var(--sy) + 10px);width:max-content;max-width:92%}
.frame[data-view=stack] .touch{height:var(--pads);align-items:center;padding:0 14px}
.frame[data-view=stack] .touch div{gap:10px}
.frame[data-view=stack] .touch button{width:60px;height:60px;background:var(--navy2)}
.frame[data-view=stack] .touch div:first-child{display:grid;grid-template-rows:44px 44px;gap:2px 5px}
.frame[data-view=stack] .touch div:first-child [data-bit="1"],.frame[data-view=stack] .touch div:first-child [data-bit="2"]{grid-row:1/3;align-self:center}
.frame[data-view=stack] .touch div:first-child [data-bit="1"]{grid-column:1}
.frame[data-view=stack] .touch div:first-child [data-bit="2"]{grid-column:3}
.frame[data-view=stack] .touch div:first-child [data-bit="4"],.frame[data-view=stack] .touch div:first-child [data-bit="8"]{grid-column:2;height:44px;border-radius:14px}
/* What is said while a console is open goes over the part of the stage still showing. */
.frame[data-view=stack]:has(.panel:not([hidden])) .caption{grid-area:2/1/3/3;align-self:start;justify-self:stretch;max-width:none}
/* A console or a dialog takes the thumbs' place. */
.frame:has(.panel:not([hidden])) .touch,.frame:has(.veil:not([hidden])) .touch{display:none}
.frame[data-view=stack] .panel{top:auto;left:0;width:100%;max-height:max(62%,calc(100% - var(--bar) - 200px));border-left:0;border-top:3px solid var(--teal)}
.frame[data-view=side] .panel{width:46cqw}
.frame[data-view=stack] .panel,.frame[data-view=side] .panel{padding:10px 12px;gap:8px}
.frame[data-view=stack] .panel .stack,.frame[data-view=side] .panel .stack{gap:8px}
.frame[data-view=stack] .panel p,.frame[data-view=side] .panel p{margin:0}
.frame[data-view=stack] .panel .math,.frame[data-view=side] .panel .math{padding:6px;min-height:0}
.frame[data-view=stack] .panel,.frame[data-view=side] .panel{background:var(--navy2)}
.frame[data-view=stack] .veil.title{display:block;padding:0;background:linear-gradient(180deg,rgba(7,27,38,.96) 0,rgba(7,27,38,.9) 17%,rgba(7,27,38,0) 32%,rgba(7,27,38,0) 50%,rgba(7,27,38,.95) 66%)}
.frame[data-view=stack] .titleblock{width:auto;min-height:100%;display:flex;flex-direction:column;justify-content:space-between;gap:12px;padding:18px 18px 20px;text-align:center}
.frame[data-view=stack] .titleblock h1{font-size:clamp(30px,9.4cqw,64px)}
.frame[data-view=stack] .titleblock p{margin:.5em auto;font-size:16px}
.frame[data-view=stack] .titleblock .row.center{justify-content:center}
.frame[data-view=stack] .titleblock .levels{margin-top:12px}
.frame[data-view=stack] .veil.done{place-items:end center;background:linear-gradient(180deg,rgba(3,16,22,0) 30%,rgba(3,16,22,.8) 70%)}
.frame[data-view=side] .veil.title{padding:10px 14px}
.frame[data-view=side] .titleblock{width:50cqw}
.frame[data-view=side] .titleblock h1{font-size:30px}
.frame[data-view=side] .titleblock p{margin:.4em 0 .6em;font-size:14px;line-height:1.3}
.frame[data-view=side] .titleblock .muted{margin:.3em 0 0;font-size:14px}
.frame[data-view=side] .titleblock #start{min-height:44px;padding:6px 24px;font-size:1.1em}
.frame[data-view=side] .titleblock .levels{margin-top:6px}
:host([data-contrast]) .frame .panel{background:#000}
:host([data-contrast]) .frame .touch button{background:#000}
/* Close sits beside the title, and the button that runs the setting never scrolls away. */
.frame[data-view=stack] .panel>.row:first-child,.frame[data-view=side] .panel>.row:first-child{min-height:44px;padding-right:96px}
.frame[data-view=stack] .panel>.row:last-child,.frame[data-view=side] .panel>.row:last-child{position:absolute;top:8px;right:10px}
.frame[data-view=stack] .panel .stack>.primary,.frame[data-view=side] .panel .stack>.primary{position:sticky;bottom:-2px;z-index:1;box-shadow:0 5px 0 2px var(--navy2)}
/* Number keys marked data-keys, placed just before the main button, stay in reach with it. */
.panel:has([data-keys]){scroll-padding-bottom:170px}
.panel .stack>[data-keys]{position:sticky;bottom:50px;z-index:1;background:var(--navy2);box-shadow:0 0 0 6px var(--navy2),0 -14px 12px 4px var(--navy2)}
.panel .stack:has(>[data-keys])>.primary{position:sticky;bottom:-2px;z-index:2;box-shadow:0 5px 0 2px var(--navy2)}
`;

export const TEMPLATE = `
<div class="frame" id="frame" data-reality="0">
  <canvas id="stage" width="${W}" height="${H}" role="img" tabindex="0"></canvas>
  <div class="hud" id="hud" hidden>
    <div class="objective" id="objective"></div>
    <div class="tools" id="tools">
      <button id="btnShift" type="button" hidden></button>
      <button id="btnTime" type="button" hidden></button>
      <button id="btnPause" type="button"></button>
    </div>
    <div class="reality" id="reality" hidden></div>
    <div class="caption" id="caption" hidden>
      <svg class="fOri" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#2f7f7c"/><path d="M24 14V7" stroke="#cfe0d0" stroke-width="2.4"/><circle cx="24" cy="6" r="3" fill="#6fe3d8"/><rect x="7" y="13" width="34" height="27" rx="12" fill="#efe4c8"/><path d="M8 32q16 5 32 0q-2 9-16 9T8 32" fill="#7fa283"/><rect x="11" y="17" width="26" height="15" rx="7" fill="#07222d"/><ellipse cx="19" cy="24.4" rx="2.7" ry="3.4" fill="#6fe3d8"/><ellipse cx="29" cy="24.4" rx="2.7" ry="3.4" fill="#6fe3d8"/></svg>
      <svg class="fWren" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#c98a1f"/><path d="M8 34Q4 6 25 6t16 28Q26 44 8 34" fill="#2a6a88"/><ellipse cx="27" cy="25" rx="12" ry="13" fill="#bd7c51"/><path d="M15 23q0-12 13-12t11 11q-3-6-8-4-4 4-9 2-5 0-5 6" fill="#33190f"/><circle cx="24" cy="26" r="2.1" fill="#24130c"/><circle cx="33" cy="26" r="2" fill="#24130c"/><path d="M25 32q4 3 7-.4" stroke="#24130c" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M9 37q15 7 30-1l2 7q-17 6-33 0z" fill="#f2b84b"/></svg>
      <b id="who"></b><span id="line"></span></div>
  </div>
  <button class="prompt" id="prompt" type="button" hidden></button>
  <div class="toast" id="toast" role="status" hidden></div>
  <div class="touch" id="touch" hidden>
    <div><button type="button" data-bit="4">▲</button><button type="button" data-bit="1">◀</button><button type="button" data-bit="2">▶</button><button type="button" data-bit="8">▼</button></div>
    <div><button type="button" data-bit="64">●</button><button type="button" data-bit="32">»</button><button type="button" data-bit="16">⤒</button></div>
  </div>
  <aside class="panel" id="panel" hidden aria-labelledby="panelTitle"></aside>
  <div class="veil" id="veil" hidden></div>
  <div class="sr" aria-live="polite" id="polite"></div>
  <div class="sr" aria-live="assertive" id="assertive"></div>
</div>`;

/** @param {string} s @param {Record<string, any>} [vars] */
export function fill(s, vars) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] === undefined ? `{${k}}` : String(vars[k])));
}

/** Tiny DOM builder: el("button.primary", {type: "button"}, "Start"). */
export function el(spec, attrs, ...kids) {
  const [tag, ...classes] = spec.split(".");
  const node = document.createElement(tag || "div");
  if (classes.length) node.className = classes.join(" ");
  if (attrs)
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "on") for (const [ev, fn] of Object.entries(v)) node.addEventListener(ev, fn);
      else if (v === true) node.setAttribute(k, "");
      else if (v !== false && v != null) node.setAttribute(k, String(v));
    }
  for (const kid of kids.flat()) if (kid != null) node.append(kid);
  return node;
}
