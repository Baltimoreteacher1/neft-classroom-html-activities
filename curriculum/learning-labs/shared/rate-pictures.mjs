// Pictures for the quantity relationships: price × items, total ÷ shipment size, price ÷ items, unit conversion.
// Each shows the relationship itself (jumps on a number line, or a bar cut into equal parts), drawn only from the
// model's values, at the container's own width (300-480) so one unit is one pixel and labels stay readable.
// The two value cards stay across the top: dragging left or right on them changes the numbers (direct.mjs).
import { line, rect, dot, esc } from './models/draw.mjs';
import { fmt } from './models/util.mjs';

/** Where the two value cards sit in a picture w wide; direct.mjs drags across the same boxes. */
export const cardBoxes = (w) => [{ x: w * 0.02, w: w * 0.42 }, { x: w * 0.56, w: w * 0.42 }];

const say = (x, y, t, anchor = 'middle', size = 14) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}">${esc(t)}</text>`;
const note = (x, y, t, anchor = 'middle') => say(x, y, t, anchor, 12);
/** Whether a 12px label has room in this many pixels. */
const fits = (t, width) => String(t).length * 6.4 + 4 <= width;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const money = (v) => `$${v.toFixed(2)}`;
/** A price to the cent, marked ≈ when that rounds. */
const toCent = (v) => (Math.abs(v * 100 - Math.round(v * 100)) < 1e-7 ? money(v) : `≈${money(v)}`);
const many = (n, one, more) => (n === 1 ? one : more);

const cards = (w, left, op, right) => cardBoxes(w)
  .map((box, i) => rect(box.x, 8, box.w, 44, 'shape-light') + say(box.x + box.w / 2, 35, i ? right : left))
  .join('') + say(w / 2, 36, op);

/** A measured bracket from x1 to x2, its label above (side -1) or below (side 1), kept inside the picture. */
function bracket(w, x1, x2, y, label, side = 1) {
  const half = label.length * 3.5 + 2;
  return line(x1, y, x2, y) + line(x1, y - 5, x1, y + 5) + line(x2, y - 5, x2, y + 5)
    + note(clamp((x1 + x2) / 2, half, w - half), y + (side > 0 ? 17 : -8), label);
}

const part = (role, x, y, width, height, cls) => `<rect data-role="${role}" x="${x}" y="${y}" width="${width}" height="${height}" class="${cls}"/>`;

function receipt(w, price, items, total, es) {
  const x0 = 14, x1 = w - 14, y = 150, axis = total >= 20 ? Math.max(total, 50) : total;
  const sx = (v) => x0 + (v / axis) * (x1 - x0), jump = sx(price) - x0, lift = Math.min(48, 14 + jump / 3), each = fits(money(price), jump);
  let body = cards(w, es ? `${money(price)} cada uno` : `${money(price)} each`, '×', `${items}`) + line(x0, y, x1, y) + line(x0, y - 6, x0, y + 6);
  for (let i = 0; i < items; i++) {
    const from = sx(i * price), to = sx((i + 1) * price), mid = (from + to) / 2;
    body += `<path data-role="jump" d="M ${from} ${y} Q ${mid} ${y - 2 * lift} ${to} ${y}" fill="none" stroke="#266580" stroke-width="2.5"/>` + line(to, y - 5, to, y + 5);
    if (each) body += note(mid, y - lift - 6, money(price));
  }
  body += note(x0, y + 20, '$0', 'start') + dot(sx(total), y) + say(clamp(sx(total), 44, w - 44), y + 22, money(total));
  if (axis >= 50) body += line(sx(50), y - (each ? 14 : 62), sx(50), y + 8, 'dashed') + note(clamp(sx(50), 48, w - 48), y + 40, es ? 'presupuesto $50' : '$50 budget');
  body += say(w / 2, 214, es ? `${items} ${many(items, 'artículo', 'artículos')} × ${money(price)} = ${money(total)}` : `${items} ${many(items, 'item', 'items')} × ${money(price)} each = ${money(total)}`);
  if (!each) body += note(w / 2, 236, es ? `cada salto es ${money(price)}` : `each jump is ${money(price)}`);
  return { body, height: 248, label: es ? `Recta numérica: ${items} ${many(items, 'salto igual', 'saltos iguales')} de ${money(price)} ${many(items, 'llega', 'llegan')} a ${money(total)}.` : `Number line: ${items} equal ${many(items, 'jump', 'jumps')} of ${money(price)} ${many(items, 'reaches', 'reach')} ${money(total)}.` };
}

function shipments(w, total, size, quotient, es) {
  const whole = Math.floor(quotient + 1e-9), rest = Math.max(0, Math.round((total - whole * size) * 1e4) / 1e4);
  // Past 30 shipments one block stands for ten of them, so no block is a hairline.
  const group = whole > 30 ? 10 : 1, blocks = Math.floor(whole / group), extra = whole - blocks * group;
  const x0 = 14, x1 = w - 14, px = (v) => x0 + (v / total) * (x1 - x0);
  let body = cards(w, es ? `${fmt(total)} en total` : `${fmt(total)} total`, '÷', es ? `${fmt(size)} cada envío` : `${fmt(size)} each`);
  body += bracket(w, x0, x1, 88, `total ${fmt(total)}`, -1);
  const block = (from, to, label, i) => part('piece', px(from), 100, px(to) - px(from), 46, i % 2 ? 'shape-alt' : 'shape')
    + (fits(label, px(to) - px(from)) ? note((px(from) + px(to)) / 2, 127, label) : '');
  for (let i = 0; i < blocks; i++) body += block(i * group * size, (i + 1) * group * size, (i + 1) * group, i);
  if (extra) body += block(blocks * group * size, whole * size, `+${extra}`, blocks);
  if (rest > 1e-9) body += `<rect data-role="leftover" x="${px(whole * size)}" y="100" width="${px(total) - px(whole * size)}" height="46" class="shape-light" stroke-dasharray="5 4"/>`;
  if (blocks) body += bracket(w, x0, px(Math.min(total, group * size)), 158, group === 10 ? `10 × ${fmt(size)}` : es ? `${fmt(size)} cada uno` : `${fmt(size)} each`);
  const full = es ? `${whole} ${many(whole, 'envío completo', 'envíos completos')} de ${fmt(size)}` : `${whole} full ${many(whole, 'shipment', 'shipments')} of ${fmt(size)}`;
  const left = es ? `y sobran ${fmt(rest)}` : `and ${fmt(rest)} left over`;
  body += say(w / 2, 204, full);
  if (rest) {
    body += say(w / 2, 224, left)
      + note(w / 2, 248, es ? `Lo que sobra es ${fmt(rest)} de los ${fmt(size)}` : `The leftover is ${fmt(rest)} of the ${fmt(size)}`)
      + note(w / 2, 264, es ? 'que pide otro envío.' : 'needed for one more.');
  }
  if (group === 10) body += note(w / 2, 286, es ? 'cada bloque son 10 envíos' : 'each block is 10 shipments');
  const short = group === 10 && extra > 0;
  if (short) body += note(w / 2, 302, es ? `el bloque corto ${many(extra, 'es 1 envío', `son ${extra} envíos`)}` : `the short block is ${extra} ${many(extra, 'shipment', 'shipments')}`);
  const said = rest ? `${full} ${left}` : full;
  return { body, height: short ? 312 : 296, label: es ? `Barra: ${said}.` : `Bar model: ${said}.` };
}

function unitPrice(w, price, items, unit, es) {
  const x0 = 14, x1 = w - 14, width = (x1 - x0) / items, one = toCent(unit), each = fits(one, width);
  const paid = Number.isInteger(price) ? `$${price}` : money(price);
  let body = cards(w, es ? `${paid} en total` : `${paid} total`, '÷', es ? `${items} ${many(items, 'artículo', 'artículos')}` : `${items} ${many(items, 'item', 'items')}`);
  body += bracket(w, x0, x1, 88, es ? `paquete ${paid}` : `pack ${paid}`, -1);
  for (let i = 0; i < items; i++) body += part('part', x0 + i * width, 100, width, 40, i ? 'shape-light' : 'shape') + (each ? note(x0 + (i + 0.5) * width, 124, one) : '');
  body += bracket(w, x0, x0 + width, 150, es ? `1 artículo: ${one}` : `1 item: ${one}`);
  // The price of one item against the lab's reference offer: the shorter bar is the better buy.
  const reference = 10 / 6, top = Math.max(unit, reference), bar = (v) => (v / top) * (x1 - x0);
  body += note(x0, 196, es ? `tu paquete: ${one} cada uno` : `your pack: ${one} each`, 'start') + part('offer', x0, 202, bar(unit), 16, 'shape')
    + note(x0, 236, es ? `6 por $10: ${toCent(reference)} cada uno` : `6 for $10: ${toCent(reference)} each`, 'start') + part('offer', x0, 242, bar(reference), 16, 'shape-alt')
    + note(w / 2, 280, es ? 'Más corta = más barato por artículo.' : 'Shorter bar = cheaper per item.');
  const spoken = `${one.startsWith('≈') ? (es ? 'unos ' : 'about ') : ''}${money(unit)}`;
  return { body, height: 292, label: es ? `Diagrama de cinta: ${paid} en ${items} ${many(items, 'parte igual', 'partes iguales')}; 1 artículo corresponde a ${spoken}.` : `Tape diagram: ${paid} in ${items} equal ${many(items, 'part', 'parts')}, so 1 item matches ${spoken}.` };
}

function conversion(w, length, factor, value, feet, es) {
  const [from, to, fromOne, toOne] = feet
    ? (es ? ['pies', 'pulgadas', 'pie', 'pulgada'] : ['feet', 'inches', 'foot', 'inch'])
    : (es ? ['pulgadas', 'centímetros', 'pulgada', 'centímetro'] : ['inches', 'centimeters', 'inch', 'centimeter']);
  const [short, other] = feet ? (es ? ['pie', 'pulg'] : ['ft', 'in']) : (es ? ['pulg', 'cm'] : ['in', 'cm']);
  // Twelve pieces fill the frame, so a longer length is a longer bar.
  const x0 = 14, width = (w - 28) / 12, end = x0 + length * width;
  let body = cards(w, `${length} ${many(length, fromOne, from)}`, '×', `${factor}`);
  body += bracket(w, x0, end, 88, `${length} ${short} = ${fmt(value)} ${other}`, -1);
  for (let i = 0; i < length; i++) body += part('unit', x0 + i * width, 100, width, 40, i % 2 ? 'shape-alt' : 'shape') + (fits(factor, width) ? note(x0 + (i + 0.5) * width, 124, factor) : '');
  body += bracket(w, x0, x0 + width, 150, `1 ${short} = ${factor} ${other}`);
  body += say(w / 2, 196, `${length} ${many(length, fromOne, from)} × ${factor} = ${fmt(value)} ${many(value, toOne, to)}`)
    + note(w / 2, 220, es ? `Cada pieza igual es 1 ${short}.` : `Each equal piece is 1 ${short}.`);
  return { body, height: 232, label: es ? `Diagrama de cinta: ${length} ${many(length, fromOne, from)} corresponde a ${fmt(value)} ${many(value, toOne, to)}.` : `Tape diagram: ${length} ${many(length, fromOne, from)} matches ${fmt(value)} ${many(value, toOne, to)}.` };
}

export const QUANTITY_KINDS = ['decimal', 'division', 'rate', 'conversion'];

// 'budget' is the Unit 1 lab. Units 1 and 10 keep their earlier picture until Joel says otherwise.
export const drawsQuantity = (model) => QUANTITY_KINDS.includes(model.kind) && model.mode !== 'budget';

/** @returns {{body: string, label: string, width: number, height: number}} SVG contents and what a screen reader should hear. */
export function quantityPicture(model, [a, b], result, lang = 'en', width = 400) {
  const es = lang === 'es', w = clamp(width || 400, 300, 480);
  const picture = model.kind === 'decimal' ? receipt(w, a, b, result.value, es)
    : model.kind === 'division' ? shipments(w, a, b, result.value, es)
      : model.kind === 'rate' ? unitPrice(w, a, b, result.value, es)
        : conversion(w, a, b, result.value, model.mode === 'scale', es);
  return { ...picture, width: w };
}
