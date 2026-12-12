// Original fictional scenario. Source and standards mappings await educator review.
export const mission = {
  version: 1,
  id: 'rain-garden',
  title: 'The Rain Garden Investigation',
  provenance: { scenario: 'Original fictional supplementary scenario', curriculum: 'BCPSS connection proposed; alignment not verified', review: 'pending educator, WIDA, science, bilingual and accessibility review', sources: ['https://www.epa.gov/sourcewaterprotection/urbanization-and-stormwater-runoff', 'https://www.epa.gov/system/files/documents/2022-04/green-infrastructure-toolbox_raingardens.pdf', 'https://wida.wisc.edu/sites/default/files/resource/WIDA-ELD-Standards-Framework-2020-Edition-Grades-6-8.pdf'] },
  objectives: { content: 'Use observations to explain possible reasons water collects and suggest an investigation.', language: 'Use evidence and because, but, or so to explain a recommendation.', standards: ['ELD-SC.6-8.Explain.Interpretive', 'ELD-SC.6-8.Explain.Expressive'] },
  supports: { language: ['vocabulary', 'frames'], accessibility: ['transcript', 'read aloud', 'keyboard', '2D'] },
  outcomes: ['A proposal to inspect the drain', 'A proposal to assess a rain garden', 'A proposal to gather more evidence'],
  question: 'Why does water collect beside the community garden, and what could the community try?',
  introduction: 'It rained yesterday. A big puddle is still next to the community garden. The path, the garden bed, and the drain are close together, but they are not the same height. Find clues. Then suggest what to try next.',
  vocabulary: [
    { word: 'runoff', meaning: 'rainwater that moves over the ground' },
    { word: 'infiltrate', meaning: 'to soak into the ground' },
    { word: 'evidence', meaning: 'an observation or information that can support an idea' },
    { word: 'recommend', meaning: 'to suggest an action and give a reason' },
  ],
  evidence: [
    { id: 'pavement', title: 'Paved path', kind: 'Observation', text: 'Water remains on top of the paved path. The path slopes toward the low corner beside the garden.' },
    { id: 'bed', title: 'Garden bed', kind: 'Observation', text: 'The planted bed is higher than the puddle. Its soil feels damp, but the bed does not sit in the low corner.' },
    { id: 'drain', title: 'Drain', kind: 'Observation', text: 'Leaves cover part of the drain opening near the puddle. We do not know whether the pipe underneath is clear.' },
    { id: 'record', title: 'Rain record', kind: 'Record', text: 'The garden log says it rained yesterday afternoon. A puddle was still visible the next morning. The log does not measure the rainfall or soil drainage rate.' },
    { id: 'gardener', title: 'Ms. Rivera, gardener', kind: 'Interview', text: 'I saw water move from the path toward that corner. The puddle makes it hard to reach the garden bed.' },
    { id: 'neighbor', title: 'Mr. Brooks, neighbor', kind: 'Interview', text: 'I noticed leaves collecting over the drain. I have not looked inside the drain, so I do not know whether the pipe is blocked.' },
  ],
  dialogue: [
    { id: 'where', question: 'Where did the water move?', answer: 'I saw it move from the paved path toward the low corner.', clarification: 'By low corner, I mean the place beside the garden where the ground is lower than the bed.' },
    { id: 'sure', question: 'What are you unsure about?', answer: 'I do not know how quickly the soil absorbs water or whether the drain pipe is clear.', clarification: 'We would need more observations or a safe inspection to find out.' },
    { id: 'change', question: 'What could the community try?', answer: 'We could ask an adult to check the drain and investigate whether a rain garden is suitable.', clarification: 'A rain garden is a planted low area that can hold some runoff while it soaks into the soil. A site needs checking first.' },
  ],
  relationships: {
    because: { label: 'Reason', explanation: 'Because connects an observation or action to a reason.', stem: 'Water collects near the garden because …' },
    but: { label: 'Contrast', explanation: 'But connects ideas that differ or create a complication.', stem: 'The planted bed can absorb some water, but …' },
    so: { label: 'Result', explanation: 'So connects a situation to a result or possible next step.', stem: 'Leaves cover part of the drain, so …' },
  },
  chips: [
    { id: 'path', text: 'water moves over the path' },
    { id: 'leaves', text: 'leaves cover the drain' },
    { id: 'bed', text: 'the garden bed is higher' },
    { id: 'corner', text: 'the puddle is in the low corner' },
    { id: 'unknown', text: 'we do not know if the pipe is clear' },
    { id: 'adult', text: 'ask an adult to check the drain' },
  ],
  transfer: 'After rain, water runs from a school roof onto a sidewalk and gathers near a doorway. Suggest one question to investigate and explain a possible next step using because, but, or so.',
};

export function validateMission(m) {
  const errors = [];
  if (!m || m.version !== 1 || !m.id || !m.question || !m.introduction || !m.transfer) errors.push('Missing mission fields');
  for (const key of ['evidence', 'dialogue', 'vocabulary', 'chips']) if (!Array.isArray(m?.[key]) || !m[key].length) errors.push(`Missing ${key}`);
  for (const key of ['evidence', 'dialogue', 'chips']) {
    const ids = (Array.isArray(m?.[key]) ? m[key] : []).map((item) => item?.id);
    if (ids.some((id) => !id) || new Set(ids).size !== ids.length) errors.push(`Invalid ${key} ids`);
  }
  for (const e of Array.isArray(m?.evidence) ? m.evidence : []) if (!e.title || !e.kind || !e.text) errors.push(`Incomplete evidence ${e.id}`);
  for (const d of Array.isArray(m?.dialogue) ? m.dialogue : []) if (!d.question || !d.answer || !d.clarification) errors.push(`Incomplete dialogue ${d.id}`);
  for (const id of ['because', 'but', 'so']) if (!m?.relationships?.[id]?.stem || !m.relationships[id].explanation) errors.push(`Missing ${id}`);
  if (!m?.provenance?.review || !m?.provenance?.curriculum || !Array.isArray(m?.provenance?.sources) || !m?.objectives?.content || !m?.objectives?.language || !m?.supports || !Array.isArray(m?.outcomes)) errors.push('Missing provenance, objectives, supports or outcomes');
  return errors;
}
