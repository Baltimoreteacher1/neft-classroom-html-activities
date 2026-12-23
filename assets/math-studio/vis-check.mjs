// The rules for Learning Lab hands-on tools: what a blank state looks like, when an answer is right, and what the key
// is. Pure functions, shared by the runtime (vis-tools.mjs) and the node gate (tools/math-studio-visuals.test.mjs).
const near = (a, b) => Math.abs(a - b) < 1e-6;

/** "1,200", "$3.50", "3 1/2", "7/2", "45%", "−4" → number; anything else → null. */
export function num(value) {
  const s = String(value ?? '').trim().replace(/−/g, '-').replace(/[,$%\s]+(?=$)/g, '').replace(/[,$]/g, '').trim();
  let m = s.match(/^(-?)(\d+)\s+(\d+)\/(\d+)$/);
  if (m) return (m[1] ? -1 : 1) * (Number(m[2]) + Number(m[3]) / Number(m[4]));
  m = s.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (m) return Number(m[1]) / Number(m[2]);
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}
const norm = (s) => String(s ?? '').toLowerCase().replace(/−/g, '-').replace(/\s+/g, '').replace(/[.]$/, '');

/** A typed table cell against its key (a value or a list of accepted values). */
export function cellRight(key, typed) {
  const list = Array.isArray(key) ? key : [key];
  const n = num(typed);
  return list.some((k) => {
    const kn = num(k);
    if (kn !== null && n !== null) return near(kn, n);
    return norm(k) === norm(typed) && norm(typed) !== '';
  });
}

export const blanks = (s) => (s.rows || []).flatMap((row) => row.filter((c) => c !== null && typeof c === 'object'));

export function blankState(s) {
  switch (s.kind) {
    case 'line': case 'plane': return s.targets.map(() => null);
    case 'inequality': return { value: null, closed: null, dir: null };
    case 'table': return blanks(s).map(() => '');
    case 'shade': return (s.grid ? [s] : s.rows).map(() => 0);
    case 'bars': return s.labels.map(() => 0);
    case 'sort': return s.items.map(() => null);
    default: return null;
  }
}

export function answerState(s) {
  switch (s.kind) {
    case 'line': return s.targets.map((p) => p.v);
    case 'plane': return s.targets.map((p) => ({ x: p.x, y: p.y }));
    case 'inequality': return { value: s.at, closed: s.closed, dir: s.dir };
    case 'table': return blanks(s).map((c) => String(Array.isArray(c.a) ? c.a[0] : c.a));
    case 'shade': return s.grid ? [s.answer] : s.rows.map((r) => r.answer);
    case 'bars': return [...s.answer];
    case 'sort': return s.items.map((i) => i.bin);
    default: return null;
  }
}

/** Indexes (or field names) that are not right yet; [] means solved. */
export function wrongParts(s, state) {
  const bad = (list, ok) => list.map((v, i) => (ok(v, i) ? null : i)).filter((i) => i !== null);
  switch (s.kind) {
    case 'line': return bad(state, (v, i) => v !== null && near(v, s.targets[i].v));
    case 'plane': return bad(state, (v, i) => v && near(v.x, s.targets[i].x) && near(v.y, s.targets[i].y));
    case 'inequality': return [['value', state.value !== null && near(state.value, s.at)], ['closed', state.closed === s.closed], ['dir', state.dir === s.dir]].filter(([, ok]) => !ok).map(([k]) => k);
    case 'table': { const keys = blanks(s); return bad(state, (v, i) => cellRight(keys[i].a, v)); }
    case 'shade': return bad(state, (v, i) => v === (s.grid ? s.answer : s.rows[i].answer));
    case 'bars': return bad(state, (v, i) => v === s.answer[i]);
    case 'sort': return bad(state, (v, i) => v === s.items[i].bin);
    default: return [];
  }
}

export const started = (s, state) => JSON.stringify(state) !== JSON.stringify(blankState(s));
