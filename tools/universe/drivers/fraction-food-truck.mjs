// Browser driver for Fraction Food Truck: level 1 "Soup Station" through the
// real interface. Walking is real ticks; every number is typed into a blank box.
// The measuring board is shut before a miss. The first order is served with one bowl too
// many, so it is lost: the next customers bring new numbers, and two right orders in a
// row close it. Every later answer is worked out from the order that is on the ticket.

import { PNG } from "pngjs";
import { text } from "../../../math/games/universe/games/fraction-food-truck/math.js";
import { ASKS, answers } from "../../../math/games/universe/games/fraction-food-truck/orders.js";
import { hasForbiddenPixels } from "../../validate-no-purple.mjs";

const WALK = `(tx) => {
  const g = window.__universe;
  for (let i = 0; i < 1500 && g.mode === "play"; i++) {
    const cx = g.world.p.x + g.world.p.w / 2;
    if (Math.abs(cx - tx) < 8 && Math.abs(g.world.p.vx) < 0.3) return true;
    g.stepFrames(1, cx < tx ? 2 : 1);
    if (Math.abs(cx - tx) < 30) g.stepFrames(4, 0);
  }
  return false;
}`;

export async function drive({ page, host, u, fail, axe }) {
  // The palette rule on what is really on screen: blended light and shadow, not just the source.
  const noPurple = async (where) => {
    await page.waitForTimeout(400);
    if (hasForbiddenPixels(PNG.sync.read(await page.screenshot()).data))
      fail(`violet or purple on screen: ${where}`);
  };
  await u(`window.walkTo = ${WALK}`);
  const settle = () =>
    u(() => {
      const g = window.__universe;
      for (let i = 0; i < 900 && g.world.serving; i++) g.stepFrames(1, 0);
    });
  const open = async () => {
    // Ori may ask for an explanation a few seconds after a good order: decline it as a student can.
    const later = host.getByRole("button", { name: "Not now" });
    if (await later.isVisible()) await later.click();
    // After a good order the next one opens by itself for a cook who stayed at the station.
    if ((await u(() => window.__universe.mode)) !== "panel") {
      await u("window.walkTo(640)");
      await u(() => window.__universe.mode === "play" && window.__universe.tryInteract());
    }
    if ((await u(() => window.__universe.mode)) !== "panel") {
      fail("the serving station did not open");
      return false;
    }
    return true;
  };
  const order = () => u(() => window.__universe.world.orders[window.__universe.world.current]);
  const serve = async (make = (o) => answers(o)[0]) => {
    if (!(await open())) return;
    const o = await order();
    const answer = make(o);
    const boxes = host.locator("#panel .entry input");
    for (const [i, [key]] of ASKS[o.kind].entries()) {
      if ((await boxes.nth(i).inputValue()) !== "") fail("a number was already filled in");
      await boxes.nth(i).fill(text(answer[key]));
    }
    await host.getByRole("button", { name: "Serve", exact: true }).click();
    await settle();
  };
  /** After a miss, on a phone: every key, Serve and the box in use can really be pressed. */
  const phone = async () => {
    const size = page.viewportSize();
    const touch = await u(() => {
      const g = window.__universe;
      const was = g.coarse;
      g.coarse = { matches: true, addEventListener() {}, removeEventListener() {} };
      window.__was = was;
      return was.matches;
    });
    for (const [width, height] of [
      [390, 844],
      [375, 667],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(200);
      if (!(await open())) break;
      await page.waitForTimeout(400);
      const hidden = await u(() => {
        const g = window.__universe;
        const panel = g.shadowRoot.getElementById("panel");
        const top = (e) => {
          const b = e.getBoundingClientRect();
          return [0.15, 0.5, 0.85].every((k) => {
            const h = g.shadowRoot.elementFromPoint(b.x + b.width / 2, b.y + b.height * k);
            return h && (h === e || e.contains(h));
          });
        };
        const all = [...panel.querySelectorAll(".numpad button, .stack > .primary, .entry input")];
        return all.length < 15
          ? ["no keypad"]
          : all.filter((e) => !top(e)).map((e) => e.textContent || e.name);
      });
      if (hidden.length)
        fail(`${width}x${height}: cannot be pressed after a miss: ${hidden.join(" ")}`);
      const five = host.locator("#panel .numpad button", { hasText: "5" });
      await five.click();
      if ((await host.locator("#panel .entry input").first().inputValue()) !== "5")
        fail("the 5 key did not type 5");
      await shut();
    }
    if (!touch) await u(() => (window.__universe.coarse = window.__was));
    await page.setViewportSize(size);
    await page.waitForTimeout(200);
  };
  const shut = () => u(() => window.__universe.mode === "panel" && window.__universe.closePanel());
  const at = () => u(() => [window.__universe.world.current, window.__universe.world.lost]);
  const is = async (current, lost, what) => {
    const [c, l] = await at();
    if (c !== current || l !== lost) fail(`${what}: order ${c + 1}, lost ${l}`);
  };

  await noPurple("the truck before the first order");
  await u("window.walkTo(360)");
  if (await u(() => window.__universe.interactable(window.__universe.world)))
    fail("the measuring board is open before any miss");
  // Leaving in the middle of a pour: "Back to checkpoint" and a reload come back to the same
  // pour, and starting over brings other numbers. Either way the wrong order is recorded.
  await open();
  const tried = await order();
  await host.locator("#panel .entry input").fill(String(answers(tried)[0].count.n + 1));
  await host.getByRole("button", { name: "Serve", exact: true }).click();
  const cut = await u(() => {
    const g = window.__universe;
    const misses = () => g.evidence.events.filter((e) => e.strand === "accuracy" && !e.ok).length;
    g.stepFrames(40, 0);
    const before = misses();
    g.startLevel(0, g.save.checkpoint);
    const back = !!g.world.serving;
    g.stepFrames(600, 0);
    g.startLevel(0);
    return { back, seen: misses() - before, now: JSON.stringify(g.world.orders[0]) };
  });
  if (!cut.back) fail("the checkpoint in the middle of a pour gave the order back");
  if (cut.seen !== 1)
    fail(`a wrong order left in the middle of its pour was recorded ${cut.seen} times`);
  if (cut.now === JSON.stringify(tried))
    fail("starting over in the middle of a pour gave the same order");

  await serve((o) => ({ count: { n: answers(o)[0].count.n + 1, d: 1 } }));
  const short = await u(() => window.__universe.world.last);
  const line = short.o.portion.n / short.o.portion.d;
  if (
    short.ok ||
    short.rest.n ||
    !short.got.every((g) => g.n / g.d < line && g.n === short.got[0].n)
  )
    fail("with one bowl too many, not every bowl was under its line");
  await is(0, 1, "after a miss");
  await noPurple("too many bowls");
  await serve();
  await is(0, 0, "one right order after a miss");
  // Opened by itself or not, the station is closed again to go to the measuring board.
  await shut();
  await u("window.walkTo(360)");
  await u(() => window.__universe.tryInteract());
  if ((await u(() => window.__universe.mode)) !== "panel")
    fail("the measuring board did not open after a miss");
  await host.getByRole("button", { name: "Show one serving" }).click();
  await axe("kitchen");
  await phone();
  await serve();
  await is(1, 0, "two right orders in a row");
  await noPurple("a good order");
  await serve();
  await is(2, 0, "the second order");
  // The reciprocal slip on the share order: multiplied where it should be divided.
  await serve((o) => ({ each: { n: o.total.n * o.plates, d: o.total.d } }));
  const tag = await u(
    () => window.__universe.evidence.events.filter((e) => e.misconception).at(-1)?.misconception,
  );
  if (tag !== "fraction-no-reciprocal") fail(`t × n for t ÷ n was tagged "${tag}"`);
  await noPurple("bowls under their lines");
  await serve();
  await serve();
  await is(3, 0, "the share order");
  await serve();
  if ((await at())[0] !== 4) return fail("the last order was not filled");
  // The last serve is seen before the level ends.
  if ((await u(() => window.__universe.mode)) !== "play") fail("the ending covered the last serve");
  await u(() => {
    const g = window.__universe;
    for (let i = 0; i < 400 && g.mode === "play"; i++) g.stepFrames(1, 0);
  });
}
