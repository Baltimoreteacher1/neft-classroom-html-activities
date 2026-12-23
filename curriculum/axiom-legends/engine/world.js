import { BIOMES, COLORS } from "./biomes.js";

const GROUND = 300;

export function createWorld(canvas) {
  const ctx = canvas.getContext("2d");
  const keys = new Set();
  const input = { x: 0, jump: false };
  const player = {
    x: 80,
    y: GROUND - 46,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    coyote: 0,
    buffer: 0,
  };
  let platforms = [];
  let relic = { x: 420, y: 150, got: false };
  let door = { x: 1500, y: GROUND - 78 };
  let mission = null;
  let bins = null;
  let character = { body: 0, color: 0 };
  let phase = "explore";
  let payoff = 0;
  let ok = true;
  let low = false;
  let reduce = false;
  let assist = false;
  let t = 0;
  let last = 0;
  let raf = 0;
  let running = true;
  const onKey = (event) => {
    if (event.repeat) return;
    if (
      ["ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyA", "KeyD", "KeyW"].includes(event.code)
    ) {
      keys.add(event.code);
      if (event.code === "Space") event.preventDefault();
    }
  };
  const offKey = (event) => keys.delete(event.code);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", offKey);

  function layout() {
    const biome = BIOMES[mission?.biome] || BIOMES.archive;
    platforms = [
      { x: 0, y: GROUND, w: 1900, h: 40 },
      { x: 260, y: 240, w: 140, h: 16 },
      { x: 470, y: 190, w: 120, h: 16 },
      { x: 700, y: 230, w: 160, h: 16 },
      { x: 980, y: 180, w: 130, h: 16 },
      { x: 1200, y: 230, w: 150, h: 16 },
    ];
    relic = { x: 1010, y: 140, got: relic.got };
    door = { x: 1560, y: GROUND - 78 };
    return biome;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(low ? 1 : window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(320, Math.floor(rect.width * dpr));
    canvas.height = Math.max(180, Math.floor(rect.height * dpr));
  }

  function readPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let x = 0;
    let jump = false;
    for (const pad of pads) {
      if (!pad) continue;
      if (Math.abs(pad.axes[0] || 0) > 0.3) x += pad.axes[0];
      if (pad.buttons[0]?.pressed) jump = true;
    }
    return { x, jump };
  }

  function axis() {
    let x = input.x;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) x -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) x += 1;
    x += readPad().x;
    return Math.max(-1, Math.min(1, x));
  }

  function wantsJump() {
    return (
      input.jump || readPad().jump || keys.has("Space") || keys.has("ArrowUp") || keys.has("KeyW")
    );
  }

  function step(dt) {
    if (phase === "payoff" || phase === "fail") {
      payoff = Math.min(1, payoff + dt / (reduce ? 1.2 : 3.4));
      return;
    }
    if (phase !== "explore" || assist) return;
    const move = axis();
    const speed = mission?.engine === "galactic" ? 240 : 280;
    player.vx = move * speed;
    if (move) player.facing = move > 0 ? 1 : -1;
    const gravity = mission?.engine === "galactic" ? 700 : 1700;
    const jumpV = mission?.engine === "galactic" ? 280 : 620;
    player.vy += gravity * dt;
    if (wantsJump() && !player.jumpHeld) player.buffer = 0.12;
    else player.buffer = Math.max(0, player.buffer - dt);
    player.jumpHeld = wantsJump();
    if (player.onGround) player.coyote = 0.1;
    else player.coyote = Math.max(0, player.coyote - dt);
    if (player.buffer > 0 && player.coyote > 0) {
      player.vy = mission?.engine === "galactic" && wantsJump() ? -jumpV : -jumpV;
      player.buffer = 0;
      player.coyote = 0;
      player.onGround = false;
    }
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.onGround = false;
    for (const plat of platforms) {
      const feet = player.y + 46;
      const prev = feet - player.vy * dt;
      if (
        player.vy >= 0 &&
        prev <= plat.y &&
        feet >= plat.y &&
        player.x + 16 > plat.x &&
        player.x < plat.x + plat.w
      ) {
        player.y = plat.y - 46;
        player.vy = 0;
        player.onGround = true;
      }
    }
    if (player.y > GROUND - 46) {
      player.y = GROUND - 46;
      player.vy = 0;
      player.onGround = true;
    }
    player.x = Math.max(20, Math.min(1700, player.x));
    if (!relic.got && Math.hypot(player.x - relic.x, player.y - relic.y) < 36) relic.got = true;
    if (mission?.engine === "shadow" && !assist && !reduce) {
      const beam = 400 + Math.sin(t * 0.8) * 220;
      if (Math.abs(player.x - beam) < 36 && player.y > 180) player.x = Math.max(20, beam - 80);
    }
  }

  function cameraX() {
    const view = canvas.width / (canvas.width / canvas.getBoundingClientRect().width || 1);
    const scale = canvas.width / Math.max(canvas.getBoundingClientRect().width, 1);
    const viewW = canvas.width / scale;
    return Math.max(0, Math.min(1900 - viewW, player.x - viewW * 0.4));
  }

  function draw() {
    const biome = BIOMES[mission?.biome] || BIOMES.archive;
    const w = canvas.width;
    const h = canvas.height;
    const scale = w / Math.max(canvas.getBoundingClientRect().width, 1);
    const cam = cameraX() * scale;
    ctx.clearRect(0, 0, w, h);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, biome.sky0);
    sky.addColorStop(1, biome.sky1);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-cameraX(), 0);
    drawRidges(ctx, biome, t);
    if (mission?.engine === "titan") drawTitan(ctx, 980, GROUND, phase === "payoff" && ok, t);
    if (mission?.engine === "race") drawTrack(ctx, t, phase === "payoff", ok);
    if (mission?.engine === "sports") drawCourt(ctx);
    for (const plat of platforms) {
      ctx.fillStyle = biome.ground;
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
      ctx.fillStyle = biome.accent;
      ctx.fillRect(plat.x, plat.y, plat.w, 4);
    }
    if (!relic.got) {
      ctx.fillStyle = biome.accent;
      ctx.beginPath();
      ctx.arc(relic.x, relic.y + Math.sin(t * 3) * 4, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = biome.accent;
    ctx.fillRect(door.x, door.y, 28, 78);
    ctx.fillStyle = "#f7f4ef";
    ctx.fillRect(door.x + 18, door.y + 36, 5, 5);
    drawHero(ctx, player.x, player.y, t, character, player.facing, !player.onGround);
    if (mission?.engine === "shadow" && !assist && !reduce) drawPatrol(ctx, t);
    if (phase === "payoff") drawPayoff(ctx, mission?.engine, ok, payoff, biome);
    ctx.restore();
    if (bins && phase === "idle") drawBins(ctx, bins, h, scale);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    t += reduce ? dt * 0.2 : dt;
    step(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }

  resize();
  raf = requestAnimationFrame(frame);
  const onResize = () => resize();
  window.addEventListener("resize", onResize);

  return {
    setMission(next, nextCharacter, settings) {
      mission = next;
      character = nextCharacter || character;
      low = Boolean(settings?.low);
      reduce = Boolean(settings?.reduce);
      assist = Boolean(settings?.assist);
      layout();
      resize();
    },
    setPhase(next, success = true) {
      phase = next;
      ok = success;
      payoff = 0;
      if (next === "explore" && assist) player.x = door.x - 40;
    },
    setScene(scene) {
      bins = scene?.bins || null;
      // The bars exist only on the canvas, so a screen reader needs the same readings in words.
      if (bins) {
        canvas.removeAttribute("aria-hidden");
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `Histogram. ${bins.map((b) => `${b.label}: ${b.freq}`).join("; ")}`);
      } else {
        canvas.removeAttribute("role");
        canvas.removeAttribute("aria-label");
        canvas.setAttribute("aria-hidden", "true");
      }
    },
    nearDoor() {
      return assist || player.x > door.x - 50;
    },
    tookRelic() {
      return relic.got;
    },
    setStick(x, jump) {
      input.x = x;
      input.jump = jump;
    },
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", offKey);
      window.removeEventListener("resize", onResize);
    },
  };
}

function drawRidges(ctx, biome, t) {
  ctx.fillStyle = biome.ridge;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.moveTo(0, 220);
  for (let x = 0; x <= 1900; x += 80) ctx.lineTo(x, 180 + Math.sin(x * 0.01 + t) * 18);
  ctx.lineTo(1900, 360);
  ctx.lineTo(0, 360);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawHero(ctx, x, y, t, character, facing, air) {
  const color = COLORS[character.color % COLORS.length];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  const step = air ? 0 : Math.sin(t * 12) * 5;
  ctx.fillStyle = "#1c242c";
  ctx.fillRect(-8, 28, 6, 16 + step);
  ctx.fillRect(2, 28, 6, 16 - step);
  ctx.fillStyle = color;
  ctx.fillRect(-12, 8, 24, 24);
  ctx.fillStyle = "#f4f1de";
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1c242c";
  ctx.fillRect(2, -3, 3, 3);
  if (character.body === 1) ctx.fillRect(-16, 10, 6, 8);
  if (character.body === 2) ctx.fillRect(-4, -16, 8, 6);
  if (character.body === 3) ctx.fillRect(8, 12, 10, 6);
  ctx.restore();
}

function drawTitan(ctx, x, y, quiet, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = quiet ? "#5d6b74" : "#8d99a3";
  ctx.fillRect(-70, -150, 140, 110);
  ctx.fillRect(-90, -50, 40, 50);
  ctx.fillRect(50, -50, 40, 50);
  ctx.fillStyle = quiet ? "#2f6f5e" : "#e07a3d";
  ctx.globalAlpha = quiet ? 0.4 : 0.9;
  ctx.beginPath();
  ctx.arc(-25, -110, 8, 0, Math.PI * 2);
  ctx.arc(25, -110, 8, 0, Math.PI * 2);
  ctx.fill();
  if (!quiet) {
    ctx.strokeStyle = "#e07a3d";
    ctx.lineWidth = 3;
    ctx.strokeRect(-80 + Math.sin(t * 2) * 10, -170, 40, 16);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawTrack(ctx, t, racing, ok) {
  ctx.fillStyle = "#1c242c";
  ctx.fillRect(80, 70, 1500, 36);
  ctx.strokeStyle = "#f2c14e";
  ctx.setLineDash([16, 12]);
  ctx.strokeRect(80, 70, 1500, 36);
  ctx.setLineDash([]);
  const progress = racing ? (ok ? t * 0.15 : t * 0.05) % 1 : 0.08;
  ctx.fillStyle = COLORS[0];
  ctx.fillRect(90 + progress * 1400, 76, 28, 24);
  ctx.fillStyle = "#d7e2ed";
  ctx.fillRect(90 + ((progress + 0.15) % 1) * 1400, 76, 28, 24);
}

function drawCourt(ctx) {
  ctx.strokeStyle = "#f4f1de";
  ctx.lineWidth = 2;
  ctx.strokeRect(200, 40, 900, 120);
  ctx.beginPath();
  ctx.arc(650, 100, 30, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPatrol(ctx, t) {
  const x = 400 + Math.sin(t * 0.8) * 220;
  ctx.fillStyle = "rgba(125, 206, 160, 0.28)";
  ctx.beginPath();
  ctx.moveTo(x, 40);
  ctx.lineTo(x - 50, GROUND);
  ctx.lineTo(x + 50, GROUND);
  ctx.fill();
}

function drawPayoff(ctx, engine, ok, payoff, biome) {
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = ok ? biome.accent : "#8d99a3";
  ctx.fillRect(200, 24, 40 + payoff * 500, 10);
  ctx.globalAlpha = 1;
}

/** Histogram in CSS pixels. The count axis labels every whole number, so a bar can be read exactly. */
export function drawBins(ctx, bins, h, scale = 1) {
  const max = Math.max(...bins.map((bin) => bin.freq), 1);
  const height = h / scale;
  const unit = Math.min(18, Math.floor((height * 0.55) / max));
  const base = height - 28;
  const left = 44;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(11, 27, 46, 0.86)";
  ctx.fillRect(12, base - max * unit - 14, left + bins.length * 70, max * unit + 38);
  ctx.font = "11px sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let n = 0; n <= max; n++) {
    ctx.fillStyle = "rgba(247, 244, 239, 0.4)";
    ctx.fillRect(left, base - n * unit, bins.length * 70 - 8, 1);
    ctx.fillStyle = "#f7f4ef";
    ctx.fillText(String(n), left - 8, base - n * unit);
  }
  ctx.font = "12px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  bins.forEach((bin, i) => {
    ctx.fillStyle = i % 2 ? "#2f9e84" : "#e07a3d";
    ctx.fillRect(left + 8 + i * 70, base - bin.freq * unit, 48, bin.freq * unit);
    ctx.fillStyle = "#f7f4ef";
    ctx.fillText(bin.label, left + 8 + i * 70, height - 12);
  });
  ctx.restore();
}
