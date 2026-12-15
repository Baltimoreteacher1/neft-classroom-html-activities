import { worlds as legacyWorlds, worldForLesson, unitForWorld, outcome, showAmount, showResult } from './worlds.js';
import { loadInvestigation } from './lesson-investigation.js';
import { check, checkSteps } from '../../../engine/core/algebra/index.js';
import { recordStudioSave } from '../shared/family-state.js';
import { mountViews } from './studio-views.js';
const STORE = 'ewl-family-math-studio-v1';
const copy = {
 en:{edition:'Family practice · Optional · No grades',title:'Make math from your world.',intro:'Pick something familiar. Predict what will happen when it changes. Test your idea, then tell the story of your thinking.',privacy:'Your work stays on this device. Nothing is sent to school.',step1:'Choose',step2:'Predict & test',step3:'Explain',step4:'Replay',stepTools:'Math tools',back:'Back',next:'Next: {step}',toolsTitle:'Math tools',toolsLead:'Use these any time. They check your math on this device.',chooseTitle:'Choose your world',chooseLead:'Each world uses real Grade 6 math. Choose one that feels familiar.',photoLabel:'Optional: add a photo from your world',photoNote:'The photo stays in this tab. You choose the numbers; the site does not read the photo.',predictTitle:'Predict, then test',predictLead:'Change one number. What will happen to the result?',prediction:'My prediction',more:'It will increase',less:'It will decrease',same:'It will stay the same',test:'Test my prediction',alternate:'Change one thing again',explainTitle:'Show it three ways',explainLead:'A family member can listen, ask a question, or draw with you. Write only what helps you remember.',sayLabel:'Say it in everyday words',numbersLabel:'Show the numbers or an equation',drawLabel:'Describe or sketch a model',talkTitle:'Ask me three ways',newPrompt:'Give us a question',mistakeTitle:'The almost-right answer',fixLabel:'What would you tell this learner?',compare:'Compare with the math',replayTitle:'Your math story',replayLead:'Make a short replay of what you predicted, tested, and explained.',momentLabel:'What was your math moment?',momentTried:'I tried a new idea',momentRevised:'I changed my thinking',momentExplained:'I explained it clearly',makeReplay:'Make my replay',replayHeading:'Our math story',print:'Print or save PDF',copy:'Copy story',play:'Play my story',reset:'Start a new story',footer:'A few minutes together is enough. Optional, ungraded family practice.',chooseWorld:'Choose this world',predictFirst:'Choose a prediction before testing.',correct:'Your prediction matches the model.',baseline:'Before',after:'Now',tested:'We tested',predicted:'We predicted',explained:'We explained',fixed:'We investigated a mistake',copied:'Story copied.',copyFail:'Copy is unavailable here. Print or save a PDF instead.',promptList:['What stayed the same?','How could you draw this?','What would happen if we doubled the number?','How do the numbers show your idea?'],noAnswer:'Say it aloud or write a few words above to complete your story.',resetConfirm:'Start a new story? This clears the saved work on this device.',resetAsk:'Tap again to start over',cancel:'Cancel',resetKept:'Cancelled. Your story is still saved.',resetDone:'Started a new story.',predWord:{more:'increase',less:'decrease',same:'stay the same'},outWord:{more:'increased',less:'decreased',same:'stayed the same'},miss:'You predicted it would {p}. The model shows it {o}.',changedMore:'You changed it from {a} to {b} {unit}, so the result went up from {ra} to {rb} {ru}.',changedLess:'You changed it from {a} to {b} {unit}, so the result went down from {ra} to {rb} {ru}.',changedSame:'You kept it at {a} {unit}, so the result stays at {ra} {ru}.',before:'Before',now:'Now',counterTitle:'Check two expressions',counterLead:'Try a value to see whether your expressions match every time.',yourExpression:'Your expression',targetExpression:'Compare with',counterCheck:'Compare expressions',counterNote:'Type with the keys or your keyboard. Examples: 3x, 3*x, and x*3 all work, and so do equations like 2x + 3 = 7. This check works on this device.',stepTitle:'Check your steps',stepLead:'Write one step on each line. The tool checks each line against the one before it and shows where the meaning first changes.',stepLabel:'Your work, one step per line (expressions or equations)',stepCheck:'Check the steps',stepNote:'Use 2–12 lines. Your work stays in this tab and is not scored.'},
 es:{edition:'Práctica familiar · Opcional · Sin calificaciones',title:'Crea matemáticas de tu mundo.',intro:'Elige algo conocido. Predice qué pasará si cambia. Pon a prueba tu idea y cuenta cómo pensaste.',privacy:'Tu trabajo queda en este dispositivo. No se envía a la escuela.',step1:'Elegir',step2:'Predecir y probar',step3:'Explicar',step4:'Recordar',stepTools:'Herramientas',back:'Atrás',next:'Siguiente: {step}',toolsTitle:'Herramientas de matemáticas',toolsLead:'Úsalas cuando quieras. Revisan tus matemáticas en este dispositivo.',chooseTitle:'Elige tu mundo',chooseLead:'Cada mundo usa matemáticas reales de sexto grado. Elige uno conocido.',photoLabel:'Opcional: agrega una foto de tu mundo',photoNote:'La foto queda en esta pestaña. Tú eliges los números; el sitio no lee la foto.',predictTitle:'Predice y luego prueba',predictLead:'Cambia un número. ¿Qué pasará con el resultado?',prediction:'Mi predicción',more:'Aumentará',less:'Disminuirá',same:'Seguirá igual',test:'Probar mi predicción',alternate:'Cambiar algo otra vez',explainTitle:'Muéstralo de tres maneras',explainLead:'Un familiar puede escuchar, preguntar o dibujar contigo. Escribe lo que te ayude a recordar.',sayLabel:'Dilo con palabras cotidianas',numbersLabel:'Muestra los números o una ecuación',drawLabel:'Describe o dibuja un modelo',talkTitle:'Pregúntame de tres maneras',newPrompt:'Danos una pregunta',mistakeTitle:'La respuesta casi correcta',fixLabel:'¿Qué le dirías a esta persona?',compare:'Compara con las matemáticas',replayTitle:'Tu historia matemática',replayLead:'Crea un resumen de lo que predijiste, probaste y explicaste.',momentLabel:'¿Cuál fue tu momento matemático?',momentTried:'Probé una idea nueva',momentRevised:'Cambié mi forma de pensar',momentExplained:'Lo expliqué con claridad',makeReplay:'Crear mi historia',replayHeading:'Nuestra historia matemática',print:'Imprimir o guardar PDF',copy:'Copiar historia',play:'Reproducir mi historia',reset:'Comenzar una historia nueva',footer:'Unos minutos juntos son suficientes. Práctica familiar opcional y sin calificaciones.',chooseWorld:'Elegir este mundo',predictFirst:'Elige una predicción antes de probar.',correct:'Tu predicción coincide con el modelo.',baseline:'Antes',after:'Ahora',tested:'Probamos',predicted:'Predijimos',explained:'Explicamos',fixed:'Investigamos un error',copied:'Historia copiada.',copyFail:'No se puede copiar aquí. Imprime o guarda un PDF.',promptList:['¿Qué siguió igual?','¿Cómo podrías dibujarlo?','¿Qué pasaría si duplicáramos el número?','¿Cómo muestran los números tu idea?'],noAnswer:'Dilo en voz alta o escribe unas palabras arriba para completar la historia.',resetConfirm:'¿Comenzar otra historia? Se borrará el trabajo guardado en este dispositivo.',resetAsk:'Toca otra vez para empezar de nuevo',cancel:'Cancelar',resetKept:'Cancelado. Tu historia sigue guardada.',resetDone:'Empezaste una historia nueva.',predWord:{more:'aumentaría',less:'disminuiría',same:'seguiría igual'},outWord:{more:'aumentó',less:'disminuyó',same:'siguió igual'},miss:'Predijiste que {p}. El modelo muestra que {o}.',changedMore:'Cambiaste de {a} a {b} {unit}, así que el resultado subió de {ra} a {rb} {ru}.',changedLess:'Cambiaste de {a} a {b} {unit}, así que el resultado bajó de {ra} a {rb} {ru}.',changedSame:'Dejaste {a} {unit}, así que el resultado sigue en {ra} {ru}.',before:'Antes',now:'Ahora',counterTitle:'Compara dos expresiones',counterLead:'Compara las expresiones de forma exacta. Si son distintas, la herramienta muestra un valor que lo demuestra.',yourExpression:'Tu expresión',targetExpression:'Compárala con',counterCheck:'Comparar expresiones',counterNote:'Escribe con las teclas o con tu teclado. Ejemplos: 3x, 3*x y x*3 funcionan, y también ecuaciones como 2x + 3 = 7. Esta comprobación funciona en este dispositivo.',stepTitle:'Revisa tus pasos',stepLead:'Escribe un paso en cada línea. La herramienta compara cada línea con la anterior y muestra dónde cambia el significado por primera vez.',stepLabel:'Tu trabajo, un paso por línea (expresiones o ecuaciones)',stepCheck:'Revisar los pasos',stepNote:'Usa de 2 a 12 líneas. Tu trabajo queda en esta pestaña y no recibe calificación.'}
};
const $=id=>document.getElementById(id);
let museumApi=null;
const params = new URLSearchParams(location.search);
const pilot = await loadInvestigation(params, window.StudioCuriosity);
const worlds = pilot?.worlds ?? legacyWorlds;
const defaultWorld = pilot?.world ?? worldForLesson(params.get('lesson'));
const lessonUnit = Number(/^(10|[1-9])(?:-|$)/.exec(params.get('lesson') ?? '')?.[1]) || null;
const unitFor = (id) => lessonUnit || unitForWorld(id);
const scenePath = (unit) => `/assets/design/family/art/scenes/unit-${String(unit).padStart(2, '0')}.svg`;
function stateFor(world, lang) {
  return {
    lang, world, amount: worlds[world].initial, baseline: worlds[world].initial,
    prediction: '', tested: false, say: '', numbers: '', draw: '', fix: '',
    moment: 'tried', prompt: 0, ...pilot?.stateFor(world),
  };
}
let state = stateFor(defaultWorld, 'en');
if (!pilot) {
  try { const saved=JSON.parse(localStorage.getItem(STORE)||'null'); if(saved&&Object.hasOwn(worlds,saved.world)) state={...state,...saved,lang:saved.lang==='es'?'es':'en'}; } catch {}
}
const requested = params.get('lang');
if (requested === 'es' || requested === 'en') state.lang = requested;
else {
  try { const stored = localStorage.getItem('hw_lang_mode'); if (stored === 'es' || stored === 'en') state.lang = stored; } catch {}
}
const t=(key)=>copy[state.lang][key]; const w=()=>worlds[state.world]; const tr=(en,es)=>state.lang==='es'?es:en;
const fill=(str,vars)=>str.replace(/\{(\w+)\}/g,(_,k)=>vars[k]);
// A lesson link that already names its world opens on the problem, not on the menu.
const views=mountViews({start:pilot&&params.has('world')?'predict':'choose',copy:t,fill});
let lastStatus=null;let counterOutcome=null;let stepOutcome=null;
const checkOpts=()=>({lang:state.lang,decimalComma:state.lang==='es'});
function renderCounter(){for(const id of ['counter-keypad','step-keypad'])$(id)?.setAttribute('aria-label',tr('Math keys','Teclas de matemáticas'));const out=$('counter-result');if(!out||!counterOutcome)return;const r=check($('counter-student').value,$('counter-target').value,checkOpts());out.textContent=r.message||'';out.dataset.status=r.status||''}
function renderStepChecker(){const out=$('step-result');if(!out||!stepOutcome)return;out.textContent='';const lines=$('step-lines').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(lines.length<2||lines.length>12){out.textContent=tr('Write between 2 and 12 lines, one step on each.','Escribe de 2 a 12 líneas, un paso en cada una.');return}const list=document.createElement('ol');list.className='step-list';let firstBroken=null;for(const step of checkSteps(lines,checkOpts()).steps){const li=document.createElement('li');li.dataset.status=step.status;const code=document.createElement('code');code.textContent=step.text;li.append(code);const mark=document.createElement('span');mark.className='step-mark';if(step.status==='broken'&&firstBroken===null){firstBroken=step.index;mark.textContent=' '+tr('Starts to change here. ','Aquí empieza el cambio. ')+(step.message||'')}else if(step.status==='ok'||step.status==='start'){mark.textContent=' ✓'}else if(step.message){mark.textContent=' '+step.message}li.append(mark);if(step.status==='broken'&&firstBroken===step.index)li.className='first-break';list.append(li)}out.append(list);const summary=document.createElement('p');summary.textContent=firstBroken===null?tr('Every line keeps the same meaning as the line before it.','Cada línea conserva el mismo significado que la línea anterior.'):tr('The first change is on line '+(firstBroken+1)+'.','El primer cambio está en la línea '+(firstBroken+1)+'.');out.append(summary)}
function runCounter(){counterOutcome=true;renderCounter()}
function runSteps(){stepOutcome=true;renderStepChecker()}
const KEYS=[['x','x'],['y','y'],['+','+'],['−','-'],['×','×'],['÷','÷'],['(','('],[')',')'],['^','^'],['=','='],['<','<'],['>','>'],['%','%']];
let lastField=null;
function mountKeypad(host,fields){if(!host)return;host.textContent='';host.setAttribute('role','group');host.setAttribute('aria-label',tr('Math keys','Teclas de matemáticas'));for(const [label,ch] of KEYS){const b=document.createElement('button');b.type='button';b.className='key';b.textContent=label;b.setAttribute('aria-label',label);b.onclick=()=>{const el=document.getElementById(lastField&&fields.includes(lastField)?lastField:fields[0]);const a=el.selectionStart??el.value.length,z=el.selectionEnd??a;el.setRangeText(ch,a,z,'end');el.focus();el.dispatchEvent(new Event('input',{bubbles:true}))};host.append(b)}for(const id of fields)$(id).addEventListener('focus',()=>{lastField=id})}
function save(){if(pilot){pilot.save(state);return}try{localStorage.setItem(STORE,JSON.stringify(state));recordStudioSave(localStorage);}catch{}}
function render(){
  document.documentElement.lang=state.lang;
  museumApi?.setLanguage(state.lang);
  document.body.dataset.unit=String(unitFor(state.world));
  const scene=scenePath(unitFor(state.world));
  $('hero-scene').src=scene;
  document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=t(el.dataset.i)});
  $('lang-en').setAttribute('aria-pressed',state.lang==='en');
  $('lang-es').setAttribute('aria-pressed',state.lang==='es');
  $('worlds').innerHTML=Object.entries(worlds).map(([id,item])=>{
    const unit=unitFor(id);
    const art=scenePath(unit);
    return `<button type="button" class="world ${state.world===id?'chosen':''}" data-world="${id}" data-unit="${unit}" aria-pressed="${state.world===id}"><span class="world-visual" aria-hidden="true"><img src="${art}" alt="" loading="lazy" decoding="async"></span><strong>${tr(item.en,item.es)}</strong>${pilot?'':`<small>${t('chooseWorld')}</small>`}</button>`;
  }).join('');
  $('amount').min=w().min;$('amount').max=w().max;$('amount').step=w().step||1;$('amount').value=state.amount;$('amount-output').value=showAmount(w(),state.amount);$('amount-label').textContent=tr(w().story[0],w().story[1]);$('story').textContent=`${tr(w().story[0],w().story[1])} ${showAmount(w(),state.amount)} ${tr(...w().unit)}?`;$('mistake').textContent=tr(...w().mistake);$('say').value=state.say;$('numbers').value=state.numbers;$('draw').value=state.draw;$('fix').value=state.fix;$('moment').value=state.moment;document.querySelectorAll('input[name=prediction]').forEach(el=>el.checked=el.value===state.prediction);$('prompt-text').textContent=t('promptList')[state.prompt%4];$('fix-feedback').textContent=tr(...w().fix);pilot?.render(state);views.label();renderCounter();renderStepChecker();renderReset();renderResult();if(!pilot&&state.tested&&lastStatus)$('test-status').textContent=lastStatus();
}
function changedSentence(){const world=w(),a=state.baseline,b=state.amount;const key={more:'changedMore',less:'changedLess',same:'changedSame'}[outcome(world,a,b)];return fill(t(key),{a:showAmount(world,a),b:showAmount(world,b),unit:tr(...world.unit),ra:showResult(world,world.result(a)),rb:showResult(world,world.result(b)),ru:tr(...world.resultUnit)})}
function numberLine(world,old,now,ru){const lo=Math.min(old,now,0),span=(Math.max(old,now,0)-lo)||1,pos=v=>Math.round(100*(v-lo)/span);return `<div class="numline"><span><em class="key before"></em>${t('baseline')}: ${showResult(world,old)} ${ru}</span><span><em class="key now"></em>${t('after')}: ${showResult(world,now)} ${ru}</span><div class="track"><em class="zero" style="left:${pos(0)}%"></em><em class="dot before" style="left:${pos(old)}%"></em><em class="dot now" style="left:${pos(now)}%"></em></div></div>`}
function renderResult(){const r=$('result');r.hidden=!state.tested;if(!state.tested)return;if(pilot){pilot.renderTest(state);return}const world=w(),old=world.result(state.baseline),now=world.result(state.amount),ru=tr(...world.resultUnit);$('equation').textContent=world.formula(state.amount);$('reason').textContent=`${changedSentence()} ${tr(...world.reason)}`;if(world.signed){$('graphic').innerHTML=numberLine(world,old,now,ru);return}const max=Math.max(old,now,1);$('graphic').innerHTML=`<div><span>${t('baseline')}: ${showResult(world,old)} ${ru}</span><i style="width:${Math.round(100*old/max)}%"></i></div><div><span>${t('after')}: ${showResult(world,now)} ${ru}</span><i style="width:${Math.round(100*now/max)}%"></i></div>`;}
function selectWorld(id) {
  if (pilot) {
    state = stateFor(id, state.lang);
    pilot.resetTransfer();
    $('replay-card').hidden = true;
    $('test-status').textContent = '';
    $('fix-feedback').hidden = true;
    render();
    $('worlds').querySelector(`[data-world="${id}"]`)?.focus();
    return;
  }
  state.world=id;state.amount=worlds[id].initial;state.baseline=state.amount;state.prediction='';state.tested=false;save();render();$('test-status').textContent='';$('fix-feedback').hidden=true;
}
$('worlds').addEventListener('click',e=>{const b=e.target.closest('[data-world]');if(b)selectWorld(b.dataset.world)});
$('lang-en').onclick=()=>{state.lang='en';try{localStorage.setItem('hw_lang_mode','en')}catch{}save();render();if(!$('replay-card').hidden)renderReplayCard()};$('lang-es').onclick=()=>{state.lang='es';try{localStorage.setItem('hw_lang_mode','es')}catch{}save();render();if(!$('replay-card').hidden)renderReplayCard()};
function setPilotAmount(amount) {
  state.amount = amount;
  $('amount').value = amount;
  $('amount-output').value = amount;
  $('family-amount').value = amount;
  $('family-amount').removeAttribute('aria-invalid');
  $('family-amount-error').textContent = '';
  save();
  renderResult();
  if (!$('replay-card').hidden && state.tested) renderReplayCard();
}
$('amount').oninput=e=>{
  if (pilot) { setPilotAmount(Number(e.target.value)); return; }
  state.amount=Number(e.target.value);state.tested=false;save();render();
};
$('family-amount').oninput=e=>{
  if (!pilot) return;
  const amount = e.target.valueAsNumber;
  if (pilot.valid(amount)) { setPilotAmount(amount); return; }
  e.target.setAttribute('aria-invalid', 'true');
  $('family-amount-error').textContent = $('family-amount-help').textContent;
};
$('family-reset-amount').onclick=()=>{ if (pilot) setPilotAmount(w().initial); };
$('prediction-fieldset').onchange=e=>{
  if (!e.target.matches('input[name=prediction]')) return;
  if (pilot) {
    $('test-status').textContent = '';
    state.tested = false;
    $('family-transfer').hidden = true;
    $('replay-card').hidden = true;
    $('family-recap').hidden = true;
    $('family-recap-status').textContent = '';
    renderResult();
  }
  state.prediction=e.target.value;save();
};
$('test').onclick=()=>{
  if(!state.prediction){$('test-status').textContent=t('predictFirst');return}
  if(pilot&&$('family-amount').hasAttribute('aria-invalid')){$('family-amount').focus();return}
  state.tested=true;save();renderResult();
  if(pilot)return;
  const real=outcome(w(),state.baseline,state.amount);const pred=state.prediction;lastStatus=()=>pred===real?t('correct'):fill(t('miss'),{p:t('predWord')[pred],o:t('outWord')[real]});$('test-status').textContent=lastStatus();
};
$('alternate').onclick=()=>{
  if(pilot){$('amount').focus();return}
  state.baseline=state.amount;state.prediction='';state.tested=false;save();render();$('test-status').textContent='';$('amount').focus();
};
for(const id of ['say','numbers','draw','fix'])$(id).oninput=e=>{state[id]=e.target.value.slice(0,400);save()};
$('moment').onchange=e=>{state.moment=e.target.value;save()};$('prompt').onclick=()=>{state.prompt++;save();$('prompt-text').textContent=t('promptList')[state.prompt%4]};
$('reveal-fix').onclick=()=>{$('fix-feedback').hidden=false};
function lines(){
  if (pilot) return [
    `${t('predicted')}: ${pilot.replayPrediction(state)}`,
    `${t('tested')}: ${pilot.describe(state.amount, state.lang).text}`,
    `${t('explained')}: ${state.say||state.numbers||state.draw||t('noAnswer')}`,
    `${t('fixed')}: ${state.fix||tr(...w().fix)}`,
  ];
  const p=state.prediction?t(state.prediction):'—';return [`${t('predicted')}: ${p}.`,`${t('tested')}: ${w().formula(state.amount)}. ${tr(...w().reason)}`,`${t('explained')}: ${state.say||state.numbers||state.draw||t('noAnswer')}`,`${t('fixed')}: ${state.fix||tr(...w().fix)}`]}
let replayTimer;function renderReplayCard(){clearInterval(replayTimer);$('replay-world').textContent=pilot ? pilot.replayTitle(state) : tr(w().en,w().es);$('replay-list').replaceChildren(...lines().map(s=>{const li=document.createElement('li');li.textContent=s;return li}));$('replay-moment').textContent=t('moment'+state.moment[0].toUpperCase()+state.moment.slice(1));$('replay-current').textContent='';}
$('make-replay').onclick=()=>{if(!state.tested){$('test-status').textContent=t('predictFirst');views.show('predict');return}$('replay-card').hidden=false;renderReplayCard();$('replay-card').scrollIntoView({behavior:'smooth'});};
$('play').onclick=()=>{clearInterval(replayTimer);const items=[...$('replay-list').children];let i=0;const show=()=>{items.forEach((item,n)=>item.classList.toggle('is-playing',n===i));$('replay-current').textContent=items[i]?.textContent||'';i++;if(i>=items.length)clearInterval(replayTimer)};show();if(i<items.length)replayTimer=setInterval(show,2400)};
$('print').onclick=()=>{delete document.body.dataset.printFamilyRecap;window.print()};$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(`${t('replayHeading')} — ${pilot ? pilot.replayTitle(state) : tr(w().en,w().es)}\n${lines().join('\n')}`);$('copy-status').textContent=t('copied')}catch{$('copy-status').textContent=t('copyFail')}};
let resetAsking=false,resetMsg='';
function renderReset(){$('reset').textContent=t(resetAsking?'resetAsk':'reset');$('reset').classList.toggle('confirming',resetAsking);$('reset-cancel').hidden=!resetAsking;$('reset-status').textContent=resetMsg?t(resetMsg):''}
function setReset(asking,msg){resetAsking=asking;resetMsg=msg;renderReset()}
function cancelReset(){const inside=$('reset-group').contains(document.activeElement);setReset(false,'resetKept');if(inside)$('reset').focus()}
function doReset(){if(pilot){pilot.reset();pilot.resetTransfer()}else{try{localStorage.removeItem(STORE)}catch{}}state=stateFor(defaultWorld,state.lang);$('replay-card').hidden=true;$('fix-feedback').hidden=true;$('test-status').textContent='';resetAsking=false;resetMsg='resetDone';render();$('top').focus({preventScroll:true});views.show('choose',{focus:false});window.scrollTo({top:0,behavior:'smooth'})}
$('reset').onclick=()=>{if(resetAsking)doReset();else setReset(true,'resetConfirm')};
$('reset-cancel').onclick=cancelReset;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&resetAsking)cancelReset()});
$('reset-group').addEventListener('focusout',e=>{if(resetAsking&&e.relatedTarget&&!$('reset-group').contains(e.relatedTarget))setReset(false,'')});
for(const ev of ['hashchange','pagehide'])window.addEventListener(ev,()=>{if(resetAsking)setReset(false,'')});
$('counter-check').onclick=runCounter;mountKeypad($('counter-keypad'),['counter-student','counter-target']);
$('step-check').onclick=runSteps;mountKeypad($('step-keypad'),['step-lines']);
let photoUrl='';$('photo').onchange=e=>{if(photoUrl)URL.revokeObjectURL(photoUrl);const file=e.target.files[0];if(!file||!file.type.startsWith('image/')){$('photo-preview').hidden=true;return}photoUrl=URL.createObjectURL(file);$('photo-preview').src=photoUrl;$('photo-preview').hidden=false};window.addEventListener('pagehide',()=>{if(photoUrl)URL.revokeObjectURL(photoUrl)});
render();
// Optional, collapsed math-museum exhibit; its code loads only when opened and it follows this page's language switch.
import('/assets/math-museum/entry.mjs').then(({mountMathMuseum})=>{museumApi=mountMathMuseum($('main'),{lesson:params.get('lesson')||'',unit:unitFor(state.world),lang:state.lang,where:'studio'},$('replay'))}).catch(()=>{});
