// A small drawing box for written answers: pen, undo, clear. Strokes are saved as rounded points, so a drawing stays small.
import { bi } from './items.mjs';

const W = 640, H = 240, MAX_POINTS = 6000;

export function mountSketch(host, { saved, onSave }) {
  if (!host || host.dataset.ready) return;
  host.dataset.ready = '1';
  let ink = Array.isArray(saved) ? saved.filter(Array.isArray) : [];
  host.innerHTML = `<canvas class="mt-canvas" width="${W * 2}" height="${H * 2}" role="img" aria-label="Drawing box / Cuadro para dibujar"></canvas><div class="ms-row ms-row--tight"><button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-undo>${bi('Undo', 'Deshacer')}</button><button type="button" class="ms-btn ms-btn--quiet ms-btn--sm" data-clear>${bi('Clear drawing', 'Borrar dibujo')}</button><span class="ms-muted">${bi('Drawing is optional. You can explain with words.', 'Dibujar es opcional. Puedes explicar con palabras.')}</span></div>`;
  const canvas = host.querySelector('canvas'), g = canvas.getContext('2d');
  const paint = () => {
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, W, H);
    g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#17324D';
    for (const line of ink) {
      g.beginPath();
      for (let i = 0; i < line.length; i += 2) g.lineTo(line[i], line[i + 1]);
      if (line.length === 2) g.lineTo(line[0] + 0.1, line[1]);
      g.stroke();
    }
  };
  let line = null;
  const point = (e) => { const b = canvas.getBoundingClientRect(); return [Math.round((e.clientX - b.left) / b.width * W), Math.round((e.clientY - b.top) / b.height * H)]; };
  canvas.addEventListener('pointerdown', (e) => {
    if (ink.reduce((n, l) => n + l.length, 0) > MAX_POINTS) return;
    line = point(e); ink.push(line);
    canvas.setPointerCapture(e.pointerId); paint();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!line) return;
    const [x, y] = point(e);
    if (Math.hypot(x - line.at(-2), y - line.at(-1)) >= 3) { line.push(x, y); paint(); }
  });
  const end = () => { if (line) { line = null; onSave(ink); } };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  host.querySelector('[data-undo]').addEventListener('click', () => { ink.pop(); paint(); onSave(ink); });
  host.querySelector('[data-clear]').addEventListener('click', () => { ink = []; paint(); onSave(ink); });
  paint();
}
