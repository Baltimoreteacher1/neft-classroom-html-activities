// Browser driver for NetFold Engineer: level 1 "Net Lab" through the real
// interface. Walking is real ticks; every fold is a real console click, and the
// fold itself plays out in the 3D display. Five in a row is folded first (it
// must overlap), then a net that closes on each bench.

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

export async function drive({ host, u, fail, axe }) {
  await u(`window.walkTo = ${WALK}`);
  const foldNet = async (room, off, on) => {
    const bench = await u(`window.__universe.world.rooms[${room}].bench`);
    await u(`window.walkTo(${bench})`);
    await u(() => window.__universe.tryInteract());
    if ((await u(() => window.__universe.mode)) !== "panel")
      return fail(`bench ${room + 1} did not open`);
    for (const [r, c] of [...off, ...on])
      await host.getByRole("button", { name: `Row ${r}, column ${c}` }).click();
    await host.getByRole("button", { name: "Fold it" }).click();
    await u(() => window.__universe.stepFrames(160, 0));
  };
  const row5 = [
    [3, 5],
    [2, 1],
  ];
  await foldNet(0, [], row5);
  const r0 = await u(() => window.__universe.world.rooms[0]);
  if (r0.done || r0.job.result.why !== "overlap")
    fail("five in a row did not fold into an overlap");
  await axe("net bench");
  const right = [
    [
      [2, 1],
      [4, 1],
    ],
    [
      [2, 1],
      [1, 2],
    ],
    [
      [2, 1],
      [1, 2],
    ],
  ];
  for (let room = 0; room < 3; room++) {
    await foldNet(room, room ? [] : row5, right[room]);
    if (!(await u(`window.__universe.world.rooms[${room}].done`)))
      return fail(`a net that closes was not accepted on bench ${room + 1}`);
  }
  const e = await u(() => window.__universe.world.exit);
  await u(`window.walkTo(${e.x + 60})`);
}
