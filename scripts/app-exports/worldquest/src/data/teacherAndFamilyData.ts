import type { GradeBand } from './museumAndTwrData';

/* ============================================================================
   1. CONTENT-TEACHER ESOL INTEGRATION STUDIO (CURRICULUM & LANGUAGE BRIDGE)
============================================================================ */
export type ContentSubject = 'ELA · Wit & Wisdom' | 'Math · Reveal Math' | 'Science · IQWST' | 'Social Studies · C3';
export type WidaKeyUse = 'Narrate' | 'Inform' | 'Explain' | 'Argue';
export type EldLevel = 'Levels 1–2 (Entering / Emerging)' | 'Level 3 (Developing)' | 'Levels 4–5 (Expanding / Bridging)';

export const CONTENT_SUBJECTS: ContentSubject[] = [
  'ELA · Wit & Wisdom',
  'Math · Reveal Math',
  'Science · IQWST',
  'Social Studies · C3',
];

export const WIDA_KEY_USES: WidaKeyUse[] = ['Narrate', 'Inform', 'Explain', 'Argue'];

export const ELD_LEVELS: EldLevel[] = [
  'Levels 1–2 (Entering / Emerging)',
  'Level 3 (Developing)',
  'Levels 4–5 (Expanding / Bridging)',
];

export interface CognateRow {
  english: string;
  spanish: string;
  french: string;
  creole: string;
  arabic: string;
  studentFriendlyMeaning: string;
}

export interface CoTeachingRoutine {
  name: string;
  duration: string;
  purpose: string;
  steps: string[];
}

export interface BridgeBlueprint {
  unitFocus: string;
  contentObjective: string;
  languageObjectives: Record<WidaKeyUse, string>;
  tier12Scaffold: { label: string; frames: string[]; visualMove: string };
  tier3Scaffold: { label: string; frames: string[]; visualMove: string };
  tier45Scaffold: { label: string; frames: string[]; visualMove: string };
  twrIntegrationMove: string;
  cognates: CognateRow[];
  routine: CoTeachingRoutine;
}

export const CURRICULUM_BRIDGES: Record<ContentSubject, BridgeBlueprint> = {
  'ELA · Wit & Wisdom': {
    unitFocus: 'Analyzing Character Perspective, Figurative Imagery & Textual Evidence',
    contentObjective:
      'Students will analyze how an author’s word choices and key events shape a character’s changing perspective using two pieces of textual evidence.',
    languageObjectives: {
      Narrate: 'Orally and in writing, recount a pivotal turning point using temporal transitions (initially, suddenly, eventually) and precise emotion verbs.',
      Inform: 'Summarize key character traits by pairing direct text quotes with an appositive phrase naming the character’s role.',
      Explain: 'Explain how a specific scene shifts a character’s viewpoint using causal conjunctions (because, as a result, therefore).',
      Argue: 'Defend an interpretation of a character’s choice using counter-evidence starters (Although some readers notice..., the text reveals...).',
    },
    tier12Scaffold: {
      label: 'Entering & Emerging Support',
      frames: [
        'At first, [character] feels ___ because ___.',
        'On page ___, the picture/text shows ___.',
        'Later, [character] changes to ___ .',
      ],
      visualMove: 'Pair annotated storyboard frames with a bilingual emotion word wall before writing.',
    },
    tier3Scaffold: {
      label: 'Developing Support',
      frames: [
        'When [event] occurs, [character] begins to realize ___ because ___.',
        'The author’s phrase "___" suggests that ___.',
      ],
      visualMove: 'Use a two-column Quote / Inference T-chart with a partner oral rehearsal (QSSSA).',
    },
    tier45Scaffold: {
      label: 'Expanding & Bridging Support',
      frames: [
        'Although [character] initially believes ___, the confrontation in Chapter ___ compels them to reconsider ___.',
        'Through the recurring motif of ___, the author underscores ___.',
      ],
      visualMove: 'Move students directly into a TWR Single-Paragraph Outline (SPO) with peer Stronger & Clearer revision.',
    },
    twrIntegrationMove:
      'Because / But / So Exit Check: Give all students the same character stem and require evidence-grounded clauses for cause, contrast, and consequence.',
    cognates: [
      { english: 'perspective', spanish: 'perspectiva', french: 'perspective', creole: 'pèspektiv', arabic: 'منظور (manẓūr)', studentFriendlyMeaning: 'The way a character sees and interprets events.' },
      { english: 'evidence', spanish: 'evidencia', french: 'évidence / preuve', creole: 'prèv', arabic: 'دليل (dalīl)', studentFriendlyMeaning: 'Exact words or details from the text that prove an idea.' },
      { english: 'conflict', spanish: 'conflicto', french: 'conflit', creole: 'konfli', arabic: 'صراع (ṣirāʿ)', studentFriendlyMeaning: 'The central struggle or problem driving the story.' },
      { english: 'transform', spanish: 'transformar', french: 'transformer', creole: 'transfòme', arabic: 'يتحوّل (yataḥawwal)', studentFriendlyMeaning: 'To change deeply in thinking or action over time.' },
    ],
    routine: {
      name: 'Stronger & Clearer Each Time',
      duration: '8 min',
      purpose: 'Builds oral fluency and academic precision before students write independently.',
      steps: [
        'Students draft 2 quick bullet ideas or sketch a character shift in 90 seconds.',
        'Partner Round 1 (90s): Share aloud without reading word-for-word; borrow one strong word from your partner.',
        'Partner Round 2 (90s): Retell the idea to a new partner, adding one quote and a causal connector (because / although).',
        'Write: Return to seats and compose the upgraded TWR sentence immediately while oral language is fresh.',
      ],
    },
  },
  'Math · Reveal Math': {
    unitFocus: 'Justifying Equivalence, Proportional Reasoning & Multi-Step Problem Solving',
    contentObjective:
      'Students will compare mathematical representations (visual models, equations, and tables) and justify why a strategy produces an equivalent result.',
    languageObjectives: {
      Narrate: 'Recount the sequence of mathematical steps taken to solve a word problem using ordinal transitions (First, Next, After regrouping, Finally).',
      Inform: 'Describe the relationship between numerator, denominator, or ratio quantities using precise comparative phrases (twice as large, equivalent to).',
      Explain: 'Explain why two strategies yield the same solution using conditional and causal language (Whenever we partition..., the value stays equal because...).',
      Argue: 'Critique a flawed mathematical claim respectfully using evidence from a tape diagram or number line (I notice..., however...).',
    },
    tier12Scaffold: {
      label: 'Entering & Emerging Support',
      frames: [
        'First, I split the whole into ___ equal parts.',
        '___ and ___ are equal because they cover the same space.',
        'My model shows ___.',
      ],
      visualMove: 'Color-code the numerator and denominator directly onto fraction bars and label quantities with icons.',
    },
    tier3Scaffold: {
      label: 'Developing Support',
      frames: [
        'I noticed that multiplying both ___ and ___ by ___ keeps the value equivalent.',
        'My strategy is similar to [Partner]’s because ___, but different because ___.',
      ],
      visualMove: 'Provide a dual-representation mat (Visual Model on left, Mathematical Explanation on right).',
    },
    tier45Scaffold: {
      label: 'Expanding & Bridging Support',
      frames: [
        'Although the two equations appear different, they are mathematically equivalent because ___.',
        'To verify reasonableness, I estimated ___ before calculating ___.',
      ],
      visualMove: 'Facilitate a "Convince a Skeptic" critique where students rebut a common procedural misconception in writing.',
    },
    twrIntegrationMove:
      'Math Sentence Expansion: Start with a 3-word kernel ("The area doubled.") and expand with What/How/Why to surface deep conceptual reasoning.',
    cognates: [
      { english: 'equivalent', spanish: 'equivalente', french: 'équivalent', creole: 'ekivalan', arabic: 'متكافئ (mutakāfiʾ)', studentFriendlyMeaning: 'Having the exact same value even when written differently.' },
      { english: 'fraction', spanish: 'fracción', french: 'fraction', creole: 'fraksyon', arabic: 'كسر (kasr)', studentFriendlyMeaning: 'A number naming equal parts of a whole or set.' },
      { english: 'estimate', spanish: 'estimar', french: 'estimer', creole: 'estime', arabic: 'يُقدّر (yuqaddir)', studentFriendlyMeaning: 'To find a close, reasonable value before exact calculation.' },
      { english: 'perimeter', spanish: 'perímetro', french: 'périmètre', creole: 'perimèt', arabic: 'محيط (muḥīṭ)', studentFriendlyMeaning: 'The total distance measured around the outside edge.' },
    ],
    routine: {
      name: 'Three Reads Protocol (Math Language Routine 6)',
      duration: '7 min',
      purpose: 'Decouples reading comprehension from calculation so multilingual learners focus on story structure first.',
      steps: [
        'Read 1 (Context only, numbers hidden): Ask "What is this situation about?" Accept home-language connections.',
        'Read 2 (Reveal numbers): Ask "What quantities are we counting or measuring, and what are their units?"',
        'Read 3 (Reveal question): Ask "What mathematical question must we answer, and what model fits?"',
        'Partner Talk: Share one sentence frame before picking up pencils to compute.',
      ],
    },
  },
  'Science · IQWST': {
    unitFocus: 'Modeling Systems, Energy Transfer & Claim–Evidence–Reasoning (CER)',
    contentObjective:
      'Students will construct a Claim–Evidence–Reasoning explanation describing how matter or energy moves through a natural system.',
    languageObjectives: {
      Narrate: 'Trace the step-by-step path of a water droplet or energy pulse through a system using sequential adverbs.',
      Inform: 'Classify observable properties of organisms or materials using precise domain nouns and defining appositives.',
      Explain: 'Explain cause-and-effect mechanisms inside an ecosystem or physical model using passive and causal structures (is absorbed by, consequently).',
      Argue: 'Construct an evidence-backed scientific claim linking lab data tables to a core scientific principle.',
    },
    tier12Scaffold: {
      label: 'Entering & Emerging Support',
      frames: [
        'I observed ___ change into ___.',
        'My data shows ___.',
        'This happens because ___.',
      ],
      visualMove: 'Label a visual diagram with directional arrows (→) and physical realia before writing the CER.',
    },
    tier3Scaffold: {
      label: 'Developing Support',
      frames: [
        'Based on our investigation, I claim that ___ because our table recorded ___.',
        'This evidence supports my claim since ___.',
      ],
      visualMove: 'Color-code Claim (Blue), Evidence (Green), and Reasoning (Amber) on an anchor chart.',
    },
    tier45Scaffold: {
      label: 'Expanding & Bridging Support',
      frames: [
        'Quantitative data from Trial ___ demonstrates that ___; therefore, we can infer that ___.',
        'While an initial hypothesis might suggest ___, controlled measurements confirm ___.',
      ],
      visualMove: 'Pair TWR subordinating conjunctions (Whereas, Since, Consequently) with lab graph interpretation.',
    },
    twrIntegrationMove:
      'Appositive Science Definitions: Have students embed Tier 3 definitions directly inside explanations ("Transpiration, the release of water vapor through leaves, cools the plant.").',
    cognates: [
      { english: 'ecosystem', spanish: 'ecosistema', french: 'écosystème', creole: 'ekosistèm', arabic: 'نظام بيئي (niẓām bīʾī)', studentFriendlyMeaning: 'A community of living organisms interacting with their environment.' },
      { english: 'evaporation', spanish: 'evaporación', french: 'évaporation', creole: 'evaporasyon', arabic: 'تبخّر (tabakhkhur)', studentFriendlyMeaning: 'Liquid water warming and changing into invisible water vapor.' },
      { english: 'hypothesis', spanish: 'hipótesis', french: 'hypothèse', creole: 'ipotèz', arabic: 'فرضية (faraḍiyya)', studentFriendlyMeaning: 'A testable scientific prediction grounded in prior knowledge.' },
      { english: 'absorb', spanish: 'absorber', french: 'absorber', creole: 'absòbe', arabic: 'يمتصّ (yamtaṣṣ)', studentFriendlyMeaning: 'To take in liquid, heat, or light energy.' },
    ],
    routine: {
      name: 'QSSSA Structured Science Discourse',
      duration: '6 min',
      purpose: 'Guarantees 100% equitable oral academic participation before writing lab conclusions.',
      steps: [
        'Question: Post one open conceptual question ("Why did the condensation appear on the outside of the cup?").',
        'Signal: Students place a hand on the desk or stand silently once they have rehearsed an answer.',
        'Stem: Display the exact sentence stem visibly ("Condensation formed on the glass because...").',
        'Share & Assess: Pairs share simultaneously; teacher calls randomly on 2–3 students to synthesize for the class.',
      ],
    },
  },
  'Social Studies · C3': {
    unitFocus: 'Primary Source Sourcing, Civic Inquiry & Historical Cause-and-Effect',
    contentObjective:
      'Students will corroborate two historical or civic sources to evaluate how geography, migration, or civic action shaped a community.',
    languageObjectives: {
      Narrate: 'Chronicle a historical journey or civic movement using time anchors (During the 1840s, Following the treaty) and vivid action verbs.',
      Inform: 'Compare two primary sources by naming each author’s origin, purpose, and audience.',
      Explain: 'Explain multiple causes behind a historical turning point using cause-and-effect transitions (driven by, consequently, led to).',
      Argue: 'Write a civic argument citing primary source evidence and addressing an alternative viewpoint fairly.',
    },
    tier12Scaffold: {
      label: 'Entering & Emerging Support',
      frames: [
        'Source A is a [map / letter / photo] from [year].',
        'It shows ___ in the community.',
        'People moved/acted because ___.',
      ],
      visualMove: 'Project zoomed-in quadrants of the primary source image (See–Think–Wonder) before reading archival text.',
    },
    tier3Scaffold: {
      label: 'Developing Support',
      frames: [
        'According to [Author], ___ occurred because ___.',
        'Source A agrees with Source B about ___, but differs on ___.',
      ],
      visualMove: 'Provide an annotated glossary strip beside archival vocabulary and a two-source Venn organizer.',
    },
    tier45Scaffold: {
      label: 'Expanding & Bridging Support',
      frames: [
        'Considering [Author]’s role as ___, this source highlights ___ while omitting ___.',
        'Although economic factors accelerated ___, grassroots civic advocacy ultimately ensured ___.',
      ],
      visualMove: 'Guide students from Source Corroboration notes into a TWR Single-Paragraph Outline (SPO) with counter-claim.',
    },
    twrIntegrationMove:
      'TWR Subordinating Openers: Require historical responses to open with "Although," "Since," or "Before" to build nuanced chronological and causal thinking.',
    cognates: [
      { english: 'migration', spanish: 'migración', french: 'migration', creole: 'migrasyon', arabic: 'هجرة (hijra)', studentFriendlyMeaning: 'The movement of people from one region to another to build a new home.' },
      { english: 'constitution', spanish: 'constitución', french: 'constitution', creole: 'konstitisyon', arabic: 'دستور (dustūr)', studentFriendlyMeaning: 'The foundational set of laws and rights guiding a nation.' },
      { english: 'commerce', spanish: 'comercio', french: 'commerce', creole: 'komès', arabic: 'تجارة (tijāra)', studentFriendlyMeaning: 'The organized buying, selling, and trading of goods.' },
      { english: 'community', spanish: 'comunidad', french: 'communauté', creole: 'kominote', arabic: 'مجتمع (mujtamaʿ)', studentFriendlyMeaning: 'A group of people living, working, and supporting one another.' },
    ],
    routine: {
      name: 'Dictogloss Primary-Source Bridge',
      duration: '10 min',
      purpose: 'Unites listening, academic syntax, and historical comprehension in one collaborative routine.',
      steps: [
        'Teacher reads a 3-sentence historical excerpt aloud at natural pace while students just listen.',
        'Second reading: Students jot key nouns, verbs, and dates only (no full sentences yet).',
        'Small-group reconstruction: Triads combine notes to rebuild the passage with accurate academic syntax.',
        'Compare & Notice: Display the original excerpt so students celebrate equivalent phrasing and notice strong connectors.',
      ],
    },
  },
};

/* ============================================================================
   2. FAMILY CORNER & TALK TABLE (5-LANGUAGE LOCALIZED EXPERIENCE)
============================================================================ */
export type FamilyLang = 'en' | 'es' | 'fr' | 'ht' | 'ar';

export interface FamilyLangOption {
  code: FamilyLang;
  label: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

export const FAMILY_LANGUAGES: FamilyLangOption[] = [
  { code: 'en', label: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'es', label: 'Spanish', nativeName: 'Español', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeName: 'Français', dir: 'ltr' },
  { code: 'ht', label: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
];

export interface FamilyUiStrings {
  headline: string;
  subhead: string;
  assetPromiseTitle: string;
  assetPromiseBody: string;
  talkTableTitle: string;
  talkTableSubtitle: string;
  spinButton: string;
  startTimer: string;
  pauseTimer: string;
  resetTimer: string;
  timerDone: string;
  followUpLabel: string;
  homeTipLabel: string;
  storyTitle: string;
  storySubtitle: string;
  childNameLabel: string;
  homeLangLabel: string;
  settingLabel: string;
  newWordsLabel: string;
  storyNoteLabel: string;
  saveStoryBtn: string;
  copyStoryBtn: string;
  copiedMsg: string;
  routinesHeading: string;
}

export const FAMILY_UI: Record<FamilyLang, FamilyUiStrings> = {
  en: {
    headline: 'Every Home Language Builds Academic Power',
    subhead: 'You do not need to speak English at home to grow a brilliant reader, writer, and thinker. Two minutes of warm conversation in your strongest language deepens curiosity and vocabulary for life.',
    assetPromiseTitle: 'Our Family Promise',
    assetPromiseBody: 'Ideas learned in Spanish, Arabic, French, Haitian Creole, or any home language transfer directly into English reading, science, and writing at school.',
    talkTableTitle: 'The 2-Minute Talk Table',
    talkTableSubtitle: 'Pick an everyday moment, spin for a fresh conversation card, and talk together for two joyful minutes.',
    spinButton: 'New Prompt',
    startTimer: 'Start 2-Min Talk',
    pauseTimer: 'Pause Timer',
    resetTimer: 'Reset',
    timerDone: 'Two minutes complete — wonderful conversation!',
    followUpLabel: 'Keep the curiosity going',
    homeTipLabel: 'Home-language tip',
    storyTitle: 'Home-to-School Language Story',
    storySubtitle: 'Celebrate a word, question, or story your child shared at home and send or print it for their teacher.',
    childNameLabel: 'Child’s First Name',
    homeLangLabel: 'Language Spoken Together',
    settingLabel: 'Where We Talked',
    newWordsLabel: 'Favorite Words or Ideas Shared',
    storyNoteLabel: 'What made us proud today',
    saveStoryBtn: 'Save Language Story',
    copyStoryBtn: 'Copy to Share',
    copiedMsg: 'Copied to clipboard!',
    routinesHeading: 'Zero-Stress 5-Minute Routines',
  },
  es: {
    headline: 'Cada idioma del hogar construye poder académico',
    subhead: 'No necesita hablar inglés en casa para formar a un gran lector y pensador. Dos minutos de conversación en su idioma fortalecen la curiosidad y el vocabulario para toda la vida.',
    assetPromiseTitle: 'Nuestra promesa familiar',
    assetPromiseBody: 'Las ideas que su hijo aprende en español se transfieren directamente a la lectura, las ciencias y la escritura en inglés en la escuela.',
    talkTableTitle: 'Mesa de Conversación de 2 Minutos',
    talkTableSubtitle: 'Elija un momento cotidiano, gire para obtener una nueva pregunta y conversen juntos durante dos minutos.',
    spinButton: 'Nueva pregunta',
    startTimer: 'Iniciar 2 minutos',
    pauseTimer: 'Pausar',
    resetTimer: 'Reiniciar',
    timerDone: '¡Dos minutos completos — excelente conversación!',
    followUpLabel: 'Para seguir conversando',
    homeTipLabel: 'Consejo para el hogar',
    storyTitle: 'Historia del Idioma: Casa y Escuela',
    storySubtitle: 'Celebre una palabra, pregunta o historia que su hijo compartió en casa y compártala con su maestro.',
    childNameLabel: 'Nombre del niño o niña',
    homeLangLabel: 'Idioma que hablamos juntos',
    settingLabel: 'Dónde conversamos',
    newWordsLabel: 'Palabras o ideas favoritas',
    storyNoteLabel: 'Lo que nos llenó de orgullo hoy',
    saveStoryBtn: 'Guardar historia',
    copyStoryBtn: 'Copiar para compartir',
    copiedMsg: '¡Copiado!',
    routinesHeading: 'Rutinas tranquilas de 5 minutos',
  },
  fr: {
    headline: 'Chaque langue familiale construit la réussite scolaire',
    subhead: 'Vous n’avez pas besoin de parler anglais à la maison pour encourager un lecteur curieux. Deux minutes de dialogue chaleureux dans votre langue enrichissent la pensée pour toujours.',
    assetPromiseTitle: 'Notre engagement familial',
    assetPromiseBody: 'Les concepts explorés en français à la maison renforcent directement la lecture, les sciences et l’écriture en anglais à l’école.',
    talkTableTitle: 'La Table de Parole (2 Minutes)',
    talkTableSubtitle: 'Choisissez un moment du quotidien, tirez une question et échangez ensemble pendant deux minutes.',
    spinButton: 'Nouvelle question',
    startTimer: 'Lancer 2 minutes',
    pauseTimer: 'Pause',
    resetTimer: 'Réinitialiser',
    timerDone: 'Deux minutes terminées — magnifique échange !',
    followUpLabel: 'Pour prolonger la discussion',
    homeTipLabel: 'Astuce langue familiale',
    storyTitle: 'Histoire de Langue Maison–École',
    storySubtitle: 'Partagez un mot ou une belle question posée par votre enfant à la maison avec son enseignant.',
    childNameLabel: 'Prénom de l’enfant',
    homeLangLabel: 'Langue parlée ensemble',
    settingLabel: 'Moment de la journée',
    newWordsLabel: 'Mots ou idées préférés',
    storyNoteLabel: 'Ce qui nous a rendus fiers aujourd’hui',
    saveStoryBtn: 'Enregistrer l’histoire',
    copyStoryBtn: 'Copier pour partager',
    copiedMsg: 'Copié !',
    routinesHeading: 'Routines simples de 5 minutes',
  },
  ht: {
    headline: 'Chak lang lakay bati fòs pou lekòl',
    subhead: 'Ou pa bezwen pale anglè lakay ou pou ede pitit ou vin yon gwo lektè. De minit bèl konvèsasyon nan pwòp lang ou fè sèvo ak vokabilè pitit ou grandi.',
    assetPromiseTitle: 'Pwomès nou pou fanmi yo',
    assetPromiseBody: 'Lide pitit ou aprann an Kreyòl lakay ou ede l konprann lekti, syans, ak ekriti an anglè pi vit lekòl la.',
    talkTableTitle: 'Tab Konvèsasyon 2 Minit',
    talkTableSubtitle: 'Chwazi yon moman chak jou, vire pou yon nouvo kesyon, epi pale ansanm pandan de minit.',
    spinButton: 'Nouvo kesyon',
    startTimer: 'Kòmanse 2 minit',
    pauseTimer: 'Poz',
    resetTimer: 'Rekòmanse',
    timerDone: 'De minit fini — bèl konvèsasyon anpil!',
    followUpLabel: 'Kontinye pale',
    homeTipLabel: 'Konsèy pou lakay',
    storyTitle: 'Istwa Lang Lakay ak Lekòl',
    storySubtitle: 'Selebre yon mo oswa yon kesyon pitit ou poze lakay ou epi pataje l ak pwofesè a.',
    childNameLabel: 'Non pitit la',
    homeLangLabel: 'Lang nou pale ansanm',
    settingLabel: 'Kote nou te pale',
    newWordsLabel: 'Mo oswa lide nou renmen',
    storyNoteLabel: 'Sa ki fè nou fyè jodi a',
    saveStoryBtn: 'Sove istwa a',
    copyStoryBtn: 'Kopye pou pataje',
    copiedMsg: 'Kopye!',
    routinesHeading: 'Ti woutin fasil 5 minit',
  },
  ar: {
    headline: 'كل لغة في المنزل تبني قوة أكاديمية',
    subhead: 'لا تحتاج إلى التحدث بالإنجليزية في المنزل لتنشئة قارئ ومفكر مبدع. دقيقتان من الحوار الدافئ بلغتكم الأم تعززان الفضول والمفردات مدى الحياة.',
    assetPromiseTitle: 'عهدنا مع العائلات',
    assetPromiseBody: 'الأفكار التي يتعلمها طفلك بالعربية في المنزل تنتقل مباشرة لتقوية القراءة والعلوم والكتابة بالإنجليزية في المدرسة.',
    talkTableTitle: 'مائدة الحوار لمدة دقيقتين',
    talkTableSubtitle: 'اختر لحظة يومية، واسحب سؤالاً جديداً، وتحدثوا معاً لمدة دقيقتين ممتعتين.',
    spinButton: 'سؤال جديد',
    startTimer: 'ابدأ الدقيقتين',
    pauseTimer: 'إيقاف مؤقت',
    resetTimer: 'إعادة ضبط',
    timerDone: 'اكتملت الدقيقتان — حوار رائع!',
    followUpLabel: 'لإطالة الفضول والحوار',
    homeTipLabel: 'نصيحة للغة المنزل',
    storyTitle: 'قصة اللغة بين البيت والمدرسة',
    storySubtitle: 'احتفل بكلمة أو سؤال مميز شاركه طفلك في المنزل وأرسله أو اطبعه للمعلم.',
    childNameLabel: 'اسم الطفل الأول',
    homeLangLabel: 'اللغة التي تحدثنا بها',
    settingLabel: 'أين تحدثنا؟',
    newWordsLabel: 'أجمل الكلمات أو الأفكار',
    storyNoteLabel: 'ما الذي أسعدنا اليوم؟',
    saveStoryBtn: 'حفظ القصة',
    copyStoryBtn: 'نسخ للمشاركة',
    copiedMsg: 'تم النسخ!',
    routinesHeading: 'عادات هادئة لمدة 5 دقائق',
  },
};

export type TalkSetting = 'dinner' | 'commute' | 'grocery' | 'bedtime' | 'walk';

export interface TalkPromptCard {
  id: string;
  setting: TalkSetting;
  settingLabels: Record<FamilyLang, string>;
  prompt: Record<FamilyLang, string>;
  followUps: Record<FamilyLang, string[]>;
  tip: Record<FamilyLang, string>;
}

export const TALK_SETTINGS: { id: TalkSetting; labels: Record<FamilyLang, string> }[] = [
  { id: 'dinner', labels: { en: 'Dinner Table', es: 'En la mesa', fr: 'À table', ht: 'Sou tab manje', ar: 'على المائدة' } },
  { id: 'commute', labels: { en: 'Car or Bus Ride', es: 'En el auto o bus', fr: 'En trajet', ht: 'Nan machin / bis', ar: 'في الطريق' } },
  { id: 'grocery', labels: { en: 'Grocery Store', es: 'En el mercado', fr: 'Au marché', ht: 'Nan mache', ar: 'في المتجر' } },
  { id: 'bedtime', labels: { en: 'Bedtime Story', es: 'Antes de dormir', fr: 'Avant de dormir', ht: 'Anvan dòmi', ar: 'قبل النوم' } },
  { id: 'walk', labels: { en: 'Walk Outside', es: 'Caminata afuera', fr: 'Promenade', ht: 'Ti mache deyò', ar: 'نزهة بالخارج' } },
];

export const TALK_PROMPTS: TalkPromptCard[] = [
  {
    id: 'tp-dinner-1',
    setting: 'dinner',
    settingLabels: { en: 'Dinner Table', es: 'En la mesa', fr: 'À table', ht: 'Sou tab manje', ar: 'على المائدة' },
    prompt: {
      en: 'If we could invite any character from a book or family story to eat this meal with us tonight, who would you pick and what would they taste first?',
      es: 'Si pudiéramos invitar a un personaje de un libro o una historia familiar a cenar hoy, ¿a quién elegirías y qué probaría primero?',
      fr: 'Si nous pouvions inviter un personnage d’histoire ou un ancêtre à partager ce repas ce soir, qui choisirais-tu et que goûterait-il en premier ?',
      ht: 'Si nou te ka envite yon pèsonaj nan yon liv oswa yon istwa fanmi vin manje avèk nou aswè a, kiyès ou t ap chwazi epi kisa l t ap goute anvan?',
      ar: 'لو استطعنا دعوة شخصية من قصة أو حكاية عائلية لتناول العشاء معنا الليلة، من ستختار وما أول طبق سيتذوقه؟',
    },
    followUps: {
      en: ['Why do you think they would enjoy that dish?', 'What question would you ask them?'],
      es: ['¿Por qué crees que le gustaría ese plato?', '¿Qué pregunta le harías?'],
      fr: ['Pourquoi aimerait-il ce plat selon toi ?', 'Quelle question lui poserais-tu ?'],
      ht: ['Poukisa ou panse li t ap renmen manje sa a?', 'Ki kesyon ou t ap poze l?'],
      ar: ['لماذا تظن أنه سيحب هذا الطبق؟', 'ما السؤال الذي ستطرحه عليه؟'],
    },
    tip: {
      en: 'Pause 5 seconds after asking—quiet thinking time helps children build longer, richer answers.',
      es: 'Espere 5 segundos después de preguntar; ese silencio ayuda a crear respuestas más largas y ricas.',
      fr: 'Attendez 5 secondes après votre question : ce calme aide l’enfant à construire des phrases riches.',
      ht: 'Tann 5 segonn apre ou poze kesyon an — ti silans sa a ede pitit la bati pi bèl fraz.',
      ar: 'انتظر 5 ثوانٍ بعد السؤال؛ لحظة التفكير الهادئة تساعد طفلك على صياغة إجابات أغنى.',
    },
  },
  {
    id: 'tp-dinner-2',
    setting: 'dinner',
    settingLabels: { en: 'Dinner Table', es: 'En la mesa', fr: 'À table', ht: 'Sou tab manje', ar: 'على المائدة' },
    prompt: {
      en: 'Tell me one moment from today that surprised you, and one moment that made you curious to learn more.',
      es: 'Cuéntame un momento de hoy que te sorprendió y otro momento que te dio curiosidad por aprender más.',
      fr: 'Raconte-moi un moment d’aujourd’hui qui t’a surpris et un moment qui t’a donné envie d’en savoir plus.',
      ht: 'Rakonte m yon moman jodi a ki te etone w, ak yon moman ki te ba w anvi aprann plis.',
      ar: 'أخبرني عن لحظة واحدة اليوم فاجأتك، ولحظة أخرى أثارت فضولك لتتعلم المزيد.',
    },
    followUps: {
      en: ['What happened right before that?', 'How could we investigate that question together?'],
      es: ['¿Qué pasó justo antes de eso?', '¿Cómo podríamos investigar esa pregunta juntos?'],
      fr: ['Que s’est-il passé juste avant ?', 'Comment pourrions-nous explorer cette question ensemble ?'],
      ht: ['Kisa ki te pase jis anvan sa?', 'Kijan nou ka chèche repons la ansanm?'],
      ar: ['ماذا حدث قبل ذلك مباشرة؟', 'كيف يمكننا البحث عن إجابة لهذا السؤال معاً؟'],
    },
    tip: {
      en: 'Share your own answer first—modeling "because" and "but" in your home language teaches complex grammar effortlessly.',
      es: 'Comparta su propia respuesta primero; usar "porque" y "pero" en casa enseña gramática compleja con naturalidad.',
      fr: 'Partagez d’abord votre propre réponse : utiliser « parce que » et « mais » enseigne naturellement la syntaxe.',
      ht: 'Pataje pwòp repons pa w anvan — lè w itilize "paske" ak "men", pitit la aprann konekte lide l.',
      ar: 'شارك إجابتك أولاً؛ استخدام روابط مثل «لأن» و«لكن» بلغتكم الأم ينمّي التفكير المنطقي تلقائياً.',
    },
  },
  {
    id: 'tp-commute-1',
    setting: 'commute',
    settingLabels: { en: 'Car or Bus Ride', es: 'En el auto o bus', fr: 'En trajet', ht: 'Nan machin / bis', ar: 'في الطريق' },
    prompt: {
      en: 'Look out the window and pick one building, bridge, or tree we pass. Imagine who built or planted it fifty years ago—what is its story?',
      es: 'Mira por la ventana y elige un edificio, puente o árbol. Imagina quién lo construyó o plantó hace cincuenta años: ¿cuál es su historia?',
      fr: 'Regarde par la fenêtre et choisis un bâtiment, un pont ou un arbre. Imagine qui l’a bâti ou planté il y a cinquante ans : quelle est son histoire ?',
      ht: 'Gade deyò fenèt la epi chwazi yon bilding, yon pon, oswa yon pyebwa. Imajine kiyès ki te bati oswa plante l 50 lane pase — ki istwa l?',
      ar: 'انظر من النافذة واختر مبنى أو جسراً أو شجرة نمر بها. تخيّل من بناها أو غرسها قبل خمسين عاماً — ما قصتها؟',
    },
    followUps: {
      en: ['What clues can we see from here?', 'How might this street look fifty years from now?'],
      es: ['¿Qué pistas podemos ver desde aquí?', '¿Cómo crees que se verá esta calle en cincuenta años?'],
      fr: ['Quels indices voyons-nous d’ici ?', 'À quoi ressemblera cette rue dans cinquante ans ?'],
      ht: ['Ki siy nou ka wè isit la?', 'Kijan lari sa a ka ye nan 50 lane ankò?'],
      ar: ['ما العلامات التي نراها من هنا؟', 'كيف قد يبدو هذا الشارع بعد خمسين عاماً؟'],
    },
    tip: {
      en: 'Storytelling from everyday sights strengthens the exact inference skills students use when reading complex texts.',
      es: 'Inventar historias sobre lo que vemos fortalece la inferencia que usan al leer textos complejos.',
      fr: 'Inventer des histoires à partir du paysage renforce l’inférence utile en lecture.',
      ht: 'Envante istwa sou sa nou wè nan lari a bati menm ladrès lekti pwofesè yo anseye lekòl la.',
      ar: 'نسج القصص من مشاهد الطريق يبني مهارة الاستنتاج نفسها التي يحتاجها الطالب في القراءة.',
    },
  },
  {
    id: 'tp-grocery-1',
    setting: 'grocery',
    settingLabels: { en: 'Grocery Store', es: 'En el mercado', fr: 'Au marché', ht: 'Nan mache', ar: 'في المتجر' },
    prompt: {
      en: 'Pick two fruits or vegetables in this aisle. Compare how they feel, smell, and grow—how are they alike, and how are they different?',
      es: 'Elige dos frutas o verduras en este pasillo. Compara cómo se sienten, huelen y crecen: ¿en qué se parecen y en qué se diferencian?',
      fr: 'Choisis deux fruits ou légumes dans ce rayon. Compare leur texture, leur odeur et leur origine : en quoi se ressemblent-ils et diffèrent-ils ?',
      ht: 'Chwazi de fwi oswa legim isit la. Konpare kijan yo santi, kijan yo ye, epi kijan yo pouse — kisa ki menm, kisa ki diferan?',
      ar: 'اختر نوعين من الفاكهة أو الخضار هنا. قارن بين ملمسهما ورائحتهما وكيف ينموان — ما وجه الشبه وما وجه الاختلاف؟',
    },
    followUps: {
      en: ['Which part of the plant are we eating (root, stem, leaf, or seed)?', 'What dish from our family uses this ingredient?'],
      es: ['¿Qué parte de la planta comemos (raíz, tallo, hoja o semilla)?', '¿Qué receta de nuestra familia usa este ingrediente?'],
      fr: ['Quelle partie de la plante mangeons-nous (racine, tige, feuille ou graine) ?', 'Quel plat de notre famille l’utilise ?'],
      ht: ['Ki pati nan plant la nou manje (rasin, tij, fèy, oswa grenn)?', 'Ki manje nan fanmi nou ki sèvi ak li?'],
      ar: ['أي جزء من النبات نأكل (الجذر أم الساق أم الورقة أم البذرة)؟', 'ما الطبق العائلي الذي يستخدم هذا المكوّن؟'],
    },
    tip: {
      en: 'Comparing and contrasting real objects builds the exact academic language used in science and math.',
      es: 'Comparar y contrastar objetos reales construye el lenguaje académico de ciencias y matemáticas.',
      fr: 'Comparer des objets réels développe le langage académique des sciences et des mathématiques.',
      ht: 'Konpare de bagay reyèl devlope menm vokabilè syans ak matematik pitit la bezwen.',
      ar: 'المقارنة بين أشياء حقيقية تبني اللغة الأكاديمية للعلوم والرياضيات بشكل طبيعي.',
    },
  },
  {
    id: 'tp-bedtime-1',
    setting: 'bedtime',
    settingLabels: { en: 'Bedtime Story', es: 'Antes de dormir', fr: 'Avant de dormir', ht: 'Anvan dòmi', ar: 'قبل النوم' },
    prompt: {
      en: 'Before we turn the page (or close our eyes), predict what the character should do next—and tell me why you chose that path.',
      es: 'Antes de pasar la página, predice qué debería hacer el personaje ahora y dime por qué elegiste ese camino.',
      fr: 'Avant de tourner la page, prédis ce que le personnage devrait faire ensuite et explique pourquoi.',
      ht: 'Anvan nou vire paj la, devine kisa pèsonaj la ta dwe fè apre sa — epi di m poukisa ou chwazi sa.',
      ar: 'قبل أن نقلب الصفحة، توقّع ماذا ينبغي للشخصية أن تفعل تالياً — وأخبرني لماذا اخترت هذا الحل.',
    },
    followUps: {
      en: ['What would happen if they made the opposite choice?', 'Does this remind you of anyone we know?'],
      es: ['¿Qué pasaría si tomara la decisión contraria?', '¿Te recuerda a alguien que conocemos?'],
      fr: ['Que se passerait-il s’il faisait le choix inverse ?', 'Cela te rappelle-t-il quelqu’un que nous connaissons ?'],
      ht: ['Kisa ki t ap rive si l te fè kontrè a?', 'Èske sa fè w sonje yon moun nou konnen?'],
      ar: ['ماذا سيحدث لو اختارت العكس؟', 'هل يذكّرك هذا بشخص نعرفه؟'],
    },
    tip: {
      en: 'Even wordless picture books or oral memories from your childhood build deep comprehension when you ask "Why?"',
      es: 'Incluso mirar ilustraciones o contar recuerdos de su niñez desarrolla comprensión profunda al preguntar "¿Por qué?".',
      fr: 'Même les albums sans texte ou vos souvenirs d’enfance enrichissent la compréhension grâce à la question « Pourquoi ? ».',
      ht: 'Menm gade imaj oswa rakonte istwa anfans ou fè konpreyansyon pitit la vin pi fò lè w mande « Poukisa ? ».',
      ar: 'حتى الكتب المصوّرة بلا كلمات أو حكايات طفولتك تنمّي الفهم العميق عندما تسأل «لماذا؟».',
    },
  },
  {
    id: 'tp-walk-1',
    setting: 'walk',
    settingLabels: { en: 'Walk Outside', es: 'Caminata afuera', fr: 'Promenade', ht: 'Ti mache deyò', ar: 'نزهة بالخارج' },
    prompt: {
      en: 'Let’s do a 2-minute Word Walk: spot three textures (smooth, rough, glistening) or three sounds around us and invent a vivid description for each.',
      es: 'Hagamos una caminata de palabras de 2 minutos: busca tres texturas (lisa, áspera, brillante) o tres sonidos y descríbelos con detalle.',
      fr: 'Faisons une promenade des mots de 2 minutes : repère trois textures (lisse, rugueux, brillant) ou trois sons et décris-les avec précision.',
      ht: 'Ann fè yon Ti Mache Mo 2 minit: jwenn twa teksti (lis, graj, klere) oswa twa son bò kote nou epi dekri chak grenn.',
      ar: 'لنقم بنزهة كلمات لمدة دقيقتين: ابحث عن ثلاثة ملامس (ناعم، خشن، لامع) أو ثلاثة أصوات حولنا وصف كل واحد بدقة.',
    },
    followUps: {
      en: ['What makes that sound louder or softer?', 'What word in our home language captures that feeling best?'],
      es: ['¿Qué hace que ese sonido sea más fuerte o más suave?', '¿Qué palabra en nuestro idioma expresa mejor esa sensación?'],
      fr: ['Qu’est-ce qui rend ce son plus fort ou plus doux ?', 'Quel mot de notre langue décrit le mieux cette sensation ?'],
      ht: ['Kisa ki fè son sa a pi fò oswa pi dous?', 'Ki mo nan lang nou an ki pi byen dekri santiman sa a?'],
      ar: ['ما الذي يجعل هذا الصوت أعلى أو أهدأ؟', 'ما الكلمة في لغتنا الأم التي تصف هذا الإحساس بدقة؟'],
    },
    tip: {
      en: 'Sensory vocabulary collected outdoors directly fuels descriptive writing in school.',
      es: 'El vocabulario sensorial recogido al aire libre alimenta directamente la escritura descriptiva en la escuela.',
      fr: 'Le vocabulaire sensoriel recueilli dehors nourrit directement l’écriture descriptive à l’école.',
      ht: 'Mo sansoryèl nou jwenn deyò a ede pitit la ekri pi bèl deskripsyon nan klas la.',
      ar: 'المفردات الحسية التي نجمعها في الهواء الطلق تغذّي الكتابة الوصفية في المدرسة مباشرة.',
    },
  },
];

export const FAMILY_MINI_ROUTINES = [
  {
    id: 'r1',
    duration: '3 min',
    title: 'The Bilingual Word Wall on the Fridge',
    description: 'Write one school science or story word on a sticky note alongside its home-language partner. Challenge everyone to use it once at dinner.',
  },
  {
    id: 'r2',
    duration: '5 min',
    title: 'Picture Walk Before Reading',
    description: 'Flip through illustrations first and narrate what you notice in your strongest language. Predicting builds background knowledge before decoding a single English word.',
  },
  {
    id: 'r3',
    duration: '2 min',
    title: 'Because / But / So Story Replay',
    description: 'After a favorite show or chapter, ask one quick question using "because," "but," or "so" in your home language to spark deeper reasoning.',
  },
];
