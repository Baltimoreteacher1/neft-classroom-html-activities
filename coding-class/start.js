/* Make Your First Game: pick pieces, see the code write itself, play. No typing, no timer. */
(() => {
  const CHOICES = {
    hero: [
      ["🦖", "dino"],
      ["🤖", "robot"],
      ["🐱", "cat"],
      ["🚀", "rocket"],
      ["🦄", "unicorn"],
    ],
    snack: [
      ["🍕", "pizza"],
      ["🌮", "taco"],
      ["🍩", "donut"],
      ["⭐", "star"],
      ["🍎", "apple"],
    ],
    speed: [
      ["🐢", "slow", 4],
      ["🚶", "normal", 7],
      ["🚀", "turbo", 11],
    ],
    sky: [
      ["🌤️", "day", ["#4cc9ff", "#d9f4ff"]],
      ["🌙", "night", ["#102538", "#27506f"]],
      ["🌅", "sunset", ["#e8604c", "#f2c15b"]],
      ["🌊", "ocean", ["#1fa6a2", "#5ad1c4"]],
    ],
  };
  const GOAL_MIN = 3,
    GOAL_MAX = 30;
  const W = 480,
    H = 300,
    HERO = 44,
    ITEM = 36;

  const state = { hero: 0, snack: 0, speed: 1, sky: 0, goal: 10 };
  const $ = (id) => document.getElementById(id);
  const canvas = $("game"),
    ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- save choices (storage can be blocked on school devices) ---- */
  const KEY = "coding-start-v1";
  try {
    Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {});
  } catch (e) {
    /* ignore */
  }
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      /* ignore */
    }
  };
  const clampIdx = (k) => {
    if (!(state[k] >= 0 && state[k] < CHOICES[k].length)) state[k] = 0;
  };
  ["hero", "snack", "speed", "sky"].forEach(clampIdx);
  state.goal = Math.min(GOAL_MAX, Math.max(GOAL_MIN, Math.round(state.goal) || 10));

  /* ---- sound ---- */
  let audio = null,
    muted = false;
  const beep = (notes) => {
    if (muted) return;
    try {
      audio = audio || new AudioContext();
      notes.forEach((f, i) => {
        const o = audio.createOscillator(),
          g = audio.createGain(),
          t = audio.currentTime + i * 0.09;
        o.type = "square";
        o.frequency.value = f;
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + 0.13);
      });
    } catch (e) {
      /* no audio */
    }
  };

  /* ---- the code panel: every pick rewrites a line ---- */
  const codeEl = $("code");
  const lines = () => [
    ["hero", `hero = "${CHOICES.hero[state.hero][0]}"`],
    ["snack", `snack = "${CHOICES.snack[state.snack][0]}"`],
    ["speed", `speed = ${CHOICES.speed[state.speed][2]}`],
    ["sky", `sky = "${CHOICES.sky[state.sky][1]}"`],
    ["goal", `goal = ${state.goal}`],
  ];
  function renderCode(flashKey) {
    codeEl.textContent = "";
    for (const [key, text] of lines()) {
      const row = document.createElement("div");
      const span = document.createElement("span");
      span.textContent = text;
      if (key === flashKey && !reduced) span.className = "flash";
      row.append(span);
      codeEl.append(row);
    }
    const run = document.createElement("div");
    run.textContent = "playGame()";
    codeEl.append(run);
  }

  /* ---- pickers ---- */
  function buildPicker(key) {
    const box = document.querySelector(`fieldset[data-key="${key}"] .opts`);
    CHOICES[key].forEach((c, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.setAttribute("role", "radio");
      b.append(c[0]);
      const label = document.createElement("small");
      label.textContent = c[1];
      b.append(label);
      b.addEventListener("click", () => choose(key, i));
      box.append(b);
    });
  }
  function syncPickers() {
    for (const key of Object.keys(CHOICES)) {
      document
        .querySelectorAll(`fieldset[data-key="${key}"] .opt`)
        .forEach((b, i) => b.setAttribute("aria-checked", String(state[key] === i)));
    }
    $("goal-out").textContent = state.goal;
    $("score").textContent = `${game.score} / ${state.goal}`;
  }
  function choose(key, i) {
    state[key] = i;
    save();
    syncPickers();
    renderCode(key);
    if (key === "snack" || key === "hero") beep([660]);
    resetGame();
    draw();
  }
  function setGoal(n) {
    state.goal = Math.min(GOAL_MAX, Math.max(GOAL_MIN, n));
    save();
    syncPickers();
    renderCode("goal");
    resetGame();
    draw();
  }

  /* ---- game ---- */
  const game = {
    running: false,
    score: 0,
    x: W / 2,
    drops: [],
    dir: 0,
    spawn: 0,
    raf: 0,
    last: 0,
    won: false,
  };
  function resetGame() {
    cancelAnimationFrame(game.raf);
    Object.assign(game, {
      running: false,
      score: 0,
      x: W / 2,
      drops: [],
      dir: 0,
      spawn: 0,
      won: false,
    });
    $("score").textContent = `0 / ${state.goal}`;
  }
  /* Pure step: returns the new score after moving drops by dt seconds. Exposed for tests. */
  function step(g, dt, rand = Math.random) {
    g.x = Math.min(
      W - HERO / 2,
      Math.max(HERO / 2, g.x + g.dir * CHOICES.speed[state.speed][2] * 60 * dt),
    );
    g.spawn -= dt;
    if (g.spawn <= 0) {
      g.drops.push({ x: ITEM / 2 + rand() * (W - ITEM), y: -ITEM, v: 90 + rand() * 60 });
      g.spawn = 0.7 + rand() * 0.5;
    }
    const heroTop = H - HERO - 6;
    g.drops = g.drops.filter((d) => {
      d.y += d.v * dt;
      if (d.y + ITEM / 2 >= heroTop && Math.abs(d.x - g.x) < (HERO + ITEM) / 2.2 && d.y < H) {
        g.score += 1;
        g.caught = (g.caught || 0) + 1;
        g.lastCatch = { x: d.x, y: d.y };
        return false;
      }
      return d.y < H + ITEM; /* missed ones just fall away, no penalty */
    });
    return g.score;
  }
  const bursts = [];
  function draw() {
    const [top, bottom] = CHOICES.sky[state.sky][2];
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, top);
    bg.addColorStop(1, bottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#0f8a68";
    ctx.fillRect(0, H - 8, W, 8);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `${ITEM}px sans-serif`;
    for (const d of game.drops) ctx.fillText(CHOICES.snack[state.snack][0], d.x, d.y);
    ctx.font = `${HERO}px sans-serif`;
    ctx.fillText(CHOICES.hero[state.hero][0], game.x, H - HERO / 2 - 8);
    for (const b of bursts) {
      ctx.globalAlpha = Math.max(0, b.life);
      ctx.fillStyle = b.c;
      ctx.fillRect(b.x, b.y, 6, 6);
    }
    ctx.globalAlpha = 1;
  }
  const COLORS = ["#f2c15b", "#e8604c", "#5ad1c4", "#4cc9ff", "#ffffff", "#7fe08a"];
  function burst(x, y, n) {
    if (reduced) return;
    for (let i = 0; i < n; i++)
      bursts.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 280,
        vy: -Math.random() * 260,
        life: 1,
        c: COLORS[i % COLORS.length],
      });
  }
  function stepBursts(dt) {
    for (const b of bursts) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 600 * dt;
      b.life -= dt * 1.2;
    }
    for (let i = bursts.length - 1; i >= 0; i--) if (bursts[i].life <= 0) bursts.splice(i, 1);
  }

  const overlay = $("overlay");
  function loop(t) {
    const dt = Math.min(0.05, (t - game.last) / 1000 || 0.016);
    game.last = t;
    const before = game.score;
    step(game, dt);
    stepBursts(dt);
    if (game.score > before) {
      burst(game.lastCatch.x, game.lastCatch.y, 14);
      beep([784]);
      $("score").textContent = `${game.score} / ${state.goal}`;
      $("live").textContent = `${game.score} of ${state.goal}`;
    }
    draw();
    if (game.score >= state.goal) return win();
    game.raf = requestAnimationFrame(loop);
  }
  function win() {
    game.running = false;
    game.won = true;
    beep([523, 659, 784, 1047]);
    for (let i = 0; i < 6; i++) setTimeout(() => burst(Math.random() * W, H / 2, 20), i * 120);
    let n = 0;
    const tail = () => {
      stepBursts(0.03);
      draw();
      if (bursts.length && n++ < 120) requestAnimationFrame(tail);
    };
    tail();
    $("msg").textContent = `YOU WIN! ${CHOICES.hero[state.hero][0]}🎉`;
    $("play").textContent = "▶ PLAY AGAIN";
    overlay.hidden = false;
    $("more-link").hidden = false;
    $("live").textContent = "You win! Change a pick above to remix your game.";
  }
  function start() {
    resetGame();
    overlay.hidden = true;
    game.running = true;
    game.last = performance.now();
    game.raf = requestAnimationFrame(loop);
    canvas.focus?.();
  }

  /* ---- controls: keys, drag, on-screen arrows ---- */
  const keys = { left: false, right: false };
  const setDir = () => {
    game.dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  };
  addEventListener("keydown", (e) => {
    if (e.target.closest?.("button") && (e.key === " " || e.key === "Enter")) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      keys.left = true;
      setDir();
      e.preventDefault();
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      keys.right = true;
      setDir();
      e.preventDefault();
    }
  });
  addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
    setDir();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!game.running) return;
    const r = canvas.getBoundingClientRect();
    game.x = Math.min(W - HERO / 2, Math.max(HERO / 2, ((e.clientX - r.left) / r.width) * W));
  });
  canvas.addEventListener("pointerdown", (e) =>
    canvas.dispatchEvent(new PointerEvent("pointermove", e)),
  );
  document.querySelectorAll(".touch button").forEach((b) => {
    const d = Number(b.dataset.dir);
    const on = (e) => {
      e.preventDefault();
      game.dir = d;
    };
    const off = () => {
      game.dir = 0;
    };
    b.addEventListener("pointerdown", on);
    b.addEventListener("pointerup", off);
    b.addEventListener("pointerleave", off);
  });

  $("play").addEventListener("click", start);
  $("less").addEventListener("click", () => setGoal(state.goal - 1));
  $("more").addEventListener("click", () => setGoal(state.goal + 1));
  $("mute").addEventListener("click", (e) => {
    muted = !muted;
    e.currentTarget.setAttribute("aria-pressed", String(muted));
    e.currentTarget.textContent = muted ? "🔇 Sound off" : "🔊 Sound";
  });
  $("surprise").addEventListener("click", () => {
    const r = (n) => Math.floor(Math.random() * n);
    Object.assign(state, { hero: r(5), snack: r(5), speed: r(3), sky: r(4), goal: 6 + r(10) });
    save();
    syncPickers();
    renderCode();
    resetGame();
    draw();
    beep([523, 659]);
  });

  /* ---- boot ---- */
  Object.keys(CHOICES).forEach(buildPicker);
  syncPickers();
  renderCode();
  draw();
  window.CodingStart = { state, game, step, CHOICES, start, resetGame }; /* test hook */
})();
