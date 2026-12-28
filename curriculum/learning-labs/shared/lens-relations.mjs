// Second views for the ratio, measurement, solid-figure and two-variable labs.
// Spanish here is an unreviewed draft.
import * as M from './lens-math.mjs';
import { line, rect, rows, svg, table, text } from './lens-kit.mjs';
import { SECOND } from './lens-second.mjs';
import { fmt, gcd } from './math.mjs';

const choice = (key, options) => ({ key, type: 'choice', options, value: options[0][0] });
const mark = (label, on, t) => (on ? `${label} (${t('yours', 'el tuyo')})` : String(label));
const picks = (c) => [...new Set([1, 2, 3, 4, c])].sort((x, y) => x - y);

/** Two number lines that share their positions: each tick on top matches the one below. */
function doubleLine(top, bottom, at, names) {
  const n = top.length - 1, sx = (i) => 22 + (272 * i) / n;
  let body = line(22, 44, 294, 44) + line(22, 92, 294, 92) + text(8, 18, names[0], 'start') + text(8, 132, names[1], 'start') + line(sx(at), 32, sx(at), 104, 'heavy-alt');
  const every = Math.ceil(n / 6);
  for (let i = 0; i <= n; i++) {
    body += line(sx(i), 39, sx(i), 49) + line(sx(i), 87, sx(i), 97);
    // The marked pair is always labelled; its neighbors give way so the numbers never touch.
    if (i === at || (i % every === 0 && Math.abs(i - at) >= every)) body += text(sx(i), 32, top[i], 'middle', 'tick') + text(sx(i), 114, bottom[i], 'middle', 'tick');
  }
  return body;
}

export const RELATIONS = {
  'ratio:compare': {
    title: ['Same white, which has more color?', 'Mismo blanco, ¿cuál tiene más color?'],
    intro: ['Scale both mixtures until they use the same amount of white paint. Then compare the color.', 'Multiplica ambas mezclas hasta que usen la misma cantidad de pintura blanca. Luego compara el color.'],
    controls: [],
    render({ values, t }) {
      const [a, b] = values, white = (b * 5) / gcd(b, 5), mine = (a * white) / b, ref = (3 * white) / 5;
      return table(t('Equivalent ratios with equal white', 'Razones equivalentes con el mismo blanco'), [t('Mixture', 'Mezcla'), t('Color (cups)', 'Color (tazas)'), t('White (cups)', 'Blanco (tazas)')], [
        [t(`Yours ${a}:${b}`, `La tuya ${a}:${b}`), `${a} × ${white / b} = ${mine}`, `${b} × ${white / b} = ${white}`],
        [t('Reference 3:5', 'Referencia 3:5'), `3 × ${white / 5} = ${ref}`, `5 × ${white / 5} = ${white}`],
      ]) + rows([mine === ref
        ? t(`Both use ${mine} cups of color for ${white} cups of white, so they are the same shade.`, `Ambas usan ${mine} tazas de color por ${white} tazas de blanco, así que son del mismo tono.`)
        : mine > ref ? t(`With ${white} cups of white, yours has ${mine - ref} more ${mine - ref === 1 ? 'cup' : 'cups'} of color, so it is stronger.`, `Con ${white} tazas de blanco, la tuya tiene ${mine - ref} ${mine - ref === 1 ? 'taza' : 'tazas'} más de color, así que es más intensa.`)
          : t(`With ${white} cups of white, yours has ${ref - mine} fewer ${ref - mine === 1 ? 'cup' : 'cups'} of color, so it is lighter.`, `Con ${white} tazas de blanco, la tuya tiene ${ref - mine} ${ref - mine === 1 ? 'taza' : 'tazas'} menos de color, así que es más clara.`)]);
    },
  },

  'growth:ratio-graph': {
    title: ['Ratio table', 'Tabla de razones'],
    intro: ['Each row is one point on the graph. Every row keeps the same ratio.', 'Cada fila es un punto de la gráfica. Todas las filas tienen la misma razón.'],
    controls: [],
    render({ values, t }) {
      const [a, , c] = values;
      return table(t('Carriages and passengers', 'Vagones y pasajeros'), [t('Carriages', 'Vagones'), t('Passengers', 'Pasajeros'), t('Point', 'Punto')],
        picks(c).map((k) => [mark(k, k === c, t), `${k} × ${a} = ${k * a}`, `(${k}, ${k * a})`]))
        + rows([t(`From the 1-carriage row, multiply both numbers by ${c}: 1 : ${a} = ${c} : ${a * c}.`, `Desde la fila de 1 vagón, multiplica ambos números por ${c}: 1 : ${a} = ${c} : ${a * c}.`)]);
    },
  },

  'growth:weather': {
    title: ['Which quantity depends on which?', '¿Qué cantidad depende de cuál?'],
    intro: ['You choose x, the independent variable. Then y, the dependent variable, follows from it.', 'Tú eliges x, la variable independiente. Luego y, la variable dependiente, resulta de ella.'],
    controls: [],
    render({ values, t }) {
      const [a, b, c] = values;
      return table(t('Table of the relationship', 'Tabla de la relación'), [t('x (you choose)', 'x (tú eliges)'), t('y (depends on x)', 'y (depende de x)')],
        [0, ...picks(c)].map((x) => [mark(x, x === c, t), `${a} × ${x} + ${b} = ${a * x + b}`]))
        + rows([t(`When x goes up by 1, y goes up by ${a}. When x is 0, y is ${b}.`, `Cuando x sube 1, y sube ${a}. Cuando x es 0, y es ${b}.`)]);
    },
  },

  'growth:fees': {
    title: ['Build the equation from a tape', 'Forma la ecuación con una cinta'],
    intro: ['The total is one starting amount plus x equal parts.', 'El total es una cantidad inicial más x partes iguales.'],
    controls: [],
    render({ values, t }) {
      const [a, b, c] = values, total = a * c + b, unit = 300 / total;
      let body = b ? rect(10, 12, b * unit, 40, 'shape-alt') + (b * unit >= 20 ? text(10 + (b * unit) / 2, 37, b) : '') : '';
      for (let i = 0; i < c; i++) body += rect(10 + (b + i * a) * unit, 12, a * unit, 40, 'shape') + (a * unit >= 20 ? text(10 + (b + (i + 0.5) * a) * unit, 37, a) : '');
      return svg(body + text(160, 76, t(`total ${total}`, `total ${total}`)), t(`Tape: start ${b}, then ${c} ${c === 1 ? 'part' : 'parts'} of ${a}`, `Cinta: inicio ${b} y luego ${c} ${c === 1 ? 'parte' : 'partes'} de ${a}`), 86, 320)
        + rows([t(`Blue: the starting amount, ${b}. Yellow: ${c} ${c === 1 ? 'part' : 'parts'} of ${a}.`, `Azul: la cantidad inicial, ${b}. Amarillo: ${c} ${c === 1 ? 'parte' : 'partes'} de ${a}.`), `y = ${a}x + ${b}`,
          t(`Work backward from the total: (${total} − ${b}) ÷ ${a} = ${c}, so x = ${c}.`, `Trabaja al revés desde el total: (${total} − ${b}) ÷ ${a} = ${c}, así que x = ${c}.`)]);
    },
  },

  'conversion:expedition': {
    title: ['Double number line', 'Recta numérica doble'],
    intro: ['The two lines share their marks. Matching marks name the same length in two units.', 'Las dos rectas comparten sus marcas. Las marcas alineadas nombran la misma longitud en dos unidades.'],
    controls: [choice('pair', [['metric', ['Inches and centimeters', 'Pulgadas y centímetros']], ['customary', ['Feet and inches', 'Pies y pulgadas']]])],
    render({ values, view, t }) {
      const [a, per] = values, metric = view.pair !== 'customary', rate = metric ? per : 12, end = Math.max(a, 2);
      const top = Array.from({ length: end + 1 }, (_, i) => i), bottom = top.map((i) => fmt(i * rate));
      const names = metric ? [t('inches', 'pulgadas'), t('centimeters', 'centímetros')] : [t('feet', 'pies'), t('inches', 'pulgadas')];
      const unit = metric ? t('centimeters', 'centímetros') : t('inches', 'pulgadas'), from = metric ? t(a === 1 ? 'inch' : 'inches', a === 1 ? 'pulgada' : 'pulgadas') : t(a === 1 ? 'foot' : 'feet', a === 1 ? 'pie' : 'pies');
      return svg(doubleLine(top, bottom, a, names), t(`Double number line: ${a} ${from} matches ${fmt(a * rate)} ${unit}`, `Recta numérica doble: ${a} ${from} corresponde a ${fmt(a * rate)} ${unit}`), 142, 320)
        + rows([`${a} ${from} = ${a} × ${fmt(rate)} = ${fmt(a * rate)} ${unit}`,
          metric ? t('This changes systems: customary to metric.', 'Esto cambia de sistema: del sistema usual al métrico.') : t(`Here the same number, ${a}, counts feet. Both units are customary, so this stays in one system.`, `Aquí el mismo número, ${a}, cuenta pies. Las dos unidades son del sistema usual, así que se queda en un sistema.`)]);
    },
  },

  'solid:net': {
    title: ['Inside and outside', 'Por dentro y por fuera'],
    intro: ['Volume counts the cubes that fill the box. Surface area covers the outside.', 'El volumen cuenta los cubos que llenan la caja. El área de la superficie cubre el exterior.'],
    controls: [choice('look', [['layers', ['Layers of cubes (volume)', 'Capas de cubos (volumen)']], ['faces', ['Faces (surface area)', 'Caras (área)']]])],
    render({ values, result, view, t }) {
      const [a, b, c] = values;
      if (result?.shape === 'pyramid' || view.look === 'faces') return SECOND['solid:surface'].render({ values, result, t });
      const u = Math.min(22, 200 / a, 180 / b), v = u;
      let body = '';
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) body += rect(10 + i * u, 8 + j * v, u - 1.5, v - 1.5, 'shape');
      return svg(body + text(10, 28 + b * v, t(`one layer: ${a} × ${b} = ${a * b} ${a * b === 1 ? 'cube' : 'cubes'}`, `una capa: ${a} × ${b} = ${a * b} ${a * b === 1 ? 'cubo' : 'cubos'}`), 'start'), t(`Top view of one layer, ${a} by ${b} cubes`, `Vista desde arriba de una capa de ${a} por ${b} cubos`), 40 + b * v, 320)
        + table(t('Stack the layers', 'Apila las capas'), [t('Layers', 'Capas'), t('Cubes', 'Cubos')], Array.from({ length: c }, (_, i) => [i + 1 === c ? t(`${c} (whole box)`, `${c} (caja completa)`) : String(i + 1), `${i + 1} × ${a * b} = ${(i + 1) * a * b}`]))
        + rows([t(`Volume: ${a} × ${b} × ${c} = ${a * b * c} cubic ${a * b * c === 1 ? 'unit' : 'units'}.`, `Volumen: ${a} × ${b} × ${c} = ${a * b * c} ${a * b * c === 1 ? 'unidad cúbica' : 'unidades cúbicas'}.`)]);
    },
  },
};
