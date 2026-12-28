/* Skill Review items, Unit 7: lesson 7-8. Original practice item.
   Answers are recomputed independently in tools/unit-review-items.test.mjs. */
(function (root) {
  'use strict';
  const RX = root.RX;
  const { G, NAMES } = RX;
  const neg = (n) => (n < 0 ? `−${-n}` : String(n));

  G.define('sr7_moveOnPlane', (r, o) => {
    const x = r.int(1, o.hard ? 9 : 5), y = r.int(1, o.hard ? 9 : 5);
    const left = x + r.int(1, o.hard ? 8 : 4), down = y + r.int(1, o.hard ? 8 : 4);
    const sx = r.pick([1, -1]), sy = r.pick([1, -1]);
    const start = [sx * x, sy * y];
    const end = [start[0] - sx * left, start[1] - sy * down];
    const across = sx > 0 ? 'left' : 'right', along = sy > 0 ? 'down' : 'up';
    const name = r.pick(NAMES);
    return {
      type: 'blanks', skill: 'sr-four-quadrants', lesson: '7-8', title: 'Move across the axes',
      prompt: `<p>${name} starts at <b>(${neg(start[0])}, ${neg(start[1])})</b>, moves <b>${left}</b> units ${across}, then <b>${down}</b> units ${along}. What ordered pair does ${name} reach? Use a minus sign for a negative number.</p>`,
      fields: [{ label: 'x-coordinate', answer: end[0] }, { label: 'y-coordinate', answer: end[1] }],
      hints: ['Left and right change x. Up and down change y.', `Start x at ${neg(start[0])} and count ${left} units ${across}.`, 'Crossing zero changes the sign of the coordinate.'],
      hintEs: 'Izquierda y derecha cambian x. Arriba y abajo cambian y.',
      solution: `<p>x: ${neg(start[0])} moved ${left} ${across} is ${neg(end[0])}. y: ${neg(start[1])} moved ${down} ${along} is ${neg(end[1])}. The point is <b>(${neg(end[0])}, ${neg(end[1])})</b>.</p>`,
      feedback: { correct: `Correct. (${neg(end[0])}, ${neg(end[1])}).`, wrong: () => 'Count across first for x, then up or down for y. Check the sign after you cross an axis.' },
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
