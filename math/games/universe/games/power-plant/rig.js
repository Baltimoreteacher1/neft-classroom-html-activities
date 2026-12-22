// Power Plant — how a machine's face looks and where it stands. A face is the
// shell's console element dressed as brass and boiler plate, placed beside the
// machine on a wide screen and docked under it on a phone.

export const RIG_CSS = `
.frame[data-view=stack] .objective,.frame[data-view=stack] .objective small{min-width:0;white-space:normal}
.frame .panel.rig{gap:8px;padding:10px 14px 12px;color:#fdf3da;background:radial-gradient(circle at 12px 12px,#f4d98f 0 3px,#6d4f1c 4px,transparent 5px),radial-gradient(circle at calc(100% - 12px) 12px,#f4d98f 0 3px,#6d4f1c 4px,transparent 5px),repeating-linear-gradient(90deg,rgba(255,255,255,.028) 0 2px,transparent 2px 5px),linear-gradient(170deg,#2f5964,#173a47 40%,#0e2632);border:3px solid #c9932f;border-radius:18px;box-shadow:inset 0 0 0 2px #5b4118,inset 0 2px 0 3px rgba(255,236,190,.22),0 16px 40px rgba(2,10,16,.6)}
.frame[data-view=wide] .panel.rig{right:auto;bottom:auto;min-width:0}
.frame[data-view=stack] .panel.rig{border-radius:18px 18px 0 0;border-width:4px 0 0}
.rig h2{font-size:17px;margin:0;text-align:center;letter-spacing:.06em;text-transform:uppercase;color:#2a1b04;background:linear-gradient(180deg,#f6dc95,#c9932f 55%,#8d6420);border-radius:8px;padding:3px 10px;box-shadow:inset 0 1px 0 #fff3cf;flex:1}
.rig .stack{display:flex;flex-direction:column;align-items:stretch;gap:7px;text-align:center}
.rig p{margin:0;font-size:15px;line-height:1.3}
.rig .gauge{font-weight:700;font-size:17px;color:#ffe2a0}
.rig .says{color:#fdf3da}
.rig .says:empty{display:none}
.rig .cores{color:#bfe0d6}
.rig .engraved{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px;font-size:32px;font-weight:800;font-variant-numeric:tabular-nums;background:linear-gradient(180deg,#05141b,#0d2b35);border-radius:12px;box-shadow:inset 0 4px 12px rgba(0,0,0,.65),0 1px 0 rgba(255,236,190,.3);padding:6px 10px}
.rig .engraved sup{font-size:.7em;align-self:flex-start;color:#ffd166}
.rig .engraved.power{font-size:44px;min-height:96px}
.rig .slot{font:inherit;font-weight:800;text-align:center;font-size:24px;width:3.2em;min-height:48px;color:#fff1c4;background:#0a1f28;border:2px dashed #e0b45a;border-radius:10px;padding:0}
.rig .slot.base{width:2.4em;font-size:30px}
.rig .slot.exp{width:2em;color:#ffd166}
.rig .slot.wide{width:5em}
.rig .slot:focus-visible,.rig button:focus-visible{outline:3px solid #fff;outline-offset:2px}
.rig .rail{display:flex;justify-content:center;gap:5px;min-height:30px;padding:3px 8px;border-radius:20px;background:linear-gradient(180deg,transparent 40%,#7b868c 42%,#c9d3cf 50%,#4d5a61 60%,transparent 62%)}
.rig .coil{width:22px;height:24px;border-radius:7px;background:repeating-linear-gradient(180deg,#ffd58a 0 3px,#b9692f 3px 5px,#6d3414 5px 6px);box-shadow:0 2px 4px rgba(0,0,0,.5)}
.rig .lever{min-height:50px;font:inherit;font-weight:800;font-size:18px;color:#2a1304;background:linear-gradient(180deg,#ffd59a,#e07a3f 55%,#a94a22);border:2px solid #ffe2b8;border-radius:26px;box-shadow:0 5px 0 #5c2410,0 8px 14px rgba(0,0,0,.4);margin-bottom:5px;cursor:pointer}
.rig .lever:active{transform:translateY(4px);box-shadow:0 1px 0 #5c2410}
.rig .lever:disabled{filter:grayscale(.7) brightness(.75)}
.rig .jaw{min-height:44px;font:inherit;font-weight:700;font-size:15px;color:#fdf3da;background:linear-gradient(180deg,#3f6d70,#24494f);border:2px solid #c9932f;border-radius:10px;padding:4px 10px;cursor:pointer}
.rig .jaw:disabled{opacity:.5}
.rig .pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rig .steps{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
.rig .step{display:grid;justify-items:center;gap:2px;font-size:14px;font-weight:700;color:#ffd58a}
.rig .step span{min-width:34px;padding:1px 8px;border-radius:8px;color:#2a1304;background:repeating-linear-gradient(180deg,#ffd58a 0 4px,#dd9a55 4px 6px)}
.rig .step .slot{width:3.1em;font-size:20px;min-height:44px}
.rig .claim{display:flex;align-items:center;justify-content:center;gap:10px;font-weight:700;font-size:16px}
.rig .claim .slot{min-height:44px;font-size:20px}
.rig .pipe{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px;padding:10px 4px;font-size:26px;font-weight:800;border-radius:30px;background:linear-gradient(180deg,#24495a 0,#4d7686 22%,#1b3845 70%,#102630);box-shadow:inset 0 2px 0 rgba(255,255,255,.2)}
.rig .plate{min-width:48px;min-height:52px;font:inherit;font-size:25px;color:#2a1b04;background:linear-gradient(180deg,#f6dc95,#c9932f 60%,#96691f);border:2px solid #ffe9b8;border-radius:10px;cursor:pointer;padding:0 6px}
.rig .plate[aria-pressed=true]{background:linear-gradient(180deg,#b8f4ea,#38b7ab 60%,#1b7f77);border-color:#fff}
.rig .op{padding:0 2px}
.rig sup.op{align-self:flex-start;padding:0}
.rig sup.op .plate{font-size:19px;min-width:44px;min-height:44px}
.rig .clamped{display:flex;align-items:center;gap:4px;padding:3px 7px;border:solid #ffe2a0;border-width:0 5px;border-radius:14px}
.rig .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.rig .row{margin:0}
.rig>.row:last-child{justify-content:center}
.frame[data-view=stack] .panel.rig .stack,.frame[data-view=side] .panel.rig .stack{gap:6px}
.frame[data-view=side] .panel.rig{width:320px}
.frame[data-view=side] .panel.rig .engraved.power{font-size:34px;min-height:66px}
.frame[data-view=wide]:has(.panel.rig:not([hidden])) .caption{position:absolute;grid-area:1/1/4/3;right:12px;top:66px;bottom:auto;align-self:start;justify-self:end;width:34%;max-width:none;margin:0;box-sizing:border-box}
:host([data-contrast]) .panel.rig,:host([data-contrast]) .rig .engraved,:host([data-contrast]) .rig .slot,:host([data-contrast]) .rig .pipe{background:#000;color:#fff;border-color:#fff}
:host([data-contrast]) .rig .plate[aria-pressed=true]{background:#ffd166;color:#000}
`;

/** On a wide screen: beside the machine, under the objective, never off the screen. */
export function placeRig(g) {
  const panel = g.$("panel");
  if (panel.hidden || !g.anchor || g.view.mode !== "wide") return;
  const frame = g.$("frame").getBoundingClientRect();
  const stage = g.canvas.getBoundingClientRect();
  const k = (g.camera.scale * stage.width) / g.view.W;
  const x = (g.anchor.x - g.camera.x) * k + stage.left - frame.left;
  const width = Math.round(Math.max(300, Math.min(380, frame.width * 0.3)));
  const gap = 46 * k;
  const left = x - gap - width >= 8 ? x - gap - width : Math.min(x + gap, frame.width - width - 8);
  const top = 92;
  const s = panel.style;
  s.width = `${width}px`;
  s.left = `${Math.round(Math.max(8, left))}px`;
  s.maxHeight = `${Math.round(frame.height - top - 8)}px`;
  const y = (g.anchor.y - g.camera.y) * k + stage.top - frame.top + 26 * k;
  const h = panel.offsetHeight;
  s.top = `${Math.round(Math.max(top, Math.min(frame.height - h - 8, y - h)))}px`;
}
