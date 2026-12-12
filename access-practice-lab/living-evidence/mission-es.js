// MACHINE-DRAFTED Spanish (Claude draft, 2026-12-12). NOT reviewed by a human bilingual educator.
// Every string here is pending bilingual review; terminology flagged in tools/living-evidence/READINESS.md.
// Keys mirror mission.js ids so validateTranslation() can prove coverage.
export const reviewStatus = 'pending human bilingual (EN/ES) review';
export const missionEs = {
  title: 'La investigación del jardín de lluvia',
  question: '¿Por qué se acumula el agua junto al huerto comunitario y qué podría intentar la comunidad?',
  introduction: 'Ayer llovió. Todavía hay un charco grande junto al huerto comunitario. El sendero, la cama de cultivo y el desagüe están cerca, pero no están a la misma altura. Busca pistas. Luego sugiere qué probar.',
  transfer: 'Después de la lluvia, el agua baja del techo de una escuela hacia la acera y se junta cerca de una puerta. Sugiere una pregunta para investigar y explica un posible próximo paso con porque, pero o así que.',
  vocabulary: [
    { word: 'escorrentía', meaning: 'agua de lluvia que corre sobre el suelo' },
    { word: 'infiltrarse', meaning: 'entrar en la tierra poco a poco' },
    { word: 'evidencia', meaning: 'una observación o información que puede apoyar una idea' },
    { word: 'recomendar', meaning: 'sugerir una acción y dar una razón' },
  ],
  chips: { path: 'el agua corre por el sendero', leaves: 'hojas cubren el desagüe', bed: 'la cama de cultivo está más alta', corner: 'el charco está en la esquina baja', unknown: 'no sabemos si la tubería está libre', adult: 'pedir a un adulto que revise el desagüe' },
  kinds: { Observation: 'Observación', Record: 'Registro', Interview: 'Entrevista' },
  evidence: {
    pavement: { title: 'Sendero pavimentado', text: 'El agua se queda sobre el sendero pavimentado. El sendero baja hacia la esquina baja, junto al huerto.' },
    bed: { title: 'Cama de cultivo', text: 'La cama con plantas está más alta que el charco. Su tierra se siente húmeda, pero la cama no está en la esquina baja.' },
    drain: { title: 'Desagüe', text: 'Hojas cubren parte de la abertura del desagüe, cerca del charco. No sabemos si la tubería de abajo está libre.' },
    record: { title: 'Registro de lluvia', text: 'El cuaderno del huerto dice que ayer por la tarde llovió. A la mañana siguiente todavía se veía un charco. El cuaderno no mide la cantidad de lluvia ni qué tan rápido drena la tierra.' },
    gardener: { title: 'Sra. Rivera, jardinera', text: 'Vi que el agua corría desde el sendero hacia esa esquina. El charco hace difícil llegar a la cama de cultivo.' },
    neighbor: { title: 'Sr. Brooks, vecino', text: 'Noté que las hojas se juntaban sobre el desagüe. No he mirado dentro del desagüe, así que no sé si la tubería está tapada.' },
  },
  dialogue: {
    where: { question: '¿Hacia dónde se movió el agua?', answer: 'Vi que se movía desde el sendero pavimentado hacia la esquina baja.', clarification: 'Con esquina baja me refiero al lugar junto al huerto donde el suelo está más bajo que la cama de cultivo.' },
    sure: { question: '¿De qué no está segura?', answer: 'No sé qué tan rápido absorbe el agua la tierra ni si la tubería del desagüe está libre.', clarification: 'Necesitaríamos más observaciones o una inspección segura para averiguarlo.' },
    change: { question: '¿Qué podría intentar la comunidad?', answer: 'Podríamos pedirle a un adulto que revise el desagüe y que investigue si un jardín de lluvia es adecuado.', clarification: 'Un jardín de lluvia es una zona baja con plantas que puede retener algo de escorrentía mientras el agua se filtra en la tierra. Primero hay que revisar el lugar.' },
  },
  relationships: {
    because: { label: 'Razón', name: 'porque', explanation: 'Porque conecta una observación o una acción con una razón.', stem: 'El agua se acumula cerca del huerto porque …' },
    but: { label: 'Contraste', name: 'pero', explanation: 'Pero conecta ideas que son diferentes o que crean una complicación.', stem: 'La cama de cultivo puede absorber algo de agua, pero …' },
    so: { label: 'Resultado', name: 'así que', explanation: 'Así que conecta una situación con un resultado o un posible próximo paso.', stem: 'Hojas cubren parte del desagüe, así que …' },
  },
  recommendations: {
    'Ask an adult to inspect the drain': 'Pedir a un adulto que inspeccione el desagüe',
    'Investigate whether a rain garden fits this site': 'Investigar si un jardín de lluvia es adecuado para este lugar',
    'Gather more information before deciding': 'Reunir más información antes de decidir',
  },
};
export function validateTranslation(m, es) {
  const errors = [];
  const need = (ok, what) => { if (!ok) errors.push(`Missing Spanish ${what}`); };
  for (const k of ['title', 'question', 'introduction', 'transfer']) need(es?.[k], k);
  need(es?.vocabulary?.length === m.vocabulary.length && es.vocabulary.every((v) => v.word && v.meaning), 'vocabulary');
  for (const e of m.evidence) { need(es?.evidence?.[e.id]?.title && es.evidence[e.id].text, `evidence ${e.id}`); need(es?.kinds?.[e.kind], `kind ${e.kind}`); }
  for (const c of m.chips) need(es?.chips?.[c.id], `chip ${c.id}`);
  for (const d of m.dialogue) need(es?.dialogue?.[d.id]?.question && es.dialogue[d.id].answer && es.dialogue[d.id].clarification, `dialogue ${d.id}`);
  for (const id of Object.keys(m.relationships)) need(es?.relationships?.[id]?.label && es.relationships[id].name && es.relationships[id].explanation && es.relationships[id].stem, `relationship ${id}`);
  return errors;
}
