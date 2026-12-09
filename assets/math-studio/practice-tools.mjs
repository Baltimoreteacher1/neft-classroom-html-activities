// Bind tools to authored practice IDs and their given quantities. Never infer quantities from prose.
import { evalMathExpr } from './core.mjs';
import { bi, esc } from './items.mjs';

const expressions = {
  'ge-reg-2': ['3x + 5', 'x', 4],
  'ge-reg-3': ['5a + 3 + 2a', 'a'],
  'ge-reg-5': ['6(x + 2)', 'x'],
  'ge-reg-6': ['2(n + 6)', 'n', 3],
  'ge-reg-7': ['4(y + 3) + 2y', 'y'],
  'ge-reg-8': ['2(3k + 1) + k', 'k', 4],
  'ge-reg-9': ['5(x − 3)', 'x'],
  'ge-reg-10': ['3(2n − 4)', 'n'],
  'ge-reg-11': ['4(m − 2)', 'm', 7],
  'ge-reg-12': ['8p + 5 − 3p + 2', 'p'],
  'ge-reg-13': ['4(x − 2) + 3x', 'x'],
  'ge-reg-14': ['3(k − 5) + 20', 'k'],
  'ge-reg-15': ['5(y − 3) + 2y', 'y', 4],
  'ge-chal-1': ['3(2x + 5) + 4(x + 1)', 'x'],
  'ge-chal-3': ['4(a + 2) − a', 'a', 6],
  'ge-chal-5': ['2(3x + 4) + x', 'x', 5],
  'ge-chal-6': ['4(2x − 3) + 3(x + 5)', 'x'],
  'ge-chal-8': ['5(2a − 1) + 2(a − 3)', 'a', 4],
  'ge-chal-10': ['3(2y − 4) + 2(y + 5)', 'y', 6],
};
const rates = {
  'approaching-0': [4.5, 'Dollars', 'Dólares', 9, 'Games', 'Juegos'],
  'approaching-1': [180, 'Miles', 'Millas', 6, 'Gallons', 'Galones'],
  'approaching-2': [6, 'Dollars', 'Dólares', 8, 'Markers', 'Marcadores'],
  'lab-core-original-1': [4, 'Dollars', 'Dólares', 5, 'Cups', 'Tazas'],
  'lab-stretch-original-1': [4, 'Dollars', 'Dólares', 5, 'Cups', 'Tazas'],
};

const number = (value, locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 6 }).format(value);
const shown = (value) => bi(number(value, 'en'), number(value, 'es'));

function expressionTool(host, [original, variable, given]) {
  const compare = given === undefined;
  host.innerHTML = `<p class="ms-tool-expression">${esc(original)}</p>
    <p>${compare ? bi('Type your own rewrite. Test it at different values. One match alone does not prove two expressions are equivalent.', 'Escribe tu propia expresión. Pruébala con distintos valores. Una sola coincidencia no demuestra que las expresiones sean equivalentes.') : bi('Enter the value from the question. Predict the result before you check it.', 'Escribe el valor de la pregunta. Predice el resultado antes de comprobarlo.')}</p>
    ${compare ? `<label class="ms-tool-field">${bi('My expression', 'Mi expresión')}<input class="ms-input" data-expression maxlength="120" autocomplete="off" spellcheck="false"></label>` : ''}
    <label class="ms-tool-field">${bi(`Value of ${variable}`, `Valor de ${variable}`)}<input class="ms-input" data-value type="number" step="any" value="${compare ? 1 : ''}"></label>
    <button type="button" class="ms-btn ms-btn--quiet" data-test>${bi(compare ? 'Test both expressions' : 'Substitute and check', compare ? 'Probar las dos expresiones' : 'Sustituir y comprobar')}</button>
    <p class="ms-tool-result" role="status"></p>`;
  const valueInput = host.querySelector('[data-value]');
  const expressionInput = host.querySelector('[data-expression]');
  const result = host.querySelector('.ms-tool-result');
  host.querySelector('[data-test]').onclick = () => {
    const value = valueInput.valueAsNumber;
    if (!Number.isFinite(value)) {
      result.innerHTML = bi(`Enter a number for ${variable}.`, `Escribe un número para ${variable}.`);
      valueInput.focus();
      return;
    }
    const decimal = valueInput.value;
    const vars = `${variable}=${decimal}`;
    const left = evalMathExpr(original, vars);
    if (!left.ok) {
      result.innerHTML = bi('Write the value as a decimal, such as 0.5.', 'Escribe el valor como decimal, por ejemplo 0,5.');
      valueInput.focus();
      return;
    }
    if (!compare) {
      const substituted = original.replace(new RegExp(`(\\d?)${variable}`, 'g'), (_, coefficient) => `${coefficient ? coefficient + ' × ' : ''}(${value})`);
      result.innerHTML = `${esc(substituted)} = ${shown(left.value)}`;
      return;
    }
    const right = evalMathExpr(expressionInput.value, vars);
    if (!right.ok) {
      result.innerHTML = bi(`Enter an expression using ${variable} and numbers, such as 2${variable} + 1.`, `Escribe una expresión con ${variable} y números, como 2${variable} + 1.`);
      expressionInput.focus();
      return;
    }
    const same = Math.abs(left.value - right.value) < 1e-9;
    result.innerHTML = `${bi('Original', 'Original')} ${shown(left.value)} · ${bi('My expression', 'Mi expresión')} ${shown(right.value)}. ${same ? bi('They match at this value. Try another value and explain which rule keeps the expressions equal.', 'Coinciden con este valor. Prueba otro valor y explica qué propiedad mantiene la igualdad.') : bi('The values differ. Check which terms you multiplied or combined.', 'Los valores son distintos. Revisa qué términos multiplicaste o combinaste.')}`;
  };
}

function rateTool(host, [a, unitA, unitAEs, b, unitB, unitBEs]) {
  host.innerHTML = `<p>${bi('Divide both quantities by the same number. What divisor brings the second row to 1?', 'Divide las dos cantidades por el mismo número. ¿Con qué divisor queda 1 en la segunda fila?')}</p>
    <table class="ms-tool-table"><thead><tr><th scope="col">${bi('Quantity', 'Cantidad')}</th><th scope="col">${bi('Given', 'Dato')}</th><th scope="col">${bi('After dividing', 'Después de dividir')}</th></tr></thead><tbody>
    <tr><th scope="row">${bi(unitA, unitAEs)}</th><td>${shown(a)}</td><td data-divided>—</td></tr>
    <tr><th scope="row">${bi(unitB, unitBEs)}</th><td>${shown(b)}</td><td data-divided>—</td></tr></tbody></table>
    <label class="ms-tool-field">${bi('Divisor', 'Divisor')}<input class="ms-input" type="number" min="0" step="any" data-divisor></label>
    <button type="button" class="ms-btn ms-btn--quiet" data-scale>${bi('Divide both', 'Dividir las dos cantidades')}</button>
    <p class="ms-tool-result" role="status"></p>`;
  const input = host.querySelector('[data-divisor]');
  const cells = host.querySelectorAll('[data-divided]');
  const result = host.querySelector('.ms-tool-result');
  host.querySelector('[data-scale]').onclick = () => {
    const d = input.valueAsNumber;
    if (!(d > 0) || !Number.isFinite(a / d) || !Number.isFinite(b / d)) {
      result.innerHTML = bi('Try a positive divisor.', 'Prueba con un divisor positivo.');
      input.focus();
      return;
    }
    cells[0].innerHTML = shown(a / d);
    cells[1].innerHTML = shown(b / d);
    result.innerHTML = `${bi(unitA, unitAEs)} ${shown(a / d)} · ${bi(unitB, unitBEs)} ${shown(b / d)}. ${b === d ? bi('The second row is 1. Read the amount in the first row per one unit.', 'La segunda fila tiene un 1. Lee la cantidad de la primera fila por cada unidad.') : bi('The second row still needs to reach 1. Try a different divisor.', 'La segunda fila aún no es 1. Prueba con otro divisor.')}`;
  };
}

export function practiceTool(lesson, id) {
  const expression = lesson === '6-8' ? expressions[id] : null;
  if (expression) return {
    label: expression[2] === undefined ? ['Test your rewrite', 'Prueba tu expresión'] : ['Try substitution', 'Prueba la sustitución'],
    mount: (host) => expressionTool(host, expression),
  };
  const rate = lesson === '3-2' ? rates[id] : null;
  return rate ? { label: ['Scale to one unit', 'Llega a una unidad'], mount: (host) => rateTool(host, rate) } : null;
}
