// The Facts tab: a map of what the learner knows, and short rounds that work on the rest.
import { pick } from "./core.js";
import { SOLID, allFacts, asked, bringBack, fact, factCounts, factTop, nextRound, noteFact, status, tip } from "./facts.js";
import { mountModel } from "./models.js";

const MARK = { new: "", shaky: "!", growing: "~", solid: "✓" };

export function factsView(panel, { op, grade, record, persist, live, t, lang, esc, showTime, render }) {
  const records = (record.facts[op] ||= {});
  const top = factTop(op, grade);
  let family = null;
  let missing = false;
  let timer = null;
  const names = { new: t("Not yet tried", "Sin intentar"), shaky: t("Practice this", "Para practicar"), growing: t("Growing", "Avanzando"), solid: t("I know it", "Ya la sé") };
  const tx = (text) => pick(text, lang);
  const rowName = op === "subtraction" ? t("Take away", "Quitar") : op === "division" ? t("Divide by", "Dividir entre") : t("First number", "Primer número");
  const colName = op === "subtraction" || op === "division" ? t("Answer", "Resultado") : t("Second number", "Segundo número");

  function home(focus) {
    clearTimeout(timer);
    const counts = factCounts(op, records, top);
    const rows = [...new Set(allFacts(op, top).map((f) => f.a))];
    panel.innerHTML = `
      <section class="panel"><h2>${esc(t("Fact rounds", "Rondas de operaciones básicas"))}</h2>
        <p>${esc(t("Twelve quick facts. The ones you miss come back, with a strategy to help. No clock unless you ask for it.", "Doce operaciones rápidas. Las que falles vuelven, con una estrategia de ayuda. No hay reloj a menos que lo pidas."))}</p>
        <p class="big">${esc(t(`You know ${counts.solid} of ${counts.total} facts.`, `Ya sabes ${counts.solid} de ${counts.total} operaciones.`))}</p>
        <div class="fact-bar" aria-hidden="true">${["solid", "growing", "shaky"].map((s) => `<span data-s="${s}" style="width:${(counts[s] / counts.total) * 100}%"></span>`).join("")}</div>
        <div class="fact-setup"><label class="field"><span>${esc(t("Which facts?", "¿Qué operaciones?"))}</span><select data-family><option value="">${esc(t("A smart mix", "Una mezcla inteligente"))}</option>${Array.from({ length: top + (op === "division" ? 0 : 1) }, (_, i) => i + (op === "division" ? 1 : 0))
          .map((n) => `<option value="${n}" ${family === n ? "selected" : ""}>${esc(t(`Only the ${n} family`, `Solo la familia del ${n}`))}</option>`)
          .join("")}</select></label>
        ${op === "addition" || op === "multiplication" ? `<label class="toggle"><input type="checkbox" data-missing ${missing ? "checked" : ""}> <span>${esc(t("Find the missing number", "Halla el número que falta"))}</span></label>` : ""}</div>
        <div class="actions"><button type="button" class="btn btn-primary" data-start>${esc(t("Start a round", "Empezar una ronda"))}</button></div></section>
      <section class="panel"><h2>${esc(t("My fact map", "Mi mapa de operaciones"))}</h2>
        <p class="note">${esc(t("Choose a square to see the fact and a strategy. Arrow keys move around the map.", "Elige un cuadro para ver la operación y una estrategia. Las flechas del teclado mueven por el mapa."))}</p>
        <ul class="fact-legend">${["solid", "growing", "shaky", "new"].map((s) => `<li><i data-s="${s}" aria-hidden="true">${MARK[s]}</i>${esc(names[s])}: ${counts[s]}</li>`).join("")}</ul>
        <div class="fact-scroll" tabindex="-1"><table class="fact-map"><caption class="sr-only">${esc(t(`Rows: ${rowName}. Columns: ${colName}.`, `Filas: ${rowName}. Columnas: ${colName}.`))}</caption>
          <thead><tr><td aria-hidden="true">${op === "addition" ? "+" : op === "subtraction" ? "−" : op === "multiplication" ? "×" : "÷"}</td>${Array.from({ length: top + 1 }, (_, b) => `<th scope="col">${b}</th>`).join("")}</tr></thead>
          <tbody>${rows.map((a, r) => `<tr><th scope="row">${a}</th>${Array.from({ length: top + 1 }, (_, b) => {
            const f = fact(op, a, b);
            const s = status(records[f.key]);
            return `<td><button type="button" data-a="${a}" data-b="${b}" data-r="${r}" data-s="${s}" tabindex="${r === 0 && b === 0 ? 0 : -1}" aria-label="${esc(`${f.prompt}, ${names[s]}`)}">${MARK[s]}</button></td>`;
          }).join("")}</tr>`).join("")}</tbody></table></div>
        <div data-detail role="status"></div></section>`;
    panel.querySelector("[data-family]").onchange = (e) => {
      family = e.target.value === "" ? null : Number(e.target.value);
    };
    panel.querySelector("[data-missing]")?.addEventListener("change", (e) => (missing = e.target.checked));
    panel.querySelector("[data-start]").onclick = () => round();
    bindMap();
    if (focus) panel.querySelector(focus)?.focus();
  }

  function bindMap() {
    const map = panel.querySelector(".fact-map");
    const cell = (r, b) => map.querySelector(`[data-r="${r}"][data-b="${b}"]`);
    map.addEventListener("keydown", (e) => {
      const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (!move || !e.target.dataset.r) return;
      e.preventDefault();
      const next = cell(Number(e.target.dataset.r) + move[0], Number(e.target.dataset.b) + move[1]);
      if (!next) return;
      e.target.tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
    });
    map.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-a]");
      if (!b) return;
      map.querySelectorAll("button[tabindex='0']").forEach((x) => (x.tabIndex = -1));
      b.tabIndex = 0;
      const f = fact(op, Number(b.dataset.a), Number(b.dataset.b));
      const state = records[f.key];
      const box = panel.querySelector("[data-detail]");
      box.innerHTML = `<div class="hint"><p class="problem">${esc(f.prompt)}${state && status(state) === "solid" ? ` = ${f.answer}` : ""}</p><p>${esc(tx(tip(f)))}</p><p class="note">${esc(state ? t(`Right on the first try ${state[1]} of ${state[0]} times. ${SOLID} in a row marks it “I know it”.`, `Correcta al primer intento ${state[1]} de ${state[0]} veces. ${SOLID} seguidas la marcan como “Ya la sé”.`) : t("You have not tried this one yet.", "Todavía no has intentado esta."))}</p><button type="button" class="btn btn-secondary" data-family-go="${f.a}">${esc(t(`Practice the ${f.a} family`, `Practicar la familia del ${f.a}`))}</button></div>`;
      box.querySelector("[data-family-go]").onclick = () => {
        family = f.a;
        round();
      };
    });
  }

  function round() {
    let queue = nextRound(op, records, { top, family });
    let index = 0;
    let first = 0;
    const counted = new Set();
    const learned = [];
    const started = Date.now();

    const show = () => {
      clearTimeout(timer);
      if (index >= queue.length) return done();
      const f = asked(queue[index], missing);
      let tries = 0;
      let locked = false;
      panel.innerHTML = `<section class="panel fact-card">
        <div class="set-head"><p class="eyebrow">${esc(t("Fact round", "Ronda"))} · ${index + 1} / ${queue.length}</p><button type="button" class="btn btn-quiet btn-sm" data-stop>${esc(t("Stop for now", "Parar por ahora"))}</button></div>
        <progress max="${queue.length}" value="${index}" aria-label="${esc(t("Facts finished", "Operaciones terminadas"))}"></progress>
        <form novalidate><label class="fact-prompt" for="fact-answer">${esc(f.prompt)}</label>
          <input id="fact-answer" autocomplete="off" inputmode="none" maxlength="3" aria-describedby="fact-say">
          <div class="keypad" role="group" aria-label="${esc(t("Number pad", "Teclado numérico"))}">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "⌫", 0, "✓"]
            .map((k) => `<button type="${k === "✓" ? "submit" : "button"}" data-key="${k}" ${k === "⌫" ? `aria-label="${esc(t("Delete", "Borrar"))}"` : k === "✓" ? `aria-label="${esc(t("Check", "Comprobar"))}"` : ""}>${k}</button>`)
            .join("")}</div></form>
        <div id="fact-say" class="feedback" role="status"></div>
        <div data-picture></div></section>`;
      const input = panel.querySelector("input");
      const feedback = panel.querySelector(".feedback");
      panel.querySelector("[data-stop]").onclick = () => home("[data-start]");
      input.oninput = () => (input.value = input.value.replace(/\D/g, ""));
      panel.querySelectorAll("[data-key]:not([type=submit])").forEach((b) => {
        b.onclick = () => {
          if (locked) return;
          const k = b.dataset.key;
          input.value = k === "⌫" ? input.value.slice(0, -1) : (input.value + k).slice(0, 3);
        };
      });
      const next = () => {
        index += 1;
        show();
      };
      panel.querySelector("form").onsubmit = (e) => {
        e.preventDefault();
        if (locked || input.value === "") return;
        const correct = Number(input.value) === f.answer;
        tries += 1;
        // Only the first try on a fact in a round changes the map.
        if (!counted.has(f.key)) {
          counted.add(f.key);
          const before = status(records[f.key]);
          records[f.key] = noteFact(records[f.key], correct);
          persist();
          if (correct) first += 1;
          if (before !== "solid" && status(records[f.key]) === "solid") learned.push(fact(op, f.a, f.b).prompt);
        }
        if (correct) {
          locked = true;
          feedback.innerHTML = `<div class="msg right">✓ ${esc(t("Correct", "Correcto"))}</div>`;
          timer = setTimeout(next, 700);
          return;
        }
        if (tries === 1) {
          queue = bringBack(queue, index);
          feedback.innerHTML = `<div class="msg retry"><strong>${esc(t("Not yet.", "Todavía no."))}</strong> ${esc(tx(tip(f)))}</div>`;
          input.value = "";
          input.focus({ preventScroll: true });
          return;
        }
        locked = true;
        feedback.innerHTML = `<div class="msg retry">${esc(f.prompt.replace("?", f.answer))}. ${esc(t("It will come back soon.", "Volverá pronto."))}<br><button type="button" class="btn btn-primary" data-on>${esc(t("Next fact", "Siguiente operación"))}</button></div>`;
        if ((op === "multiplication" || op === "division") && f.a && f.b) mountModel(panel.querySelector("[data-picture]"), "array", { rows: f.a, cols: f.b }, lang);
        const on = feedback.querySelector("[data-on]");
        on.onclick = next;
        on.focus();
      };
      input.focus({ preventScroll: true });
      live(f.prompt);
    };

    const done = () => {
      const seconds = Math.round((Date.now() - started) / 1000);
      panel.innerHTML = `<section class="panel done"><h2 tabindex="-1" data-done-heading>${esc(t("Round complete", "Ronda terminada"))}</h2>
        <p class="big">${esc(t(`${first} of ${counted.size} facts right on the first try.`, `${first} de ${counted.size} operaciones correctas al primer intento.`))}</p>
        ${learned.length ? `<p>${esc(t("New on your “I know it” list", "Nuevas en tu lista “Ya la sé”"))}: <strong>${learned.map(esc).join(", ")}</strong></p>` : ""}
        ${showTime ? `<p class="note">${esc(t(`Your time: ${seconds} seconds. It is only for you; it is not saved or ranked.`, `Tu tiempo: ${seconds} segundos. Es solo para ti; no se guarda ni se clasifica.`))}</p>` : ""}
        <div class="actions"><button type="button" class="btn btn-primary" data-more>${esc(t("Another round", "Otra ronda"))}</button><button type="button" class="btn btn-secondary" data-map>${esc(t("See my map", "Ver mi mapa"))}</button></div></section>`;
      panel.querySelector("[data-more]").onclick = () => round();
      panel.querySelector("[data-map]").onclick = () => render();
      panel.querySelector("[data-done-heading]").focus();
    };
    show();
  }

  home();
  // Leaving the tab (or changing language) must not leave a pending jump to the next fact.
  return () => clearTimeout(timer);
}
