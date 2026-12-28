// Lenses for labs whose motion figure redraws the model's own kind of picture (number line, coordinate
// plane, strips, cut shape, box plot) or cannot follow a menu choice (square-pyramid net).
// Each one shows the same numbers another way. Spanish here is an unreviewed draft.
import * as M from './lens-math.mjs';
import { line, rect, rows, svg, table, text } from './lens-kit.mjs';
import { fmt, statistics } from './math.mjs';
import { rel } from './models/util.mjs';

/** "2 units", "1 unit", "3/4 unit": the English and Spanish wording for an amount of num/den units. */
const units = (shown, num, den) =>
  num > den ? [`${shown} units`, `${shown} unidades`] : [`${shown} unit`, num === den ? `${shown} unidad` : `${shown} de unidad`];

const n = (x) => fmt(x).replace('-', '−');
const point = (x, y) => `(${n(x)}, ${n(y)})`;
const SIGN = { '>=': '≥', '>': '>', '<=': '≤', '<': '<' };

const jumpLens = (noun) => ({
  title: ['Jumps on a number line', 'Saltos en una recta numérica'],
  intro: [`Each jump is one ${noun[0]}. Count how many jumps fit in the supply.`, `Cada salto es un ${noun[1]}. Cuenta cuántos saltos caben en la cantidad.`],
  controls: [],
  render({ values, t }) {
    const [supply, num, den] = values, j = M.jumps(supply, num, den), sx = (v) => 16 + (v / supply) * 288;
    let body = line(16, 80, 304, 80) + line(304, 68, 304, 92, 'heavy');
    for (let v = 0; v <= supply; v++) body += line(sx(v), 74, sx(v), 86) + text(sx(v), 106, v, 'middle', 'tick');
    if (!Number.isInteger(supply)) body += text(304, 122, j.supply, 'end', 'tick');
    const arc = (from, to, colour, dash) => `<path d="M ${sx(from)} 80 Q ${(sx(from) + sx(to)) / 2} 34 ${sx(to)} 80" fill="none" stroke="${colour}" stroke-width="3"${dash ? ' stroke-dasharray="5 4"' : ''}/>`;
    const size = num / den;
    for (let i = 0; i < j.full; i++) body += arc(i * size, (i + 1) * size, '#1FA6A2') + (j.full <= 12 ? text(sx((i + 0.5) * size), 50, i + 1) : '');
    if (!j.exact) body += arc(j.full * size, supply, '#a84820', true);
    return svg(body, t(`Number line from 0 to ${j.supply} with ${j.full} full jumps of ${j.jump}`, `Recta numérica de 0 a ${j.supply} con ${j.full} saltos completos de ${j.jump}`), 128, 320)
      + rows([t(`Each jump is ${units(j.jump, num, den)[0]}. Full jumps: ${j.full}. They reach ${j.reached}.`, `Cada salto mide ${units(j.jump, num, den)[1]}. Saltos completos: ${j.full}. Llegan a ${j.reached}.`),
        j.exact ? t(`They land exactly on ${j.supply}, so ${j.supply} ÷ ${j.jump} = ${j.quotient}.`, `Caen exactamente en ${j.supply}, así que ${j.supply} ÷ ${j.jump} = ${j.quotient}.`)
          : t(`Left over: ${units(j.leftUnits, j.leftOver, 1)[0]}. That is ${j.leftOfJump} of a jump, so ${j.supply} ÷ ${j.jump} = ${j.quotient}.`, `Sobra ${units(j.leftUnits, j.leftOver, 1)[1]}. Eso es ${j.leftOfJump} de un salto, así que ${j.supply} ÷ ${j.jump} = ${j.quotient}.`)]);
  },
});

export const SECOND = {
  'inequality:entry': {
    title: ['Test table', 'Tabla de prueba'],
    intro: ['Try numbers on both sides of the boundary. Each row asks whether the number makes the rule true.', 'Prueba números a ambos lados del límite. Cada fila pregunta si el número hace verdadera la regla.'],
    controls: [],
    render({ values, result, t }) {
      const [bound, test] = values, symbol = result?.symbol || '>=', sign = SIGN[symbol];
      const body = M.testValues(bound, test).map((x) => {
        const tags = [x === bound && t('boundary', 'límite'), x === test && t('your test', 'tu prueba')].filter(Boolean).join(', ');
        return [`${n(x)}${tags ? ` (${tags})` : ''}`, `${n(x)} ${sign} ${n(bound)}`, M.holds(x, symbol, bound) ? t('Yes', 'Sí') : { v: 'No', cls: 'bad' }];
      });
      return table(t(`Which numbers make x ${sign} ${bound} true?`, `¿Qué números hacen verdadera x ${sign} ${bound}?`), [t('Value of x', 'Valor de x'), t('Put x in the rule', 'Sustituye x'), t('True?', '¿Verdadera?')], body)
        + rows([symbol.includes('=')
          ? t(`${bound} itself makes the rule true, so the circle at ${bound} is closed.`, `El ${bound} hace verdadera la regla, así que el círculo en ${bound} está relleno.`)
          : t(`${bound} itself does not make the rule true, so the circle at ${bound} is open.`, `El ${bound} no hace verdadera la regla, así que el círculo en ${bound} está vacío.`)]);
    },
  },

  'line:absolute': {
    title: ['Location and distance table', 'Tabla de posición y distancia'],
    intro: ['A location can be negative. A distance cannot. Compare the two columns.', 'Una posición puede ser negativa. Una distancia no. Compara las dos columnas.'],
    controls: [],
    render({ values, t }) {
      const [a, b] = values;
      const side = (x) => (x < 0 ? t('left of 0', 'a la izquierda del 0') : x > 0 ? t('right of 0', 'a la derecha del 0') : t('at 0', 'en el 0'));
      return table(t('Two locations on the line', 'Dos posiciones en la recta'), [t('Point', 'Punto'), t('Location', 'Posición'), t('Distance from 0', 'Distancia al 0'), t('Side', 'Lado')],
        [['A', a], ['B', b]].map(([name, x]) => [name, n(x), `|${n(x)}| = ${n(Math.abs(x))}`, side(x)]))
        + rows([t(`From A to B: |${n(a)} − (${n(b)})| = ${n(Math.abs(a - b))} units.`, `De A a B: |${n(a)} − (${n(b)})| = ${n(Math.abs(a - b))} unidades.`),
          a === b ? t('A and B are at the same location.', 'A y B están en la misma posición.') : t(`${n(Math.min(a, b))} < ${n(Math.max(a, b))}, because it is farther left.`, `${n(Math.min(a, b))} < ${n(Math.max(a, b))}, porque está más a la izquierda.`)]);
    },
  },

  'coordinates:distance': {
    title: ['Change table', 'Tabla de cambios'],
    intro: ['Find the change across and the change up or down. Then add them to get the street distance.', 'Halla el cambio horizontal y el vertical. Luego súmalos para obtener la distancia por las calles.'],
    controls: [],
    render({ values, t }) {
      const [a, b, c, d] = values, k = M.taxicab(a, b, c, d);
      return table(t('From A to B', 'De A a B'), [t('Point', 'Punto'), t('x (across)', 'x (horizontal)'), t('y (up or down)', 'y (vertical)')], [
        ['A', n(a), n(b)], ['B', n(c), n(d)],
        [t('Change', 'Cambio'), `|${n(c)} − (${n(a)})| = ${n(k.dx)}`, `|${n(d)} − (${n(b)})| = ${n(k.dy)}`],
      ]) + rows([t(`Street distance: ${k.dx} + ${k.dy} = ${k.total} units.`, `Distancia por las calles: ${k.dx} + ${k.dy} = ${k.total} unidades.`)]);
    },
  },

  'coordinates:reflect': {
    title: ['Sign table', 'Tabla de signos'],
    intro: ['A reflection keeps one coordinate and changes the sign of the other. Read across each row.', 'Una reflexión conserva una coordenada y cambia el signo de la otra. Lee cada fila.'],
    controls: [],
    render({ values, t }) {
      const [a, b, c, d] = values;
      const opposite = (v, axis) => (v === 0 ? t(`Same point, because ${axis} is 0`, `El mismo punto, porque ${axis} es 0`) : t(`${axis} changes sign`, `${axis} cambia de signo`));
      const is = (x, y) => c === x && d === y;
      const compare = is(a, b) ? t('Same point as A', 'El mismo punto que A')
        : is(a, -b) ? t('Matches the x-axis reflection', 'Coincide con la reflexión en el eje x')
          : is(-a, b) ? t('Matches the y-axis reflection', 'Coincide con la reflexión en el eje y')
            : is(-a, -b) ? t('Both signs change: two reflections', 'Cambian los dos signos: dos reflexiones')
              : t('Not a reflection of A', 'No es una reflexión de A');
      return table(t('A and its reflections', 'A y sus reflexiones'), [t('Point', 'Punto'), t('(x, y)', '(x, y)'), t('Compared with A', 'Comparado con A')], [
        ['A', point(a, b), t('Start', 'Inicio')],
        [t('A over the x-axis', 'A sobre el eje x'), point(a, -b), opposite(b, 'y')],
        [t('A over the y-axis', 'A sobre el eje y'), point(-a, b), opposite(a, 'x')],
        ['B', point(c, d), compare],
      ]);
    },
  },

  'area:polygon': {
    title: ['One triangle at a time', 'Un triángulo a la vez'],
    intro: ['The triangles are all the same size. Add one more row for each triangle.', 'Todos los triángulos son iguales. Agrega una fila por cada triángulo.'],
    controls: [],
    render({ values, t }) {
      const [sides, side] = values, apothem = side / (2 * Math.tan(Math.PI / sides)), one = (side * apothem) / 2;
      const sign = (x) => (rel(apothem) === '=' ? rel(x) : '≈');
      return table(t('Area so far', 'Área acumulada'), [t('Triangles', 'Triángulos'), t('Area (square units)', 'Área (unidades cuadradas)')],
        Array.from({ length: sides }, (_, i) => i + 1).map((k) => [k === sides ? t(`${k} (whole shape)`, `${k} (figura completa)`) : String(k), `${k} × ${fmt(one)} ${sign(k * one)} ${fmt(k * one)}`]))
        + rows([t(`One triangle: ${side} × ${fmt(apothem)} ÷ 2 ${sign(one)} ${fmt(one)}.`, `Un triángulo: ${side} × ${fmt(apothem)} ÷ 2 ${sign(one)} ${fmt(one)}.`)]);
    },
  },

  'fraction:ribbon': jumpLens(['piece', 'pedazo']),
  'fraction:field': jumpLens(['group', 'grupo']),

  'solid:surface': {
    title: ['Surface area as a tape', 'El área total como una cinta'],
    intro: ['The tape is the whole surface area. Each part is a group of faces, drawn to size.', 'La cinta es toda el área de la superficie. Cada parte es un grupo de caras, a escala.'],
    controls: [],
    render({ values, result, t }) {
      const [a, b, c] = values, pyramid = result?.shape === 'pyramid';
      if (pyramid && !result.validShape) return rows([t('These sizes do not make a pyramid, so there is no surface to split. Make the slant height longer.', 'Estas medidas no forman una pirámide, así que no hay superficie que dividir. Alarga la altura inclinada.')]);
      const parts = M.surfaceParts(a, b, c, pyramid), total = parts.reduce((s, p) => s + p.area, 0);
      let body = '', x = 10;
      parts.forEach((p, i) => {
        const w = (p.area / total) * 300;
        body += rect(x, 12, w, 44, ['shape', 'shape-alt', 'shape-light'][i]) + (w >= 34 ? text(x + w / 2, 39, fmt(p.area)) : '');
        x += w;
      });
      return svg(body + text(160, 82, t(`${fmt(total)} square units`, `${fmt(total)} unidades cuadradas`)), t(`Tape split into ${parts.map((p) => fmt(p.area)).join(', ')}`, `Cinta dividida en ${parts.map((p) => fmt(p.area)).join(', ')}`), 92, 320)
        + rows([...parts.map((p) => `${t(...p.name)}: ${p.faces === 1 ? '' : `${p.faces} × `}(${p.sides[0]} × ${p.sides[1]}${p.triangle ? ' ÷ 2' : ''}) = ${fmt(p.area)}`),
          t(`Total: ${parts.map((p) => fmt(p.area)).join(' + ')} = ${fmt(total)} square units.`, `Total: ${parts.map((p) => fmt(p.area)).join(' + ')} = ${fmt(total)} unidades cuadradas.`)]);
    },
  },

  'data:spread': {
    title: ['Five numbers in a table', 'Los cinco números en una tabla'],
    intro: ['Put the values in order. Then each measure is one row with the work shown.', 'Ordena los valores. Luego cada medida es una fila con su cálculo.'],
    controls: [],
    render({ values, t }) {
      const s = statistics(values), half = Math.floor(s.sorted.length / 2), list = (xs) => xs.map(n).join(', ');
      const lower = list(s.sorted.slice(0, half)), upper = list(s.sorted.slice(Math.ceil(s.sorted.length / 2)));
      return `<p><strong>${t('In order', 'En orden')}:</strong> ${list(s.sorted)}</p>` + table(t('Measures of spread', 'Medidas de dispersión'), [t('Measure', 'Medida'), t('Value', 'Valor'), t('How to find it', 'Cómo hallarlo')], [
        [t('Least', 'Mínimo'), n(s.min), t('First value in order', 'El primer valor en orden')],
        ['Q1', n(s.q1), t(`Median of the lower half: ${lower}`, `Mediana de la mitad inferior: ${lower}`)],
        [t('Median', 'Mediana'), n(s.median), t('Middle of the ordered list', 'El centro de la lista ordenada')],
        ['Q3', n(s.q3), t(`Median of the upper half: ${upper}`, `Mediana de la mitad superior: ${upper}`)],
        [t('Greatest', 'Máximo'), n(s.max), t('Last value in order', 'El último valor en orden')],
        [t('Range', 'Rango'), n(s.range), `${n(s.max)} − ${n(s.min)}`],
        [t('IQR', 'RIC'), n(s.iqr), `${n(s.q3)} − ${n(s.q1)}`],
      ]);
    },
  },
};
