// Second views for the number-sense and statistics labs: data, division, factors, powers, distribution.
// Spanish here is an unreviewed draft.
import * as M from './lens-math.mjs';
import { line, rect, rows, svg, table, text } from './lens-kit.mjs';
import { fmt, gcd } from './math.mjs';
import { rel } from './models/util.mjs';

const near = (x) => `${rel(x) === '=' ? '' : '≈ '}${fmt(x)}`;
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (x) => String(x).replace(/\d/g, (d) => SUP[d]);
const times = (list) => list.join(' × ');
const choice = (key, options) => ({ key, type: 'choice', options, value: options[0][0] });
/** Long lists keep their first four and last two terms. */
const shorten = (list) => (list.length > 8 ? [...list.slice(0, 4), '…', ...list.slice(-2)] : list).join(', ');

export const NUMBER = {
  'data:box': {
    title: ['Four quarters of the list', 'Cuatro cuartos de la lista'],
    intro: ['Cut the ordered list at the median, then cut each half again. Each part of the box plot is one of these quarters.', 'Corta la lista ordenada en la mediana y luego corta cada mitad. Cada parte del diagrama de caja es uno de estos cuartos.'],
    controls: [],
    render({ values, t }) {
      const names = [t('1st quarter (left whisker)', '1.er cuarto (bigote izquierdo)'), t('2nd quarter (box)', '2.º cuarto (caja)'), t('3rd quarter (box)', '3.er cuarto (caja)'), t('4th quarter (right whisker)', '4.º cuarto (bigote derecho)')];
      const q = M.quarters(values);
      return table(t('Ordered values, two in each quarter', 'Valores ordenados, dos en cada cuarto'), [t('Part', 'Parte'), t('Values', 'Valores'), t('From – to', 'De – a'), t('Width', 'Ancho')],
        q.map((g, i) => [names[i], g.list.join(', '), `${fmt(g.from)} – ${fmt(g.to)}`, fmt(g.width)]))
        + rows([t(`The median is ${fmt(q[1].to)}. Every quarter holds ${q[0].list.length} values.`, `La mediana es ${fmt(q[1].to)}. Cada cuarto tiene ${q[0].list.length} valores.`),
          t('A wider part does not hold more values. It covers a longer stretch of the number line.', 'Una parte más ancha no tiene más valores. Abarca un tramo más largo de la recta numérica.')]);
    },
  },

  'data:mean-mad': {
    title: ['Distances from the mean', 'Distancias desde la media'],
    intro: ['The mean is the fair share. Measure how far each value is from it.', 'La media es el reparto justo. Mide qué tan lejos está cada valor de ella.'],
    controls: [],
    render({ values, t }) {
      const d = M.deviations(values), count = values.length;
      const side = { below: t('below', 'debajo'), above: t('above', 'encima'), equal: t('at the mean', 'en la media') };
      return `<p><strong>${t('Mean (fair share)', 'Media (reparto justo)')}:</strong> ${d.sum} ÷ ${count} ${rel(d.mean) === '=' ? '=' : '≈'} ${fmt(d.mean)}</p>`
        + table(t('How far is each value?', '¿Qué tan lejos está cada valor?'), [t('Value', 'Valor'), t('Side', 'Lado'), t('Distance', 'Distancia')], d.list.map((x) => [String(x.v), side[x.side], near(x.distance)]))
        + rows([t(`Below the mean the distances total ${near(d.below)}. Above it they total ${near(d.above)}. They always match.`, `Debajo de la media las distancias suman ${near(d.below)}. Encima suman ${near(d.above)}. Siempre coinciden.`),
          t(`MAD = (${near(d.below)} + ${near(d.above)}) ÷ ${count} ${rel(d.mad) === '=' ? '=' : '≈'} ${fmt(d.mad)}`, `DAM = (${near(d.below)} + ${near(d.above)}) ÷ ${count} ${rel(d.mad) === '=' ? '=' : '≈'} ${fmt(d.mad)}`)]);
    },
  },

  'division:shipments': {
    title: ['Make the divisor whole, then take groups', 'Vuelve entero el divisor y saca grupos'],
    intro: ['Divide with numbers: take as many large groups as you can, then smaller ones.', 'Divide con números: saca todos los grupos grandes que puedas y después grupos más pequeños.'],
    controls: [],
    render({ values, t }) {
      const [a, b] = values, p = M.partialQuotients(a, b);
      const scaled = p.scale === 1
        ? t(`The divisor ${fmt(b)} is already a whole number.`, `El divisor ${fmt(b)} ya es un número entero.`)
        : t(`Multiply both by ${p.scale}: ${fmt(a)} ÷ ${fmt(b)} has the same quotient as ${fmt(p.dividend)} ÷ ${p.divisor}.`, `Multiplica ambos por ${p.scale}: ${fmt(a)} ÷ ${fmt(b)} tiene el mismo cociente que ${fmt(p.dividend)} ÷ ${p.divisor}.`);
      const list = p.steps.length
        ? table(t(`Groups of ${p.divisor} from ${fmt(p.dividend)}`, `Grupos de ${p.divisor} de ${fmt(p.dividend)}`), [t('Groups', 'Grupos'), t('Amount taken', 'Cantidad que sacas'), t('Left', 'Queda')], p.steps.map((s) => [String(s.groups), `${s.groups} × ${p.divisor} = ${fmt(s.taken)}`, fmt(s.left)]))
        : '';
      // One row needs no sum: "10 = 10 groups" reads as a mistake.
      const sum = p.steps.length > 1 ? `${p.steps.map((s) => s.groups).join(' + ')} = ${p.quotient}` : String(p.quotient);
      const end = p.remainder === 0
        ? t(`${sum} ${p.quotient === 1 ? 'group' : 'groups'}, nothing left. ${fmt(a)} ÷ ${fmt(b)} = ${p.quotient}.`, `${sum} ${p.quotient === 1 ? 'grupo' : 'grupos'} y no sobra nada. ${fmt(a)} ÷ ${fmt(b)} = ${p.quotient}.`)
        : t(`Whole groups: ${p.quotient}. Left over: ${fmt(p.originalRemainder)} of the supply. So ${fmt(a)} ÷ ${fmt(b)} ${rel(a / b) === '=' ? '=' : '≈'} ${fmt(a / b)}.`, `Grupos completos: ${p.quotient}. Sobra ${fmt(p.originalRemainder)} de la cantidad. Entonces ${fmt(a)} ÷ ${fmt(b)} ${rel(a / b) === '=' ? '=' : '≈'} ${fmt(a / b)}.`);
      const back = p.scale > 1 && p.remainder !== 0 ? [t(`The ${fmt(p.remainder)} left belongs to the scaled problem: ${fmt(p.remainder)} ÷ ${p.scale} = ${fmt(p.originalRemainder)}.`, `El ${fmt(p.remainder)} que queda es del problema multiplicado: ${fmt(p.remainder)} ÷ ${p.scale} = ${fmt(p.originalRemainder)}.`)] : [];
      return rows([scaled]) + list + rows([...back, end]);
    },
  },

  'factors:gcf': {
    title: ['One rectangle, two parts', 'Un rectángulo, dos partes'],
    intro: ['The GCF is the tallest height that both numbers can share with whole-number widths.', 'El MCD es la mayor altura que ambos números pueden compartir con anchos enteros.'],
    controls: [],
    render({ values, t }) {
      const [a, b] = values, g = gcd(a, b), wa = a / g, wb = b / g, cut = 10 + (300 * wa) / (wa + wb);
      const body = rect(10, 26, cut - 10, 60, 'shape') + rect(cut, 26, 310 - cut, 60, 'shape-alt')
        + text(10, 18, t(`height ${g}`, `altura ${g}`), 'start') + text(10, 108, t(`width ${wa}`, `ancho ${wa}`), 'start') + text(310, 108, t(`width ${wb}`, `ancho ${wb}`), 'end') + line(cut, 20, cut, 92, 'heavy');
      return svg(body, t(`Rectangle of height ${g} split into widths ${wa} and ${wb}`, `Rectángulo de altura ${g} dividido en anchos ${wa} y ${wb}`), 118, 320)
        + rows([t(`Yellow area: ${g} × ${wa} = ${a}. Blue area: ${g} × ${wb} = ${b}.`, `Área amarilla: ${g} × ${wa} = ${a}. Área azul: ${g} × ${wb} = ${b}.`),
          `${a} + ${b} = ${g}(${wa} + ${wb})`,
          g === 1 ? t('The GCF is 1, so no taller rectangle works.', 'El MCD es 1, así que no sirve un rectángulo más alto.') : t(`${wa} and ${wb} share no factor except 1, so the height cannot be taller.`, `${wa} y ${wb} no comparten ningún factor salvo 1, así que la altura no puede ser mayor.`)]);
    },
  },

  'factors:lcm': {
    title: ['Two ways to find the LCM', 'Dos formas de hallar el mcm'],
    intro: ['List multiples until the two lists meet, or build the LCM from prime factors.', 'Haz listas de múltiplos hasta que coincidan, o forma el mcm con factores primos.'],
    controls: [choice('way', [['multiples', ['List multiples', 'Listar múltiplos']], ['primes', ['Prime factors', 'Factores primos']]])],
    render({ values, view, t }) {
      const [a, b] = values, primes = M.lcmFactors(a, b), lcm = primes.reduce((p, x) => p * x, 1);
      if (view.way === 'primes') return table(t('Prime factorization', 'Factorización prima'), [t('Number', 'Número'), t('Prime factors', 'Factores primos')],
        [[String(a), times(M.primeFactors(a))], [String(b), times(M.primeFactors(b))], [t('LCM', 'mcm'), `${times(primes)} = ${lcm}`]])
        + rows([t('Use each prime as many times as the number that has it most.', 'Usa cada primo tantas veces como el número que más lo tiene.')]);
      return table(t('Multiples, up to the first one they share', 'Múltiplos, hasta el primero que comparten'), [t('Number', 'Número'), t('Multiples', 'Múltiplos')],
        [a, b].map((x) => [String(x), shorten(M.multiplesTo(x, lcm))]))
        + rows([t(`${lcm} is the first number in both lists: ${lcm / a} × ${a} and ${lcm / b} × ${b}.`, `${lcm} es el primer número en ambas listas: ${lcm / a} × ${a} y ${lcm / b} × ${b}.`)]);
    },
  },

  'power:order': {
    title: ['Which step goes first?', '¿Qué paso va primero?'],
    intro: ['Work the same expression two ways. Powers come before addition.', 'Resuelve la misma expresión de dos formas. Las potencias van antes que la suma.'],
    controls: [],
    render({ values, t }) {
      const [a, b, c] = values, power = a ** b, right = c + power, wrong = (c + a) ** b;
      const same = right === wrong;
      return table(t(`${c} + ${a}${sup(b)}`, `${c} + ${a}${sup(b)}`), [t('Step', 'Paso'), t('Power first (correct)', 'Potencia primero (correcto)'), t('Add first', 'Sumar primero')], [
        ['1', `${c} + ${a}${sup(b)}`, `(${c} + ${a})${sup(b)}`],
        ['2', `${c} + ${power}`, `${c + a}${sup(b)}`],
        ['3', String(right), same ? String(wrong) : { v: String(wrong), cls: 'bad' }],
      ]) + rows([b === 1 && c === 0
        ? t('With an exponent of 1 and nothing added, both ways match. Raise the exponent and the added amount to see them differ.', 'Con exponente 1 y nada sumado, las dos formas coinciden. Sube el exponente y la cantidad sumada para ver la diferencia.')
        : c === 0
        ? t('Nothing is added here, so both ways match. Change the added amount to see them differ.', 'Aquí no se suma nada, así que las dos formas coinciden. Cambia la cantidad sumada para ver la diferencia.')
        : b === 1 ? t('An exponent of 1 leaves the base unchanged, so both ways match. Raise the exponent to see them differ.', 'Un exponente de 1 deja la base igual, así que las dos formas coinciden. Sube el exponente para ver la diferencia.')
          : t(`Adding first gives ${wrong}, not ${right}. The exponent belongs only to ${a}.`, `Sumar primero da ${wrong}, no ${right}. El exponente pertenece solo al ${a}.`)]);
    },
  },

  'expression:distribute': {
    title: ['Write every copy', 'Escribe cada copia'],
    intro: ['The number outside says how many copies of the group you have. Collect like terms.', 'El número de afuera dice cuántas copias del grupo tienes. Junta los términos semejantes.'],
    controls: [],
    render({ values, t }) {
      const [a, b, x] = values;
      const copies = Array.from({ length: a }, (_, i) => [t(`Copy ${i + 1}: (x + ${b})`, `Copia ${i + 1}: (x + ${b})`), 'x', String(b)]);
      return table(t(`${a} ${a === 1 ? 'copy' : 'copies'} of (x + ${b})`, `${a} ${a === 1 ? 'copia' : 'copias'} de (x + ${b})`), [t('Group', 'Grupo'), t('x-terms', 'Términos con x'), t('Number terms', 'Términos numéricos')],
        [...copies, [t('Total', 'Total'), `${a}x`, String(a * b)]])
        + rows([`${a}(x + ${b}) = ${a}x + ${a * b}`, t(`Check with x = ${x}: ${a} × ${x + b} = ${a * (x + b)} and ${a * x} + ${a * b} = ${a * x + a * b}.`, `Comprueba con x = ${x}: ${a} × ${x + b} = ${a * (x + b)} y ${a * x} + ${a * b} = ${a * x + a * b}.`)]);
    },
  },
};
