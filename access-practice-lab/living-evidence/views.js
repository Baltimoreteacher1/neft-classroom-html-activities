// Stage screens. Each returns an HTML string for #app. Stable test/automation hooks: data-stage, data-see, data-ask,
// data-clarify, data-field, data-sentence, data-select, data-chip, data-say, data-record, data-view.
import { S, esc, t, tb, bi, block, P, pair, mission, missionEs, ui, evidence, evTitle, evTitlePlain, evBlock, evPlain, sayButton, stageTitle } from './core.js';
import { icon, clueIcon, nextStepIcon } from './icons.js';
import { sceneSvg, schoolScene, portrait, PINS, VIEW_W, VIEW_H } from './art.js';

const heading = (i) => `<h2 id="stage-title" class="stage-title" tabindex="-1">${stageTitle(i)}</h2>`;
const support = (html) => (S.state.support ? `<div class="hint">${html}</div>` : '');
const field = (id, label, value, extra = '') => `<div class="field"><label for="${id}">${label}</label><textarea id="${id}" data-field="${id}" rows="4" ${extra}>${esc(value)}</textarea></div>`;
const focusOf = () => (S.state.recommendation.includes('drain') ? 'drain' : S.state.recommendation.includes('rain garden') ? 'garden' : '');
const labels = () => ({ higher: esc(pair('Higher', 'Más alto')), lower: esc(pair('Lower', 'Más bajo')) });
const recOptions = Object.keys(missionEs.recommendations);

function pins() {
  return Object.entries(PINS[S.view]).map(([id, [x, y]]) => {
    const got = S.state.seen.includes(id); const title = evTitlePlain(id);
    return `<button type="button" class="pin${got ? ' got' : ''}" data-see="${id}" style="left:${(x / VIEW_W) * 100}%;top:${(y / VIEW_H) * 100}%" aria-label="${esc(P(got ? 'clueFound' : 'clueLabel', title))}">${got ? icon.check : clueIcon[id]}<span class="pin-label" aria-hidden="true">${evTitle(id)}</span></button>`;
  }).join('');
}
function tray() {
  const n = S.state.seen.length; const all = mission.evidence;
  return `<section class="tray" aria-labelledby="tray-h"><h3 id="tray-h">${t('clues', n, all.length)}</h3><ul class="stickers">${all.map((e) => {
    const got = S.state.seen.includes(e.id);
    return `<li><button type="button" class="sticker ${got ? `got${S.lastGot === e.id ? ' pop' : ''}` : 'empty'}" ${got ? 'data-open' : 'data-clue'}="${e.id}" aria-label="${esc(P(got ? 'clueFound' : 'clueLabel', evTitlePlain(e.id)))}">${clueIcon[e.id]}<span>${evTitle(e.id)}</span></button></li>`;
  }).join('')}</ul></section>`;
}
function cluePanel() {
  if (!S.open) return `<section class="clue empty" id="clue-panel"><p>${t('clueHint')}</p></section>`;
  const e = evidence(S.open);
  return `<section class="clue" id="clue-panel" aria-labelledby="clue-h"><div class="clue-head">${clueIcon[S.open]}<div><p class="eyebrow">${bi(e.kind, missionEs.kinds[e.kind])}</p><h3 id="clue-h">${evTitle(S.open)}</h3></div></div><div id="evidence-${S.open}" tabindex="-1">${evBlock(S.open)}</div>${sayButton(e.text, missionEs.evidence[S.open].text)}</section>`;
}

export function access() {
  return `${heading(0)}<div class="hero-scene">${sceneSvg({ view: 'garden', title: P('svgGarden'), labels: labels() })}</div>
<div class="story">${block(mission.question, missionEs.question, 'big')}${sayButton(mission.introduction, missionEs.introduction)}
<details class="plain"><summary>${t('openTranscript')}</summary>${block(mission.introduction, missionEs.introduction)}</details></div>
<section aria-labelledby="w-h" class="words"><h3 id="w-h">${t('words')}</h3><p class="small">${t('wordsHint')}</p><ul class="grid vocab">${mission.vocabulary.map((v, i) => `<li><button type="button" class="word" data-say="${esc(JSON.stringify(S.state.lang === 'es' ? [[missionEs.vocabulary[i].word + '. ' + missionEs.vocabulary[i].meaning, 'es-US']] : [[v.word + '. ' + v.meaning, 'en-US']]))}">${[icon.runoff, icon.soak, icon.evidence, icon.recommend][i]}<strong>${bi(v.word, missionEs.vocabulary[i].word)}</strong><span class="vmeaning">${bi(v.meaning, missionEs.vocabulary[i].meaning)}</span></button></li>`).join('')}</ul></section>
<p class="note">${t('fiction')}</p>`;
}
export function investigate() {
  const focus = focusOf();
  return `${heading(1)}<p class="lead">${t('invHint')}</p>
<div class="seg" role="group" aria-label="${esc(P('viewGarden'))} / ${esc(P('viewSide'))}"><button type="button" data-view="garden" aria-pressed="${S.view === 'garden'}">${t('viewGarden')}</button><button type="button" data-view="side" aria-pressed="${S.view === 'side'}">${t('viewSide')}</button></div>
<div class="scene" id="scene">${sceneSvg({ view: S.view, focus, title: P(S.view === 'side' ? 'svgSide' : 'svgGarden'), labels: labels() })}${pins()}</div>
<div id="view-description" class="caption">${block(...(S.view === 'side' ? [ui.descSide[0], ui.descSide[1]] : [ui.descGarden[0], ui.descGarden[1]]))}${block(ui.descNote[0], ui.descNote[1], 'small')}</div>
${focus ? `<p class="hint"><strong>${t('focusLabel')}</strong> ${bi(S.state.recommendation, missionEs.recommendations[S.state.recommendation] ?? S.state.recommendation)}. ${t('focusNote')}</p>` : ''}${cluePanel()}${tray()}`;
}
export function discuss() {
  const asked = mission.dialogue.filter((d) => S.state.asked.includes(d.id)); const left = mission.dialogue.filter((d) => !S.state.asked.includes(d.id));
  const face = `<span class="avatar" aria-hidden="true">${portrait()}</span>`;
  const msgs = asked.map((d) => `<div class="msg me"><span class="who">${t('you')}</span><div class="bubble-msg">${bi(d.question, missionEs.dialogue[d.id].question)}</div></div>
<div class="msg them">${face}<div class="bubble-msg"><span class="who">${t('rivera')}</span><div id="answer-${d.id}" tabindex="-1">${block(d.answer, missionEs.dialogue[d.id].answer)}</div>${sayButton(d.answer, missionEs.dialogue[d.id].answer)}${S.state.clarified.includes(d.id) ? '' : ` <button type="button" class="btn ghost" data-clarify="${d.id}">${t('clarify')}</button>`}</div></div>
${S.state.clarified.includes(d.id) ? `<div class="msg me"><span class="who">${t('you')}</span><div class="bubble-msg">${t('clarify')}</div></div><div class="msg them">${face}<div class="bubble-msg"><span class="who">${t('rivera')}</span><div id="clarification-${d.id}" tabindex="-1">${block(d.clarification, missionEs.dialogue[d.id].clarification)}</div>${sayButton(d.clarification, missionEs.dialogue[d.id].clarification)}</div></div>` : ''}`).join('');
  return `${heading(2)}<div class="chat" aria-label="${esc(P('rivera'))}"><div class="msg them">${face}<div class="bubble-msg"><span class="who">${t('rivera')}</span>${tb('rivIntro')}${sayButton(ui.rivIntro[0], ui.rivIntro[1])}</div></div>${msgs}</div>
${left.length ? `<div class="asks"><p class="small">${t('askMore')}</p>${left.map((d) => `<button type="button" class="chip big" data-ask="${d.id}">${bi(d.question, missionEs.dialogue[d.id].question)}</button>`).join('')}</div>` : ''}
${support(tb('disFrames'))}${field('reply', t('reply'), S.state.reply)}
<details class="plain"><summary>${icon.mic}${t('practice')}</summary><div class="controls"><button type="button" class="btn" data-record="start">${t('recStart')}</button><button type="button" class="btn" data-record="stop">${t('recStop')}</button><button type="button" class="btn ghost" data-record="delete">${t('recDelete')}</button></div>${block(ui.recNote[0], ui.recNote[1], 'small')}<div id="recording">${S.recordingUrl ? `<audio controls src="${esc(S.recordingUrl)}">${esc(P('noPlay'))}</audio>` : ''}</div></details>`;
}
export function sentences() {
  const rels = Object.entries(mission.relationships); const tone = { because: 'teal', but: 'amber', so: 'navy' };
  return `${heading(3)}<p class="lead">${t('senIntro')}</p>
${S.state.support ? `<section class="chips-bank" aria-labelledby="chips-h"><h3 id="chips-h">${t('chipsTitle')}</h3><div class="chips">${mission.chips.map((c) => `<button type="button" class="chip" data-chip="${c.id}">${bi(c.text, missionEs.chips[c.id])}</button>`).join('')}</div></section>` : ''}
<div class="cards3">${rels.map(([id, r]) => `<article class="sent ${tone[id]}"><div class="badge">${bi(id, missionEs.relationships[id].name)}</div><p class="eyebrow">${bi(r.label, missionEs.relationships[id].label)}</p><label for="sentence-${id}">${bi(r.stem, missionEs.relationships[id].stem)}</label><textarea id="sentence-${id}" data-sentence="${id}" rows="3">${esc(S.state.sentences[id])}</textarea>${support(block(r.explanation, missionEs.relationships[id].explanation, 'small'))}</article>`).join('')}</div>`;
}
export function explain() {
  const seen = S.state.seen; const focus = focusOf();
  return `${heading(4)}<div class="mini-scene">${sceneSvg({ view: 'garden', focus, title: P('svgGarden'), labels: labels() })}</div>
<fieldset class="picks"><legend>${t('expPick')}</legend><div class="cards3">${recOptions.map((v, i) => `<label class="pick${S.state.recommendation === v ? ' on' : ''}"><input type="radio" name="rec" value="${esc(v)}" data-field="recommendation" ${S.state.recommendation === v ? 'checked' : ''}><span class="pick-ico">${nextStepIcon[i]}</span><span>${bi(v, missionEs.recommendations[v])}</span></label>`).join('')}</div></fieldset>
<fieldset class="picks"><legend>${t('expClues')}</legend>${seen.length ? `<div class="cards3">${seen.map((id) => `<label class="pick${S.state.selected.includes(id) ? ' on' : ''}"><input type="checkbox" data-select="${id}" ${S.state.selected.includes(id) ? 'checked' : ''}><span class="pick-ico">${clueIcon[id]}</span><span><strong>${evTitle(id)}</strong>${block(evidence(id).text, missionEs.evidence[id].text, 'small')}</span></label>`).join('')}</div>` : `<p>${t('expNone')}</p>`}</fieldset>
<section class="write"><h3>${t('expWrite')}</h3>${support(tb('expFrames'))}${field('original', t('original'), S.state.original)}<p class="note">${t('expDisclaimer')}</p></section>
<section class="write"><h3>${t('expCheck')}</h3><ul class="check">${['chk1', 'chk2', 'chk3'].map((k) => `<li>${icon.check}${t(k)}</li>`).join('')}</ul><h3>${t('expRevise')}</h3>${field('revised', t('revised'), S.state.revised)}</section>`;
}
function caseFile() {
  const s = S.state; const none = `<em>${t('cfEmpty')}</em>`; const txt = (v) => (v.trim() ? `<p class="cf-text">${esc(v)}</p>` : none);
  const sent = ['because', 'but', 'so'].map((id) => (s.sentences[id].trim() ? `<li><strong>${bi(id, missionEs.relationships[id].name)}:</strong> ${esc(s.sentences[id])}</li>` : '')).join('');
  const final = s.revised.trim() || s.original.trim();
  return `<section class="case" id="case-file" aria-labelledby="cf-h"><h3 id="cf-h">${t('caseFile')}</h3><dl>
<dt>${t('cfNext')}</dt><dd>${s.recommendation ? bi(s.recommendation, missionEs.recommendations[s.recommendation]) : none}</dd>
<dt>${t('cfClues')}</dt><dd>${(s.selected.length ? s.selected : s.seen).map((id) => evTitle(id)).join(', ') || none}</dd>
<dt>${t('cfSentences')}</dt><dd>${sent ? `<ul>${sent}</ul>` : none}</dd>
<dt>${t('cfExplain')}</dt><dd>${txt(final)}</dd><dt>${t('cfNew')}</dt><dd>${txt(s.transfer)}</dd></dl>
<button type="button" class="btn" data-print>${icon.print}${t('print')}</button></section>`;
}
export function transfer() {
  return `${heading(5)}<div class="hero-scene short">${schoolScene({ title: P('svgSchool') })}</div>
<div class="story">${block(mission.transfer, missionEs.transfer, 'big')}${sayButton(mission.transfer, missionEs.transfer)}</div><p class="lead">${t('trnPrompt')}</p>${field('transfer', t('trnAttempt'), S.state.transfer)}${caseFile()}`;
}
export const views = [access, investigate, discuss, sentences, explain, transfer];
export { caseFile };
