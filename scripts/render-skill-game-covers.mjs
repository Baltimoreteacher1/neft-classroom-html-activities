// Draws the Skill Quest tile picture for each unit from the game's own art:
//   node scripts/render-skill-game-covers.mjs            (writes assets/math-studio/covers/skill-u<unit>.webp)
// Run it again when a world, craft or rival in assets/math-studio/skill-game/ changes.

import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = join(import.meta.dirname, "..");
const UNITS = [2, 3, 4, 5, 6, 7, 8, 9];
const TYPES = { ".mjs": "text/javascript", ".js": "text/javascript", ".css": "text/css" };

const server = createServer(async (req, res) => {
  const path = normalize(new URL(req.url, "http://x").pathname);
  if (path === "/") return res.end("<!doctype html><title>covers</title>");
  try {
    const body = await readFile(join(ROOT, path));
    res.setHeader("content-type", TYPES[extname(path)] || "application/octet-stream");
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  for (const unit of UNITS) {
    const url = await page.evaluate(async (u) => {
      const at = (f) => import(`/assets/math-studio/skill-game/${f}.mjs`);
      const [{ worldFor }, { layer, light }, { rng }, { pen }, { createScenery }] =
        await Promise.all(["worlds", "stage", "run", "land", "scenery"].map(at));
      const [{ drawCraft }, { createRival }] = await Promise.all(["craft", "rival"].map(at));
      const W = worldFor(u);
      const [w, h] = [800, 350];
      const still = { w, h, t: 1.2, calm: true, lite: false, scale: 1, rand: rng(3), bit() {} };
      const land = createScenery(still, W);
      const view = { horizon: 0.6, x: 0, speed: 0, dt: 0.016, sides: 0.4, front: false };
      const picture = layer(w, h, 1, (g) => {
        land.draw(g, view);
        for (const [x, y, r] of [
          [420, 128, 58],
          [90, 108, 34],
        ]) {
          light(g, W.ring[0], x, y, r * 2, 0.6);
          for (const [color, line] of [
            [W.ring[1], r * 0.28],
            [W.ring[0], r * 0.18],
          ]) {
            pen(g, color, line);
            g.arc(x, y, r, 0, 7);
            g.stroke();
          }
        }
        drawCraft(g, W.craft, {
          x: 262,
          y: 214,
          size: 118,
          bank: 0.5,
          t: 1,
          boost: 0.8,
          calm: true,
        });
        const rival = createRival(still, W.rival);
        rival.mood = "sly";
        rival.draw(g, { x: 625, y: 338, size: 280, look: [-0.8, 0.2], power: 1, dt: 1 });
        land.drawFront(g, view);
      });
      const out = document.createElement("canvas");
      [out.width, out.height] = [w, h];
      out.getContext("2d").drawImage(picture, 0, 0, w, h);
      return out.toDataURL("image/png");
    }, unit);
    const file = join(ROOT, `assets/math-studio/covers/skill-u${unit}.webp`);
    const { size } = await sharp(Buffer.from(url.split(",")[1], "base64"))
      .webp({ quality: 78 })
      .toFile(file);
    console.log(`skill-u${unit}.webp ${Math.round(size / 1024)} KB`);
  }
} finally {
  await browser.close();
  server.close();
}
