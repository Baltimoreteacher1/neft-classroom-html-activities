// Language Studio curriculum data — ported verbatim from the AI Studio export
// (museumAndTwrData.ts + teacherAndFamilyData.ts). Plain data only; no types.

/* ===== museumAndTwrData.ts ===== */
export const GRADE_BANDS = ['K–1', '2–3', '4–5', '6–8'];

/* ============================================================================
   1. LANGUAGE MUSEUM — LIGHT & MOTION FLASHLIGHT TOUR
============================================================================ */

export const FLASHLIGHT_HOTSPOTS = [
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

export const HARBOR_CLUES = [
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

export const GREENHOUSE_PUZZLES = [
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

export const SOUND_SIGNAL_TRACKS = [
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

export const PREFIXES = [
  { id: 'none', part: '∅ (none)', meaning: 'Base root only', origin: '—' },
  { id: 're', part: 're-', meaning: 'again, back', origin: 'Latin' },
  { id: 'trans', part: 'trans-', meaning: 'across, through', origin: 'Latin' },
  { id: 'pre', part: 'pre-', meaning: 'before, ahead of', origin: 'Latin' },
  { id: 'micro', part: 'micro-', meaning: 'extremely small', origin: 'Greek' },
  { id: 'bio', part: 'bio-', meaning: 'life, living', origin: 'Greek' },
  { id: 'in', part: 'in-', meaning: 'not, opposite of', origin: 'Latin' },
];

export const ROOTS = [
  { id: 'port', part: 'port', meaning: 'carry', origin: 'Latin' },
  { id: 'struct', part: 'struct', meaning: 'build', origin: 'Latin' },
  { id: 'dict', part: 'dict', meaning: 'say, declare', origin: 'Latin' },
  { id: 'scop', part: 'scop', meaning: 'look, examine', origin: 'Greek' },
  { id: 'graph', part: 'graph', meaning: 'write, record', origin: 'Greek' },
  { id: 'vis', part: 'vis', meaning: 'see', origin: 'Latin' },
];

export const SUFFIXES = [
  { id: 'none', part: '∅ (none)', meaning: 'Base form', origin: '—' },
  { id: 'ation', part: '-ation / -ion', meaning: 'state or process of', origin: 'Latin' },
  { id: 'able', part: '-able / -ible', meaning: 'capable of being', origin: 'Latin' },
  { id: 'ic', part: '-ic', meaning: 'relating to', origin: 'Greek' },
  { id: 'y', part: '-y', meaning: 'study or record of', origin: 'Greek' },
];

export const MORPHOLOGY_DICTIONARY = [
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

export const TWR_BBS_PROMPTS = [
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

export const TWR_EXPANSION_PROMPTS = [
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

export const TWR_COMBINING_PROMPTS = [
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

export const TWR_SPO_TEMPLATES = [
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

/* ===== teacherAndFamilyData.ts ===== */
/* ============================================================================
   1. CONTENT-TEACHER ESOL INTEGRATION STUDIO (CURRICULUM & LANGUAGE BRIDGE)
============================================================================ */

export const CONTENT_SUBJECTS = [
  'ELA · Wit & Wisdom',
  'Math · Reveal Math',
  'Science · IQWST',
  'Social Studies · C3',
];

export const WIDA_KEY_USES = ['Narrate', 'Inform', 'Explain', 'Argue'];

export const ELD_LEVELS = [
  'Levels 1–2 (Entering / Emerging)',
  'Level 3 (Developing)',
  'Levels 4–5 (Expanding / Bridging)',
];

export const CURRICULUM_BRIDGES = {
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

export const FAMILY_LANGUAGES = [
  { code: 'en', label: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'es', label: 'Spanish', nativeName: 'Español', dir: 'ltr' },
  { code: 'fr', label: 'French', nativeName: 'Français', dir: 'ltr' },
  { code: 'ht', label: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
];

export const FAMILY_UI = {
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

export const TALK_SETTINGS = [
  { id: 'dinner', labels: { en: 'Dinner Table', es: 'En la mesa', fr: 'À table', ht: 'Sou tab manje', ar: 'على المائدة' } },
  { id: 'commute', labels: { en: 'Car or Bus Ride', es: 'En el auto o bus', fr: 'En trajet', ht: 'Nan machin / bis', ar: 'في الطريق' } },
  { id: 'grocery', labels: { en: 'Grocery Store', es: 'En el mercado', fr: 'Au marché', ht: 'Nan mache', ar: 'في المتجر' } },
  { id: 'bedtime', labels: { en: 'Bedtime Story', es: 'Antes de dormir', fr: 'Avant de dormir', ht: 'Anvan dòmi', ar: 'قبل النوم' } },
  { id: 'walk', labels: { en: 'Walk Outside', es: 'Caminata afuera', fr: 'Promenade', ht: 'Ti mache deyò', ar: 'نزهة بالخارج' } },
];

export const TALK_PROMPTS = [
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
