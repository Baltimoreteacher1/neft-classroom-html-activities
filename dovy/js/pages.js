// The three page types: comic story, game (one or more levels) and a choice that changes later panels.
import { button, el } from "./dom.js";
import { GAMES } from "./games/index.js";
import { NAMES } from "./art.js";
import { drawPanel } from "./scenes.js";
import { save, state } from "./store.js";
import { chime } from "./sound.js";

const narrow = () => window.matchMedia("(max-width: 680px)").matches;

// On wide screens, the last panel of an odd run of half-width panels takes the whole row.
function fullRow(panels, i) {
  if (panels[i].shape) return false;
  let start = i;
  while (start > 0 && !panels[start - 1].shape) start--;
  return (i - start) % 2 === 0 && (i === panels.length - 1 || Boolean(panels[i + 1].shape));
}

export const visible = (panels, flags) => panels.filter((p) => !p.when || flags[p.when[0]] === p.when[1]);

export function story(page) {
  const panels = visible(page.panels, state().flags);
  return el("div", { class: "panels" }, panels.map((p, i) => {
    const spoken = p.say || [];
    const seen = (p.actors || []).map(([who]) => NAMES[who]).join(", ");
    const side = (who) => ((p.actors || []).find(([n]) => n === who)?.[1] > 200 ? "right" : "left");
    const art = narrow() && p.shape === "wide" ? { ...p, shape: "box" } : p;
    return el("figure", { class: `panel ${p.shape || "box"}${fullRow(panels, i) ? " full" : ""}${p.shot ? ` shot-${p.shot}` : ""}` },
      el("div", { class: "art", html: drawPanel(art, p.alt || (seen ? `Comic panel with ${seen}` : "Comic panel")) }),
      p.cap ? el("figcaption", { class: "caption" }, p.cap) : null,
      spoken.length ? el("div", { class: "bubbles" }, spoken.map(([who, text]) =>
        el("p", { class: `bubble ${side(who)}${who === "static" ? " villain" : ""}` }, el("b", {}, NAMES[who]), text))) : null);
  }));
}

/** One level: the game itself, hints, then "Show me how". */
function level(spec, host, onSolved) {
  let how = false;
  let over = false;
  const hintList = spec.hints || [];
  const show = GAMES[spec.game](spec, host, () => {
    if (over) return;
    over = true;
    host.querySelectorAll(".feedback:not(.good)").forEach((n) => { n.textContent = ""; });
    chime();
    onSolved(how);
  });
  const hints = el("div", { class: "hints" });
  let used = 0;
  const more = button(hintList.length ? "Need intel?" : "Show me how", () => {
    if (used < hintList.length) {
      hints.insertBefore(el("p", { role: "status" }, hintList[used++]), more);
      if (used === hintList.length) more.textContent = "Show me how";
      return;
    }
    how = true;
    more.remove();
    show();
  }, { class: "ghost" });
  hints.append(more);
  host.append(hints);
}

export function gamePage(page, key, unlock) {
  const host = el("section", { class: "challenge" });
  const play = (i, expert) => {
    const spec = expert ? page.expert : page.levels[i];
    const body = el("div", {});
    const tag = expert ? "Expert level" : page.levels.length > 1 ? `Level ${i + 1} of ${page.levels.length}` : "Mission";
    host.replaceChildren(el("span", { class: "badge" }, tag), el("h2", {}, page.title), el("p", { class: "ask" }, spec.ask || page.ask), body);
    level(spec, body, (how) => {
      const last = expert || i === page.levels.length - 1;
      const box = el("div", { class: "solved", role: "status" },
        el("h3", {}, how ? "Here is the solution" : last ? "Mission complete" : "Level cleared"),
        last ? el("p", {}, page.win) : null);
      if (!last) box.append(button("Next level ▶", () => { play(i + 1); const h = host.querySelector("h2"); h.tabIndex = -1; h.focus(); h.scrollIntoView(); }, { class: "primary" }));
      else {
        if (!expert) { save((d) => { d.solved[key] = true; }); unlock(); }
        if (!expert && page.expert) box.append(button("Try the expert level (optional)", () => play(0, true)));
      }
      body.append(box);
      box.scrollIntoView({ block: "nearest" });
    });
  };
  play(0);
  if (state().solved[key]) {
    host.append(el("p", { class: "fact" }, "Already cleared. Replay it, or move on."));
    unlock();
  }
  return host;
}

export function choicePage(page, unlock) {
  const reply = el("div", { role: "status" });
  const picks = page.options.map(([label, result, value]) => {
    const b = button(label, () => {
      save((d) => { d.flags[page.flag] = value; });
      picks.forEach((p) => p.setAttribute("aria-pressed", String(p === b)));
      reply.replaceChildren(el("p", { class: "solved" }, result));
      unlock();
    }, { "aria-pressed": String(state().flags[page.flag] === value) });
    return b;
  });
  if (state().flags[page.flag]) unlock();
  return el("section", { class: "challenge" },
    el("span", { class: "badge" }, "Your call"),
    el("h2", {}, page.title),
    el("p", { class: "ask" }, page.ask),
    el("div", { class: "choices" }, picks),
    reply);
}
