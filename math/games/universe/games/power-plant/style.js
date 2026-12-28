// Power Plant — the control bar under the picture, and where the shell's own boxes go here.

export const CSS = `
.bar{position:absolute;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:center;color:#fff3d8;background:linear-gradient(180deg,#8a5a34,#6b4327 45%,#4b2d1b);border:1px solid #c99a55;border-top:3px solid #f2c76a;border-radius:16px;padding:9px 14px;box-shadow:inset 0 1px 0 rgba(255,240,200,.4),0 8px 24px rgba(20,14,6,.45)}
.bar p{margin:0;font-weight:700;font-size:17px;line-height:1.3}
.bar .bad{color:#ffe08f;flex-basis:100%;text-align:center}
.bar .tip{flex:1 1 260px;background:#2e1b10;border-left:4px solid #6fe3d8;border-radius:4px 10px 10px 4px;padding:6px 10px;font-weight:500;font-size:16px}
.bar .trail{font-variant-numeric:tabular-nums;background:#2e1b10;border-radius:10px;padding:8px 14px;font-size:18px}
.bar .set{display:flex;gap:6px;align-items:center;font-weight:700;font-size:16px}
.bar button{padding:6px 12px;min-height:46px}
.bar .set button{min-width:46px;padding:4px 8px;font-size:19px}
.bar button.gold{padding-inline:22px;font-size:18px}
.bar button.gold.go{margin-left:auto}
.bar input,.bar select{font:inherit;font-weight:700;font-size:22px;min-height:46px;color:#ffe9b8;background:#2e1b10;border:2px solid #e0b45a;border-radius:10px;text-align:center;padding:2px 6px;font-variant-numeric:tabular-nums}
.bar input{width:3.2em}
.bar select{font-size:19px;min-width:3.6em}
.bar :focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.frame[data-view=wide] .bar,.frame[data-view=side] .bar{left:1.2%;right:1.2%;bottom:1.2%;min-height:11%}
.frame[data-view=side] .bar{left:calc(var(--sx) + 6px);right:8px;padding:4px 8px;gap:4px 8px;bottom:4px}
.frame[data-view=side] .bar button{padding:4px 9px;min-height:44px;font-size:16px}
.frame[data-view=side] .bar .set{gap:4px;font-size:15px}
.frame[data-view=side] .bar input{width:2.3em}
.frame[data-view=side] .bar .set button{min-width:44px}
.frame[data-view=side] .bar select{font-size:17px;min-width:3.1em;min-height:44px;padding:2px}
.frame[data-view=side] .bar .trail{position:absolute;left:0;bottom:calc(100% + 4px);padding:4px 12px;font-size:16px}
.frame[data-view=stack] .bar{left:0;right:0;bottom:0;min-height:calc(var(--vh) - var(--sy) - var(--sh));max-height:calc(var(--vh) - var(--sy) - 150px);overflow:auto;border-radius:16px 16px 0 0;border-width:3px 0 0;align-content:center;padding:10px}
.frame[data-view=stack] .bar button.gold.go{margin:0;flex:1 1 100%}
.frame[data-view=stack] .bar .tip{flex-basis:100%}
.frame[data-view=wide] .hud{grid-template-columns:minmax(0,1fr) auto}
.frame[data-view=wide] .caption{grid-area:2/1;align-self:start;justify-self:start;max-width:64cqw;font-size:clamp(15px,1.35cqw,19px);pointer-events:none;border-radius:6px 20px 20px 20px}
.frame[data-view=stack] .caption,.frame[data-view=stack][data-strip="0"] .caption{grid-area:2/1/3/3;align-self:start;margin:6px;pointer-events:none;font-size:16px;padding:5px 10px;line-height:1.25}
.frame[data-view=stack] .hud{pointer-events:none}
.frame[data-view=stack] .objective{font-size:16px}
.frame[data-view=side] .hud>.caption#caption{top:6px;bottom:auto;left:calc(var(--sx) + 6px);transform:none;max-width:52%;pointer-events:none;animation:none;font-size:14px;padding:4px 10px}
.caption #line{flex:1}
.objective small{font-size:max(14px,.76em)}
.frame[data-view=wide] .toast{top:76px}
.frame[data-view=stack] .hud{grid-template-columns:minmax(0,1fr) auto}
.frame[data-view=stack] .objective{min-width:0}
.frame[data-view=stack] .bar .set{flex-wrap:wrap;justify-content:center;max-width:100%}
@media(max-width:400px){.frame[data-view=stack] .bar{gap:6px;padding:8px 4px}.frame[data-view=stack] .bar select{min-width:0;width:3.2em;padding:2px}}
.lessons{margin:.9em 0 .5em}
.titleblock .lessons button,.titleblock .levels button{padding:6px 12px}
:host([data-contrast]) .bar,:host([data-contrast]) .bar p,:host([data-contrast]) .bar input,:host([data-contrast]) .bar select{background:#000;color:#fff;border-color:#fff}
`;
/** Marisol's face for the captions. */
export const FACE = `<circle cx="24" cy="24" r="23" fill="#1f7f86"/><path d="M9 40Q4 12 24 9t16 31z" fill="#3a2116"/><ellipse cx="24" cy="26" rx="11.5" ry="12.5" fill="#b97a50"/><path d="M12 21Q13 8 24 8t12 13q-12-6-24 0" fill="#f2b84b"/><path d="M10 21q14-7 28 0l-1 3q-13-6-26 0z" fill="#c98a1f"/><circle cx="19.5" cy="27" r="1.9" fill="#24130c"/><circle cx="28.5" cy="27" r="1.9" fill="#24130c"/><path d="M19.5 33q4.500 3.600 9 0" stroke="#24130c" stroke-width="1.700" fill="none" stroke-linecap="round"/><path d="M10 41q14-7 28 0l-3 5q-11 4-22 0z" fill="#d9734e"/>`;
