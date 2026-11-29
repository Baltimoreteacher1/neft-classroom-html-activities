import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { compareExpressions, normalizePolynomial } from './counterexample-engine.js';

test('normalizes implicit multiplication and equivalent polynomial forms', () => {
  for (const expression of ['3x', '3*x', 'x*3']) {
    assert.deepEqual(compareExpressions(expression, 'x + 2x'), { equivalent: true, variable: 'x' });
  }
  assert.equal(compareExpressions('2(x + 3)', '2x + 6').equivalent, true);
  assert.equal(compareExpressions('(x + 1)^2', 'x^2 + 2x + 1').equivalent, true);
  assert.equal(compareExpressions('0.5x + 1/2x', 'x').equivalent, true);
});

test('returns a concrete counterexample and values for unlike expressions', () => {
  const result = compareExpressions('2x + 3', '2x + 4');
  assert.equal(result.equivalent, false);
  assert.equal(result.value, -3);
  assert.equal(result.studentValue, -3);
  assert.equal(result.targetValue, -2);
});

test('parses subtraction, negative values, repeated variables, and numeric division', () => {
  assert.equal(compareExpressions('4x - x', '3x').equivalent, true);
  assert.equal(compareExpressions('-2(x - 1)', '2 - 2x').equivalent, true);
  assert.equal(compareExpressions('x / 2', '0.5x').equivalent, true);
  assert.deepEqual([...normalizePolynomial('x + x')], [['x^1', { n: 2n, d: 1n }]]);
});

test('rejects unsupported, ambiguous, and unsafe expression forms', () => {
  for (const expression of ['', 'x +', 'x / x', 'x^4', '2^x', 'x + fetch(1)', 'x / 0']) {
    assert.throws(() => normalizePolynomial(expression), undefined, expression);
  }
  assert.throws(() => compareExpressions('x + y', 'x + y'), /one variable/);
});

test('Math Studio exposes labeled bilingual controls and a no-JavaScript learning fallback', async () => {
  const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  for (const id of ['counter-student', 'counter-target', 'counter-check', 'counter-result']) assert.match(html, new RegExp(`id="${id}"`));
  for (const key of ['counterTitle', 'counterLead', 'yourExpression', 'targetExpression', 'counterCheck', 'counterNote']) assert.match(html, new RegExp(`data-i="${key}"`));
  assert.match(html, /<noscript>[\s\S]*?3x \+ 2x and 5x are equivalent[\s\S]*?3x \+ 2x y 5x son equivalentes/);
});
