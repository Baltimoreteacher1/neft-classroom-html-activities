export type GradeBand = 'K–1' | '2–3' | '4–5' | '6–8';

export const GRADE_BANDS: GradeBand[] = ['K–1', '2–3', '4–5', '6–8'];

/* ============================================================================
   1. LANGUAGE MUSEUM — LIGHT & MOTION FLASHLIGHT TOUR
============================================================================ */
export interface FlashlightHotspot {
  id: string;
  label: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  word: string;
  partOfSpeech: string;
  definition: string;
  cognates: { es: string; fr: string; ar: string };
  observationPrompt: string;
  sentenceFrame: string;
  mentorExample: string;
}

export const FLASHLIGHT_HOTSPOTS: FlashlightHotspot[] = [
  {
    id: 'lm-beacon',
    label: 'Stone Lighthouse Beacon',
    x: 26,
    y: 24,
    word: 'illuminate',
    partOfSpeech: 'verb',
    definition: 'To light up a dark space clearly so travelers or observers can see safely.',
    cognates: { es: 'iluminar', fr: 'illuminer', ar: 'يُضيء (yuḍīʾ)' },
    observationPrompt: 'How does the lighthouse beam change the mood of the twilight harbor?',
    sentenceFrame: 'High above the rocky cliff, the lighthouse beam illuminates ___ so that ___.',
    mentorExample: 'High above the rocky cliff, the lighthouse beam illuminates the dark swells so that returning crews can steer past the reef.',
  },
  {
    id: 'lm-lanterns',
    label: 'Cobblestone Pier Lanterns',
    x: 25,
    y: 58,
    word: 'reflection',
    partOfSpeech: 'noun',
    definition: 'An image or glow thrown back from a smooth or wet surface like water or stone.',
    cognates: { es: 'reflejo', fr: 'reflet', ar: 'انعكاس (inʿikās)' },
    observationPrompt: 'Notice the wet cobblestones beneath the street lamps. What color patterns repeat?',
    sentenceFrame: 'Along the wet pier, golden reflections shimmer across ___ because ___.',
    mentorExample: 'Along the wet pier, golden reflections shimmer across the dark stones because the tide has sprayed mist onto the quay.',
  },
  {
    id: 'lm-sails',
    label: 'Harbor Sailboats',
    x: 54,
    y: 55,
    word: 'navigate',
    partOfSpeech: 'verb',
    definition: 'To plan and guide the direction of a vessel carefully through water or wind.',
    cognates: { es: 'navegar', fr: 'naviguer', ar: 'يُبحر (yubḥir)' },
    observationPrompt: 'Look at the angle of both sails. Which direction is the evening wind pushing them?',
    sentenceFrame: 'As dusk settles over the bay, the twin sailboats navigate ___ while ___.',
    mentorExample: 'As dusk settles over the bay, the twin sailboats navigate the narrow channel while catching the last amber breeze.',
  },
  {
    id: 'lm-birds',
    label: 'Ascending Seabirds',
    x: 72,
    y: 27,
    word: 'ascend',
    partOfSpeech: 'verb',
    definition: 'To rise smoothly upward into the sky or toward a higher elevation.',
    cognates: { es: 'ascender', fr: 'ascendre', ar: 'يصعد (yaṣʿad)' },
    observationPrompt: 'Trace the curved path of the flock. How does their movement guide your eye?',
    sentenceFrame: 'In a sweeping arc, dozens of seabirds ascend toward ___ before ___.',
    mentorExample: 'In a sweeping arc, dozens of seabirds ascend toward the luminous clouds before roosting along the eastern cliffs.',
  },
  {
    id: 'lm-mooring',
    label: 'Harbor Pier & Ropes',
    x: 86,
    y: 74,
    word: 'converge',
    partOfSpeech: 'verb',
    definition: 'To come together from different paths to meet at one shared place.',
    cognates: { es: 'converger', fr: 'converger', ar: 'يلتقي (yaltaqī)' },
    observationPrompt: 'Who is gathering beside the coiled ropes and lanterns on the right pier?',
    sentenceFrame: 'Near the coiled mooring lines, neighbors converge on the dock in order to ___.',
    mentorExample: 'Near the coiled mooring lines, neighbors converge on the dock in order to greet the returning fishing crews before nightfall.',
  },
];

/* ============================================================================
   2. LANGUAGE MUSEUM — HARBOR CLUES READING & EVIDENCE LAB
============================================================================ */
export interface HarborClue {
  id: string;
  title: string;
  x: number;
  y: number;
  evidenceNote: string;
  fieldLogQuote: string;
  question: string;
  options: { id: string; text: string; isCorrect: boolean; explanation: string }[];
  widaFrame: string;
}

export const HARBOR_CLUES: HarborClue[] = [
  {
    id: 'hc-vane',
    title: 'Cupola Weather Vane',
    x: 27,
    y: 17,
    evidenceNote: 'The brass fish weather vane on top of the research station points steadily toward the east.',
    fieldLogQuote: 'Log 07:15 AM — "An onshore breeze from the west pushes cooler ocean fog back toward the islands."',
    question: 'Based on the weather vane and field log, what can scientists predict about the morning sky?',
    options: [
      {
        id: 'a',
        text: 'Clear visibility will hold across the harbor as fog moves seaward.',
        isCorrect: true,
        explanation: 'Accurate inference: the log states the breeze pushes fog away toward the islands, keeping the inner harbor clear.',
      },
      {
        id: 'b',
        text: 'A sudden blizzard will freeze the wooden pier before noon.',
        isCorrect: false,
        explanation: 'Re-read the field log carefully—there is no mention of freezing temperatures or snow.',
      },
      {
        id: 'c',
        text: 'The weather vane is broken because no wind is blowing.',
        isCorrect: false,
        explanation: 'The evidence explicitly notes a steady onshore breeze turning the brass vane.',
      },
    ],
    widaFrame: 'According to the cupola log, ___ indicates that ___.',
  },
  {
    id: 'hc-crates',
    title: 'Numbered Specimen Crates (#09 & #23)',
    x: 13,
    y: 57,
    evidenceNote: 'Waterproof wooden crates labeled #09 and #23 hold chilled glass jars and brass sediment scoops.',
    fieldLogQuote: 'Log 07:40 AM — "Crate #23 carries sterile salinity bottles required for deep-channel testing; Crate #09 holds coastal shells."',
    question: 'Why must researchers check the crate numbers before boarding the boat?',
    options: [
      {
        id: 'a',
        text: 'Each numbered crate contains specialized instruments matched to a specific habitat test.',
        isCorrect: true,
        explanation: 'Strong textual evidence: #23 is dedicated to deep-channel salinity while #09 holds shoreline shell specimens.',
      },
      {
        id: 'b',
        text: 'Crate #09 is empty and used only as a bench for tourists.',
        isCorrect: false,
        explanation: 'Check Log 07:40 AM—Crate #09 holds collected coastal shells.',
      },
      {
        id: 'c',
        text: 'Both crates hold identical snacks for the passenger ferry.',
        isCorrect: false,
        explanation: 'Both crates store scientific gear and samples rather than passenger food.',
      },
    ],
    widaFrame: 'Researchers verify Crate #23 before departure because ___.',
  },
  {
    id: 'hc-vessel',
    title: 'Research Vessel Neritic Explorer',
    x: 58,
    y: 58,
    evidenceNote: 'Two marine biologists wade beside the hull in boots, handing sample trays to the deck captain.',
    fieldLogQuote: 'Log 08:05 AM — "Shallow nearshore waters let the team transfer delicate kelp samples without jarring the trays."',
    question: 'What does the biologists’ careful transfer tell us about the kelp samples?',
    options: [
      {
        id: 'a',
        text: 'The kelp specimens are fragile and could be damaged by rough handling.',
        isCorrect: true,
        explanation: 'Spot on: the word "delicate" and "without jarring" prove the samples require gentle transport.',
      },
      {
        id: 'b',
        text: 'The vessel engine has failed and must be pushed by hand.',
        isCorrect: false,
        explanation: 'The team is wading specifically to load fragile trays gently, not to push a broken vessel.',
      },
      {
        id: 'c',
        text: 'The biologists are unloading luggage for island hotel guests.',
        isCorrect: false,
        explanation: 'The Neritic Explorer is a research boat carrying marine kelp samples.',
      },
    ],
    widaFrame: 'Because the kelp specimens are delicate, the biologists ___.',
  },
  {
    id: 'hc-tidepool',
    title: 'Low-Tide Rock Pool',
    x: 70,
    y: 81,
    evidenceNote: 'Five sea stars, pale urchins, and spiral whelk shells rest visibly inside a sunlit granite basin.',
    fieldLogQuote: 'Log 08:20 AM — "Spring low tide exposes the intertidal pool for exactly 90 minutes, letting students map species diversity."',
    question: 'Why is timing critical for students studying this rocky tidepool?',
    options: [
      {
        id: 'a',
        text: 'The returning high tide will submerge the pool after 90 minutes.',
        isCorrect: true,
        explanation: 'Precise evidence use: the pool is only exposed during the 90-minute low-tide window.',
      },
      {
        id: 'b',
        text: 'Sea stars migrate inland to live inside the boathouse at noon.',
        isCorrect: false,
        explanation: 'Sea stars remain in marine intertidal basins; it is the water level that changes.',
      },
      {
        id: 'c',
        text: 'Granite rocks dissolve whenever sunlight touches the pool.',
        isCorrect: false,
        explanation: 'Granite is durable rock and does not dissolve in sunlight.',
      },
    ],
    widaFrame: 'During the 90-minute low tide window, students observe ___ in order to ___.',
  },
  {
    id: 'hc-ferry',
    title: 'Approaching Island Ferry',
    x: 76,
    y: 42,
    evidenceNote: 'A blue-and-white passenger ferry leaves a clean white wake as it approaches the outer channel.',
    fieldLogQuote: 'Log 08:35 AM — "The morning ferry slows to 5 knots inside the outer buoys to protect moored boats and tidepool shores from heavy wakes."',
    question: 'How does the ferry’s 5-knot speed rule protect the harbor ecosystem?',
    options: [
      {
        id: 'a',
        text: 'Reduced speed minimizes waves that could disturb delicate shoreline habitats and docked boats.',
        isCorrect: true,
        explanation: 'Well reasoned: slowing down cuts wake energy, protecting both the tidepool organisms and research boats.',
      },
      {
        id: 'b',
        text: 'Slowing down increases waves so sea stars wash onto the wooden pier.',
        isCorrect: false,
        explanation: 'Slowing to 5 knots reduces wakes rather than increasing them.',
      },
      {
        id: 'c',
        text: 'The speed limit only applies after midnight when no boats operate.',
        isCorrect: false,
        explanation: 'Log 08:35 AM confirms the morning ferry obeys the 5-knot limit inside the outer buoys.',
      },
    ],
    widaFrame: 'Although the ferry travels quickly in open water, it slows to 5 knots so that ___.',
  },
];

/* ============================================================================
   3. LANGUAGE MUSEUM — GREENHOUSE SYNTAX BUILDER
============================================================================ */
export interface SyntaxPuzzle {
  id: string;
  gradeBand: GradeBand;
  specimenName: string;
  focusSkill: string;
  instruction: string;
  orderedTiles: { id: string; text: string; role: string }[];
  grammarTip: string;
}

export const GREENHOUSE_PUZZLES: SyntaxPuzzle[] = [
  {
    id: 'gh-k1',
    gradeBand: 'K–1',
    specimenName: 'Sunlit Lemon Seedling',
    focusSkill: 'Complete Subject + Action + Place',
    instruction: 'Build a complete sentence explaining where the tiny lemon seed grows.',
    orderedTiles: [
      { id: 't1', text: 'The tiny lemon seed', role: 'Who / What (Subject)' },
      { id: 't2', text: 'sprouts green leaves', role: 'Action (Predicate)' },
      { id: 't3', text: 'in warm, damp soil.', role: 'Where (Prepositional Phrase)' },
    ],
    grammarTip: 'Every complete sentence names WHO or WHAT it is about, then tells WHAT happens.',
  },
  {
    id: 'gh-23',
    gradeBand: '2–3',
    specimenName: 'Terracotta Fern Cluster',
    focusSkill: 'Cause-and-Effect Conjunction (because)',
    instruction: 'Arrange the parts to explain WHY glass roofs help greenhouse plants thrive.',
    orderedTiles: [
      { id: 't1', text: 'Greenhouse ferns stay lush', role: 'Main Clause' },
      { id: 't2', text: 'all winter long', role: 'When Phrase' },
      { id: 't3', text: 'because the arched glass roof', role: 'Subordinating Cause' },
      { id: 't4', text: 'traps warm sunlight inside.', role: 'Completing Predicate' },
    ],
    grammarTip: 'Use "because" to introduce the reason or cause behind your main statement.',
  },
  {
    id: 'gh-45',
    gradeBand: '4–5',
    specimenName: 'Botanical Appositive Citrus',
    focusSkill: 'Appositive Phrase (TWR Strategy)',
    instruction: 'Insert an appositive that defines photosynthesis right after the subject.',
    orderedTiles: [
      { id: 't1', text: 'Photosynthesis,', role: 'Academic Subject' },
      { id: 't2', text: 'the process of turning light into plant food,', role: 'Appositive Phrase' },
      { id: 't3', text: 'releases oxygen', role: 'Core Verb & Object' },
      { id: 't4', text: 'into the conservatory air.', role: 'Location Phrase' },
    ],
    grammarTip: 'An appositive renames or explains the noun right before it and is set off by two commas.',
  },
  {
    id: 'gh-68',
    gradeBand: '6–8',
    specimenName: 'Rare Orchid Conservation',
    focusSkill: 'Fronted Subordinating Clause (Although)',
    instruction: 'Open with a contrasting dependent clause to synthesize a high-level academic sentence.',
    orderedTiles: [
      { id: 't1', text: 'Although tropical orchids', role: 'Subordinating Opener' },
      { id: 't2', text: 'require precise humidity levels,', role: 'Dependent Predicate + Comma' },
      { id: 't3', text: 'botanists cultivate them reliably', role: 'Independent Clause' },
      { id: 't4', text: 'through automated misting systems.', role: 'Means / Method Phrase' },
    ],
    grammarTip: 'When a sentence begins with a subordinating conjunction like "Although," place a comma before the main clause.',
  },
];

/* ============================================================================
   4. LANGUAGE MUSEUM — SOUND SIGNAL LISTENING & SPEAKING LAB
============================================================================ */
export interface SoundSignalTrack {
  id: string;
  gradeBand: GradeBand;
  domain: string;
  title: string;
  speakerRole: string;
  durationLabel: string;
  transcript: string;
  keyVocab: { word: string; meaning: string }[];
  comprehensionQuestion: string;
  options: { id: string; text: string; isCorrect: boolean }[];
  speakingPrompt: string;
  speakingFrame: string;
}

export const SOUND_SIGNAL_TRACKS: SoundSignalTrack[] = [
  {
    id: 'ss-k1',
    gradeBand: 'K–1',
    domain: 'Science & Observation',
    title: 'How Monarch Butterflies Travel South',
    speakerRole: 'Museum Naturalist',
    durationLabel: '28 sec',
    transcript:
      'Every autumn, orange and black monarch butterflies feel the air grow cool. They flap their light wings and glide south for hundreds of miles. Along the way, they sip sweet nectar from bright wildflowers to keep their energy strong.',
    keyVocab: [
      { word: 'glide', meaning: 'To fly smoothly through the air with little effort.' },
      { word: 'nectar', meaning: 'Sweet liquid inside flowers that insects drink.' },
    ],
    comprehensionQuestion: 'Why do monarch butterflies stop at wildflowers during their trip?',
    options: [
      { id: 'a', text: 'They drink sweet nectar to keep their energy strong.', isCorrect: true },
      { id: 'b', text: 'They hide under snow until winter ends.', isCorrect: false },
      { id: 'c', text: 'They build wooden nests in tall trees.', isCorrect: false },
    ],
    speakingPrompt: 'Retell how monarch butterflies prepare for cool weather in one or two clear sentences.',
    speakingFrame: 'When the air grows cool, monarch butterflies ___ because ___.',
  },
  {
    id: 'ss-23',
    gradeBand: '2–3',
    domain: 'Social Studies & Community',
    title: 'How Aqueducts Brought Water to Ancient Cities',
    speakerRole: 'History Curator',
    durationLabel: '34 sec',
    transcript:
      'Long before electric pumps existed, Roman engineers built tall stone bridges called aqueducts. They angled each water channel slightly downhill so gravity carried fresh mountain spring water smoothly into busy neighborhoods, public fountains, and gardens.',
    keyVocab: [
      { word: 'aqueduct', meaning: 'A bridge-like structure built to carry fresh water across valleys.' },
      { word: 'gravity', meaning: 'The natural force that pulls water and objects downward.' },
    ],
    comprehensionQuestion: 'What natural force moved water along Roman aqueducts?',
    options: [
      { id: 'a', text: 'Gravity pulled water down the slightly angled channels.', isCorrect: true },
      { id: 'b', text: 'Electric motors pumped water straight uphill.', isCorrect: false },
      { id: 'c', text: 'Windmills blew ocean water over stone walls.', isCorrect: false },
    ],
    speakingPrompt: 'Explain how Roman engineers solved the challenge of delivering fresh water without electricity.',
    speakingFrame: 'Instead of using electric pumps, Roman engineers built ___ so that ___.',
  },
  {
    id: 'ss-45',
    gradeBand: '4–5',
    domain: 'Earth Science',
    title: 'Why Wetlands Act Like Coastal Sponges',
    speakerRole: 'Coastal Ecologist',
    durationLabel: '38 sec',
    transcript:
      'Coastal marshes and mangroves do far more than shelter herons and crabs. During heavy hurricanes, dense wetland roots absorb millions of gallons of storm surge like a giant natural sponge. As floodwaters slow down, roots also filter mud and pollutants before water reaches the bay.',
    keyVocab: [
      { word: 'absorb', meaning: 'To soak up liquid gradually.' },
      { word: 'filter', meaning: 'To trap unwanted dirt or pollutants as water passes through.' },
    ],
    comprehensionQuestion: 'What are two ways coastal wetlands protect nearby communities during storms?',
    options: [
      { id: 'a', text: 'They absorb storm surge water and filter pollutants before it reaches the bay.', isCorrect: true },
      { id: 'b', text: 'They speed up floodwaters and freeze ocean tides.', isCorrect: false },
      { id: 'c', text: 'They block sunlight from reaching river fish.', isCorrect: false },
    ],
    speakingPrompt: 'Summarize why protecting wetlands matters for both wildlife and coastal towns.',
    speakingFrame: 'Coastal wetlands are vital not only because they ___, but also because they ___.',
  },
  {
    id: 'ss-68',
    gradeBand: '6–8',
    domain: 'Mathematics & Data Literacy',
    title: 'Why Sample Size Matters in Scientific Surveys',
    speakerRole: 'Data Linguist',
    durationLabel: '40 sec',
    transcript:
      'Imagine asking only three classmates which transit route needs faster buses. A tiny sample can accidentally skew your results toward one neighborhood. By contrast, surveying a representative sample across every grade and zip code reveals reliable patterns that city planners can actually trust.',
    keyVocab: [
      { word: 'skew', meaning: 'To distort or tilt data unfairly toward one side.' },
      { word: 'representative', meaning: 'Accurately reflecting the diversity of the whole group.' },
    ],
    comprehensionQuestion: 'Why is a three-person survey unreliable for city transit planning?',
    options: [
      { id: 'a', text: 'A tiny sample can skew results toward one neighborhood instead of representing everyone.', isCorrect: true },
      { id: 'b', text: 'Three classmates cannot speak clearly into a microphone.', isCorrect: false },
      { id: 'c', text: 'City planners only read surveys written in ancient Latin.', isCorrect: false },
    ],
    speakingPrompt: 'Argue why researchers should prioritize representative samples when presenting evidence.',
    speakingFrame: 'Although small surveys are faster to collect, a representative sample is essential because ___.',
  },
];

/* ============================================================================
   5. LANGUAGE MUSEUM — WORD MACHINE MORPHOLOGY LAB
============================================================================ */
export interface MorphemeOption {
  id: string;
  part: string;
  meaning: string;
  origin: string;
}

export interface MorphologyCombination {
  prefixId: string;
  rootId: string;
  suffixId: string;
  word: string;
  syllables: string;
  partOfSpeech: string;
  definition: string;
  cognates: { es: string; fr: string; ar: string };
  exampleSentence: string;
  gradeBand: GradeBand;
}

export const PREFIXES: MorphemeOption[] = [
  { id: 'none', part: '∅ (none)', meaning: 'Base root only', origin: '—' },
  { id: 're', part: 're-', meaning: 'again, back', origin: 'Latin' },
  { id: 'trans', part: 'trans-', meaning: 'across, through', origin: 'Latin' },
  { id: 'pre', part: 'pre-', meaning: 'before, ahead of', origin: 'Latin' },
  { id: 'micro', part: 'micro-', meaning: 'extremely small', origin: 'Greek' },
  { id: 'bio', part: 'bio-', meaning: 'life, living', origin: 'Greek' },
  { id: 'in', part: 'in-', meaning: 'not, opposite of', origin: 'Latin' },
];

export const ROOTS: MorphemeOption[] = [
  { id: 'port', part: 'port', meaning: 'carry', origin: 'Latin' },
  { id: 'struct', part: 'struct', meaning: 'build', origin: 'Latin' },
  { id: 'dict', part: 'dict', meaning: 'say, declare', origin: 'Latin' },
  { id: 'scop', part: 'scop', meaning: 'look, examine', origin: 'Greek' },
  { id: 'graph', part: 'graph', meaning: 'write, record', origin: 'Greek' },
  { id: 'vis', part: 'vis', meaning: 'see', origin: 'Latin' },
];

export const SUFFIXES: MorphemeOption[] = [
  { id: 'none', part: '∅ (none)', meaning: 'Base form', origin: '—' },
  { id: 'ation', part: '-ation / -ion', meaning: 'state or process of', origin: 'Latin' },
  { id: 'able', part: '-able / -ible', meaning: 'capable of being', origin: 'Latin' },
  { id: 'ic', part: '-ic', meaning: 'relating to', origin: 'Greek' },
  { id: 'y', part: '-y', meaning: 'study or record of', origin: 'Greek' },
];

export const MORPHOLOGY_DICTIONARY: MorphologyCombination[] = [
  {
    prefixId: 'trans',
    rootId: 'port',
    suffixId: 'ation',
    word: 'transportation',
    syllables: 'trans · por · ta · tion',
    partOfSpeech: 'noun',
    definition: 'The process of carrying people or goods across distances from one place to another.',
    cognates: { es: 'transportación', fr: 'transportation', ar: 'النقل (al-naql)' },
    exampleSentence: 'Electric ferries provide clean coastal transportation for island students.',
    gradeBand: '2–3',
  },
  {
    prefixId: 'trans',
    rootId: 'port',
    suffixId: 'none',
    word: 'transport',
    syllables: 'trans · port',
    partOfSpeech: 'verb / noun',
    definition: 'To carry materials or passengers across from one location to another.',
    cognates: { es: 'transportar', fr: 'transporter', ar: 'ينقل (yanqul)' },
    exampleSentence: 'Plant vascular vessels transport water from deep roots up to sunlit leaves.',
    gradeBand: '2–3',
  },
  {
    prefixId: 'none',
    rootId: 'port',
    suffixId: 'able',
    word: 'portable',
    syllables: 'port · a · ble',
    partOfSpeech: 'adjective',
    definition: 'Light and compact enough to be carried easily from place to place.',
    cognates: { es: 'portátil', fr: 'portable', ar: 'محمول (maḥmūl)' },
    exampleSentence: 'Field scientists packed a portable salinity meter inside Crate #23.',
    gradeBand: '2–3',
  },
  {
    prefixId: 're',
    rootId: 'struct',
    suffixId: 'ation',
    word: 'reconstruction',
    syllables: 're · con · struc · tion',
    partOfSpeech: 'noun',
    definition: 'The process of rebuilding a structure, community, or historical event again.',
    cognates: { es: 'reconstrucción', fr: 'reconstruction', ar: 'إعادة بناء (iʿādat bināʾ)' },
    exampleSentence: 'Historians studied letters and maps to understand the era of Reconstruction.',
    gradeBand: '6–8',
  },
  {
    prefixId: 'none',
    rootId: 'struct',
    suffixId: 'ation',
    word: 'construction',
    syllables: 'con · struc · tion',
    partOfSpeech: 'noun',
    definition: 'The act or process of building something carefully from planned parts.',
    cognates: { es: 'construcción', fr: 'construction', ar: 'بناء (bināʾ)' },
    exampleSentence: 'Strong sentence construction helps readers follow complex scientific ideas.',
    gradeBand: '2–3',
  },
  {
    prefixId: 'pre',
    rootId: 'dict',
    suffixId: 'none',
    word: 'predict',
    syllables: 'pre · dict',
    partOfSpeech: 'verb',
    definition: 'To say ahead of time what will likely happen based on evidence.',
    cognates: { es: 'predecir', fr: 'prédire', ar: 'يتنبأ (yatanabbaʾ)' },
    exampleSentence: 'Meteorologists use barometers and wind vanes to predict coastal storms.',
    gradeBand: 'K–1',
  },
  {
    prefixId: 'pre',
    rootId: 'dict',
    suffixId: 'ation',
    word: 'prediction',
    syllables: 'pre · dic · tion',
    partOfSpeech: 'noun',
    definition: 'A reasoned statement declared before an experiment or event takes place.',
    cognates: { es: 'predicción', fr: 'prédiction', ar: 'تنبؤ (tanabbuʾ)' },
    exampleSentence: 'Before testing the circuit, write a prediction explaining why the bulb will glow.',
    gradeBand: '2–3',
  },
  {
    prefixId: 'pre',
    rootId: 'dict',
    suffixId: 'able',
    word: 'predictable',
    syllables: 'pre · dict · a · ble',
    partOfSpeech: 'adjective',
    definition: 'Following a reliable pattern so outcomes can be anticipated ahead of time.',
    cognates: { es: 'predecible', fr: 'prévisible', ar: 'متوقع (mutawaqqaʿ)' },
    exampleSentence: 'Because Earth orbits steadily, ocean tides follow a predictable rhythm.',
    gradeBand: '4–5',
  },
  {
    prefixId: 'micro',
    rootId: 'scop',
    suffixId: 'ic',
    word: 'microscopic',
    syllables: 'mi · cro · scop · ic',
    partOfSpeech: 'adjective',
    definition: 'So extremely small that it can only be examined through a specialized lens.',
    cognates: { es: 'microscópico', fr: 'microscopique', ar: 'مجهري (majharī)' },
    exampleSentence: 'A single drop of harbor water teems with microscopic plankton.',
    gradeBand: '4–5',
  },
  {
    prefixId: 'bio',
    rootId: 'graph',
    suffixId: 'y',
    word: 'biography',
    syllables: 'bi · og · ra · phy',
    partOfSpeech: 'noun',
    definition: 'A written record of a real person’s life, challenges, and contributions.',
    cognates: { es: 'biografía', fr: 'biographie', ar: 'سيرة ذاتية (sīra dhātiyya)' },
    exampleSentence: 'Our class read a biography of marine biologist Rachel Carson.',
    gradeBand: '4–5',
  },
  {
    prefixId: 'bio',
    rootId: 'graph',
    suffixId: 'ic',
    word: 'biographic',
    syllables: 'bi · o · graph · ic',
    partOfSpeech: 'adjective',
    definition: 'Relating to the written story or timeline of a person’s life.',
    cognates: { es: 'biográfico', fr: 'biographique', ar: 'سيري (sīrī)' },
    exampleSentence: 'Museum plaques offer biographic details about each Luminist painter.',
    gradeBand: '6–8',
  },
  {
    prefixId: 'in',
    rootId: 'vis',
    suffixId: 'able',
    word: 'invisible',
    syllables: 'in · vis · i · ble',
    partOfSpeech: 'adjective',
    definition: 'Not capable of being seen with the unaided eye.',
    cognates: { es: 'invisible', fr: 'invisible', ar: 'غير مرئي (ghayr marʾī)' },
    exampleSentence: 'Water vapor rises into the sky as an invisible gas before forming clouds.',
    gradeBand: '2–3',
  },
  {
    prefixId: 'none',
    rootId: 'vis',
    suffixId: 'able',
    word: 'visible',
    syllables: 'vis · i · ble',
    partOfSpeech: 'adjective',
    definition: 'Capable of being seen clearly.',
    cognates: { es: 'visible', fr: 'visible', ar: 'مرئي (marʾī)' },
    exampleSentence: 'At low tide, five sea stars become visible inside the granite tidepool.',
    gradeBand: 'K–1',
  },
  {
    prefixId: 're',
    rootId: 'vis',
    suffixId: 'ation',
    word: 'revision',
    syllables: 're · vi · sion',
    partOfSpeech: 'noun',
    definition: 'Looking again at writing in order to sharpen ideas, clarity, and word choice.',
    cognates: { es: 'revisión', fr: 'révision', ar: 'مراجعة (murājaʿa)' },
    exampleSentence: 'Thoughtful revision transforms a rough kernel into a compelling paragraph.',
    gradeBand: '4–5',
  },
];

/* ============================================================================
   6. TWR (THE WRITING REVOLUTION) STUDIO DATASETS
============================================================================ */
export interface BbsPrompt {
  id: string;
  subject: 'Science' | 'ELA' | 'Math' | 'Social Studies';
  gradeBand: GradeBand;
  stem: string;
  vocabularyBank: string[];
  mentorBecause: string;
  mentorBut: string;
  mentorSo: string;
}

export const TWR_BBS_PROMPTS: BbsPrompt[] = [
  {
    id: 'bbs-sci-45',
    subject: 'Science',
    gradeBand: '4–5',
    stem: 'Wetlands are vital to coastal ecosystems',
    vocabularyBank: ['absorb', 'storm surge', 'pollutants', 'habitat', 'conservation', 'erosion'],
    mentorBecause: 'Wetlands are vital to coastal ecosystems because their dense roots absorb storm surge and filter pollutants.',
    mentorBut: 'Wetlands are vital to coastal ecosystems, but rapid coastal development has drained nearly half of them.',
    mentorSo: 'Wetlands are vital to coastal ecosystems, so local communities are restoring marshes along vulnerable bays.',
  },
  {
    id: 'bbs-math-45',
    subject: 'Math',
    gradeBand: '4–5',
    stem: 'Equivalent fractions represent the same amount',
    vocabularyBank: ['numerator', 'denominator', 'partition', 'common unit', 'compare', 'value'],
    mentorBecause: 'Equivalent fractions represent the same amount because both the numerator and denominator are multiplied by the same whole number.',
    mentorBut: 'Equivalent fractions represent the same amount, but they partition the whole into different-sized pieces.',
    mentorSo: 'Equivalent fractions represent the same amount, so students can create common denominators before adding unlike fractions.',
  },
  {
    id: 'bbs-ela-68',
    subject: 'ELA',
    gradeBand: '6–8',
    stem: 'The narrator hesitates to share the hidden journal',
    vocabularyBank: ['reluctant', 'trust', 'reveal', 'perspective', 'consequence', 'evidence'],
    mentorBecause: 'The narrator hesitates to share the hidden journal because its pages reveal an uncomfortable family secret.',
    mentorBut: 'The narrator hesitates to share the hidden journal, but keeping silent allows an unfair rumor to spread.',
    mentorSo: 'The narrator hesitates to share the hidden journal, so she tests her friend’s trust with a smaller truth first.',
  },
  {
    id: 'bbs-ss-23',
    subject: 'Social Studies',
    gradeBand: '2–3',
    stem: 'Early cities often grew near wide rivers',
    vocabularyBank: ['fresh water', 'trade', 'fertile soil', 'flooding', 'transportation', 'settlement'],
    mentorBecause: 'Early cities often grew near wide rivers because rivers provided fresh water, fertile soil, and boat routes for trade.',
    mentorBut: 'Early cities often grew near wide rivers, but seasonal flooding could damage nearby homes and fields.',
    mentorSo: 'Early cities often grew near wide rivers, so builders constructed stone levees and canals to guide the water safely.',
  },
];

export interface ExpansionPrompt {
  id: string;
  subject: 'Science' | 'ELA' | 'Math' | 'Social Studies';
  gradeBand: GradeBand;
  kernel: string;
  questionWords: { key: 'who' | 'what' | 'when' | 'where' | 'why' | 'how'; label: string; hint: string; sampleNote: string }[];
  mentorExpanded: string;
}

export const TWR_EXPANSION_PROMPTS: ExpansionPrompt[] = [
  {
    id: 'exp-sci',
    subject: 'Science',
    gradeBand: '4–5',
    kernel: 'They migrated.',
    questionWords: [
      { key: 'who', label: 'Who / What?', hint: 'Specify the exact organisms', sampleNote: 'monarch butterflies' },
      { key: 'when', label: 'When?', hint: 'Name the season or time', sampleNote: 'each autumn' },
      { key: 'where', label: 'Where?', hint: 'Identify origin → destination', sampleNote: 'from northern meadows → Mexican fir forests' },
      { key: 'why', label: 'Why?', hint: 'Explain the survival reason', sampleNote: 'escape freezing temps / survive winter' },
    ],
    mentorExpanded: 'Each autumn, monarch butterflies migrate from northern meadows to Mexican fir forests in order to escape freezing temperatures and survive winter.',
  },
  {
    id: 'exp-ss',
    subject: 'Social Studies',
    gradeBand: '6–8',
    kernel: 'She petitioned.',
    questionWords: [
      { key: 'who', label: 'Who?', hint: 'Name the historical figure or role', sampleNote: 'Harriet Tubman / abolitionist leader' },
      { key: 'when', label: 'When?', hint: 'Anchor in historical period', sampleNote: 'after the Civil War' },
      { key: 'where', label: 'Where?', hint: 'Place or institution', sampleNote: 'before the U.S. Congress' },
      { key: 'why', label: 'Why?', hint: 'State the purpose', sampleNote: 'secure veteran pension for wartime scouting & nursing' },
    ],
    mentorExpanded: 'After the Civil War, Harriet Tubman, an unwavering abolitionist leader, petitioned the U.S. Congress to secure a veteran’s pension for her wartime scouting and nursing service.',
  },
  {
    id: 'exp-math',
    subject: 'Math',
    gradeBand: '2–3',
    kernel: 'The student measured.',
    questionWords: [
      { key: 'who', label: 'Who?', hint: 'Identify the problem solver', sampleNote: 'the third-grade architect' },
      { key: 'what', label: 'What?', hint: 'Name the attribute measured', sampleNote: 'perimeter of garden bed' },
      { key: 'how', label: 'How?', hint: 'Tool or strategy used', sampleNote: 'adding all 4 side lengths in meters' },
      { key: 'why', label: 'Why?', hint: 'Real-world goal', sampleNote: 'buy exact amount of wooden fencing' },
    ],
    mentorExpanded: 'By adding all four side lengths in meters, the third-grade architect measured the perimeter of the garden bed so the class could buy the exact amount of wooden fencing.',
  },
];

export interface CombiningPrompt {
  id: string;
  subject: string;
  gradeBand: GradeBand;
  technique: 'Subordinating Conjunction' | 'Appositive Insertion';
  shortSentences: string[];
  targetConnector: string;
  connectorOptions: string[];
  mentorCombined: string;
  ruleTip: string;
}

export const TWR_COMBINING_PROMPTS: CombiningPrompt[] = [
  {
    id: 'comb-1',
    subject: 'Science',
    gradeBand: '4–5',
    technique: 'Appositive Insertion',
    shortSentences: [
      'Chlorophyll captures energy from sunlight.',
      'Chlorophyll is the green pigment inside plant leaves.',
    ],
    targetConnector: 'Appositive with two commas',
    connectorOptions: [
      'Chlorophyll, the green pigment inside plant leaves, captures energy from sunlight.',
      'Chlorophyll the green pigment inside plant leaves captures energy from sunlight.',
      'Capturing energy from sunlight, chlorophyll and leaves are green.',
    ],
    mentorCombined: 'Chlorophyll, the green pigment inside plant leaves, captures energy from sunlight.',
    ruleTip: 'Tuck the defining noun phrase directly after the subject and enclose it with commas on both sides.',
  },
  {
    id: 'comb-2',
    subject: 'Social Studies',
    gradeBand: '6–8',
    technique: 'Subordinating Conjunction',
    shortSentences: [
      'The Erie Canal was expensive to dig across New York.',
      'The canal dramatically lowered the cost of shipping grain to the Atlantic coast.',
    ],
    targetConnector: 'Although / Even though',
    connectorOptions: [
      'Although the Erie Canal was expensive to dig across New York, it dramatically lowered the cost of shipping grain to the Atlantic coast.',
      'Because the Erie Canal was expensive to dig across New York, it dramatically lowered the cost of shipping grain.',
      'The Erie Canal was expensive, so it was dug across New York.',
    ],
    mentorCombined: 'Although the Erie Canal was expensive to dig across New York, it dramatically lowered the cost of shipping grain to the Atlantic coast.',
    ruleTip: 'Use "Although" or "Even though" to spotlight a strong contrast, and place a comma after the introductory clause.',
  },
  {
    id: 'comb-3',
    subject: 'Math',
    gradeBand: '4–5',
    technique: 'Subordinating Conjunction',
    shortSentences: [
      'You compare two decimals like 0.45 and 0.5.',
      'Align their place values carefully so tenths match tenths.',
    ],
    targetConnector: 'Before / When',
    connectorOptions: [
      'Before you compare two decimals like 0.45 and 0.5, align their place values carefully so tenths match tenths.',
      'Unless you compare two decimals like 0.45 and 0.5, align their place values carefully.',
      'Although aligning place values carefully, you compare 0.45 and 0.5.',
    ],
    mentorCombined: 'Before you compare two decimals like 0.45 and 0.5, align their place values carefully so tenths match tenths.',
    ruleTip: '"Before" signals sequence in a mathematical procedure—always follow the opening dependent clause with a comma.',
  },
];

export interface SpoTemplate {
  id: string;
  subject: 'Science' | 'ELA' | 'Math' | 'Social Studies';
  gradeBand: GradeBand;
  promptTitle: string;
  sampleTs: string;
  sampleDetails: string[];
  sampleCs: string;
}

export const TWR_SPO_TEMPLATES: SpoTemplate[] = [
  {
    id: 'spo-sci',
    subject: 'Science',
    gradeBand: '4–5',
    promptTitle: 'Explain how coastal marshes protect both wildlife and people.',
    sampleTs: 'Coastal marshes play an essential role in protecting both marine wildlife and nearby towns.',
    sampleDetails: [
      'dense roots absorb storm surge → less flooding',
      'natural filter / traps mud + pollutants before bay',
      'nursery habitat for crabs, herons, young fish',
      'stabilizes shoreline soil / prevents erosion',
    ],
    sampleCs: 'Without healthy coastal marshes, both delicate bay ecosystems and human communities would face far greater risk.',
  },
  {
    id: 'spo-ela',
    subject: 'ELA',
    gradeBand: '6–8',
    promptTitle: 'Argue how setting shapes a character’s courage in a survival narrative.',
    sampleTs: 'Although the harsh winter wilderness threatens the protagonist, it ultimately reveals her quiet resourcefulness.',
    sampleDetails: [
      'blizzard cuts off trail → must build pine-bough shelter',
      'rationing supplies + tracking compass bearings',
      'remembers grandmother’s home-language proverb / stays calm',
      'reaches valley ranger station w/ renewed confidence',
    ],
    sampleCs: 'In the end, surviving the unforgiving landscape transforms fear into lasting self-reliance.',
  },
  {
    id: 'spo-math',
    subject: 'Math',
    gradeBand: '4–5',
    promptTitle: 'Explain why area and perimeter measure different attributes of a rectangle.',
    sampleTs: 'Although both area and perimeter describe rectangles, they measure two completely different geometric attributes.',
    sampleDetails: [
      'perimeter = distance around outside boundary (linear units)',
      'area = space covered inside shape (square units)',
      'example: 2×6 & 3×4 → same area (12 sq u) ≠ same perimeter (16 vs 14 u)',
      'real world: fencing = perimeter / garden turf = area',
    ],
    sampleCs: 'Distinguishing between boundary length and interior space prevents costly mistakes in real-world design.',
  },
];
