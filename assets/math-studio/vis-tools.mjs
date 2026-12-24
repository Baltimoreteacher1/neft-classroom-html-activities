// Hands-on tools in the Learning Labs: students place points, fill tables, shade parts, build graphs and sort, then
// check. Also steps the worked-example pictures along with "Show the next step". Specs come from #ms-vis; work is saved
// on this device under its own key, so the lesson's saved state keeps its shape.
import { barsSvg, esc, fmt, inequalitySvg, LETTERS, lineGeo, lineValue, numberLineSvg, planeGeo, planeSvg, shadeSvg, snap } from './vis-draw.mjs';
import { fitPictures } from './vis-fit.mjs';
import { answerState, blankState, cleanState, started, wrongParts } from './vis-check.mjs';

export const VIS_PREFIX = 'ewl:math-studio:vis:';
const data = JSON.parse(document.getElementById('ms-vis')?.textContent || 'null');
const lessonId = document.body.dataset.lesson;
const spanish = () => document.body.classList.contains('ms-es');
const bi = (en, es) => `<span class="t-en">${esc(en)}</span>${es && es !== en ? `<span class="t-es" lang="es">${esc(es)}</span>` : ''}`;
const say = (en, es) => (spanish() && es ? es : en);
let saved = {};
try { saved = JSON.parse(localStorage.getItem(VIS_PREFIX + lessonId) || '{}'); } catch { saved = {}; }
if (!saved || typeof saved !== 'object' || Array.isArray(saved)) saved = {};
const persist = () => { try { localStorage.setItem(VIS_PREFIX + lessonId, JSON.stringify(saved)); } catch { /* storage off: keep in memory */ } };

// A point is A, B, C unless the lesson names it (A′ for the image of A).
const tag = (targets, i) => targets[i]?.letter || LETTERS[i];
const svgPoint = (svg, event) => {
  const box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
  const k = Math.min(box.width / vb.width, box.height / vb.height);
  return { x: (event.clientX - box.left - (box.width - vb.width * k) / 2) / k, y: (event.clientY - box.top - (box.height - vb.height * k) / 2) / k };
};

/* ---- Kind views: draw(spec, state, ui) -> html; bind(host, spec, state, ui, change) ---- */
const chips = (targets, state, ui, shown) => `<div class="vt-chips" role="group" aria-label="Choose what to place / Elige qué colocar">${targets.map((p, i) => `<button type="button" class="vt-chip${ui.bad.includes(i) ? ' is-bad' : ''}" data-pick="${i}" aria-pressed="${ui.pick === i}"><b>${esc(tag(targets, i))}</b>${String(p.name ?? '').replace("'", '′') === tag(targets, i) ? '' : ` ${bi(p.name, p.nameEs)}`}${state[i] !== null ? ` <span class="vt-chip__v">${shown(state[i])}</span>` : ''}</button>`).join('')}</div>`;
const nudger = (axes) => `<div class="vt-nudge">${axes.map(([axis, dir, glyph, en]) => `<button type="button" data-nudge="${axis}${dir}" aria-label="${en}">${glyph}</button>`).join('')}</div>`;
const nextUnplaced = (state, at) => { const i = state.findIndex((v, k) => k > at && v === null); return i >= 0 ? i : state.findIndex((v) => v === null); };

function bindPlacing(host, ui, change, place, nudge) {
  host.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => { ui.pick = Number(b.dataset.pick); change(false); }));
  const stage = host.querySelector('.vt-stage');
  stage.addEventListener('click', (e) => { const svg = e.target.closest('svg'); if (svg) place(svgPoint(svg, e)); });
  stage.addEventListener('keydown', (e) => {
    const move = { ArrowLeft: 'x-', ArrowRight: 'x+', ArrowUp: 'y+', ArrowDown: 'y-' }[e.key];
    if (move) { e.preventDefault(); nudge(move); }
    else if (e.key === 'Enter') { e.preventDefault(); ui.pick = (ui.pick + 1) % host.querySelectorAll('[data-pick]').length; change(false); }
  });
  host.querySelectorAll('[data-nudge]').forEach((b) => b.addEventListener('click', () => nudge(b.dataset.nudge)));
}

const KINDS = {
  line: {
    draw(s, state, ui) {
      const marks = [...(s.given || []).map((g) => ({ v: g.v, label: say(g.label, g.labelEs) ?? fmt(g.v), cls: 'is-given' })),
        ...state.flatMap((v, i) => (v === null ? [] : [{ v, label: tag(s.targets, i), cls: ui.bad.includes(i) ? 'is-bad' : ui.pick === i ? 'is-pick' : '' }]))];
      const aria = `Number line from ${s.min} to ${s.max}. ${marks.map((m) => `${m.label} at ${m.v}`).join(', ')}`;
      return `${chips(s.targets, state, ui, fmt)}<div class="vt-stage" tabindex="0" role="application" aria-label="Number line: arrow keys move the chosen point / Recta numérica: las flechas mueven el punto">${numberLineSvg(s, marks, aria, ui.width)}</div>${nudger([['x', '-', '◀', 'Move left'], ['x', '+', '▶', 'Move right']])}`;
    },
    bind(host, s, state, ui, change) {
      const set = (v) => { state[ui.pick] = v; change(true); };
      bindPlacing(host, ui, change,
        (p) => { const at = ui.pick; state[at] = lineValue(s, p.x, lineGeo(ui.width)); const n = s.targets.length > 1 ? nextUnplaced(state, at) : -1; if (n >= 0) ui.pick = n; change(true); },
        (m) => { if (m[0] === 'x') set(snap((state[ui.pick] ?? snap(0, s.min, s.max, s.step)) + (m[1] === '+' ? s.step : -s.step), s.min, s.max, s.step)); });
    },
  },
  plane: {
    draw(s, state, ui) {
      const marks = [...(s.given || []).map((g) => ({ x: g.x, y: g.y, label: say(g.label, g.labelEs) ?? `(${fmt(g.x)}, ${fmt(g.y)})`, cls: 'is-given', loose: g.loose })),
        ...state.flatMap((v, i) => (v ? [{ ...v, label: `${tag(s.targets, i)} (${fmt(v.x)}, ${fmt(v.y)})`, cls: ui.bad.includes(i) ? 'is-bad' : ui.pick === i ? 'is-pick' : '' }] : []))];
      const aria = `Coordinate plane. ${marks.map((m) => `${m.label}`).join(', ')}`;
      return `${chips(s.targets, state, ui, (v) => `(${fmt(v.x)}, ${fmt(v.y)})`)}<div class="vt-stage" tabindex="0" role="application" aria-label="Coordinate plane: arrow keys move the chosen point / Plano: las flechas mueven el punto">${planeSvg(s, marks, aria, ui.width)}</div>${nudger([['x', '-', '◀', 'Move left'], ['x', '+', '▶', 'Move right'], ['y', '+', '▲', 'Move up'], ['y', '-', '▼', 'Move down']])}`;
    },
    bind(host, s, state, ui, change) {
      const g = planeGeo(s, ui.width);
      bindPlacing(host, ui, change,
        (p) => { const at = ui.pick; state[at] = g.value(p.x, p.y); const n = nextUnplaced(state, at); if (n >= 0) ui.pick = n; change(true); },
        (m) => {
          const cur = state[ui.pick] || { x: snap(0, s.xMin, s.xMax, s.xStep), y: snap(0, s.yMin, s.yMax, s.yStep) };
          const d = m[1] === '+' ? 1 : -1;
          state[ui.pick] = m[0] === 'x' ? { x: snap(cur.x + d * s.xStep, s.xMin, s.xMax, s.xStep), y: cur.y } : { x: cur.x, y: snap(cur.y + d * s.yStep, s.yMin, s.yMax, s.yStep) };
          change(true);
        });
    },
  },
  inequality: {
    draw(s, state, ui) {
      const opt = (key, value, en, es) => `<button type="button" class="vt-chip${ui.bad.includes(key) ? ' is-bad' : ''}" data-set="${key}" data-value="${value}" aria-pressed="${String(state[key]) === String(value)}">${bi(en, es)}</button>`;
      return `<div class="vt-stage" tabindex="0" role="application" aria-label="Number line: arrow keys move the boundary / Las flechas mueven el punto límite">${inequalitySvg(s, state, `Number line graph. Boundary ${state.value ?? 'not set'}, ${state.closed === null ? 'circle not chosen' : state.closed ? 'closed circle' : 'open circle'}, ${state.dir ? `shaded ${state.dir}` : 'no shading'}`, ui.width)}</div>
        <p class="vt-hint">${bi('1. Tap the line to set the boundary.', '1. Toca la recta para marcar el límite.')} ${bi('2. Choose the circle and the shading.', '2. Elige el círculo y el sombreado.')}</p>${nudger([['x', '-', '◀', 'Move left'], ['x', '+', '▶', 'Move right']])}
        <div class="vt-chips">${opt('closed', false, '○ Open circle', '○ Círculo abierto')}${opt('closed', true, '● Closed circle', '● Círculo cerrado')}${opt('dir', 'left', '◀ Shade left', '◀ Sombrear a la izquierda')}${opt('dir', 'right', 'Shade right ▶', 'Sombrear a la derecha ▶')}</div>`;
    },
    bind(host, s, state, ui, change) {
      host.querySelectorAll('[data-set]').forEach((b) => b.addEventListener('click', () => { state[b.dataset.set] = b.dataset.set === 'closed' ? b.dataset.value === 'true' : b.dataset.value; change(true); }));
      const nudge = (m) => { if (m[0] === 'x') { state.value = snap((state.value ?? snap(0, s.min, s.max, s.step)) + (m[1] === '+' ? s.step : -s.step), s.min, s.max, s.step); change(true); } };
      bindPlacing(host, ui, change, (p) => { state.value = lineValue(s, p.x, lineGeo(ui.width)); change(true); }, nudge);
    },
  },
  table: {
    draw(s, state, ui) {
      let k = 0;
      const head = s.headers.map((h, i) => `<th scope="col">${bi(h, s.headersEs?.[i])}</th>`).join('');
      const rows = s.rows.map((row, r) => `<tr>${row.map((c, i) => {
        if (c === null || typeof c !== 'object') return `<td>${bi(String(c ?? ''), s.rowsEs?.[r]?.[i] ?? undefined)}</td>`;
        const n = k++;
        // A long answer ("10 × 10 × 10") needs a wider box than the default.
        const chars = String(Array.isArray(c.a) ? c.a[0] : c.a).length;
        const wide = chars > 4 ? ` style="width:${Math.min(chars + 2, 16)}ch"` : '';
        return `<td class="vt-blank${ui.bad.includes(n) ? ' is-bad' : ''}"><input type="text" data-cell="${n}"${wide} value="${esc(state[n])}" inputmode="${typeof c.a === 'number' ? 'decimal' : 'text'}" autocomplete="off" spellcheck="false" aria-label="${esc(`${s.headers[i]}, row ${r + 1}`)}"></td>`;
      }).join('')}</tr>`).join('');
      return `<div class="vt-stage vt-stage--table"><table class="vt-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
    },
    bind(host, _s, state, _ui, change) {
      host.querySelectorAll('[data-cell]').forEach((el) => el.addEventListener('input', () => { state[Number(el.dataset.cell)] = el.value; change(false, true); }));
    },
  },
  shade: {
    draw(s, state, ui) {
      const rows = s.grid ? [s] : s.rows;
      return `<div class="vt-stage">${rows.map((row, i) => {
        const parts = s.grid ? 100 : row.parts, label = row.label ? `<p class="vt-rowlabel">${bi(row.label, row.labelEs)}</p>` : '';
        return `<div class="vt-shaderow${ui.bad.includes(i) ? ' is-bad' : ''}" data-row="${i}">${label}${shadeSvg(parts, state[i], s.grid, `${state[i]} of ${parts} parts shaded`)}<div class="vt-range"><input type="range" min="0" max="${parts}" step="1" value="${state[i]}" aria-label="${esc(`Shaded parts${row.label ? `: ${row.label}` : ''}`)}"><output>${state[i]} / ${parts}</output></div></div>`;
      }).join('')}</div>`;
    },
    bind(host, _s, state, _ui, change) {
      host.querySelectorAll('[data-row]').forEach((row) => {
        const i = Number(row.dataset.row);
        row.querySelector('input').addEventListener('change', (e) => { state[i] = Number(e.target.value); change(true); });
        row.querySelector('svg').addEventListener('click', (e) => {
          const part = e.target.closest('[data-part]');
          if (!part) return;
          const n = Number(part.dataset.part);
          state[i] = state[i] === n ? n - 1 : n; change(true);
        });
      });
    },
  },
  bars: {
    draw(s, state, ui) {
      const step = (i, d, glyph, en) => `<button type="button" data-bar="${i}" data-d="${d}" aria-label="${esc(`${en}: ${s.labels[i]}`)}">${glyph}</button>`;
      return `<div class="vt-stage">${barsSvg(s, state, `${s.dots ? 'Dot plot' : 'Bar graph'}: ${s.labels.map((l, i) => `${l} has ${state[i]}`).join(', ')}`, ui.width)}</div>
        <div class="vt-steppers">${s.labels.map((l, i) => `<div class="vt-stepper${ui.bad.includes(i) ? ' is-bad' : ''}"><span>${esc(l)}</span><div>${step(i, -1, '−', 'Remove one')}<output>${state[i]}</output>${step(i, 1, '+', 'Add one')}</div></div>`).join('')}</div>`;
    },
    bind(host, s, state, _ui, change) {
      host.querySelectorAll('[data-bar]').forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.bar);
        state[i] = Math.min(s.max, Math.max(0, state[i] + Number(b.dataset.d))); change(true);
      }));
    },
  },
  sort: {
    draw(s, state, ui) {
      return `<div class="vt-stage"><ul class="vt-sort">${s.items.map((item, i) => `<li class="${ui.bad.includes(i) ? 'is-bad' : ''}"><span class="vt-sort__text">${bi(item.text, item.textEs)}</span><span class="vt-sort__bins" role="group" aria-label="${esc(item.text)}">${s.bins.map((b, k) => `<button type="button" class="vt-chip" data-item="${i}" data-bin="${k}" aria-pressed="${state[i] === k}">${bi(b.label, b.labelEs)}</button>`).join('')}</span></li>`).join('')}</ul></div>`;
    },
    bind(host, _s, state, _ui, change) {
      host.querySelectorAll('[data-bin]').forEach((b) => b.addEventListener('click', () => { state[Number(b.dataset.item)] = Number(b.dataset.bin); change(true); }));
    },
  },
};

/** One tool in one slot: draw, save, check, reveal and reset. */
export function mountTool(host, spec, key) {
  const view = KINDS[spec.kind];
  if (!view) return;
  const free = Boolean(spec.free);
  const record = saved[key] && typeof saved[key] === 'object' ? saved[key] : null;
  let state = cleanState(spec, record?.state);
  let tries = Number.isInteger(record?.tries) ? record.tries : 0;
  // A saved "solved" only stands while the saved work still answers the tool as it is written today.
  let solved = ['own', 'shown'].includes(record?.solved) && !wrongParts(spec, state).length ? record.solved : false;
  const ui = { pick: 0, bad: [] };
  host.classList.add('vt');
  host.innerHTML = `<div class="vt-head"><span class="vt-badge">${bi('Try it', 'Pruébalo')}</span><p class="vt-ask">${bi(spec.ask, spec.askEs)}</p></div><div class="vt-body"></div>
    <div class="vt-actions">${free ? '' : `<button type="button" class="ms-btn ms-btn--sm" data-vt="check">${bi('Check', 'Revisar')}</button><button type="button" class="ms-btn ms-btn--link ms-btn--sm" data-vt="show" hidden>${bi('Show me', 'Muéstrame')}</button>`}<button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-vt="reset">${bi('Reset', 'Reiniciar')}</button></div>
    <p class="vt-fb" role="status" aria-live="polite"></p>`;
  const body = host.querySelector('.vt-body'), fb = host.querySelector('.vt-fb'), show = host.querySelector('[data-vt="show"]');
  const verdict = () => {
    host.dataset.solved = String(Boolean(solved));
    if (show) show.hidden = tries < 2 || Boolean(solved);
    if (solved) fb.innerHTML = `<strong>${solved === 'shown' ? bi('Here is one way.', 'Esta es una forma.') : bi('✓ Correct.', '✓ Correcto.')}</strong> ${spec.done ? bi(spec.done, spec.doneEs) : ''}`;
  };
  const store = () => { saved[key] = { state, tries, solved }; persist(); };
  const paint = () => {
    // Keep keyboard focus where it was across a redraw.
    const active = body.contains(document.activeElement) ? document.activeElement : null;
    const mark = active && ['data-pick', 'data-nudge', 'data-set', 'data-bar', 'data-bin'].filter((a) => active.hasAttribute(a)).map((a) => `[${a}="${active.getAttribute(a)}"]`).join('')
      + (active.dataset.item ? `[data-item="${active.dataset.item}"]` : '') + (active.dataset.d ? `[data-d="${active.dataset.d}"]` : '') + (active.dataset.value ? `[data-value="${active.dataset.value}"]` : '');
    const inStage = active?.classList.contains('vt-stage');
    const row = active?.type === 'range' ? active.closest('[data-row]')?.dataset.row : undefined;
    ui.width = body.clientWidth || ui.width;
    body.innerHTML = view.draw(spec, state, ui);
    view.bind(body, spec, state, ui, (answered, typing) => {
      if (answered || typing) { ui.bad = []; solved = false; fb.textContent = ''; store(); }
      const at = state?.[ui.pick];
      if (answered && ['line', 'plane'].includes(spec.kind)) setTimeout(() => {
        const last = typeof at === 'number' ? fmt(at) : at ? `(${fmt(at.x)}, ${fmt(at.y)})` : '';
        fb.innerHTML = last ? `<span class="vt-sr">${esc(say('Point at', 'Punto en'))} ${esc(last)}</span>` : '';
      }, 0);
      if (typing) verdict(); else paint();
    });
    const stage = body.querySelector('.vt-stage');
    const picture = stage?.querySelector('svg[role="img"]');
    if (stage && picture && ['line', 'plane', 'inequality'].includes(spec.kind)) stage.setAttribute('aria-description', picture.getAttribute('aria-label'));
    if (mark) body.querySelector(mark)?.focus();
    else if (inStage) body.querySelector('.vt-stage')?.focus({ preventScroll: true });
    else if (row !== undefined) body.querySelector(`[data-row="${row}"] input`)?.focus();
    verdict();
  };
  host.querySelector('[data-vt="check"]')?.addEventListener('click', () => {
    if (!started(spec, state)) { fb.innerHTML = bi('Try it first, then check.', 'Primero inténtalo y luego revisa.'); return; }
    ui.bad = wrongParts(spec, state);
    if (ui.bad.length) {
      tries++;
      store(); paint();
      fb.innerHTML = `<strong>${bi('Not yet.', 'Todavía no.')}</strong> ${bi('Fix the parts marked in orange.', 'Corrige las partes marcadas en naranja.')} ${spec.tip ? bi(spec.tip, spec.tipEs) : ''}`;
    } else { solved = 'own'; store(); paint(); }
  });
  show?.addEventListener('click', () => { state = answerState(spec); solved = 'shown'; ui.bad = []; store(); paint(); });
  host.querySelector('[data-vt="reset"]').addEventListener('click', () => { state = blankState(spec); tries = 0; solved = false; ui.bad = []; ui.pick = 0; fb.textContent = ''; store(); paint(); });
  document.getElementById('ms-lang')?.addEventListener('click', () => setTimeout(paint, 0));
  paint();
  // Hidden tabs and tasks have no width until they open; redraw when the column's width changes.
  new ResizeObserver(([entry]) => { const w = Math.round(entry.contentRect.width); if (w && Math.abs(w - (ui.width || 0)) > 8) paint(); }).observe(body);
}

/** Worked examples: show the picture for the latest step that is on screen. */
function followSteps() {
  document.querySelectorAll('[data-frames]').forEach((figure) => {
    const card = figure.closest('[data-walk]');
    if (!card) return;
    const frames = [...figure.querySelectorAll('[data-frame-at]')];
    const sync = () => {
      const shown = [...card.querySelectorAll('ol > li')].filter((li) => !li.hidden).length;
      const current = frames.filter((f) => Number(f.dataset.frameAt) <= shown).pop() || frames[0];
      frames.forEach((f) => { f.hidden = f !== current; });
    };
    new MutationObserver(sync).observe(card.querySelector('ol'), { attributes: true, subtree: true, attributeFilter: ['hidden'] });
    sync();
  });
}

/** Finished Understand steps fold to their heading so the page stays short; the heading button opens them again. */
function foldSteps() {
  document.querySelectorAll('#understand [data-ustep]').forEach((section) => {
    const next = section.querySelector('.ms-ustep__next');
    const head = section.querySelector('h3');
    if (!next || !head) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ms-fold';
    const fold = (on) => {
      section.classList.toggle('is-folded', on);
      button.hidden = !next.hidden;
      button.setAttribute('aria-expanded', String(!on));
      button.innerHTML = on ? bi('Show', 'Mostrar') : bi('Hide', 'Ocultar');
    };
    head.append(button);
    button.addEventListener('click', () => fold(!section.classList.contains('is-folded')));
    new MutationObserver(() => fold(next.hidden)).observe(next, { attributes: true, attributeFilter: ['hidden'] });
    fold(next.hidden);
  });
}

document.querySelectorAll('[data-open-bench]').forEach((b) => b.addEventListener('click', () => {
  const bench = document.getElementById(b.dataset.openBench);
  if (!bench) return;
  bench.closest('.ms-ustep')?.classList.remove('is-folded');
  bench.open = true;
  bench.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  bench.querySelector('summary')?.focus({ preventScroll: true });
}));
if (data) {
  document.querySelectorAll('[data-vtool]').forEach((host) => {
    const spec = data.tools?.[host.dataset.vtool];
    if (!spec) return;
    // One broken tool must not stop the others, the worked-example pictures or the folding.
    try { mountTool(host, spec, host.dataset.vtool); } catch (error) { console.error('Learning Lab tool', host.dataset.vtool, error); }
  });
}
followSteps();
foldSteps();
fitPictures();
