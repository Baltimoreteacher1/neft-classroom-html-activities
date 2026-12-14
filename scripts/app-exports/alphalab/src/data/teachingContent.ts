export type DomainKey = 'Listening' | 'Speaking' | 'Reading' | 'Writing';

export interface VocabItem {
  term: string;
  partOfSpeech: string;
  plainDefinition: string;
  frame: string;
}

export const DOMAIN_VOCAB_BANKS: Record<DomainKey, VocabItem[]> = {
  Listening: [
    { term: 'evidence', partOfSpeech: 'noun', plainDefinition: 'facts or examples that prove a point', frame: 'The speaker gave evidence when...' },
    { term: 'clarify', partOfSpeech: 'verb', plainDefinition: 'to make an idea easier to understand', frame: 'Can you clarify what you meant by...?' },
    { term: 'summarize', partOfSpeech: 'verb', plainDefinition: 'to tell the main ideas briefly', frame: 'In summary, the speaker explained that...' },
    { term: 'contrast', partOfSpeech: 'verb', plainDefinition: 'to show how two ideas are different', frame: 'In contrast to the first example...' },
    { term: 'perspective', partOfSpeech: 'noun', plainDefinition: 'a way of looking at or thinking about something', frame: 'From this perspective, it seems...' },
    { term: 'consequently', partOfSpeech: 'adverb', plainDefinition: 'as a result of what happened', frame: 'Consequently, the outcome changed because...' },
  ],
  Speaking: [
    { term: 'justify', partOfSpeech: 'verb', plainDefinition: 'to give strong reasons for an answer', frame: 'I can justify my claim because...' },
    { term: 'elaborate', partOfSpeech: 'verb', plainDefinition: 'to add more detail to an idea', frame: 'To elaborate on that point...' },
    { term: 'specifically', partOfSpeech: 'adverb', plainDefinition: 'in an exact and detailed way', frame: 'Specifically, the data shows...' },
    { term: 'however', partOfSpeech: 'adverb', plainDefinition: 'used to introduce an opposite idea', frame: 'That is true; however, we also see...' },
    { term: 'propose', partOfSpeech: 'verb', plainDefinition: 'to suggest a plan or idea', frame: 'I propose that we test...' },
    { term: 'consensus', partOfSpeech: 'noun', plainDefinition: 'agreement reached by a group', frame: 'Our group reached a consensus that...' },
  ],
  Reading: [
    { term: 'infer', partOfSpeech: 'verb', plainDefinition: 'to figure out meaning from clues in the text', frame: 'Based on the clue ___, I can infer...' },
    { term: 'central idea', partOfSpeech: 'noun', plainDefinition: 'the most important point an author makes', frame: 'The central idea of this section is...' },
    { term: 'cite', partOfSpeech: 'verb', plainDefinition: 'to point directly to words or data in a text', frame: 'As cited in paragraph ___, the author notes...' },
    { term: 'structure', partOfSpeech: 'noun', plainDefinition: 'how a text is organized', frame: 'The author uses a cause-and-effect structure to...' },
    { term: 'significant', partOfSpeech: 'adj.', plainDefinition: 'important enough to notice', frame: 'A significant detail in the passage is...' },
    { term: 'interpret', partOfSpeech: 'verb', plainDefinition: 'to explain the meaning of something', frame: 'We can interpret this graph to mean...' },
  ],
  Writing: [
    { term: 'therefore', partOfSpeech: 'adverb', plainDefinition: 'for that reason; as a result', frame: 'The evidence is clear; therefore, ...' },
    { term: 'furthermore', partOfSpeech: 'adverb', plainDefinition: 'in addition; to add another strong point', frame: 'Furthermore, the second source confirms...' },
    { term: 'demonstrate', partOfSpeech: 'verb', plainDefinition: 'to show clearly with examples or data', frame: 'These results demonstrate that...' },
    { term: 'whereas', partOfSpeech: 'conj.', plainDefinition: 'while on the other hand', frame: 'The first model rises, whereas the second...' },
    { term: 'factor', partOfSpeech: 'noun', plainDefinition: 'one thing that helps cause a result', frame: 'One key factor in this change was...' },
    { term: 'conclude', partOfSpeech: 'verb', plainDefinition: 'to finish with a final reasoned judgment', frame: 'In conclusion, the evidence supports...' },
  ],
};

export interface CanDoProgression {
  domain: DomainKey;
  heavySupport: string;
  moderateSupport: string;
  lightSupport: string;
  fadingSignal: string;
}

export const WIDA_CANDO_MATRIX: CanDoProgression[] = [
  {
    domain: 'Listening',
    heavySupport: 'Match oral keywords to labeled visuals, gestures, and bilingual cognates.',
    moderateSupport: 'Identify cause/effect or sequence from short teacher/peer explanations using a graphic organizer.',
    lightSupport: 'Synthesize multi-step arguments and evaluate speaker evidence during class discussions.',
    fadingSignal: 'Student summarizes a 90-second explanation accurately without replaying or visual cues.',
  },
  {
    domain: 'Speaking',
    heavySupport: 'Rehearse with a partner using illustrated word banks and complete sentence starters.',
    moderateSupport: 'Build onto a peer’s idea using transition stems (Because, However, Specifically).',
    lightSupport: 'Present and defend a multi-sentence claim with precise academic vocabulary and follow-up questions.',
    fadingSignal: 'Student uses 2+ academic transitions spontaneously in unprompted partner talk.',
  },
  {
    domain: 'Reading',
    heavySupport: 'Use chunked grade-level text with pre-taught Tier-2 glossary anchors and visual margin notes.',
    moderateSupport: 'Annotate claims vs. evidence using a structured two-column note-catcher.',
    lightSupport: 'Compare author reasoning across two complex texts with minimal pre-teaching.',
    fadingSignal: 'Student locates and paraphrases supporting text evidence independently on 4/5 checks.',
  },
  {
    domain: 'Writing',
    heavySupport: 'Complete Because/But/So sentence stems orally first, then write with a word bank.',
    moderateSupport: 'Plan a Single-Paragraph Outline (SPO) and expand kernel sentences with appositives.',
    lightSupport: 'Draft multi-paragraph explanations and self-edit for cohesion, transitions, and precision.',
    fadingSignal: 'Student produces a cohesive 5+ sentence paragraph from an SPO without starter stems.',
  },
];

export function buildFamilyConferenceNote(params: {
  gradeBand: string;
  strongestDomain: string;
  focusDomain: string;
  overallScore: number;
}): { en: string; es: string } {
  const { gradeBand, strongestDomain, focusDomain, overallScore } = params;
  return {
    en: `In Grades ${gradeBand}, this learner profile shows a current overall English proficiency of ${overallScore.toFixed(1)}, with strong momentum in ${strongestDomain}. Our next instructional focus is ${focusDomain}: in class we are using short daily speaking-to-writing frames and academic word cards, and at home you can support by asking your child to explain one new idea from class in either your home language or English.`,
    es: `En los grados ${gradeBand}, este perfil muestra un nivel general actual de inglés de ${overallScore.toFixed(1)}, con un buen avance en ${strongestDomain}. Nuestro próximo enfoque será ${focusDomain}: en clase usamos marcos breves de conversación y escritura todos los días, y en casa pueden apoyar pidiéndole que explique una idea nueva de la clase en su idioma del hogar o en inglés.`,
  };
}
