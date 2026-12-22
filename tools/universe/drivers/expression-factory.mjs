// Browser driver for Expression Factory: level 1 through the real interface. Boxes are
// dragged with a real mouse, the rest is packed with the big buttons, labels are typed.
// The first order is packed the wrong way round once on purpose.

/** a and b of any expression, found by trying two values of x. Never the game's own reader. */
export function linear(text) {
  const js = String(text)
    .replace(/−/g, "-")
    .replace(/\s/g, "")
    .replace(/(\d|\))(?=[x(])/g, "$1*");
  const f = new Function("x", `return ${js}`);
  const b = f(0);
  return { a: f(1) - b, b };
}
const line = (a, b) =>
  !a ? `${b}` : `${a === 1 ? "" : a}x${b ? ` ${b < 0 ? "-" : "+"} ${Math.abs(b)}` : ""}`;
const gcd = (a, b) => {
  let g = Math.min(a, b);
  while (a % g || b % g) g--;
  return g;
};
/** What an order in words asks for, from its own numbers. */
export function asked(r) {
  const { a, b, c, k } = r.v;
  return {
    plain: () => [a, b],
    oneMore: () => [1, b],
    twice: () => [2, b],
    more: () => [a, b],
    fewer: () => [a, -c],
    taste: () => [a, b],
    friends: () => [k, k * b],
    party: () => [k * a, b],
  }[r.words]();
}

/** One right answer to a round: the crate to pack and what to send. */
export function solve(r) {
  if (r.kind === "pack") {
    const [a, b] = asked(r);
    return {
      cart: { box: a, one: Math.max(0, b), cup: Math.max(0, -b) },
      send: { label: line(a, b) },
    };
  }
  if (r.kind === "eval") {
    const p = linear(r.load);
    return { send: { n: p.a * r.x + p.b } };
  }
  if (r.kind === "weigh") {
    const [p, q] = [linear(r.left), linear(r.right)];
    if (p.a === q.a && p.b === q.b)
      return { send: { claim: "same", a: p.a, b: p.b, l: null, r: null } };
    let x = 1;
    while (p.a * x + p.b === q.a * x + q.b) x++;
    return { x, send: { claim: "differ", a: null, b: null, l: p.a * x + p.b, r: q.a * x + q.b } };
  }
  if (r.kind === "twin") {
    const { a, b } = linear(r.left);
    if (r.form === "trays")
      return {
        cart: { tray: r.n, box: a / r.n, one: b / r.n },
        send: { label: `${r.n}(${line(a / r.n, b / r.n)})` },
      };
    return {
      cart: { box: a, one: b },
      send: { label: r.form === "first" ? `${b} + ${a === 1 ? "" : a}x` : line(a, b) },
    };
  }
  if (r.kind === "fill")
    return {
      cart: { box: r.k * r.a, one: r.k * r.b },
      send: { label: line(r.k * r.a, r.k * r.b) },
    };
  if (r.kind === "share") {
    const n = r.n || gcd(r.a, r.b);
    return {
      cart: { tray: n, box: r.a / n, one: r.b / n },
      send: { label: `${n}(${line(r.a / n, r.b / n)})` },
    };
  }
  const { a, b } = linear(r.load);
  return { send: { label: line(a, b) } };
}

export async function drive({ page, host, u, fail, axe }) {
  const desk = host.locator("#desk");
  const press = (name) => desk.getByRole("button", { name, exact: true }).click();
  const world = () => u(() => JSON.parse(JSON.stringify(window.__universe.world)));
  const NAME = { box: "Box x", one: "Single", cup: "Take 1 away", tray: "Trays" };
  const KEY = { box: "a", one: "b", cup: "c", tray: "k" };
  const packTo = async (want) => {
    for (const [item, n] of Object.entries(want)) {
      for (let i = 0; i < 30; i++) {
        const now = (await world()).cart[KEY[item]];
        if (now === n) break;
        await press(`${now < n ? "One more" : "One less"}: ${NAME[item]}`);
      }
    }
  };
  const send = async (label) => {
    await desk.getByLabel("Label", { exact: true }).fill(label);
    await press("Send it");
  };
  const watch = () =>
    u(() => {
      const g = window.__universe;
      for (let i = 0; i < 2000 && g.world.phase === "show"; i++) g.stepFrames(1, 0);
      return g.world.res?.ok;
    });

  await axe("packing desk");
  // A box dragged from the shelf with a real mouse has to land in the crate.
  const drag = await u(() => {
    const g = window.__universe;
    const o = g.hands && g.gesture(g.world, {});
    const r = g.canvas.getBoundingClientRect();
    const v = g.view;
    const at = (x, y) => [r.left + (x * r.width) / v.W, r.top + (y * r.height) / v.H];
    return o && [...at(o.x, o.y), ...at(o.tx, o.ty)];
  });
  if (!drag) return fail("nothing to drag in the first order");
  await page.mouse.move(drag[0], drag[1]);
  await page.mouse.down();
  await page.mouse.move((drag[0] + drag[2]) / 2, drag[3], { steps: 6 });
  await page.mouse.move(drag[2], drag[3], { steps: 6 });
  await page.mouse.up();
  if ((await world()).cart.a !== 1) fail("dragging a box into the crate did not pack it");

  // The two numbers changed places: the boxes open and the count is wrong.
  const first = solve((await world()).rounds[0]);
  await press("Send it");
  if ((await world()).phase !== "set") fail("a blank label was sent");
  await packTo({ box: first.cart.one, one: first.cart.box });
  await send(`${first.cart.one}x + ${first.cart.box}`);
  if (await watch()) fail("boxes and singles the wrong way round were accepted");
  await axe("after a miss");
  await press("Hint");
  // A reload in the middle: the same order, still there to be fixed.
  const before = JSON.stringify((await world()).rounds);
  await page.reload({ waitUntil: "load" });
  await page.waitForFunction(() => window.__universe?.mode === "title");
  await host.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForFunction(() => window.__universe.mode === "play");
  if (JSON.stringify((await world()).rounds) !== before) fail("a reload dealt other orders");
  for (let i = 0; i < 6; i++) {
    const w = await world();
    const s = solve(w.rounds[w.at]);
    await packTo(s.cart);
    await send(s.send.label);
    if (!(await watch())) return fail(`order ${w.at + 1} was not accepted`);
    if (w.at + 1 === w.rounds.length) break;
    await press("Next order");
  }
  await axe("after a win");
  await press("Finish");
}
