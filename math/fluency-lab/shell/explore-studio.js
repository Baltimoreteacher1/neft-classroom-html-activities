import { defaults, normalize, solve, matchesAnswer, challengeGoal, checkBuild } from "./explore-model.js";
import { skillPath } from "./routes.js";
import { reflections } from "./mission-reflection.js";

const copy = {
  en: {
    fraction: "Fractions", array: "Arrays", frame: "Ten frame", ratio: "Ratios", line: "Number line",
    title: "Model studio", intro: "Change a model. Predict what happens. Check your thinking.",
    rows: "Rows", cols: "Columns", split: "Split after column", count: "Counters",
    scale: "Scale factor", start: "Start at", move: "Move by",
    arrayQ: "How many tiles are there in all?", frameQ: "How many counters do you see?",
    ratioQ: "If one batch has 2 blue and 3 green tiles, how many green tiles are in the scaled batch?",
    lineQ: "Where do you land after the move?",
    check: "Check prediction", explain: "Show the reasoning", practice: "Practice this idea",
    answer: "Your prediction", right: "That matches the model.", retry: "Try again. Use the picture or show the reasoning.",
    arrayHint: "Count each side of the split, then add the two groups.",
    frameHint: "Start with the full row of five. Count the counters in the second row.",
    ratioHint: "Each batch has 3 green tiles. Count the batches.",
    lineHint: "A positive move goes right; a negative move goes left.",
    tiles: "tiles", counters: "counters", blue: "Blue tiles", green: "Green tiles",
    build: "Start a model mission", closeBuild: "Close mission", checkBuild: "Check my build",
    buildNext: "Next challenge", explainBuild: "Explain your model", finish: "Mission complete", nextMission: "Explore the next model", stage: "Mission step", reflectRetry: "Think about what stays the same. Try another reason.", reflectRight: "That explains the model.", buildRetry: "Change the model and try again.",
    buildDone: "Your model meets the goal.", buildPartial: "Now build a different rectangle with the same number of tiles. Turning it does not count as a new rectangle.",
    buildSame: "That is the same rectangle turned around. Try different side lengths.",
    lessPhrase: "less than", equalPhrase: "equal to", greaterPhrase: "greater than",
    less: "First is less than second", equal: "First equals second", greater: "First is greater than second",
    arrayGoal: "Build a rectangle with {n} tiles. Then build a different rectangle with the same area.",
    frameGoal: "Build a ten frame with {n} counters.",
    ratioGoal: "Scale the ratio 2:3 so it has {n} green tiles.",
    fractionGoal: "Build two proper fractions with different denominators. The first must be {n} the second.",
    lineGoal: "Land on {n} using a nonzero move.",
    a: "First numerator", b: "First denominator", c: "Second numerator", d: "Second denominator",
    fractionQ: "Choose <, =, or > to compare the first fraction with the second.",
    fractionHint: "The bars represent the same whole. Compare the shaded lengths.",
    fractionWhy: "Equal wholes let us compare the shaded parts. Cross products compare both fractions in the same units.",
    next: "Try another example", arrayWhy: "The split changes the groups, but every tile is counted once.", frameWhy: "A full row of five helps you see the remaining counters.", ratioWhy: "Scaling multiplies both parts of the ratio by the same factor.", lineWhy: "Start at the first number and move right for positive steps or left for negative steps.",
    picture: "Current model", model: "Model type", reasoning: "Reasoning",
    empty: "Enter a whole number first.", reset: "Reset model",
  },
  es: {
    fraction: "Fracciones", array: "Arreglos", frame: "Marco de diez", ratio: "Razones", line: "Recta numérica",
    title: "Estudio de modelos", intro: "Cambia el modelo. Haz una predicción y comprueba tu idea.",
    rows: "Filas", cols: "Columnas", split: "Dividir después de la columna", count: "Fichas",
    scale: "Factor de escala", start: "Empieza en", move: "Desplázate",
    arrayQ: "¿Cuántas fichas hay en total?", frameQ: "¿Cuántas fichas ves?",
    ratioQ: "Si un grupo tiene 2 fichas azules y 3 verdes, ¿cuántas verdes hay al ampliar el grupo?",
    lineQ: "¿Dónde terminas después del desplazamiento?",
    check: "Comprobar predicción", explain: "Ver el razonamiento", practice: "Practicar esta idea",
    answer: "Tu predicción", right: "Coincide con el modelo.", retry: "Inténtalo otra vez. Usa el dibujo o mira el razonamiento.",
    arrayHint: "Cuenta cada lado de la división y suma los dos grupos.",
    frameHint: "Empieza con la fila de cinco. Cuenta las fichas de la segunda fila.",
    ratioHint: "Cada grupo tiene 3 fichas verdes. Cuenta los grupos.",
    lineHint: "Un desplazamiento positivo va a la derecha; uno negativo, a la izquierda.",
    tiles: "fichas", counters: "fichas", blue: "Fichas azules", green: "Fichas verdes",
    build: "Iniciar una misión", closeBuild: "Cerrar misión", checkBuild: "Comprobar mi modelo",
    buildNext: "Siguiente reto", explainBuild: "Explica tu modelo", finish: "Misión completa", nextMission: "Explorar el siguiente modelo", stage: "Paso de la misión", reflectRetry: "Piensa en lo que se mantiene. Prueba otra razón.", reflectRight: "Esa razón explica el modelo.", buildRetry: "Cambia el modelo e inténtalo de nuevo.",
    buildDone: "Tu modelo cumple la meta.", buildPartial: "Ahora construye otro rectángulo con la misma área. Girarlo no cuenta como otro rectángulo.",
    buildSame: "Es el mismo rectángulo girado. Prueba otras medidas.",
    lessPhrase: "menor que", equalPhrase: "igual a", greaterPhrase: "mayor que",
    less: "La primera es menor que la segunda", equal: "La primera es igual a la segunda", greater: "La primera es mayor que la segunda",
    arrayGoal: "Construye un rectángulo con {n} fichas. Después construye otro con la misma área.",
    frameGoal: "Construye un marco de diez con {n} fichas.",
    ratioGoal: "Amplía la razón 2:3 para tener {n} fichas verdes.",
    fractionGoal: "Construye dos fracciones propias con distintos denominadores. La primera debe ser {n} la segunda.",
    lineGoal: "Llega a {n} con un desplazamiento distinto de cero.",
    a: "Primer numerador", b: "Primer denominador", c: "Segundo numerador", d: "Segundo denominador",
    fractionQ: "Elige <, = o > para comparar la primera fracción con la segunda.",
    fractionHint: "Las barras representan el mismo entero. Compara las partes sombreadas.",
    fractionWhy: "Los enteros iguales permiten comparar las partes sombreadas. Los productos cruzados usan unidades del mismo tamaño.",
    next: "Probar otro ejemplo", arrayWhy: "La división cambia los grupos, pero cada ficha se cuenta una sola vez.", frameWhy: "Una fila de cinco ayuda a ver las fichas restantes.", ratioWhy: "Al ampliar una razón, multiplicas ambas partes por el mismo factor.", lineWhy: "Empieza en el primer número y avanza a la derecha si el paso es positivo o a la izquierda si es negativo.",
    picture: "Modelo actual", model: "Tipo de modelo", reasoning: "Razonamiento",
    empty: "Primero escribe un número entero.", reset: "Restablecer modelo",
  },
};
const targets = {
  array: [[2, "arrays"], [3, "mul-0-5"], [4, "multiply-1digit"], [5, "multiply-whole"]],
  frame: [[0, "compose-10"], [1, "make-10"], [2, "facts-20"]],
  fraction: [[3, "fraction-compare"], [4, "fraction-compare"]],
  ratio: [[6, "ratios"], [7, "proportions"], [8, "slope"]],
  line: [[6, "integers"], [7, "integer-add"], [8, "linear-equations"]],
};
function target(mode, grade) {
  const options = targets[mode];
  const row = options.find(([g]) => g === grade) || options[0];
  return skillPath(...row);
}
const modes = ["frame", "array", "fraction", "ratio", "line"];
const signed = n => n < 0 ? `−${Math.abs(n)}` : String(n);
const rect = (x, y, fill) => `<rect x="${x}" y="${y}" width="28" height="28" rx="6" fill="${fill}"/>`;
const blue = "#2858a8", green = "#08756c";
export function picture(mode, v, t) {
  let marks = "", desc = "", box = "0 0 360 210";
  if (mode === "array") {
    const x0 = (360 - v.cols * 34) / 2, y0 = (210 - v.rows * 34) / 2;
    for (let r = 0; r < v.rows; r++) for (let c = 0; c < v.cols; c++)
      marks += rect(x0 + c * 34, y0 + r * 34, c < v.split ? blue : green);
    box = `${x0 - 10} ${y0 - 10} ${v.cols * 34 + 16} ${v.rows * 34 + 16}`;
    desc = `${v.rows} × (${v.split} + ${v.cols - v.split})`;
  } else if (mode === "frame") {
    for (let i = 0; i < 10; i++) {
      const x = 94 + (i % 5) * 35, y = 64 + Math.floor(i / 5) * 35;
      marks += `<rect x="${x}" y="${y}" width="32" height="32" rx="5" fill="#fff" stroke="#8295af"/>`;
      if (i < v.count) marks += `<circle cx="${x + 16}" cy="${y + 16}" r="11" fill="${i < 5 ? blue : green}"/>`;
    }
    box = "84 54 190 90";
    desc = `5 + ${v.count - 5}`;
  } else if (mode === "fraction") {
    for (const [r, n, d] of [[0, v.a, v.b], [1, v.c, v.d]]) {
      const y = 28 + 78 * r, w = 300 / d;
      for (let i = 0; i < d; i++)
        marks += `<rect x="${30 + i * w}" y="${y}" width="${w}" height="42" fill="${i < n ? (r ? green : blue) : "#fff"}" stroke="#536882" stroke-width="1.5"/>`;
    }
    box = "20 18 320 132";
    desc = `${v.a}/${v.b} · ${v.c}/${v.d}`;
  } else if (mode === "ratio") {
    for (let r = 0; r < 2; r++) {
      const units = r ? 3 : 2, y = 40 + r * 78;
      for (let i = 0; i < units * v.scale; i++) {
        const w = Math.min(27, 288 / (3 * v.scale));
        marks += `<rect x="${36 + i * w}" y="${y}" width="${w - 3}" height="38" rx="4" fill="${r ? green : blue}"/>`;
      }
    }
    box = "24 28 310 140";
    desc = `${t.blue}: 2 × ${v.scale}; ${t.green}: 3 × ${v.scale}`;
  } else {
    const x = n => 24 + (n + 8) * 19.5;
    marks = `<line x1="24" y1="117" x2="336" y2="117" stroke="#536882" stroke-width="2"/>`;
    for (let n = -8; n <= 8; n++) {
      marks += `<line x1="${x(n)}" x2="${x(n)}" y1="111" y2="123" stroke="#536882"/>`;
      if (n % 2 === 0) marks += `<text x="${x(n)}" y="146" text-anchor="middle" font-size="12" fill="#243956">${signed(n)}</text>`;
    }
    const a = x(v.start), b = x(v.start + v.move);
    marks += `<circle cx="${a}" cy="117" r="5" fill="${blue}"/>`;
    if (a !== b) {
      const d = b > a ? 1 : -1;
      marks += `<path d="M ${a} 106 Q ${(a + b) / 2} 28 ${b} 106" fill="none" stroke="${green}" stroke-width="3"/><path d="M ${b - d * 9} 98 L ${b} 106 L ${b - d * 2} 94" fill="none" stroke="${green}" stroke-width="3"/>`;
    }
    desc = `${signed(v.start)} + (${signed(v.move)})`;
  }
  return `<svg viewBox="${box}" aria-hidden="true" focusable="false">${marks}</svg><p class="studio-caption">${desc}</p>`;
}
function reasoning(mode, v) {
  const { answer, parts } = solve(mode, v);
  if (mode === "array") return `${v.rows} × ${v.cols} = (${v.rows} × ${v.split}) + (${v.rows} × ${v.cols - v.split}) = ${parts[0]} + ${parts[1]} = ${answer}`;
  if (mode === "frame") return `5 + ${parts[1]} = ${answer}`;
  if (mode === "fraction") return `${v.a}/${v.b} ${answer} ${v.c}/${v.d} · ${v.a} × ${v.d} = ${parts[0]}; ${v.c} × ${v.b} = ${parts[1]}`;
  if (mode === "ratio") return `3 × ${v.scale} = ${answer}`;
  return `${signed(v.start)} + (${signed(v.move)}) = ${signed(answer)}`;
}
export function mountStudio(host, { language = "en", grade = null } = {}) {
  const t = copy[language] || copy.en;
  let mode = grade !== null ? grade <= 2 ? "frame" : grade <= 5 ? "array" : grade === 6 ? "ratio" : "line" : "array";
  let v = normalize(mode);
  host.innerHTML = `<section class="model-studio" aria-label="${t.title}">
    <div class="studio-head"><div><p class="studio-kicker">${t.title}</p><h2>${t.intro}</h2></div><span class="studio-symbol" aria-hidden="true">∑</span></div>
    <div class="studio-tabs" role="group" aria-label="${t.model}">${modes.map(m => `<button type="button" data-mode="${m}">${t[m]}</button>`).join("")}</div>
    <div class="studio-work"><div class="studio-picture" role="img" data-picture></div><div class="studio-controls" data-controls></div></div>
    <form class="studio-form"><p class="studio-question" id="studio-question" data-question></p><div class="studio-compare" data-compare role="group" aria-labelledby="studio-question" hidden>
      <button type="button" data-symbol="&lt;">&lt;</button><button type="button" data-symbol="=">=</button><button type="button" data-symbol="&gt;">&gt;</button>
      </div><div class="studio-answer-row"><input id="studio-answer" inputmode="text" autocomplete="off" placeholder="${t.answer}" aria-label="${t.answer}" aria-describedby="studio-question"><button class="btn btn-primary">${t.check}</button></div></form>
    <section class="studio-mission" data-mission hidden>
      <h3>${t.build}</h3><p class="mission-progress" data-mission-progress></p><p data-goal></p>
      <div data-reflection hidden><p data-reflect-question></p><div class="mission-choices" data-reflect-choices></div></div>
      <button type="button" class="btn btn-secondary" data-check-build>${t.checkBuild}</button>
      <button type="button" class="btn btn-secondary" data-next-build hidden>${t.buildNext}</button>
      <p data-build-feedback role="status" aria-live="polite"></p>
      <button type="button" class="btn btn-secondary" data-next-mission hidden>${t.nextMission}</button>
    </section>
    <div class="studio-feedback" role="status" aria-live="polite" data-feedback></div>
    <div class="studio-actions"><button type="button" class="btn btn-secondary" data-build-toggle aria-expanded="false">${t.build}</button><button type="button" class="btn btn-secondary" data-reason>${t.explain}</button><button type="button" class="btn btn-link" data-reset>${t.reset}</button><button type="button" class="btn btn-secondary" data-next hidden>${t.next}</button><a class="btn btn-link" data-practice>${t.practice} →</a></div>
  </section>`;
  const q = s => host.querySelector(s);
  const feedback = q("[data-feedback]"), input = q("#studio-answer");
  let missionOpen = false, round = 0, previous = null;
  const mission = q("[data-mission]"), buildFeedback = q("[data-build-feedback]");
  function drawMission() {
    const goal = challengeGoal(mode, round);
    const symbol = mode === "fraction" ? ({ "<": t.lessPhrase, "=": t.equalPhrase, ">": t.greaterPhrase })[goal] : signed(goal);
    q("[data-goal]").textContent = t[mode + "Goal"].replace("{n}", symbol);
    q("[data-mission-progress]").textContent = `${t.stage} ${Math.min(round + 1, 4)} / 4`;
    q("[data-reflection]").hidden = true;
    q("[data-goal]").hidden = false;
    q("[data-next-mission]").hidden = true;
    q("[data-next-build]").textContent = round === 2 ? t.explainBuild : t.buildNext;
    q("[data-check-build]").hidden = false;
    q("[data-next-build]").hidden = true;
    buildFeedback.textContent = "";
  }
  function resetMission() { previous = null; round = 0; drawMission(); }
  const controls = {
    array: [["rows", 2, 5], ["cols", 2, 8], ["split", 1, () => v.cols - 1]],
    fraction: [["a", 0, () => v.b], ["b", 2, 8], ["c", 0, () => v.d], ["d", 2, 8]],
    frame: [["count", 5, 10]], ratio: [["scale", 1, 4]],
    line: [["start", -4, 4], ["move", -4, 4]],
  };
  function clear() { feedback.textContent = ""; input.value = ""; q("[data-next]").hidden = true; }
  function drawPicture() {
    const pic = q("[data-picture]");
    pic.innerHTML = picture(mode, v, t);
    pic.setAttribute("aria-label", `${t.picture}: ${pic.querySelector(".studio-caption").textContent}`);
    q("[data-question]").textContent = t[mode + "Q"];
    q("[data-practice]").href = target(mode, grade);
    q("[data-compare]").hidden = mode !== "fraction";
    for (const [symbol, label] of [["<", t.less], ["=", t.equal], [">", t.greater]])
      q(`[data-symbol="${symbol}"]`).setAttribute("aria-label", label);
    input.placeholder = mode === "fraction" ? "< = >" : t.answer;
    input.hidden = mode === "fraction";
    q(".studio-answer-row").hidden = mode === "fraction";
  }
  function drawControls() {
    q("[data-controls]").innerHTML = controls[mode].map(([key, min, max]) =>
      `<label class="studio-range"><span>${t[key]} <output data-value="${key}">${signed(v[key])}</output></span><input type="range" data-range="${key}" min="${min}" max="${typeof max === "function" ? max() : max}" value="${v[key]}"></label>`).join("");
    q("[data-controls]").querySelectorAll("input").forEach(el => el.addEventListener("input", () => {
      v = normalize(mode, { ...v, [el.dataset.range]: Number(el.value) });
      for (const range of q("[data-controls]").querySelectorAll("input")) {
        if (range.dataset.range === "split") range.max = v.cols - 1;
        if (mode === "fraction" && range.dataset.range === "a") range.max = v.b;
        if (mode === "fraction" && range.dataset.range === "c") range.max = v.d;
        range.value = v[range.dataset.range];
        q(`[data-value="${range.dataset.range}"]`).textContent = signed(v[range.dataset.range]);
      }
      clear();
      if (round >= 3) { resetMission(); }
      else if (!q("[data-next-build]").hidden) { previous = null; drawMission(); }
      else buildFeedback.textContent = "";
      drawPicture();
    }));
  }
  function draw() {
    host.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    drawPicture(); drawControls();
  }
  host.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
    mode = b.dataset.mode; v = normalize(mode); clear(); resetMission(); draw();
  }));
  q("form").addEventListener("submit", e => {
    e.preventDefault();
    if (mode !== "fraction" && !/^[-+]?\d+$/.test(input.value.trim())) { feedback.textContent = t.empty; return; }
    if (mode === "fraction" && !["<", "=", ">"].includes(input.value)) return;
    feedback.textContent = matchesAnswer(input.value, solve(mode, v).answer)
      ? `${t.right} ${reasoning(mode, v)}. ${t[mode + "Why"]}` : `${t.retry} ${t[mode + "Hint"]}`;
    q("[data-next]").hidden = !matchesAnswer(input.value, solve(mode, v).answer);
  });
  host.querySelectorAll("[data-symbol]").forEach(b => b.addEventListener("click", () => {
    input.value = b.dataset.symbol;
    q("form").requestSubmit();
  }));
  q("[data-build-toggle]").addEventListener("click", () => {
    missionOpen = !missionOpen;
    mission.hidden = !missionOpen;
    q("[data-build-toggle]").textContent = missionOpen ? t.closeBuild : t.build;
    q("[data-build-toggle]").setAttribute("aria-expanded", String(missionOpen));
    if (missionOpen) { resetMission(); mission.scrollIntoView({ block: "nearest" }); }
  });
  q("[data-check-build]").addEventListener("click", () => {
    const result = checkBuild(mode, v, challengeGoal(mode, round), previous);
    if (result.partial) { previous = result.shape; buildFeedback.textContent = t.buildPartial; }
    else if (result.ok) {
      buildFeedback.textContent = t.buildDone;
      q("[data-check-build]").hidden = true;
      q("[data-next-build]").hidden = false;
      q("[data-next-build]").focus();
    } else buildFeedback.textContent = result.same ? t.buildSame : t.buildRetry;
  });
  q("[data-next-build]").addEventListener("click", () => {
    round += 1; previous = null; drawMission();
    if (round < 3) return q("[data-check-build]").focus();
    q("[data-check-build]").hidden = true;
    q("[data-reflection]").hidden = false;
    const [question, choices, correct] = reflections[mode][language] || reflections[mode].en;
    q("[data-reflect-question]").textContent = question;
    const host = q("[data-reflect-choices]");
    host.innerHTML = "";
    choices.forEach((choice, i) => {
      const button = document.createElement("button");
      button.type = "button"; button.className = "btn btn-secondary"; button.textContent = choice;
      button.addEventListener("click", () => {
        buildFeedback.textContent = i === correct ? `${t.reflectRight} ${t.finish}.` : t.reflectRetry;
        if (i === correct) {
          host.querySelectorAll("button").forEach(b => { b.disabled = true; });
          q("[data-next-mission]").hidden = false; q("[data-next-mission]").focus();
        }
      });
      host.append(button);
    });
    host.querySelector("button").focus();
  });
  q("[data-next-mission]").addEventListener("click", () => {
    mode = modes[(modes.indexOf(mode) + 1) % modes.length]; v = normalize(mode);
    clear(); resetMission(); draw(); q("[data-mode][aria-pressed=true]").focus();
  });
  q("[data-reason]").addEventListener("click", () => { feedback.textContent = `${t.reasoning}: ${reasoning(mode, v)}. ${t[mode + "Why"]}`; q("[data-next]").hidden = false; });
  q("[data-next]").addEventListener("click", () => {
    if (mode === "array") v = normalize(mode, { rows: v.rows === 5 ? 2 : v.rows + 1, cols: v.cols, split: v.split });
    else if (mode === "fraction") v = normalize(mode, { ...v, a: (v.a + 1) % (v.b + 1) });
    else if (mode === "frame") v = normalize(mode, { count: v.count === 10 ? 5 : v.count + 1 });
    else if (mode === "ratio") v = normalize(mode, { scale: v.scale % 4 + 1 });
    else v = normalize(mode, { start: v.start, move: v.move === 4 ? -4 : v.move + 1 });
    clear(); previous = null; if (round >= 3) resetMission(); else drawMission(); draw(); (mode === "fraction" ? q("[data-symbol]") : input).focus();
  });
  q("[data-reset]").addEventListener("click", () => { v = normalize(mode); clear(); previous = null; if (round >= 3) resetMission(); else drawMission(); draw(); });
  drawMission(); draw();
}
