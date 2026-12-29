import { controls, evaluate, fmt, portionNoun } from './math.mjs';
import { mountLens } from './lens.mjs';
import { attachDirect, directHint, isDirect } from './direct.mjs';
import { play } from './sound.mjs';
import { esLabel } from './labels-es.mjs';
import { esc, line, text, rect, dot, svg } from './models/draw.mjs';
import { registered } from './models/index.mjs';
import { rel } from './models/util.mjs';
import { drawsQuantity, quantityPicture } from './rate-pictures.mjs';
import { describe, exponentModel } from '../../../shared/motion/exponent-copies.mjs';
import { renderExponent } from '../../../shared/motion/exponent-copies-render.mjs';
import { enterLatest } from '../../../shared/motion/exponent-copies-motion.mjs';

/** A number as the picture prints it: rounding is marked, so a rounded value is never shown as exact. */
const approx = (n) => (rel(n) === '≈' ? '≈ ' : '') + fmt(n);
export { esc };

/** A power as what it means (shared/motion): `base` copies of the block before, step by step, then the expanded form, the notation
 *  and the "not base × exponent" check. Every number is computed from the settings. A term added after the power is its own line. */
function powerPicture(a, b, c, result, lang, width) {
  const m = exponentModel(a, b), r = renderExponent(m, { lang, compact: true, width });
  let body = `<desc>${esc(describe(m, lang))}</desc>${r.body}`, height = r.height;
  if (c) { body += text(width / 2, height + 18, `${lang === 'es' ? 'Luego suma' : 'Then add'} ${c}: ${fmt(a ** b)} + ${c} = ${approx(result.value)}`); height += 30; }
  return svg(body, `${result.equation}. ${result.note}`, `0 0 ${width} ${height}`);
}

/** A semantic value table paired with the ratio-railway graph; both are derived from one model state. */
function linkedRatioTable(model, values, lang) {
  if (model.kind !== 'growth' || model.mode !== 'ratio-graph') return '';
  const [rate, start, activeX] = values;
  const maxX = Math.max(6, activeX);
  const spanish = lang === 'es';
  const caption = spanish
    ? 'La tabla y la gráfica muestran la misma relación.'
    : 'The table and graph show the same relationship.';
  const xLabel = spanish ? 'Vagones (x)' : 'Carriages (x)';
  const yLabel = spanish ? 'Pasajeros (y)' : 'Passengers (y)';
  const activeLabel = spanish ? 'vagones seleccionados' : 'selected carriages';
  const rows = Array.from({ length: maxX + 1 }, (_, x) => {
    const active = x === activeX;
    return `<tr${active ? ' class="is-current"' : ''}${active ? ' aria-current="true"' : ''}><th scope="row">${x}</th><td>${rate * x + start}</td>${active ? `<td class="table-state">${activeLabel}</td>` : '<td></td>'}</tr>`;
  }).join('');
  return `<table class="linked-ratio-table"${spanish ? ' lang="es"' : ''}><caption>${caption}</caption><thead><tr><th scope="col">${xLabel}</th><th scope="col">${yLabel}</th><th scope="col"><span class="visually-hidden">${spanish ? 'Estado' : 'State'}</span></th></tr></thead><tbody>${rows}</tbody></table>`;
}

export function visual(model, values, result, lang = 'en', width = 400) {
  const plug = registered(model);
  if (plug) return svg(plug.visual(values, result, model), `${result.equation}. ${result.note}`, plug.viewBox || '0 0 600 300');
  const [a, b, c, d] = values;
  let body = '';
  const k = model.kind;
  if (k === 'power') return powerPicture(a, b, c, result, lang, width);
  if (drawsQuantity(model)) {
    const picture = quantityPicture(model, values, result, lang, width);
    return svg(picture.body, `${picture.label} ${result.equation}. ${result.note}`, `0 0 ${picture.width} ${picture.height}`);
  }
  if (k === 'array') {
    const size = Math.min(34, 450 / b, 235 / a), left = (600 - b * size) / 2;
    for (let row = 0; row < a; row++) for (let col = 0; col < b; col++) body += rect(left + col * size, 22 + row * size, size - 3, size - 3, row % 2 ? 'shape-alt' : 'shape');
    body += text(300, 282, `${a} equal rows, ${b} spaces per row`);
  } else if (k === 'data') {
    const s = result, axisMax = Math.max(10, Math.ceil(Math.max(...values) / 10) * 10), sx = x => 55 + x / axisMax * 490;
    if (model.mode === 'histogram') {
      // Bins of width 5 from 0 up to the last occupied interval, so labels stay legible.
      const count = Math.max(4, Math.floor(Math.max(...values) / 5) + 1), width = 500 / count;
      const bins = Array(count).fill(0); values.forEach(n => bins[Math.min(count - 1, Math.floor(n / 5))]++);
      const unit = Math.min(25, 200 / Math.max(1, ...bins));
      body += line(50, 240, 550, 240);
      bins.forEach((n, i) => {
        const x = 50 + i * width, cx = x + width / 2, stagger = count > 7 && i % 2 ? 24 : 0;
        body += rect(x + 2, 240 - n * unit, width - 4, n * unit);
        body += `<text class="bin-label" x="${cx}" y="${260 + stagger}" text-anchor="middle" font-size="${count > 7 ? 13 : 15}">${i * 5}–${i * 5 + 4}</text>`;
        if (n) body += text(cx, 230 - n * unit, n);
      });
      body += text(300, 306, `${values.length} observations · intervals of width 5`) + text(300, 332, 'frequency above each bar');
    } else {
      body += line(55, 135, 545, 135);
      for (let n = 0; n <= axisMax; n += axisMax / 10) body += line(sx(n), 129, sx(n), 141) + text(sx(n), 161, n);
      const counts = {};
      values.forEach(n => { counts[n] = (counts[n] || 0) + 1; body += dot(sx(n), 128 - counts[n] * 14); });
      body += line(sx(s.min), 205, sx(s.max), 205) + rect(sx(s.q1), 175, Math.max(2, sx(s.q3) - sx(s.q1)), 60, 'shape-light');
      [s.min, s.max, s.median].forEach(n => { body += line(sx(n), 172, sx(n), 238, 'heavy') + text(sx(n), 264, fmt(n)); });
      body += text(300, 292, `Middle half: ${fmt(s.q1)} to ${fmt(s.q3)} · each dot is one observation`);
    }
  } else if (k === 'decimal') {
    // The Unit 1 budget lab (see drawsQuantity).
    body += rect(45, 55, 210, 115, 'shape-light') + text(150, 118, `$${a.toFixed(2)} each`) + text(300, 120, '×');
    body += rect(345, 55, 210, 115, 'shape-light') + text(450, 118, `${b}`);
    body += text(300, 230, `${result.label}: ${approx(result.value)} ${result.unit}`) + line(150, 180, 300, 202) + line(450, 180, 300, 202);
  } else if (k === 'ratio') {
    body += text(40, 55, model.mode === 'compare' ? 'Color' : 'Juice', 'start');
    body += text(40, 170, model.mode === 'compare' ? 'White' : 'Water', 'start');
    for (let i = 0; i < a; i++) body += rect(40 + i * 43, 70, 37, 60);
    for (let i = 0; i < b; i++) body += rect(40 + i * 43, 185, 37, 60, 'shape-alt');
    body += text(300, 282, `Each block = 1 cup. ${a} cups to ${b} cups; ${a + b} cups in all.`);
  } else if (k === 'growth') {
    const maxX = Math.max(6, c), maxY = a * maxX + b, sx = x => 65 + 470 * x / maxX, sy = y => 245 - 210 * y / Math.max(1, maxY);
    body += line(65, 245, 550, 245) + line(65, 245, 65, 25);
    for (let x = 0; x <= maxX; x++) { body += dot(sx(x), sy(a * x + b), x === c ? `(${x}, ${a * x + b})` : ''); body += text(sx(x), 269, x); }
    body += line(sx(0), sy(b), sx(maxX), sy(maxY), 'plot') + text(300, 294, 'Input x') + text(32, 27, 'y') + text(40, 50, maxY) + text(44, 243, '0');
  } else if (k === 'percent') {
    const grids = model.mode === 'grid' ? 2 : 1;
    for (let g = 0; g < grids; g++) {
      const left = grids === 2 ? 28 + g * 192 : 75;
      const size = grids === 2 ? 17 : 21;
      for (let i = 0; i < 100; i++)
        body += rect(left + i % 10 * size, 25 + Math.floor(i / 10) * size, size - 2, size - 2,
          i + g * 100 < a ? 'shape' : 'shape-light');
      const shaded = `${Math.max(0, Math.min(100, a - g * 100))} of 100`, x = left + 5 * size;
      // Two grids sit too close for one-line captions, so each caption takes two lines.
      body += grids === 2 ? text(x, 215, `Whole ${g + 1}`) + text(x, 241, shaded) : text(x, 255, `Whole 1: ${shaded}`);
    }
    body += text(493, 85, grids === 2 && a > 100 ? `${fmt(a)} hundredths` : `${fmt(a)} out of 100`) + text(493, 132, `${fmt(a / 100)}`) + text(493, 179, `${fmt(a)}%`);
    body += text(300, 288, `${result.label}: ${approx(result.value)}`);
  } else if (k === 'area') {
    if (model.mode === 'polygon') {
      const points = Array.from({ length: a }, (_, i) => [300 + 105 * Math.cos(i * 2 * Math.PI / a - Math.PI / 2), 135 + 105 * Math.sin(i * 2 * Math.PI / a - Math.PI / 2)]);
      body += `<polygon points="${points.map(p => p.join(',')).join(' ')}" class="shape-light"/>`;
      points.forEach(p => { body += line(300, 135, ...p); });
      body += text(300, 271, `${a} congruent triangles · side ${b} · apothem ${rel(result.apothem)} ${fmt(result.apothem)}`);
    } else if (model.mode === 'parallelogram') {
      const baseScale = 360 / Math.max(a + c, 12), width = a * baseScale, shift = c * baseScale, height = b * 16, x = 90, bottom = 235;
      body += `<polygon points="${x},${bottom} ${x+width},${bottom} ${x+width+shift},${bottom-height} ${x+shift},${bottom-height}" class="shape-light"/>`;
      body += line(x + shift, bottom, x + shift, bottom - height, 'dashed');
      body += text(x + shift + 38, bottom - height / 2, `h = ${b}`) + text(x + width / 2, bottom + 22, `Base ${a}`) + text(x + width + shift - 20, bottom - height / 2 - 12, `Side ${approx(result.slantedSide)}`);
    } else {
      const baseScale = 360 / Math.max(a, b, 12), h = (model.mode === 'trapezoid' ? c : b) * 16;
      if (model.mode === 'trapezoid') body += `<polygon points="${300-a*baseScale/2},235 ${300+a*baseScale/2},235 ${300+b*baseScale/2},${235-h} ${300-b*baseScale/2},${235-h}" class="shape-light"/>`;
      else body += `<polygon points="100,235 ${100+a*baseScale},235 ${100+a*baseScale/2},${235-h}" class="shape-light"/>`;
      const x = model.mode === 'trapezoid' ? 300 : 100 + a * baseScale / 2;
      body += line(x, 235, x, 235 - h, 'dashed') + text(x + 38, 235 - h / 2, `h = ${model.mode === 'trapezoid' ? c : b}`) + text(300, 279, model.mode === 'trapezoid' ? `Parallel bases ${a} and ${b}` : `Base ${a}; perpendicular height ${b}`);
    }
  } else if (k === 'solid') {
    if (result.shape === 'pyramid') {
      if (!result.validShape) return svg(text(300, 135, 'Increase slant height to form a pyramid.'), result.equation + ' ' + result.note);
      const scale = 245 / (a + 2 * c), side = a * scale, height = c * scale;
      const x = 300 - side / 2, y = 135 - side / 2;
      body += rect(x, y, side, side, 'shape');
      for (const points of [
        `${x},${y} ${x+side},${y} 300,${y-height}`,
        `${x},${y+side} ${x+side},${y+side} 300,${y+side+height}`,
        `${x},${y} ${x},${y+side} ${x-height},135`,
        `${x+side},${y} ${x+side},${y+side} ${x+side+height},135`,
      ]) body += `<polygon points="${points}" class="shape-light"/>`;
      body += line(300, y, 300, y-height, 'dashed') + text(410, 80, `Slant height ${c}`) + text(300, 141, `${a}×${a}`);
      body += text(300, 288, 'Square-pyramid net · 1 square + 4 triangles');
      return svg(body, `${result.equation}. ${result.note}`);
    }

    // Net is proportional: the central row alternates L×H and W×H faces.
    const scale = Math.min(500 / (2 * a + 2 * b), 225 / (c + 2 * b));
    const left = (600 - (2 * a + 2 * b) * scale) / 2, top = 24 + b * scale;
    let x = left;
    [a, b, a, b].forEach((w, i) => { body += rect(x, top, w * scale, c * scale, i % 2 ? 'shape-alt' : 'shape-light') + text(x + w * scale / 2, top + c * scale / 2 + 5, `${w}×${c}`); x += w * scale; });
    body += rect(left, top - b * scale, a * scale, b * scale, 'shape') + text(left + a * scale / 2, top - b * scale / 2 + 5, `${a}×${b}`);
    body += rect(left, top + c * scale, a * scale, b * scale, 'shape') + text(left + a * scale / 2, top + c * scale + b * scale / 2 + 5, `${a}×${b}`);
    body += text(300, 288, 'Six-face rectangular-prism net · labels show side lengths');
  } else if (k === 'fraction') {
    const supplyWidth = 500, full = Math.floor(a), rows = Math.ceil(a), size = Math.min(35, 225 / rows), portion = b / c;
    for (let i = 0; i < rows; i++) {
      body += rect(50, 20 + i * size, supplyWidth, size - 5, 'shape-light');
      body += rect(50, 20 + i * size, supplyWidth * Math.min(1, a - i), size - 5, 'shape');
      for (let j = 1; j < c; j++) body += line(50 + j * supplyWidth / c, 20 + i * size, 50 + j * supplyWidth / c, 20 + i * size + size - 5);
    }
    body += text(300, 273, `Each full strip = 1 unit, divided into ${c} equal parts`) + text(300, 296, `A ${portionNoun(model.mode)} uses ${b} of those parts (${approx(portion)} units).`);
  } else if (['expression', 'factors'].includes(k)) {
    if (k === 'factors') {
      body += text(300, 57, `Factors of ${a}: ${result.first.join(', ')}`) + text(300, 112, `Factors of ${b}: ${result.second.join(', ')}`);
      body += rect(65, 150, 200, 85, 'shape-light') + text(165, 200, `GCF = ${result.gcf}`) + rect(335, 150, 200, 85, 'shape-light') + text(435, 200, `LCM = ${result.lcm}`);
    } else if (k === 'expression') {
      const scale = 460 / (c + b); body += rect(70, 70, c * scale, 120, 'shape') + rect(70 + c * scale, 70, b * scale, 120, 'shape-alt');
      body += text(70 + c * scale / 2, 135, `${a} × ${c}`) + text(70 + c * scale + b * scale / 2, 135, `${a} × ${b}`) + text(300, 232, `${a}(x + ${b}) = ${a}x + ${a * b}; x = ${c}`);
    }
  } else if (k === 'line' || k === 'inequality') {
    const min = k === 'line' ? -10 : 0, max = k === 'line' ? 10 : 30, sx = n => 45 + (n - min) / (max - min) * 510;
    body += line(45, 160, 555, 160);
    for (let n = min; n <= max; n += k === 'line' ? 2 : 5) body += line(sx(n), 153, sx(n), 169) + text(sx(n), 194, n);
    if (k === 'line') body += dot(sx(a), 160, `A: ${a}`) + dot(sx(b), 160, `B: ${b}`, 'point-alt');
    else {
      const greater = result.symbol.startsWith('>'); body += line(sx(a), 148, sx(greater ? 30 : 0), 148, 'solution');
      body += `<circle cx="${sx(a)}" cy="148" r="9" class="${result.symbol.includes('=') ? 'point' : 'open-point'}"/>`;
      body += dot(sx(b), 225, `test: ${b}`, 'point-alt');
    }
    body += text(300, 280, result.equation);
  } else if (k === 'coordinates') {
    const sx = n => 300 + n * 19, sy = n => 146 - n * 19;
    for (let i = -6; i <= 6; i++) { body += line(sx(i), sy(-6), sx(i), sy(6), i === 0 ? 'heavy' : 'gridline') + line(sx(-6), sy(i), sx(6), sy(i), i === 0 ? 'heavy' : 'gridline'); if (i !== 0) body += `<text x="${sx(i)}" y="${sy(0) + 16}" text-anchor="middle" font-size="13">${i}</text><text x="${sx(0) - 5}" y="${sy(i) + 5}" text-anchor="end" font-size="13">${i}</text>`; }
    body += `<text x="${sx(0) - 5}" y="${sy(0) + 16}" text-anchor="end" font-size="13">0</text>`;
    if (model.mode === 'rectangle') body += rect(sx(Math.min(a, c)), sy(Math.max(b, d)), Math.abs(c - a) * 19, Math.abs(d - b) * 19, 'shape-light');
    if (model.mode === 'distance') body += line(sx(a), sy(b), sx(c), sy(b), 'solution') + line(sx(c), sy(b), sx(c), sy(d), 'solution');
    body += dot(sx(a), sy(b), `A(${a},${b})`) + dot(sx(c), sy(d), `B(${c},${d})`, 'point-alt') + text(445, 150, 'x') + text(300, 14, 'y');
  } else if (k === 'balance') {
    const tilt = Math.max(-30, Math.min(30, result.value * 3));
    body += `<polygon points="300,145 265,255 335,255" class="shape-light"/>` + line(125, 145 + tilt, 475, 145 - tilt, 'heavy');
    body += rect(60, 50 + tilt, 160, 80, 'shape-light') + text(140, 98 + tilt, `${model.mode === 'add' ? `${c} + ${a}` : `${a} × ${c}`} = ${approx(result.lhs)}`);
    body += rect(380, 50 - tilt, 160, 80, 'shape-light') + text(460, 98 - tilt, `${b}`) + text(300, 290, result.value === 0 ? 'Balanced: this value solves the equation.' : 'Test another x to make both sides equal.');
  }
  return svg(body, `${result.equation}. ${result.note}`, k === 'coordinates' ? '135 -8 330 305' : model.mode === 'histogram' ? '0 0 600 340' : '0 0 600 300');
}

export function mountModel(host, model, { initial = model.values, resetTo = initial, free = null, onChange = () => {}, prefix = 'model', compact = false, level = 'core', lens = false, lang = () => 'en', labels = null, think = true } = {}) {
  let values = [...initial], symbol = model.mode === 'entry' ? '>=' : '<=', valid = true, shape = 'prism';
  const fields = controls(model);
  // English always; with Spanish on, the Spanish name sits beneath it (the studios' own convention).
  const spanish = () => lang() === 'es';
  // A lesson may name its controls in its own words (bench.labels); otherwise the model's generic names and their Spanish apply.
  const nameEn = (field, i) => labels?.controls?.[i]?.en || field.label;
  const nameEs = (field, i) => labels?.controls?.[i]?.es || field.labelEs || esLabel(field.label);
  const labelHtml = (field, i) => `${esc(nameEn(field, i))}${spanish() && nameEs(field, i) ? `<span class="es-line" lang="es">${esc(nameEs(field, i))}</span>` : ''}`;
  const lockedNote = free !== null ? `<p class="model-locked" id="${prefix}-locked">${esc(`Only “${nameEn(fields[free], free)}” can change in this task.`)}${spanish() ? `<span class="es-line" lang="es">${esc(`En esta tarea solo puede cambiar “${nameEs(fields[free], free) || nameEn(fields[free], free)}”.`)}</span>` : ''}</p>` : '';
  const presets = (() => {
    if (free !== null || model.kind === 'data') return [];
    const clampSnap = (idx, raw) => {
      const f = fields[idx];
      if (!f) return raw;
      const s = Math.round((raw - f.min) / f.step) * f.step + f.min;
      return Math.min(f.max, Math.max(f.min, Number(s.toFixed(6))));
    };
    const list = [];
    if (model.kind === 'percent') {
      [25, 50, 75].forEach((p) => list.push({ label: `${p}%`, next: () => [p, ...values.slice(1)] }));
      if (model.mode === 'grid') list.push({ label: '150%', next: () => [150, ...values.slice(1)] });
    } else if (model.kind === 'line') {
      list.push({ label: spanish() ? 'Opuestos' : 'Opposites', next: () => [values[0], clampSnap(1, -values[0]), ...values.slice(2)] });
      list.push({ label: spanish() ? 'Desde 0' : 'From 0', next: () => [0, values[1], ...values.slice(2)] });
    } else if (model.kind === 'coordinates') {
      list.push({ label: spanish() ? 'Reflejar eje x' : 'Reflect x-axis', next: () => [values[0], values[1], values[0], clampSnap(3, -values[1]), ...values.slice(4)] });
      list.push({ label: spanish() ? 'Reflejar eje y' : 'Reflect y-axis', next: () => [values[0], values[1], clampSnap(2, -values[0]), values[1], ...values.slice(4)] });
      list.push({ label: spanish() ? 'Intercambiar' : 'Swap (x, y)', next: () => [clampSnap(0, values[1]), clampSnap(1, values[0]), ...values.slice(2)] });
    } else if (model.kind === 'balance' || model.kind === 'expression') {
      const idx = Math.min(2, fields.length - 1);
      [1, 5, 10].forEach((xVal) => list.push({ label: `x = ${xVal}`, next: () => values.map((v, k) => (k === idx ? clampSnap(idx, xVal) : v)) }));
    } else if (model.kind === 'fraction') {
      list.push({ label: '1/2', next: () => [values[0], clampSnap(1, 1), clampSnap(2, 2), ...values.slice(3)] });
      list.push({ label: '1/4', next: () => [values[0], clampSnap(1, 1), clampSnap(2, 4), ...values.slice(3)] });
      list.push({ label: spanish() ? 'Doble' : 'Double', next: () => [clampSnap(0, values[0] * 2), ...values.slice(1)] });
    } else if (fields.length >= 1) {
      list.push({ label: spanish() ? 'Doble 1.º' : 'Double 1st', next: () => [clampSnap(0, values[0] * 2), ...values.slice(1)] });
      list.push({ label: spanish() ? 'Mitad 1.º' : 'Half 1st', next: () => [clampSnap(0, values[0] / 2), ...values.slice(1)] });
      if (model.kind === 'ratio') {
        list.push({ label: spanish() ? '×2 ambos' : '×2 both', next: () => [clampSnap(0, values[0] * 2), clampSnap(1, values[1] * 2), ...values.slice(2)] });
      }
      if (model.kind === 'factors' && fields.length >= 2) {
        list.push({ label: spanish() ? 'Iguales' : 'Same', next: () => [values[0], clampSnap(1, values[0]), ...values.slice(2)] });
      }
    }
    return list;
  })();
  const presetsHtml = presets.length
    ? `<div class="model-presets" role="group" aria-label="${spanish() ? 'Pruebas rápidas' : 'Quick try presets'}"><span class="model-presets-label">${spanish() ? 'Prueba rápida:' : 'Quick try:'}</span>${presets.map((p, idx) => `<button type="button" class="quiet small model-preset" data-preset="${idx}">${esc(p.label)}</button>`).join('')}</div>`
    : '';
  host.innerHTML = `<div class="model-workspace"><div class="model-picture"></div><div class="model-controls">${lockedNote}${fields.map((field, i) => {
    if (field.label === 'Unused') return '';
    const isLocked = field.min === field.max || (free !== null && free !== i);
    const lockAttrs = isLocked ? `readonly aria-describedby="${prefix}-locked"` : '';
    const stepAriaDown = spanish() ? `Disminuir ${nameEs(field, i) || nameEn(field, i)}` : `Decrease ${nameEn(field, i)}`;
    const stepAriaUp = spanish() ? `Aumentar ${nameEs(field, i) || nameEn(field, i)}` : `Increase ${nameEn(field, i)}`;
    const rangeAria = spanish() ? `${nameEs(field, i) || nameEn(field, i)} deslizador` : `${nameEn(field, i)} slider`;
    return `<div class="model-field${isLocked ? ' is-locked' : ''}" data-field="${i}"><label for="${prefix}-${i}">${labelHtml(field, i)}</label><div class="model-input-row">${isLocked ? '' : `<button type="button" class="model-step" data-step="${i}" data-dir="-1" aria-label="${esc(stepAriaDown)}">−</button>`}<input id="${prefix}-${i}" data-control="${i}" type="number" min="${field.min}" max="${field.max}" step="${field.step}" value="${values[i]}" ${lockAttrs}>${isLocked ? '' : `<button type="button" class="model-step" data-step="${i}" data-dir="1" aria-label="${esc(stepAriaUp)}">+</button>`}</div>${isLocked ? '' : `<input class="model-range" data-range="${i}" type="range" min="${field.min}" max="${field.max}" step="${field.step}" value="${values[i]}" aria-label="${esc(rangeAria)}">`}</div>`;
  }).join('')}${model.kind === 'inequality' ? `<div class="model-field"><label for="${prefix}-symbol">Rule</label><select id="${prefix}-symbol" data-symbol><option value=">=">At least (≥)</option><option value=">">More than (&gt;)</option><option value="<=">At most (≤)</option><option value="<">Less than (&lt;)</option></select></div>` : ''}<button type="button" class="quiet" data-reset>${spanish() ? 'Reset model<span class="es-line" lang="es">Reiniciar el modelo</span>' : 'Reset model'}</button></div></div>${presetsHtml}<p class="model-error" id="${prefix}-err" role="status"></p><div class="model-readout"><div class="model-readout-main" aria-live="polite" aria-atomic="true"></div><div class="model-readout-actions"><button type="button" class="quiet small model-pin" data-pin aria-pressed="false">${spanish() ? 'Pin to compare · Fijar' : 'Pin to compare'}</button></div><div class="model-compare" hidden></div></div><div class="model-table-slot"></div>`;
  const lensView = lens ? mountLens(host, model, { lang, prefix: `${prefix}-lens` }) : null;
  let shown = null;
  // a lesson-specific motion figure (shared/motion/figures) rides under the picture, drawn from the same values; loaded only where one exists
  let figureView = null;
  let riveView = null;
  // The motion figure and the Rive companion only draw each model's default: they never hear the Rule menu or
  // the pyramid switch. Off the default they would state different math than the readout, so they step aside.
  const offDefault = () => (model.kind === 'inequality' && symbol !== (model.mode === 'entry' ? '>=' : '<=')) || (model.kind === 'solid' && shape === 'pyramid');
  const matchExtra = (box) => { const off = offDefault(); box.hidden = off; box.style.display = off ? 'none' : ''; }; // .mc-figure sets display, so hidden alone is not enough
  // the power and quantity pictures are drawn at their container's own width (300-480), so one unit is one pixel
  const drawWidth = (picture) => {
    const css = getComputedStyle(picture), pad = (parseFloat(css.paddingLeft) || 0) + (parseFloat(css.paddingRight) || 0);
    return Math.max(300, Math.min(480, Math.floor((picture.clientWidth || 400) - pad)));
  };
  let pinned = null;
  const syncInputs = () => {
    host.querySelectorAll('[data-control]').forEach((el) => { el.value = values[Number(el.dataset.control)]; });
    host.querySelectorAll('[data-range]').forEach((el) => { el.value = values[Number(el.dataset.range)]; });
  };
  const renderCompare = (r) => {
    const box = host.querySelector('.model-compare');
    const pinBtn = host.querySelector('[data-pin]');
    if (!box || !pinBtn) return;
    if (!pinned) {
      box.hidden = true;
      pinBtn.setAttribute('aria-pressed', 'false');
      pinBtn.textContent = spanish() ? 'Pin to compare · Fijar' : 'Pin to compare';
      return;
    }
    pinBtn.setAttribute('aria-pressed', 'true');
    pinBtn.textContent = spanish() ? 'Unpin · Soltar' : 'Unpin';
    box.hidden = false;
    let deltaHtml = '';
    let barHtml = '';
    if (typeof r.value === 'number' && Number.isFinite(r.value) && typeof pinned.value === 'number' && Number.isFinite(pinned.value)) {
      const diff = r.value - pinned.value;
      const diffText = Math.abs(diff) < 1e-9 ? (spanish() ? 'Sin cambio' : 'No change') : `${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))}`;
      let ratioText = '';
      if (pinned.value > 0 && r.value > 0 && Math.abs(diff) >= 1e-9) {
        const k = r.value / pinned.value;
        if (Number.isFinite(k) && Math.abs(k - 1) >= 0.01) ratioText = ` · ×${fmt(k)}`;
      }
      deltaHtml = `<span class="model-compare-delta">${esc(diffText + ratioText)}</span>`;
      const maxVal = Math.max(Math.abs(pinned.value), Math.abs(r.value), 1);
      const pPct = Math.round((Math.abs(pinned.value) / maxVal) * 100);
      const nPct = Math.round((Math.abs(r.value) / maxVal) * 100);
      barHtml = `<div class="model-compare-bars" aria-hidden="true"><span class="model-compare-bar is-pinned" style="width:${pPct}%"></span><span class="model-compare-bar is-now" style="width:${nPct}%"></span></div>`;
    }
    box.innerHTML = `<span class="model-compare-item"><strong>${spanish() ? 'Fijado:' : 'Pinned:'}</strong> ${esc(pinned.equation)}</span><span class="model-compare-arrow" aria-hidden="true">→</span><span class="model-compare-item"><strong>${spanish() ? 'Ahora:' : 'Now:'}</strong> ${esc(r.equation)}</span>${deltaHtml}<button type="button" class="quiet small model-restore" data-restore-pin>${spanish() ? 'Restaurar fijado' : 'Restore pinned'}</button>${barHtml}`;
    box.querySelector('[data-restore-pin]')?.addEventListener('click', () => {
      if (!pinned) return;
      values = [...pinned.values];
      valid = true;
      syncInputs();
      host.querySelector('.model-error').textContent = '';
      play('tick', (values[0] - fields[0].min) / Math.max(1, fields[0].max - fields[0].min) * 12);
      update();
    });
  };
  host.querySelectorAll('[data-preset]').forEach((btn) => btn.addEventListener('click', () => {
    const p = presets[Number(btn.dataset.preset)];
    if (!p) return;
    values = p.next();
    valid = true;
    syncInputs();
    host.querySelector('.model-error').textContent = '';
    play('tick', (values[0] - fields[0].min) / Math.max(1, fields[0].max - fields[0].min) * 12);
    update();
  }));
  const update = () => {
    const r = evaluate(model, values, { symbol, shape });
    const picture = host.querySelector('.model-picture');
    picture.innerHTML = visual(model, values, r, spanish() ? 'es' : 'en', drawWidth(picture));
    if (model.kind === 'power') { enterLatest(picture, shown, values); shown = [...values]; }
    const readoutMain = host.querySelector('.model-readout-main');
    if (readoutMain) readoutMain.innerHTML = `<strong>${esc(r.equation)}</strong><p>${esc(r.note)}</p>`;
    renderCompare(r);
    host.querySelector('.model-table-slot').innerHTML = linkedRatioTable(model, values, lang());
    host.querySelectorAll('.model-motion, .model-rive').forEach(matchExtra);
    figureView?.update({ values: [...values], lang: spanish() ? 'es' : 'en' });
    riveView?.sync({ values: [...values], result: r, model });
    lensView?.update([...values], r);
    onChange([...values], r); return r;
  };
  host.querySelector('[data-pin]')?.addEventListener('click', () => {
    if (pinned) { pinned = null; }
    else {
      const r = evaluate(model, values, { symbol, shape });
      pinned = { values: [...values], equation: r.equation, value: r.value };
    }
    renderCompare(evaluate(model, values, { symbol, shape }));
  });
  const applyValue = (i, n, withSound = false) => {
    const f = fields[i];
    const snapped = Math.round((n - f.min) / f.step) * f.step + f.min;
    const clamped = Math.min(f.max, Math.max(f.min, Number(snapped.toFixed(6))));
    values[i] = clamped;
    valid = true;
    const numInput = host.querySelector(`[data-control="${i}"]`);
    numInput?.removeAttribute('aria-invalid');
    numInput?.removeAttribute('aria-describedby');
    host.querySelector('.model-error').textContent = '';
    syncInputs();
    if (withSound) play('tick', (values[i] - f.min) / Math.max(1, f.max - f.min) * 12);
    update();
  };
  host.querySelectorAll('[data-range]').forEach((range) => range.addEventListener('input', () => {
    applyValue(Number(range.dataset.range), Number(range.value), true);
  }));
  host.querySelectorAll('[data-step]').forEach((btn) => btn.addEventListener('click', () => {
    const i = Number(btn.dataset.step), dir = Number(btn.dataset.dir), f = fields[i];
    applyValue(i, values[i] + dir * f.step, true);
  }));
  host.querySelectorAll('[data-control]').forEach(input => input.addEventListener('input', () => {
    const i = Number(input.dataset.control), f = fields[i], n = Number(input.value);
    if (input.value.trim() === '' || !Number.isFinite(n) || n < f.min || n > f.max || Math.abs((n - f.min) / f.step - Math.round((n - f.min) / f.step)) > 1e-7) {
      valid = false; input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', `${prefix}-err`); host.querySelector('.model-error').innerHTML = `${esc(`Use ${f.min} to ${f.max}, in steps of ${f.step}. The model keeps your last valid value.`)}${spanish() ? `<span class="es-line" lang="es">${esc(`Usa de ${f.min} a ${f.max}, de ${f.step} en ${f.step}. El modelo conserva tu último valor válido.`)}</span>` : ''}`; return;
    }
    input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby');
    valid = [...host.querySelectorAll('[data-control]')].every(el => el.value.trim() !== '' && el.validity.valid);
    if (valid) host.querySelector('.model-error').textContent = '';
    values[i] = n;
    const range = host.querySelector(`[data-range="${i}"]`);
    if (range) range.value = n;
    update();
  }));
  const select = host.querySelector('[data-symbol]');
  if (select) { select.value = symbol; select.disabled = free !== null; select.addEventListener('change', () => { symbol = select.value; update(); }); }
  host.querySelector('.model-workspace').dataset.kind = model.kind;
  {
    const key = `${model.kind}:${model.mode}`;
    import('../../../shared/motion/figures/index.mjs').then(async ({ figureFor }) => {
      const fig = figureFor(key);
      if (!fig) return;
      const { mountFigure } = await import('../../../shared/motion/figures/mount.mjs');
      const box = document.createElement('div');
      box.className = 'model-motion';
      box.style.gridColumn = '1 / -1';
      host.querySelector('.model-workspace').append(box);
      matchExtra(box);
      figureView = mountFigure(box, fig, key, { values: [...values], lang: spanish() ? 'es' : 'en', think: think && (level === 'stretch' ? 'challenge' : 'standard') });
    }).catch(() => { /* the picture and controls work without the figure */ });
  }
  {
    import('/assets/rive/rive-math-engine.js').then(({ riveAssetForModel, createRiveMathController }) => {
      const assetId = riveAssetForModel(model);
      if (!assetId) return;
      const box = document.createElement('div');
      box.className = 'model-rive';
      box.style.gridColumn = '1 / -1';
      host.querySelector('.model-workspace')?.append(box);
      matchExtra(box);
      riveView = createRiveMathController(box, {
        assetId,
        model,
        lang: () => (spanish() ? 'es' : 'en'),
        initial: { values: [...values], result: evaluate(model, values, { symbol, shape }) },
      });
    }).catch(() => { /* the authoritative SVG model and controls work without Rive */ });
  }
  if ((model.kind === 'power' || drawsQuantity(model)) && typeof ResizeObserver === 'function') {
    const picture = host.querySelector('.model-picture');
    let drawn = 0;
    new ResizeObserver(() => {
      const w = drawWidth(picture);
      if (Math.abs(w - drawn) <= 8) return;
      drawn = w;
      try { picture.innerHTML = visual(model, values, evaluate(model, values, { symbol, shape }), spanish() ? 'es' : 'en', w); } catch { /* an invalid setting keeps the picture as it was */ }
    }).observe(picture);
  }
  if (isDirect(model)) {
    const picture = host.querySelector('.model-picture');
    attachDirect(picture, model, {
      fields,
      free,
      workspace: host.querySelector('.model-workspace'),
      lang,
      nameOf: nameEn,
      getValues: () => values,
      getShape: () => shape,
      apply: (next) => {
        values = next; valid = true;
        syncInputs();
        host.querySelector('.model-error').textContent = '';
        play('tick', (values[0] - fields[0].min) / Math.max(1, fields[0].max - fields[0].min) * 12);
        update();
      },
    });
    const hint = document.createElement('p');
    hint.className = 'direct-hint';
    hint.textContent = directHint(model);
    // Inside the controls column, not a third grid item: the picture is redrawn on every change and the old placement left a gap.
    host.querySelector('.model-controls').prepend(hint);
  }
  if (model.kind === 'solid' && model.mode === 'surface' && free === null) {
    const switcher = document.createElement('div'); switcher.className = 'lesson-switch';
    switcher.setAttribute('role', 'group'); switcher.setAttribute('aria-label', 'Choose solid');
    switcher.innerHTML = '<button type="button" data-shape="prism" aria-pressed="true">Prism net</button><button type="button" data-shape="pyramid" aria-pressed="false">Square-pyramid net</button>';
    host.prepend(switcher);
    switcher.querySelectorAll('[data-shape]').forEach(button => button.onclick = () => {
      shape = button.dataset.shape;
      switcher.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      fields.forEach((field, i) => {
        const input = host.querySelector(`[data-control="${i}"]`);
        const box = input.closest('.model-field') || input.parentElement;
        box.hidden = shape === 'pyramid' && i === 1;
        // The lesson's own names apply to the shape the lesson is about (a bench that opens on the pyramid names its pyramid controls).
        const lbl = box.querySelector('label');
        if (lbl) lbl.firstChild.textContent = shape === 'pyramid' ? (model.shape === 'pyramid' && labels?.controls?.[i]?.en) || ['Base side', 'Width', 'Slant height'][i] : nameEn(field, i);
      });
      update();
    });
    // A bench may open on the square-pyramid net (model.shape): the shape is part of the model, not something to hunt for.
    if (model.shape === 'pyramid') switcher.querySelector('[data-shape="pyramid"]').click();
  }
  host.querySelector('[data-reset]').addEventListener('click', () => {
    values = [...resetTo]; valid = true; pinned = null; lensView?.reset(); riveView?.reset(resetTo); syncInputs(); host.querySelector('.model-error').textContent = ''; update();
  });
  update();
  return {
    get values() { return [...values]; }, get valid() { return valid; }, get offDefault() { return offDefault(); }, result: () => evaluate(model, values, { symbol, shape }),
    /** Put the model at these values (the Bridge and the Experiment Recorder restore settings this way). */
    set(next) { values = [...next]; valid = true; syncInputs(); host.querySelector('.model-error').textContent = ''; update(); },
    /** Forward check/misconception outcomes into the Rive visual companion without changing math truth. */
    setFeedback(outcome, opts) { riveView?.setFeedback(outcome, opts); },
  };
}

// Student-facing orientation for each live model: what the picture shows and what to watch.
const watch = {
  'array': ['Each square is one seat. Rows run across; the readout multiplies rows by seats per row.', 'Change one number at a time and watch whether the total grows or shrinks.'],
  'data:histogram': ['Each bar counts how many observations fall in one interval of width 5. Bars touch because the intervals are continuous.', 'Move one observation across an interval boundary and watch which bar loses one and which gains one.'],
  'data:box': ['Dots show every observation. The shaded box covers the middle half, from Q1 to Q3, with the median marked inside it.', 'Change only the largest value: the maximum moves, but does the median move?'],
  'data:spread': ['The box shows the middle half. Range measures the whole spread; IQR measures only the box.', 'Try to stretch the range without widening the box.'],
  'data:mean-mad': ['The readout gives the mean (fair share) and MAD, the average distance of the observations from the mean.', 'Make all values closer together and watch the MAD shrink while the mean can stay the same.'],
  'data:outlier': ['One unusual value sits far from the rest. Compare how the mean and the median respond to it.', 'Replace the unusual value with a typical one and compare both measures again.'],
  'decimal': ['Each jump on the number line is the price of one item. The last jump lands on the order total.', 'Predict where the last jump will land before changing a value. Decide whether the total should go up or down.'],
  'decimal:budget': ['The two boxes show price per item and number of items. Their product is the order total.', 'Predict the total before changing a value. Decide whether it should go up or down.'],
  'division': ['The long bar is the total supply. Each block is a full shipment (10 shipments when the picture says so), and a dashed piece is what is left over.', 'Keep the total fixed and make each shipment larger. What happens to the number of blocks?'],
  'ratio': ['Each block is one cup. The top row is the first ingredient; the bottom row is the second.', 'Scale both rows by the same factor and check that the simplified ratio does not change.'],
  'rate': ['The bar is the pack price cut into one equal part for each item. One part is the unit price.', 'Compare two offers using the same unit, dollars per one item.'],
  'conversion': ['Each equal piece is one unit of the first measure, marked with its size in the second. The whole bar is the converted length.', 'Double the length and check that the converted length also doubles.'],
  'growth': ['Points follow a rule y = (increase per step)·x + starting amount. The highlighted point shows the current input.', 'Change the starting amount and watch the whole line shift without changing its steepness.'],
  'growth:ratio-graph': ['Each point is (carriages, passengers). The line passes through (0, 0) because the relationship is proportional.', 'Change passengers per carriage and watch the steepness of the line.'],
  'percent': ['The hundred grid shades one square for each percent. The readout applies that percent to the whole amount.', 'Keep the percent fixed and change the whole. The shading stays the same while the amount changes.'],
  'percent:grid': ['Each hundred grid is one whole: one square is 1%. Values over 100% need a second whole. The readout applies the percent to the whole amount.', 'Predict what 150% will look like, then change the percent to 150 and compare the two grids.'],
  'percent:whole': ['The grid shows the percent. The readout works backward from a known part to recover the whole.', 'Check the recovered whole: multiply it by the percent as a decimal to get the part back.'],
  'area': ['The dashed segment is the perpendicular height. Area uses base and height, not slanted sides.', 'Double the height and predict whether the area doubles.'],
  'area:parallelogram': ['The dashed segment is the perpendicular height. The slanted side and horizontal shift change the shape, not the area.', 'Change the horizontal shift while keeping the base and height fixed. Does the area change?'],
  'area:trapezoid': ['The two horizontal sides are the parallel bases. The dashed segment is the perpendicular height.', 'Swap the two bases. Does the area change?'],
  'area:polygon': ['The regular polygon is split into congruent triangles meeting at the center. The apothem is each triangle’s height.', 'Add sides while keeping the side length and watch the area grow.'],
  'solid': ['The net shows all faces of the box laid flat. Volume counts the unit cubes that fill it.', 'Change one dimension and predict the new volume before reading it.'],
  'solid:surface': ['The net shows every face. Surface area adds the area of all faces; the pyramid net has one square and four triangles.', 'Switch between prism and pyramid nets and compare how the formulas use the dimensions.'],
  'fraction': ['Each strip is one whole unit, divided into equal parts. A portion uses some of those parts.', 'Make the serving size smaller and predict whether the number of portions grows or shrinks.'],
  'power': ['Each step makes copies of the block before it. The exponent counts the steps, which are the factors; the base says how many copies.', 'Raise the exponent by one and see the block grow by one more factor of the base. Then compare with base × exponent.'],
  'expression': ['The rectangle is split into two parts: a·x and a·b. Together they equal a(x + b).', 'Change x and check that both expression forms still give the same value.'],
  'factors': ['The lists show every factor of each number. The GCF is the largest shared factor; the LCM is the smallest shared multiple.', 'Choose two numbers with no common factor other than 1 and check what happens to the LCM.'],
  'line': ['Both locations sit on one number line. The readout compares them and measures their distance.', 'Place one point at the opposite of the other and watch the distances from zero.'],
  'coordinates': ['Point A and point B sit on a coordinate plane. The readout measures along horizontal and vertical streets.', 'Move one point so both share the same x-coordinate and check which distance becomes zero.'],
  'coordinates:rectangle': ['A and B are opposite corners of a rectangle. Width and height come from the coordinate differences.', 'Move one corner across an axis and check that the width is still a positive length.'],
  'coordinates:reflect': ['The readout lists A’s reflections across each axis. Move B to test which coordinate changes sign.', 'Reflect across the x-axis: x stays the same and y changes sign.'],
  'coordinates:symmetry': ['The readout lists A’s reflections across each axis. Move B to test which coordinate changes sign.', 'Reflect across the y-axis: y stays the same and x changes sign.'],
  'balance': ['The scale tips toward the heavier side. It balances only when the candidate value of x makes both sides equal.', 'Use the inverse operation to find x, then test it on the scale.'],
  'inequality': ['The highlighted ray shows every value that satisfies the rule. An open circle excludes the boundary; a closed circle includes it.', 'Test the boundary value itself and explain whether it qualifies.'],
};
export function guidance(model) {
  const plug = registered(model);
  if (plug) return { show: plug.guidance[0], tip: plug.guidance[1] };
  let [show, tip] = watch[`${model.kind}:${model.mode}`] || watch[model.kind] || ['The picture updates as you change the controls.', 'Change one quantity at a time and record what the readout shows.'];
  if (model.kind === 'fraction') { const n = portionNoun(model.mode); show = show.replace(/portion/g, n); tip = tip.replace(/portion/g, n); }
  return { show, tip };
}
