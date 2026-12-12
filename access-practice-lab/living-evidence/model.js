import { mission } from './mission.js';
export const KEY = 'accessPracticeLab:v1:living-evidence:rain-garden';
export const STAGES = ['access', 'investigate', 'discuss', 'sentences', 'explain', 'transfer'];
export const initialState = () => ({ version: 1, stage: 'access', mode: '2d', lang: 'en', support: true, seen: [], asked: [], clarified: [], sentences: { because: '', but: '', so: '' }, selected: [], original: '', revised: '', transfer: '', reply: '', recommendation: '' });
const uniqueKnown = (values, ids) => [...new Set(Array.isArray(values) ? values.filter((x) => ids.includes(x)) : [])];
const text = (value) => typeof value === 'string' ? value.slice(0, 4000) : '';
export function restore(raw) {
  const s = initialState();
  if (!raw || raw.version !== 1) return s;
  s.stage = STAGES.includes(raw.stage) ? raw.stage : s.stage;
  s.mode = raw.mode === '3d' ? '3d' : '2d';
  s.lang = ['en', 'es', 'both'].includes(raw.lang) ? raw.lang : 'en';
  s.support = typeof raw.support === 'boolean' ? raw.support : true;
  s.seen = uniqueKnown(raw.seen, mission.evidence.map((e) => e.id));
  s.selected = uniqueKnown(raw.selected, s.seen);
  s.asked = uniqueKnown(raw.asked, mission.dialogue.map((d) => d.id));
  s.clarified = uniqueKnown(raw.clarified, s.asked);
  for (const key of Object.keys(s.sentences)) s.sentences[key] = text(raw.sentences?.[key]);
  for (const key of ['original', 'revised', 'transfer', 'reply', 'recommendation']) s[key] = text(raw[key]);
  return s;
}
export function transition(state, action) {
  const next = restore(state);
  switch (action.type) {
    case 'stage': if (STAGES.includes(action.value)) next.stage = action.value; break;
    case 'mode': if (['2d', '3d'].includes(action.value)) next.mode = action.value; break;
    case 'lang': if (['en', 'es', 'both'].includes(action.value)) next.lang = action.value; break;
    case 'support': next.support = Boolean(action.value); break;
    case 'see': if (mission.evidence.some((e) => e.id === action.id) && !next.seen.includes(action.id)) next.seen.push(action.id); break;
    case 'ask': if (mission.dialogue.some((d) => d.id === action.id) && !next.asked.includes(action.id)) next.asked.push(action.id); break;
    case 'clarify': if (next.asked.includes(action.id) && !next.clarified.includes(action.id)) next.clarified.push(action.id); break;
    case 'select': if (next.seen.includes(action.id)) next.selected = action.value ? [...new Set([...next.selected, action.id])] : next.selected.filter((id) => id !== action.id); break;
    case 'sentence': if (Object.hasOwn(next.sentences, action.id)) next.sentences[action.id] = text(action.value); break;
    case 'write': if (['original', 'revised', 'transfer', 'reply', 'recommendation'].includes(action.id)) next[action.id] = text(action.value); break;
  }
  return next;
}
export function load(storage) { try { return { state: restore(JSON.parse(storage.getItem(KEY))), available: true }; } catch { return { state: initialState(), available: false }; } }
export function save(storage, state) { try { storage.setItem(KEY, JSON.stringify(restore(state))); return true; } catch { return false; } }
export function clear(storage) { try { storage.removeItem(KEY); return true; } catch { return false; } }
