(function () {
"use strict";
var s = document.createElement('style'); s.id = 'hw-v4-style'; s.textContent = ".hw-v4-live{position: absolute;inline-size: 1px;block-size: 1px;overflow: hidden;clip-path: inset(50%);white-space: nowrap;}.hw-v4-buddy{--bs: 4rem;--b1: var(--fm-accent);--b2: color-mix(in srgb,var(--b1) 68%,black);--b3: color-mix(in srgb,var(--b1) 55%,white);--ink: color-mix(in srgb,var(--b1) 20%,black);position: relative;display: block;inline-size: 1em;block-size: 1.25em;font-size: var(--bs);line-height: 1;perspective: 22em;}.hw-v4-buddy.is-lg{--bs: 7.5rem;}.hw-v4-buddy.is-card{--bs: 5.5rem;}.hw-v4-buddy.is-chip{--bs: 1.55rem;}.hw-v4-buddy.is-mini{--bs: 2.6rem;}.hw-v4-k-orbi{--b1: var(--fm-highlight);}.hw-v4-k-prisma{--b1: color-mix(in srgb,var(--fm-error) 70%,white);}.hw-v4-k-blip{--b1: color-mix(in srgb,var(--fm-success) 68%,white);}.hw-v4-shadow{position: absolute;inset-inline: 8%;inset-block-end: 0;block-size: 0.14em;border-radius: 50%;background: color-mix(in srgb,var(--fm-text) 24%,transparent);}.hw-v4-lift{position: absolute;inset: 0 0 0.12em 0;transform-style: preserve-3d;animation: hw-v4-bob 3.4s ease-in-out infinite;}.hw-v4-body{position: absolute;inset: 0.12em 0 0 0;transform-style: preserve-3d;}.hw-v4-stage .hw-v4-body{transform: rotateX(calc(var(--ty,0) * -10deg)) rotateY(calc(var(--tx,0) * 16deg));}.hw-v4-cubebody{inset-block: 0.12em 0.12em;inset-inline: 0;block-size: 1em;transform: rotateX(-18deg) rotateY(-28deg);}.hw-v4-stage .hw-v4-cubebody{transform: rotateX(calc(-18deg - var(--ty,0) * 10deg)) rotateY(calc(-28deg + var(--tx,0) * 22deg));}.hw-v4-cubebody .f{position: absolute;inset: 0;border-radius: 9%;background: var(--b1);display: grid;place-items: center;}.hw-v4-cubebody .ff{transform: translateZ(0.5em);background: linear-gradient(150deg,var(--b3),var(--b1) 60%);}.hw-v4-cubebody .fk{transform: rotateY(180deg) translateZ(0.5em);background: var(--b2);}.hw-v4-cubebody .fr{transform: rotateY(90deg) translateZ(0.5em);background: var(--b2);}.hw-v4-cubebody .fl{transform: rotateY(-90deg) translateZ(0.5em);background: color-mix(in srgb,var(--b2) 85%,var(--b1));}.hw-v4-cubebody .ft{transform: rotateX(90deg) translateZ(0.5em);background: var(--b3);}.hw-v4-cubebody .fb{transform: rotateX(-90deg) translateZ(0.5em);background: var(--b2);}.hw-v4-k-orbi .shape,.hw-v4-k-prisma .shape,.hw-v4-k-blip .shape{position: absolute;inset: 0.02em 0.02em 0.04em;background: radial-gradient(circle at 32% 26%,var(--b3),var(--b1) 55%,var(--b2));}.hw-v4-k-orbi .shape{border-radius: 50%;}.hw-v4-k-prisma .shape{clip-path: polygon(50% 0,100% 34%,82% 100%,18% 100%,0 34%);background: linear-gradient(135deg,var(--b3),var(--b1) 48%,var(--b2));}.hw-v4-k-blip .shape{border-radius: 52% 48% 46% 54% / 60% 58% 42% 40%;}.hw-v4-k-blip .shape::before,.hw-v4-k-blip .shape::after{content: \"\";position: absolute;inset-block-start: -0.07em;inline-size: 0.2em;block-size: 0.2em;border-radius: 50%;background: var(--b3);}.hw-v4-k-blip .shape::before{inset-inline-start: 0.12em;}.hw-v4-k-blip .shape::after{inset-inline-end: 0.12em;}.hw-v4-k-orbi .ring{position: absolute;inset-inline: -18%;inset-block-start: 40%;block-size: 24%;border: 0.035em solid color-mix(in srgb,var(--b2) 80%,transparent);border-radius: 50%;transform: rotate(-14deg);}.hw-v4-k-prisma .hw-v4-face{inset-block-start: 36%;}.hw-v4-face{position: absolute;inset-inline: 15%;inset-block: 24% 14%;}.hw-v4-cubebody .hw-v4-face{position: relative;inline-size: 72%;block-size: 62%;inset: auto;}.hw-v4-face .e{position: absolute;inset-block-start: 20%;inline-size: 0.15em;block-size: 0.19em;border-radius: 50%;background: var(--ink);transition: block-size var(--fm-dur-1);animation: hw-v4-blink 5.2s infinite;}.hw-v4-face .e1{inset-inline-start: 16%;}.hw-v4-face .e2{inset-inline-end: 16%;}.hw-v4-face .m{position: absolute;inset-inline-start: 50%;inset-block-start: 62%;inline-size: 0.28em;block-size: 0.12em;margin-inline-start: -0.14em;border-block-end: 0.05em solid var(--ink);border-radius: 0 0 0.3em 0.3em;transition: all var(--fm-dur-1);}.hw-v4-face .cheek{position: absolute;inset-block-start: 52%;inline-size: 0.13em;block-size: 0.08em;border-radius: 50%;background: color-mix(in srgb,var(--fm-error) 50%,transparent);opacity: 0;transition: opacity var(--fm-dur-2);}.hw-v4-face .c1{inset-inline-start: 2%;}.hw-v4-face .c2{inset-inline-end: 2%;}.hw-v4-buddy[data-mood=\"sleep\"] .e{block-size: 0.04em;inset-block-start: 28%;animation: none;border-radius: var(--fm-radius-xs);}.hw-v4-buddy[data-mood=\"sleep\"] .m{block-size: 0.02em;inline-size: 0.12em;margin-inline-start: -0.06em;border-radius: 0;}.hw-v4-buddy[data-mood=\"happy\"] .e,.hw-v4-buddy[data-mood=\"cheer\"] .e{background: transparent;block-size: 0.1em;inline-size: 0.18em;border-block-start: 0.05em solid var(--ink);border-radius: var(--fm-radius-xs) var(--fm-radius-xs) 0 0;animation: none;}.hw-v4-buddy[data-mood=\"happy\"] .m,.hw-v4-buddy[data-mood=\"cheer\"] .m{inline-size: 0.3em;block-size: 0.17em;margin-inline-start: -0.15em;border: 0;background: var(--ink);border-radius: 0 0 0.3em 0.3em;}.hw-v4-buddy[data-mood=\"happy\"] .cheek,.hw-v4-buddy[data-mood=\"cheer\"] .cheek{opacity: 1;}.hw-v4-buddy[data-mood=\"think\"] .e2{block-size: 0.11em;}.hw-v4-buddy[data-mood=\"think\"] .m{inline-size: 0.09em;block-size: 0.09em;margin-inline-start: -0.045em;border: 0.035em solid var(--ink);border-radius: 50%;}.hw-v4-buddy[data-mood=\"calm\"] .e{background: transparent;block-size: 0.07em;inline-size: 0.17em;border-block-end: 0.05em solid var(--ink);border-radius: 0 0 var(--fm-radius-xs) var(--fm-radius-xs);animation: none;}.hw-v4-zzz{position: absolute;inset-block-start: -0.1em;inset-inline-end: -0.15em;font-size: 0.32em;font-weight: 800;color: var(--fm-text-muted);opacity: 0;}.hw-v4-buddy[data-mood=\"sleep\"] .hw-v4-zzz{opacity: 1;animation: hw-v4-zzz 2.6s ease-in-out infinite;}.hw-v4-buddy.is-chip .hw-v4-zzz{display: none;}.hw-v4-buddy.is-hop .hw-v4-lift{animation: hw-v4-hop 0.9s var(--fm-ease) 1;}.hw-v4-k-cubo.is-hop .hw-v4-cubebody{animation: hw-v4-spin-y 0.9s var(--fm-ease) 1;}.hw-v4-buddy .a{position: absolute;opacity: 0;transform: scale(0.3);transition: opacity var(--fm-dur-3),transform var(--fm-dur-3) var(--fm-ease);pointer-events: none;}.hw-v4-buddy .a-ant{inset-inline-start: 50%;inset-block-start: -0.26em;inline-size: 0.04em;block-size: 0.3em;background: var(--b2);}.hw-v4-buddy .a-ant::after{content: \"\";position: absolute;inset-block-start: -0.09em;inset-inline-start: -0.07em;inline-size: 0.18em;block-size: 0.18em;border-radius: 50%;background: var(--fm-highlight);box-shadow: 0 0 0.25em var(--fm-highlight);}.hw-v4-buddy .a-halo{inset-inline: 22%;inset-block-start: -0.14em;block-size: 0.12em;border: 0.035em solid var(--fm-highlight);border-radius: 50%;box-shadow: 0 0 0.2em var(--fm-highlight);}.hw-v4-buddy .a-prop{inset-inline: 36%;inset-block-start: -0.12em;block-size: 0.14em;background: var(--fm-m-whole,var(--fm-accent));border-radius: var(--fm-radius-xs) var(--fm-radius-xs) 0 0;}.hw-v4-buddy .a-prop::after{content: \"\";position: absolute;inset-inline: -90%;inset-block-start: -0.09em;block-size: 0.04em;background: var(--fm-text);border-radius: 1em;animation: hw-v4-prop 0.7s linear infinite;}.hw-v4-buddy .a-crown{inset-inline: 28%;inset-block-start: -0.26em;block-size: 0.24em;background: linear-gradient( var(--fm-highlight),color-mix(in srgb,var(--fm-highlight) 75%,black) );clip-path: polygon(0 100%,0 20%,25% 55%,50% 0,75% 55%,100% 20%,100% 100%);}.hw-v4-buddy:is([data-level=\"1\"],[data-level=\"2\"],[data-level=\"3\"],[data-level=\"4\"]) .a-ant,.hw-v4-buddy:is([data-level=\"2\"],[data-level=\"3\"],[data-level=\"4\"]) .a-halo,.hw-v4-buddy:is([data-level=\"3\"],[data-level=\"4\"]) .a-prop,.hw-v4-buddy[data-level=\"4\"] .a-crown{opacity: 1;transform: none;}.hw-v4-buddy[data-level=\"4\"] .a-ant,.hw-v4-buddy[data-level=\"4\"] .a-prop,.hw-v4-buddy[data-level=\"4\"] .a-halo{opacity: 0;}.hw-v4-buddy.is-chip .a-ant,.hw-v4-buddy.is-chip .a-halo,.hw-v4-buddy.is-chip .a-prop{display: none;}.hw-v4-stage{position: relative;display: grid;place-items: center;inline-size: 8.5rem;block-size: 8.5rem;border-radius: var(--fm-radius-lg);cursor: pointer;background: radial-gradient( ellipse at 50% 85%,color-mix(in srgb,var(--fm-accent) 28%,transparent),transparent 62% );}.hw-v4-stage-lg{inline-size: 100%;block-size: 12.5rem;}.hw-v4-stage:focus-visible{outline: var(--fm-focus-width,3px) solid var(--fm-focus);outline-offset: 3px;}.hw-v4-card{display: grid;grid-template-columns: auto minmax(0,1fr);gap: var(--fm-space-4);align-items: center;margin-block: var(--fm-space-4);padding: var(--fm-space-4);border: 1px solid var(--fm-lip,var(--fm-border));border-block-start: 4px solid var(--unit-accent,var(--fm-accent));border-radius: var(--fm-radius-lg);background: linear-gradient(145deg,var(--unit-accent-tint,var(--fm-accent-tint)) 0%,var(--fm-raised) 62%);box-shadow: var(--fm-shadow-float,var(--fm-shadow-raised));color: var(--fm-text);}.hw-v4-card>* + *{margin-block-start: 0;}.hw-v4-card-body>* + *{margin-block-start: var(--fm-space-2);}.hw-v4-kicker{font-size: var(--fm-fs-sm);font-weight: 700;color: var(--fm-accent-ink);letter-spacing: 0.02em;}.hw-v4-card-title{font-size: var(--fm-fs-xl);line-height: 1.15;margin: 0;}.hw-v4-say{font-size: var(--fm-fs-md);min-block-size: 2.6em;}.hw-v4-meterrow{display: flex;align-items: center;gap: var(--fm-space-3);font-size: var(--fm-fs-sm);color: var(--fm-text-muted);}.hw-v4-meter{flex: 1;block-size: 0.75rem;border-radius: 99px;background: var(--fm-sunken);overflow: hidden;box-shadow: var(--fm-shadow-inset);}.hw-v4-meter i{display: block;block-size: 100%;inline-size: calc(var(--p,0) * 100%);border-radius: inherit;background: linear-gradient(90deg,var(--fm-success),var(--fm-highlight));transition: inline-size var(--fm-dur-3) var(--fm-ease);}.hw-v4-actions{display: flex;flex-wrap: wrap;gap: var(--fm-space-2);}.hw-v4-actions .fm-btn{border-radius: var(--fm-radius-pill);box-shadow: var(--fm-shadow-raised);}.hw-v4-actions .fm-btn--primary{box-shadow: var(--fm-shadow-key);}@media (max-width: 34rem){.hw-v4-card{grid-template-columns: minmax(0,1fr);}.hw-v4-stage:not(.hw-v4-stage-lg){justify-self: center;}}.hw-v4-chip{position: relative;inline-size: 2.75rem;block-size: 2.75rem;padding: 0;display: inline-grid;place-items: center;overflow: visible;}.hw-v4-chip .hw-v4-buddy{position: relative;inset: auto;margin-block-start: -0.1rem;}.hw-v4-ring{position: absolute;inset: 0;inline-size: 100%;block-size: 100%;transform: rotate(-90deg);}.hw-v4-ring circle{fill: none;stroke-width: 3;}.hw-v4-ring .rb{stroke: var(--fm-border);}.hw-v4-ring .rf{stroke: var(--fm-success);stroke-linecap: round;stroke-dasharray: 100;stroke-dashoffset: calc(100 * (1 - var(--p,0)));transition: stroke-dashoffset var(--fm-dur-3) var(--fm-ease);}.hw-v4-bubble{position: fixed;inset-block-end: 1.25rem;inset-inline-end: 1.25rem;max-inline-size: min(17.5rem,calc(100vw - 2.5rem));padding: var(--fm-space-2) var(--fm-space-4);border: 1.5px solid var(--unit-accent,var(--fm-accent));border-radius: var(--fm-radius-pill);background: var(--fm-inverse);color: var(--fm-text-inverse);font-size: var(--fm-fs-sm);font-weight: 700;text-align: start;box-shadow: var(--fm-shadow-float);z-index: var(--fm-z-toast);pointer-events: none;animation: hw-v4-rise 0.35s var(--fm-ease);}.hw-v4-bubble[hidden]{display: none;}.hw-v4-fx{position: fixed;inset: 0;pointer-events: none;z-index: var(--fm-z-toast);}.hw-v4-fx:empty{display: none;}.hw-v4-fx .p{position: absolute;inline-size: 0.6rem;block-size: 0.6rem;margin: -0.3rem 0 0 -0.3rem;border-radius: var(--fm-radius-xs);animation: hw-v4-burst 1.25s cubic-bezier(0.2,0.7,0.3,1) forwards;}.hw-v4-fx .c0{background: var(--fm-success);}.hw-v4-fx .c1{background: var(--fm-highlight);}.hw-v4-fx .c2{background: var(--fm-primary);}.hw-v4-fx .c3{background: var(--fm-accent);}.hw-v4-fx .c4{background: var(--fm-error);}.hw-v4-reward{position: fixed;inset-inline: 0.75rem;inset-block-end: 0.75rem;max-inline-size: 27rem;margin-inline: auto;display: grid;grid-template-columns: auto minmax(0,1fr);gap: var(--fm-space-3);align-items: center;padding: var(--fm-space-4);border: 2px solid var(--fm-highlight);border-radius: var(--fm-radius-lg);background: var(--fm-raised);color: var(--fm-text);box-shadow: var(--fm-shadow-float);z-index: var(--fm-z-toast);animation: hw-v4-rise 0.5s var(--fm-ease);}.hw-v4-reward-txt{display: grid;gap: var(--fm-space-2);}.hw-v4-reward-btns{display: flex;flex-wrap: wrap;gap: var(--fm-space-2);}.hw-v4-spinwrap{position: relative;display: grid;place-items: center;inline-size: 8.5rem;block-size: 8.5rem;perspective: 50em;touch-action: none;cursor: grab;}.hw-v4-spinwrap-lg{inline-size: 100%;block-size: 14rem;}.hw-v4-spinwrap:focus-visible{outline: var(--fm-focus-width,3px) solid var(--fm-focus);outline-offset: 3px;border-radius: var(--fm-radius-lg);}.hw-v4-turn{position: absolute;inset-block-end: 0;inset-inline-end: 0;}.hw-v4-cube{--e: 5rem;position: relative;inline-size: var(--e);block-size: var(--e);transform-style: preserve-3d;transform: rotateX(-22deg) rotateY(-32deg);animation: hw-v4-spin 14s linear infinite;}.hw-v4-cube.is-big{--e: 7.5rem;}.hw-v4-spinwrap-lg .hw-v4-cube.is-big{--e: 8.5rem;}.is-held .hw-v4-cube{animation: none;}.tf{position: absolute;inset: 0;display: grid;place-content: center;gap: 0.15rem;padding: 0.35rem;border: 2px solid color-mix(in srgb,var(--fm-text) 25%,transparent);border-radius: 0.5rem;text-align: center;font-size: 0.8125rem;font-weight: 700;line-height: 1.15;overflow: hidden;color: var(--fm-text);background: var(--fm-accent-tint);}.tf b{font-size: 1.6rem;line-height: 1;}.t-front{transform: translateZ(calc(var(--e) / 2));background: linear-gradient(150deg,var(--fm-primary),var(--fm-primary-hover));color: var(--fm-on-primary);}.t-back{transform: rotateY(180deg) translateZ(calc(var(--e) / 2));background: var(--fm-accent-tint);}.t-right{transform: rotateY(90deg) translateZ(calc(var(--e) / 2));background: var(--fm-highlight-tint);}.t-left{transform: rotateY(-90deg) translateZ(calc(var(--e) / 2));background: var(--fm-success-tint);}.t-top{transform: rotateX(90deg) translateZ(calc(var(--e) / 2));background: var(--fm-highlight);color: var(--fm-on-highlight);font-size: 2rem;}.t-bottom{transform: rotateX(-90deg) translateZ(calc(var(--e) / 2));background: var(--fm-sunken);}.hw-v4-caption{font-size: var(--fm-fs-sm);color: var(--fm-text-muted);text-align: center;}.hw-v4-count{font-weight: 700;text-align: center;}.hw-v4-shelf{list-style: none;display: grid;grid-template-columns: repeat(auto-fill,minmax(5.2rem,1fr));gap: var(--fm-space-3);padding: 0;margin: 0;}.hw-v4-mini{display: grid;justify-items: center;gap: 0.2rem;inline-size: 100%;min-block-size: 2.75rem;padding: 0.4rem;border: 2px solid transparent;border-radius: var(--fm-radius-md);background: var(--fm-sunken);color: var(--fm-text);font-weight: 700;}.hw-v4-mini[aria-pressed=\"true\"]{border-color: var(--fm-primary);}.hw-v4-mini-art{display: grid;place-items: center;inline-size: 3.6rem;block-size: 3.6rem;perspective: 20em;}.hw-v4-mini-art .hw-v4-cube{--e: 2.4rem;animation-duration: 10s;}.hw-v4-mini-art .tw,.hw-v4-mini-art .tt{display: none;}.hw-v4-empty{display: grid;justify-items: center;gap: var(--fm-space-3);text-align: center;}.hw-v4-ghost{inline-size: 5rem;block-size: 5rem;border: 3px dashed var(--fm-border-strong);border-radius: 0.8rem;transform: rotate(8deg);}.hw-v4-ver{display: inline-block;margin-inline-start: 0.25rem;padding: 0.05rem 0.55rem;border-radius: var(--fm-radius-pill);background: var(--fm-highlight);color: var(--fm-on-highlight);font-size: var(--fm-fs-sm);font-weight: 800;vertical-align: middle;}.hw-v4-tabs{display: flex;gap: var(--fm-space-2);overflow-x: auto;padding-block-end: var(--fm-space-2);}.hw-v4-tab{flex: none;min-block-size: 2.75rem;padding: 0.4rem 0.95rem;border: 2px solid var(--fm-border);border-radius: var(--fm-radius-pill);background: var(--fm-sunken);color: var(--fm-text);font-weight: 700;cursor: pointer;}.hw-v4-tab[aria-selected=\"true\"]{background: var(--fm-primary);border-color: var(--fm-primary);color: var(--fm-on-primary);}.hw-v4-panel>* + *{margin-block-start: var(--fm-space-3);}.hw-v4-h{font-size: var(--fm-fs-lg);margin: 0;}.hw-v4-note{color: var(--fm-text-muted);}.hw-v4-picks{display: grid;grid-template-columns: repeat(2,minmax(0,1fr));gap: var(--fm-space-2);}.hw-v4-pick{display: grid;justify-items: center;gap: 0.15rem;padding: 0.6rem;border: 2px solid var(--fm-border);border-radius: var(--fm-radius-md);background: var(--fm-sunken);color: var(--fm-text);font-weight: 700;}.hw-v4-pick[aria-pressed=\"true\"]{border-color: var(--fm-primary);box-shadow: 0 0 0 2px var(--fm-primary);}.hw-v4-pick-art{display: grid;place-items: center;inline-size: 100%;block-size: 3.8rem;}.hw-v4-sub{font-weight: 400;font-size: var(--fm-fs-sm);color: var(--fm-text-muted);}.hw-v4-board{display: grid;grid-template-columns: repeat(3,minmax(0,1fr));gap: var(--fm-space-2);}.hw-v4-fc{position: relative;block-size: 6.6rem;padding: 0;border: 0;background: none;cursor: pointer;perspective: 40em;color: inherit;}.hw-v4-fc:focus-visible{outline: var(--fm-focus-width,3px) solid var(--fm-focus);outline-offset: 2px;border-radius: var(--fm-radius-md);}.hw-v4-fc .fc-in{position: absolute;inset: 0;transform-style: preserve-3d;transition: transform 0.55s var(--fm-ease);}.hw-v4-fc.is-up .fc-in,.hw-v4-fc.is-match .fc-in{transform: rotateY(180deg);}.fc-b,.fc-f{position: absolute;inset: 0;display: grid;place-items: center;padding: 0.35rem;border-radius: var(--fm-radius-md);backface-visibility: hidden;text-align: center;overflow: hidden;}.fc-b{background: linear-gradient(135deg,var(--fm-primary),var(--fm-primary-hover));color: var(--fm-on-primary);font-size: 1.9rem;font-weight: 800;box-shadow: var(--fm-shadow-key);}.fc-f{transform: rotateY(180deg);background: var(--fm-raised);border: 2px solid var(--fm-border-strong);color: var(--fm-text);font-size: 0.8125rem;line-height: 1.2;font-weight: 700;}.hw-v4-fc.is-def .fc-f{background: var(--fm-accent-tint);font-weight: 500;}.hw-v4-fc.is-match .fc-f{border-color: var(--fm-success);background: var(--fm-success-tint);box-shadow: 0 0 0 3px var(--fm-success);}.hw-v4-status{font-weight: 700;}.hw-v4-pairs-msg{padding: var(--fm-space-3);border-radius: var(--fm-radius-md);background: var(--fm-success-tint);color: var(--fm-success-ink);}.hw-v4-pairs-msg[hidden],.hw-v4-done-badge[hidden]{display: none;}.hw-v4-done-badge{color: var(--fm-success-ink);font-weight: 700;}.hw-v4-orb{--dur: 4000ms;position: relative;display: grid;place-items: center;inline-size: 12rem;block-size: 12rem;margin: var(--fm-space-4) auto;perspective: 40em;}.hw-v4-orb .core{inline-size: 4.6rem;block-size: 4.6rem;border-radius: 50%;background: radial-gradient( circle at 35% 30%,var(--fm-accent-tint),var(--fm-accent) 55%,var(--fm-primary) );box-shadow: 0 0 2.5rem color-mix(in srgb,var(--fm-accent) 60%,transparent);transition: transform var(--dur) ease-in-out;}.hw-v4-orb[data-state=\"in\"] .core,.hw-v4-orb[data-state=\"hold\"] .core{transform: scale(1.85);}.hw-v4-orb .ring{position: absolute;inset: 0;border: 2px solid color-mix(in srgb,var(--fm-accent) 65%,transparent);border-radius: 50%;transform: var(--t);animation: hw-v4-gyro 11s linear infinite;}.hw-v4-orb .r1{--t: rotateX(70deg);}.hw-v4-orb .r2{--t: rotateY(70deg);animation-duration: 15s;}.hw-v4-orb .r3{--t: rotateX(45deg) rotateY(45deg);animation-duration: 19s;}.hw-v4-breath{text-align: center;font-size: var(--fm-fs-lg);font-weight: 700;min-block-size: 2.4em;}.hw-v4-week{list-style: none;display: grid;grid-template-columns: repeat(7,minmax(0,1fr));gap: var(--fm-space-2);align-items: end;padding: 0;margin: 0;}.hw-v4-bar{display: grid;grid-template-rows: 6.2rem auto auto;justify-items: center;align-items: end;}.hw-v4-bar .col{position: relative;inline-size: 68%;block-size: calc(var(--h,0) * 5.4rem + 0.4rem);border-radius: 0.3rem 0.3rem 0.15rem 0.15rem;background: linear-gradient(90deg,var(--fm-primary),var(--fm-primary-hover));transform-origin: bottom;animation: hw-v4-grow 0.7s var(--fm-ease) both;}.hw-v4-bar .col::before{content: \"\";position: absolute;inset-inline: 0;inset-block-start: -0.22rem;block-size: 0.44rem;border-radius: 50%;background: var(--fm-highlight);}.hw-v4-bar .n{font-weight: 800;font-size: var(--fm-fs-sm);}.hw-v4-bar .d{font-size: var(--fm-fs-sm);color: var(--fm-text-muted);}.hw-v4-days{display: flex;flex-wrap: wrap;gap: var(--fm-space-2);}.hw-v4-day{min-inline-size: 2.9rem;min-block-size: 2.75rem;padding: 0 0.6rem;border: 2px solid var(--fm-border-strong);border-radius: var(--fm-radius-pill);background: var(--fm-raised);color: var(--fm-text);font-weight: 700;}.hw-v4-day[aria-pressed=\"true\"]{background: var(--fm-primary);border-color: var(--fm-primary);color: var(--fm-on-primary);}.hw-v4-msg{font-weight: 700;color: var(--fm-success-ink);}@keyframes hw-v4-bob{0%,100%{transform: translateY(0);}50%{transform: translateY(-0.05em);}}@keyframes hw-v4-blink{0%,94%,100%{transform: scaleY(1);}97%{transform: scaleY(0.1);}}@keyframes hw-v4-hop{0%{transform: translateY(0) scale(1,1);}18%{transform: translateY(0.03em) scale(1.1,0.88);}45%{transform: translateY(-0.42em) scale(0.94,1.08);}75%{transform: translateY(0) scale(1.08,0.9);}100%{transform: translateY(0) scale(1,1);}}@keyframes hw-v4-spin-y{from{transform: rotateX(-18deg) rotateY(-28deg);}to{transform: rotateX(-18deg) rotateY(332deg);}}@keyframes hw-v4-spin{from{transform: rotateX(-22deg) rotateY(0deg);}to{transform: rotateX(-22deg) rotateY(360deg);}}@keyframes hw-v4-gyro{to{transform: var(--t) rotateZ(360deg);}}@keyframes hw-v4-prop{to{transform: rotateY(360deg);}}@keyframes hw-v4-zzz{0%{transform: translate(0,0);opacity: 0;}30%{opacity: 1;}100%{transform: translate(0.25em,-0.4em);opacity: 0;}}@keyframes hw-v4-rise{from{transform: translateY(1rem);opacity: 0;}to{transform: none;opacity: 1;}}@keyframes hw-v4-grow{from{transform: scaleY(0);}to{transform: scaleY(1);}}@keyframes hw-v4-burst{0%{transform: translate3d(0,0,0) rotateZ(0) rotateY(0) scale(1);opacity: 1;}100%{transform: translate3d(var(--dx),var(--dy),0) rotateZ(var(--rz)) rotateY(var(--ry)) scale(0.4);opacity: 0;}}homework.html) ---- */ @media screen{html body{background-color: var(--fm-surface);background-image: radial-gradient(ellipse 85% 42% at 50% 0%,color-mix(in srgb,var(--unit-accent,var(--fm-accent)) 14%,transparent),transparent 70%),radial-gradient(circle at 12% 8%,color-mix(in srgb,var(--fm-highlight) 12%,transparent),transparent 45%);background-attachment: fixed;}nav.family-shell{position: sticky;inset-block-start: 0;z-index: 40;display: flex;align-items: center;gap: var(--fm-space-2);min-block-size: 3.4rem;padding-block: 0.45rem;padding-inline: max(var(--fm-space-3),calc((100vw - 70rem) / 2));background: var(--fm-inverse);border-block-end: 3px solid var(--fm-highlight);box-shadow: var(--fm-shadow-float);overflow-x: auto;}nav.family-shell>a,nav.family-shell>button,html body nav.family-shell>a:not([aria-current=\"page\"]),html body nav.family-shell>button:not([aria-pressed=\"true\"]){display: inline-flex;align-items: center;justify-content: center;min-block-size: 2.75rem;padding-block: 0.35rem;padding-inline: 1rem;border: 1.5px solid color-mix(in srgb,var(--fm-text-inverse) 36%,transparent);border-radius: var(--fm-radius-pill);background: color-mix(in srgb,var(--fm-text-inverse) 12%,transparent);color: var(--fm-text-inverse);font-family: var(--fm-font-text);font-size: var(--fm-fs-sm);font-weight: 700;text-decoration: none;white-space: nowrap;cursor: pointer;transition: transform var(--fm-dur-1) var(--fm-ease);}nav.family-shell>a:hover,nav.family-shell>button:hover{background: color-mix(in srgb,var(--fm-text-inverse) 22%,transparent);border-color: color-mix(in srgb,var(--fm-text-inverse) 68%,transparent);color: var(--fm-text-inverse);transform: translateY(-1px);}html body nav.family-shell>a[aria-current=\"page\"],html body nav.family-shell>button[aria-pressed=\"true\"]{background: var(--fm-highlight);border-color: var(--fm-highlight);color: var(--fm-on-highlight);font-weight: 800;}nav.family-shell>button[data-family-language=\"en\"]{margin-inline-start: auto;}.hw-hero .fm-hero{border-radius: 1.75rem;border: 1.5px solid color-mix(in srgb,var(--unit-accent,var(--fm-accent)) 35%,var(--fm-lip));background-image: radial-gradient(ellipse 75% 70% at 80% 10%,color-mix(in srgb,var(--fm-highlight) 24%,transparent),transparent 65%),linear-gradient(155deg,color-mix(in srgb,var(--unit-accent,var(--fm-accent)) 82%,var(--fm-inverse)) 0%,var(--fm-inverse) 100%);box-shadow: 0 18px 44px color-mix(in srgb,var(--fm-inverse) 24%,transparent),0 4px 12px color-mix(in srgb,var(--fm-inverse) 12%,transparent);}.hw-hero .fm-hero__art{border-radius: 1.25rem;border: 1.5px solid color-mix(in srgb,var(--fm-text-inverse) 26%,transparent);background: linear-gradient(180deg,color-mix(in srgb,var(--unit-accent-tint,var(--fm-accent-tint)) 88%,var(--fm-raised)) 0%,var(--fm-raised) 100%);box-shadow: inset 0 2px 10px color-mix(in srgb,var(--fm-inverse) 10%,transparent);}.hw-hero .fm-hero__art>svg:not(.fm-iso){opacity: 0.92;}.hw-hero .fm-hero__title{letter-spacing: -0.02em;text-shadow: 0 2px 12px color-mix(in srgb,var(--fm-inverse) 40%,transparent);}.hw-hero .fm-hook{border: 1.5px solid color-mix(in srgb,var(--fm-highlight) 65%,var(--fm-lip));border-inline-start: 6px solid var(--fm-highlight);border-radius: 1.15rem;background: var(--fm-raised);box-shadow: 0 10px 26px color-mix(in srgb,var(--fm-inverse) 22%,transparent);transform: none;}.hw-hero .fm-hook__kicker{display: inline-flex;align-items: center;gap: 0.35rem;padding: 0.2rem 0.65rem;border-radius: var(--fm-radius-pill);background: var(--unit-accent-tint,var(--fm-accent-tint));color: var(--unit-accent-ink,var(--fm-accent-ink));font-weight: 800;}.hw-hero .hw-mission-start{border: 1.5px solid color-mix(in srgb,var(--fm-highlight) 55%,var(--fm-lip));border-block-start: 5px solid var(--fm-highlight);border-radius: 1.35rem;background: var(--fm-raised);box-shadow: 0 16px 36px color-mix(in srgb,var(--fm-inverse) 26%,transparent);padding: var(--fm-space-4);}.hw-mission-start .hw-tonight-time{display: grid;grid-template-columns: minmax(0,1fr);gap: var(--fm-space-2);padding: var(--fm-space-3);border-radius: 1rem;background: color-mix(in srgb,var(--unit-accent-tint,var(--fm-accent-tint)) 55%,var(--fm-surface));border: 1px solid color-mix(in srgb,var(--unit-accent,var(--fm-accent)) 28%,var(--fm-lip));}.hw-mission-start .hw-time-options{grid-column: 1;grid-row: auto;display: flex;flex-wrap: nowrap;gap: var(--fm-space-2);inline-size: 100%;min-inline-size: 0;}.hw-mission-start .hw-time-choice{flex: 1 1 auto;min-inline-size: 4.5rem;padding-inline: 0.85rem;border: 1.5px solid var(--fm-lip,var(--fm-border-strong));border-radius: var(--fm-radius-pill);background: var(--fm-raised);color: var(--fm-text);font-weight: 800;white-space: nowrap;box-shadow: var(--fm-shadow-raised);transition: transform var(--fm-dur-1) var(--fm-ease);}.hw-mission-start .hw-time-choice:hover{transform: translateY(-2px);border-color: var(--unit-accent,var(--fm-accent-ink));}.hw-mission-start .hw-time-choice.is-selected{border: 2px solid var(--fm-inverse);background: var(--fm-inverse);color: var(--fm-text-inverse);}.hw-mission-start .fm-btn--primary,.fm-btn--primary.fm-btn--lg{background: linear-gradient(180deg,color-mix(in srgb,var(--fm-highlight) 92%,white) 0%,var(--fm-highlight) 100%);color: var(--fm-on-highlight);border: 2px solid var(--fm-key-edge,var(--fm-primary));border-radius: var(--fm-radius-pill);box-shadow: 0 5px 0 var(--fm-key-edge,var(--fm-primary)),0 10px 24px color-mix(in srgb,var(--fm-inverse) 18%,transparent);font-weight: 800;letter-spacing: 0.01em;transition: transform var(--fm-dur-1) var(--fm-ease);}.hw-mission-start .fm-btn--primary:hover,.fm-btn--primary.fm-btn--lg:hover{transform: translateY(-2px);}.hw-mission-start .fm-btn--primary:active,.fm-btn--primary.fm-btn--lg:active{transform: translateY(3px);box-shadow: 0 2px 0 var(--fm-key-edge,var(--fm-primary));}.hw-hero-bigidea{padding: var(--fm-space-3) var(--fm-space-4);border-radius: 1.15rem;border: 1px solid color-mix(in srgb,var(--unit-accent,var(--fm-accent)) 30%,var(--fm-lip));border-inline-start: 5px solid var(--unit-accent,var(--fm-accent));background: var(--fm-raised);box-shadow: var(--fm-shadow-raised);}.hw-weekly-sheet{padding: var(--fm-space-3) var(--fm-space-4);border-radius: 1.15rem;border: 1px solid var(--fm-lip,var(--fm-border));background: var(--fm-raised);box-shadow: var(--fm-shadow-raised);}.hw-v4-card{border-radius: 1.5rem;border: 1.5px solid color-mix(in srgb,var(--unit-accent,var(--fm-accent)) 38%,var(--fm-lip));border-block-start: 5px solid var(--unit-accent,var(--fm-accent));background: linear-gradient(145deg,color-mix(in srgb,var(--unit-accent-tint,var(--fm-accent-tint)) 85%,var(--fm-raised)) 0%,var(--fm-raised) 58%,color-mix(in srgb,var(--fm-highlight) 14%,var(--fm-raised)) 100%);box-shadow: 0 12px 32px color-mix(in srgb,var(--fm-inverse) 10%,transparent);padding: var(--fm-space-5);}.hw-v4-card .hw-v4-actions .fm-btn{border: 1.5px solid var(--fm-lip,var(--fm-border-strong));border-radius: var(--fm-radius-pill);padding-inline: 1.1rem;font-weight: 800;transition: transform var(--fm-dur-1) var(--fm-ease);}.hw-v4-card .hw-v4-actions .fm-btn:hover{transform: translateY(-2px);box-shadow: var(--fm-shadow-float);}.hw-v4-tabs{flex-wrap: wrap;}.homework-tab-bar{padding: 0.65rem;border-radius: 1.35rem;border: 1.5px solid var(--fm-lip,var(--fm-border));background: var(--fm-raised);box-shadow: 0 10px 28px color-mix(in srgb,var(--fm-inverse) 9%,transparent);margin-block: var(--fm-space-4);}.homework-tab-btn{border-radius: 1rem;border: 1.5px solid transparent;font-weight: 800;transition: transform var(--fm-dur-1) var(--fm-ease);}.homework-tab-btn:hover{transform: translateY(-2px);background: var(--unit-accent-tint,var(--fm-accent-tint));}.homework-tab-btn.is-active{background: var(--fm-inverse);color: var(--fm-text-inverse);border-color: var(--fm-inverse);box-shadow: 0 6px 16px color-mix(in srgb,var(--fm-inverse) 24%,transparent);}.homework-tab-btn.is-active *{color: var(--fm-text-inverse);}.homework-tab-track{block-size: 8px;border-radius: var(--fm-radius-pill);background: var(--fm-sunken);overflow: hidden;}.homework-tab-track-fill{background: linear-gradient(90deg,var(--unit-accent,var(--fm-accent)) 0%,var(--fm-highlight) 100%);border-radius: var(--fm-radius-pill);}.fp-head{padding: 1.25rem 1.5rem;margin-block-end: var(--fm-space-4);border-radius: 1.25rem;border: 1px solid color-mix(in srgb,var(--unit-accent,var(--fm-accent)) 28%,var(--fm-lip));border-inline-start: 6px solid var(--unit-accent,var(--fm-accent));background: linear-gradient(135deg,color-mix(in srgb,var(--unit-accent-tint,var(--fm-accent-tint)) 80%,var(--fm-raised)) 0%,var(--fm-raised) 72%);box-shadow: var(--fm-shadow-raised);}.fp-card,.hw-colearn-card,.wb-card,.cf,.hw-nw,.hw-confidence,.hw-goal-card,.practice-tier{inline-size: 100%;max-inline-size: none;border-radius: 1.35rem;border: 1px solid var(--fm-lip,var(--fm-border));background: var(--fm-raised);box-shadow: 0 8px 24px color-mix(in srgb,var(--fm-inverse) 7%,transparent);}.fp-concept-start.big-idea{border-block-start: 5px solid var(--fm-highlight);background: linear-gradient(160deg,color-mix(in srgb,var(--fm-highlight) 14%,var(--fm-raised)) 0%,var(--fm-raised) 55%);}.wb-card{border-block-start: 5px solid var(--fm-accent);}.hw-goal-card.fp-progress{border-inline-start: 6px solid var(--fm-highlight);background: linear-gradient(145deg,var(--fm-raised) 0%,color-mix(in srgb,var(--unit-accent-tint,var(--fm-accent-tint)) 65%,var(--fm-raised)) 100%);padding: var(--fm-space-4);}.problem-header-row{display: flex;align-items: center;gap: var(--fm-space-2);padding-block-end: var(--fm-space-2);margin-block-end: var(--fm-space-3);border-block-end: 1px solid var(--fm-lip,var(--fm-border));}.problem-number-badge{display: inline-flex;align-items: center;justify-content: center;min-inline-size: 2.35rem;min-block-size: 2.35rem;padding-inline: 0.7rem;border-radius: var(--fm-radius-pill);background: var(--fm-inverse);color: var(--fm-text-inverse);font-weight: 800;box-shadow: var(--fm-shadow-raised);}.mc-options{display: grid;grid-template-columns: minmax(0,1fr);gap: 0.75rem;margin-block: var(--fm-space-3);}@media (min-width: 42rem){.mc-options{grid-template-columns: repeat(2,minmax(0,1fr));}}.mc-option-label,label:has(>.choice-text),button:has(>.choice-text){display: flex;align-items: center;gap: 0.75rem;padding: 0.9rem 1.1rem;border: 1.5px solid var(--fm-lip,var(--fm-border-strong));border-radius: 1rem;background: var(--fm-raised);box-shadow: 0 3px 10px color-mix(in srgb,var(--fm-inverse) 6%,transparent);cursor: pointer;transition: transform var(--fm-dur-1) var(--fm-ease);}.mc-option-label:hover,label:has(>.choice-text):hover,button:has(>.choice-text):hover{transform: translateY(-2px);border-color: var(--unit-accent,var(--fm-accent-ink));box-shadow: 0 8px 20px color-mix(in srgb,var(--fm-inverse) 11%,transparent);}.mc-option-label:has(input:checked),label:has(>input:checked){border: 2px solid var(--unit-accent-ink,var(--fm-accent-ink));background: var(--unit-accent-tint,var(--fm-accent-tint));box-shadow: 0 6px 18px color-mix(in srgb,var(--unit-accent,var(--fm-accent)) 22%,transparent);}.btn-check-one{border-radius: var(--fm-radius-pill);padding-inline: 1.5rem;font-weight: 800;box-shadow: 0 4px 12px color-mix(in srgb,var(--fm-inverse) 16%,transparent);transition: transform var(--fm-dur-1) var(--fm-ease);}.btn-check-one:hover{transform: translateY(-2px);}.coach-step-help,.coach-scratchpad-btn{border-radius: var(--fm-radius-pill);border: 1.5px solid color-mix(in srgb,var(--unit-accent,var(--fm-accent)) 35%,var(--fm-lip));background: color-mix(in srgb,var(--unit-accent-tint,var(--fm-accent-tint)) 55%,var(--fm-raised));font-weight: 700;}.hw-intelligence-actions,.hw-adaptive-bar{display: flex;flex-wrap: wrap;gap: var(--fm-space-2);align-items: center;}.hw-stop-nav,.hw-stop-footer,.hw-stop-bar,.hw-stop-next{position: relative;z-index: 4;}}@media (prefers-reduced-motion: reduce){nav.family-shell>a:hover,nav.family-shell>button:hover,.hw-mission-start .hw-time-choice:hover,.hw-mission-start .fm-btn--primary:hover,.homework-tab-btn:hover,.mc-option-label:hover,label:has(>.choice-text):hover,button:has(>.choice-text):hover,.btn-check-one:hover,.hw-v4-card .hw-v4-actions .fm-btn:hover,.hw-v4-buddy,.hw-v4-buddy *,.hw-v4-cube,.hw-v4-orb *,.hw-v4-fc .fc-in,.hw-v4-bar .col,.hw-v4-reward,.hw-v4-bubble,.hw-v4-fx .p{animation: none;transition: none;transform: none;}}@media print{.hw-v4-card,.hw-v4-chip,.hw-v4-reward,.hw-v4-fx,.hw-v4-sheet,.hw-v4-bubble,.hw-v4-more{display: none;}}"; document.head.appendChild(s);
// biome-ignore-all lint/correctness/noUndeclaredVariables: core and play are joined into one function scope by homework-v4.mjs, so each file uses the other's names
// biome-ignore-all lint/correctness/noUnusedVariables: functions defined here are called from the sibling file in the same scope
/* Family Math Studio 4.0, part 1 of 2: the Studio Buddy, reactions, trophy cubes and the sheet.
   Concatenated with homework-v4.play.js inside ONE function scope by scripts/lib/homework-v4.mjs, so names are shared.
   Rules this file keeps: nothing leaves the device, no timer, no streak loss, a miss never scolds, motion respects the
   reader's reduced-motion setting, every control is a real button, every drawing is aria-hidden with the text beside it. */
var cfgEl = document.getElementById("hw_v4_cfg");
var CFG = null;
try {
  CFG = JSON.parse(cfgEl.textContent);
} catch (e) {
  /* no config on this page: the layer stays off */
}
/* No top-level return: this file must parse on its own (validate:js-syntax). When off, only inert declarations run. */
var V4_ON = Boolean(CFG && !window.__hwV4);
if (V4_ON) window.__hwV4 = true;
var D = document;
var B = D.body;
var KEY = "ewl_fs4_v1";
var UNIT_GEMS = ["🌟", "📊", "⚖️", "💯", "📐", "🧮", "🧭", "📈", "🔷", "🎓"];

/* ---- device-only store ------------------------------------------------------------------------------------------ */
function loadStore() {
  try {
    var s = JSON.parse(window.localStorage.getItem(KEY));
    if (s && typeof s === "object") return s;
  } catch (e) {
    /* storage blocked or empty: the page still works */
  }
  return {};
}
var S = loadStore();
var awake = false;
S.buddy = S.buddy || { kind: "cubo", name: "" };
S.trophies = Array.isArray(S.trophies) ? S.trophies : [];
S.days = S.days || {};
S.lessons = S.lessons || {};
S.pairs = S.pairs || {};
S.remind = S.remind || { days: [1, 2, 3, 4], time: "18:00" };
function saveStore() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {
    /* full or blocked */
  }
}

/* ---- tiny helpers ----------------------------------------------------------------------------------------------- */
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function bi(en, es) {
  return '<span class="lang-en">' + en + '</span><span class="lang-es" lang="es">' + es + "</span>";
}
function isEs() {
  return D.documentElement.lang === "es";
}
function pick(en, es) {
  return isEs() ? es : en;
}
function p2(n) {
  return (n < 10 ? "0" : "") + n;
}
function reduced() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {
    return false;
  }
}
function todayKey() {
  var d = new Date();
  return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
}
function labelAttrs(en, es) {
  return (
    'aria-label="' +
    esc(pick(en, es)) +
    '" data-aria-en="' +
    esc(en) +
    '" data-aria-es="' +
    esc(es) +
    '"'
  );
}
function icon(name) {
  return (
    '<svg class="fm-icon" aria-hidden="true" focusable="false"><use href="#fi-' + name + '"/></svg>'
  );
}
var live = D.createElement("div");
live.className = "hw-v4-live";
live.setAttribute("role", "status");
live.setAttribute("aria-live", "polite");
function announce(en, es) {
  live.textContent = "";
  window.setTimeout(function () {
    live.textContent = pick(en, es);
  }, 30);
}

/* ---- the buddy: four 3D characters drawn with CSS, one shared face --------------------------------------------- */
var KINDS = [
  { k: "cubo", en: "Cubo", es: "Cubo", blurb: ["a tumbling cube", "un cubo que rueda"] },
  { k: "orbi", en: "Orbi", es: "Orbi", blurb: ["a glowing orb", "una esfera brillante"] },
  { k: "prisma", en: "Prisma", es: "Prisma", blurb: ["a sparkling gem", "una gema brillante"] },
  { k: "blip", en: "Blip", es: "Blip", blurb: ["a bouncy blob", "una bolita saltarina"] },
];
function kindOf(k) {
  for (var i = 0; i < KINDS.length; i++) if (KINDS[i].k === k) return KINDS[i];
  return KINDS[0];
}
function faceHTML() {
  return '<div class="hw-v4-face"><i class="e e1"></i><i class="e e2"></i><b class="m"></b><i class="cheek c1"></i><i class="cheek c2"></i></div>';
}
function buddyHTML(extra) {
  var k = S.buddy.kind;
  var body;
  if (k === "cubo") {
    body =
      '<div class="hw-v4-body hw-v4-cubebody"><i class="f ft"></i><i class="f fb"></i><i class="f fl"></i><i class="f fr"></i><i class="f fk"></i><i class="f ff">' +
      faceHTML() +
      "</i></div>";
  } else {
    body =
      '<div class="hw-v4-body"><i class="shape"></i>' +
      faceHTML() +
      (k === "orbi" ? '<i class="ring"></i>' : "") +
      "</div>";
  }
  return (
    '<div class="hw-v4-buddy hw-v4-k-' +
    k +
    (extra ? " " + extra : "") +
    '" data-mood="sleep" data-level="0" aria-hidden="true">' +
    '<i class="hw-v4-shadow"></i><div class="hw-v4-lift">' +
    body +
    '<i class="a a-ant"></i><i class="a a-halo"></i><i class="a a-prop"></i><i class="a a-crown"></i></div>' +
    '<span class="hw-v4-zzz">z<small>z</small></span></div>'
  );
}
function allBuddies() {
  return D.querySelectorAll(".hw-v4-buddy");
}
function setMood(mood, ms) {
  Array.prototype.forEach.call(allBuddies(), function (b) {
    b.dataset.mood = mood;
    if (mood === "cheer") {
      b.classList.remove("is-hop");
      void b.offsetWidth;
      b.classList.add("is-hop");
    }
  });
  if (ms) {
    window.clearTimeout(setMood.t);
    setMood.t = window.setTimeout(function () {
      setMood(baseMood());
    }, ms);
  }
}
function baseMood() {
  return snapshot().done > 0 || awake ? "idle" : "sleep";
}

/* ---- progress: read the page's own definition of "done" ---------------------------------------------------------- */
function snapshot() {
  try {
    if (typeof hwGoalSnapshot === "function") return hwGoalSnapshot();
  } catch (e) {
    /* fall through */
  }
  var all = D.querySelectorAll(".problem-section");
  var done = D.querySelectorAll(".problem-section.correct, .problem-section.reviewed").length;
  return { done: done, goal: Math.max(1, Math.min(5, all.length)), available: all.length };
}
function levelFor(snap) {
  return snap.done <= 0 ? 0 : Math.min(4, Math.ceil((snap.done * 4) / Math.max(1, snap.goal)));
}
var SAY = {
  hello: [
    [
      "Hi! I am asleep. Wake me with one problem.",
      "¡Hola! Estoy dormido. Despiértame con un problema.",
    ],
  ],
  good: [
    ["Yes! That gave me energy.", "¡Sí! Eso me dio energía."],
    ["Nice thinking. I feel stronger.", "Buen razonamiento. Me siento más fuerte."],
    ["You figured it out. Spin time!", "Lo resolviste. ¡A girar!"],
    ["I like how you worked that out.", "Me gusta cómo lo resolviste."],
  ],
  think: [
    ["Hmm. Let us look at it together.", "Mmm. Miremos juntos."],
    ["Almost. Try a hint with me.", "Casi. Prueba una pista conmigo."],
  ],
  done: [["We did it! A new trophy cube!", "¡Lo logramos! ¡Un cubo trofeo nuevo!"]],
  back: [["Welcome back! Ready for more?", "¡Bienvenido de nuevo! ¿Listo para más?"]],
};
var sayN = 0;
function say(group, quiet) {
  var list = SAY[group];
  var m = list[sayN++ % list.length];
  Array.prototype.forEach.call(D.querySelectorAll("[data-v4-say]"), function (el) {
    el.innerHTML = bi(esc(m[0]), esc(m[1]));
  });
  var bub = quiet ? null : D.querySelector(".hw-v4-bubble");
  if (bub) {
    bub.innerHTML = bi(esc(m[0]), esc(m[1]));
    bub.hidden = false;
    window.clearTimeout(say.t);
    say.t = window.setTimeout(function () {
      bub.hidden = true;
    }, 3400);
  }
  if (group === "done") announce(m[0], m[1]);
}
function refresh() {
  var snap = snapshot();
  var lvl = levelFor(snap);
  Array.prototype.forEach.call(allBuddies(), function (b) {
    b.dataset.level = String(lvl);
  });
  var p = Math.min(1, snap.done / Math.max(1, snap.goal));
  Array.prototype.forEach.call(D.querySelectorAll("[data-v4-meter]"), function (m) {
    m.style.setProperty("--p", String(p));
  });
  Array.prototype.forEach.call(D.querySelectorAll("[data-v4-count]"), function (m) {
    m.innerHTML = bi(
      snap.done + " of " + snap.goal + " problems",
      snap.done + " de " + snap.goal + " problemas",
    );
  });
  var chip = D.querySelector(".hw-v4-chip");
  if (chip) {
    chip.style.setProperty("--p", String(p));
    chip.setAttribute(
      "aria-label",
      pick(
        "Studio Buddy, " + snap.done + " of " + snap.goal + " problems",
        "Compañero del estudio, " + snap.done + " de " + snap.goal + " problemas",
      ),
    );
  }
  if (!D.querySelector('.hw-v4-buddy[data-mood="cheer"]')) setMood(baseMood());
}

/* ---- effects: a burst of tumbling cubes, only when motion is welcome --------------------------------------------- */
var fx = D.createElement("div");
fx.className = "hw-v4-fx";
fx.setAttribute("aria-hidden", "true");
function burst(el, count) {
  if (reduced() || !el) return;
  var host =
    dlg && dlg.open
      ? dlg
      : B; /* a modal sheet sits in the top layer, so the burst must live inside it */
  if (fx.parentNode !== host) host.appendChild(fx);
  var r = el.getBoundingClientRect();
  var cx = r.left + r.width / 2;
  var cy = r.top + r.height / 2;
  for (var i = 0; i < (count || 16); i++) {
    var c = D.createElement("i");
    var a = (Math.PI * 2 * i) / (count || 16) + Math.random() * 0.5;
    var dist = 60 + Math.random() * 90;
    c.className = "p c" + (i % 5);
    c.style.left = cx + "px";
    c.style.top = cy + "px";
    c.style.setProperty("--dx", Math.cos(a) * dist + "px");
    c.style.setProperty("--dy", Math.sin(a) * dist - 30 + "px");
    c.style.setProperty("--rz", Math.round(Math.random() * 540 - 270) + "deg");
    c.style.setProperty("--ry", Math.round(Math.random() * 720) + "deg");
    fx.appendChild(c);
    (function (n) {
      window.setTimeout(function () {
        if (n.parentNode) n.parentNode.removeChild(n);
      }, 1400);
    })(c);
  }
}

/* ---- trophy cubes: six faces carry the lesson's own words -------------------------------------------------------- */
function cubeHTML(t, big) {
  var w = t.w || [];
  var face = function (cls, inner) {
    return '<i class="tf ' + cls + '">' + inner + "</i>";
  };
  var term = function (i) {
    return w[i]
      ? '<span class="tw">' + bi(esc(w[i][0]), esc(w[i][1] || w[i][0])) + "</span>"
      : '<span class="tw">★</span>';
  };
  return (
    '<div class="hw-v4-cube' +
    (big ? " is-big" : "") +
    '" data-cube>' +
    face(
      "t-front",
      "<b>" +
        esc(t.id) +
        '</b><span aria-hidden="true">' +
        UNIT_GEMS[(t.u || 1) % UNIT_GEMS.length] +
        "</span>",
    ) +
    face("t-back", term(0)) +
    face("t-right", '<span class="tt">' + bi(esc(t.t), esc(t.te || t.t)) + "</span>") +
    face("t-left", term(1)) +
    face("t-top", '<span aria-hidden="true">★</span>') +
    face("t-bottom", term(2)) +
    "</div>"
  );
}
function trophyText(t) {
  var words = (t.w || [])
    .map(function (x) {
      return pick(x[0], x[1] || x[0]);
    })
    .join(", ");
  return pick(
    "Lesson " + t.id + ": " + t.t + ". Words on this cube: " + words + ".",
    "Lección " + t.id + ": " + (t.te || t.t) + ". Palabras de este cubo: " + words + ".",
  );
}
var vocabP = null;
function vocabItems() {
  if (!vocabP) {
    vocabP =
      CFG.vocab && typeof window.fetch === "function"
        ? window
            .fetch(CFG.vocab)
            .then(function (r) {
              return r.ok ? r.json() : [];
            })
            .catch(function () {
              return [];
            })
        : Promise.resolve([]);
  }
  return vocabP;
}
function earnTrophy() {
  if (
    S.trophies.some(function (t) {
      return t.id === CFG.id;
    })
  )
    return Promise.resolve(null);
  return vocabItems().then(function (items) {
    var words = (items || [])
      .filter(function (x) {
        return x && x.term && x.term.length <= 26;
      })
      .slice(0, 3)
      .map(function (x) {
        return [x.term, x.termEs || x.term];
      });
    var t = { id: CFG.id, u: CFG.unit, t: CFG.title, te: CFG.titleEs, w: words, d: todayKey() };
    S.trophies.push(t);
    if (S.trophies.length > 80) S.trophies.shift();
    saveStore();
    return t;
  });
}
function wireSpin(wrap) {
  var cube = wrap.querySelector("[data-cube]");
  var ax = -22;
  var ay = -32;
  var x0 = null;
  var y0 = null;
  function apply() {
    cube.style.transform = "rotateX(" + ax + "deg) rotateY(" + ay + "deg)";
  }
  wrap.addEventListener("pointerdown", function (e) {
    x0 = e.clientX;
    y0 = e.clientY;
    wrap.classList.add("is-held");
    apply();
    try {
      wrap.setPointerCapture(e.pointerId);
    } catch (er) {
      /* ok */
    }
  });
  wrap.addEventListener("pointermove", function (e) {
    if (x0 == null) return;
    ay += (e.clientX - x0) * 0.7;
    ax -= (e.clientY - y0) * 0.7;
    x0 = e.clientX;
    y0 = e.clientY;
    apply();
  });
  var up = function () {
    x0 = null;
  };
  wrap.addEventListener("pointerup", up);
  wrap.addEventListener("pointercancel", up);
  wrap.addEventListener("keydown", function (e) {
    var step = { ArrowLeft: [0, -45], ArrowRight: [0, 45], ArrowUp: [-45, 0], ArrowDown: [45, 0] }[
      e.key
    ];
    if (!step) return;
    e.preventDefault();
    wrap.classList.add("is-held");
    ax += step[0];
    ay += step[1];
    apply();
  });
  wrap.addEventListener("click", function (e) {
    if (e.target.closest("[data-v4-turn]")) {
      wrap.classList.add("is-held");
      ay += 90;
      apply();
    }
  });
}

/* ---- reward card shown the moment a session is finished ---------------------------------------------------------- */
function showReward(t) {
  var old = D.querySelector(".hw-v4-reward");
  if (old) old.parentNode.removeChild(old);
  var box = D.createElement("div");
  box.className = "hw-v4-reward fm-no-print";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", pick("New trophy cube", "Cubo trofeo nuevo"));
  box.innerHTML =
    '<div class="hw-v4-spinwrap" aria-hidden="true">' +
    cubeHTML(t, true) +
    '</div><div class="hw-v4-reward-txt"><strong>' +
    bi("New trophy cube!", "¡Cubo trofeo nuevo!") +
    "</strong><span>" +
    bi(
      "Lesson " + esc(t.id) + " is on your shelf. Spin it to review the words.",
      "La lección " + esc(t.id) + " está en tu estante. Gíralo para repasar las palabras.",
    ) +
    '</span><span class="hw-v4-reward-btns"><button type="button" class="fm-btn fm-btn--primary" data-v4-open="trophies">' +
    bi("See my shelf", "Ver mi estante") +
    '</button><button type="button" class="fm-btn" data-v4-dismiss>' +
    bi("Keep going", "Seguir") +
    "</button></span></div>";
  B.appendChild(box);
  burst(box.querySelector(".hw-v4-spinwrap"), 26);
}
function complete() {
  var rec = (S.lessons[CFG.id] = S.lessons[CFG.id] || {});
  if (rec.done) return;
  rec.done = todayKey();
  saveStore();
  setMood("cheer", 2600);
  say("done");
  earnTrophy().then(function (t) {
    if (t) showReward(t);
    updateShelfViews();
  });
}

/* ---- reacting to answers ---------------------------------------------------------------------------------------- */
var seen = {};
var armed = false;
function stateOf(sec) {
  if (sec.classList.contains("correct")) return "c";
  if (sec.classList.contains("reviewed")) return "r";
  if (sec.classList.contains("incorrect")) return "x";
  return "";
}
function baseline() {
  Array.prototype.forEach.call(D.querySelectorAll(".problem-section"), function (s) {
    seen[s.id] = stateOf(s);
  });
  armed = true;
  awake = false;
  refresh();
  if (snapshot().done > 0) {
    say("back");
  }
}
function onSection(sec) {
  var now = stateOf(sec);
  var prev = seen[sec.id] || "";
  if (now === prev) return;
  seen[sec.id] = now;
  if (!armed) return;
  var snap = snapshot();
  if ((now === "c" || now === "r") && prev !== "c" && prev !== "r") {
    var day = todayKey();
    S.days[day] = (S.days[day] || 0) + 1;
    var rec = (S.lessons[CFG.id] = S.lessons[CFG.id] || {});
    rec.n = snap.done;
    rec.g = snap.goal;
    saveStore();
    awake = true;
    refresh();
    setMood("cheer", 1500);
    burst(D.querySelector(".hw-v4-chip") || D.querySelector(".hw-v4-stage"), 18);
    var st = D.querySelector(".hw-v4-stage");
    if (st && st.offsetParent) burst(st, 14);
    say("good");
    if (snap.done >= snap.goal) complete();
  } else if (now === "x") {
    setMood("think", 2200);
    say("think");
  }
}
function watchProblems() {
  var timer = null;
  var pending = {};
  var mo = new MutationObserver(function (list) {
    list.forEach(function (m) {
      var sec = m.target.closest && m.target.closest(".problem-section");
      if (sec && sec.id) pending[sec.id] = sec;
    });
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      var secs = pending;
      pending = {};
      Object.keys(secs).forEach(function (id) {
        onSection(secs[id]);
      });
      refresh();
    }, 120);
  });
  mo.observe(B, { subtree: true, attributes: true, attributeFilter: ["class"] });
}

/* ---- the sheet: tabs for Buddy, Trophies, Play, Calm, Family ---------------------------------------------------- */
var TABS = [
  ["buddy", "Buddy", "Compañero"],
  ["trophies", "Trophies", "Trofeos"],
  ["play", "Play", "Jugar"],
  ["calm", "Calm", "Calma"],
  ["family", "Family", "Familia"],
];
var dlg = null;
var PANELS = {};
function buildSheet() {
  if (dlg) return;
  dlg = D.createElement("dialog");
  dlg.className = "fm-sheet hw-v4-sheet fm-no-print";
  dlg.id = "hw_v4_sheet";
  dlg.setAttribute("aria-labelledby", "hw_v4_title");
  var tabs = TABS.map(function (t, i) {
    return (
      '<button type="button" role="tab" class="hw-v4-tab" id="hw_v4_tab_' +
      t[0] +
      '" aria-controls="hw_v4_p_' +
      t[0] +
      '" aria-selected="' +
      (i === 0) +
      '" tabindex="' +
      (i === 0 ? 0 : -1) +
      '" data-v4-tab="' +
      t[0] +
      '">' +
      bi(t[1], t[2]) +
      "</button>"
    );
  }).join("");
  var panels = TABS.map(function (t) {
    return (
      '<div role="tabpanel" class="hw-v4-panel" id="hw_v4_p_' +
      t[0] +
      '" aria-labelledby="hw_v4_tab_' +
      t[0] +
      '" hidden></div>'
    );
  }).join("");
  dlg.innerHTML =
    '<span class="fm-sheet__grab" aria-hidden="true"></span><div class="fm-sheet__head"><h2 id="hw_v4_title" class="fm-card__title">' +
    bi("Family Math Studio", "Estudio familiar de matemáticas") +
    ' <span class="hw-v4-ver">4.0</span></h2><button type="button" class="fm-btn fm-btn--icon" data-v4-close ' +
    labelAttrs("Close", "Cerrar") +
    ">" +
    icon("close") +
    '</button></div><div class="fm-sheet__body"><div role="tablist" class="hw-v4-tabs" ' +
    labelAttrs("Studio sections", "Secciones del estudio") +
    ">" +
    tabs +
    "</div>" +
    panels +
    "</div>";
  B.appendChild(dlg);
  TABS.forEach(function (t) {
    PANELS[t[0]] = D.getElementById("hw_v4_p_" + t[0]);
  });
  dlg.addEventListener("click", function (e) {
    if (e.target === dlg) closeSheet();
  });
  dlg.addEventListener("close", function () {
    if (window.hwV4Pause) window.hwV4Pause();
    setMood(baseMood());
  });
}
function selectTab(name) {
  buildSheet();
  TABS.forEach(function (t) {
    var on = t[0] === name;
    var btn = D.getElementById("hw_v4_tab_" + t[0]);
    btn.setAttribute("aria-selected", String(on));
    btn.tabIndex = on ? 0 : -1;
    PANELS[t[0]].hidden = !on;
  });
  if (window.hwV4Pause) window.hwV4Pause();
  var render = RENDER[name];
  if (render) render(PANELS[name]);
}
function openSheet(name) {
  buildSheet();
  selectTab(name || "buddy");
  if (!dlg.open) {
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  }
}
function closeSheet() {
  if (!dlg) return;
  if (typeof dlg.close === "function") dlg.close();
  else dlg.removeAttribute("open");
}
var RENDER = {};

/* Buddy tab: a big 3D stage, a nickname, four characters to choose from. */
RENDER.buddy = function (el) {
  var k = kindOf(S.buddy.kind);
  var pickers = KINDS.map(function (x) {
    var cur = x.k === S.buddy.kind;
    return (
      '<button type="button" class="hw-v4-pick" data-v4-kind="' +
      x.k +
      '" aria-pressed="' +
      cur +
      '"><span class="hw-v4-pick-art" aria-hidden="true">' +
      buddyHTML("is-mini")
        .replace("hw-v4-k-" + S.buddy.kind, "hw-v4-k-" + x.k)
        .replace(/data-mood="sleep"/, 'data-mood="idle"') +
      "</span><span>" +
      esc(x.en) +
      '</span><span class="hw-v4-sub">' +
      bi(esc(x.blurb[0]), esc(x.blurb[1])) +
      "</span></button>"
    );
  }).join("");
  el.innerHTML =
    '<div class="hw-v4-stage hw-v4-stage-lg" data-v4-stage role="button" tabindex="0" ' +
    labelAttrs("Say hi to your buddy", "Saluda a tu compañero") +
    ">" +
    buddyHTML("is-lg") +
    "</div>" +
    '<p class="hw-v4-say" data-v4-say>' +
    bi("Tap me to say hi!", "¡Tócame para saludar!") +
    '</p><div class="hw-v4-meterrow"><span data-v4-count></span><span class="hw-v4-meter" data-v4-meter aria-hidden="true"><i></i></span></div>' +
    '<p class="hw-v4-note">' +
    bi(
      "Every problem you check gives " + esc(k.en) + " energy. Misses never take any away.",
      "Cada problema que revisas le da energía a " +
        esc(k.es) +
        ". Los errores nunca se la quitan.",
    ) +
    "</p>" +
    '<fieldset class="fm-field"><legend class="fm-label">' +
    bi("Choose a buddy", "Elige un compañero") +
    '</legend><div class="hw-v4-picks">' +
    pickers +
    "</div></fieldset>" +
    '<label class="fm-field"><span class="fm-label">' +
    bi(
      "A nickname for your buddy (stays on this device)",
      "Un apodo para tu compañero (se queda en este dispositivo)",
    ) +
    '</span><input type="text" class="fm-input hw-v4-name" maxlength="14" autocomplete="off" value="' +
    esc(S.buddy.name) +
    '" data-v4-name></label>';
  refresh();
};

/* Trophies tab: the shelf, with one cube enlarged to spin. */
var shelfSel = null;
RENDER.trophies = function (el) {
  var list = S.trophies.slice().reverse();
  if (!list.length) {
    el.innerHTML =
      '<div class="hw-v4-empty"><div class="hw-v4-ghost" aria-hidden="true"></div><p>' +
      bi(
        "Finish a session to earn your first trophy cube. Its sides show the words you learned.",
        "Termina una sesión para ganar tu primer cubo trofeo. Sus lados muestran las palabras que aprendiste.",
      ) +
      "</p></div>";
    return;
  }
  var cur =
    list.filter(function (t) {
      return t.id === shelfSel;
    })[0] || list[0];
  shelfSel = cur.id;
  el.innerHTML =
    '<div class="hw-v4-spinwrap hw-v4-spinwrap-lg" tabindex="0" role="group" ' +
    labelAttrs(
      "Trophy cube. Drag or use arrow keys to turn it.",
      "Cubo trofeo. Arrástralo o usa las flechas para girarlo.",
    ) +
    ">" +
    cubeHTML(cur, true) +
    '<button type="button" class="fm-btn hw-v4-turn" data-v4-turn>' +
    bi("Turn", "Girar") +
    '</button></div><p class="hw-v4-caption" role="status">' +
    esc(trophyText(cur)) +
    "</p>" +
    '<p class="hw-v4-count">' +
    bi(
      list.length + (list.length === 1 ? " trophy on this device" : " trophies on this device"),
      list.length +
        (list.length === 1 ? " trofeo en este dispositivo" : " trofeos en este dispositivo"),
    ) +
    '</p><ul class="hw-v4-shelf">' +
    list
      .map(function (t) {
        return (
          '<li><button type="button" class="hw-v4-mini" data-v4-sel="' +
          esc(t.id) +
          '" aria-pressed="' +
          (t.id === cur.id) +
          '" aria-label="' +
          esc(trophyText(t)) +
          '"><span class="hw-v4-mini-art" aria-hidden="true">' +
          cubeHTML(t, false) +
          "</span><span>" +
          esc(t.id) +
          "</span></button></li>"
        );
      })
      .join("") +
    "</ul>";
  wireSpin(el.querySelector(".hw-v4-spinwrap"));
};
function updateShelfViews() {
  if (dlg && dlg.open && !PANELS.trophies.hidden) RENDER.trophies(PANELS.trophies);
  var c = D.querySelector("[data-v4-trophy-count]");
  if (c) c.textContent = String(S.trophies.length);
}

/* ---- the home card and the top-bar chip ------------------------------------------------------------------------ */
function buildChip() {
  var more = D.getElementById("hw_more_button");
  if (!more || !more.parentNode) return;
  var chip = D.createElement("button");
  chip.type = "button";
  chip.className = "fm-btn fm-btn--icon hw-v4-chip";
  chip.setAttribute("data-v4-open", "buddy");
  chip.setAttribute("aria-haspopup", "dialog");
  chip.setAttribute("data-aria-en", "Studio Buddy");
  chip.setAttribute("data-aria-es", "Compañero del estudio");
  chip.innerHTML =
    '<svg class="hw-v4-ring" viewBox="0 0 44 44" aria-hidden="true" focusable="false"><circle class="rb" cx="22" cy="22" r="19"/><circle class="rf" cx="22" cy="22" r="19" pathLength="100"/></svg>' +
    buddyHTML("is-chip") +
    '<span class="hw-v4-bubble" hidden aria-hidden="true"></span>';
  more.parentNode.insertBefore(chip, more);
}
function buildCard() {
  var anchor = D.querySelector(".hw-weekly-sheet") || D.querySelector(".fm-hero");
  if (!anchor || !anchor.parentNode) return;
  var card = D.createElement("section");
  card.className = "hw-v4-card fm-no-print";
  card.id = "hw_v4_card";
  card.setAttribute("aria-labelledby", "hw_v4_card_t");
  card.innerHTML =
    '<div class="hw-v4-stage" data-v4-stage role="button" tabindex="0" ' +
    labelAttrs("Say hi to your buddy", "Saluda a tu compañero") +
    ">" +
    buddyHTML("is-card") +
    "</div>" +
    '<div class="hw-v4-card-body"><p class="hw-v4-kicker">' +
    bi("Family Math Studio 4.0", "Estudio familiar de matemáticas 4.0") +
    "</p>" +
    '<h2 id="hw_v4_card_t" class="hw-v4-card-title">' +
    bi("Your Studio Buddy", "Tu compañero del estudio") +
    "</h2>" +
    '<p class="hw-v4-say" data-v4-say>' +
    bi(
      "Hi! I am asleep. Wake me with one problem.",
      "¡Hola! Estoy dormido. Despiértame con un problema.",
    ) +
    "</p>" +
    '<div class="hw-v4-meterrow"><span data-v4-count></span><span class="hw-v4-meter" data-v4-meter aria-hidden="true"><i></i></span></div>' +
    '<div class="hw-v4-actions"><button type="button" class="fm-btn fm-btn--primary" data-v4-open="play">' +
    bi("Play Flip Pairs", "Jugar Pares") +
    "</button>" +
    '<button type="button" class="fm-btn" data-v4-open="trophies">' +
    bi("Trophies", "Trofeos") +
    " (<span data-v4-trophy-count>" +
    S.trophies.length +
    "</span>)</button>" +
    '<button type="button" class="fm-btn" data-v4-open="calm">' +
    bi("Calm minute", "Minuto de calma") +
    "</button>" +
    '<button type="button" class="fm-btn" data-v4-open="buddy">' +
    bi("Customize", "Personalizar") +
    "</button></div></div>";
  anchor.parentNode.insertBefore(card, anchor.nextSibling);
}
function buildMoreEntries() {
  var body = D.querySelector("#hw_more_sheet .fm-sheet__body");
  if (!body) return;
  var box = D.createElement("div");
  box.className = "hw-v4-more fm-stack fm-stack--sm";
  box.innerHTML =
    '<button type="button" class="fm-btn fm-btn--block" data-v4-open="buddy" data-v4-from-more>' +
    bi("Studio Buddy and trophies", "Compañero y trofeos") +
    "</button>" +
    '<button type="button" class="fm-btn fm-btn--block" data-v4-open="play" data-v4-from-more>' +
    bi("Games and calm minute", "Juegos y minuto de calma") +
    "</button>" +
    '<button type="button" class="fm-btn fm-btn--block" data-v4-open="family" data-v4-from-more>' +
    bi("Reminders and weekly recap", "Recordatorios y resumen semanal") +
    "</button>";
  body.insertBefore(box, body.firstChild);
}
function poke() {
  awake = true;
  setMood("cheer", 1300);
  Array.prototype.forEach.call(D.querySelectorAll(".hw-v4-stage"), function (st) {
    burst(st, 8);
  });
  say("good");
}

/* ---- one delegated listener for everything this layer owns ----------------------------------------------------- */
D.addEventListener("click", function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var open = t.closest("[data-v4-open]");
  if (open) {
    if (open.hasAttribute("data-v4-from-more")) {
      var more = D.getElementById("hw_more_sheet");
      if (more && more.open && more.close) more.close();
    }
    var rw = D.querySelector(".hw-v4-reward");
    if (rw && rw.parentNode) rw.parentNode.removeChild(rw);
    return openSheet(open.getAttribute("data-v4-open"));
  }
  if (t.closest("[data-v4-close]")) return closeSheet();
  if (t.closest("[data-v4-dismiss]")) {
    var r2 = t.closest(".hw-v4-reward");
    if (r2 && r2.parentNode) r2.parentNode.removeChild(r2);
    return;
  }
  var tab = t.closest("[data-v4-tab]");
  if (tab) return selectTab(tab.getAttribute("data-v4-tab"));
  var kind = t.closest("[data-v4-kind]");
  if (kind) {
    S.buddy.kind = kind.getAttribute("data-v4-kind");
    saveStore();
    Array.prototype.forEach.call(D.querySelectorAll(".hw-v4-stage, .hw-v4-chip"), function (h) {
      var b = h.querySelector(".hw-v4-buddy");
      var cls = b.className.replace(/hw-v4-k-\w+/, "hw-v4-k-" + S.buddy.kind);
      var wrapper = D.createElement("div");
      wrapper.innerHTML = buddyHTML(
        cls.indexOf("is-") >= 0 ? cls.replace(/^.*?(is-\w+).*$/, "$1") : "",
      );
      h.replaceChild(wrapper.firstChild, b);
    });
    RENDER.buddy(PANELS.buddy);
    setMood("cheer", 1200);
    refresh();
    var kk = kindOf(S.buddy.kind);
    announce(kk.en + " is your buddy now.", kk.es + " es tu compañero ahora.");
    return;
  }
  var sel = t.closest("[data-v4-sel]");
  if (sel) {
    shelfSel = sel.getAttribute("data-v4-sel");
    return RENDER.trophies(PANELS.trophies);
  }
  if (t.closest("[data-v4-stage]")) return poke();
});
D.addEventListener("keydown", function (e) {
  var st = e.target && e.target.closest && e.target.closest("[data-v4-stage]");
  if (st && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    poke();
    return;
  }
  var tab = e.target && e.target.closest && e.target.closest("[data-v4-tab]");
  if (tab && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
    var i = TABS.map(function (t) {
      return t[0];
    }).indexOf(tab.getAttribute("data-v4-tab"));
    var n = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length][0];
    selectTab(n);
    D.getElementById("hw_v4_tab_" + n).focus();
    e.preventDefault();
  }
});
D.addEventListener("input", function (e) {
  if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-v4-name")) {
    S.buddy.name = e.target.value.slice(0, 14);
    saveStore();
  }
});
D.addEventListener("pointermove", function (e) {
  var st = e.target && e.target.closest && e.target.closest(".hw-v4-stage");
  if (!st) return;
  var r = st.getBoundingClientRect();
  st.style.setProperty("--tx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(2));
  st.style.setProperty("--ty", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(2));
});

/* ---- boot ------------------------------------------------------------------------------------------------------- */
function boot() {
  B.appendChild(live);
  B.appendChild(fx);
  buildChip();
  buildCard();
  buildMoreEntries();
  refresh();
  watchProblems();
  say(
    "hello",
    true,
  ); /* the buddy card already shows the greeting; a toast would sit on the Start button on a phone */
  window.setTimeout(baseline, 1400);
}
if (V4_ON) {
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
}

// biome-ignore-all lint/correctness/noUndeclaredVariables: core and play are joined into one function scope by homework-v4.mjs, so each file uses the other's names
// biome-ignore-all lint/correctness/noUnusedVariables: functions defined here are called from the sibling file in the same scope
/* Family Math Studio 4.0, part 2 of 2: Flip Pairs, the Calm minute, and the Family tab (weekly recap, calendar reminder).
   Shares one function scope with homework-v4.core.js (see scripts/lib/homework-v4.mjs). Nothing here is timed against the
   child: the only clock is the breathing guide, and it can be stopped at any moment. */

/* ---- Flip Pairs: match each word with what it means ------------------------------------------------------------- */
var pairs = { cards: [], open: [], found: 0, total: 0, lock: false };
function shuffle(a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}
function wordCount(s) {
  return String(s || "")
    .trim()
    .split(/\s+/).length;
}
function faceText(c) {
  return pick(c.en, c.es);
}
function cardLabel(c, i) {
  var n = i + 1;
  if (c.matched)
    return pick("Card " + n + ", matched: ", "Tarjeta " + n + ", pareja: ") + faceText(c);
  if (c.up)
    return (
      pick(
        "Card " + n + (c.kind === "t" ? ", word: " : ", meaning: "),
        "Tarjeta " + n + (c.kind === "t" ? ", palabra: " : ", significado: "),
      ) + faceText(c)
    );
  return pick("Card " + n + ", face down", "Tarjeta " + n + ", boca abajo");
}
function drawBoard(el) {
  var board = el.querySelector(".hw-v4-board");
  board.innerHTML = pairs.cards
    .map(function (c, i) {
      return (
        '<button type="button" class="hw-v4-fc' +
        (c.up ? " is-up" : "") +
        (c.matched ? " is-match" : "") +
        (c.kind === "d" ? " is-def" : "") +
        '" data-v4-flip="' +
        i +
        '" aria-label="' +
        esc(cardLabel(c, i)) +
        '"' +
        (c.matched ? ' aria-disabled="true"' : "") +
        '><span class="fc-in"><span class="fc-b" aria-hidden="true">?</span><span class="fc-f" aria-hidden="true">' +
        bi(esc(c.en), esc(c.es)) +
        "</span></span></button>"
      );
    })
    .join("");
  var st = el.querySelector(".hw-v4-status");
  st.innerHTML = bi(
    "Pairs found: " + pairs.found + " of " + pairs.total,
    "Parejas encontradas: " + pairs.found + " de " + pairs.total,
  );
}
function newPairs(el) {
  var board = el.querySelector(".hw-v4-board");
  var msg = el.querySelector(".hw-v4-pairs-msg");
  msg.hidden = true;
  return vocabItems().then(function (items) {
    var ok = (items || []).filter(function (x) {
      return x && x.term && x.def && wordCount(x.def) <= 16 && x.term.length <= 30;
    });
    ok = shuffle(ok).slice(0, 6);
    if (ok.length < 3) {
      board.innerHTML = "";
      msg.hidden = false;
      msg.innerHTML = bi(
        "This lesson has too few words for a pairs game. Try the calm minute or open Words on the lesson page.",
        "Esta lección tiene pocas palabras para un juego de parejas. Prueba el minuto de calma o abre Palabras en la página de la lección.",
      );
      return;
    }
    var cards = [];
    ok.forEach(function (x, i) {
      cards.push({ pair: i, kind: "t", en: x.term, es: x.termEs || x.term });
      cards.push({ pair: i, kind: "d", en: x.def, es: x.defEs || x.def });
    });
    pairs = { cards: shuffle(cards), open: [], found: 0, total: ok.length, lock: false };
    drawBoard(el);
  });
}
function flipCard(i) {
  var el = PANELS.play;
  var c = pairs.cards[i];
  if (!c || pairs.lock || c.up || c.matched) return;
  c.up = true;
  pairs.open.push(i);
  drawBoard(el);
  var btn = el.querySelector('[data-v4-flip="' + i + '"]');
  if (btn) btn.focus();
  if (pairs.open.length < 2) return;
  var a = pairs.cards[pairs.open[0]];
  var b = pairs.cards[pairs.open[1]];
  pairs.lock = true;
  if (a.pair === b.pair) {
    window.setTimeout(
      function () {
        a.matched = b.matched = true;
        pairs.found++;
        pairs.open = [];
        pairs.lock = false;
        drawBoard(el);
        var again = el.querySelector('[data-v4-flip="' + i + '"]');
        if (again) {
          again.focus();
          burst(again, 10);
        }
        setMood("cheer", 1200);
        announce(
          "Match! " + a.en + " goes with its meaning.",
          "¡Pareja! " + a.es + " va con su significado.",
        );
        if (pairs.found === pairs.total) pairsWin(el);
      },
      reduced() ? 0 : 450,
    );
  } else {
    announce(
      "Not a match yet. They flip back so you can try again.",
      "Todavía no son pareja. Se voltean para que lo intentes otra vez.",
    );
    window.setTimeout(
      function () {
        a.up = b.up = false;
        pairs.open = [];
        pairs.lock = false;
        drawBoard(el);
        var back = el.querySelector('[data-v4-flip="' + i + '"]');
        if (back) back.focus();
      },
      reduced() ? 600 : 1100,
    );
  }
}
function pairsWin(el) {
  S.pairs[CFG.id] = 1;
  saveStore();
  var msg = el.querySelector(".hw-v4-pairs-msg");
  msg.hidden = false;
  msg.innerHTML =
    "<strong>" +
    bi("All pairs found!", "¡Encontraste todas las parejas!") +
    "</strong> " +
    bi(
      "You matched " + pairs.total + " words with their meanings.",
      "Uniste " + pairs.total + " palabras con sus significados.",
    ) +
    ' <button type="button" class="fm-btn fm-btn--primary" data-v4-again>' +
    bi("Play again", "Jugar otra vez") +
    "</button>";
  burst(el.querySelector(".hw-v4-board"), 30);
  setMood("cheer", 2200);
  announce("All pairs found!", "¡Encontraste todas las parejas!");
}
RENDER.play = function (el) {
  el.innerHTML =
    '<h3 class="hw-v4-h">' +
    bi("Flip Pairs", "Pares para voltear") +
    '</h3><p class="hw-v4-note">' +
    bi(
      "Flip two cards. Match each word with what it means. There is no timer and nothing is lost, so take your time.",
      "Voltea dos tarjetas. Une cada palabra con su significado. No hay reloj y no se pierde nada, así que tómate tu tiempo.",
    ) +
    "</p>" +
    '<p class="hw-v4-status" role="status"></p><div class="hw-v4-board" role="group" ' +
    labelAttrs("Flip Pairs cards", "Tarjetas de Pares para voltear") +
    '></div><p class="hw-v4-pairs-msg" role="status" hidden></p>' +
    '<p class="hw-v4-done-badge"' +
    (S.pairs[CFG.id] ? "" : " hidden") +
    ">" +
    bi(
      "You have matched all pairs for this lesson before.",
      "Ya uniste todas las parejas de esta lección antes.",
    ) +
    "</p>";
  newPairs(el);
};

/* ---- Calm minute: a breathing guide, five slow breaths ---------------------------------------------------------- */
var calm = { on: false, timer: null, cycles: 0 };
var PHASES = [
  ["in", 4000, "Breathe in slowly…", "Respira despacio…"],
  ["hold", 2000, "Hold gently…", "Sostén suavemente…"],
  ["out", 6000, "Breathe out, long and slow…", "Saca el aire, largo y lento…"],
];
function calmText(el, en, es) {
  el.querySelector(".hw-v4-breath").innerHTML = bi(esc(en), esc(es));
}
function calmStep(el, i) {
  if (!calm.on) return;
  var ph = PHASES[i % 3];
  if (i % 3 === 0) {
    calm.cycles++;
    if (calm.cycles > 5) return calmStop(el, true);
  }
  var orb = el.querySelector(".hw-v4-orb");
  orb.style.setProperty("--dur", ph[1] + "ms");
  orb.dataset.state = ph[0];
  calmText(el, ph[2], ph[3]);
  calm.timer = window.setTimeout(function () {
    calmStep(el, i + 1);
  }, ph[1]);
}
function calmStop(el, finished) {
  calm.on = false;
  window.clearTimeout(calm.timer);
  var orb = el && el.querySelector(".hw-v4-orb");
  if (orb) orb.dataset.state = "rest";
  if (el) {
    calmText(
      el,
      finished ? "Nice. Ready when you are." : "Paused. Start again whenever you like.",
      finished
        ? "Muy bien. Cuando quieras, seguimos."
        : "En pausa. Empieza otra vez cuando quieras.",
    );
    el.querySelector("[data-v4-calm]").innerHTML = bi("Start", "Empezar");
    if (finished) announce("Nice. Ready when you are.", "Muy bien. Cuando quieras, seguimos.");
  }
  setMood(baseMood());
}
RENDER.calm = function (el) {
  calm = { on: false, timer: null, cycles: 0 };
  el.innerHTML =
    '<h3 class="hw-v4-h">' +
    bi("Calm minute", "Minuto de calma") +
    '</h3><p class="hw-v4-note">' +
    bi(
      "Stuck or tired? Follow the glowing orb for five slow breaths. You can stop any time.",
      "¿Atascado o cansado? Sigue la esfera brillante durante cinco respiraciones lentas. Puedes parar cuando quieras.",
    ) +
    "</p>" +
    '<div class="hw-v4-orb" data-state="rest" aria-hidden="true"><i class="ring r1"></i><i class="ring r2"></i><i class="ring r3"></i><i class="core"></i></div>' +
    '<p class="hw-v4-breath">' +
    bi("Press Start when you are ready.", "Toca Empezar cuando estés listo.") +
    "</p>" +
    '<p class="hw-v4-actions"><button type="button" class="fm-btn fm-btn--primary" data-v4-calm>' +
    bi("Start", "Empezar") +
    "</button></p>";
};
window.hwV4Pause = function () {
  if (calm.on) calmStop(PANELS.calm, false);
};

/* ---- Family tab: weekly recap, calendar reminder, forget-everything ---------------------------------------------- */
function weekRows() {
  var rows = [];
  for (var i = 6; i >= 0; i--) {
    var d = new Date();
    d.setDate(d.getDate() - i);
    var k = d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
    rows.push({ k: k, n: S.days[k] || 0, d: d });
  }
  return rows;
}
function dayName(d, style) {
  try {
    return d.toLocaleDateString(isEs() ? "es" : "en", { weekday: style });
  } catch (e) {
    return "";
  }
}
function recapText() {
  var rows = weekRows();
  var total = rows.reduce(function (a, r) {
    return a + r.n;
  }, 0);
  var active = rows.filter(function (r) {
    return r.n > 0;
  }).length;
  var since = rows[0].k;
  var cubes = S.trophies.filter(function (t) {
    return t.d >= since;
  }).length;
  return pick(
    "Family Math this week: " +
      total +
      " problems checked on " +
      active +
      " day" +
      (active === 1 ? "" : "s") +
      ", " +
      cubes +
      " trophy cube" +
      (cubes === 1 ? "" : "s") +
      " earned. Shared from EduWonderLab. No names are included.",
    "Matemáticas en familia esta semana: " +
      total +
      " problemas revisados en " +
      active +
      " día" +
      (active === 1 ? "" : "s") +
      ", " +
      cubes +
      " cubo" +
      (cubes === 1 ? "" : "s") +
      " trofeo ganado" +
      (cubes === 1 ? "" : "s") +
      ". Compartido desde EduWonderLab. No incluye nombres.",
  );
}
RENDER.family = function (el) {
  var rows = weekRows();
  var max = rows.reduce(function (a, r) {
    return Math.max(a, r.n);
  }, 1);
  var bars = rows
    .map(function (r) {
      return (
        '<li class="hw-v4-bar" style="--h:' +
        (r.n / max).toFixed(2) +
        '"><span class="col" aria-hidden="true"></span><span class="n">' +
        r.n +
        '</span><span class="d">' +
        esc(dayName(r.d, "narrow")) +
        '</span><span class="hw-sr-only">' +
        esc(dayName(r.d, "long") + ": " + r.n) +
        "</span></li>"
      );
    })
    .join("");
  var days = [0, 1, 2, 3, 4, 5, 6]
    .map(function (n) {
      var d = new Date(2024, 0, 7 + n);
      var on = S.remind.days.indexOf(n) >= 0;
      return (
        '<button type="button" class="hw-v4-day" data-v4-day="' +
        n +
        '" aria-pressed="' +
        on +
        '">' +
        esc(dayName(d, "short")) +
        "</button>"
      );
    })
    .join("");
  var times = "";
  for (var h = 15; h <= 20; h++) {
    [0, 30].forEach(function (m) {
      var v = p2(h) + ":" + p2(m);
      var label = (h > 12 ? h - 12 : h) + ":" + p2(m) + " " + (h >= 12 ? "PM" : "AM");
      times +=
        '<option value="' +
        v +
        '"' +
        (S.remind.time === v ? " selected" : "") +
        ">" +
        label +
        "</option>";
    });
  }
  el.innerHTML =
    '<h3 class="hw-v4-h">' +
    bi("This week on this device", "Esta semana en este dispositivo") +
    '</h3><ol class="hw-v4-week" aria-label="' +
    esc(pick("Problems checked each day this week", "Problemas revisados cada día esta semana")) +
    '">' +
    bars +
    "</ol>" +
    '<p class="hw-v4-note">' +
    esc(recapText()) +
    '</p><p class="hw-v4-actions"><button type="button" class="fm-btn" data-v4-copy>' +
    bi("Share or copy recap", "Compartir o copiar resumen") +
    "</button></p>" +
    '<h3 class="hw-v4-h">' +
    bi("Family math reminder", "Recordatorio de matemáticas en familia") +
    '</h3><p class="hw-v4-note">' +
    bi(
      "Pick the days and a time. We make a calendar reminder file for 10 minutes. It stays on your device and nothing is sent.",
      "Elijan los días y la hora. Hacemos un archivo de recordatorio de 10 minutos para su calendario. Se queda en su dispositivo y no se envía nada.",
    ) +
    "</p>" +
    '<div class="hw-v4-days" role="group" ' +
    labelAttrs("Days for the reminder", "Días del recordatorio") +
    ">" +
    days +
    '</div><label class="fm-field"><span class="fm-label">' +
    bi("Time", "Hora") +
    '</span><select class="fm-select" data-v4-time>' +
    times +
    "</select></label>" +
    '<p class="hw-v4-actions"><button type="button" class="fm-btn fm-btn--primary" data-v4-ics>' +
    bi("Download calendar reminder", "Descargar recordatorio de calendario") +
    '</button></p><p class="hw-v4-msg" role="status" data-v4-msg></p>' +
    '<h3 class="hw-v4-h">' +
    bi("Your data", "Sus datos") +
    '</h3><p class="hw-v4-note">' +
    bi(
      "Buddy, trophies and the weekly recap live only on this device.",
      "El compañero, los trofeos y el resumen semanal viven solo en este dispositivo.",
    ) +
    "</p>" +
    '<p class="hw-v4-actions" data-v4-forgetrow><button type="button" class="fm-btn" data-v4-forget>' +
    bi("Forget everything on this device", "Borrar todo en este dispositivo") +
    "</button></p>";
};
function msg(en, es) {
  var m = D.querySelector("[data-v4-msg]");
  if (m) m.innerHTML = bi(esc(en), esc(es));
  announce(en, es);
}
function icsEsc(s) {
  return String(s)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}
function icsFold(line) {
  var out = [];
  while (line.length > 74) {
    out.push(line.slice(0, 74));
    line = " " + line.slice(74);
  }
  out.push(line);
  return out.join("\r\n");
}
function icsUtc(d) {
  return (
    d.getUTCFullYear() +
    p2(d.getUTCMonth() + 1) +
    p2(d.getUTCDate()) +
    "T" +
    p2(d.getUTCHours()) +
    p2(d.getUTCMinutes()) +
    p2(d.getUTCSeconds()) +
    "Z"
  );
}
function downloadIcs() {
  var days = S.remind.days.slice().sort();
  if (!days.length) return msg("Pick at least one day first.", "Primero elijan al menos un día.");
  var hm = S.remind.time.split(":");
  var now = new Date();
  var start = null;
  for (var i = 0; i < 8 && !start; i++) {
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, +hm[0], +hm[1], 0);
    if (days.indexOf(d.getDay()) >= 0 && d > now) start = d;
  }
  var CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  var both = B.classList.contains("lang-mode-bilingual");
  var title = both
    ? "Family Math, 10 minutes / Matemáticas en familia, 10 minutos"
    : pick("Family Math, 10 minutes", "Matemáticas en familia, 10 minutos");
  var url = window.location.origin + "/curriculum/family-connections/weekly-sheet/";
  var ymd =
    start.getFullYear() +
    p2(start.getMonth() + 1) +
    p2(start.getDate()) +
    "T" +
    p2(start.getHours()) +
    p2(start.getMinutes()) +
    "00";
  var lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EduWonderLab//Family Math Studio 4.0//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:fm4-" + Date.now().toString(36) + "@eduwonderlab.com",
    "DTSTAMP:" + icsUtc(new Date()),
    "DTSTART:" + ymd,
    "DURATION:PT10M",
    "RRULE:FREQ=WEEKLY;BYDAY=" +
      days
        .map(function (n) {
          return CODES[n];
        })
        .join(","),
    "SUMMARY:" + icsEsc(title),
    "DESCRIPTION:" +
      icsEsc(
        (both
          ? "Open this week's practice. / Abran la práctica de esta semana. "
          : pick("Open this week's practice. ", "Abran la práctica de esta semana. ")) + url,
      ),
    "URL:" + url,
    "BEGIN:VALARM",
    "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    "DESCRIPTION:" + icsEsc(title),
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  var blob = new Blob([lines.map(icsFold).join("\r\n") + "\r\n"], {
    type: "text/calendar;charset=utf-8",
  });
  var a = D.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "family-math-reminder.ics";
  B.appendChild(a);
  a.click();
  window.setTimeout(function () {
    URL.revokeObjectURL(a.href);
    if (a.parentNode) a.parentNode.removeChild(a);
  }, 1500);
  msg(
    "Reminder file downloaded. Open it to add it to your calendar.",
    "Archivo descargado. Ábranlo para agregarlo a su calendario.",
  );
}
function copyRecap() {
  var text = recapText();
  if (navigator.share) {
    navigator.share({ text: text }).catch(function () {
      /* the family closed the share sheet */
    });
    return;
  }
  var done = function () {
    msg("Recap copied.", "Resumen copiado.");
  };
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(text).then(done, function () {
      msg(
        "Copy is not available on this device.",
        "Copiar no está disponible en este dispositivo.",
      );
    });
  else
    msg("Copy is not available on this device.", "Copiar no está disponible en este dispositivo.");
}
function forgetAll() {
  try {
    window.localStorage.removeItem(KEY);
  } catch (e) {
    /* nothing to remove */
  }
  S.buddy = { kind: "cubo", name: "" };
  S.trophies = [];
  S.days = {};
  S.lessons = {};
  S.pairs = {};
  S.remind = { days: [1, 2, 3, 4], time: "18:00" };
  updateShelfViews();
  RENDER.family(PANELS.family);
  Array.prototype.forEach.call(
    D.querySelectorAll(".hw-v4-card .hw-v4-trophy-count, [data-v4-trophy-count]"),
    function (n) {
      n.textContent = "0";
    },
  );
  msg("Everything was removed from this device.", "Se borró todo de este dispositivo.");
}

D.addEventListener("click", function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var f = t.closest("[data-v4-flip]");
  if (f) return flipCard(+f.getAttribute("data-v4-flip"));
  if (t.closest("[data-v4-again]")) return newPairs(PANELS.play);
  var c = t.closest("[data-v4-calm]");
  if (c) {
    var el = PANELS.calm;
    if (calm.on) return calmStop(el, false);
    calm.on = true;
    calm.cycles = 0;
    c.innerHTML = bi("Pause", "Pausa");
    setMood("calm");
    return calmStep(el, 0);
  }
  var day = t.closest("[data-v4-day]");
  if (day) {
    var n = +day.getAttribute("data-v4-day");
    var at = S.remind.days.indexOf(n);
    if (at >= 0) S.remind.days.splice(at, 1);
    else S.remind.days.push(n);
    saveStore();
    return day.setAttribute("aria-pressed", String(at < 0));
  }
  if (t.closest("[data-v4-ics]")) return downloadIcs();
  if (t.closest("[data-v4-copy]")) return copyRecap();
  if (t.closest("[data-v4-forget]")) {
    var row = D.querySelector("[data-v4-forgetrow]");
    row.innerHTML =
      '<span class="hw-v4-note">' +
      bi(
        "Remove buddy, trophies and recap from this device?",
        "¿Borrar compañero, trofeos y resumen de este dispositivo?",
      ) +
      '</span> <button type="button" class="fm-btn fm-btn--primary" data-v4-forget-yes>' +
      bi("Yes, remove", "Sí, borrar") +
      '</button> <button type="button" class="fm-btn" data-v4-forget-no>' +
      bi("Keep", "Conservar") +
      "</button>";
    return;
  }
  if (t.closest("[data-v4-forget-yes]")) return forgetAll();
  if (t.closest("[data-v4-forget-no]")) return RENDER.family(PANELS.family);
});
D.addEventListener("change", function (e) {
  if (e.target && e.target.hasAttribute && e.target.hasAttribute("data-v4-time")) {
    S.remind.time = e.target.value;
    saveStore();
  }
});

})();
