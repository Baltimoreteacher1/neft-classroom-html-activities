/* Skill Review items, Unit 8: lessons 8-6 and 8-7. Original practice items.
   Answers are recomputed independently in tools/unit-review-items.test.mjs. */
(function (root) {
  'use strict';
  const RX = root.RX;
  const { G, NAMES, shuffleOptions } = RX;
  const WORD = { '>': 'greater than', '<': 'less than', '≥': 'greater than or equal to', '≤': 'less than or equal to' };

  function graphItem(sym, point, title, rule, solve) {
    const open = sym === '>' || sym === '<';
    const dir = sym === '>' || sym === '≥' ? 'right' : 'left';
    const min = Math.max(0, point - 6);
    return {
      type: 'ineq', skill: 'sr-solve-ineq', lesson: '8-6', title,
      prompt: `<p>Solve <b>${RX.esc(rule)}</b>. Then graph the solutions: choose the circle, the direction and the boundary point.</p>`,
      point, open, dir, min, max: min + 12, step: 1, labelEvery: 1,
      hints: ['First find the value that makes the two sides equal.', solve, `Solutions are ${WORD[sym]} that value. ${open ? 'The value itself does not work.' : 'The value itself works.'}`],
      hintEs: 'Primero encuentra el valor límite. Después decide si el círculo es abierto o cerrado y hacia dónde sombrear.',
      solution: `<p>x ${RX.esc(sym)} <b>${point}</b>: ${open ? 'open' : 'closed'} circle at ${point}, shaded to the ${dir}.</p>`,
      feedback: {
        correct: `Correct. x ${RX.esc(sym)} ${point}.`,
        wrong: () => `Check three things: the boundary number, open or closed, and the direction. Test a number from your shaded side in ${RX.esc(rule)}.`,
      },
    };
  }

  // ---------- 8-6 Solve and graph inequalities ----------
  G.define('sr8_solveAddIneq', (r, o) => {
    const point = o.hard ? r.int(12, 40) : r.int(3, 9);
    const a = o.hard ? r.int(15, 60) : r.int(2, 9);
    const sym = r.pick(['>', '<', '≥', '≤']);
    return graphItem(sym, point, 'Solve, then graph', `x + ${a} ${sym} ${point + a}`, `Subtract ${a} from ${point + a}.`);
  });

  G.define('sr8_solveMulIneq', (r, o) => {
    const point = o.hard ? r.int(8, 25) : r.int(2, 9);
    const k = o.hard ? r.int(6, 15) : r.int(2, 6);
    const sym = r.pick(['>', '<', '≥', '≤']);
    return graphItem(sym, point, 'Solve, then graph', `${k}x ${sym} ${k * point}`, `Divide ${k * point} by ${k}.`);
  });

  G.define('sr8_leastWhole', (r, o) => {
    const k = o.hard ? r.int(13, 28) : r.int(4, 9);
    const base = o.hard ? r.int(9, 24) : r.int(5, 12);
    const goal = k * base - r.int(1, k - 1);
    const name = r.pick(NAMES);
    return {
      type: 'num', skill: 'sr-solve-ineq', lesson: '8-6', title: 'Smallest number that works', unit: 'weeks', answer: base,
      prompt: `<p>${name} saves <b>$${k}</b> each week and wants at least <b>$${goal}</b>. The inequality is <b>${k}w ≥ ${goal}</b>. What is the least whole number of weeks?</p>`,
      hints: [`Find ${goal} ÷ ${k}.`, `Check the whole numbers next to that value in ${k}w ≥ ${goal}.`, '"At least" means the total can be equal to the goal or greater.'],
      hintEs: '"Al menos" significa igual o mayor que la meta.',
      solution: `<p>${k} × ${base - 1} = ${k * (base - 1)} is less than ${goal}. ${k} × ${base} = ${k * base} is enough. The least number is <b>${base}</b> weeks.</p>`,
      feedback: { correct: `Correct. After ${base} weeks there is $${k * base}.`, wrong: () => `Try your number in ${k}w ≥ ${goal}. Is it true? Is there a smaller whole number that also works?` },
    };
  });

  // ---------- 8-7 Solve problems with equations and inequalities ----------
  G.define('sr8_chooseModel', (r, o) => {
    const a = o.hard ? r.int(14, 48) : r.int(3, 9);
    const t = a * (o.hard ? r.int(6, 14) : r.int(3, 8));
    const [sym, words] = r.pick([['≤', 'can spend at most'], ['≥', 'needs to raise at least'], ['=', 'spends exactly'], ['<', 'must spend less than']]);
    const name = r.pick(NAMES);
    const price = sym === '≥' ? `sells raffle tickets for $${a} each` : `buys tickets that cost $${a} each`;
    const c = shuffleOptions(r, [sym, ...['≤', '≥', '=', '<'].filter((s) => s !== sym)].map((s) => ({ html: RX.esc(`${a}t ${s} ${t}`) })), 0);
    return {
      type: 'mc', skill: 'sr-model-problems', lesson: '8-7', title: 'Which statement matches?',
      prompt: `<p>${name} ${price} and ${words} <b>$${t}</b>. Which statement shows the possible number of tickets, t?</p>`,
      options: c.options, answer: c.answer,
      hints: ['The money for t tickets is the price times t.', 'Can the total equal the dollar amount? Can it be more? Can it be less?', `Look at the words "${words}".`],
      hintEs: 'Decide si el total puede ser igual, mayor o menor que la cantidad de dinero.',
      solution: `<p>"${words[0].toUpperCase() + words.slice(1)}" means <b>${a}t ${RX.esc(sym)} ${t}</b>.</p>`,
      feedback: { correct: `Correct. ${a}t ${RX.esc(sym)} ${t}.`, wrong: () => `Reread "${words}". Which amounts of money are allowed?` },
    };
  });

  G.define('sr8_solveStory', (r, o) => {
    const k = o.hard ? r.int(12, 35) : r.int(3, 9);
    const n = o.hard ? r.int(11, 32) : r.int(4, 12);
    const [item, group] = r.pick([['chairs', 'rows'], ['books', 'shelves'], ['players', 'teams'], ['plants', 'trays']]);
    return {
      type: 'blanks', skill: 'sr-model-problems', lesson: '8-7', title: 'Write and solve',
      prompt: `<p><b>${k * n}</b> ${item} are arranged in <b>${k}</b> equal ${group}. Let c be the number of ${item} in each one. Complete the equation and solve it.</p>`,
      template: [`{0} × c = ${k * n}`, 'c = {1}'],
      fields: [{ label: 'Number of equal groups', answer: k }, { label: 'Value of c', answer: n }],
      hints: ['Number of groups × number in each group = total.', `There are ${k} ${group}.`, `Divide ${k * n} by ${k}.`],
      hintEs: 'Grupos × cantidad en cada grupo = total.',
      solution: `<p>${k}c = ${k * n}, so c = ${k * n} ÷ ${k} = <b>${n}</b>.</p>`,
      feedback: { correct: `Correct. Each one holds ${n} ${item}.`, wrong: () => `Put the number of ${group} in front of c, then divide both sides by it.` },
    };
  });

  G.define('sr8_greatestWhole', (r, o) => {
    const each = o.hard ? r.int(12, 27) : r.int(3, 8);
    const most = o.hard ? r.int(14, 36) : r.int(5, 12);
    const limit = each * most + r.int(1, each - 1);
    return {
      type: 'num', skill: 'sr-model-problems', lesson: '8-7', title: 'Greatest number that fits', unit: 'boxes', answer: most,
      prompt: `<p>A cart can carry <b>at most ${limit}</b> pounds. Each box weighs <b>${each}</b> pounds. What is the greatest number of boxes the cart can carry?</p>`,
      hints: [`Write ${each}b ≤ ${limit}.`, `Find ${limit} ÷ ${each}.`, 'A box cannot be split. Which whole number keeps the weight within the limit?'],
      hintEs: `Escribe ${each}b ≤ ${limit}. El peso no puede pasar del límite.`,
      solution: `<p>${each} × ${most} = ${each * most} is within the limit. ${each} × ${most + 1} = ${each * (most + 1)} is over. The cart can carry <b>${most}</b> boxes.</p>`,
      feedback: { correct: `Correct. ${most} boxes weigh ${each * most} pounds.`, wrong: () => `Multiply your number by ${each}. It must not be more than ${limit}, and one more box must be too heavy.` },
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
