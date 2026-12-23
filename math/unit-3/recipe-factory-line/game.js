import { initClarity } from "/games/3d/_clarity/clarity-kit.js";
import { renderDoubleNumberLine, renderTapeDiagram } from "./diagrams.js";
import { createFactory } from "./floor.js";
import { LEVEL_DATA } from "./levels.js";

// ============================================================================
// Unit 1 — SMOOTHIE RECIPE LAB · Ratios & Unit Rates (6.AT.A.1–3)
//
// A relaxed Juice Bar & Math Visualizer.
// The student is presented with customer order tickets:
//   • Ratio orders  — Mix ingredients matching the recipe ratio (e.g. 1:2)
//     by adding 🍓 and 🍌 scoops. A dynamic, real-time Tape Diagram shows
//     how the ratio scales and highlights equivalent ratio subdivisions.
//   • Rate orders   — Find a unit rate (e.g. cost per smoothie). An interactive
//     Double Number Line visualizes equivalent rates and helps find the cost for 1.
//
// Mistakes are forgiving: wrong mixes trigger a yucky brown shake and let the
// student reset/try again without losing their progress.
// ============================================================================

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

function simplify(a, b) {
  const g = gcd(a, b);
  return [a / g, b / g];
}

function makeLevel(level) {
  return LEVEL_DATA[level] || LEVEL_DATA[1];
}

export default {
  id: "unit-1-smoothie-stand",
  standard: "6.AT.A.1-3",
  learningTargets: [
    "Describe a part-to-part ratio of two quantities.",
    "Build an equivalent ratio by scaling both parts by the same number.",
    "Find a unit rate as total ÷ count.",
  ],
  levels: LEVEL_DATA,
  vocab: [
    {
      term: "Ratio",
      definition: "A way to compare two amounts, like 2 strawberries to 3 bananas.",
      emoji: "⚖️",
    },
    {
      term: "Part-to-part",
      definition: "A ratio that compares one part to another part, like fruit to fruit.",
      emoji: "🍓",
    },
    {
      term: "Equivalent ratio",
      definition: "A ratio that shows the same comparison, like 2 : 3 and 4 : 6.",
      emoji: "🟰",
    },
    {
      term: "Unit rate",
      definition: "How much you get for just one, like the price for one smoothie.",
      emoji: "1️⃣",
    },
    {
      term: "Scale",
      definition: "To grow or shrink amounts by the same number to keep a ratio.",
      emoji: "📈",
    },
  ],

  createGame(ctx) {
    const { renderer, input, hud, feel, announce, caption, level, onScore } = ctx;

    const cfg = makeLevel(level);

    const clarityMount = renderer.domElement.parentElement || document.body;
    let clarity = null;

    // ---- HTML Layout Injection ----
    const styleEl = document.createElement("link");
    styleEl.rel = "stylesheet";
    styleEl.href = new URL("./lab.css", import.meta.url).href;
    styleEl.addEventListener("load", () => factory.reframe());
    document.head.appendChild(styleEl);

    const uiContainer = document.createElement("div");
    uiContainer.id = "recipe-lab-ui";
    uiContainer.innerHTML = `
      <div class="ui-card ui-card-left" id="order-ticket"></div>
      <div class="ui-card ui-card-right" id="math-visualizer"></div>
      <div class="controls-bar" id="controls-panel"></div>
    `;
    clarityMount.appendChild(uiContainer);

    const factory = createFactory(clarityMount, renderer.domElement, uiContainer);

    // ---- Game State & Controls ----------------------------------------------
    const scoops = []; // fruit names, in the order they were added
    let counts = { strawberry: 0, banana: 0 };
    let order = null;
    let orderIndex = 0;
    let rateGuess = 0;
    const total = cfg.orders.length;

    let START_LIVES = level === 0 ? 6 : level === 2 ? 3 : 4;
    let lives = START_LIVES;
    let streak = 0;
    let bestStreak = 0;
    let solvedCount = 0;
    let running = false;
    let gameOver = false;
    let phase = "idle"; // idle | arriving | active | resolving | leaving

    const timers = [];
    const later = (fn, ms) => {
      const id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    };

    let unbindPress = null;

    // ---- Dynamic on-screen HUD control panel updater ----
    function updateUI() {
      if (!order || gameOver || !running) {
        uiContainer.style.display = "none";
        return;
      }
      
      uiContainer.style.display = "flex";
      const task = clarityMount.querySelector(".e3d-hud-task")?.getBoundingClientRect();
      const top = uiContainer.getBoundingClientRect().top;
      uiContainer.style.paddingTop = task?.height ? `${Math.max(70, task.bottom - top + 8)}px` : "";
      
      const ticketEl = uiContainer.querySelector("#order-ticket");
      const visualizerEl = uiContainer.querySelector("#math-visualizer");
      const controlsEl = uiContainer.querySelector("#controls-panel");
      const isActive = (phase === "active");
      
      // 1) Render Order Ticket
      if (order.kind === "ratio") {
        const [ba, bb] = simplify(order.a, order.b);
        ticketEl.innerHTML = `
          <div class="ticket-title">🧾 ORDER CHECK</div>
          <div class="ticket-body" style="font-size: 15px; font-weight: bold; color: #ffd56b;">Customer Order:</div>
          <div class="ticket-body">Serve a smoothie with a ratio of <b>${order.a} Strawberry</b> to <b>${order.b} Banana</b>.</div>
          <div class="ticket-badge">Recipe base: ${ba} 🍓 : ${bb} 🍌</div>
        `;
      } else {
        ticketEl.innerHTML = `
          <div class="ticket-title">🧾 ORDER CHECK</div>
          <div class="ticket-body" style="font-size: 15px; font-weight: bold; color: #ffd56b;">Unit Rate Order:</div>
          <div class="ticket-body">${order.prompt}</div>
          <div class="ticket-badge">${order.unit === "$" ? "Find the cost for 1 smoothie!" : "Find the scoops for 1 serving!"}</div>
        `;
      }
      
      // 2) Render Visualizer (Tape Diagram or Double Number Line)
      if (order.kind === "ratio") {
        const [ba, bb] = simplify(order.a, order.b);
        const { html, isEquivalent } = renderTapeDiagram(ba, bb, counts.strawberry, counts.banana, order.a, order.b);
        
        const [color, message] = ratioMatches()
          ? ["#2ecc71", "✔ Equivalent Ratio! Ready to blend."]
          : isEquivalent
            ? ["#ffd56b", `Same ratio, but the order needs ${order.a} 🍓 and ${order.b} 🍌.`]
            : ["#e74c3c", "❌ Mismatched Ratio. Check boxes!"];
        const statusHTML = `<div style="color: ${color}; font-weight: 800; font-size: 13px; margin-top: 4px;">${message}</div>`;
          
        visualizerEl.innerHTML = `
          <div class="visualizer-title">📊 RATIO TAPE DIAGRAM</div>
          ${html}
          ${statusHTML}
        `;
      } else {
        // The other values, and whether the guess is right, appear only after the student serves.
        const solved = phase === "resolving" && rateMatches();
        const html = renderDoubleNumberLine(order, rateGuess, solved);
        const [color, message] = solved
          ? ["#2ecc71", "✔ Correct unit rate!"]
          : ["#eef7ff", "Set the amount for 1, then select Serve Order."];
        const statusHTML = `<div style="color: ${color}; font-weight: 800; font-size: 13px; margin-top: 4px;">${message}</div>`;
          
        visualizerEl.innerHTML = `
          <div class="visualizer-title">📈 DOUBLE NUMBER LINE</div>
          ${html}
          ${statusHTML}
        `;
      }
      
      // 3) Render Controls Panel
      if (order.kind === "ratio") {
        controlsEl.innerHTML = `
          <button class="lab-btn lab-btn-strawberry" id="btn-add-straw">🍓 +1 Strawberry</button>
          <button class="lab-btn lab-btn-banana" id="btn-add-ban">🍌 +1 Banana</button>
          <button class="lab-btn lab-btn-undo" id="btn-undo-scoop">↩ Undo</button>
          <button class="lab-btn lab-btn-serve" id="btn-serve-smoothie">🥤 Blend & Serve</button>
        `;
        
        controlsEl.querySelector("#btn-add-straw").addEventListener("click", (e) => {
          e.stopPropagation();
          addScoop("strawberry");
          updateUI();
        });
        controlsEl.querySelector("#btn-add-ban").addEventListener("click", (e) => {
          e.stopPropagation();
          addScoop("banana");
          updateUI();
        });
        controlsEl.querySelector("#btn-undo-scoop").addEventListener("click", (e) => {
          e.stopPropagation();
          removeScoop();
          updateUI();
        });
        controlsEl.querySelector("#btn-serve-smoothie").addEventListener("click", (e) => {
          e.stopPropagation();
          serve();
          updateUI();
        });
      } else {
        controlsEl.innerHTML = `
          <button class="lab-btn lab-btn-rate-down" id="btn-price-down">➖ Price Down</button>
          <button class="lab-btn lab-btn-rate-up" id="btn-price-up">➕ Up</button>
          <button class="lab-btn lab-btn-serve" id="btn-serve-rate">🥤 Serve Order</button>
        `;
        
        controlsEl.querySelector("#btn-price-down").addEventListener("click", (e) => {
          e.stopPropagation();
          adjustRate(-1);
          updateUI();
        });
        controlsEl.querySelector("#btn-price-up").addEventListener("click", (e) => {
          e.stopPropagation();
          adjustRate(1);
          updateUI();
        });
        controlsEl.querySelector("#btn-serve-rate").addEventListener("click", (e) => {
          e.stopPropagation();
          serve();
          updateUI();
        });
      }
      
      factory.reframe();

      // Disable controls if phase is not active
      const buttons = controlsEl.querySelectorAll(".lab-btn");
      buttons.forEach(btn => {
        if (!isActive) {
          btn.style.opacity = "0.5";
          btn.style.pointerEvents = "none";
        } else {
          btn.style.opacity = "1";
          btn.style.pointerEvents = "auto";
        }
      });
    }

    function setTask() {
      if (!order) return;
      if (order.kind === "rate") {
        const text = `Order: ${order.prompt} Dial up/down to set the unit rate, then serve.`;
        hud.setObjective(text);
        if (clarity) clarity.setObjective(text);
      } else {
        const [ba, bb] = simplify(order.a, order.b);
        const text = `Recipe ratio: ${ba} Strawberry to ${bb} Banana. Add ingredients until you hit equivalent target amounts!`;
        hud.setObjective(text);
        if (clarity) clarity.setObjective(text);
      }
    }

    function clearCup() {
      scoops.length = 0;
      counts = { strawberry: 0, banana: 0 };
      rateGuess = 0;
      factory.reset();
    }

    // ---- Fruit Dispensing ----
    function addScoop(fruit) {
      if (!running || gameOver || phase !== "active" || !order) return;
      if (order.kind !== "ratio") return;
      scoops.push(fruit);
      counts[fruit] += 1;
      factory.setCounts(counts.strawberry, counts.banana);
      feel.sfx("pop");
      later(() => feel.sfx("add"), 450);
      updateUI();
    }

    function removeScoop() {
      if (!running || gameOver || phase !== "active" || !order) return;
      if (order.kind !== "ratio" || !scoops.length) return;
      counts[scoops.pop()] -= 1;
      factory.setCounts(counts.strawberry, counts.banana);
      feel.sfx("remove");
      updateUI();
    }

    function adjustRate(delta) {
      if (!running || gameOver || phase !== "active" || !order) return;
      if (order.kind !== "rate") return;
      rateGuess = Math.max(0, rateGuess + delta);
      factory.setGuess(rateGuess);
      feel.sfx("select");
      updateUI();
    }

    // ---- Correctness Check ----
    function ratioMatches() {
      if (counts.banana !== order.b) return false;
      if (counts.strawberry !== order.a) return false;
      return counts.strawberry * order.b === order.a * counts.banana;
    }
    function rateMatches() {
      return rateGuess === order.total / order.count;
    }
    function isCorrect() {
      return order.kind === "rate" ? rateMatches() : ratioMatches();
    }

    // ---- Serve Response (3D Blending juice transitions) ----
    function serve() {
      if (!running || gameOver || phase !== "active" || !order) return;
      
      phase = "resolving";
      updateUI();
      
      const correct = isCorrect();
      factory.react(correct);
      later(correct ? onCorrect : onWrong, correct ? 900 : 600);
    }

    function onCorrect() {
      solvedCount += 1;
      streak += 1;
      if (streak > bestStreak) bestStreak = streak;
      if (typeof hud.setStreak === "function") hud.setStreak(streak);

      const base = order.kind === "rate" ? 25 : 20;
      const pts = base + (level === 2 ? 10 : 0) + (streak > 1 ? 5 : 0);
      
      onScore(pts, {
        order: orderIndex + 1,
        kind: order.kind,
        misconceptionTag: order.tag || null,
        target: order.kind === "rate" ? order.answer : `${order.a}:${order.b}`,
      });

      feel.sfx("correct");
      
      if (typeof hud.feedback === "function")
        hud.feedback(true, `Great Job! Smoothie Blended! +${pts}`);
      announce(`Correct! Blend successful. +${pts} points.`);

      later(nextOrder, 800);
    }

    // Mistake loop - refill lives automatically to avoid frustration
    function onWrong() {
      streak = 0;
      if (typeof hud.setStreak === "function") hud.setStreak(0);
      lives = Math.max(0, lives - 1);
      if (typeof hud.setLives === "function") hud.setLives(lives);

      onScore(-1, {
        order: orderIndex + 1,
        kind: order.kind,
        misconceptionTag: order.tag || null,
        target: order.kind === "rate" ? order.answer : `${order.a}:${order.b}`,
      });

      feel.sfx("wrong");

      let hint;
      if (order.kind === "rate") {
        hint = `Try cost ÷ smoothies: $${order.total} ÷ ${order.count} smoothies.`;
      } else {
        hint = `Use scaled boxes! Recipe requires ${order.a} Strawberry and ${order.b} Banana.`;
      }
      
      if (typeof hud.feedback === "function")
        hud.feedback(false, `Oops! ${hint}`);
      announce(`Not a match. ${hint}`);
      caption(hint);

      if (lives <= 0) {
        lives = START_LIVES;
        if (typeof hud.setLives === "function") hud.setLives(lives);
        hud.message("Practice makes perfect! Hearts refilled ♥", { tone: "info", duration: 3000 });
      }
      
      // Clear and let them re-try in the same round
      clearCup();
      phase = "active";
      updateUI();
    }

    function startOrder(i) {
      order = cfg.orders[i];
      factory.setOrder(order, order.kind === "ratio" ? simplify(order.a, order.b) : null);
      clearCup();
      if (typeof hud.setProgress === "function") hud.setProgress(i, total);

      phase = "arriving";
      setTask();
      
      if (clarity) {
        if (order.kind === "rate") clarity.setTarget(order.prompt);
        else {
          const [ba, bb] = simplify(order.a, order.b);
          clarity.setTarget(`Recipe: ${ba} Strawberry to ${bb} Banana`);
        }
      }
      
      // Animate client order ticket sliding down
      const ticket = uiContainer.querySelector("#order-ticket");
      if (ticket) {
        ticket.style.transform = "translateY(-40px)";
        ticket.style.opacity = "0.0";
        later(() => {
          ticket.style.transform = "translateY(0)";
          ticket.style.opacity = "1.0";
        }, 50);
      }
      
      // Settle phase to active quickly
      later(() => {
        phase = "active";
        updateUI();
      }, 500);
    }

    function nextOrder() {
      phase = "leaving";
      updateUI();
      if (orderIndex < total - 1) {
        orderIndex += 1;
        later(() => startOrder(orderIndex), 400);
      } else {
        later(winGame, 400);
      }
    }

    function winGame() {
      gameOver = true;
      running = false;
      phase = "idle";
      uiContainer.style.display = "none";
      
      hud.setObjective(`Recipe Lab completed! You served all ${total} orders. 🥤`);
      hud.message("🎉 Chef complete!", { tone: "ok", duration: 0 });
      feel.sfx("fanfare");
      
      factory.celebrate();
      
      announce(`All complete! You blended all ${total} recipes successfully.`);
      if (clarity) {
        clarity.win({
          titleEn: "Shift complete!",
          badge: "🥤",
          stats: `You successfully blended all ${total} recipes. Best streak: ${bestStreak}.`,
        });
      }
    }

    function resetRun() {
      orderIndex = 0;
      lives = START_LIVES;
      streak = 0;
      bestStreak = 0;
      solvedCount = 0;
      gameOver = false;
      clearCup();
      
      if (typeof hud.setLives === "function") hud.setLives(lives);
      if (typeof hud.setStreak === "function") hud.setStreak(0);
      if (ctx.levelInfo && ctx.levelInfo.label)
        hud.setLevel(ctx.levelInfo.label);
        
      running = true;
      startOrder(0);
    }

    // ---- Keyboard Shortcuts ----
    function handlePress(name) {
      if (!running || gameOver || phase !== "active") return;
      if (!order) return;
      
      if (order.kind === "rate") {
        if (name === "right" || name === "up") adjustRate(1);
        else if (name === "left" || name === "down") adjustRate(-1);
        else if (name === "action" || name === "confirm") serve();
      } else {
        if (name === "left" || name === "up") addScoop("strawberry");
        else if (name === "right" || name === "down") addScoop("banana");
        else if (name === "action") serve();
        else if (name === "confirm") removeScoop();
      }
      updateUI();
    }

    return {
      start() {
        function beginGameplay() {
          const intro = document.getElementById("e3d-intro");
          if (intro) intro.style.display = "none";
          
          resetRun();
          unbindPress = input.onPress(handlePress);
        }

        clarity = initClarity({
          mount: clarityMount,
          announce,
          title: "Smoothie Recipe Lab",
          objectiveEn:
            "Create smoothies matching customer orders! Drop strawberries 🍓 and bananas 🍌 to balance equivalent ratios inside the tape diagram, or dial double number lines to solve unit rates.",
          objectiveEs:
            "¡Crea licuados que coincidan con las órdenes de los clientes! Agrega fresas 🍓 y plátanos 🍌 para equilibrar las razones equivalentes en el modelo de barras o resuelve la tasa unitaria.",
          standard: "6.AT.A.1–3 · Ratios & Unit Rates",
          controls: [
            {
              key: "🍓 Button / ←",
              actionEn: "Add 1 Strawberry to the blender.",
              actionEs: "Agrega 1 fresa a la licuadora.",
            },
            {
              key: "🍌 Button / →",
              actionEn: "Add 1 Banana to the blender.",
              actionEs: "Agrega 1 plátano a la licuadora.",
            },
            {
              key: "Undo Button / Enter",
              actionEn: "Remove the last scoop.",
              actionEs: "Quita la última bola.",
            },
            {
              key: "Serve Button / Space",
              actionEn: "Blend and serve when ready.",
              actionEs: "Licúa y sirve cuando estés listo.",
            },
          ],
          howToWinEn:
            "Mix ratios and answer unit rate tickets successfully. Each round updates dynamic tape diagrams. Complete all orders on your check list to win!",
          howToWinEs:
            "Mezcla razones y resuelve tickets de tasas unitarias. Cada ronda actualiza diagramas de barra. ¡Sirve todas las órdenes de la lista para ganar!",
          onStart: beginGameplay,
          onPlayAgain: () => location.reload(),
        });
      },

      dispose() {
        running = false;
        if (clarity) clarity.dispose();
        if (unbindPress) unbindPress();
        timers.forEach(clearTimeout);
        timers.length = 0;
        
        if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
        if (uiContainer && uiContainer.parentNode) uiContainer.parentNode.removeChild(uiContainer);
        
        factory.dispose();
      },
    };
  },
};
