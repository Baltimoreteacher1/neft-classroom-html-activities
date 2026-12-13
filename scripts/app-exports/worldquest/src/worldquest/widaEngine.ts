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

export function getAdaptiveFrames(
  keyUse: WidaKeyUse,
  level: WidaLevel,
  strategy: TwrStrategy,
  city: string
): string[] {
  if (level <= 2) {
    switch (keyUse) {
      case 'Narrate':
        return [
          `First, in ${city}, I saw ___.`,
          `Next, we discovered ___ because ___.`,
        ];
      case 'Inform':
        return [
          `${city} is important because ___.`,
          `One key fact from our clue is ___.`,
        ];
      case 'Explain':
        return [
          `This happens in ${city} because ___.`,
          `As a result, ___.`,
        ];
      case 'Argue':
        return [
          `I recommend ___ because ___.`,
          `My evidence from ${city} shows ___.`,
        ];
    }
  }

  if (level <= 4) {
    const strategyCue =
      strategy === 'Appositives & Combining'
        ? `${city}, a remarkable center of ___, demonstrates ___ because ___.`
        : strategy === 'Because / But / So'
          ? `Although ___ creates a challenge in ${city}, ___ offers a solution so that ___.`
          : `Based on our field evidence from ${city}, ___ leads directly to ___.`;

    switch (keyUse) {
      case 'Narrate':
        return [
          `Upon arriving in ${city}, our expedition uncovered ___ while ___.`,
          strategyCue,
        ];
      case 'Inform':
        return [
          `Geographic and archival clues in ${city} reveal that ___.`,
          strategyCue,
        ];
      case 'Explain':
        return [
          `Because ___ interacts with ___ in ${city}, communities experience ___.`,
          strategyCue,
        ];
      case 'Argue':
        return [
          `Although some observers argue ___, the field evidence in ${city} proves that ___.`,
          strategyCue,
        ];
    }
  }

  // Levels 5–6: light high-craft transitions
  return [
    `Craft an independent ${keyUse.toLowerCase()} response integrating at least two domain terms and a complex clause (${strategy}).`,
    `Suggested precision transitions: Consequently · Nevertheless · Corroborating this evidence · Whereas`,
  ];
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
