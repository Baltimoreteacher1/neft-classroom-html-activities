// Learning Lab journey trail (Rive asset rive/lab-journey, contract rive/lab-journey/contract.json).
// journeyValues() turns the saved route (visited stages, stage on screen) into the drawing's numbers; it is pure and
// tested in tools/math-studio.test.mjs. journeySVG() is the complete static picture; mountJourney() draws the Rive
// version over it when Rive is allowed. Visits are navigation cues: nothing here grades, scores or stores anything.

export const STATION_X = [80, 240, 400, 560];
const CY = 72;
const STAGE_CLASS = ['understand', 'practice', 'apply', 'reflect'];

/** @param {string[]} stages the page's stages in order; @param {string[]} visited; @param {string} current */
export function journeyValues(stages, visited, current) {
  const lit = [0, 1, 2, 3].map((i) => (stages[i] && visited.includes(stages[i]) ? 1 : 0));
  const furthest = lit.lastIndexOf(1);
  const at = Math.max(0, stages.indexOf(current));
  return {
    s1: lit[0],
    s2: lit[1],
    s3: lit[2],
    s4: lit[3],
    trail: furthest <= 0 ? 0 : furthest / 3,
    current: Math.min(4, at + 1),
    count: lit.reduce((a, b) => a + b, 0),
  };
}

const ICONS = [
  '<circle cx="0" cy="-5" r="10" fill="#F2C15B" stroke="#17324D" stroke-width="3"/><rect x="-5" y="7" width="10" height="6" rx="2" fill="#17324D"/>',
  '<circle r="15" fill="none" stroke="#17324D" stroke-width="3"/><circle r="8" fill="none" stroke="#1FA6A2" stroke-width="3"/><circle r="3" fill="#17324D"/>',
  '<path d="M-5 -14 L13 -8 L-5 -2 Z" fill="#C8673F"/><path d="M-5 -15 V14 M-14 14 H14" fill="none" stroke="#17324D" stroke-width="3" stroke-linecap="round"/>',
  '<path d="M0 -14 L4.6 -4.8 L14.7 -3.3 L7.4 3.9 L9.1 14 L0 9.2 L-9.1 14 L-7.4 3.9 L-14.7 -3.3 L-4.6 -4.8 Z" fill="#F2C15B" stroke="#17324D" stroke-width="2.5" stroke-linejoin="round"/>',
];

/** The static drawing (same geometry as the .riv). */
export function journeySVG(v) {
  const stations = STATION_X.map(
    (x, i) =>
      `<g class="ms-jr__st ms-jr__st--${STAGE_CLASS[i]}" transform="translate(${x} ${CY})"><circle class="ms-jr__halo" r="36"/><circle r="28" fill="#F7F4EC"/>${ICONS[i]}</g>`,
  ).join('');
  const svg = `<svg class="ms-jr__svg" viewBox="0 0 640 150" aria-hidden="true" focusable="false"><path d="M80 ${CY} H560" stroke="rgb(255 255 255 / 30%)" stroke-width="8" stroke-linecap="round"/><path class="ms-jr__fill" d="M80 ${CY} H80" stroke="#F2C15B" stroke-width="8" stroke-linecap="round"/>${stations}<circle class="ms-jr__ring" cx="80" cy="${CY}" r="45" fill="none" stroke="#FFE093" stroke-width="4"/></svg>`;
  return svg;
}

function paint(svg, v) {
  svg.querySelectorAll('.ms-jr__st').forEach((g, i) => g.classList.toggle('is-lit', v[`s${i + 1}`] === 1));
  const fill = svg.querySelector('.ms-jr__fill');
  fill.setAttribute('d', `M80 ${CY} H${80 + v.trail * 480}`);
  fill.style.visibility = v.trail > 0 ? 'visible' : 'hidden';
  svg.querySelector('.ms-jr__ring').setAttribute('cx', String(STATION_X[v.current - 1]));
}

/** Draws the static trail in `host`, then the Rive trail over it when allowed. Returns update(values). */
export function mountJourney(host, first) {
  host.innerHTML = journeySVG(first);
  const svg = host.querySelector('svg');
  paint(svg, first);
  const startCount = first.count;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = first;
  let celebrated = false;
  let rive = null;
  import('/assets/rive/rive-stage.js')
    .then(({ mountRiveAsset }) => {
      if (!host.isConnected) return;
      const { count, ...values } = last;
      rive = mountRiveAsset(host, 'lab-journey', { fallback: svg, values });
    })
    .catch(() => {
      host.dataset.rive = 'fallback';
    });
  return function update(v) {
    paint(svg, v);
    if (rive) {
      for (const k of ['s1', 's2', 's3', 's4', 'trail', 'current']) rive.set(k, v[k]);
      if (!reduce && v.current !== last.current) rive.fire('arrive');
      if (!reduce && !celebrated && startCount < 4 && v.count === 4) {
        celebrated = true;
        rive.fire('complete');
      }
    }
    last = v;
  };
}
