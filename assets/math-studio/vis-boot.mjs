// Starts the hands-on tools and growing pictures that are on a Learning Lab page. Specs come from #ms-vis.
import { fitPictures } from './vis-fit.mjs';
import { mountTool } from './vis-tools.mjs';

const data = JSON.parse(document.getElementById('ms-vis')?.textContent || 'null');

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

document.querySelectorAll('[data-open-bench]').forEach((b) => b.addEventListener('click', () => {
  const bench = document.getElementById(b.dataset.openBench);
  if (!bench) return;
  // The model sits in "Watch me"; that card may not be the one on screen.
  const card = bench.closest('.ms-ustep');
  if (card?.hidden) document.querySelector(`[data-udot="${card.dataset.ustep}"]`)?.click();
  bench.open = true;
  bench.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  bench.querySelector('summary')?.focus({ preventScroll: true });
}));
if (data) {
  document.querySelectorAll('[data-vtool]').forEach((host) => {
    const spec = data.tools?.[host.dataset.vtool];
    if (!spec) return;
    // One broken tool must not stop the others, or the worked-example pictures.
    try { mountTool(host, spec, host.dataset.vtool); } catch (error) { console.error('Learning Lab tool', host.dataset.vtool, error); }
  });
}
followSteps();
fitPictures();
