(function () {
"use strict";
// Misconception Radar: named patterns across one family's session, computed on the device.
//
// Pure functions only (no DOM, no storage, no network) so the same code runs in the page, in the build
// gate and in the tests. A "pick" is one wrong choice a student made: { item, tag, t }. Nothing here knows
// a student's name; the page keeps the log in localStorage on this device and never sends it anywhere.
//
// Naming a pattern needs evidence, not a single slip: the SAME named misconception on two different
// problems. One pick is only "a hint of"; it is shown as a feedback line, never as a pattern, and never
// as a label on the child. Wording stays asset-based: "may have", the thinking behind the answer, never
// "wrong" or "bad at".

const PATTERN_MIN_ITEMS = 2;
const MINI_PRACTICE_COUNT = 3;

/** Normalised key for a problem stem, so a log entry survives a re-render and matches the sidecar. */
function itemKey(stem) {
  return String(stem ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Merge the radar-only patterns with the taxonomy. A radar id that is also a taxonomy key takes its label and
 * student text from the taxonomy (one source of truth for those 46); the radar file adds the rest.
 */
function buildRegistry(radar, taxonomy) {
  const out = {};
  for (const [id, entry] of Object.entries(taxonomy || {})) {
    out[id] = {
      id,
      family: familyOf(id),
      insightTag: id,
      label: entry.label,
      labelEs: entry.labelEs,
      kind: entry.student,
      kindEs: entry.studentEs,
      ask: entry.watchFor,
      askEs: null,
      source: "taxonomy",
    };
  }
  for (const [id, entry] of Object.entries(radar?.patterns || {})) {
    if (out[id]) throw new Error(`radar pattern ${id} duplicates a taxonomy key`);
    out[id] = { id, ...entry, source: "radar" };
  }
  return out;
}

function familyOf(id) {
  const head = id.split("-")[0];
  return (
    {
      algebra: "expressions",
      equation: "equations",
      op: "operations",
      order: "operations",
      property: "operations",
      ratio: "ratios",
      rate: "ratios",
      fraction: "fractions",
      decimal: "decimals",
      division: "decimals",
      percent: "percent",
      compare: "integers",
      sign: "integers",
      coord: "coordinates",
      factors: "number-theory",
      factorization: "number-theory",
      exponent: "exponents",
      geom: "geometry",
      measure: "geometry",
      inequality: "inequalities",
      stat: "statistics",
      pattern: "patterns",
    }[head] || head
  );
}

/**
 * Record a wrong pick. Returns a new log; a repeat of the same item+tag is kept once.
 * `log` = { picks: [{item, tag, t}], fixed: [item], practiced: { [tag]: t } }
 */
function recordPick(log, { item, tag, t }) {
  const next = normalise(log);
  if (!item || !tag) return next;
  if (!next.picks.some((p) => p.item === item && p.tag === tag))
    next.picks = [...next.picks, { item, tag, t: t ?? 0 }].slice(-60);
  return next;
}

/** A later correct answer on an item means the family worked it out: it stops counting toward a pattern. */
function recordFixed(log, item) {
  const next = normalise(log);
  if (item && !next.fixed.includes(item)) next.fixed = [...next.fixed, item].slice(-120);
  return next;
}

function recordPracticed(log, tag, t) {
  const next = normalise(log);
  next.practiced = { ...next.practiced, [tag]: t ?? 0 };
  return next;
}

function normalise(log) {
  return {
    picks: Array.isArray(log?.picks) ? [...log.picks] : [],
    fixed: Array.isArray(log?.fixed) ? [...log.fixed] : [],
    practiced: { ...(log?.practiced || {}) },
  };
}

/**
 * Named patterns in a session, strongest first.
 * A pattern is one tag on at least `minItems` DIFFERENT problems that the family has not since fixed.
 * `hints` are single, unrepeated picks (shown as feedback only; never labelled as a pattern).
 */
function detectPatterns(log, registry, { minItems = PATTERN_MIN_ITEMS } = {}) {
  const { picks, fixed, practiced } = normalise(log);
  const open = picks.filter((p) => !fixed.includes(p.item));
  const byTag = new Map();
  for (const p of open) {
    const row = byTag.get(p.tag) || { items: new Set(), last: 0 };
    row.items.add(p.item);
    row.last = Math.max(row.last, p.t || 0);
    byTag.set(p.tag, row);
  }
  const rows = [...byTag.entries()].map(([tag, row]) => ({
    tag,
    count: row.items.size,
    items: [...row.items],
    last: row.last,
    entry: registry[tag] || null,
    practiced: Boolean(practiced[tag]),
  }));
  const known = rows.filter((r) => r.entry);
  const sort = (a, b) => b.count - a.count || b.last - a.last || a.tag.localeCompare(b.tag);
  return {
    patterns: known.filter((r) => r.count >= minItems).sort(sort),
    hints: known.filter((r) => r.count < minItems).sort(sort),
  };
}

/**
 * What the Parent Coach (#4) reads. It names what the child's choice suggests and gives one question to
 * ask. It never carries a correct answer: the registry holds none.
 */
function coachSnapshot(log, registry, lang = "en") {
  const { picks } = normalise(log);
  const { patterns, hints } = detectPatterns(log, registry);
  const es = lang === "es";
  const line = (tag) => {
    const e = registry[tag];
    if (!e) return null;
    return {
      tag,
      label: es ? e.labelEs || e.label : e.label,
      kind: es ? e.kindEs || e.kind : e.kind,
      ask: es ? e.askEs || e.ask : e.ask,
    };
  };
  const last = picks.length ? picks[picks.length - 1] : null;
  return {
    last: last ? { item: last.item, ...line(last.tag) } : null,
    patterns: patterns.map((p) => ({ count: p.count, practiced: p.practiced, ...line(p.tag) })),
    hints: hints.map((p) => ({ count: p.count, ...line(p.tag) })),
  };
}

var RADAR_REGISTRY = {"algebra-distributive-partial":{"l":"Distributed to the first term only","ls":"Distribuyó solo al primer término","k":"The number outside the parentheses has to multiply BOTH terms inside, not just the first one. Draw the area model and check both pieces.","ks":"El número fuera del paréntesis debe multiplicar AMBOS términos de adentro, no solo el primero. Dibuja el modelo de área y revisa las dos partes.","a":"Draw the area model — the outside factor touches BOTH terms.","as":null},"exponent-as-multiplication":{"l":"Multiplied the base by the exponent","ls":"Multiplicó la base por el exponente","k":"It looks like you multiplied the base by the exponent. 2³ means 2 × 2 × 2 — write out every factor before you evaluate.","ks":"Parece que multiplicaste la base por el exponente. 2³ significa 2 × 2 × 2: escribe todos los factores antes de calcular.","a":"Expand it once — write out every factor before evaluating.","as":null},"expr-add-before-multiply":{"l":"Added before multiplying","ls":"Sumó antes de multiplicar","k":"You may have added first and multiplied after. Multiplication goes before addition, so the n is multiplied by its own number first.","ks":"Quizás sumaste primero y multiplicaste después. La multiplicación va antes que la suma, así que la n se multiplica primero por su propio número.","a":"Which operation comes first, multiplying or adding? Which numbers does it touch?","as":"¿Qué operación va primero, multiplicar o sumar? ¿Qué números toca?"},"expr-coefficients-without-letter":{"l":"Added the numbers and dropped the letter","ls":"Sumó los números y soltó la letra","k":"You may have added 5 + 2 and left off the x. The x tells what is being counted, so it stays with the total.","ks":"Quizás sumaste 5 + 2 y dejaste fuera la x. La x dice qué se está contando, así que se queda con el total.","a":"7 of what? What goes after the 7?","as":"¿7 de qué? ¿Qué va después del 7?"},"expr-combine-unlike-terms":{"l":"Combined unlike terms","ls":"Juntó términos distintos","k":"You may have added a term with x and a plain number. They are different kinds of quantity, so they stay as two terms.","ks":"Quizás sumaste un término con x y un número solo. Son cantidades de tipos distintos, así que quedan como dos términos.","a":"What is 5x made of, and what is 3 made of? Can they share one name?","as":"¿De qué está hecho 5x y de qué está hecho 3? ¿Pueden compartir un mismo nombre?"},"expr-constant-sign-flip":{"l":"Changed the sign of a plain number","ls":"Cambió el signo de un número solo","k":"You may have added a plain number that was being subtracted. A minus sign belongs to the number that follows it.","ks":"Quizás sumaste un número solo que se estaba restando. El signo menos pertenece al número que viene después.","a":"Which plain numbers are being added, and which are being taken away?","as":"¿Qué números solos se suman y cuáles se quitan?"},"expr-counterexample-not-evidence":{"l":"Thought one different value shows nothing","ls":"Pensó que un valor distinto no muestra nada","k":"You may have thought a test that gives two different values tells us nothing. It tells us a lot: one number where they differ is enough to show the expressions are not equivalent.","ks":"Quizás pensaste que una prueba que da dos valores distintos no dice nada. Dice mucho: un solo número donde se diferencian basta para mostrar que las expresiones no son equivalentes.","a":"If the two expressions give different values for the same number, can they still be the same expression?","as":"Si las dos expresiones dan valores distintos con el mismo número, ¿pueden seguir siendo la misma expresión?"},"expr-drop-constant":{"l":"Left out the plain number","ls":"Dejó fuera el número solo","k":"You may have worked out one part and let a plain number disappear. Every term in the expression is part of the answer, including the plain number.","ks":"Quizás resolviste una parte y dejaste que un número solo desapareciera. Cada término de la expresión es parte de la respuesta, incluido el número solo.","a":"Where did the plain number go? Is it still part of the story?","as":"¿Adónde se fue el número solo? ¿Sigue siendo parte de la historia?"},"expr-group-terms-as-like":{"l":"Grouped terms instead of single terms","ls":"Agrupó términos en lugar de usar términos individuales","k":"You may have grouped two terms together as one. Like terms are single terms that share the same letter part.","ks":"Quizás agrupaste dos términos como si fueran uno. Los términos semejantes son términos individuales que comparten la misma parte con letra.","a":"Is that one term or two? What does the plus sign tell you?","as":"¿Eso es un término o son dos? ¿Qué te dice el signo más?"},"expr-join-coefficients":{"l":"Wrote the coefficients side by side","ls":"Escribió los coeficientes uno al lado del otro","k":"You may have written the 5 and the 2 next to each other, like the number 52. Coefficients count how many, so they add.","ks":"Quizás escribiste el 5 y el 2 juntos, como el número 52. Los coeficientes cuentan cuántos hay, así que se suman.","a":"If one number says how many and another says how many more, what do you do with them?","as":"Si un número dice cuántos hay y otro dice cuántos más, ¿qué haces con ellos?"},"expr-like-terms-by-position":{"l":"Chose terms that sit next to each other","ls":"Eligió términos que están uno junto al otro","k":"You may have picked terms because they sit side by side. Like terms are matched by their letter part, wherever they are in the expression.","ks":"Quizás elegiste términos porque están uno junto al otro. Los términos semejantes se emparejan por su parte con letra, estén donde estén.","a":"Which terms have the same letter? Do they have to be neighbors?","as":"¿Qué términos tienen la misma letra? ¿Tienen que ser vecinos?"},"expr-multiply-coefficients":{"l":"Multiplied the coefficients","ls":"Multiplicó los coeficientes","k":"You may have multiplied 5 × 2. Look at what 5a means: 5 groups of a. Putting 2 more groups of a with them is adding.","ks":"Quizás multiplicaste 5 × 2. Mira qué significa 5a: 5 grupos de a. Juntar 2 grupos más de a es sumar.","a":"What does 5a mean? If you have 5 of something and get 2 more of it, how many do you have?","as":"¿Qué significa 5a? Si tienes 5 de algo y consigues 2 más de lo mismo, ¿cuántos tienes?"},"expr-property-by-surface":{"l":"Matched the property by how it looks","ls":"Eligió la propiedad por cómo se ve","k":"You may have matched the property to something you noticed, like the parentheses or the order of the terms. Look at what actually changes between the two sides.","ks":"Quizás elegiste la propiedad por algo que notaste, como los paréntesis o el orden de los términos. Mira qué cambia en realidad entre los dos lados.","a":"What is different between the left side and the right side? Which number reaches which terms?","as":"¿Qué es diferente entre el lado izquierdo y el lado derecho? ¿Qué número llega a qué términos?"},"expr-substitute-concatenate":{"l":"Put the number next to the coefficient","ls":"Pegó el número junto al coeficiente","k":"You may have written the 3 and the 5 side by side, like 35. In 3n, the 3 and the n are multiplied, so n = 5 means 3 × 5.","ks":"Quizás escribiste el 3 y el 5 juntos, como 35. En 3n, el 3 y la n se multiplican, así que n = 5 significa 3 × 5.","a":"What operation is hiding between the 3 and the n?","as":"¿Qué operación está escondida entre el 3 y la n?"},"expr-swap-coefficient-constant":{"l":"Swapped the number and the letter part","ls":"Cambió de lugar el número y la parte con letra","k":"You may have moved the 5 and the 2 into each other's places. Each number keeps its job: one is with the x, one stands alone.","ks":"Quizás cambiaste de lugar el 5 y el 2. Cada número conserva su trabajo: uno va con la x y el otro va solo.","a":"Which number is touching the x? Does it keep doing that after you rewrite it?","as":"¿Qué número está pegado a la x? ¿Sigue haciendo lo mismo cuando lo reescribes?"},"expr-term-read-as-sum":{"l":"Read a term as two separate numbers","ls":"Leyó un término como dos números separados","k":"You may have treated a term like 4n as 4 and n, two separate numbers. A number touching a letter means multiply, so 4n is 4 times n.","ks":"Quizás trataste un término como 4n como 4 y n, dos números separados. Un número pegado a una letra significa multiplicar, así que 4n es 4 veces n.","a":"What does it mean when a number touches a letter? Where did the multiplying go?","as":"¿Qué significa que un número esté pegado a una letra? ¿Dónde quedó la multiplicación?"},"expr-test-value-ignored":{"l":"Did not compare the two values from the test","ls":"No comparó los dos valores de la prueba","k":"You may have not lined up the two values the test gave. If the same number gives different values, the expressions are not the same.","ks":"Quizás no pusiste lado a lado los dos valores que dio la prueba. Si el mismo número da valores distintos, las expresiones no son iguales.","a":"What did each expression give for the same number? Are those two values the same?","as":"¿Qué dio cada expresión con el mismo número? ¿Esos dos valores son iguales?"},"expr-translate-subtract-for-more":{"l":"Subtracted for 'more than'","ls":"Restó con 'más que'","k":"You may have subtracted. The words 'more than' say the amount goes up, so the 7 is added to the number.","ks":"Quizás restaste. Las palabras 'más que' dicen que la cantidad aumenta, así que el 7 se suma al número.","a":"If you have 7 more than a number, do you have more or less than the number?","as":"Si tienes 7 más que un número, ¿tienes más o menos que ese número?"},"expr-variable-coefficient-one":{"l":"Skipped the 1 in front of a lone letter","ls":"Pasó por alto el 1 delante de una letra sola","k":"You may have not counted the lone x. A letter with no number in front is 1 of that thing, so it counts too.","ks":"Quizás no contaste la x sola. Una letra sin número delante es 1 de esa cosa, así que también cuenta.","a":"How many x is a lone x? Say it as a number.","as":"¿Cuántas x es una x sola? Dilo con un número."},"expr-variable-squared-when-added":{"l":"Added the letters as if they were multiplied","ls":"Sumó las letras como si se multiplicaran","k":"You may have turned the letter into x². Adding 4 of x and 3 of x changes how many x there are, not what kind of thing x is.","ks":"Quizás convertiste la letra en x². Sumar 4 de x y 3 de x cambia cuántas x hay, no qué clase de cosa es x.","a":"If you have 4 apples and 3 apples, do you have apples-squared?","as":"Si tienes 4 manzanas y 3 manzanas, ¿tienes manzanas al cuadrado?"},"op-added-instead-of-multiplied":{"l":"Added when the problem multiplies","ls":"Sumó cuando el problema multiplica","k":"It looks like you added those two numbers. This one is asking for groups of something, which means multiplying. How many groups are there, and how big is each one?","ks":"Parece que sumaste esos dos números. Aquí se piden grupos de algo, y eso es multiplicar. ¿Cuántos grupos hay y de qué tamaño es cada uno?","a":"Ask what the operation *does* to the quantity before they compute.","as":null},"op-divided-instead-of-multiplied":{"l":"Divided when the problem multiplies","ls":"Dividió cuando el problema multiplica","k":"It looks like you divided. Estimate before you compute: should this answer end up bigger or smaller than what you started with?","ks":"Parece que dividiste. Estima antes de calcular: ¿la respuesta debe ser más grande o más pequeña que con lo que empezaste?","a":"Estimate first — should the answer be bigger or smaller than you started?","as":null},"op-multiplied-instead-of-added":{"l":"Multiplied when the problem adds","ls":"Multiplicó cuando el problema suma","k":"It looks like you multiplied. This problem puts two amounts together, so it adds. Try telling it back as a story first, then pick the operation.","ks":"Parece que multiplicaste. Este problema junta dos cantidades, así que se suma. Cuéntalo como una historia primero y luego escoge la operación.","a":"Have them restate the problem as a story, then name the operation.","as":null},"op-reversed-subtraction":{"l":"Subtracted in the wrong order","ls":"Restó en el orden equivocado","k":"You subtracted in the other order. Check which amount you started with — that one goes first.","ks":"Restaste en el orden contrario. Fíjate con cuál cantidad empezaste: esa va primero.","a":"Anchor both numbers on a number line before subtracting.","as":null},"order-of-operations-left-to-right":{"l":"Worked left to right instead of by operation order","ls":"Trabajó de izquierda a derecha en vez de por orden de operaciones","k":"You worked straight across from left to right. Circle the operation that has to happen first, then compute.","ks":"Trabajaste de izquierda a derecha sin parar. Encierra la operación que debe hacerse primero y luego calcula.","a":"Have them circle the operation that must go first, then compute.","as":null}};

var CFG = window.__HW_RADAR__ || {};
var LESSON = CFG.lesson || '';
var FLAG = 'family_misconception_radar';
var KEY = 'ewl-radar:v1:' + LESSON;
var KEY_DISMISS = KEY + ':dismissed';
var KEY_PREVIEW = 'ewl-radar-preview';
var FULL = {};
Object.keys(RADAR_REGISTRY).forEach(function (t) {
  var r = RADAR_REGISTRY[t];
  FULL[t] = { id: t, label: r.l, labelEs: r.ls, kind: r.k, kindEs: r.ks, ask: r.a, askEs: r.as };
});
var practiceData = null;

function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
function readLog() { try { return normalise(JSON.parse(lsGet(KEY) || '{}')); } catch (e) { return normalise({}); } }
function writeLog(log) { lsSet(KEY, JSON.stringify(log)); }
function readDismissed() { try { return JSON.parse(lsGet(KEY_DISMISS) || '{}') || {}; } catch (e) { return {}; } }

function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function bi(tag, cls, en, es) {
  var n = el(tag, cls);
  var a = el('span', 'lang-en', en);
  var b = el('span', 'lang-es', es || en);
  b.setAttribute('lang', 'es');
  n.appendChild(a);
  n.appendChild(b);
  return n;
}
function button(cls, en, es, onClick) {
  var b = el('button', 'btn ' + cls);
  b.type = 'button';
  b.appendChild(bi('span', '', en, es));
  b.addEventListener('click', onClick);
  return b;
}

function injectStyle() {
  if (document.getElementById('hw-radar-style')) return;
  var s = document.createElement('style');
  s.id = 'hw-radar-style';
  s.textContent =
    '.hw-radar-chip,.hw-radar-fb{margin:.5rem 0 0;font-size:var(--fm-fs-sm);color:var(--fm-info-ink)}' +
    '.hw-radar-chip strong{font-weight:var(--fm-fw-bold)}' +
    '.hw-radar-card{margin:1rem 0;padding:1rem;border:1px solid var(--fm-border);border-radius:var(--fm-radius-md);background:var(--fm-info-tint);color:var(--fm-text)}' +
    '.hw-radar-card h3{margin:0 0 .5rem;font-size:var(--fm-fs-lg)}' +
    '.hw-radar-card p{margin:.5rem 0;line-height:var(--fm-lh-body)}' +
    '.hw-radar-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.75rem}' +
    '.hw-radar-actions .btn,.hw-radar-choice{min-height:44px;min-width:44px}' +
    '.hw-radar-choices{display:grid;gap:.5rem;margin:.75rem 0}' +
    '.hw-radar-choice{text-align:start;padding:.5rem .75rem;border:1px solid var(--fm-border-strong);border-radius:var(--fm-radius-sm);background:var(--fm-raised);color:var(--fm-text);font-size:var(--fm-fs-md)}' +
    '.hw-radar-choice[aria-pressed=true]{border-color:var(--fm-accent-ink);background:var(--fm-accent-tint)}' +
    '.hw-radar-choice.is-right{border-color:var(--fm-success-ink);background:var(--fm-success-tint)}' +
    '.hw-radar-quiet{font-size:var(--fm-fs-sm)}';
  document.head.appendChild(s);
}

function snapshotEvent() {
  var log = readLog();
  document.dispatchEvent(new CustomEvent('ewl:radar', { detail: { lesson: LESSON, en: coachSnapshot(log, FULL, 'en'), es: coachSnapshot(log, FULL, 'es') } }));
}

/* ---- the card ------------------------------------------------------------------------------------------ */
function card() {
  var c = document.getElementById('hw-radar-card');
  if (!c) {
    c = el('section', 'hw-radar-card');
    c.id = 'hw-radar-card';
    c.setAttribute('aria-labelledby', 'hw-radar-title');
  }
  return c;
}
function removeCard() {
  var c = document.getElementById('hw-radar-card');
  if (c && c.parentNode) c.parentNode.removeChild(c);
}
function placeCard(c, anchor) {
  var host = (anchor && anchor.closest && anchor.closest('.problem-section, .hw-subcard, .hw-spiral-item')) || anchor;
  if (host && host.parentNode) host.parentNode.insertBefore(c, host.nextSibling);
}
function heading(c, en, es) {
  c.textContent = '';
  var h = bi('h3', '', en, es);
  h.id = 'hw-radar-title';
  h.tabIndex = -1;
  c.appendChild(h);
  return h;
}

function offerPattern(p, anchor) {
  var e = FULL[p.tag];
  var c = card();
  heading(c, 'Radar noticed a pattern', 'El radar notó un patrón');
  c.appendChild(bi('p', 'hw-radar-lead', 'More than one answer looks like this: ' + e.label + '.', 'Más de una respuesta se parece a esto: ' + (e.labelEs || e.label) + '.'));
  c.appendChild(bi('p', '', e.kind, e.kindEs));
  c.appendChild(bi('p', 'hw-radar-quiet', 'A grown-up could ask: ' + e.ask, 'Un adulto podría preguntar: ' + e.askEs));
  var actions = el('div', 'hw-radar-actions');
  actions.appendChild(button('btn-primary', 'Try 3 quick problems', 'Probar 3 problemas rápidos', function () { startPractice(p.tag, anchor); }));
  actions.appendChild(button('btn-outline-primary', 'Not now', 'Ahora no', function () {
    var d = readDismissed(); d[p.tag] = Date.now(); lsSet(KEY_DISMISS, JSON.stringify(d)); removeCard();
  }));
  c.appendChild(actions);
  c.appendChild(clearControl());
  placeCard(c, anchor);
}

function clearControl() {
  var wrap = el('p', 'hw-radar-quiet');
  var b = button('btn-outline-primary', 'Clear what Radar remembers on this device', 'Borrar lo que el radar recuerda en este dispositivo', function () {
    lsDel(KEY); lsDel(KEY_DISMISS); removeCard(); snapshotEvent();
  });
  wrap.appendChild(b);
  wrap.appendChild(bi('span', '', ' It stays on this device and is never sent anywhere.', ' Se queda en este dispositivo y nunca se envía a ningún lugar.'));
  return wrap;
}

/* ---- the mini-practice ---------------------------------------------------------------------------------- */
function loadPractice(cb) {
  if (practiceData) return cb(practiceData);
  fetch(CFG.practice, { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { practiceData = d; cb(d); })
    .catch(function () { cb(null); });
}

function startPractice(tag, anchor) {
  loadPractice(function (data) {
    var c = card();
    if (!data || !data[tag]) {
      heading(c, 'Practice is not available right now', 'La práctica no está disponible ahora');
      placeCard(c, anchor);
      return;
    }
    var log = readLog();
    var done = Number(log.practiced[tag]) || 0;
    var sets = data[tag];
    var set = sets[done % sets.length];
    placeCard(c, anchor);
    runProblem(c, tag, set, 0, anchor);
  });
}

function runProblem(c, tag, set, index, anchor) {
  var p = set[index];
  var h = heading(c, 'Problem ' + (index + 1) + ' of ' + set.length, 'Problema ' + (index + 1) + ' de ' + set.length);
  c.appendChild(bi('p', 'hw-radar-stem', p.s.en, p.s.es));
  var group = el('div', 'hw-radar-choices');
  group.setAttribute('role', 'group');
  var feedback = el('div', 'hw-radar-fb');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');
  var next = null;
  p.c.forEach(function (ch, i) {
    var b = el('button', 'hw-radar-choice');
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.appendChild(bi('span', '', ch[0], ch[1]));
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(group.children, function (g) { g.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      feedback.textContent = '';
      if (ch[3]) {
        b.classList.add('is-right');
        feedback.appendChild(bi('p', '', 'That works. ' + p.x.en, 'Eso funciona. ' + p.x.es));
        if (next) next.hidden = false;
        if (next) next.focus();
      } else {
        var e = ch[2] && FULL[ch[2]];
        if (e) feedback.appendChild(bi('p', '', e.kind, e.kindEs));
        feedback.appendChild(bi('p', 'hw-radar-quiet', 'Try another choice when you are ready.', 'Prueba otra opción cuando quieras.'));
      }
    });
    group.appendChild(b);
  });
  c.appendChild(group);
  c.appendChild(feedback);
  var actions = el('div', 'hw-radar-actions');
  var last = index === set.length - 1;
  next = button('btn-primary', last ? 'Finish' : 'Next problem', last ? 'Terminar' : 'Siguiente problema', function () {
    if (last) finishPractice(c, tag, anchor);
    else { runProblem(c, tag, set, index + 1, anchor); }
  });
  next.hidden = true;
  actions.appendChild(next);
  actions.appendChild(button('btn-outline-primary', 'Stop for now', 'Parar por ahora', function () { removeCard(); }));
  c.appendChild(actions);
  h.focus();
}

function finishPractice(c, tag, anchor) {
  var log = readLog();
  writeLog(recordPracticed(log, tag, (Number(log.practiced[tag]) || 0) + 1));
  var h = heading(c, 'You practiced this idea', 'Practicaron esta idea');
  c.appendChild(bi('p', '', 'Three problems done. Go back to tonight\'s problems, or try three more.', 'Tres problemas listos. Vuelvan a los problemas de esta noche o prueben tres más.'));
  var actions = el('div', 'hw-radar-actions');
  actions.appendChild(button('btn-primary', 'Try 3 more', 'Probar 3 más', function () { startPractice(tag, anchor); }));
  actions.appendChild(button('btn-outline-primary', 'Back to tonight', 'Volver a esta noche', function () { removeCard(); }));
  c.appendChild(actions);
  h.focus();
  snapshotEvent();
}

/* ---- picks --------------------------------------------------------------------------------------------- */
function afterChange(anchor) {
  snapshotEvent();
  var dismissed = readDismissed();
  var found = detectPatterns(readLog(), FULL).patterns.filter(function (p) { return !p.practiced && !dismissed[p.tag]; });
  if (found.length) offerPattern(found[0], anchor);
  else if (!document.querySelector('#hw-radar-card .hw-radar-choices')) removeCard();
}

function showChip(host, tag, fbEn, fbEs) {
  var e = FULL[tag];
  if (!e || !host) return;
  if (host.radarChip && host.radarChip.parentNode) host.radarChip.parentNode.removeChild(host.radarChip);
  var chip = bi('p', 'hw-radar-chip', 'Thinking spotted: ' + e.label + '.', 'Pensamiento detectado: ' + (e.labelEs || e.label) + '.');
  chip.setAttribute('role', 'status');
  if (fbEn) chip.appendChild(bi('span', 'hw-radar-fb', ' ' + fbEn, ' ' + (fbEs || fbEn)));
  host.insertAdjacentElement('afterend', chip);
  host.radarChip = chip;
}

function onWrong(item, tag, anchor, chipHost, fbEn, fbEs) {
  writeLog(recordPick(readLog(), { item: item, tag: tag, t: Date.now() }));
  showChip(chipHost, tag, fbEn, fbEs);
  afterChange(anchor);
}
function onRight(item, anchor) {
  writeLog(recordFixed(readLog(), item));
  afterChange(anchor);
}

function watchProblems() {
  var obs = new MutationObserver(function (list) {
    list.forEach(function (rec) {
      var s = rec.target;
      if (!s.classList || !s.classList.contains('problem-section')) return;
      var box = s.querySelector('.mc-options[data-radar-item]');
      if (!box) return;
      var item = box.getAttribute('data-radar-item');
      if (s.classList.contains('incorrect')) {
        var sel = box.querySelector("input[type='radio']:checked");
        if (!sel) return;
        var tags = []; try { tags = JSON.parse(box.getAttribute('data-radar-tags') || '[]'); } catch (e) {}
        var tag = tags[Number(sel.value)];
        if (!tag || s.getAttribute('data-radar-seen') === 'i' + sel.value) return;
        s.setAttribute('data-radar-seen', 'i' + sel.value);
        onWrong(item, tag, s, box);
      } else if (s.classList.contains('correct')) {
        if (s.getAttribute('data-radar-seen') === 'c') return;
        s.setAttribute('data-radar-seen', 'c');
        onRight(item, s);
      } else {
        s.removeAttribute('data-radar-seen');
      }
    });
  });
  document.querySelectorAll('.problem-section').forEach(function (s) { obs.observe(s, { attributes: true, attributeFilter: ['class'] }); });
}

function watchButtons() {
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button[data-radar-item]');
    if (!b) return;
    var item = b.getAttribute('data-radar-item');
    if (b.getAttribute('data-correct') === '1') return onRight(item, b);
    var tag = b.getAttribute('data-radar-tag');
    if (!tag) return;
    onWrong(item, tag, b, b.parentNode, b.getAttribute('data-radar-fb-en'), b.getAttribute('data-radar-fb-es'));
  });
}

function flagOn(cb) {
  var q = /[?&]radar=(on|off)\b/.exec(window.location.search);
  if (q) { if (q[1] === 'on') lsSet(KEY_PREVIEW, '1'); else lsDel(KEY_PREVIEW); }
  if (lsGet(KEY_PREVIEW) === '1') return cb(true);
  if (typeof fetch !== 'function') return cb(false);
  fetch('/api/flags', { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (b) { cb(Boolean(b && b.flags && b.flags[FLAG] === true)); })
    .catch(function () { cb(false); });
}

flagOn(function (on) {
  if (!on) return;
  injectStyle();
  window.EWLRadar = {
    snapshot: function (lang) { return coachSnapshot(readLog(), FULL, lang === 'es' ? 'es' : 'en'); },
    clear: function () { lsDel(KEY); lsDel(KEY_DISMISS); removeCard(); snapshotEvent(); }
  };
  watchProblems();
  watchButtons();
  snapshotEvent();
});

})();
