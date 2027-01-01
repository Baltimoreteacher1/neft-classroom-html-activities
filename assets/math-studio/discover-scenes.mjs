// The opening investigations' scenes: each draws its picture from numbers, and the same numbers decide what happens.
// Pure: no DOM and no clock, so tools/math-studio-discover.test.mjs runs every rule in Node. Text is [English, Spanish].
import { blend, cloud, critter, INK, leaf, num, path, poly, r1, rect, text } from './discover-art.mjs';

export const W = 640, H = 380;
const pick = (pair, lang) => pair[lang === 'es' ? 1 : 0];
const say = (ok, en, es) => ({ ok, text: [en, es] });
const near = (a, b) => Math.abs(a - b) < 1e-9;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;
/** A tap target drawn in the scene. Every one has a labelled button or stepper that does the same job. */
const hit = (id, body) => `<g class="dsc-hit" data-hit="${id}">${body}</g>`;

// ---- Ratios: mix a drink to match an order ----
const JUICE = '#f07a10', WATER = '#d8f1fb';
const mixColor = (juice, water) => blend(WATER, JUICE, juice + water ? juice / (juice + water) : 0);
const mix = {
  host: 'bear',
  test: ['Pour and taste', 'Sirve y prueba'],
  front: () => ({ v: { juice: 2, water: 3 }, t: 1 }),
  start: () => ({ juice: 0, water: 0 }),
  controls: () => [
    { key: 'juice', name: ['Cups of juice', 'Tazas de jugo'], min: 0, max: 6 },
    { key: 'water', name: ['Cups of water', 'Tazas de agua'], min: 0, max: 6 },
  ],
  tap: (v, id) => ({ ...v, [id]: Math.min(6, v[id] + 1) }),
  check({ juice: a, water: b }, v) {
    if (!v.juice || !v.water) return say(false, 'This drink needs juice and water. Add some cups of both!', 'Esta bebida lleva jugo y agua. ¡Agrega tazas de los dos!');
    const made = [`You used ${plural(v.juice, 'cup', 'cups')} of juice and ${plural(v.water, 'cup', 'cups')} of water.`, `Usaste ${plural(v.juice, 'taza', 'tazas')} de jugo y ${plural(v.water, 'taza', 'tazas')} de agua.`];
    if (v.juice * b === v.water * a) return v.juice === a
      ? say(true, `It matches! ${made[0]} The order says juice first, so the first number is the juice.`, `¡Es igual! ${made[1]} El pedido dice jugo primero, así que el primer número es el jugo.`)
      : say(true, `It matches! ${made[0]} You made a bigger batch that tastes exactly the same!`, `¡Es igual! ${made[1]} ¡Hiciste más cantidad y sabe exactamente igual!`);
    const weak = v.juice * b < v.water * a;
    if (v.juice === b && v.water === a) return say(false, `${weak ? 'Too watery!' : 'Too strong!'} ${made[0]} Read the order again. Which drink comes first?`, `${weak ? '¡Tiene mucha agua!' : '¡Está muy fuerte!'} ${made[1]} Lee el pedido otra vez. ¿Qué bebida va primero?`);
    return say(false, `${weak ? 'Too watery!' : 'Too strong!'} ${made[0]} Check the colors, change one number, and try again.`, `${weak ? '¡Tiene mucha agua!' : '¡Está muy fuerte!'} ${made[1]} Mira los colores, cambia un número y prueba otra vez.`);
  },
  isRight: (task, choice) => choice.v.juice * task.water === choice.v.water * task.juice,
  from: () => ({ juice: 0, water: 0 }),
  to: (_task, choice) => choice.v,
  alt({ v, tested, task, covered }, lang) {
    const made = pick([`A pitcher with ${plural(v.juice, 'cup', 'cups')} of juice and ${plural(v.water, 'cup', 'cups')} of water.`, `Una jarra con ${plural(v.juice, 'taza', 'tazas')} de jugo y ${plural(v.water, 'taza', 'tazas')} de agua.`], lang);
    if (covered) return pick(['An empty pitcher. The sample drink is covered until you choose.', 'Una jarra vacía. La muestra está tapada hasta que elijas.'], lang);
    if (!tested) return made;
    const same = v.juice * task.water === v.water * task.juice;
    return `${made} ${same ? pick(['Its color matches the sample.', 'Su color es igual al de la muestra.'], lang) : pick(['Its color is different from the sample.', 'Su color es diferente al de la muestra.'], lang)}`;
  },
  draw({ task, v, t, covered, mood, cover, live }, lang) {
    const unit = 24, n = v.juice + v.water, left = 262, base = 318, mixed = mixColor(v.juice, v.water);
    const bands = [];
    let y = base;
    for (const [count, color] of [[v.juice, JUICE], [v.water, WATER]]) {
      for (let i = 0; i < Math.ceil(count); i++) {
        const h = unit * Math.min(1, count - i);
        y -= h;
        bands.push(rect(left, y, 116, h + 0.5, blend(color, mixed, t), 0, `stroke="${INK}" stroke-opacity="${r1(0.45 * (1 - t))}" stroke-width="1.5"`));
      }
    }
    const jug = (x, color, shade, id, name) => {
      const body = `<g transform="translate(${x} 0)">${path('M-38 318V206l14-26h48l14 26v112Z', color)}${path('M-24 180h48v-20h-48Z', shade)}${path('M16 204h22v114H16Z', shade, 'opacity=".55"')}${rect(-31, 236, 62, 40, '#fffdf7', 6)}${text(0, 263, pick(name, lang), { size: 19 })}</g>`;
      return live ? hit(id, body) : body;
    };
    const sample = covered
      ? `${path('M470 318 463 232h72l-7 86Z', '#2f4b66')}${text(499, 290, '?', { size: 40, fill: '#fff' })}`
      : `${path('M470 318 463 232h72l-7 86Z', mixColor(task.juice, task.water))}${path('M474 244h50', 'none', 'stroke="#fff" stroke-width="5" opacity=".55" stroke-linecap="round"')}`;
    return `<rect width="${W}" height="${H}" fill="#fdf0da"/><path d="M0 0H640V46Q600 76 560 46 520 76 480 46 440 76 400 46 360 76 320 46 280 76 240 46 200 76 160 46 120 76 80 46 40 76 0 46Z" fill="#c8673f"/>${[1, 3, 5, 7].map((i) => `<path d="M${i * 80} 0h80v46q-40 30-80 0Z" fill="#fff6e6"/>`).join('')}<path d="M0 46Q40 76 80 46 120 76 160 46 200 76 240 46 280 76 320 46 360 76 400 46 440 76 480 46 520 76 560 46 600 76 640 46" fill="none" stroke="${INK}" stroke-width="3"/>
      ${critter('bear', 582, 232, mood, 1.05)}<rect y="318" width="640" height="62" fill="#a9673d"/><path d="M0 318H640" stroke="${INK}" stroke-width="3"/><path d="M0 338H640" stroke="#8a4f2c" stroke-width="5"/>
      ${jug(64, '#f4a24b', '#d8792a', 'juice', ['Juice', 'Jugo'])}${jug(168, '#a9d6e6', '#6fb0c8', 'water', ['Water', 'Agua'])}
      <path d="M378 176q46-4 46 44t-46 54" fill="none" stroke="${INK}" stroke-width="13"/><path d="M378 176q46-4 46 44t-46 54" fill="none" stroke="#eef7fa" stroke-width="7"/><path d="M256 100 262 318H378L384 100Z" fill="#f7fcfd"/>
      <clipPath id="dsc-jug"><rect x="260" y="100" width="120" height="218"/></clipPath><g clip-path="url(#dsc-jug)">${n ? bands.join('') : ''}</g>
      ${path('M256 100 262 318H378L384 100', 'none', `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`)}
      ${sample}${cover ? '' : text(499, 224, pick(['Sample', 'Muestra'], lang), { size: 19, halo: '#fdf0da' })}${cover ? '' : text(320, 358, `${num(Math.round(v.juice))} + ${num(Math.round(v.water))}`, { size: 24, fill: '#fff' })}`;
  },
};

// ---- Mean: level the towers so the cart can cross ----
/** Share `total` crates into `n` towers of height `h`, left to right, until the crates run out. */
export const fillTo = (total, n, h) => {
  let left = total;
  return Array.from({ length: n }, () => { const k = Math.min(h, left); left -= k; return k; });
};
const sum = (a) => a.reduce((x, y) => x + y, 0);
const flat = (h) => h.every((k) => near(k, h[0]));
const level = {
  host: 'cat',
  test: ['Send the cart', 'Manda el carrito'],
  front: (task) => ({ v: { h: [...task.towers], held: -1 }, t: 0 }),
  start: (task) => ({ h: [...task.towers], held: -1 }),
  controls: () => [],
  /** First tap lifts a crate, second tap sets it down. */
  tap(v, id) {
    const i = Number(id);
    if (v.held < 0) return v.h[i] > 0 ? { h: v.h.map((k, j) => (j === i ? k - 1 : k)), held: i } : v;
    return { h: v.h.map((k, j) => (j === i ? k + 1 : k)), held: -1 };
  },
  buttons: (v) => v.h.map((k, i) => ({
    id: String(i),
    name: v.held < 0 ? [`Take from tower ${i + 1}`, `Quita de la torre ${i + 1}`] : [`Put on tower ${i + 1}`, `Pon en la torre ${i + 1}`],
    count: k,
    disabled: v.held < 0 && !k,
  })),
  settle: (v) => (v.held < 0 ? v : { h: v.h.map((k, j) => (j === v.held ? k + 1 : k)), held: -1 }),
  check(_task, v) {
    if (flat(v.h)) return say(true, `The cart crossed! Every tower is ${num(v.h[0])} crates high. You split ${num(sum(v.h))} crates evenly. That matching height is called the mean.`, `¡El carrito cruzó! Cada torre tiene ${num(v.h[0])} cajas. Repartiste ${num(sum(v.h))} cajas por igual. Esa altura pareja es la media.`);
    const i = v.h.findIndex((k, j) => j && k !== v.h[j - 1]);
    return say(false, `Stuck! Tower ${i} has ${num(v.h[i - 1])} and tower ${i + 1} has ${num(v.h[i])}. Try moving a crate from a taller tower to a shorter one.`, `¡Se atoró! La torre ${i} tiene ${num(v.h[i - 1])} y la torre ${i + 1} tiene ${num(v.h[i])}. Mueve una caja de una torre alta a una baja.`);
  },
  isRight: (task, choice) => near(choice.v, sum(task.towers) / task.towers.length),
  from: (task) => ({ h: [...task.towers], held: -1 }),
  to: (task, choice) => ({ h: fillTo(sum(task.towers), task.towers.length, choice.v), held: -1 }),
  alt: ({ v, tested }, lang) => `${pick(['Crate towers with heights', 'Torres de cajas con alturas'], lang)} ${v.h.map((k) => num(Math.round(k))).join(', ')}.${tested ? ` ${flat(v.h) ? pick(['The cart crosses.', 'El carrito cruza.'], lang) : pick(['The cart is stuck.', 'El carrito está atorado.'], lang)}` : ''}`,
  draw({ v, t, mood, cover, live }, lang) {
    const n = v.h.length, base = 322, top = Math.max(...v.h, 1), u = Math.min(26, 196 / top), w = Math.min(84, 470 / n), gap = 10, x0 = (W - n * (w + gap) + gap) / 2;
    const towers = v.h.map((k, i) => {
      const x = x0 + i * (w + gap);
      const boxes = Array.from({ length: Math.ceil(k - 1e-6) }, (_, j) => {
        const h = u * Math.min(1, k - j), y = base - j * u - h;
        return `${rect(x, y, w, h, j % 2 ? '#e2b06d' : '#edc389', 3, `stroke="${INK}" stroke-width="${u < 12 ? 1 : 2.5}"`)}${u >= 20 && h > 15 ? `<path d="M${r1(x + 9)} ${r1(y + h / 2)}h${r1(w - 18)}" stroke="#b67f3f" stroke-width="2.5"/>` : ''}`;
      }).join('');
      const deck = rect(x - 5, base - k * u - 9, w + 10, 9, '#2f7f7a', 2);
      const held = v.held === i ? `<g opacity=".95">${rect(x, base - k * u - 9 - u - 22, w, u, '#ffe093', 3)}</g>` : '';
      const body = `<rect x="${r1(x - 5)}" y="70" width="${r1(w + 10)}" height="${base - 70}" fill="#fff" fill-opacity="0"/>${boxes}${deck}${held}`;
      return `${live ? hit(i, body) : body}${cover ? '' : text(x + w / 2, 356, num(Math.round(k)), { size: 26, fill: '#fff' })}`;
    }).join('');
    // The cart rolls until the deck changes height.
    const stop = v.h.findIndex((k, j) => j && !near(k, v.h[j - 1]));
    const startX = x0 + w / 2, reach = (stop < 0 ? n - 1 : stop - 0.5) * (w + gap) - (stop < 0 ? 0 : 12);
    const cx = startX + Math.max(0, reach) * t, cy = base - v.h[0] * u - 9;
    const cart = `<g transform="translate(${r1(cx)} ${r1(cy)})">${critter('cat', 0, -50, mood, 0.56, '#c8673f')}${path('M-31-30h62l-7 22h-48Z', '#d94f3d')}<circle cx="-15" cy="-6" r="7" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="15" cy="-6" r="7" fill="#fff" stroke="${INK}" stroke-width="3"/></g>`;
    return `<rect width="${W}" height="${H}" fill="#d9eef2"/>${cloud(90, 66, 1)}${cloud(528, 54, 1.15)}<path d="M0 250Q120 196 250 246T500 236 640 226V330H0Z" fill="#bcd9b4"/><path d="M0 286Q160 250 320 288T640 276V330H0Z" fill="#94bf8d"/><rect y="322" width="640" height="58" fill="#4d7a55"/><path d="M0 322H640" stroke="${INK}" stroke-width="3"/>${towers}${cart}${v.held >= 0 ? text(W / 2, 34, pick(['Now pick a tower to put it on', 'Ahora elige dónde ponerla'], lang), { size: 24, halo: '#d9eef2' }) : ''}`;
  },
};

// ---- Parallelogram area: cut a rectangle of grass so it covers a leaning garden ----
const cover = {
  host: 'rabbit',
  test: ['Cut and cover', 'Corta y cubre'],
  front: () => ({ v: { w: 6, h: 3 }, t: 0 }),
  start: () => ({ w: 4, h: 2 }),
  controls: () => [
    { key: 'w', name: ['Grass width (feet)', 'Ancho del césped (pies)'], min: 1, max: 9 },
    { key: 'h', name: ['Grass height (feet)', 'Altura del césped (pies)'], min: 1, max: 6 },
  ],
  frame: (task) => { const u = task.base + task.shift > 11 ? 30 : 31; return { u, x: 34, y: 318, side: 34 + (task.base + task.shift + 0.8) * u }; },
  drag(task, v, p) {
    const f = cover.frame(task);
    return { w: clamp(Math.round((p.x - f.side) / f.u), 1, 9), h: clamp(Math.round((f.y - p.y) / f.u), 1, 6) };
  },
  check(task, v) {
    const { base: b, height: h } = task, slant = Math.hypot(h, task.shift), area = v.w * v.h, need = b * h;
    if (v.w === b && v.h === h) return say(true, `It fits with nothing left over! ${b} × ${h} = ${need} square feet. You only moved a piece, so the area stayed the same.`, `¡Cabe y no sobra nada! ${b} × ${h} = ${need} pies cuadrados. La pieza cortada se movió, así que el área no cambió.`);
    if (v.w === b && near(v.h, slant)) return say(false, `Too much! ${area - need} square feet stick out past the top. You used the slanted side, ${num(slant)}. How tall is the garden if you measure straight up?`, `¡Sobra! ${area - need} pies cuadrados quedan fuera por arriba. Usaste el lado inclinado, ${num(slant)}. ¿Cuánto mide el jardín en línea recta hacia arriba?`);
    if (v.w !== b) return say(false, `The grass is ${plural(Math.abs(v.w - b), 'foot', 'feet')} too ${v.w > b ? 'wide' : 'narrow'} for the bottom edge. Change the width and test again.`, `Al césped le ${v.w > b ? (v.w - b === 1 ? 'sobra' : 'sobran') : (b - v.w === 1 ? 'falta' : 'faltan')} ${plural(Math.abs(v.w - b), 'pie', 'pies')} de ancho en el borde de abajo. Cambia el ancho y prueba otra vez.`);
    return say(false, `The width fits. The grass is ${plural(Math.abs(v.h - h), 'foot', 'feet')} too ${v.h > h ? 'tall' : 'short'}. Change the height and test again.`, `El ancho es correcto. Al césped le ${v.h > h ? (v.h - h === 1 ? 'sobra' : 'sobran') : (h - v.h === 1 ? 'falta' : 'faltan')} ${plural(Math.abs(v.h - h), 'pie', 'pies')} de altura. Cambia la altura y prueba otra vez.`);
  },
  isRight: (task, choice) => choice.v === task.base * task.height,
  from: (task, choice) => ({ w: task.base, h: choice.v / task.base }),
  to: (task, choice) => ({ w: task.base, h: choice.v / task.base }),
  alt({ task, v, tested, covered }, lang) {
    const slant = num(Math.hypot(task.height, task.shift));
    const garden = pick([`A garden shaped like a parallelogram: base ${task.base} feet, height ${task.height} feet, slanted side ${slant} feet.`, `Un jardín con forma de paralelogramo: base ${task.base} pies, altura ${task.height} pies, lado inclinado ${slant} pies.`], lang);
    if (covered) return garden;
    const d = v.w * v.h - task.base * task.height;
    return `${garden} ${pick([`Grass ${num(v.w)} by ${num(v.h)} feet.`, `Césped de ${num(v.w)} por ${num(v.h)} pies.`], lang)}${tested ? ` ${near(d, 0) ? pick(['It covers the garden exactly.', 'Cubre el jardín exactamente.'], lang) : pick(['It does not fit the garden.', 'No cubre bien el jardín.'], lang)}` : ''}`;
  },
  draw({ task, v, t, covered, mood, cover: front, live }, lang) {
    const { base: b, height: h, shift: s } = task, f = cover.frame(task), { u } = f;
    const at = (x, y, dx = 0) => [f.x + dx + x * u, f.y - y * u];
    const garden = [at(0, 0), at(b, 0), at(b + s, h), at(s, h)];
    // First third: the rectangle moves onto the garden. Then the corner is cut and slides across.
    const move = clamp(t / 0.4, 0, 1), slide = clamp((t - 0.5) / 0.5, 0, 1), dx = (1 - move) * (f.side - f.x), cut = (s * v.h) / h;
    const main = [at(0, 0, dx), at(v.w, 0, dx), at(v.w, v.h, dx), at(Math.min(cut, v.w), v.h, dx)];
    const corner = [at(0, 0, dx + slide * v.w * u), at(Math.min(cut, v.w), v.h, dx + slide * v.w * u), at(0, v.h, dx + slide * v.w * u)];
    const shape = (pts, c) => poly(pts, c, `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" fill-opacity=".93"`);
    const grid = (x0, cols, rows, clip) => `<g clip-path="url(#${clip})" stroke="${INK}" stroke-opacity=".3" stroke-width="1.5">${Array.from({ length: Math.ceil(cols) + 1 }, (_, i) => `<path d="M${r1(x0 + i * u)} ${f.y}V${r1(f.y - rows * u)}"/>`).join('')}${Array.from({ length: Math.ceil(rows) + 1 }, (_, i) => `<path d="M${r1(x0)} ${r1(f.y - i * u)}H${r1(x0 + cols * u)}"/>`).join('')}</g>`;
    const clip = (id, pts) => `<clipPath id="${id}"><polygon points="${pts.map((p) => p.map(r1).join(',')).join(' ')}"/></clipPath>`;
    const grass = covered ? '' : `<g${live && !t ? ' class="dsc-drag"' : ''}>${clip('dsc-main', main)}${clip('dsc-corner', corner)}${shape(main, '#6fb05c')}${shape(corner, t > 0.4 ? '#a4d06f' : '#6fb05c')}${grid(f.x + dx, v.w, v.h, 'dsc-main')}${grid(f.x + dx + slide * v.w * u, v.w, v.h, 'dsc-corner')}${live && !t ? `<circle cx="${r1(f.side + v.w * u)}" cy="${r1(f.y - v.h * u)}" r="12" fill="#fff" stroke="${INK}" stroke-width="3"/>` : ''}</g>`;
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], left = mid(garden[0], garden[3]), foot = at(s, 0), peak = at(s, h);
    const ft = (n) => pick([`${num(n)} ft`, `${num(n)} pies`], lang);
    const labels = front ? '' : `<path d="M${foot.map(r1)}L${peak.map(r1)}" stroke="#fff" stroke-width="4" stroke-dasharray="8 6"/>${path(`M${r1(foot[0])} ${r1(foot[1] - 14)}h14v14`, 'none', 'stroke="#fff" stroke-width="3"')}
      ${text(mid(garden[0], garden[1])[0], f.y + 29, ft(b), { size: 24, fill: '#fff' })}${text(foot[0] + 9, (foot[1] + peak[1]) / 2 + 8, ft(h), { anchor: 'start', halo: t > 0.4 ? '#dff0d2' : '#e8cfb0' })}${text(left[0] - 8, left[1] - 10, ft(Math.hypot(h, s)), { anchor: 'end', size: 22, halo: '#e6f2dc' })}`;
    return `<rect width="${W}" height="${H}" fill="#e6f2dc"/><circle cx="586" cy="50" r="26" fill="#f6cf64"/>${cloud(430, 50, 0.9)}<path d="M0 318H640V380H0Z" fill="#8a5a38"/><path d="M0 318H640" stroke="${INK}" stroke-width="3"/>
      ${poly(garden, '#c0854f')}${grass}${t > 0.4 ? poly(garden, 'none', `stroke="${INK}" stroke-width="4" stroke-dasharray="10 7"`) : ''}${labels}<clipPath id="dsc-face"><circle cx="70" cy="72" r="54"/></clipPath><circle cx="70" cy="72" r="54" fill="#fffdf7"/><g clip-path="url(#dsc-face)">${critter('rabbit', 70, 88, mood, 0.72, '#c8673f')}</g><circle cx="70" cy="72" r="54" fill="none" stroke="${INK}" stroke-width="3"/>`;
  },
};

// ---- Absolute value: how much rope reaches from the surface ----
const SEA = 190, M = 17;
const depth = {
  host: 'cat',
  test: ['Test the ropes', 'Prueba las cuerdas'],
  front: () => ({ v: { diver: 1, bird: 1 }, t: 0 }),
  start: () => ({ diver: 1, bird: 1 }),
  controls: () => [
    { key: 'diver', name: ['Rope to the diver (meters)', 'Cuerda hasta el buzo (metros)'], min: -10, max: 10 },
    { key: 'bird', name: ['Rope to the bird (meters)', 'Cuerda hasta el pájaro (metros)'], min: -10, max: 10 },
  ],
  tap: (v, id) => ({ ...v, [id]: Math.min(10, v[id] + 1) }),
  check(task, v) {
    const who = { diver: ['the diver', 'el buzo'], bird: ['the bird', 'el pájaro'] };
    for (const key of ['diver', 'bird']) {
      const need = Math.abs(task[key]), [en, es] = who[key];
      if (v[key] < 0) return say(false, `The reel jams. No rope is ${num(v[key])} meters long. You can’t have a negative length. Try again for ${en}.`, `El carrete se traba. Ninguna cuerda mide ${num(v[key])} metros. Una longitud no puede ser negativa. Prueba otra vez con ${es}.`);
      if (v[key] < need) return say(false, `Too short! The rope to ${en} stops ${plural(need - v[key], 'meter', 'meters')} early. Count from 0.`, `¡Muy corta! A la cuerda le ${need - v[key] === 1 ? 'falta' : 'faltan'} ${plural(need - v[key], 'metro', 'metros')} para llegar ${key === 'diver' ? 'al buzo' : 'al pájaro'}. Cuenta desde 0.`);
      if (v[key] > need) return say(false, `Too long! The rope goes ${plural(v[key] - need, 'meter', 'meters')} past ${en}. Count from 0.`, `¡Muy larga! La cuerda se pasa ${plural(v[key] - need, 'metro', 'metros')} ${key === 'diver' ? 'del buzo' : 'del pájaro'}. Cuenta desde 0.`);
    }
    const [d, b] = [Math.abs(task.diver), Math.abs(task.bird)];
    return say(true, `Both ropes fit! The diver is at ${num(task.diver)}, and the rope is ${d} meters. The bird is at ${num(task.bird)}, and the rope is ${b} meters. That distance from 0 is the absolute value.`, `¡Las dos cuerdas llegan! El buzo está en ${num(task.diver)} y su cuerda mide ${d} metros. El pájaro está en ${num(task.bird)} y su cuerda mide ${b} metros. El valor absoluto es la distancia hasta 0.`);
  },
  isRight: (task, choice) => Math.abs(choice.v) === Math.max(...task.spots.map((s) => Math.abs(s.at))),
  from: () => ({}),
  to: () => ({}),
  alt({ task, v, tested, covered }, lang) {
    const sea = pick(['A number line up and down. Sea level is 0.', 'Una recta numérica vertical. El nivel del mar es 0.'], lang);
    const spots = task.spots || [{ name: ['Diver', 'Buzo'], at: task.diver }, { name: ['Bird', 'Pájaro'], at: task.bird }];
    const where = spots.map((s) => `${pick(s.name, lang)}: ${num(s.at)}.`).join(' ');
    if (!tested || covered) return `${sea} ${where}`;
    const ropes = task.spots ? spots.map((s) => Math.abs(s.at)) : [v.diver, v.bird];
    return `${sea} ${where} ${pick(['Rope lengths in meters:', 'Largo de las cuerdas en metros:'], lang)} ${ropes.map(num).join(', ')}.`;
  },
  draw({ task, v, t, covered, cover: front, chosen, live }, lang) {
    const Y = (n) => SEA - n * M;
    const ticks = [-10, -5, 0, 5, 10].map((n) => `<path d="M74 ${Y(n)}h20" stroke="${INK}" stroke-width="3"/>${text(66, Y(n) + 8, num(n), { anchor: 'end', size: 24, fill: n < 0 ? '#fff' : INK })}`).join('') + Array.from({ length: 21 }, (_, i) => `<path d="M79 ${Y(i - 10)}h10" stroke="${INK}" stroke-width="2"/>`).join('');
    const DRAW = {
      bird: (x, y) => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M-30 2Q-22-20 4-16q18 2 20 14 2 16-20 18-22 2-34-14Z" fill="#fff"/><path d="M-12-4Q-20-34 12-40 10-18 4-4Z" fill="#9fb3bf"/><path d="M23-4l15 5-15 5Z" fill="#e9a93a"/><circle cx="14" cy="-5" r="3" fill="${INK}" stroke="none"/></g>`,
      diver: (x, y) => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M14 2 46-3 62-14M14 8l32 6 18-3" stroke="#e9a93a" stroke-width="9" fill="none"/><path d="M-4-10H20q8 8 0 20H-4Z" fill="#d94f3d"/><rect x="0" y="-20" width="24" height="11" rx="5" fill="#f2c15b"/><circle cx="-14" cy="0" r="15" fill="#c98a5c"/><rect x="-28" y="-8" width="20" height="12" rx="5" fill="#d7f0f5"/></g>`,
      fish: (x, y) => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M20 0 40-14v28Z" fill="#d9772f"/><ellipse rx="26" ry="15" fill="#f0a04b"/><path d="M-4-14q10 14 0 28" fill="none"/><circle cx="-14" cy="-3" r="3" fill="${INK}" stroke="none"/></g>`,
      crab: (x, y) => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M-22 8l-12 8M-16 12l-8 9M22 8l12 8M16 12l8 9M-22-2l-12-10M22-2 34-12" fill="none"/><path d="M-42-24q14-4 14 10-14 4-14-10ZM42-24q-14-4-14 10 14 4 14-10Z" fill="#d94f3d"/><ellipse rx="25" ry="15" fill="#d94f3d"/><circle cx="-8" cy="-6" r="3" fill="${INK}" stroke="none"/><circle cx="8" cy="-6" r="3" fill="${INK}" stroke="none"/></g>`,
    };
    const rope = (x, at, len, mark) => {
      const need = Math.abs(at), dir = Math.sign(at), shown = Math.max(0, len) * t, ok = near(len, need);
      if (covered || t <= 0) return '';
      const reach = Math.min(shown, need);
      return `<path d="M${x} ${SEA}V${r1(Y(dir * reach))}" stroke="${INK}" stroke-width="9"/><path d="M${x} ${SEA}V${r1(Y(dir * reach))}" stroke="${mark ? '#ffe093' : '#fff6df'}" stroke-width="5"/>${t > 0.95 && len > 0 ? text(x + 14, Math.min(len, need) < 3 ? SEA + (at < 0 ? -14 : 34) : (SEA + Y(dir * Math.min(len, need))) / 2 + 8, `${num(len)} m`, { anchor: 'start', fill: ok ? INK : '#9c2f20', halo: '#fff' }) : ''}`;
    };
    // A rope that is too long shows in front of the animal, past it.
    const extra = (x, at, len) => (len * t > Math.abs(at) ? `<path d="M${x} ${Y(at)}V${r1(Y(Math.sign(at) * len * t))}" stroke="#fff" stroke-width="11"/><path d="M${x} ${Y(at)}V${r1(Y(Math.sign(at) * len * t))}" stroke="#c23b2a" stroke-width="6" stroke-dasharray="9 5"/>` : '');
    const reel = (id, x, len) => { const body = `<circle cx="${x}" cy="${SEA}" r="25" fill="#f2c15b" stroke="${INK}" stroke-width="3"/>${text(x, SEA + 8, num(len), { size: 24 })}`; return live ? hit(id, body) : body; };
    const spots = task.spots ? task.spots.map((s, i) => ({ ...s, x: [200, 350, 500][i], len: Math.abs(s.at) }))
      : [{ art: 'diver', at: task.diver, x: 250, len: v.diver }, { art: 'bird', at: task.bird, x: 470, len: v.bird }];
    const reels = !task.spots && !front && t <= 0 ? spots.map((s) => reel(s.art, s.x, s.len)).join('') : '';
    return `<rect width="${W}" height="${SEA}" fill="#dff1f7"/><circle cx="584" cy="48" r="25" fill="#f6cf64"/>${cloud(168, 48, 0.9)}<rect y="${SEA}" width="${W}" height="${H - SEA}" fill="#3f93aa"/><rect y="282" width="${W}" height="98" fill="#2f7690"/><path d="M0 366Q90 348 190 364T400 362 640 360V380H0Z" fill="#dcc38d"/>${[[600, 362], [128, 364], [420, 364]].map(([x, y]) => `<path d="M${x} ${y}q-12-22 2-42 12-20-2-38" stroke="#57a37f" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('')}
      <path d="M0 ${SEA}q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#fff" stroke-width="5"/>${front ? '' : `<rect x="76" y="14" width="16" height="352" rx="5" fill="#fff" stroke="${INK}" stroke-width="3"/>${ticks}`}
      ${spots.map((s) => rope(s.x, s.at, s.len, chosen === s.at)).join('')}${spots.map((s) => `${DRAW[s.art](s.x, Y(s.at))}${front ? '' : text(s.x + (s.art === 'diver' ? 78 : 50), Y(s.at) + 9, num(s.at), { anchor: 'start', size: 26, halo: '#fff' })}${covered ? '' : extra(s.x, s.at, s.len)}`).join('')}${reels}`;
  },
};

// ---- Equations: find what hides in the bag ----
const side = (task, x) => task.bags * x + task.plus;
const balance = {
  host: 'owl',
  test: ['Unlock the scale', 'Quita el seguro'],
  front: () => ({ v: { x: 1 }, t: 0 }),
  start: () => ({ x: 1 }),
  controls: () => [{ key: 'x', name: ['Stones in the bag (x)', 'Piedras en la bolsa (x)'], min: 0, max: 12 }],
  tap: (v) => ({ x: Math.min(12, v.x + 1) }),
  check(task, v) {
    const L = side(task, v.x), R = task.right;
    const sub = task.bags === 1 ? `${num(v.x)} + ${task.plus} = ${num(L)}` : `${task.bags} × ${num(v.x)} = ${num(L)}`;
    if (near(L, R)) return say(true, `It balances! ${sub}, and the other side is ${R}. So x = ${num(v.x)} is a solution because it makes the equation true.`, `¡Está en equilibrio! ${sub}, y el otro lado es ${R}. Entonces x = ${num(v.x)} es una solución: hace verdadera la ecuación.`);
    return say(false, `It tips ${L > R ? 'left' : 'right'}. ${sub}, but the other side is ${R}. So x = ${num(v.x)} isn’t a solution. Try a different number.`, `Se inclina a la ${L > R ? 'izquierda' : 'derecha'}. ${sub}, pero el otro lado es ${R}. Entonces x = ${num(v.x)} no es una solución. Prueba otro número.`);
  },
  isRight: (task, choice) => near(side(task, choice.v), task.right),
  from: (_task, choice) => ({ x: choice.v }),
  to: (_task, choice) => ({ x: choice.v }),
  alt({ task, v, tested, covered }, lang) {
    const left = pick([`${task.bags === 1 ? 'One bag' : `${task.bags} equal bags`} marked x${task.plus ? ` and ${task.plus} stones` : ''} on the left; ${task.right} stones on the right.`, `${task.bags === 1 ? 'Una bolsa marcada' : `${task.bags} bolsas iguales marcadas`} con x${task.plus ? ` y ${task.plus} piedras` : ''} a la izquierda; ${task.right} piedras a la derecha.`], lang);
    if (covered || !tested) return `${pick(['A locked balance scale.', 'Una balanza con seguro.'], lang)} ${left}`;
    const d = side(task, v.x) - task.right;
    return `${left} ${near(d, 0) ? pick(['The scale is level.', 'La balanza está nivelada.'], lang) : d > 0 ? pick(['The left side is down.', 'El lado izquierdo baja.'], lang) : pick(['The right side is down.', 'El lado derecho baja.'], lang)}`;
  },
  draw({ task, v, t, covered, mood, cover: front, live }, lang) {
    const diff = side(task, v.x) - task.right, a = (clamp(diff * 3, -13, 13) * t * Math.PI) / 180, arm = 190, px = 320, py = 128;
    const end = (k) => [px + k * arm * Math.cos(a), py - k * arm * Math.sin(a)];
    const L = [px - arm * Math.cos(a), py + arm * Math.sin(a)], Rr = end(1).map((n, i) => (i ? py - arm * Math.sin(a) : n));
    const stones = (n, cx, base, cols) => Array.from({ length: n }, (_, i) => `<ellipse cx="${r1(cx + ((i % cols) - (Math.min(cols, n) - 1) / 2) * 25)}" cy="${r1(base - 10 - Math.floor(i / cols) * 20)}" rx="12" ry="10" fill="${i % 2 ? '#8fa3b0' : '#a9bac4'}" stroke="${INK}" stroke-width="2.5"/>`).join('');
    const face = covered || front ? 'x' : num(Math.round(v.x));
    const bag = (x, y) => `<g transform="translate(${r1(x)} ${r1(y)})">${path('M-26 0Q-38-34-12-50H12Q38-34 26 0Z', '#e9a93a')}${path('M-14-50-20-64H20L14-50Z', '#f6cf64')}${path('M-15-50H15', 'none', 'stroke="#c8673f" stroke-width="6"')}${text(0, -14, face, { size: 28 })}</g>`;
    const pan = ([x, y], body) => { const b = y + 128; return `${path(`M${r1(x)} ${r1(y)}L${r1(x - 84)} ${r1(b)}M${r1(x)} ${r1(y)}L${r1(x + 84)} ${r1(b)}`, 'none', `stroke="${INK}" stroke-width="3"`)}${body(x, b)}${path(`M${r1(x - 92)} ${r1(b)}H${r1(x + 92)}Q${r1(x + 70)} ${r1(b + 24)} ${r1(x)} ${r1(b + 24)}T${r1(x - 92)} ${r1(b)}Z`, '#2f7f7a')}`; };
    const leftSide = (x, b) => {
      const spots = task.bags === 1 ? [x - 44] : Array.from({ length: task.bags }, (_, i) => x + (i - (task.bags - 1) / 2) * 56);
      const bags = spots.map((s) => bag(s, b)).join('');
      return `${live ? hit('x', bags) : bags}${task.plus ? stones(task.plus, x + 38, b, 3) : ''}`;
    };
    const eq = `${task.bags === 1 ? 'x' : `${task.bags}x`}${task.plus ? ` + ${task.plus}` : ''} = ${task.right}`;
    return `<rect width="${W}" height="${H}" fill="#f7ecd8"/><path d="M0 0H640V300H0Z" fill="#efe0c4"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${i * 88 + 12} 0V322" stroke="#e5d2b0" stroke-width="4"/>`).join('')}${leaf(16, 60, 30)}${leaf(30, 92, 64, '#94bf8d')}${leaf(600, 62, 130)}
      <rect y="334" width="640" height="46" fill="#a9673d"/><path d="M0 334H640" stroke="${INK}" stroke-width="3"/>${path('M308 128h24l10 206H298Z', '#3d6077')}${rect(252, 322, 136, 14, '#2b4a60', 6)}
      <path d="M${L.map(r1)}L${Rr.map(r1)}" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M${L.map(r1)}L${Rr.map(r1)}" stroke="#5f8aa3" stroke-width="10" stroke-linecap="round"/><circle cx="${px}" cy="${py}" r="13" fill="#f2c15b" stroke="${INK}" stroke-width="3"/>
      ${critter('owl', 320, 62, mood, 0.66, '#5f7a4d')}${pan(L, leftSide)}${pan(Rr, (x, b) => stones(task.right, x, b, 6))}${front ? '' : text(320, 367, eq, { size: 30, fill: '#fff' })}${!t && !front ? `<g>${text(W - 14, 30, pick(['Locked until you test', 'Con seguro hasta probar'], lang), { size: 20, anchor: 'end', weight: 700 })}</g>` : ''}`;
  },
};

export const SCENES = { mix, level, cover, depth, balance };

/** The transfer question's answer, worked out from its numbers. Never typed by hand. */
export function transferAnswer(tr) {
  const n = tr.numbers;
  switch (tr.rule) {
    case 'ratio': return n;
    case 'mean': return sum(n) / n.length;
    case 'product': return n[0] * n[1];
    case 'absolute': return Math.abs(n[0]);
    case 'solution': return tr.choices.findIndex((c) => near(c.a * n[0] + c.b, c.right));
    default: throw new Error(`Unknown rule ${tr.rule}`);
  }
}
/** Judge a committed answer: { ok, slip }, where slip is the feedback written for a known mistake. */
export function judgeTransfer(tr, given) {
  const want = transferAnswer(tr);
  const ok = tr.rule === 'ratio' ? given[0] > 0 && given[1] > 0 && near(given[0] * want[1], given[1] * want[0]) : near(given, want);
  const same = (m) => (tr.rule === 'ratio' ? near(given[0] * m.answer[1], given[1] * m.answer[0]) : Math.abs(given - m.answer) < 0.05);
  return { ok, slip: ok ? null : (tr.mistakes || []).find(same)?.text || null };
}
