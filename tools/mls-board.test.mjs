// Math Literacy Studio Thinking Board: the pure model (src/mls/board-model.js). Run: node --test tools/mls-board.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import * as M from "../access-practice-lab/src/mls/board-model.js";

const T = (en) => en;

test("tools follow the grade band and never repeat", () => {
  for (const g of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
    const t = M.toolsFor(g);
    assert.equal(new Set(t.pieces).size, t.pieces.length);
    assert.ok(t.pieces.every((p) => M.PIECE_NAMES[p]) && t.backgrounds.every((b) => M.BG_NAMES[b]));
  }
  assert.ok(M.toolsFor(1).pieces.includes("tenframe") && !M.toolsFor(1).pieces.includes("bar"));
  assert.ok(M.toolsFor(7).backgrounds.includes("table"));
  assert.ok(M.toolsFor(null).pieces.length > 0);
});

test("a tap becomes a dot, bad colours fall back, strokes are capped", () => {
  let b = M.addStroke(M.emptyBoard(), { p: [10, 10], c: "nope" });
  assert.deepEqual(b.strokes[0].p, [10, 10, 10, 10]);
  assert.equal(b.strokes[0].c, "ink");
  assert.equal(M.addStroke(b, { p: [1] }), b);
  for (let i = 0; i < 450; i++) b = M.addStroke(b, { p: [i, 0, i, 5] });
  assert.equal(b.strokes.length, 400);
});

test("the eraser removes only the strokes it touches", () => {
  let b = M.addStroke(M.emptyBoard(), { p: [0, 0, 100, 0], w: 4 });
  b = M.addStroke(b, { p: [0, 200, 100, 200], w: 4 });
  assert.equal(M.eraseAt(b, 50, 300, 10), b);
  const e = M.eraseAt(b, 50, 6, 10);
  assert.equal(e.strokes.length, 1);
  assert.equal(e.strokes[0].p[1], 200);
});

test("pieces stay on the stage, bars resize within limits, labels are bounded", () => {
  let r = M.addPiece(M.emptyBoard(), "bar", { n: 99 });
  assert.equal(r.board.pieces[0].n, M.BAR_MAX);
  let b = M.movePiece(r.board, r.id, -500, 9999);
  const p = b.pieces[0];
  assert.ok(p.x >= 0 && p.y + M.pieceBox(p).h <= M.STAGE.h);
  b = M.resizeBar(b, r.id, -50);
  assert.equal(b.pieces[0].n, 1);
  r = M.addPiece(b, "label", { s: "x".repeat(80) });
  assert.equal(r.board.pieces[1].s.length, M.LABEL_MAX);
  r = M.addPiece(r.board, "counterA");
  const c = r.board.pieces[2];
  assert.ok(c.x >= 14 && c.y >= 14);
  assert.equal(M.addPiece(M.emptyBoard(), "dragon").id, null);
  const cp = M.copyPiece(r.board, c.id);
  assert.equal(cp.board.pieces.length, 4);
  assert.equal(M.removePiece(cp.board, cp.id).pieces.length, 3);
});

test("cube stacks count correctly and clamp", () => {
  let b = M.emptyBoard();
  for (let i = 0; i < 9; i++) b = M.addCube(b, 2, 3);
  assert.equal(M.cubeAt(b, 2, 3), M.CUBE_MAX);
  b = M.addCube(b, 0, 0, 2);
  assert.equal(M.cubeTotal(b), M.CUBE_MAX + 2);
  assert.equal(M.addCube(b, 0, 0, -9).cubes[0], 0);
  assert.equal(M.addCube(b, 5, 0), b);
  assert.equal(M.addCube(b, 2, 3, 1), b);
});

test("rotating the view is a bijection and four turns come home", () => {
  for (let v = 0; v < 4; v++) {
    const seen = new Set();
    for (let r = 0; r < M.CUBE_N; r++)
      for (let c = 0; c < M.CUBE_N; c++) {
        const [rr, cc] = M.toView(v, r, c);
        seen.add(`${rr},${cc}`);
        assert.deepEqual(M.fromView(v, rr, cc), [r, c]);
      }
    assert.equal(seen.size, M.CUBE_N * M.CUBE_N);
  }
  let b = M.emptyBoard();
  for (let i = 0; i < 4; i++) b = M.turnView(b, 1);
  assert.equal(b.view, 0);
  assert.equal(M.turnView(M.emptyBoard(), -1).view, 3);
});

test("isometric projection puts nearer and higher cubes where they belong", () => {
  const [x0, y0] = M.isoPoint(0, 0, 0);
  const [x1, y1] = M.isoPoint(1, 1, 0);
  const [, y2] = M.isoPoint(0, 0, 1);
  assert.equal(x0, x1);
  assert.ok(y1 > y0, "a nearer cell is lower on screen");
  assert.ok(y2 < y0, "a higher cube is higher on screen");
});

test("undo and redo walk the drawing, not the notes", () => {
  const h = M.createHistory(M.emptyBoard());
  h.push(M.addStroke(h.get(), { p: [0, 0, 5, 5] }));
  h.push(M.addCube(h.get(), 0, 0));
  h.set(M.setNotes(h.get(), "6 + 4"));
  assert.equal(h.get().strokes.length, 1);
  h.undo();
  assert.equal(M.cubeTotal(h.get()), 0);
  assert.equal(h.get().notes, "6 + 4");
  h.undo();
  assert.equal(h.get().strokes.length, 0);
  assert.equal(h.canUndo(), false);
  h.redo();
  h.redo();
  assert.equal(M.cubeTotal(h.get()), 1);
  assert.equal(h.canRedo(), false);
  h.undo();
  h.push(M.addStroke(h.get(), { p: [1, 1, 2, 2] }));
  assert.equal(h.canRedo(), false, "a new action ends the redo line");
});

test("save and restore round-trip, and damaged data never throws", () => {
  let b = M.addStroke(M.emptyBoard(), { p: [1, 2, 30, 40], c: "red", k: "hl" });
  b = M.addPiece(b, "bar", { n: 4 }).board;
  b = M.addCube(b, 1, 1, 3);
  b = M.setBackground(M.turnView(b, 1), "line");
  b = M.setNotes(b, "4 groups of 3");
  const back = M.restore(M.serialize(b));
  assert.deepEqual(back.strokes, b.strokes);
  assert.deepEqual(back.cubes, b.cubes);
  assert.equal(back.pieces[0].n, 4);
  assert.equal(back.view, 1);
  assert.equal(back.bg, "line");
  assert.equal(back.notes, "4 groups of 3");
  assert.equal(M.serialize(M.emptyBoard()), null);
  for (const junk of [
    "{",
    "null",
    "[]",
    '{"strokes":5,"pieces":[{"t":"x"}],"cubes":"no","view":"a","bg":9}',
    undefined,
  ]) {
    const r = M.restore(junk);
    assert.equal(r.strokes.length + r.pieces.length, 0);
    assert.equal(r.cubes.length, M.CUBE_N * M.CUBE_N);
  }
});

test("the summary states what is on the board in plain words, in both languages", () => {
  assert.equal(M.summary(M.emptyBoard(), T), "Nothing on the board yet.");
  let b = M.addCube(M.emptyBoard(), 0, 0, 1);
  assert.equal(M.summary(b, T), "1 cube");
  b = M.addPiece(M.addStroke(b, { p: [0, 0, 1, 1] }), "counterA").board;
  assert.equal(M.summary(b, T), "1 drawing, 1 piece, 1 cube");
  assert.match(
    M.summary(b, (_, es) => es),
    /dibujo.*pieza.*cubo/,
  );
});
