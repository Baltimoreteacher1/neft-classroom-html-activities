import type { GradeBand, WidaKeyUse, WidaLevel, HomeLanguage, TwrStrategy } from './types';

export interface GradeBandProfile {
  id: GradeBand;
  name: string;
  tagline: string;
  cognitiveFocus: string;
  defaultLightweightMap: boolean;
  audioFirst: boolean;
  readingComplexity: string;
  targetWritingLength: string;
}

export const GRADE_BAND_PROFILES: Record<GradeBand, GradeBandProfile> = {
  'K-2': {
    id: 'K-2',
    name: 'Little Explorers',
    tagline: 'Audio-first discovery, illustrated scenes, picture clues & short oral stories',
    cognitiveFocus: 'Foundational observation, matching, sorting, and oral storytelling',
    defaultLightweightMap: true, // COPPA-friendly illustrated explorer default
    audioFirst: true,
    readingComplexity: 'Short rhythmic sentences with read-aloud narration',
    targetWritingLength: '1–2 guided sentences or oral recording',
  },
  '3-5': {
    id: '3-5',
    name: 'Junior World Investigators',
    tagline: 'Interactive mysteries, map scavenger hunts, evidence logs & structured writing',
    cognitiveFocus: 'Evidence gathering, informational reading, and TWR sentence expansion',
    defaultLightweightMap: false,
    audioFirst: false,
    readingComplexity: 'Clear informational texts with embedded Tier 2 vocabulary',
    targetWritingLength: '3–4 connected sentences or Because/But/So trio',
  },
  '6-8': {
    id: '6-8',
    name: 'Global Adventure Agents',
    tagline: 'Multi-stage investigations, source comparison, math scale & branching choices',
    cognitiveFocus: 'Corroborating clues, spatial math, appositives & explanatory paragraphs',
    defaultLightweightMap: false,
    audioFirst: false,
    readingComplexity: 'Multi-perspective field logs, tables, and primary excerpts',
    targetWritingLength: 'Complete Single-Paragraph Outline (SPO) + drafted paragraph',
  },
  '9-12': {
    id: '9-12',
    name: 'Global Intelligence & Research',
    tagline: 'International policy challenges, geospatial data, credibility & argumentation',
    cognitiveFocus: 'Source credibility, systems modeling, counter-arguments & policy briefs',
    defaultLightweightMap: false,
    audioFirst: false,
    readingComplexity: 'Authentic research briefs, quantitative datasets, and policy dilemmas',
    targetWritingLength: 'Extended evidence-based policy argument with counter-claim',
  },
};

export interface WidaScaffoldProfile {
  level: WidaLevel;
  label: string;
  speechRate: number;
  showWordBank: boolean;
  showCognatesByDefault: boolean;
  frameDetail: 'full' | 'guided' | 'minimal';
  independenceNote: string;
}

export const WIDA_LEVEL_PROFILES: Record<WidaLevel, WidaScaffoldProfile> = {
  1: {
    level: 1,
    label: 'Level 1 · Entering',
    speechRate: 0.76,
    showWordBank: true,
    showCognatesByDefault: true,
    frameDetail: 'full',
    independenceNote: 'Full visual & bilingual glossary support with structured starter frames.',
  },
  2: {
    level: 2,
    label: 'Level 2 · Emerging',
    speechRate: 0.82,
    showWordBank: true,
    showCognatesByDefault: true,
    frameDetail: 'full',
    independenceNote: 'Guided starter frames, high-frequency connectors, and audio read-aloud.',
  },
  3: {
    level: 3,
    label: 'Level 3 · Developing',
    speechRate: 0.88,
    showWordBank: true,
    showCognatesByDefault: false,
    frameDetail: 'guided',
    independenceNote: 'Flexible academic sentence stems and optional multilingual cognate drawer.',
  },
  4: {
    level: 4,
    label: 'Level 4 · Expanding',
    speechRate: 0.94,
    showWordBank: true,
    showCognatesByDefault: false,
    frameDetail: 'guided',
    independenceNote: 'Complex clause connectors (Although, Whereas, Consequently) with peer-ready precision.',
  },
  5: {
    level: 5,
    label: 'Level 5 · Bridging',
    speechRate: 1.0,
    showWordBank: false,
    showCognatesByDefault: false,
    frameDetail: 'minimal',
    independenceNote: 'Light transition prompts encouraging independent academic syntax.',
  },
  6: {
    level: 6,
    label: 'Level 6 · Reaching',
    speechRate: 1.0,
    showWordBank: false,
    showCognatesByDefault: false,
    frameDetail: 'minimal',
    independenceNote: 'Full independence — focus on rhetorical nuance, counter-evidence, and style.',
  },
};

export function getEffectiveWidaLevel(
  baseLevel: WidaLevel,
  completedMissionsCount: number,
  autoFade: boolean
): { effectiveLevel: WidaLevel; fadedBy: number } {
  if (!autoFade) return { effectiveLevel: baseLevel, fadedBy: 0 };
  const fadeSteps = Math.floor(completedMissionsCount / 3);
  const next = Math.min(6, baseLevel + fadeSteps) as WidaLevel;
  return { effectiveLevel: next, fadedBy: next - baseLevel };
}

/** Connectors for Levels 5–6 (Bridging / Reaching), by key language use. */
export const LEVEL_56_CONNECTORS: Record<WidaKeyUse, string[]> = {
  Narrate: ['Meanwhile,', 'Eventually,', 'As a result,', 'In the end,'],
  Inform: ['For instance,', 'In addition,', 'Specifically,', 'Similarly,'],
  Explain: ['Consequently,', 'Due to', 'As a result,', 'This happens because'],
  Argue: ['Although', 'However,', 'Therefore,', 'The evidence shows'],
};

const trimStem = (stem: string) => stem.trim().replace(/[.!?]+$/, '');

/** One frame (Levels 1–2, with ___) or starter (Levels 3–4, ends in …) built from the mission's own kernel sentence. */
function kernelLine(strategy: TwrStrategy, stem: string, city: string, fillIn: boolean): string {
  const s = trimStem(stem);
  const end = fillIn ? '___.' : '…';
  if (strategy === 'Appositives & Combining')
    return fillIn ? `${city}, a place known for ___, is ___.` : `${city}, a place known for …,`;
  if (!s) return `In ${city}, ${end}`;
  if (strategy === 'Because / But / So') return `${s} because ${end}`;
  return `${s}, and ${end}`;
}

/**
 * Sentence frames that change with the learner's level:
 *   Levels 1–2 → fill-in-the-blank frames (___), one built from the mission's own kernel sentence
 *   Levels 3–4 → sentence starters (end in …) the learner finishes in their own words
 *   Levels 5–6 → academic connectors for the mission's key language use
 * `stem` is the mission's TWR kernel (twrTask.stem); without it the frames use the city alone.
 */
export function getAdaptiveFrames(
  keyUse: WidaKeyUse,
  level: WidaLevel,
  strategy: TwrStrategy,
  city: string,
  stem = ''
): string[] {
  if (level <= 2) {
    const kernel = kernelLine(strategy, stem, city, true);
    switch (keyUse) {
      case 'Narrate':
        return [`First, in ${city}, I saw ___.`, `Next, we discovered ___ because ___.`, kernel];
      case 'Inform':
        return [`${city} is important because ___.`, `One key fact from our clue is ___.`, kernel];
      case 'Explain':
        return [`This happens in ${city} because ___.`, `As a result, ___.`, kernel];
      case 'Argue':
        return [`I recommend ___ because ___.`, `My evidence from ${city} shows ___.`, kernel];
    }
  }

  if (level <= 4) {
    const kernel = kernelLine(strategy, stem, city, false);
    switch (keyUse) {
      case 'Narrate':
        return [`When our team arrived in ${city}, we …`, `After we checked the clue, …`, kernel];
      case 'Inform':
        return [`The clues from ${city} show that …`, `One important fact is …`, kernel];
      case 'Explain':
        return [`This happens in ${city} because …`, `As a result, …`, kernel];
      case 'Argue':
        return [`I recommend … because …`, `The evidence from ${city} shows …`, kernel];
    }
  }

  // Levels 5–6: academic connectors, plus a reminder of the TWR move
  return [
    `Use one connector: ${LEVEL_56_CONNECTORS[keyUse].join(' · ')}`,
    `Write on your own: use two mission words and the ${strategy} move.`,
  ];
}

export interface WordBankEntry {
  word: string;
  definition: string;
  es: string;
}

export interface LevelExtras {
  l12: string;
  l56: string;
  extraWords: WordBankEntry[];
}

export interface LevelSupport {
  band: '1-2' | '3-4' | '5-6';
  bandLabel: string;
  frameKind: string;
  frames: string[];
  wordBank: WordBankEntry[];
  model: string;
}

/** Everything the Writing Studio shows for this learner's level: frames, word bank and a model for the level. */
export function getLevelSupport(
  mission: {
    widaKeyUse: WidaKeyUse;
    city: string;
    twrTask: { strategy: TwrStrategy; stem: string; mentorExemplar: string };
    vocab: { word: string; definition: string; es: string }[];
  },
  level: WidaLevel,
  extras?: LevelExtras
): LevelSupport {
  const band = level <= 2 ? '1-2' : level <= 4 ? '3-4' : '5-6';
  const seen = new Set<string>();
  const wordBank = [...mission.vocab, ...(extras?.extraWords ?? [])]
    .filter((w) => {
      const k = w.word.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((w) => ({ word: w.word, definition: w.definition, es: w.es }));
  return {
    band,
    bandLabel:
      band === '1-2'
        ? 'Levels 1–2 · Entering & Emerging'
        : band === '3-4'
          ? 'Levels 3–4 · Developing & Expanding'
          : 'Levels 5–6 · Bridging & Reaching',
    frameKind: band === '1-2' ? 'Fill in the blanks' : band === '3-4' ? 'Sentence starters' : 'Academic connectors',
    frames: getAdaptiveFrames(mission.widaKeyUse, level, mission.twrTask.strategy, mission.city, mission.twrTask.stem),
    wordBank,
    model:
      band === '1-2'
        ? extras?.l12 ?? ''
        : band === '3-4'
          ? mission.twrTask.mentorExemplar
          : extras?.l56 ?? mission.twrTask.mentorExemplar,
  };
}

export const HOME_LANGUAGES: { code: HomeLanguage; label: string; native: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', label: 'English', native: 'English', dir: 'ltr' },
  { code: 'es', label: 'Spanish', native: 'Español', dir: 'ltr' },
  { code: 'fr', label: 'French', native: 'Français', dir: 'ltr' },
  { code: 'ht', label: 'Haitian Creole', native: 'Kreyòl Ayisyen', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', native: 'العربية', dir: 'rtl' },
];

export const WIDA_DISCLAIMER =
  'Practice indicators track mission completion and formative language growth inside WorldQuest. They are not official WIDA or ACCESS for ELLs scores.';
