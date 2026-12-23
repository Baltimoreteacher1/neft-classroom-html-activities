/* Skill Review items, Unit 3: lessons 3-8, 3-9 and 3-10. Original practice items.
   Answers are recomputed independently in tools/unit-review-items.test.mjs. */
(function (root) {
  'use strict';
  const RX = root.RX;
  const { G, NAMES, shuffleOptions } = RX;
  const money = (cents) => (cents / 100).toFixed(2);

  // ---------- 3-8 Use unit rates to compare options ----------
  G.define('sr3_betterBuy', (r, o) => {
    const n1 = r.pick(o.hard ? [6, 8, 12] : [2, 3, 4]);
    const n2 = n1 + r.pick(o.hard ? [3, 4, 6] : [1, 2, 3]);
    const u1 = r.int(3, 12) * (o.hard ? 5 : 25);
    let u2 = u1 + r.pick([-2, -1, 1, 2]) * (o.hard ? 5 : 25);
    if (u2 <= 0) u2 = u1 + (o.hard ? 10 : 50);
    const item = r.pick(['juice boxes', 'granola bars', 'markers', 'notebooks']);
    return {
      type: 'blanks', skill: 'sr-compare-rates', lesson: '3-8', title: 'Which pack is the better buy?',
      prompt: `<p>Pack A has <b>${n1}</b> ${item} for <b>$${money(n1 * u1)}</b>. Pack B has <b>${n2}</b> ${item} for <b>$${money(n2 * u2)}</b>. Find the price of one item in each pack. The lower unit price is the better buy.</p>`,
      fields: [{ label: 'Pack A, dollars for one', answer: u1 / 100 }, { label: 'Pack B, dollars for one', answer: u2 / 100 }],
      hints: ['A unit price is the price of 1 item.', `Divide each total price by the number of items in that pack.`, `Pack A: ${money(n1 * u1)} ÷ ${n1}. Now do Pack B.`],
      hintEs: 'El precio unitario es el precio de 1 artículo. Divide el precio total entre la cantidad.',
      solution: `<p>Pack A: $${money(n1 * u1)} ÷ ${n1} = <b>$${money(u1)}</b>. Pack B: $${money(n2 * u2)} ÷ ${n2} = <b>$${money(u2)}</b>. Pack ${u1 < u2 ? 'A' : 'B'} is the better buy.</p>`,
      feedback: { correct: `Correct. Pack ${u1 < u2 ? 'A' : 'B'} costs less for each item.`, wrong: () => 'Divide the total price by the number of items. Do this for each pack.' },
    };
  });

  // ---------- 3-9 Find and check equivalent ratios ----------
  G.define('sr3_checkEquivalent', (r, o) => {
    const [a, b] = r.pick(o.hard ? [[4, 7], [5, 9], [7, 12], [8, 11], [9, 14]] : [[2, 3], [3, 4], [3, 5], [4, 5], [2, 7]]);
    const [k1, k2] = r.pickN([2, 3, 4, 5, 6], 2);
    const add = r.int(2, 5);
    const rows = [
      { html: `${a * k1} : ${b * k1}`, ok: true },
      { html: `${a * k2} : ${b * k2}`, ok: true },
      { html: `${a + add} : ${b + add}`, ok: false },
      { html: `${b * k1} : ${a * k1}`, ok: false },
      { html: `${a * k2} : ${b * (k2 + 1)}`, ok: false },
    ];
    const c = shuffleOptions(r, rows, [0, 1]);
    return {
      type: 'ms', skill: 'sr-check-equivalent', lesson: '3-9', title: 'Which ratios are equivalent?',
      prompt: `<p>Select <b>every</b> ratio that is equivalent to <b>${a} : ${b}</b>.</p>`,
      options: c.options.map((x) => ({ html: x.html })), answers: c.answers,
      hints: ['Equivalent ratios come from multiplying or dividing both numbers by the same number.', 'Adding the same number to both parts does not keep the ratio.', `Ask for each choice: what was ${a} multiplied by? Was ${b} multiplied by the same number?`],
      hintEs: 'Las razones equivalentes se forman al multiplicar o dividir los dos números por el mismo número.',
      solution: `<p><b>${a * k1} : ${b * k1}</b> (both × ${k1}) and <b>${a * k2} : ${b * k2}</b> (both × ${k2}) are equivalent. The others change the two parts in different ways or swap their order.</p>`,
      feedback: { correct: 'Correct. Both parts were multiplied by the same number.', wrong: () => `Check each choice: both parts of ${a} : ${b} must be multiplied by one number, in the same order.` },
    };
  });

  // ---------- 3-10 Convert units with ratios and conversion factors ----------
  // [large unit, plural, small unit (plural), small units in one large unit, small unit (singular)]
  const UNITS = [
    ['yard', 'yards', 'feet', 3, 'foot'],
    ['pound', 'pounds', 'ounces', 16, 'ounce'],
    ['gallon', 'gallons', 'quarts', 4, 'quart'],
    ['meter', 'meters', 'centimeters', 100, 'centimeter'],
    ['kilometer', 'kilometers', 'meters', 1000, 'meter'],
    ['hour', 'hours', 'minutes', 60, 'minute'],
  ];

  G.define('sr3_convertDown', (r, o) => {
    const [one, many, small, k] = r.pick(UNITS);
    const n = o.hard ? r.int(3, 12) + 0.5 : r.int(3, 9);
    return {
      type: 'num', skill: 'sr-convert', lesson: '3-10', title: 'Change to a smaller unit', unit: small, answer: n * k,
      prompt: `<p>1 ${one} = ${k} ${small}. How many ${small} are in <b>${n}</b> ${many}?</p>`,
      hints: [`Each ${one} is ${k} ${small}.`, `You have ${n} groups of ${k}.`, `Set up a ratio: ${k} ${small} for 1 ${one} is the same as ? ${small} for ${n} ${many}.`],
      hintEs: 'Cada unidad grande tiene varias unidades pequeñas. Multiplica por el factor de conversión.',
      solution: `<p>${n} ${many} × ${k} ${small} per ${one} = <b>${n * k}</b> ${small}.</p>`,
      feedback: { correct: `Correct. ${n} ${many} = ${n * k} ${small}.`, wrong: () => 'A smaller unit means you need more of them. Multiply by the number in one large unit.' },
    };
  });

  G.define('sr3_convertUp', (r, o) => {
    const [one, many, small, k] = r.pick(UNITS);
    const n = o.hard ? r.int(3, 12) + 0.5 : r.int(3, 9);
    const name = r.pick(NAMES);
    return {
      type: 'num', skill: 'sr-convert', lesson: '3-10', title: 'Change to a larger unit', unit: many, answer: n,
      prompt: `<p>1 ${one} = ${k} ${small}. ${name} measured <b>${n * k}</b> ${small}. How many ${many} is that?</p>`,
      hints: [`How many groups of ${k} ${small} are in ${n * k} ${small}?`, `Each group of ${k} makes 1 ${one}.`, `Divide ${n * k} by ${k}.`],
      hintEs: 'Para cambiar a una unidad más grande, divide entre el factor de conversión.',
      solution: `<p>${n * k} ${small} ÷ ${k} ${small} per ${one} = <b>${n}</b> ${many}.</p>`,
      feedback: { correct: `Correct. ${n * k} ${small} = ${n} ${many}.`, wrong: () => `A larger unit means you need fewer of them. Divide by ${k}.` },
    };
  });

  G.define('sr3_factorChoice', (r, o) => {
    const [one, many, small, k, smallOne] = r.pick(UNITS);
    const n = k * r.int(o.hard ? 6 : 2, o.hard ? 15 : 5);
    const frac = (top, bottom) => `<span class="frac"><span class="num-top">${top}</span><span class="num-bot">${bottom}</span></span>`;
    const c = shuffleOptions(r, [
      { html: frac(`1 ${one}`, `${k} ${small}`) },
      { html: frac(`${k} ${small}`, `1 ${one}`) },
      { html: frac(`1 ${smallOne}`, `${k} ${many}`) },
      { html: frac(`${k} ${many}`, `1 ${small}`) },
    ], 0);
    return {
      type: 'mc', skill: 'sr-convert', lesson: '3-10', title: 'Choose the conversion factor',
      prompt: `<p>You want to change <b>${n} ${small}</b> to ${many}. Which conversion factor should you multiply by?</p>`,
      options: c.options, answer: c.answer,
      hints: ['A conversion factor equals 1: the top and bottom name the same amount.', `The unit you want to cancel, ${small}, goes on the bottom.`, `1 ${one} = ${k} ${small}.`],
      hintEs: 'La unidad que quieres eliminar va en la parte de abajo.',
      solution: `<p>${n} ${small} × ${frac(`1 ${one}`, `${k} ${small}`)} = <b>${n / k}</b> ${many}. The ${small} cancel.</p>`,
      feedback: { correct: `Correct. The ${small} cancel and ${many} are left.`, wrong: () => `Put ${small} on the bottom so it cancels, and make sure top and bottom are equal amounts.` },
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
