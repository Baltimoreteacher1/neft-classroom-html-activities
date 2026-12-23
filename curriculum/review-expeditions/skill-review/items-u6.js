/* Skill Review items, Unit 6: lessons 6-9, 6-11, 6-12 and 6-13. Original practice items.
   Answers are recomputed independently in tools/unit-review-items.test.mjs. */
(function (root) {
  'use strict';
  const RX = root.RX;
  const { G, gcd, shuffleOptions, NAMES } = RX;
  const F = (a, b) => RX.V.frac(a, b);
  const PROPER = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 6], [3, 8], [5, 8]];

  // ---------- 6-9 Divide a whole number by a fraction ----------
  G.define('sr6_wholeByFraction', (r, o) => {
    const [a, b] = r.pick(PROPER);
    const k = o.hard ? r.int(4, 9) : r.int(2, 4);
    const w = a * k;
    return {
      type: 'num', skill: 'sr-whole-by-fraction', lesson: '6-9', title: 'Divide a whole number by a fraction', answer: k * b,
      prompt: `<p>Find the quotient: <b>${w} ÷ ${F(a, b)}</b></p>`,
      hints: [`The question asks how many groups of ${a}/${b} fit in ${w}.`, `Multiply by the reciprocal: ${w} × ${b}/${a}.`, `${w} × ${b} = ${w * b}. Now divide by ${a}.`],
      hintEs: `¿Cuántos grupos de ${a}/${b} caben en ${w}? Multiplica por el recíproco.`,
      solution: `<p>${w} ÷ ${F(a, b)} = ${w} × ${F(b, a)} = ${F(w * b, a)} = <b>${k * b}</b></p>`,
      feedback: { correct: `Correct. ${k * b} groups of ${a}/${b} make ${w}.`, wrong: () => `Keep ${w}, change to multiplication, and flip ${a}/${b}. Because ${a}/${b} is less than 1, the answer is greater than ${w}.` },
    };
  });

  G.define('sr6_wholeByFractionStory', (r, o) => {
    const [a, b] = r.pick([[2, 3], [3, 4], [3, 5], [3, 8], [2, 5]]);
    const k = o.hard ? r.int(4, 8) : r.int(2, 3);
    const w = a * k;
    const name = r.pick(NAMES);
    const [stuff, many, one, use, thing] = r.pick([
      ['flour', 'cups', 'cup', 'Each batch of muffins uses', 'batches'],
      ['paint', 'liters', 'liter', 'Each sign uses', 'signs'],
      ['ribbon', 'meters', 'meter', 'Each bow uses', 'bows'],
    ]);
    return {
      type: 'num', skill: 'sr-whole-by-fraction', lesson: '6-9', title: 'How many can you make?', unit: thing, answer: k * b,
      prompt: `<p>${name} has <b>${w}</b> ${many} of ${stuff}. ${use} <b>${F(a, b)}</b> ${one}. How many ${thing} can ${name} make?</p>`,
      hints: [`You are finding how many ${a}/${b}s are in ${w}.`, `Write it as ${w} ÷ ${a}/${b}.`, `Change it to ${w} × ${b}/${a}.`],
      hintEs: `Escribe ${w} ÷ ${a}/${b} y multiplica por el recíproco.`,
      solution: `<p>${w} ÷ ${F(a, b)} = ${w} × ${F(b, a)} = <b>${k * b}</b></p>`,
      feedback: { correct: `Correct. ${w} ${many} make ${k * b} ${thing}.`, wrong: () => `Divide the total, ${w}, by the amount for one, ${a}/${b}.` },
    };
  });

  G.define('sr6_sameValue', (r, o) => {
    const [a, b] = r.pick(PROPER);
    const w = o.hard ? r.int(7, 19) : r.int(2, 9);
    const c = shuffleOptions(r, [
      { html: `${w} × ${F(b, a)}` },
      { html: `${w} × ${F(a, b)}` },
      { html: `${F(1, w)} × ${F(a, b)}` },
      { html: `${F(1, w)} × ${F(b, a)}` },
    ], 0);
    return {
      type: 'mc', skill: 'sr-whole-by-fraction', lesson: '6-9', title: 'Which has the same value?',
      prompt: `<p>Which expression has the same value as <b>${w} ÷ ${F(a, b)}</b>?</p>`,
      options: c.options, answer: c.answer,
      hints: ['Dividing by a fraction is the same as multiplying by its reciprocal.', 'Which number gets flipped: the first one or the divisor?', `The reciprocal of ${a}/${b} is ${b}/${a}.`],
      hintEs: 'Dividir entre una fracción es igual a multiplicar por su recíproco.',
      solution: `<p>Keep ${w}. Change ÷ to ×. Flip only the divisor: ${w} × ${F(b, a)}.</p>`,
      feedback: { correct: 'Correct. Only the divisor is flipped.', wrong: () => 'Keep the first number. Flip only the number you are dividing by.' },
    };
  });

  // ---------- 6-11 Solve problems with fraction division ----------
  G.define('sr6_howManyPieces', (r, o) => {
    const d = r.pick(o.hard ? [4, 5, 6] : [2, 3, 4]); // total = p/d
    const p = r.int(1, d - 1);
    const m = r.pick(o.hard ? [3, 4, 5] : [2, 3]); // piece = 1/(d*m)
    const [thing, unit, part] = r.pick([['trail', 'mile', 'sections'], ['ribbon', 'meter', 'pieces'], ['garden bed', 'yard', 'plots']]);
    return {
      type: 'num', skill: 'sr-fraction-problems', lesson: '6-11', title: 'How many pieces fit?', unit: part, answer: p * m,
      prompt: `<p>A ${thing} is <b>${F(p, d)}</b> ${unit} long. It is split into ${part} that are each <b>${F(1, d * m)}</b> ${unit} long. How many ${part} are there?</p>`,
      hints: ['How many of the small length fit in the whole length?', `Write ${p}/${d} ÷ 1/${d * m}.`, `Multiply: ${p}/${d} × ${d * m}/1.`],
      hintEs: 'Divide la longitud total entre la longitud de una parte.',
      solution: `<p>${F(p, d)} ÷ ${F(1, d * m)} = ${F(p, d)} × ${d * m} = <b>${p * m}</b></p>`,
      feedback: { correct: `Correct. ${p * m} ${part} fit.`, wrong: () => `Divide the whole length by the length of one. Each ${d * m}th is smaller than ${p}/${d}, so more than one fits.` },
    };
  });

  G.define('sr6_partOfServing', (r, o) => {
    const pairs = o.hard
      ? [[[2, 5], [3, 4]], [[3, 8], [5, 6]], [[2, 7], [2, 3]], [[3, 10], [4, 5]]]
      : [[[1, 2], [3, 4]], [[1, 3], [1, 2]], [[1, 4], [2, 3]], [[2, 5], [1, 2]], [[1, 3], [3, 4]]];
    const [[a, b], [c, d]] = r.pick(pairs);
    const top = a * d, bottom = b * c, g = gcd(top, bottom);
    const food = r.pick(['yogurt', 'oatmeal', 'soup', 'rice']);
    return {
      type: 'num', skill: 'sr-fraction-problems', lesson: '6-11', title: 'What part of a serving?', unit: 'of a serving', answer: top / bottom, answerText: `${top / g}/${bottom / g}`,
      prompt: `<p>One serving of ${food} is <b>${F(c, d)}</b> cup. You have <b>${F(a, b)}</b> cup. What fraction of a serving do you have? Type a fraction like 2/3.</p>`,
      hints: ['Do you have more or less than one serving?', `Divide what you have by the size of one serving: ${a}/${b} ÷ ${c}/${d}.`, `Multiply ${a}/${b} × ${d}/${c}.`],
      hintEs: `Divide lo que tienes entre una porción: ${a}/${b} ÷ ${c}/${d}.`,
      solution: `<p>${F(a, b)} ÷ ${F(c, d)} = ${F(a, b)} × ${F(d, c)} = ${F(top, bottom)}${g > 1 ? ` = <b>${F(top / g, bottom / g)}</b>` : ''}</p>`,
      feedback: { correct: `Correct. You have ${top / g}/${bottom / g} of a serving.`, wrong: () => 'You have less than one serving, so the answer is less than 1. Divide the amount you have by the serving size.' },
    };
  });

  G.define('sr6_pickExpression', (r, o) => {
    const [a, b] = r.pick([[1, 4], [1, 3], [1, 6], [2, 9]]);
    const [c, d] = r.pick(o.hard ? [[7, 8], [5, 6], [8, 9]] : [[3, 4], [2, 3], [4, 5]]);
    const x = r.int(0, 1);
    const what = x ? ['bag of soil', 'pound', 'pots', 'pot'] : ['jug of water', 'liter', 'glasses', 'glass'];
    const opts = shuffleOptions(r, [
      { html: `${F(c, d)} ÷ ${F(a, b)}` },
      { html: `${F(a, b)} ÷ ${F(c, d)}` },
      { html: `${F(c, d)} × ${F(a, b)}` },
      { html: `${F(c, d)} − ${F(a, b)}` },
    ], 0);
    return {
      type: 'mc', skill: 'sr-fraction-problems', lesson: '6-11', title: 'Choose the expression',
      prompt: `<p>A ${what[0]} holds <b>${F(c, d)}</b> ${what[1]}. Each ${what[3]} uses <b>${F(a, b)}</b> ${what[1]}. Which expression tells how many ${what[2]} you can fill?</p>`,
      options: opts.options, answer: opts.answer,
      hints: ['You are asking how many small amounts fit in the big amount.', 'The total is the number being divided.', 'Total ÷ amount for one.'],
      hintEs: 'La cantidad total se divide entre la cantidad para uno.',
      solution: `<p>Total ÷ amount for one: <b>${F(c, d)} ÷ ${F(a, b)}</b></p>`,
      feedback: { correct: 'Correct. The total is divided by the amount for one.', wrong: () => 'Start with the total amount. Ask how many times the amount for one fits into it.' },
    };
  });

  // ---------- 6-12 Least common multiple ----------
  G.define('sr6_lcmSchedule', (r, o) => {
    const [a, b] = r.pick(o.hard ? [[12, 18], [10, 16], [14, 21], [15, 20], [8, 14]] : [[4, 6], [6, 8], [6, 9], [8, 12], [3, 5]]);
    const l = (a * b) / gcd(a, b);
    return {
      type: 'num', skill: 'sr-lcm', lesson: '6-12', title: 'When do they happen together?', unit: 'minutes', answer: l,
      prompt: `<p>A blue light flashes every <b>${a}</b> minutes. A green light flashes every <b>${b}</b> minutes. They flash together now. In how many minutes will they next flash together?</p>`,
      hints: [`List multiples of ${a}.`, `List multiples of ${b}.`, 'Find the smallest number that is in both lists.'],
      hintEs: 'Haz una lista de múltiplos de cada número y busca el menor que se repite.',
      solution: `<p>The least common multiple of ${a} and ${b} is <b>${l}</b>.</p>`,
      feedback: { correct: `Correct. ${l} is the first time on both lists.`, wrong: (v, dt) => (dt && dt.value === a * b && a * b !== l ? `${a * b} is a common multiple, but there is a smaller one.` : `Find the smallest number that is a multiple of both ${a} and ${b}.`) },
    };
  });

  // ---------- 6-13 Prime factorization ----------
  const pickPrimes = (r, hard) => {
    const list = [];
    const n = hard ? r.int(4, 5) : r.int(3, 4);
    for (let i = 0; i < n; i++) list.push(r.pick(hard ? [2, 2, 3, 3, 5, 7] : [2, 2, 3, 5]));
    return list.sort((x, y) => x - y);
  };
  const join = (list) => list.join(' × ');
  const product = (list) => list.reduce((p, x) => p * x, 1);

  G.define('sr6_primeForm', (r, o) => {
    const primes = pickPrimes(r, o.hard);
    const n = product(primes);
    const composite = [primes[0] * primes[1], ...primes.slice(2)];
    const short = primes.slice(0, -1);
    const swapped = primes.slice(0, -1).concat(primes[primes.length - 1] === 7 ? 5 : 7);
    const c = shuffleOptions(r, [primes, composite, short, swapped].map((l) => ({ html: join(l) })), 0);
    return {
      type: 'mc', skill: 'sr-prime-factors', lesson: '6-13', title: 'Prime factorization',
      prompt: `<p>Which is the prime factorization of <b>${n}</b>?</p>`,
      options: c.options, answer: c.answer,
      hints: ['Every factor in a prime factorization must be prime.', `Multiply each choice. It must equal ${n}.`, 'A prime number has exactly two factors: 1 and itself.'],
      hintEs: 'Todos los factores deben ser primos y su producto debe ser el número.',
      solution: `<p>${n} = <b>${join(primes)}</b>. Every factor is prime.</p>`,
      feedback: { correct: 'Correct. Every factor is prime and the product matches.', wrong: () => `Check two things: is every factor prime, and is the product ${n}?` },
    };
  });

  G.define('sr6_factorTree', (r, o) => {
    const [p1, p2] = [r.pick([2, 3]), r.pick(o.hard ? [3, 5, 7] : [2, 3, 5])];
    const [p3, p4] = [r.pick([2, 3, 5]), r.pick(o.hard ? [5, 7, 11] : [2, 3, 5])];
    const left = p1 * p2, right = p3 * p4, n = left * right;
    return {
      type: 'blanks', skill: 'sr-prime-factors', lesson: '6-13', title: 'Finish the factor tree',
      prompt: `<p>Complete the factor tree for <b>${n}</b>. Its first branches are <b>${left}</b> and <b>${right}</b>.</p>`,
      template: [`${left} = ${p1} × {0}`, `${right} = ${p3} × {1}`],
      fields: [{ label: `Factor of ${left}`, answer: p2 }, { label: `Factor of ${right}`, answer: p4 }],
      hints: [`What times ${p1} equals ${left}?`, `What times ${p3} equals ${right}?`, 'The ends of the tree are all prime numbers.'],
      hintEs: 'Busca el número que completa cada multiplicación.',
      solution: `<p>${left} = ${p1} × ${p2} and ${right} = ${p3} × ${p4}, so ${n} = ${join([p1, p2, p3, p4].sort((x, y) => x - y))}.</p>`,
      feedback: { correct: `Correct. All four ends of the tree are prime.`, wrong: () => 'Divide each branch number by the factor you already see.' },
    };
  });

  G.define('sr6_exponentForm', (r, o) => {
    const i = o.hard ? r.int(2, 5) : r.int(1, 3);
    const j = o.hard ? r.int(2, 3) : r.int(1, 2);
    const q = o.hard ? r.pick([3, 5]) : 3;
    const s = q === 3 ? 2 : r.pick([2, 3]);
    const n = s ** i * q ** j;
    return {
      type: 'blanks', skill: 'sr-prime-factors', lesson: '6-13', title: 'Count the prime factors',
      prompt: `<p>Write <b>${n}</b> as a product of primes using exponents. Fill in both exponents.</p>`,
      template: [`${n} = ${s} to the power {0} × ${q} to the power {1}`],
      fields: [{ label: `Exponent on ${s}`, answer: i }, { label: `Exponent on ${q}`, answer: j }],
      hints: [`Divide ${n} by ${s} again and again. Count how many times it works.`, `Then divide what is left by ${q}.`, 'The exponent counts how many times that prime is a factor.'],
      hintEs: 'El exponente cuenta cuántas veces aparece cada factor primo.',
      solution: `<p>${n} = ${s}<sup>${i}</sup> × ${q}<sup>${j}</sup></p>`,
      feedback: { correct: `Correct. ${n} = ${s}^${i} × ${q}^${j}.`, wrong: () => 'Count how many times each prime divides the number.' },
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
