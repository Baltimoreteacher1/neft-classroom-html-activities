export type GradeBand = 'K-2' | '3-5' | '6-8' | '9-12';
export type WidaLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type WidaKeyUse = 'Narrate' | 'Inform' | 'Explain' | 'Argue';
export type Continent =
  | 'North America'
  | 'South America'
  | 'Europe'
  | 'Africa'
  | 'Asia'
  | 'Oceania'
  | 'Antarctica';

export type AcademicSubject = 'Science' | 'Mathematics' | 'Social Studies' | 'ELA';

export type InterestTag =
  | 'Sports & Soccer'
  | 'Animals & Wildlife'
  | 'Space & Astronomy'
  | 'Food & Cooking'
  | 'History & Archaeology'
  | 'Art & Music'
  | 'Technology & Engineering'
  | 'Nature & Environmental Science'
  | 'Transportation'
  | 'Architecture'
  | 'Mysteries & Detective Stories'
  | 'Global Cultures'
  | 'Mathematics & Puzzles'
  | 'Entrepreneurship & Economics';

export type TwrStrategy =
  | 'Because / But / So'
  | 'Sentence Expansion'
  | 'Appositives & Combining'
  | 'Single-Paragraph Outline';

export type GuideId = 'maya' | 'kenji' | 'nadia';
export type WorldQuestArtworkKey =
  | 'heroExpedition'
  | 'panoramaLandmarks'
  | 'panoramaEcosystems'
  | 'harborClues'
  | 'lightAndMotion'
  | 'greenhouseSyntax'
  | 'familyTalkTable';

export type HomeLanguage = 'en' | 'es' | 'fr' | 'ht' | 'ar';

export interface GuideCharacter {
  id: GuideId;
  name: string;
  role: string;
  specialty: string;
  languages: string[];
  portraitAsset: 'guideMaya' | 'guideKenji' | 'guideNadia';
  catchphrase: string;
  bio: string;
}

export interface VocabItem {
  word: string;
  definition: string;
  es: string;
  fr: string;
  ar: string;
  example: string;
}

export interface MissionChoice {
  id: string;
  label: string;
  consequence: string;
  evidenceGained: string;
  skillFocus: string;
}

export interface MissionQuestion {
  prompt: string;
  options: {
    id: string;
    text: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export interface WorldQuestMission {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  continent: Continent;
  country: string;
  city: string;
  coordinates: { lat: number; lng: number };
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
  estimatedMinutes: number;
  status: 'complete' | 'custom';
  briefing: string;
  k2AudioStory: string;
  listeningClue: {
    speakerName: string;
    speakerTitle: string;
    audioScript: string;
    question: MissionQuestion;
  };
  readingSource: {
    sourceType: string;
    sourceTitle: string;
    excerpt: string;
    question: MissionQuestion;
  };
  geoMathChallenge: {
    focus: string;
    prompt: string;
    hint: string;
    question: MissionQuestion;
  };
  branchingDecision: {
    dilemma: string;
    choices: MissionChoice[];
  };
  speakingTask: {
    scenario: string;
    prompt: string;
    targetTerms: string[];
  };
  twrTask: {
    strategy: TwrStrategy;
    stem: string;
    prompt: string;
    mentorExemplar: string;
  };
  vocab: VocabItem[];
  familyExtension: {
    en: string;
    es: string;
    fr: string;
    ht: string;
    ar: string;
  };
}

export interface JournalEntry {
  id: string;
  missionId: string;
  missionTitle: string;
  city: string;
  country: string;
  decisionChosen: string;
  evidenceCollected: string;
  twrStrategy: TwrStrategy;
  writingDraft: string;
  speakingCompleted: boolean;
  domainsCompleted: ('Listening' | 'Reading' | 'Geography' | 'Speaking' | 'Writing')[];
  completedAt: string;
}

export interface ExplorerProfile {
  codename: string;
  avatarColor: string;
  favoriteGuide: GuideId;
  gradeBand: GradeBand;
  widaLevel: WidaLevel;
  autoFadeScaffolds: boolean;
  homeLanguage: HomeLanguage;
  interests: InterestTag[];
  highContrast: boolean;
  reducedMotion: boolean;
  lightweightMapMode: boolean;
  ambientAudioEnabled: boolean;
  onboardingComplete: boolean;
}

export interface TeacherAssignment {
  id: string;
  missionId: string;
  classLabel: string;
  targetGradeBand: GradeBand;
  targetWidaLevel: WidaLevel;
  customScaffoldNote: string;
  createdAt: string;
}

export interface WorldQuestStoreState {
  profile: ExplorerProfile;
  completedMissionIds: string[];
  collectedStamps: string[];
  collectedEvidence: string[];
  unlockedBadges: string[];
  journalEntries: JournalEntry[];
  customMissions: WorldQuestMission[];
  teacherAssignments: TeacherAssignment[];
  domainCounts: {
    listening: number;
    speaking: number;
    reading: number;
    writing: number;
    geography: number;
  };
  familyMissionsCompleted: number;
}
