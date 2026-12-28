// Browser driver for NetFold Engineer: level 1 "Net Lab" through the real
// interface. Walking is real ticks; every fold is a real console click, and the
// fold itself plays out in the 3D display. Five in a row is folded first (it
// must overlap, and spend the order), then a net that closes on each bench with
// its lid and facing pair named.

import {
  foldVerdict,
  netAnswers,
  opposite,
} from "../../../math/games/universe/games/netfold-engineer/math.js";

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

const same = (a, b) => a[0] === b[0] && a[1] === b[1];

export async function drive({ host, u, fail, axe }) {
  await u(`window.walkTo = ${WALK}`);
  const roomAt = (i) => u(`structuredClone(window.__universe.world.rooms[${i}])`);
  const tap = ([x, y]) =>
    host.getByRole("button", { name: `Row ${y + 1}, column ${x + 1}` }).click();
  const open = async (room) => {
    const bench = await u(`window.__universe.world.rooms[${room}].bench`);
    await u(`window.walkTo(${bench})`);
    await u(() => window.__universe.tryInteract());
    return (await u(() => window.__universe.mode)) === "panel";
  };
  // Place the squares, name the lid and the pair, fold.
  const fold = async (r, cells, lid, pair) => {
    // Each new square must touch the ones already down.
    const down = [...r.start];
    const todo = cells.filter((c) => !down.some((s) => same(s, c)));
    while (todo.length) {
      const i = todo.findIndex((c) =>
        down.some((s) => Math.abs(s[0] - c[0]) + Math.abs(s[1] - c[1]) === 1),
      );
      const [c] = todo.splice(Math.max(0, i), 1);
      await tap(c);
      down.push(c);
    }
    await host.getByRole("button", { name: "▲ Lid" }).click();
    await tap(lid);
    await host.getByRole("button", { name: "● Facing pair" }).click();
    for (const p of pair) await tap(p);
    await host.getByRole("button", { name: "Fold it" }).click();
    await u(() => window.__universe.stepFrames(160, 0));
  };
  if (!(await open(0))) return fail("bench 1 did not open");
  const first = await roomAt(0);
  const strip = [...first.start, [4, 2], [0, 1]];
  await fold(
    first,
    strip,
    [1, 2],
    [
      [2, 2],
      [3, 2],
    ],
  );
  const missed = await roomAt(0);
  if (missed.done || missed.job.result.why !== "overlap")
    fail("five in a row did not fold into an overlap");
  await axe("net bench");
  for (let room = 0; room < 3; room++) {
    if (!(await open(room))) return fail(`bench ${room + 1} did not open`);
    const r = await roomAt(room);
    if (room === 0 && !(r.order > 0)) fail("a missed order came back");
    const { cells, centre } = netAnswers(r)
      .map((p) => ({ cells: p.cells, ...foldVerdict(p.cells) }))
      .find((v) => v.ok);
    const floor = r.start[0];
    const others = cells.filter((c) => !same(c, floor));
    const lid = others.find((c) => opposite(cells, centre, floor, c));
    const rest = others.filter((c) => c !== lid);
    const pair = [rest[0], rest.find((c) => opposite(cells, centre, rest[0], c))];
    await fold(r, cells, lid, pair);
    if (!(await u(`window.__universe.world.rooms[${room}].done`)))
      return fail(`a net that closes was not accepted on bench ${room + 1}`);
  }
  const e = await u(() => window.__universe.world.exit);
  await u(`window.walkTo(${e.x + 60})`);
}
