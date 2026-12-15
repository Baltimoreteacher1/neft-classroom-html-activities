// Scenes about evidence and words: read or listen, sort, put in order, explain and revise, and a linked activity.
import { both, btn, el, listenButton, nextId, wait } from "./dom.js";
import { puddle } from "./puddle.js";
import { act } from "./ratio.js";
import { readClaim } from "./say.js";
import { sayAndSee } from "./scenes-model.js";

export function read({ scene, say, lang, host, commit }) {
  const all = scene.passage.map((p) => p.en).join(" ");
  const text = el("div", { class: "lx-passage" }, scene.passage.map((p) => both(p, lang)));
  commit({ seen: true }, { silent: true });
  const pic = scene.image ? el("img", { class: "lx-photo", src: scene.image, alt: scene.alt.en }) : null;
  if (!scene.listen) return { node: el("div", { class: "lx-scene lx-read" }, pic, listenButton(all, say, host), text) };
  // Listening comes first; the words are one press away and never withheld.
  const canHear = host.speak || "speechSynthesis" in window;
  return { node: el("div", { class: "lx-scene lx-read" }, pic, listenButton(all, say, host), el("details", { class: "lx-transcript", open: !canHear || host.mode === "print" }, el("summary", { text: say("transcript") }), text)) };
}

export function sort({ scene, saved, say, lang, commit }) {
  const where = { ...(saved?.response?.where || {}) };
  const note = el("p", { class: "lx-note", role: "status" });
  const marks = new Map();
  const cards = scene.cards.map((c) => {
    const tag = el("span", { class: "lx-cardmark" });
    marks.set(c.id, tag);
    return el("li", { class: "lx-card" }, both(c.text, lang), el("fieldset", { class: "lx-binpick" }, el("legend", { class: "visually-hidden", text: `${say("where")} ${c.text.en}` }),
      scene.bins.map((b) => el("label", { class: "lx-bin" }, el("input", { type: "radio", name: `lx-${scene.id}-${c.id}`, value: b.id, checked: where[c.id] === b.id, on: { change: () => { where[c.id] = b.id; tag.textContent = ""; } } }), both(b.name, lang, "span")))), tag);
  });
  const check = btn(say("check"), () => {
    if (!scene.cards.every((c) => where[c.id])) { note.textContent = say("sortAll"); return; }
    const r = commit({ where });
    if (!r.placed) { note.textContent = say("sortYes"); return; }
    const right = Object.values(r.placed).filter(Boolean).length;
    for (const [id, tag] of marks) tag.textContent = r.placed[id] ? "✓" : "?";
    note.textContent = r.done ? say("sortYes") : say("sortNot", { n: right, total: scene.cards.length });
  }, { class: "lx-btn lx-primary" });
  return { node: el("div", { class: "lx-scene" }, el("ul", { class: "lx-cards" }, cards), el("div", { class: "lx-row" }, check, note)) };
}

export function sequence({ scene, lesson, saved, say, lang, commit }) {
  const byId = new Map(scene.cards.map((c) => [c.id, c]));
  const kept = (saved?.response?.order || []).filter((id) => byId.has(id));
  const order = kept.length === scene.cards.length ? [...kept] : scene.cards.map((c) => c.id);
  const art = lesson.world.kind === "story" && lesson.world.art === "puddle";
  const listEl = el("ol", { class: `lx-strip${art ? " lx-strip-art" : ""}` });
  const note = el("p", { class: "lx-note", role: "status" });
  const film = el("div", { class: "lx-film", hidden: true });
  const move = (i, d, key) => {
    [order[i], order[i + d]] = [order[i + d], order[i]];
    draw();
    const at = listEl.children[i + d];
    (at.querySelector(`[data-go="${key}"]:not([disabled])`) || at.querySelector("button:not([disabled])"))?.focus();
    note.textContent = `${byId.get(order[i + d]).text.en} ${i + d + 1}/${order.length}`;
  };
  const draw = () => listEl.replaceChildren(...order.map((id, i) => {
    const c = byId.get(id);
    return el("li", { class: "lx-frame", draggable: "true", on: {
      dragstart: (e) => e.dataTransfer.setData("text/plain", String(i)),
      dragover: (e) => e.preventDefault(),
      drop: (e) => { e.preventDefault(); const from = Number(e.dataTransfer.getData("text/plain")); if (Number.isInteger(from) && order[from]) { order.splice(i, 0, ...order.splice(from, 1)); draw(); } },
    } }, art && c.state >= 0 ? puddle(c.state) : null, both(c.text, lang), el("div", { class: "lx-moves" },
      btn("←", () => move(i, -1, "up"), { class: "lx-step", "data-go": "up", disabled: i === 0, "aria-label": `${say("moveUp")}: ${c.text.en}` }),
      btn("→", () => move(i, 1, "down"), { class: "lx-step", "data-go": "down", disabled: i === order.length - 1, "aria-label": `${say("moveDown")}: ${c.text.en}` })));
  }));
  // The story plays in the order the student chose, so a wrong order is something they watch happen.
  const play = async () => {
    const r = commit({ order: [...order] });
    note.textContent = "";
    film.hidden = false;
    let slip = "";
    let last = -1;
    for (const id of order) {
      const c = byId.get(id);
      film.replaceChildren(art && c.state >= 0 ? puddle(c.state, c.text.en) : el("p", { class: "lx-say", lang: "en", text: c.text.en }), el("p", { class: "lx-caption", lang: "en", text: c.text.en }));
      if (art && c.state < last && !slip) slip = byId.get(order[order.indexOf(id) - 1]).text.en;
      last = c.state;
      await wait(1100);
    }
    const right = Object.values(r.placed).filter(Boolean).length;
    note.textContent = r.done ? say("storyYes") : slip ? say("storyBack", { t: slip.replace(/\.$/, "") }) : say("storyNot", { n: right, total: order.length });
  };
  draw();
  return { node: el("div", { class: "lx-scene" }, listEl, el("div", { class: "lx-row" }, btn(say("playStory"), play, { class: "lx-btn lx-primary" })), film, note) };
}

/** Words in the second version that the first did not have: what the student added, not a grade. */
export function newWords(a, b) {
  const words = (s) => String(s || "").toLowerCase().match(/[\p{L}\d']+/gu) || [];
  const had = new Set(words(a));
  return [...new Set(words(b))].filter((w) => !had.has(w) && (w.length > 2 || /\d/.test(w))).slice(0, 10);
}

export function explain({ scene, lesson, saved, say, lang, commit, flag }) {
  const r = { first: "", second: "", checks: [], ...(saved?.response || {}) };
  const out = el("div", { class: "lx-scene lx-explain" });
  const note = el("p", { class: "lx-note", role: "status" });
  const box = (key, value) => {
    const id = nextId(key);
    const t = el("textarea", { id, class: "lx-write", rows: 3, maxlength: 1200, spellcheck: "true", on: { input: () => { r[key] = t.value; commit(r, { silent: true, draft: true }); } } });
    t.value = value;
    return { t, node: [el("label", { for: id, class: "lx-label", text: say(key) }), t] };
  };
  const spoke = (key, label) => el("label", { class: "lx-check" }, el("input", { type: "checkbox", checked: r[key], on: { change: (e) => { r[key] = e.target.checked; commit(r, { silent: true, draft: true }); } } }), el("span", { text: say(label) }));
  const one = box("first", r.first);
  const later = el("div", { class: "lx-later" });
  const openLater = (focus) => {
    const two = box("second", r.second || r.first);
    const diff = el("p", { class: "lx-added", role: "status" });
    const showDiff = () => {
      const w = newWords(r.first, two.t.value);
      diff.replaceChildren(...(w.length ? [el("span", { text: `${say("added")}: ` }), ...w.map((x) => el("mark", { text: x }))] : []));
    };
    two.t.addEventListener("input", showDiff);
    const head = el("h3", { tabindex: "-1", text: say("checks") });
    const example = scene.example?.en ? el("details", { class: "lx-transcript", on: { toggle: () => flag("example") } }, el("summary", { text: say("example") }), both(scene.example, lang)) : null;
    later.replaceChildren(head, el("ul", { class: "lx-checks" }, scene.checks.map((c, i) => el("li", {}, el("label", { class: "lx-check" }, el("input", { type: "checkbox", checked: r.checks.includes(i), on: { change: (e) => { r.checks = e.target.checked ? [...r.checks, i] : r.checks.filter((x) => x !== i); commit(r, { silent: true, draft: true }); } } }), both(c, lang, "span"))))), example, ...two.node, spoke("aloudAgain", "spoke2"), diff,
      el("div", { class: "lx-row" }, btn(say("check"), () => { r.second = two.t.value; note.textContent = commit(r).done ? "✓" : say("needWords"); }, { class: "lx-btn lx-primary" })));
    showDiff();
    if (focus) head.focus();
  };
  out.append(...one.node, spoke("aloud", "spoke"), el("div", { class: "lx-row" }, btn(say("firstGo"), () => {
    r.first = one.t.value;
    const e = commit(r, { silent: true });
    if (!e.first) { note.textContent = say("needWords"); one.t.focus(); return; }
    note.textContent = "";
    openLater(true);
  }, { class: "lx-btn" })), later, note);
  if (r.second || r.aloudAgain || saved?.eval?.first) openLater(false);
  if (scene.acts && lesson.world.kind === "ratio") {
    // The explanation can be run like any other sentence, so a student can test it before improving it.
    const see = el("details", { class: "lx-transcript" }, el("summary", { text: say("seeIt") }));
    see.addEventListener("toggle", () => {
      if (!see.open || see.childElementCount > 1) return;
      see.append(sayAndSee(lesson.world, { say, lang, start: r.second || r.first, buildFirst: false, onAct: (text) => { const got = readClaim(text, lesson.world); return { read: got, result: got.ok ? act(got.claim, lesson.world.base) : null }; } }).node);
    });
    out.append(see);
  }
  return { node: out, box: one.t };
}

/** An open transfer: the student uses the idea in a new example and says why. Self-checked, never scored. */
export function openApply({ saved, say, commit }) {
  const id = nextId("open");
  const r = { text: "", aloud: false, ...(saved?.response || {}) };
  const t = el("textarea", { id, class: "lx-write", rows: 3, maxlength: 1200, on: { input: () => { r.text = t.value; commit(r, { silent: true }); } } });
  t.value = r.text;
  return { node: el("div", { class: "lx-scene" }, el("label", { for: id, class: "lx-label", text: say("answer") }), t, el("label", { class: "lx-check" }, el("input", { type: "checkbox", checked: r.aloud, on: { change: (e) => { r.aloud = e.target.checked; commit(r); } } }), el("span", { text: say("spoke") }))), box: t };
}

export function activity({ scene, saved, say, host, commit }) {
  return { node: el("div", { class: "lx-scene lx-activity" }, el("p", {}, el("a", { class: "lx-btn lx-primary", href: `${host.base || ""}${scene.href}`, target: "_blank", rel: "noopener", text: `${say("open")}: ${scene.name.en}` })), el("p", { class: "lx-muted", text: say("opened") }), el("label", { class: "lx-check" }, el("input", { type: "checkbox", checked: saved?.response?.seen, on: { change: (e) => commit({ seen: e.target.checked }) } }), el("span", { text: say("didIt") }))) };
}
