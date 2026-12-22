// Browser driver for Balance Breakout: level 1 "Counterweight" through the
// real interface. Movement is real ticks (run, and jump up to a ledge rack);
// every decision is a real console click. Room 0: x on the left, load 5 + 1 on
// the right, key 6. Room 1: x + 2 with 4 + 3, a wrong key first.

const MOVE = `(tx, ty) => {
  const g = window.__universe;
  for (let i = 0; i < 2400 && g.mode === "play"; i++) {
    const p = g.world.p;
    const cx = p.x + p.w / 2;
    const feet = p.y + p.h;
    if (Math.abs(cx - tx) < 8 && p.ground && Math.abs(feet - ty) < 4) return true;
    let m = cx < tx - 6 ? 2 : cx > tx + 6 ? 1 : 0;
    // Climb: jump while near the target if it is above the feet.
    if (ty < feet - 4 && Math.abs(cx - tx) < 70 && p.ground) m |= 16;
    if (!p.ground && ty < feet - 4) m |= 16;
    // Drop down: hold DOWN on a ledge when the target is lower.
    if (ty > feet + 4 && p.ground && Math.abs(cx - tx) < 160) m |= 8;
    g.stepFrames(1, m);
  }
  return false;
}`;

export async function drive({ host, u, fail, axe }) {
  await u(`window.moveTo = ${MOVE}`);
  const use = async () => {
    await u(() => window.__universe.tryInteract());
    return (await u(() => window.__universe.mode)) === "panel";
  };
  const take = async (rackX, rackY, v) => {
    // A rack higher than one jump is reached by its staircase: the lower ledge first.
    if (rackY < 420) await u(`window.moveTo(${rackX - 40}, 440)`);
    if (!(await u(`window.moveTo(${rackX}, ${rackY})`)))
      return fail(`could not reach the rack at ${rackX}, ${rackY}`);
    if (!(await use())) return fail("the rack console did not open");
    await host.getByRole("button", { name: `Pick up the ${v}`, exact: true }).click();
  };
  const putRight = async (bx) => {
    await u(`window.moveTo(${bx + 150}, 520)`);
    if (!(await use())) return fail("the right pan console did not open");
    await host
      .locator("#panel")
      .getByRole("button", { name: /^Put your \d+ here$/ })
      .click();
  };
  const key = async (doorX, value) => {
    await u(`window.moveTo(${doorX}, 520)`);
    if (!(await use())) return fail("the keypad did not open");
    await host.locator("#panel").getByLabel("x =").fill(String(value));
    await host.getByRole("button", { name: "Enter", exact: true }).click();
  };
  const room = (i) => u(`window.__universe.world.rooms[${i}]`);
  await screens({ host, u, fail });

  // Room 0: x = 6. The 5 is on the floor rack, the 1 on the ledge rack.
  let r = await room(0);
  await take(r.racks[1].x, r.racks[1].y, 5);
  await putRight(r.bx);
  if ((await room(0)).right.length !== 1) return fail("the 5 did not land on the right pan");
  await axe("pan console");
  await take(r.racks[0].x, r.racks[0].y, 1);
  await putRight(r.bx);
  r = await room(0);
  if (Math.abs(r.angle) > 0.2 && r.right.length !== 2) fail("5 + 1 did not reach the right pan");
  await key(r.bx + 470 - 36, 6);
  if (!(await room(0)).solved) return fail("x = 6 did not open the first door");
  // Saved the moment the door opens, not at the next room.
  const saved = await u(() => window.__universe.save.checkpoint);
  if (saved?.level !== 0 || !JSON.parse(saved.snapshot).rooms[0].solved)
    fail("a solved room is not saved until the next room is entered");

  // Room 1: x + 2 = 7 with 4 + 3. Keying 7 (the right side) is the classic slip.
  r = await room(1);
  await take(r.racks[0].x, r.racks[0].y, 4);
  await putRight(r.bx);
  await take(r.racks[0].x, r.racks[0].y, 3);
  await putRight(r.bx);
  await key(r.bx + 470 - 36, 7);
  if ((await room(1)).solved) return fail("keying 7 for x + 2 = 7 opened the door");
  const tag = await u(
    () => window.__universe.evidence.events.filter((e) => e.misconception).at(-1)?.misconception,
  );
  if (tag !== "equation-answered-with-given-number")
    fail(`keying the given number was tagged "${tag}"`);
  await key(r.bx + 470 - 36, 5);
  if (!(await room(1)).solved) return fail("x = 5 did not open the second door");
  const e = await u(() => window.__universe.world.exit);
  await u(`window.moveTo(${e.x + 60}, 520)`);
  await lastDoor({ u, fail });
}

/** The last door: progress is kept at once, the card waits for the scene, and Enter goes straight to it. */
async function lastDoor({ u, fail }) {
  const seen = await u(() => {
    const g = window.__universe;
    // Level 1's own finish is already stored: nothing here is saved over it.
    const kept = JSON.stringify(g.save);
    g.persist = () => {};
    g.startLevel(8);
    g.completeLevel();
    const out = [g.save.completed.includes("overload"), g.$("veil").hidden];
    g.dispatchEvent(new KeyboardEvent("keydown", { code: "Enter" }));
    out.push(!g.$("veil").hidden, g.mode);
    g.save = JSON.parse(kept);
    return out.join();
  });
  if (seen !== "true,true,true,done") fail(`the last door: kept, waiting, card, mode = ${seen}`);
}

/** What later levels show: checked on their own, then level 1 starts afresh. */
async function screens({ host, u, fail }) {
  const at = (level, action) =>
    u(
      ([l, a]) => {
        const g = window.__universe;
        g.startLevel(l);
        if (a) g.act({ en: "t", es: "t" }, a);
      },
      [level, action],
    );
  const close = () => u(() => window.__universe.closePanel());

  // A console says what the beam says: x + 3 against nothing is not an equation.
  await at(1, { type: "take", room: 0, pan: "right", index: 0 });
  await u(() => window.__universe.keypadConsole(window.__universe.world.rooms[0]));
  const note = (await host.locator("#panel").innerText()).replaceAll("\u00a0", " ");
  if (!note.includes("x + 3 > 0") || note.includes("="))
    fail(`tipped beam, but the keypad says "${note}"`);
  await close();

  // A restart does not give a wrong try back.
  await at(2, { type: "divide", room: 0, k: 3, right: 9 });
  await at(2);
  const kept = await u(() => window.__universe.world.rooms[0].slips?.divide);
  if (kept !== 1) fail("a restart hands back the wrong tries");

  // Room 3 is 2x + 1 = 9: nobody calls that "three crates" or "one block".
  const said = await u(() => {
    const g = window.__universe;
    const lines = [];
    const say = g.say;
    g.say = (_who, text) => lines.push(text);
    // The line waits a moment on screen; here it is said at once.
    const { later } = g;
    g.later = (_wait, run) => run();
    g.onEvent({ type: "checkpoint", id: "cp2", room: 2 });
    g.say = say;
    g.later = later;
    return lines.join(" ");
  });
  if (/three crates|the same as one block/i.test(said))
    fail(`2x + 1 = 9 is introduced as "${said}"`);

  // Choosing an operation keeps the keyboard where it was.
  await at(3);
  await u(() => window.__universe.makerConsole(window.__universe.world.rooms[0]));
  const op = host.locator("#panel .chips button").nth(1);
  await op.focus();
  await op.press("Enter");
  if (!(await op.evaluate((b) => b.isConnected && b.getRootNode().activeElement === b)))
    fail("choosing an operation drops the keyboard focus");
  await close();

  // Each vault opens with its own line.
  const hellos = await u(() => {
    const g = window.__universe;
    const lines = [];
    const { say } = g;
    g.say = (_who, text) => lines.push(text);
    for (const l of [3, 4, 5, 6, 7, 8]) g.startLevel(l);
    g.say = say;
    return lines;
  });
  if (new Set(hellos).size !== 6) fail(`vaults share an opening line: ${hellos.join(" / ")}`);

  // A legal move that does not help leaves no mark on the record.
  const marks = await u(() => {
    const g = window.__universe;
    g.startLevel(8);
    const n = () => g.evidence.events.filter((e) => e.strand === "accuracy").length;
    const before = n();
    g.act({ en: "t", es: "t" }, { type: "double", room: 0, k: 6, right: 36 });
    return n() - before;
  });
  if (marks) fail("x/3 = 6 times 6 was marked as a decision got wrong");

  await u(() => {
    const g = window.__universe;
    delete g.save.objects.tries;
    g.save.checkpoint = null;
    g.startLevel(0);
  });
}
