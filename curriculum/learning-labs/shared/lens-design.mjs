// Second views for the Unit 1 and Unit 10 labs: budget, tile patterns, mirror points, design rectangles.
// Spanish here is an unreviewed draft.
import { rect, rows, svg, table, text } from './lens-kit.mjs';

const choice = (key, options) => ({ key, type: 'choice', options, value: options[0][0] });
/** Money is worked in cents so quarter prices never pick up floating-point dust. */
const money = (cents) => `$${(cents / 100).toFixed(2)}`;
const BUDGET = 5000;

export const DESIGN = {
  'decimal:budget': {
    title: ['Tape diagram or table', 'Diagrama de cinta o tabla'],
    intro: ['The same order, shown as equal parts or as a running total.', 'El mismo pedido, como partes iguales o como un total que va creciendo.'],
    controls: [choice('tool', [['tape', ['Tape diagram', 'Diagrama de cinta']], ['table', ['Table', 'Tabla']]])],
    render({ values, view, t }) {
      const [price, count] = values, each = Math.round(price * 100), total = each * count, left = BUDGET - total;
      const items = t(count === 1 ? 'item' : 'items', count === 1 ? 'artículo' : 'artículos');
      let body;
      if (view.tool === 'table') {
        body = table(t('Running total', 'Total acumulado'), [t('Items', 'Artículos'), t('Cost', 'Costo')], Array.from({ length: count }, (_, i) => [String(i + 1), money(each * (i + 1))]))
          + rows([t(`Each new row adds ${money(each)}.`, `Cada fila nueva suma ${money(each)}.`)]);
      } else {
        const unit = 300 / count;
        const parts = Array.from({ length: count }, (_, i) => rect(10 + i * unit, 12, unit - 2, 40) + (unit >= 50 ? text(10 + (i + 0.5) * unit - 1, 37, money(each)) : '')).join('');
        body = svg(parts + text(160, 76, t(`total ${money(total)}`, `total ${money(total)}`)), t(`Tape diagram: ${count} equal ${count === 1 ? 'part' : 'parts'} of ${money(each)}`, `Diagrama de cinta: ${count} ${count === 1 ? 'parte igual' : 'partes iguales'} de ${money(each)}`), 86, 320)
          + rows([t(`${count} equal ${count === 1 ? 'part' : 'parts'}. Each part is one item: ${money(each)}.`, `${count} ${count === 1 ? 'parte igual' : 'partes iguales'}. Cada parte es un artículo: ${money(each)}.`)]);
      }
      return body + rows([`${count} × ${money(each)} = ${money(total)} (${count} ${items})`,
        left > 0 ? t(`With $50.00, ${money(left)} is left.`, `Con $50.00, sobran ${money(left)}.`)
          : left === 0 ? t('This order uses exactly $50.00.', 'Este pedido usa exactamente $50.00.')
            : t(`With $50.00, you need ${money(-left)} more.`, `Con $50.00, faltan ${money(-left)}.`)]);
    },
  },

  'growth:tiles': {
    title: ['Tiles and a table', 'Baldosas y una tabla'],
    intro: ['Build the pattern with tiles. Each step adds one more group of the same size.', 'Construye el patrón con baldosas. Cada paso agrega un grupo más del mismo tamaño.'],
    controls: [],
    render({ values, t }) {
      const [a, b, c] = values, total = a * c + b, size = 20;
      const startCols = Math.ceil(b / 4), shift = startCols ? startCols * size + 14 : 0;
      let body = '';
      for (let i = 0; i < b; i++) body += rect(4 + Math.floor(i / 4) * size, 4 + (i % 4) * size, size - 3, size - 3, 'shape-alt');
      for (let n = 0; n < c; n++) for (let i = 0; i < a; i++) body += rect(4 + shift + n * size, 4 + i * size, size - 3, size - 3);
      const height = Math.max(a, Math.min(b, 4)) * size + 8, width = shift + c * size + 8;
      const picture = svg(body, t(`Step ${c}: ${b} starting ${b === 1 ? 'tile' : 'tiles'} and ${c} ${c === 1 ? 'group' : 'groups'} of ${a}`, `Paso ${c}: ${b} ${b === 1 ? 'baldosa inicial' : 'baldosas iniciales'} y ${c} ${c === 1 ? 'grupo' : 'grupos'} de ${a}`), height, Math.max(width, 160));
      return picture
        + rows([t(`Blue: ${b} to start. Yellow: one column of ${a} for each step.`, `Azul: ${b} al inicio. Amarillo: una columna de ${a} por cada paso.`)])
        + table(t('Table of values', 'Tabla de valores'), [t('Step', 'Paso'), t('Start + added', 'Inicio + agregadas'), t('Tiles', 'Baldosas')], Array.from({ length: c }, (_, i) => [String(i + 1), `${b} + ${a} × ${i + 1}`, String(b + a * (i + 1))]))
        + rows([t(`Pattern rule: add ${a} each step. At step ${c} there ${total === 1 ? 'is' : 'are'} ${total} ${total === 1 ? 'tile' : 'tiles'}.`, `Regla del patrón: suma ${a} en cada paso. En el paso ${c} hay ${total} ${total === 1 ? 'baldosa' : 'baldosas'}.`)]);
    },
  },

  'coordinates:symmetry': {
    title: ['Mirror check table', 'Tabla para comprobar el reflejo'],
    intro: ['Choose a mirror line. Compare the coordinates of A, its mirror image and B.', 'Elige una línea de reflejo. Compara las coordenadas de A, su imagen y B.'],
    controls: [choice('mirror', [['y', ['Mirror on the y-axis', 'Reflejo en el eje y']], ['x', ['Mirror on the x-axis', 'Reflejo en el eje x']]])],
    render({ values, view, t }) {
      const [a, b, c, d] = values, overY = view.mirror !== 'x';
      // 0 - n keeps a reflected zero from printing as -0.
      const image = overY ? [0 - a, b] : [a, 0 - b], away = Math.abs(overY ? a : b);
      const axis = overY ? t('y-axis', 'eje y') : t('x-axis', 'eje x');
      const units = t(away === 1 ? 'unit' : 'units', away === 1 ? 'unidad' : 'unidades');
      const keep = overY
        ? t(`y stays ${b}. x changes from ${a} to ${image[0]}.`, `y sigue siendo ${b}. x cambia de ${a} a ${image[0]}.`)
        : t(`x stays ${a}. y changes from ${b} to ${image[1]}.`, `x sigue siendo ${a}. y cambia de ${b} a ${image[1]}.`);
      return table(t('Coordinates', 'Coordenadas'), [t('Point', 'Punto'), 'x', 'y'], [['A', String(a), String(b)], [t('Image of A', 'Imagen de A'), String(image[0]), String(image[1])], ['B', String(c), String(d)]])
        + rows(away === 0
          ? [t(`A is on the ${axis}, so A is its own mirror image.`, `A está en el ${axis}, así que A es su propia imagen.`)]
          : [keep, t(`A and its image are each ${away} ${units} from the ${axis}, on opposite sides.`, `A y su imagen están a ${away} ${units} del ${axis}, en lados opuestos.`)])
        + rows([c === image[0] && d === image[1]
          ? t(`B is the mirror image of A over the ${axis}.`, `B es la imagen de A reflejada sobre el ${axis}.`)
          : t(`B is not the mirror image of A over the ${axis}. It would need to be at (${image[0]}, ${image[1]}).`, `B no es la imagen de A sobre el ${axis}. Tendría que estar en (${image[0]}, ${image[1]}).`)]);
    },
  },

  'array:design': {
    title: ['Other designs with the same tiles', 'Otros diseños con las mismas baldosas'],
    intro: ['The same tiles can make other rectangles. Predict which one has the smallest perimeter, then check.', 'Las mismas baldosas pueden formar otros rectángulos. Predice cuál tiene el perímetro más pequeño y luego compruébalo.'],
    controls: [choice('show', [['mine', ['My rectangle', 'Mi rectángulo']], ['all', ['All rectangles', 'Todos los rectángulos']]])],
    render({ values, view, t }) {
      const [a, b] = values, n = a * b, low = Math.min(a, b);
      const pairs = [];
      for (let r = 1; r * r <= n; r++) if (n % r === 0) pairs.push([r, n / r]);
      const all = view.show === 'all';
      const shown = all ? pairs : pairs.filter(([x]) => x === low);
      const [r, s] = pairs[pairs.length - 1];
      const count = t(`${n} ${n === 1 ? 'tile' : 'tiles'}`, `${n} ${n === 1 ? 'baldosa' : 'baldosas'}`);
      const body = table(t(`Rectangles made from ${count}`, `Rectángulos hechos con ${count}`), [t('Sides', 'Lados'), t('Perimeter (distance around)', 'Perímetro (distancia alrededor)'), t('Yours?', '¿El tuyo?')],
        shown.map(([x, y]) => [`${x}\u00a0×\u00a0${y}`, t(`${2 * (x + y)} units`, `${2 * (x + y)} unidades`), x === low ? t('yes', 'sí') : '']));
      if (!all) return body + rows([t(`Find another way to arrange ${count}. Then choose “All rectangles”.`, `Busca otra forma de acomodar ${count}. Luego elige “Todos los rectángulos”.`)]);
      const best = r === s ? t('It is a square.', 'Es un cuadrado.') : t('It is the closest to a square.', 'Es el más parecido a un cuadrado.');
      return body + rows([pairs.length === 1
        ? t(`Only one rectangle works: ${r} × ${s}.`, `Solo funciona un rectángulo: ${r} × ${s}.`)
        : t(`The smallest perimeter is ${2 * (r + s)} units, for ${r} × ${s}. ${best}`, `El perímetro más pequeño mide ${2 * (r + s)} unidades, con ${r} × ${s}. ${best}`),
      t('Turning a rectangle a quarter turn swaps its sides. It is the same design.', 'Si giras un rectángulo un cuarto de vuelta, los lados se intercambian. Es el mismo diseño.')]);
    },
  },
};
