/* Skill Review items, Unit 2: lessons 2-6, 2-11 and 2-12. Original practice items.
   Answers are recomputed independently in tools/unit-review-items.test.mjs. */
(function (root) {
  'use strict';
  const RX = root.RX;
  const { G, NAMES, shuffleOptions } = RX;
  const money = (cents) => (cents / 100).toFixed(2);
  const dec = (hundredths) => String(hundredths / 100);

  // ---------- 2-6 Divide multi-digit whole numbers ----------
  G.define('sr2_divideExact', (r, o) => {
    const d = o.hard ? r.int(24, 64) : r.int(12, 28);
    const q = o.hard ? r.int(108, 396) : r.int(21, 89);
    const n = d * q;
    const item = r.pick(['pencils', 'seed packets', 'stickers', 'craft sticks']);
    return {
      type: 'num', skill: 'sr-divide-whole', lesson: '2-6', title: 'Share equally', unit: item, answer: q,
      prompt: `<p>A school store packs <b>${n}</b> ${item} equally into <b>${d}</b> boxes. How many ${item} go in each box?</p>`,
      hints: [`Equal groups means divide: ${n} ÷ ${d}.`, `Estimate first. ${d} × 10 = ${d * 10}. Is the answer more or less than 10?`, `Divide one place at a time, then check: your quotient × ${d} should equal ${n}.`],
      hintEs: `Grupos iguales significa dividir: ${n} ÷ ${d}. Comprueba multiplicando.`,
      solution: `<p>${n} ÷ ${d} = <b>${q}</b>. Check: ${q} × ${d} = ${n}.</p>`,
      feedback: {
        correct: `Correct. ${q} × ${d} = ${n}.`,
        wrong: () => `Check your quotient by multiplying it by ${d}. The product should be ${n}.`,
      },
    };
  });

  G.define('sr2_quotientRemainder', (r, o) => {
    const d = o.hard ? r.int(23, 48) : r.int(6, 15);
    const q = o.hard ? r.int(104, 208) : r.int(12, 45);
    const rem = r.int(1, d - 1);
    const n = d * q + rem;
    return {
      type: 'blanks', skill: 'sr-divide-whole', lesson: '2-6', title: 'Quotient and remainder',
      prompt: `<p><b>${n}</b> cards are dealt into stacks of <b>${d}</b>. How many full stacks are there, and how many cards are left over?</p>`,
      fields: [{ label: 'Full stacks', answer: q }, { label: 'Cards left over', answer: rem }],
      hints: [`Divide ${n} by ${d}. The whole-number part counts the full stacks.`, `Multiply your number of stacks by ${d}. Subtract that from ${n}.`, `What is left over must be less than ${d}.`],
      hintEs: `Divide ${n} entre ${d}. El residuo debe ser menor que ${d}.`,
      solution: `<p>${d} × ${q} = ${d * q}, and ${n} − ${d * q} = ${rem}. So there are <b>${q}</b> full stacks with <b>${rem}</b> left over.</p>`,
      feedback: {
        correct: `Correct. ${q} full stacks and ${rem} left over.`,
        wrong: () => `Test your numbers: stacks × ${d} + left over should equal ${n}, and left over should be less than ${d}.`,
      },
    };
  });

  G.define('sr2_remainderContext', (r, o) => {
    const seats = o.hard ? r.int(24, 46) : r.int(8, 14);
    const full = o.hard ? r.int(6, 14) : r.int(4, 9);
    const rem = r.int(1, seats - 1);
    const riders = seats * full + rem;
    return {
      type: 'num', skill: 'sr-divide-whole', lesson: '2-6', title: 'What does the remainder mean?', unit: 'buses', answer: full + 1,
      prompt: `<p><b>${riders}</b> students are going on a trip. Each bus seats <b>${seats}</b> students. What is the least number of buses that gives every student a seat?</p>`,
      hints: [`Start with ${riders} ÷ ${seats}.`, 'If there is a remainder, those students still need seats.', 'A part of a bus is not possible. Think about what the remainder means here.'],
      hintEs: `Calcula ${riders} ÷ ${seats}. Los estudiantes del residuo también necesitan asiento.`,
      solution: `<p>${riders} ÷ ${seats} = ${full} with ${rem} left over. ${full} buses leave ${rem} students without a seat, so <b>${full + 1}</b> buses are needed.</p>`,
      feedback: {
        correct: `Correct. ${full} buses are full, and one more carries the other ${rem}.`,
        wrong: (a, d) => (d && d.value === full ? `${full} buses seat only ${full * seats} students. What about the other ${rem}?` : `Divide ${riders} by ${seats}, then decide what to do with the remainder.`),
      },
    };
  });

  // ---------- 2-11 Add and subtract decimals ----------
  G.define('sr2_decimalAdd', (r, o) => {
    const a = o.hard ? r.int(1005, 9995) : r.int(105, 995) * 10; // hundredths
    const b = r.int(o.hard ? 105 : 11, o.hard ? 4995 : 899);
    const sum = a + b;
    return {
      type: 'num', skill: 'sr-decimal-add', tolerance: 1e-6, lesson: '2-11', title: 'Add decimals', answer: sum / 100,
      prompt: `<p>Find the sum: <b>${dec(a)} + ${dec(b)}</b></p>`,
      hints: ['Line up the decimal points, not the last digits.', 'Add zeros so both numbers have the same number of decimal places.', 'Add from right to left, and bring the decimal point straight down.'],
      hintEs: 'Alinea los puntos decimales. Añade ceros si hace falta.',
      solution: `<p>${money(a)} + ${money(b)} = <b>${dec(sum)}</b></p>`,
      feedback: { correct: `Correct. ${dec(a)} + ${dec(b)} = ${dec(sum)}.`, wrong: () => 'Write one number under the other with the decimal points lined up, then add each place.' },
    };
  });

  G.define('sr2_decimalSubtract', (r, o) => {
    const start = (o.hard ? r.int(201, 899) : r.int(51, 199)) * 10; // tenths, shown with one place
    const take = r.int(105, start - 105);
    const b = take % 10 === 0 ? take + 3 : take;
    const left = start - b;
    const name = r.pick(NAMES);
    return {
      type: 'num', skill: 'sr-decimal-add', tolerance: 1e-6, lesson: '2-11', title: 'Subtract decimals', unit: 'meters', answer: left / 100,
      prompt: `<p>${name} has a ribbon <b>${dec(start)}</b> meters long and cuts off <b>${dec(b)}</b> meters. How many meters are left?</p>`,
      hints: ['The ribbon gets shorter, so subtract.', `Write ${dec(start)} as ${money(start)} so both numbers show hundredths.`, 'Regroup when a digit on top is smaller than the digit under it.'],
      hintEs: `Resta. Escribe ${dec(start)} como ${money(start)}.`,
      solution: `<p>${money(start)} − ${money(b)} = <b>${dec(left)}</b> meters. Check: ${dec(left)} + ${dec(b)} = ${dec(start)}.</p>`,
      feedback: { correct: `Correct. ${dec(left)} meters are left.`, wrong: () => `Write ${money(start)} above ${money(b)} with the decimal points lined up. Check by adding your answer to ${dec(b)}.` },
    };
  });

  G.define('sr2_decimalError', (r, o) => {
    const a = (o.hard ? r.int(201, 888) : r.int(51, 199)) * 10 + r.int(1, 9); // hundredths, two places
    let bTenths = r.int(12, 48); // one place
    if (bTenths % 10 === 0) bTenths += 3;
    const right = a + bTenths * 10;
    const wrong = a + bTenths; // last digits lined up
    const c = shuffleOptions(r, [
      { html: 'The last digits were lined up instead of the decimal points.' },
      { html: 'The numbers should have been subtracted.' },
      { html: 'The decimal point should be left out until the end of the number.' },
    ], 0);
    return {
      type: 'error', skill: 'sr-decimal-add', lesson: '2-11', title: 'Find the mistake',
      work: `<p>${money(a)} + ${dec(bTenths * 10)} = ${money(wrong)}</p>`,
      prompt: '<p>Find the mistake. Then type the correct sum.</p>',
      options: c.options, answer: c.answer, fix: { label: 'Correct sum', answer: right / 100 },
      hints: [`Estimate: ${dec(a)} is about ${Math.round(a / 100)}, and ${dec(bTenths * 10)} is about ${Math.round(bTenths / 10)}.`, 'Which digits are in the tenths place? Put tenths under tenths.', `Write ${dec(bTenths * 10)} as ${money(bTenths * 10)}.`],
      hintEs: 'Pon décimas debajo de décimas y centésimas debajo de centésimas.',
      solution: `<p>Line up the decimal points: ${money(a)} + ${money(bTenths * 10)} = <b>${dec(right)}</b>.</p>`,
      feedback: { correct: `Correct. The sum is ${dec(right)}.`, wrong: () => 'Line up the decimal points and add again.' },
    };
  });

  // ---------- 2-12 Multiply decimals ----------
  G.define('sr2_decimalProduct', (r, o) => {
    let a = o.hard ? r.int(105, 495) : r.int(12, 98); // hard: hundredths, else tenths
    let b = r.int(12, 48); // tenths
    if (a % 10 === 0) a += 3;
    if (b % 10 === 0) b += 3;
    const aPlaces = o.hard ? 2 : 1;
    const product = a * b;
    const value = product / 10 ** (aPlaces + 1);
    const A = a / 10 ** aPlaces, B = b / 10;
    return {
      type: 'num', skill: 'sr-decimal-multiply', tolerance: 1e-6, lesson: '2-12', title: 'Multiply decimals', answer: value,
      prompt: `<p>Find the product: <b>${A} × ${B}</b></p>`,
      hints: [`Multiply the whole numbers ${a} × ${b} first.`, `Count the decimal places in both factors: ${aPlaces} and 1.`, `Estimate ${Math.round(A)} × ${Math.round(B)} to check where the point goes.`],
      hintEs: `Multiplica ${a} × ${b}. Después cuenta los lugares decimales de los dos factores.`,
      solution: `<p>${a} × ${b} = ${product}. The factors have ${aPlaces + 1} decimal places in all, so ${A} × ${B} = <b>${value}</b>.</p>`,
      feedback: { correct: `Correct. ${A} × ${B} = ${value}.`, wrong: () => `Estimate first: about ${Math.round(A)} × ${Math.round(B)}. Then place the decimal point.` },
    };
  });

  G.define('sr2_decimalCost', (r, o) => {
    const tenthsPrice = o.hard ? r.int(24, 96) : r.int(12, 48); // dollars per pound, in tenths
    const tenthsPounds = r.pick(o.hard ? [25, 35, 45, 65, 75] : [15, 25, 35]);
    const cents = tenthsPrice * tenthsPounds;
    const price = tenthsPrice / 10, pounds = tenthsPounds / 10;
    const item = r.pick(['apples', 'oranges', 'trail mix', 'grapes']);
    return {
      type: 'num', skill: 'sr-decimal-multiply', tolerance: 1e-6, lesson: '2-12', title: 'Find the cost', unit: 'dollars', answer: cents / 100,
      prompt: `<p>${item[0].toUpperCase() + item.slice(1)} cost <b>$${price.toFixed(2)}</b> per pound. What is the cost of <b>${pounds}</b> pounds?</p>`,
      hints: ['Cost of one pound × number of pounds.', `Multiply ${tenthsPrice} × ${tenthsPounds}, then place the decimal point.`, `The answer should be between $${(price * Math.floor(pounds)).toFixed(2)} and $${(price * Math.ceil(pounds)).toFixed(2)}.`],
      hintEs: 'Multiplica el precio de una libra por el número de libras.',
      solution: `<p>${price.toFixed(2)} × ${pounds} = <b>$${money(cents)}</b></p>`,
      feedback: { correct: `Correct. The cost is $${money(cents)}.`, wrong: () => `Multiply $${price.toFixed(2)} by ${pounds}. Check that the decimal point makes sense for a price.` },
    };
  });

  // One digit that is not 0 (two when it starts with 1), so a factor under 0.5 never rounds to 0.
  const near = (text) => {
    const n = Number(text);
    return Number(n.toPrecision(String(n).replace(/^[0.]+/, '')[0] === '1' ? 2 : 1));
  };

  G.define('sr2_placePoint', (r, o) => {
    let a = r.int(o.hard ? 105 : 21, o.hard ? 985 : 89);
    let b = r.int(o.hard ? 12 : 3, o.hard ? 98 : 9);
    if (a % 10 === 0) a += 1;
    if (b % 10 === 0) b += 1;
    const aPlaces = o.hard ? 2 : 1;
    const bPlaces = o.hard ? 2 : 1;
    const digits = a * b;
    const places = aPlaces + bPlaces;
    const show = (p) => (digits / 10 ** p).toFixed(p);
    const A = (a / 10 ** aPlaces).toFixed(aPlaces), B = (b / 10 ** bPlaces).toFixed(bPlaces);
    const c = shuffleOptions(r, [places, places - 1, places + 1, 0].map((p) => ({ html: p ? show(p) : String(digits) })), 0);
    return {
      type: 'mc', skill: 'sr-decimal-multiply', lesson: '2-12', title: 'Place the decimal point',
      prompt: `<p><b>${a} × ${b} = ${digits}</b>. Which is the product of <b>${A} × ${B}</b>?</p>`,
      options: c.options, answer: c.answer,
      hints: [`Estimate first: ${A} is about ${near(A)}, and ${B} is about ${near(B)}.`, `${A} has ${aPlaces} decimal place(s) and ${B} has ${bPlaces}.`, `The product has ${places} decimal places.`],
      hintEs: 'Estima primero. Luego cuenta los lugares decimales de los factores.',
      solution: `<p>The factors have ${places} decimal places in all, so ${A} × ${B} = <b>${show(places)}</b>.</p>`,
      feedback: { correct: `Correct. ${A} × ${B} = ${show(places)}.`, wrong: () => `Multiply about ${near(A)} × ${near(B)}. Pick the product closest to that estimate.` },
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
