// Scenes where the ratio model answers: predict, model (find equal mixes), claim (say it, see it), groups and apply.
// Each renderer gets {scene, lesson, saved, say, lang, host, commit, flag} and returns {node, check?}. commit(response)
// evaluates and stores; the player owns moving on.
import { bench } from "./bench.js";
import { both, btn, calm, el, fmt, nextId } from "./dom.js";
import { act, parseNumber, same } from "./ratio.js";

export function choiceList(scene, say, lang, picked, onPick) {
  const name = nextId("pick");
  return el("fieldset", { class: "lx-choices" }, el("legend", { class: "visually-hidden", text: say("choose") }),
    scene.choices.map((c) =>
      el("label", { class: "lx-choice" }, el("input", { type: "radio", name, value: c.id, checked: picked === c.id, on: { change: () => onPick(c.id) } }), both(c.text, lang, "span"))));
}

export function predict({ scene, lesson, saved, say, lang, host, commit }) {
  const out = el("div", { class: "lx-scene" });
  if (lesson.world.kind === "ratio") out.append(bench(lesson.world, { say, lang }).node);
  if (scene.claim) out.append(el("blockquote", { class: "lx-quote", lang: "en", text: scene.claim }));
  if (host.mode === "project") {
    out.append(el("ul", { class: "lx-votes", "aria-label": say("votes") }, scene.choices.map((c) => {
      const count = el("output", { class: "lx-votecount", text: "0" });
      const bump = (d) => { count.textContent = String(Math.max(0, Number(count.textContent) + d)); };
      return el("li", {}, both(c.text, lang, "span"), btn("−", () => bump(-1), { class: "lx-step", "aria-label": `${c.text.en} −1` }), count, btn("+", () => bump(1), { class: "lx-step", "aria-label": `${c.text.en} +1` }));
    })));
    commit({ choice: scene.choices[0].id }, { silent: true });
  } else out.append(choiceList(scene, say, lang, saved?.response?.choice, (choice) => commit({ choice })));
  return { node: out };
}

/** The sentence whose numbers are controls: the student changes the model by changing what the sentence says. */
function liveSentence(world, say, lang, pair, onChange) {
  const names = [world.a, world.b].map((p) => ({ name: p.name[lang] || p.name.en, unit: p.unit[lang] || p.unit.en }));
  const step = world.base.every(Number.isInteger) ? 1 : 0.5;
  let now = [...pair];
  const outs = [];
  const num = (i) => {
    const o = el("output", { class: `lx-figure lx-figure-${i ? "b" : "a"}`, text: fmt(now[i]) });
    outs.push(o);
    const move = (d) => { now = now.map((v, k) => (k === i ? Math.max(0, Math.min(200, v + d)) : v)); sync(); onChange([...now]); };
    return el("span", { class: "lx-num" }, btn("−", () => move(-step), { class: "lx-step", "aria-label": say("less", names[i]) }), o, btn("+", () => move(step), { class: "lx-step", "aria-label": say("more", names[i]) }));
  };
  const sync = () => outs.forEach((o, i) => { o.textContent = fmt(now[i]); });
  const words = (i) => (names[i].unit ? `${names[i].unit} ${say("of")} ${names[i].name}` : names[i].name);
  const node = el("p", { class: "lx-say" }, `${say("forEvery")} `, num(0), ` ${words(0)}, ${say("there")} `, num(1), ` ${words(1)}.`);
  return { node, set(p) { now = [...p]; sync(); } };
}

export function model({ scene, lesson, saved, say, lang, commit, host }) {
  const { world } = lesson;
  const pairs = (saved?.response?.pairs || []).filter((p) => Array.isArray(p) && p.length === 2);
  const b = bench(world, { say, lang, pair: pairs.at(-1) || world.base, interactive: true, onInput: (p) => sentence.set(p) });
  const sentence = liveSentence(world, say, lang, b.pair, (p) => b.set(p));
  const rows = el("tbody");
  const note = el("p", { class: "lx-note", role: "status" });
  const none = el("p", { class: "lx-muted", text: say("keptNone") });
  const table = el("table", { class: "lx-table" }, el("caption", { text: say("kept") }), el("thead", {}, el("tr", {}, b.names.map((n) => el("th", { scope: "col", text: n })), el("th", { scope: "col" }, el("span", { class: "visually-hidden", text: say("same") })))), rows);
  const draw = () => {
    rows.replaceChildren(...pairs.map((p) => {
      const ok = same(p, world.base);
      return el("tr", { class: ok ? "lx-row-same" : "lx-row-not" }, p.map((v) => el("td", { text: fmt(v) })), el("td", { text: `${ok ? "✓" : "≠"} ${say(ok ? "rowSame" : "rowNot")}` }));
    }));
    none.hidden = pairs.length > 0;
    table.hidden = !pairs.length;
  };
  const keep = btn(say("keep"), () => {
    const p = [...b.pair];
    if (p[0] === world.base[0] && p[1] === world.base[1]) { note.textContent = say("keptBase"); return; }
    if (pairs.some((k) => k[0] === p[0] && k[1] === p[1])) { note.textContent = say("keptDup"); return; }
    if (p[0] <= 0 || p[1] <= 0) return;
    pairs.push(p);
    if (pairs.length > 12) pairs.shift();
    draw();
    const r = commit({ pairs });
    note.textContent = say("found", { n: r.kept.length, total: scene.find });
  });
  draw();
  return { node: el("div", { class: "lx-scene" }, sentence.node, b.node, el("div", { class: "lx-row" }, keep, note), none, table), gate: host.mode !== "project" };
}

/** What the model did, in words, so the action is clear without seeing it. */
function didText(say, claim, names) {
  const [x, y] = claim.n.map(fmt);
  const p = { x, y, a: names[0], b: names[1] }; // names carry their units
  if (claim.op === "multiply") return say(x === y ? "didMultiply" : "didMultiplyTwo", p);
  return say({ add: "didAdd", subtract: "didSubtract", divide: "didDivide", pair: "didPair" }[claim.op], p);
}

/** A sentence box plus the model that does what the sentence says. Shared by the claim and explain scenes. */
export function sayAndSee(world, { say, lang, start = "", onAct, buildFirst = true }) {
  const b = bench(world, { say, lang });
  const boxId = nextId("claim");
  const box = el("textarea", { id: boxId, class: "lx-write", rows: 2, maxlength: 400, spellcheck: "true" });
  box.value = start;
  const heard = el("div", { class: "lx-heard", role: "status" });
  const go = async () => {
    const { read, result } = onAct(box.value);
    heard.replaceChildren();
    if (!read.ok || !result) {
      heard.append(el("p", { class: "lx-ask", text: say(!read.ok ? { empty: "needEmpty", number: "needNumber", action: "needAction" }[read.missing] : "tooBig") }));
      box.focus();
      return;
    }
    b.node.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
    await b.play(result.frames);
    heard.append(el("p", { class: "lx-did" }, el("strong", { text: didText(say, read.claim, b.amounts) })));
    if (read.says) {
      const agrees = (read.says === "same") === result.same;
      heard.append(el("p", { class: agrees ? "lx-agree" : "lx-disagree", text: agrees ? say("asSaid") : say("notAsSaid", { said: say(read.says === "same" ? "staysSame" : "changes") }) }));
    }
  };
  // Building block by block writes a plain sentence into the same box, so there is one sentence and one reader.
  let op = "";
  let n = 2;
  let ends = "";
  const build = () => {
    if (!op) return;
    const acted = { opAdd: lang === "es" ? `sumo ${n} a las dos partes` : `add ${n} to both parts`, opMul: lang === "es" ? `multiplico las dos partes por ${n}` : `multiply both parts by ${n}`, opSub: lang === "es" ? `quito ${n} de las dos partes` : `take away ${n} from both parts` }[op];
    box.value = `${say("iDo")} ${acted}${ends ? `, ${say("andIt")} ${say(ends)}` : ""}.`;
  };
  const chips = (keys, pick) => el("span", { class: "lx-chips" }, keys.map((k) => btn(say(k), (e) => {
    for (const c of e.target.parentNode.children) c.setAttribute("aria-pressed", String(c === e.target));
    pick(k);
    build();
  }, { class: "lx-chip", "aria-pressed": "false" })));
  const count = el("output", { class: "lx-figure", text: "2" });
  const bump = (d) => { n = Math.max(1, Math.min(12, n + d)); count.textContent = String(n); build(); };
  const builder = el("details", { class: "lx-builder", open: buildFirst && !start }, el("summary", { text: say("build") }),
    el("div", { class: "lx-buildrow" }, el("span", { text: say("iDo") }), chips(["opAdd", "opMul", "opSub"], (k) => { op = k; }), el("span", { class: "lx-num" }, btn("−", () => bump(-1), { class: "lx-step", "aria-label": "−1" }), count, btn("+", () => bump(1), { class: "lx-step", "aria-label": "+1" })), el("span", { text: say("toBoth") }), el("span", { text: say("andIt") }), chips(["staysSame", "changes"], (k) => { ends = k; })));
  return {
    box,
    node: el("div", { class: "lx-saysee" }, el("p", { class: "lx-note", text: say("aloud") }), builder, el("label", { for: boxId, class: "lx-label", text: say("yourWords") }), box, el("div", { class: "lx-row" }, btn(say("seeIt"), go, { class: "lx-btn lx-primary" })), b.node, heard, el("p", { class: "lx-muted", text: say("ruleNote") })),
  };
}

export function claim({ lesson, saved, say, lang, commit }) {
  const s = sayAndSee(lesson.world, { say, lang, start: saved?.response?.text || "", onAct: (text) => commit({ text }) });
  return { node: el("div", { class: "lx-scene" }, s.node), box: s.box };
}

export function groups({ scene, lesson, saved, say, lang, commit }) {
  const { world } = lesson;
  const left = bench(world, { say, lang, glass: false });
  const right = bench(world, { say, lang, glass: false, max: world.base[0] * 5 });
  const count = el("output", { class: "lx-figure", text: "1" });
  const id = nextId("steps");
  const range = el("input", { type: "range", id, class: "lx-plainrange", min: 0, max: 4, step: 1, value: 1 });
  const draw = () => {
    const k = Number(range.value);
    count.textContent = String(k);
    left.set(act({ op: "add", n: [scene.add * k, scene.add * k] }, world.base).pair);
    right.set(world.base.map((v) => v * (k + 1)));
  };
  range.addEventListener("input", draw);
  draw();
  const note = el("p", { class: "lx-note", role: "status" });
  return {
    node: el("div", { class: "lx-scene" },
      el("div", { class: "lx-stepsrow" }, el("label", { for: id, text: say("steps") }), range, count),
      el("div", { class: "lx-two" }, el("section", {}, el("h3", { text: say("addOnes") }), left.node), el("section", {}, el("h3", { text: say("addGroups") }), right.node)),
      choiceList(scene, say, lang, saved?.response?.choice, (choice) => { note.textContent = say(commit({ choice }).done ? "yes" : "lookAgain"); }), note),
  };
}

export function apply({ scene, saved, say, lang, commit, flag }) {
  const out = el("div", { class: "lx-scene" });
  const { world } = scene;
  const id = nextId("value");
  const ask = world[scene.ask];
  const unit = [ask.unit[lang] || ask.unit.en, ask.name[lang] || ask.name.en].filter(Boolean).join(` ${say("of")} `);
  const input = el("input", { id, class: "lx-value", inputmode: "decimal", autocomplete: "off", value: saved?.response?.value || "" });
  const note = el("p", { class: "lx-note", role: "status" });
  const spot = el("div");
  let b = null;
  const show = (pair) => {
    if (!b) {
      b = bench(world, { say, lang, max: Math.max(pair[0], parseNumber(scene.give)), pair });
      spot.append(b.node);
    }
    b.set(pair);
  };
  const check = () => {
    const r = commit({ value: input.value });
    if (r.reason) { note.textContent = say("needNum"); input.focus(); return; }
    show(r.pair);
    note.textContent = say(r.done ? "applyYes" : r.how === "add" ? "applyAdd" : "applyNo");
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
  out.append(el("div", { class: "lx-answer" }, el("label", { for: id, text: say("answer") }), input, el("span", { text: unit }), btn(say("check"), check, { class: "lx-btn lx-primary" }), btn(say("tryLine"), () => { flag("hint"); show(world.base); }, { class: "lx-btn lx-quiet" })), note, spot);
  if (saved?.eval?.pair) show(saved.eval.pair);
  return { node: out };
}
