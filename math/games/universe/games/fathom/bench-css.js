// Fathom — the fitting bench: dark teal boards, brass trim, cream enamel plates.

export const CSS = `canvas{touch-action:none}
.bench{position:absolute;z-index:4;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding:10px 12px;overflow:hidden;color:#f4ecd8;background:linear-gradient(90deg,rgba(2,13,18,.35),transparent 16px),repeating-linear-gradient(180deg,#153c52 0 46px,#123449 46px 48px);border-left:4px solid #c9932f;box-shadow:-10px 0 30px rgba(2,13,18,.4)}
.bench[hidden],.payout[hidden]{display:none}
.frame[data-view=wide] .bench{top:58px;right:0;bottom:0;width:min(44%,560px);border-top:3px solid #c9932f;border-radius:16px 0 0 0}
.frame[data-view=side] .bench{top:0;bottom:0;right:calc(100% - var(--sx) - var(--sw));width:calc(var(--sw)*.66);padding:6px 8px;gap:5px}
.frame[data-view=stack] .bench{left:0;right:0;bottom:0;top:var(--scene-top,calc(var(--bar) + var(--scene)));border-left:0;border-top:3px solid #c9932f;padding:8px 10px}
.frame[data-bench] .touch,.frame[data-bench] .prompt{display:none}
.frame[data-bench] .caption{display:none}
.bench p{margin:0}
.scroll{flex:1 1 0;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:3px}
.scroll>*{flex:0 0 auto}
.bench button{font:inherit;font-weight:700;min-height:44px;min-width:44px;color:#f4ecd8;background:linear-gradient(180deg,#2b6f6b,#1b4e50 55%,#143f42);border:1px solid #6fb7a8;border-radius:10px;cursor:pointer;padding:4px 10px}
.bench button:focus-visible,.bench input:focus-visible,.wheel:focus-visible,.payout:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.bench button[aria-pressed=true]{background:#f2c15b;color:#17324d;border-color:#fff4d6}
.tabs{display:flex;gap:6px;flex:0 0 auto}
.frame[data-view=stack] .tabs:has(> .tab:only-child){display:none}
.tabs .tab{flex:1 1 0;display:flex;align-items:center;justify-content:center;gap:6px;min-height:48px;padding:2px 4px;font-size:14px;background:#0b2636}
.tab svg{width:28px;height:28px;flex:0 0 auto}
.tabs .tab[aria-pressed=true] svg{filter:brightness(.45) saturate(1.4)}
.tab i{font-style:normal}.tab.done i{color:#7bdc8f}.tab[aria-pressed=true].done i{color:#14532d}
.fit{display:flex;flex-direction:column;gap:8px;flex:0 0 auto}
.job{font-size:17px;line-height:1.3;font-weight:700}
.plate{align-self:flex-start;font-weight:700;color:#2a1a12;background:linear-gradient(180deg,#f0d28a,#c99a45);border:2px solid #7d4b25;border-radius:6px;padding:2px 14px;box-shadow:0 2px 0 rgba(0,0,0,.35)}
.winder{display:flex;gap:12px;align-items:center}
.wheel{--turn:0deg;position:relative;flex:0 0 116px;height:116px;border-radius:50%;touch-action:none;cursor:grab;background:radial-gradient(circle,#e6b455 0 9px,#5a3c28 10px 34px,#c9932f 35px 38px,#8a6a3e 39px 100%);box-shadow:0 0 0 4px #c9932f,0 6px 14px rgba(0,0,0,.45)}
.wheel i{position:absolute;inset:6px;border-radius:50%;background:repeating-conic-gradient(from var(--turn),#e6b455 0 5deg,transparent 5deg 45deg);-webkit-mask:radial-gradient(circle,transparent 9px,#000 10px);mask:radial-gradient(circle,transparent 9px,#000 10px)}
.wheel b{position:absolute;left:50%;top:-7px;width:8px;height:16px;margin-left:-4px;border-radius:3px;background:#f4ecd8}
.amount{display:flex;flex-direction:column;gap:6px;flex:1 1 0;min-width:0}
.amount label{display:flex;align-items:center;gap:8px;font-size:20px}
.bench input{font:inherit;font-weight:700;font-size:24px;min-height:46px;width:100%;min-width:0;box-sizing:border-box;text-align:center;color:#2a1a12;background:#f4ecd8;border:0;border-radius:8px;box-shadow:inset 0 3px 6px rgba(0,0,0,.3)}
.rims{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.rims button{min-height:44px;background:#0b2636}
.keys{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
.keys button{font-size:20px;min-width:0;padding:0}
.joint{display:flex;gap:8px}.joint button{flex:1}
.bench .stepper{display:flex;align-items:center;gap:8px;background:#0b2636;border-radius:10px;padding:4px 8px}
.bench .stepper span{flex:1;font-weight:700}
.bench .stepper output{min-width:2.2em;text-align:center;font-size:24px;font-weight:700;color:#2a1a12;background:#f4ecd8;border-radius:8px}
.slots{display:flex;flex-wrap:wrap;gap:4px;align-items:flex-end;min-height:38px;padding:4px 8px;background:#0b2636;border-radius:10px}
.slots i{width:22px;border-radius:7px 7px 4px 4px;box-sizing:border-box}
.slots .gal{height:36px;background:#7fa283;border:2px solid #f4ecd8}.slots .qt{height:22px;background:#1fa6a2;border:2px solid #f4ecd8}.slots .free{height:10px;border:2px dashed #6f95a3}
.used{font-size:14px;color:#cfe0d0}.used.good{color:#7bdc8f;font-weight:700}
.sub{font-size:15px;font-weight:700}
.chests{display:grid;grid-template-columns:1fr 1fr;gap:8px}.chests button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:60px;font-size:20px}.chests svg{width:40px;height:40px}
.rail{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;background:#0b2636;border-radius:12px}
.tagend{display:flex;align-items:center;gap:6px;font-size:19px}.tagend b{color:#2a1a12;background:#f4ecd8;border-radius:6px;padding:4px 8px}
.link{display:flex;flex-direction:column;gap:2px;width:112px;padding:4px 6px;border:4px solid #7d8d92;border-radius:22px;background:#123449}
.link.holds{border-color:#e6b455}
.link label{display:flex;align-items:center;gap:4px;font-size:16px}
.link label.top{border-bottom:3px solid #f4ecd8;padding-bottom:3px}
.link input{font-size:19px;min-height:44px}
.link b{flex:0 0 auto;min-width:2.1em}
.link.holds label.bot b{text-decoration:line-through;text-decoration-thickness:2px;color:#a9c2cd}
.tools2{display:flex;gap:4px;justify-content:center}.tools2 button{flex:1;padding:0}
.tray{display:flex;flex-wrap:wrap;gap:6px}
.tray button{flex:1 1 112px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15;background:linear-gradient(180deg,#8a6a3e,#5a4028);border-color:#e6b455}
.tray button span{font-size:14px;color:#fff0c8;font-weight:400}
.say{font-weight:700;color:#ffd98a;font-size:16px;line-height:1.3;border-left:4px solid #f2b84b;padding-left:10px}
.say[hidden]{display:none}
.lever{flex:0 0 auto;display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;font-size:19px}
.bench button.lever{background:linear-gradient(180deg,#7a5a4a,#4e3a32);border:2px solid #c9932f}
.bench button.lever.ready{background:linear-gradient(180deg,#d9734e,#a84f31);border-color:#ffe2aa}
.lever i{width:10px;height:28px;border-radius:5px;background:#e6b455;transform:rotate(28deg)}
.story{font-size:19px;line-height:1.35}
.takes{display:grid;gap:8px}
.hints{display:grid;gap:6px}.hintbox{border-left:4px solid #1fa6a2;background:#0b2636;padding:6px 10px}
.bench button.ghost2{background:#0b2636}
.payout{position:absolute;z-index:3;left:50%;bottom:18px;transform:translateX(-50%);min-height:52px;padding:8px 26px;font:inherit;font-weight:700;color:#f4ecd8;background:rgba(18,52,74,.86);border:2px solid #f2b84b;border-radius:999px;touch-action:none;user-select:none;-webkit-user-select:none}
.frame[data-view=stack] .payout{bottom:calc(var(--pads) + 12px);white-space:nowrap}
.frame[data-view=side] .payout{bottom:8px;white-space:nowrap}
.frame[data-diving] .caption{display:flex}
.frame[data-view=wide] .caption{margin-bottom:64px}
.frame[data-view=side] .bench .job{font-size:15px}
.frame[data-view=side] .bench .wheel{display:none}
.frame[data-view=side] .bench .keys{grid-template-columns:repeat(12,1fr);gap:2px}
.frame[data-view=side] .bench .rims{grid-template-columns:repeat(4,1fr)}
.frame[data-view=side] .lever{min-height:44px}
.frame[data-view=stack] .bench .job{font-size:16px}
.frame[data-view=stack] .tabs .tab{flex-direction:column;gap:0;font-size:13px;line-height:1.15}
.frame[data-view=stack] .bench .wheel{display:none}
.frame[data-view=stack] .bench .rims{grid-template-columns:repeat(4,1fr)}
:host([data-contrast]) .bench,:host([data-contrast]) .bench button,:host([data-contrast]) .link,:host([data-contrast]) .rail{background:#000;border-color:#fff;color:#fff}
:host([data-contrast]) .bench button[aria-pressed=true],:host([data-contrast]) .plate{background:#fff;color:#000}`;
