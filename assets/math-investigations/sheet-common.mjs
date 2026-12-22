// What the printable student sheet and the teacher key share: which investigations the address asks for.
import { bi, getJson } from '../math-world/common.mjs';

export const UNITS = [2, 3, 4, 5, 6, 7, 8, 9];

/** `?lesson=3-3` or `?unit=3`; anything else falls back to Unit 2. */
export function selection(search) {
  const q = new URLSearchParams(search);
  const lesson = /^([2-9])-\d{1,2}$/.exec(q.get('lesson') || '');
  if (lesson) return { unit: Number(lesson[1]), lesson: lesson[0] };
  const unit = Number(q.get('unit'));
  return { unit: UNITS.includes(unit) ? unit : 2, lesson: '' };
}

export async function loadItems({ unit, lesson }) {
  const data = await getJson(`/data/math-investigations/unit-${unit}.json`);
  const items = data.items || data;
  return lesson ? items.filter((i) => i.lesson === lesson) : items;
}

export const unitNav = (current) =>
  `<nav class="ar-row sh-units" aria-label="Units / Unidades">${UNITS.map((u) => `<a class="ms-btn${u === current ? '' : ' ms-btn--quiet'}"${u === current ? ' aria-current="page"' : ''} href="?unit=${u}">${bi(`Unit ${u}`, `Unidad ${u}`)}</a>`).join('')}</nav>`;
