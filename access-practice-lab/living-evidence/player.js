import { S, apply, resetWork, esc, t, P, pair, mission, missionEs, ui, evPlain, guideLine, guidePlain, gotLine } from './core.js';
import { validateMission } from './mission.js';
import { validateTranslation } from './mission-es.js';
import { STAGES } from './model.js';
import { stageName, plain } from './i18n.js';
import { views } from './views.js';
import { icon } from './icons.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');
let renderToken = 0; let recording = null; let stream = null; let discardRecording = false; let micPending = false; let micGeneration = 0; let luma = null; let settingsOpen = false; let found = 0;
S.recordingUrl = '';
const stageIndex = () => STAGES.indexOf(S.state.stage);
const setStatus = (text) => { S.status = text; const n = $('#status'); if (n) n.textContent = text; };
const saveStatus = () => (S.storageOK ? '' : P('noSave'));

// ---- Luma (the shared guide). Optional: the page works without it.
const LUMA_STATE = ['greeting', 'pointing', 'asking', 'explaining', 'thinking', 'encouraging'];
async function mountLuma() {
  try {
    const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = '/lp/assets/luma/luma.css'; document.head.append(link);
    const { mountAvatar } = await import('/lp/assets/luma/avatar.js');
    luma = mountAvatar($('#luma'), { size: 112, title: 'Luma' });
    luma.set(LUMA_STATE[stageIndex()]);
  } catch { luma = null; $('#luma').hidden = true; }
}
const lumaSet = (s, back) => { luma?.set(s); if (back) setTimeout(() => luma?.set(LUMA_STATE[stageIndex()]), back); };

// ---- Chrome: header, trail, settings, guide, footer
function langButtons() {
  const b = (id, html) => `<button type="button" data-lang="${id}" aria-pressed="${S.state.lang === id}">${html}</button>`;
  return `<div class="seg" role="group" aria-label="Language / Idioma">${b('en', '<span lang="en">English</span>')}${b('es', '<span lang="es">Español</span>')}${b('both', '<span lang="en">English</span> + <span lang="es">Español</span>')}</div>`;
}
function chrome() {
  const l = S.state.lang; const i = stageIndex();
  document.documentElement.lang = l === 'es' ? 'es' : 'en';
  document.title = l === 'es' ? missionEs.title : l === 'both' ? `${mission.title} / ${missionEs.title}` : mission.title;
  $('#mast-back').textContent = `← ${ui.back[0]}`;
  $('#brand').textContent = pair(mission.title, missionEs.title);
  $('#skip').textContent = P('skip');
  $('#trail').setAttribute('aria-label', P('stagesNav'));
  $('#trail').innerHTML = `<ol>${STAGES.map((id, n) => `<li><button type="button" class="step${n < i ? ' done' : ''}" data-stage="${id}" ${n === i ? 'aria-current="step"' : ''} aria-label="${esc(`${n + 1}. ${stageName(l, n)}`)}"><span class="num">${n < i ? icon.check : n + 1}</span><span class="name">${esc(stageName(l, n))}</span></button></li>`).join('')}</ol>`;
  $('#settings').innerHTML = `<details class="menu"${settingsOpen ? ' open' : ''}><summary aria-label="${esc(P('settings'))}">${icon.gear}<span>${esc(pair(ui.settings[0], ui.settings[1]))}</span></summary><div class="menu-body"><p class="menu-h">${t('settingsLang')}</p>${langButtons()}
<button type="button" class="btn" data-support aria-pressed="${S.state.support}">${t(S.state.support ? 'supportOn' : 'supportOff')}</button><button type="button" class="btn" data-delete>${icon.trash}${t('deleteWork')}</button><a class="btn" href="./teacher.html">${icon.lock}${t('forTeachers')}</a></div></details>`;
  const done = S.state.revised.trim() || S.state.original.trim();
  $('#guide-text').innerHTML = i === 1 && S.state.seen.length === mission.evidence.length ? t('guideAll') : i === 5 && done ? t('guideDone') : guideLine(i);
  $('#status').textContent = S.status || saveStatus();
  $('#legal').innerHTML = `<p>${esc(P('practiceNote'))}</p><p>${esc(P('pilot'))}</p>`;
  const last = i === STAGES.length - 1;
  $('#foot').innerHTML = `${i > 0 ? `<button type="button" class="btn ghost" data-stage="${STAGES[i - 1]}">${icon.prev}<span>${t('prev')}</span></button>` : '<span></span>'}${!last ? `<button type="button" class="btn primary" data-stage="${STAGES[i + 1]}"><span>${i === 0 ? t('start') : t('next', stageName(l === 'both' ? 'en' : l, i + 1))}</span>${icon.next}</button>` : ''}`;
}
function draw(focus = false) {
  renderToken++; chrome();
  app.innerHTML = views[stageIndex()]();
  if (focus) $('#stage-title')?.focus();
  luma?.set(LUMA_STATE[stageIndex()]);
}

// ---- Audio (speech synthesis) with a live transcript
function say(raw) {
  if (!('speechSynthesis' in window)) { setStatus(P('noAudio')); return; }
  try {
    const parts = JSON.parse(raw); const spoken = parts.map(([x]) => x).join(' / ');
    speechSynthesis.cancel(); const cap = $('#captions'); cap.hidden = false; cap.textContent = P('nowPlaying') + spoken; lumaSet('speaking');
    parts.forEach(([text, l], n) => {
      const u = new SpeechSynthesisUtterance(text); u.lang = l;
      u.onboundary = () => luma?.word();
      if (n === parts.length - 1) u.onend = () => { cap.textContent = P('transcriptLabel') + spoken; luma?.set(LUMA_STATE[stageIndex()]); };
      u.onerror = () => { setStatus(P('noAudio')); luma?.set(LUMA_STATE[stageIndex()]); };
      speechSynthesis.speak(u);
    });
  } catch { setStatus(P('noAudio')); }
}

// ---- Microphone practice (optional, on-device only)
function stopMic() { micGeneration++; discardRecording = true; if (recording?.state === 'recording') recording.stop(); stream?.getTracks().forEach((x) => x.stop()); }
async function startRecording() {
  try {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw Error();
    if (micPending || recording) return; micPending = true; const generation = ++micGeneration; const started = renderToken;
    const s = await navigator.mediaDevices.getUserMedia({ audio: true }); micPending = false;
    if (started !== renderToken || generation !== micGeneration) { s.getTracks().forEach((x) => x.stop()); return; }
    stream = s; discardRecording = false; const chunks = []; const rec = new MediaRecorder(s); recording = rec;
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      s.getTracks().forEach((x) => x.stop()); if (stream === s) stream = null; if (recording === rec) recording = null;
      if (discardRecording || generation !== micGeneration) return;
      if (S.recordingUrl) URL.revokeObjectURL(S.recordingUrl);
      S.recordingUrl = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType }));
      const target = $('#recording'); if (target) target.innerHTML = `<audio controls src="${esc(S.recordingUrl)}">${esc(P('noPlay'))}</audio>`;
    };
    rec.start(); setStatus(P('recording'));
  } catch { micPending = false; stream?.getTracks().forEach((x) => x.stop()); stream = null; recording = null; setStatus(P('micFail')); }
}
function dropRecording() { if (S.recordingUrl) URL.revokeObjectURL(S.recordingUrl); S.recordingUrl = ''; $('#recording')?.replaceChildren(); }

// ---- Events
const insertChip = (text) => {
  const target = (S.lastField && document.getElementById(S.lastField)) || ['because', 'but', 'so'].map((id) => document.getElementById(`sentence-${id}`)).find((e) => e && !e.value.trim()) || $('[data-sentence]');
  if (!target) return;
  const before = target.value.trim(); target.value = before ? `${before} ${text}` : text;
  target.dispatchEvent(new Event('input', { bubbles: true })); target.focus();
};
document.addEventListener('focusin', (e) => { if (e.target.matches?.('textarea')) S.lastField = e.target.id; });
document.addEventListener('toggle', (e) => { if (e.target.matches?.('.menu')) settingsOpen = e.target.open; }, true);
const closeMenu = () => { const m = $('.menu'); if (m?.open) { m.open = false; settingsOpen = false; } };
document.addEventListener('click', (e) => { if (!e.target.closest?.('.menu') || e.target.closest?.('[data-delete]')) closeMenu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('.menu')?.open) { closeMenu(); $('.menu summary')?.focus(); } });
const onWrite = (e) => {
  const x = e.target;
  if (x.dataset.sentence) apply({ type: 'sentence', id: x.dataset.sentence, value: x.value });
  else if (x.dataset.field) {
    apply({ type: 'write', id: x.dataset.field, value: x.value });
    if (x.dataset.field === 'recommendation') { draw(); document.querySelector('input[name="rec"]:checked')?.focus(); return; }
  } else if (x.dataset.select) { apply({ type: 'select', id: x.dataset.select, value: x.checked }); x.closest('.pick')?.classList.toggle('on', x.checked); }
  if (e.type === 'input') { const n = $('#status'); if (n && !S.status) n.textContent = saveStatus(); }
};
app.addEventListener('input', onWrite); app.addEventListener('change', onWrite);
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button, summary'); if (!b || b.tagName === 'SUMMARY') return;
  const d = b.dataset;
  if (d.stage) { if (d.stage !== 'discuss') stopMic(); S.status = ''; apply({ type: 'stage', value: d.stage }); draw(true); window.scrollTo({ top: 0 }); return; }
  if (d.view) { S.view = d.view; draw(); $(`[data-view="${d.view}"]`)?.focus(); return; }
  if (d.see || d.open || d.clue) {
    const id = d.see || d.open || d.clue; const isNew = !S.state.seen.includes(id); apply({ type: 'see', id }); S.open = id; S.lastGot = isNew ? id : '';
    if (isNew) { found++; S.status = `${gotLine(found)} ${pair(mission.evidence.find((x) => x.id === id).title, missionEs.evidence[id].title)}`; lumaSet('celebrating', 1800); } else S.status = evPlain(id);
    draw(); document.getElementById(`evidence-${id}`)?.focus(); return;
  }
  if (d.ask) { apply({ type: 'ask', id: d.ask }); S.status = ''; draw(); document.getElementById(`answer-${d.ask}`)?.focus(); lumaSet('listening', 1500); return; }
  if (d.clarify) { apply({ type: 'clarify', id: d.clarify }); S.status = ''; draw(); document.getElementById(`clarification-${d.clarify}`)?.focus(); return; }
  if (d.chip) { insertChip(S.state.lang === 'es' ? missionEs.chips[d.chip] : mission.chips.find((c) => c.id === d.chip).text); return; }
  if (d.lang) { apply({ type: 'lang', value: d.lang }); S.status = ''; draw(); $(`[data-lang="${d.lang}"]`)?.focus(); return; }
  if (b.hasAttribute('data-support')) { apply({ type: 'support', value: !S.state.support }); draw(); $('[data-support]')?.focus(); return; }
  if (b.hasAttribute('data-print')) { window.print(); return; }
  if (b.hasAttribute('data-delete')) {
    if (confirm(P('confirmDelete'))) { stopMic(); dropRecording(); const ok = resetWork(); S.status = P(ok ? 'deleted' : 'deleteFail'); found = 0; draw(true); }
    return;
  }
  if (d.say) { say(d.say); return; }
  if (d.record === 'start') { await startRecording(); return; }
  if (d.record === 'stop') { if (recording?.state === 'recording') recording.stop(); return; }
  if (d.record === 'delete') { micGeneration++; discardRecording = true; if (recording?.state === 'recording') recording.stop(); dropRecording(); setStatus(P('recDeleted')); }
});
window.addEventListener('pagehide', () => { stopMic(); if (S.recordingUrl) URL.revokeObjectURL(S.recordingUrl); S.recordingUrl = ''; });
window.addEventListener('pageshow', (e) => { if (e.persisted) draw(); });
if (validateMission(mission).length || validateTranslation(mission, missionEs).length) app.textContent = ui.loadFail.join(' / ');
else { draw(); mountLuma(); }
