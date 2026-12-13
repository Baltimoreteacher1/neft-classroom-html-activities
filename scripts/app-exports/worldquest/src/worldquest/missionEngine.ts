import type {
  AcademicSubject,
  Continent,
  ExplorerProfile,
  GradeBand,
  GuideId,
  InterestTag,
  TwrStrategy,
  VocabItem,
  WidaKeyUse,
  WidaLevel,
  WorldQuestArtworkKey,
  WorldQuestMission,
} from './types';

export interface MissionBlueprint {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  continent: Continent;
  country: string;
  city: string;
  lat: number;
  lng: number;
  elevationMeters: number;
  routeTarget: {
    name: string;
    lat: number;
    lng: number;
    approxDistanceKm: number;
    travelNote: string;
  };
  gradeBand: GradeBand;
  recommendedWida: [WidaLevel, WidaLevel];
  widaKeyUse: WidaKeyUse;
  subjects: AcademicSubject[];
  interests: InterestTag[];
  guideId: GuideId;
  artworkKey: WorldQuestArtworkKey;
  badgeName: string;
  stampCode: string;
  estimatedMinutes?: number;
  briefing: string;
  k2AudioStory: string;
  speakerName: string;
  speakerTitle: string;
  audioScript: string;
  listenQ: { prompt: string; correct: string; wrong1: string; wrong2: string; explanation: string };
  sourceType: string;
  sourceTitle: string;
  excerpt: string;
  readQ: { prompt: string; correct: string; wrong1: string; wrong2: string; explanation: string };
  geoFocus: string;
  geoPrompt: string;
  geoHint: string;
  geoQ: { prompt: string; correct: string; wrong1: string; wrong2: string; explanation: string };
  dilemma: string;
  choices: [
    { id: string; label: string; consequence: string; evidenceGained: string; skillFocus: string },
    { id: string; label: string; consequence: string; evidenceGained: string; skillFocus: string },
  ];
  speakingScenario: string;
  speakingPrompt: string;
  targetTerms: string[];
  twrStrategy: TwrStrategy;
  twrStem: string;
  twrPrompt: string;
  twrExemplar: string;
  vocab: VocabItem[];
  familyEn: string;
  familyEs: string;
  familyFr: string;
  familyHt: string;
  familyAr: string;
}

export function buildMission(bp: MissionBlueprint): WorldQuestMission {
  return {
    id: bp.id,
    code: bp.code,
    title: bp.title,
    subtitle: bp.subtitle,
    continent: bp.continent,
    country: bp.country,
    city: bp.city,
    coordinates: { lat: bp.lat, lng: bp.lng },
    elevationMeters: bp.elevationMeters,
    routeTarget: bp.routeTarget,
    gradeBand: bp.gradeBand,
    recommendedWida: bp.recommendedWida,
    widaKeyUse: bp.widaKeyUse,
    subjects: bp.subjects,
    interests: bp.interests,
    guideId: bp.guideId,
    artworkKey: bp.artworkKey,
    badgeName: bp.badgeName,
    stampCode: bp.stampCode,
    estimatedMinutes: bp.estimatedMinutes ?? 12,
    status: 'complete',
    briefing: bp.briefing,
    k2AudioStory: bp.k2AudioStory,
    listeningClue: {
      speakerName: bp.speakerName,
      speakerTitle: bp.speakerTitle,
      audioScript: bp.audioScript,
      question: {
        prompt: bp.listenQ.prompt,
        options: [
          { id: 'a', text: bp.listenQ.correct, isCorrect: true, explanation: bp.listenQ.explanation },
          { id: 'b', text: bp.listenQ.wrong1, isCorrect: false, explanation: `Re-listen carefully: ${bp.listenQ.explanation}` },
          { id: 'c', text: bp.listenQ.wrong2, isCorrect: false, explanation: `Check the witness testimony again: ${bp.listenQ.explanation}` },
        ],
      },
    },
    readingSource: {
      sourceType: bp.sourceType,
      sourceTitle: bp.sourceTitle,
      excerpt: bp.excerpt,
      question: {
        prompt: bp.readQ.prompt,
        options: [
          { id: 'a', text: bp.readQ.wrong1, isCorrect: false, explanation: `Look back at the source text: ${bp.readQ.explanation}` },
          { id: 'b', text: bp.readQ.correct, isCorrect: true, explanation: bp.readQ.explanation },
          { id: 'c', text: bp.readQ.wrong2, isCorrect: false, explanation: `Compare the evidence carefully: ${bp.readQ.explanation}` },
        ],
      },
    },
    geoMathChallenge: {
      focus: bp.geoFocus,
      prompt: bp.geoPrompt,
      hint: bp.geoHint,
      question: {
        prompt: bp.geoQ.prompt,
        options: [
          { id: 'a', text: bp.geoQ.wrong1, isCorrect: false, explanation: `Verify the map numbers: ${bp.geoQ.explanation}` },
          { id: 'b', text: bp.geoQ.wrong2, isCorrect: false, explanation: `Check your scale or units: ${bp.geoQ.explanation}` },
          { id: 'c', text: bp.geoQ.correct, isCorrect: true, explanation: bp.geoQ.explanation },
        ],
      },
    },
    branchingDecision: {
      dilemma: bp.dilemma,
      choices: bp.choices,
    },
    speakingTask: {
      scenario: bp.speakingScenario,
      prompt: bp.speakingPrompt,
      targetTerms: bp.targetTerms,
    },
    twrTask: {
      strategy: bp.twrStrategy,
      stem: bp.twrStem,
      prompt: bp.twrPrompt,
      mentorExemplar: bp.twrExemplar,
    },
    vocab: bp.vocab,
    familyExtension: {
      en: bp.familyEn,
      es: bp.familyEs,
      fr: bp.familyFr,
      ht: bp.familyHt,
      ar: bp.familyAr,
    },
  };
}

export function calculateDistanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}

export interface RecommendedMission {
  mission: WorldQuestMission;
  score: number;
  reasons: string[];
}

export function recommendMissions(
  missions: WorldQuestMission[],
  profile: ExplorerProfile,
  completedIds: string[]
): RecommendedMission[] {
  const completedSet = new Set(completedIds);

  return missions
    .map((mission) => {
      let score = 0;
      const reasons: string[] = [];

      if (mission.gradeBand === profile.gradeBand) {
        score += 40;
        reasons.push(`Designed for ${profile.gradeBand}`);
      }

      const matchingInterests = mission.interests.filter((tag) => profile.interests.includes(tag));
      if (matchingInterests.length > 0) {
        score += matchingInterests.length * 25;
        reasons.push(`Matches ${matchingInterests[0]}`);
      }

      if (
        profile.widaLevel >= mission.recommendedWida[0] &&
        profile.widaLevel <= mission.recommendedWida[1]
      ) {
        score += 18;
        reasons.push(`WIDA L${profile.widaLevel} ready`);
      }

      if (mission.guideId === profile.favoriteGuide) {
        score += 10;
      }

      if (completedSet.has(mission.id)) {
        score -= 35;
      } else {
        score += 8;
      }

      return { mission, score, reasons };
    })
    .sort((a, b) => b.score - a.score);
}

export interface CustomMissionInput {
  title: string;
  city: string;
  country: string;
  continent: Continent;
  lat: number;
  lng: number;
  gradeBand: GradeBand;
  widaKeyUse: WidaKeyUse;
  subject: AcademicSubject;
  interest: InterestTag;
  guideId: GuideId;
  twrStrategy: TwrStrategy;
  briefing: string;
  audioScript: string;
  sourceExcerpt: string;
  twrStem: string;
  vocabWord: string;
  vocabDefinition: string;
}

export function createCustomTeacherMission(input: CustomMissionInput): WorldQuestMission {
  const safeId = `custom-${Date.now().toString(36)}`;
  const code = `WQ-C${Math.floor(10 + Math.random() * 89)}`;
  const mission = buildMission({
    id: safeId,
    code,
    title: input.title.trim() || 'Custom Field Investigation',
    subtitle: `Teacher-authored expedition in ${input.city}, ${input.country}`,
    continent: input.continent,
    country: input.country.trim() || 'Global',
    city: input.city.trim() || 'Field Site',
    lat: Number.isFinite(input.lat) ? input.lat : 39.286,
    lng: Number.isFinite(input.lng) ? input.lng : -76.612,
    elevationMeters: 45,
    routeTarget: {
      name: `${input.city} Central Field Station`,
      lat: (Number.isFinite(input.lat) ? input.lat : 39.286) + 0.08,
      lng: (Number.isFinite(input.lng) ? input.lng : -76.612) + 0.09,
      approxDistanceKm: 12,
      travelNote: 'Regional investigation corridor linking the primary landmark and field lab.',
    },
    gradeBand: input.gradeBand,
    recommendedWida: [1, 6],
    widaKeyUse: input.widaKeyUse,
    subjects: [input.subject, 'ELA'],
    interests: [input.interest],
    guideId: input.guideId,
    artworkKey: 'panoramaLandmarks',
    badgeName: `${input.city} Field Scholar`,
    stampCode: `${input.city.slice(0, 3).toUpperCase()}-CUST`,
    estimatedMinutes: 12,
    briefing: input.briefing.trim(),
    k2AudioStory: `Let us travel to ${input.city} in ${input.country}! Look closely at the map and listen for clues about ${input.title}.`,
    speakerName: 'Local Field Partner',
    speakerTitle: `Community Specialist · ${input.city}`,
    audioScript: input.audioScript.trim(),
    listenQ: {
      prompt: `What is the central clue shared by our field partner in ${input.city}?`,
      correct: 'Evidence gathered from local observations directly supports the investigation.',
      wrong1: 'No local observations were recorded during the mission.',
      wrong2: 'The clue only applies to another continent.',
      explanation: 'Careful listening captures exact field observations from local specialists.',
    },
    sourceType: 'Teacher Field Dossier',
    sourceTitle: `${input.city} Primary Evidence Brief`,
    excerpt: input.sourceExcerpt.trim(),
    readQ: {
      prompt: `Which statement best aligns with the ${input.city} dossier?`,
      correct: 'Combining geographical location with textual evidence strengthens our conclusion.',
      wrong1: 'The dossier advises ignoring map coordinates.',
      wrong2: 'The evidence contradicts every witness report.',
      explanation: 'Strong investigators corroborate reading sources with geographical facts.',
    },
    geoFocus: 'Coordinates & Distance Estimation',
    geoPrompt: `Examine the coordinates (${input.lat.toFixed(2)}, ${input.lng.toFixed(2)}) and the 12 km corridor to ${input.city} Central Field Station.`,
    geoHint: 'Multiply speed by travel time or compare latitude and longitude shifts.',
    geoQ: {
      prompt: 'If a research shuttle travels 12 km at 24 km/h along the corridor, how long does the trip take?',
      correct: '30 minutes (0.5 hours)',
      wrong1: '2 hours',
      wrong2: '10 minutes',
      explanation: '12 km ÷ 24 km/h = 0.5 hours, which equals 30 minutes.',
    },
    dilemma: `Your team has gathered initial clues in ${input.city}. Which verification step should you prioritize?`,
    choices: [
      {
        id: 'verify-local',
        label: 'Interview community witnesses to corroborate the dossier',
        consequence: 'Community interviews add authentic local context and strengthen your field report.',
        evidenceGained: `Corroborated Witness Transcript (${input.city})`,
        skillFocus: 'Oral Corroboration',
      },
      {
        id: 'verify-geo',
        label: 'Cross-check satellite terrain and elevation data first',
        consequence: 'Geospatial verification confirms exact environmental conditions around the site.',
        evidenceGained: `Geospatial Verification Chart (${input.city})`,
        skillFocus: 'Spatial Verification',
      },
    ],
    speakingScenario: `Report your initial findings from ${input.city} to your mentor and classmates.`,
    speakingPrompt: `Explain one key clue you uncovered in ${input.city} and how ${input.vocabWord || 'evidence'} connects to your conclusion.`,
    targetTerms: [input.vocabWord.trim() || 'evidence', input.city, 'corroborate'],
    twrStrategy: input.twrStrategy,
    twrStem: input.twrStem.trim() || `Investigators in ${input.city} documented new evidence`,
    twrPrompt: `Apply ${input.twrStrategy} to synthesize your findings from ${input.city}, ${input.country}.`,
    twrExemplar: `Investigators in ${input.city} documented new evidence because local witnesses shared field logs, but they verified the coordinates on the map, so their final report remained accurate.`,
    vocab: [
      {
        word: input.vocabWord.trim() || 'evidence',
        definition: input.vocabDefinition.trim() || 'Observable facts or records that support an explanation or claim.',
        es: 'evidencia',
        fr: 'preuve',
        ar: 'دليل',
        example: `Every explorer in ${input.city} checks the ${input.vocabWord.trim() || 'evidence'} before reporting.`,
      },
    ],
    familyEn: `Ask your child to show you ${input.city}, ${input.country} on a map and share one clue they discovered today.`,
    familyEs: `Pida a su hijo/a que le muestre ${input.city}, ${input.country} en un mapa y comparta una pista que descubrió hoy.`,
    familyFr: `Demandez à votre enfant de vous montrer ${input.city}, ${input.country} sur une carte et de partager un indice découvert.`,
    familyHt: `Mande pitit ou pou li montre ou ${input.city}, ${input.country} sou yon kat epi pataje yon endis li jwenn jodi a.`,
    familyAr: `اطلب من طفلك أن يريك ${input.city} في ${input.country} على الخريطة ويشارك دليلاً اكتشفه اليوم.`,
  });

  mission.status = 'custom';
  return mission;
}
