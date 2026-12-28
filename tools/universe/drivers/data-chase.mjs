// Browser driver for The Data Chase: level 1 "The Tip" through the real interface.
// Wren walks by real ticks; every interview is a real Use; every desk is worked with
// real clicks. One card is stamped wrongly first and one slip is dropped in the wrong
// column first: each must miss, deal new numbers, and then be solved.

export const MOVE = `(tx, ty) => {
  const g = window.__universe;
  for (let i = 0; i < 3000 && g.mode === "play"; i++) {
    const p = g.world.p;
    const cx = p.x + p.w / 2;
    const feet = p.y + p.h;
    if (Math.abs(cx - tx) < 10 && p.ground && Math.abs(feet - ty) < 4) return true;
    let m = cx < tx - 8 ? 2 : cx > tx + 8 ? 1 : 0;
    if (ty < feet - 4 && Math.abs(cx - tx) < 110 && p.ground) m |= 16;
    if (!p.ground && ty < feet - 4) m |= 16;
    if (ty > feet + 4 && p.ground) m |= 8;
    g.stepFrames(1, m);
  }
  return false;
}`;

const QUESTIONS_MANY = ["class", "sleep", "pets", "shoes", "reading", "heights", "waits"];

/** Helpers over a page: walk, interview, open a desk, and work the objects on it. */
export function hands({ host, u, fail }) {
  const desk = () => host.locator(".desk");
  const press = (id) => desk().locator(`[data-id="${id}"]`).click();
  const world = () => u(() => window.__universe.world);
  return {
    press,
    world,
    async walk(x, y = 520) {
      await u(`window.wrenTo = ${MOVE}; 0`);
      if (!(await u(`window.wrenTo(${x}, ${y})`))) fail(`Wren could not reach ${x},${y}`);
    },
    async open(i) {
      const d = await u(`window.__universe.world.desks[${i}]`);
      await this.walk(d.x);
      await u(() => window.__universe.tryInteract());
      if (!(await u(() => !!window.__universe.bench))) fail(`desk ${i} did not open`);
    },
    async interview() {
      for (let n = 0; n < 60; n++) {
        const s = await u(() => {
          const g = window.__universe;
          const t = g.world.sources.find((x) => !x.got);
          return t && { x: t.x + Math.round(Math.sin((g.world.tick + t.phase) / 90) * 28), y: t.y };
        });
        if (!s) return;
        await this.walk(s.x, s.y);
        if (
          (await u(() => window.__universe.interactable(window.__universe.world)?.type)) === "ask"
        )
          await u(() => window.__universe.tryInteract());
      }
      fail("could not interview every source");
    },
    /** Type a value into a dial or slide a post to it, with the keyboard. */
    async set(id, v) {
      const node = desk().locator(`[data-id="${id}"]`);
      await node.focus();
      for (const c of String(v)) await node.press(c);
    },
    async act() {
      await press("act");
    },
    async stamp(piles) {
      for (const [i, pile] of piles.entries())
        for (let k = 0; k < (pile ? 1 : 2); k++) await press(`card${i}`);
    },
    async columns(data, width, spoil = -1) {
      await press(`w${width}`);
      const start = Math.floor(Math.min(...data) / width) * width;
      const bins = Math.floor((Math.max(...data) - start) / width) + 1;
      for (const [i, v] of data.entries()) {
        await press(`slip${i}`);
        const right = Math.floor((v - start) / width);
        await press(`bin${i === spoil ? (right + 1) % bins : right}`);
      }
    },
    answers: (ids) => ids.map((id) => (QUESTIONS_MANY.includes(id) ? 1 : 0)),
  };
}

export async function drive(ctx) {
  const { u, fail, axe } = ctx;
  const h = hands(ctx);
  const done = (i) => u(`window.__universe.world.desks[${i}].done`);

  await h.open(0);
  let cards = (await h.world()).data.cards;
  const wrong = h.answers(cards);
  wrong[0] ^= 1;
  await h.stamp(wrong);
  await h.act();
  if (await done(0)) fail("a wrongly stamped card was accepted");
  await h.act(); // new numbers
  const next = (await h.world()).data.cards;
  if (next.join() === cards.join()) fail("the same cards came back after a miss");
  cards = next;
  await h.stamp(h.answers(cards));
  await h.act();
  if (!(await done(0))) return fail("the rightly stamped cards were not accepted");
  await h.act(); // back to the street
  if ((await h.world()).sources.length !== 10) return fail("the street did not fill");
  await h.interview();

  await h.open(1);
  let data = (await h.world()).data.class;
  await h.columns(data, 5, 0);
  await axe("type case");
  await h.act();
  if (await done(1)) fail("a slip in the wrong column was accepted");
  await h.act();
  const fresh = (await h.world()).data.class;
  if (fresh.join() === data.join()) fail("the same commutes came back after a miss");
  data = fresh;
  await h.columns(data, 5);
  await h.act();
  if (!(await done(1))) return fail("the right columns were not accepted");
  await h.act(); // back to the street: the story is filed
  await u(() => window.__universe.stepFrames(10, 0));
}
