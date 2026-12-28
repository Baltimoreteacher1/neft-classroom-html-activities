// Expression Factory — where everything stands, for any stage. Pure arithmetic:
// the picture and the buttons read the same rectangles, so nothing lies on a number.
// Units are the stage's own (W × H).

const box = (x, y, w, h) => ({ x, y, w, h });

export function sceneLayout(W, H, mode, plates = 1) {
  const tall = W < H * 1.1;
  let board;
  let scene;
  let say;
  let keys;
  if (tall) {
    const boardH = H < 600 ? 82 : 100;
    const rowH = H < 600 ? 44 : 52;
    const keysH = rowH * 4 + 3 * 5;
    board = box(6, 4, W - 12, boardH);
    keys = box(6, H - keysH - 8, W - 12, keysH);
    say = box(6, keys.y - 56, W - 12, 52);
    scene = box(0, board.y + board.h + 4, W, say.y - board.y - board.h - 8);
  } else {
    const top = mode === "wide" ? 76 : 4;
    const keysW = Math.max(228, Math.min(320, W * 0.33));
    const left = W - keysW - 20;
    board = box(8, top, left, H < 460 ? 72 : 92);
    keys = box(W - keysW - 6, top, keysW, H - top - 8);
    say = box(8, H - 60, left, 54);
    scene = box(8, board.y + board.h + 4, left, say.y - board.y - board.h - 8);
  }
  // The dock: Wren at its left, one bay for each crate.
  const dockH = Math.max(58, Math.min(120, scene.h * 0.36));
  const dock = box(scene.x, scene.y + scene.h - dockH, scene.w, dockH);
  const heroW = tall ? 70 : Math.min(130, scene.w * 0.22);
  const hero = box(dock.x, dock.y, heroW, dock.h);
  const bays = [0, 1, 2].map((i) => {
    const w = (dock.w - heroW - 12) / 3;
    return box(dock.x + heroW + i * (w + 4), dock.y, w, dock.h);
  });
  const headH = Math.max(50, Math.min(72, scene.h * 0.26));
  const belt = box(scene.x + 6, dock.y - Math.max(16, scene.h * 0.07), scene.w - 12, 12);
  const n = Math.max(1, plates);
  const headW = n === 1 ? Math.min(320, belt.w * 0.72) : Math.min(230, belt.w / (n + 1) - 4);
  const heads = Array.from({ length: n }, (_, i) =>
    box(belt.x + (belt.w * (i + 1)) / (n + 1) - headW / 2, scene.y + 6, headW, headH),
  );
  return { tall, cols: tall ? 6 : 4, board, scene, say, keys, dock, hero, bays, belt, heads };
}

/** The keys, row by row. "L" is the order's letter, "RUN" the lever. */
export const KEYPAD = {
  4: ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "(", "0", ")", "+", "L", "⌫", "RUN"],
  6: ["1", "2", "3", "4", "5", "+", "6", "7", "8", "9", "0", "−", "L", "(", ")", "×", "÷", "⌫", "RUN"],
};
