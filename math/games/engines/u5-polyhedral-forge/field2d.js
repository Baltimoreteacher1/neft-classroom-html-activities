// The flat play field, drawn only when WebGL is not available, so the run stays playable.
import { H, W } from "../core/engine.js";
import { CRYSTAL_Y, CRYSTALS, FLOOR, HERO_H, HERO_W, PLATFORMS } from "./layout.js";

const CREATURE_COLORS = ["#8ee8dc", "#ffb45c", "#f2a07b", "#93b8ff"];

function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCreature(ctx, g) {
  const x = g.enemyX;
  const y = FLOOR - 52 + Math.sin(g.enemyPhase * 3) * 5;
  const kind = g.question.kind;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = CREATURE_COLORS[g.mode];
  if (kind === "bat") {
    ctx.beginPath();
    ctx.moveTo(-24, 4);
    ctx.lineTo(-66, -26);
    ctx.lineTo(-48, 20);
    ctx.lineTo(-18, 22);
    ctx.moveTo(24, 4);
    ctx.lineTo(66, -26);
    ctx.lineTo(48, 20);
    ctx.lineTo(18, 22);
    ctx.fill();
  }
  if (kind === "slime") {
    ctx.beginPath();
    ctx.ellipse(0, -13, 35, 29, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(35, 4);
    ctx.quadraticCurveTo(0, 28, -35, 4);
    ctx.closePath();
    ctx.fill();
  } else {
    rounded(ctx, -31, -42, 62, 58, 18);
    ctx.fill();
  }
  if (kind === "golem") {
    ctx.fillStyle = "#7688a8";
    rounded(ctx, -45, -16, 16, 35, 6);
    ctx.fill();
    rounded(ctx, 29, -16, 16, 35, 6);
    ctx.fill();
    ctx.fillStyle = "#ffcf73";
    ctx.fillRect(-5, -39, 10, 8);
  }
  ctx.fillStyle = "#18233b";
  ctx.beginPath();
  ctx.arc(-11, -20, 5, 0, Math.PI * 2);
  ctx.arc(11, -20, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#18233b";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -7, 9, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.fillStyle = "#fff1a3";
  ctx.beginPath();
  ctx.arc(-11, -21, 2, 0, Math.PI * 2);
  ctx.arc(11, -21, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** @param {CanvasRenderingContext2D} ctx @param {any} g the Forge Run game */
export function drawField(ctx, g) {
  ctx.save();
  if (g.shakeTimer > 0) ctx.translate(g.frameCount % 2 ? 3 : -3, 0);
  ctx.fillStyle = "#0c1530";
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = i % 3 === 0 ? "#52658e" : "#273859";
    ctx.fillRect(
      (i * 83 + g.totalSolved * 19) % W,
      ((i * 47) % 260) + 28,
      i % 4 === 0 ? 4 : 2,
      i % 4 === 0 ? 4 : 2,
    );
  }
  ctx.fillStyle = "#202b49";
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.lineTo(180, 235);
  ctx.lineTo(310, 362);
  ctx.lineTo(490, 220);
  ctx.lineTo(670, 360);
  ctx.lineTo(820, 242);
  ctx.lineTo(960, 350);
  ctx.lineTo(960, FLOOR);
  ctx.lineTo(0, FLOOR);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#e8a64c";
  ctx.lineWidth = 8;
  rounded(ctx, 737, 200, 122, 264, 24);
  ctx.stroke();
  ctx.fillStyle = "#2c3f4d";
  rounded(ctx, 757, 236, 82, 224, 18);
  ctx.fill();
  ctx.fillStyle = "#ffcc74";
  ctx.font = "700 17px system-ui";
  ctx.textAlign = "center";
  ctx.fillText(g.gateText, 798, 190);

  ctx.fillStyle = "#324563";
  ctx.strokeStyle = "#6d82a9";
  ctx.lineWidth = 3;
  for (const [x, y, w] of PLATFORMS) {
    rounded(ctx, x, y, w, 22, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#66d5c4";
    ctx.fillRect(x + 12, y + 4, w - 24, 4);
    ctx.fillStyle = "#324563";
  }
  ctx.fillStyle = "#293a58";
  ctx.fillRect(0, FLOOR, W, H - FLOOR);
  ctx.fillStyle = "#64d7bf";
  ctx.fillRect(0, FLOOR, W, 7);

  for (let i = 0; i < CRYSTALS.length; i++) {
    if (g.gemTaken[i]) continue;
    const y = CRYSTAL_Y[i] + Math.sin(g.frameCount * 0.06 + i) * 4;
    ctx.fillStyle = i % 2 ? "#7ce2d5" : "#ffe58a";
    ctx.beginPath();
    ctx.moveTo(CRYSTALS[i], y - 13);
    ctx.lineTo(CRYSTALS[i] + 10, y);
    ctx.lineTo(CRYSTALS[i], y + 13);
    ctx.lineTo(CRYSTALS[i] - 10, y);
    ctx.closePath();
    ctx.fill();
  }

  if (g.fireballActive) {
    ctx.fillStyle = "#ff8155";
    ctx.beginPath();
    ctx.arc(g.fireballX, g.fireballY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff0a3";
    ctx.beginPath();
    ctx.arc(g.fireballX - 3, g.fireballY, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCreature(ctx, g);
  ctx.fillStyle = "#e8eefc";
  rounded(ctx, g.heroX, g.heroY + 10, HERO_W, HERO_H - 10, 9);
  ctx.fill();
  ctx.fillStyle = "#36b9ad";
  rounded(ctx, g.heroX + 3, g.heroY + 22, HERO_W - 6, HERO_H - 17, 7);
  ctx.fill();
  ctx.fillStyle = "#17203a";
  ctx.fillRect(g.heroX + 8, g.heroY + 19, 5, 5);
  ctx.fillRect(g.heroX + 22, g.heroY + 19, 5, 5);
  ctx.fillStyle = "#ffc963";
  rounded(ctx, g.heroX + 9, g.heroY, 16, 15, 5);
  ctx.fill();
  ctx.fillStyle = "#24324f";
  ctx.fillRect(g.heroX + 12, g.heroY + 6, 3, 3);
  ctx.fillRect(g.heroX + 19, g.heroY + 6, 3, 3);

  if (g.boltTimer > 0) {
    for (const [color, width] of [
      ["#fff0a3", 8],
      ["#6cf5dd", 3],
    ]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(g.heroX + HERO_W, g.heroY + 25);
      ctx.lineTo(g.enemyX - 25, FLOOR - 56);
      ctx.stroke();
    }
  }
  g.particles.render(ctx);
  ctx.restore();
}
