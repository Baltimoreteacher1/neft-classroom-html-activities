// Fathom — the fitting bench: dark teal boards, brass trim, cream enamel plates.

export const CSS = `canvas{touch-action:none}
.bench{position:absolute;inset:0;z-index:4;pointer-events:none;color:#f4ecd8}
.bench[hidden],.payout[hidden]{display:none}
.frame[data-bench] .touch,.frame[data-bench] .prompt,.frame[data-bench] .caption{display:none}
.marks{display:contents}
.bench .tab{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;display:flex;align-items:center;gap:5px;padding:2px 10px 2px 6px;font-size:14px;border-radius:999px;background:rgba(11,38,54,.92);border:2px solid #e6b455;box-shadow:0 3px 10px rgba(0,0,0,.45);white-space:nowrap}
.tab svg{width:28px;height:28px;flex:0 0 auto}
.bench .tab[aria-pressed=true] svg{filter:brightness(.45) saturate(1.4)}
.tab i{font-style:normal}.tab.done i{color:#7bdc8f}.tab[aria-pressed=true].done i{color:#14532d}
.rig{position:absolute;left:0;right:0;top:var(--water);bottom:8px;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:6px;padding:4px 10px;pointer-events:none}
.rig>*,.fit>*{flex:0 0 auto}
.fit{display:flex;flex-direction:column;align-items:center;gap:6px;width:min(100%,900px)}
.fit>*,.rig>.say{pointer-events:auto}
.foot{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:flex-end;justify-content:flex-end;gap:8px;padding:8px 12px;pointer-events:none}
.foot>*{pointer-events:auto}
.bench p{margin:0}
.bench button{font:inherit;font-weight:700;min-height:44px;min-width:44px;color:#f4ecd8;background:linear-gradient(180deg,#2b6f6b,#1b4e50 55%,#143f42);border:1px solid #6fb7a8;border-radius:10px;cursor:pointer;padding:4px 10px}
.bench button:focus-visible,.bench input:focus-visible,.wheel:focus-visible,.payout:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.bench button[aria-pressed=true]{background:#f2c15b;color:#17324d;border-color:#fff4d6}
.job{font-size:17px;line-height:1.3;font-weight:700;text-align:center;max-width:40em;padding:6px 14px;border-radius:12px;background:rgba(7,27,38,.86)}
.plate{font-weight:700;color:#2a1a12;background:linear-gradient(180deg,#f0d28a,#c99a45);border:2px solid #7d4b25;border-radius:6px;padding:2px 14px;box-shadow:0 2px 0 rgba(0,0,0,.35)}
.winder{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;align-items:center}
.winder .joint{flex-direction:column}
.wheel{--turn:0deg;pointer-events:auto;position:relative;flex:0 0 112px;width:112px;height:112px;border-radius:50%;touch-action:none;cursor:grab;background:radial-gradient(circle,#e6b455 0 9px,#5a3c28 10px 34px,#c9932f 35px 38px,#8a6a3e 39px 100%);box-shadow:0 0 0 4px #c9932f,0 6px 14px rgba(0,0,0,.45)}
.wheel i{position:absolute;inset:6px;border-radius:50%;background:repeating-conic-gradient(from var(--turn),#e6b455 0 5deg,transparent 5deg 45deg);-webkit-mask:radial-gradient(circle,transparent 9px,#000 10px);mask:radial-gradient(circle,transparent 9px,#000 10px)}
.wheel b{position:absolute;left:50%;top:-7px;width:8px;height:16px;margin-left:-4px;border-radius:3px;background:#f4ecd8}
.wheel.on-drum{position:absolute;width:var(--d,120px);height:var(--d,120px);transform:translate(-50%,-50%)}
.amount{display:flex;flex-direction:column;gap:6px;width:240px}
.amount label{display:flex;align-items:center;gap:8px;font-size:20px}
.bench input{font:inherit;font-weight:700;font-size:24px;min-height:46px;width:100%;min-width:0;box-sizing:border-box;text-align:center;color:#2a1a12;background:#f4ecd8;border:0;border-radius:8px;box-shadow:inset 0 3px 6px rgba(0,0,0,.3)}
.rims{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.rims button{min-height:44px;background:#0b2636}
.keys{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;flex:1 1 auto;max-width:420px}
.keys button{font-size:20px;min-width:0;padding:0}
.joint{display:flex;gap:8px}.joint button{flex:1}
.pair{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.bench .stepper{display:flex;align-items:center;gap:8px;width:250px;max-width:100%;background:#0b2636;border-radius:10px;padding:4px 8px}
.bench .stepper span{flex:1;font-weight:700}
.bench .stepper output{min-width:2.2em;text-align:center;font-size:24px;font-weight:700;color:#2a1a12;background:#f4ecd8;border-radius:8px}
.slots{display:flex;flex-wrap:wrap;gap:4px;align-items:flex-end;min-height:38px;padding:4px 8px;background:#0b2636;border-radius:10px}
.slots i{width:22px;border-radius:7px 7px 4px 4px;box-sizing:border-box}
.slots .gal{height:36px;background:#7fa283;border:2px solid #f4ecd8}.slots .qt{height:22px;background:#1fa6a2;border:2px solid #f4ecd8}.slots .free{height:10px;border:2px dashed #6f95a3}
.used{font-size:14px;color:#cfe0d0;background:rgba(7,27,38,.86);border-radius:8px;padding:2px 10px}.used.good{color:#7bdc8f;font-weight:700}
.sub{font-size:15px;font-weight:700;background:rgba(7,27,38,.86);border-radius:8px;padding:2px 10px}
.reels{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.reels button{display:flex;align-items:center;gap:8px;min-height:60px;font-size:20px}.reels svg{width:36px;height:36px}
.chests{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:min(100%,640px)}.chests button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:60px;font-size:20px}.chests svg{width:40px;height:40px}
.rail{display:flex;justify-content:center;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;background:#0b2636;border-radius:12px}
.tagend{display:flex;align-items:center;gap:6px;font-size:19px}.tagend b{color:#2a1a12;background:#f4ecd8;border-radius:6px;padding:4px 8px}
.link{display:flex;flex-direction:column;gap:2px;width:124px;padding:4px 6px;border:4px solid #e6b455;border-radius:22px;background:#123449}
.link label{display:flex;align-items:center;gap:4px;font-size:16px}
.link label.top{border-bottom:3px solid #f4ecd8;padding-bottom:3px}
.link input{font-size:19px;min-height:44px}
.link b{flex:0 0 auto;min-width:2.1em;font-size:14px}
.link input{flex:1 0 56px}
.tools2{display:flex;gap:4px;justify-content:center}.tools2 button{flex:1;padding:0}
.tray{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;width:100%}
.tray button{flex:0 1 150px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15;background:linear-gradient(180deg,#8a6a3e,#5a4028);border-color:#e6b455}
.tray button span{font-size:14px;color:#fff0c8;font-weight:400}
.say{font-weight:700;color:#ffd98a;font-size:17px;line-height:1.3;border-left:4px solid #f2b84b;padding:4px 12px;background:rgba(7,27,38,.88);border-radius:6px;max-width:40em}
.say[hidden]{display:none}
.lever{flex:0 0 auto;display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;min-width:190px;font-size:19px;box-shadow:0 6px 16px rgba(0,0,0,.45)}
.bench button.lever{background:linear-gradient(180deg,#7a5a4a,#4e3a32);border:2px solid #c9932f}
.bench button.lever.ready{background:linear-gradient(180deg,#d9734e,#a84f31);border-color:#ffe2aa}
.lever i{width:10px;height:28px;border-radius:5px;background:#e6b455;transform:rotate(28deg)}
.story{font-size:19px;line-height:1.35;text-align:center}
.ribbon{position:absolute;left:0;right:0;bottom:0;max-height:52%;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 14px 12px;pointer-events:auto;background:linear-gradient(180deg,rgba(7,27,38,0),rgba(7,27,38,.93) 18px)}
.row{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.row .ghost2{min-width:120px}
.hints{display:grid;gap:6px}.hintbox{border-left:4px solid #1fa6a2;background:#0b2636;padding:6px 10px}
.bench button.ghost2{background:#0b2636}
.frame[data-view=wide] .caption{margin-bottom:64px}
.payout{position:absolute;z-index:3;left:50%;bottom:18px;transform:translateX(-50%);min-height:52px;padding:8px 26px;font:inherit;font-weight:700;color:#f4ecd8;background:rgba(18,52,74,.86);border:2px solid #f2b84b;border-radius:999px;touch-action:none;user-select:none;-webkit-user-select:none}
.frame[data-view=stack] .payout{bottom:calc(var(--pads) + 12px);white-space:nowrap}
.frame[data-view=side] .payout{bottom:8px;white-space:nowrap}
.frame[data-diving] .caption{display:flex}

.frame[data-view=side] .rig{top:4px;left:42%;right:calc(100% - var(--sx) - var(--sw));bottom:56px;gap:4px;padding:2px 6px}
.frame[data-view=side] .tab span{display:none}
.frame[data-view=side] .bench .tab{padding:4px 8px}
.frame[data-view=side] .foot{left:44%;padding:4px 6px;justify-content:center}
.frame[data-view=side] .job{font-size:14px;padding:3px 10px}
.frame[data-view=side] .wheel{display:none}
.frame[data-view=side] .lever{min-height:46px;min-width:150px}
.frame[data-view=side] .foot .keys{max-width:none;order:-1;gap:2px}
.frame[data-view=side] .foot .keys button{min-height:44px}
.frame[data-view=side] .foot:has(.keys){position:static;display:contents}
.frame[data-view=side] .foot .keys{position:absolute;left:4px;bottom:4px;width:min(42%,300px);pointer-events:auto}
.frame[data-view=side] .foot:has(.keys) .lever{position:absolute;right:6px;bottom:4px;pointer-events:auto}
.frame[data-view=side] .ribbon{max-height:70%}
.frame[data-view=stack] .bench::before{content:"";position:absolute;left:0;right:0;bottom:0;top:calc(var(--sy) + var(--sh) - 90px);z-index:-1;background:linear-gradient(180deg,transparent,#0c2f3d 90px)}
.frame[data-view=stack] .job{font-size:15px}
.frame[data-view=stack] .wheel{display:none}
.frame[data-view=stack] .tab span{display:none}
.frame[data-view=stack] .bench .tab{padding:4px 8px}
.frame[data-view=wide] .of-chain{width:min(100%,900px)}
.frame[data-view=stack] .rig{bottom:62px}
.frame[data-view=stack] .rig:has(~ .foot .keys){bottom:160px}
.frame[data-view=stack] .foot{flex-direction:column;align-items:stretch;padding:6px 8px;gap:6px}
.frame[data-view=stack] .foot .keys{max-width:none}
.frame[data-view=stack] .chests{grid-template-columns:1fr 1fr}.frame[data-view=side] .chests{grid-template-columns:1fr 1fr}
.frame[data-view=stack] .winder .joint{flex-direction:row}
.frame[data-view=stack] .amount{width:min(100%,300px)}
.frame[data-view=stack] .of-trim .winder{flex-wrap:nowrap;gap:6px}
.frame[data-view=stack] .of-trim .amount{width:108px}
.frame[data-view=stack] .of-trim .joint button{flex:0 1 92px;font-size:14px;padding:4px}
.frame[data-diving] .caption{display:flex}
.frame[data-view=stack][data-chain] .rig,.frame[data-view=side][data-chain] .rig{gap:4px}
.frame[data-view=stack] .of-chain .tray,.frame[data-view=side] .of-chain .tray{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto}
.frame[data-view=stack] .of-chain .tray button,.frame[data-view=side] .of-chain .tray button{flex:0 0 112px}
.frame[data-view=stack] .of-chain .rail,.frame[data-view=side] .of-chain .rail{flex-wrap:nowrap;justify-content:safe center;overflow-x:auto;max-width:100%;padding:4px;gap:4px}
.frame[data-view=stack] .of-chain .link,.frame[data-view=side] .of-chain .link{flex:0 0 auto}
.frame[data-view=stack] .of-chain,.frame[data-view=side] .of-chain{gap:4px;width:100%}
:host([data-contrast]) .job,:host([data-contrast]) .ribbon,:host([data-contrast]) .bench button,:host([data-contrast]) .link,:host([data-contrast]) .rail{background:#000;border-color:#fff;color:#fff}
:host([data-contrast]) .bench button[aria-pressed=true],:host([data-contrast]) .plate{background:#fff;color:#000}`;
