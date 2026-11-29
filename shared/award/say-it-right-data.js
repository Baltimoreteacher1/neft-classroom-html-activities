// Feature 4: Say It Right Studio — Pronunciation Coach for Spanish Speakers.
// Covers all 8 documented Spanish→English sound families, 39 minimal pairs/contrasts,
// inline SVG mouth/tongue diagrams, Spanish-contrast notes, and a Rhythm & Stress Tapper.
// Works 100% offline; audio stays strictly on-device.

export const SOUND_FAMILIES = Object.freeze([
  {
    id: "vowel-i",
    ipa: "/ɪ/ vs /i/",
    titleEn: "Short /ɪ/ vs Long /i/ (ship / sheep)",
    titleEs: "Vocal corta /ɪ/ y larga /i/ (ship / sheep)",
    contrastNoteEn:
      "Spanish has one crisp 'i' sound (like 'sí'). English has two: a relaxed short /ɪ/ (ship) and a smiling long /i/ (sheep).",
    contrastNoteEs:
      "El español tiene una sola 'i' (como en 'sí'). El inglés tiene dos: una /ɪ/ relajada (ship) y una /i/ larga sonriendo (sheep).",
    tonguePos: { x: 118, y: 82, tipX: 158, tipY: 76, lips: "relaxed-vs-smile" },
    pairs: [
      {
        target: "sheep",
        contrast: "ship",
        hintEn: "Stretch and smile for 'sheep'.",
        hintEs: "Estira y sonríe para 'sheep'.",
      },
      {
        target: "seat",
        contrast: "sit",
        hintEn: "Hold the vowel slightly longer in 'seat'.",
        hintEs: "Sostén un poco más la vocal en 'seat'.",
      },
      {
        target: "live",
        contrast: "leave",
        hintEn: "Relax your mouth for short 'live'.",
        hintEs: "Relaja la boca para la vocal corta en 'live'.",
      },
      {
        target: "fill",
        contrast: "feel",
        hintEn: "Quick, relaxed /ɪ/ in 'fill'.",
        hintEs: "Sonido rápido y relajado /ɪ/ en 'fill'.",
      },
      {
        target: "bit",
        contrast: "beat",
        hintEn: "Keep 'bit' short and relaxed.",
        hintEs: "Haz 'bit' corto y relajado.",
      },
    ],
    needs_review: true,
  },
  {
    id: "sh-ch",
    ipa: "/ʃ/ vs /tʃ/",
    titleEn: "Smooth /ʃ/ vs Crisp /tʃ/ (shoe / chew)",
    titleEs: "Suave /ʃ/ y firme /tʃ/ (shoe / chew)",
    contrastNoteEn:
      "Spanish uses 'ch' (/tʃ/) often, while /ʃ/ ('sh') is rare in most varieties. For /ʃ/, let air flow smoothly like 'shhh!' without touching the roof of your mouth.",
    contrastNoteEs:
      "El español usa mucho la 'ch' (/tʃ/), pero /ʃ/ ('sh') casi no aparece. Para /ʃ/, deja salir el aire suave como '¡shhh!' sin tocar el paladar.",
    tonguePos: { x: 132, y: 72, tipX: 168, tipY: 64, lips: "rounded" },
    pairs: [
      {
        target: "shoe",
        contrast: "chew",
        hintEn: "Smooth air for 'shoe' (shhh).",
        hintEs: "Aire continuo para 'shoe' (shhh).",
      },
      {
        target: "share",
        contrast: "chair",
        hintEn: "No tongue tap at the start of 'share'.",
        hintEs: "Sin toque de lengua al inicio de 'share'.",
      },
      {
        target: "wash",
        contrast: "watch",
        hintEn: "End 'wash' with smooth flowing air.",
        hintEs: "Termina 'wash' con aire continuo.",
      },
      {
        target: "ship",
        contrast: "chip",
        hintEn: "Start 'ship' softly like a quiet breeze.",
        hintEs: "Empieza 'ship' suave como una brisa.",
      },
      {
        target: "shop",
        contrast: "chop",
        hintEn: "Keep air flowing in 'shop'.",
        hintEs: "Deja fluir el aire en 'shop'.",
      },
    ],
    needs_review: true,
  },
  {
    id: "b-v",
    ipa: "/b/ vs /v/",
    titleEn: "Two-Lip /b/ vs Lip-Teeth /v/ (berry / very)",
    titleEs: "Labial /b/ y labiodental /v/ (berry / very)",
    contrastNoteEn:
      "In Spanish, 'b' and 'v' sound almost identical. In English, /b/ uses both lips together, while /v/ gently rests your top teeth on your bottom lip with a buzz.",
    contrastNoteEs:
      "En español, 'b' y 'v' suenan casi igual. En inglés, /b/ junta ambos labios y /v/ apoya suavemente los dientes de arriba en el labio inferior con vibración.",
    tonguePos: { x: 115, y: 95, tipX: 174, tipY: 90, lips: "teeth-on-lip" },
    pairs: [
      {
        target: "very",
        contrast: "berry",
        hintEn: "Top teeth gently touch bottom lip for 'very'.",
        hintEs: "Dientes superiores sobre el labio inferior para 'very'.",
      },
      {
        target: "vote",
        contrast: "boat",
        hintEn: "Feel the buzz on your lip in 'vote'.",
        hintEs: "Siente la vibración en el labio en 'vote'.",
      },
      {
        target: "van",
        contrast: "ban",
        hintEn: "Start 'van' with a soft buzz.",
        hintEs: "Empieza 'van' con una vibración suave.",
      },
      {
        target: "vest",
        contrast: "best",
        hintEn: "Lip-teeth buzz for 'vest'; both lips for 'best'.",
        hintEs: "Dientes y labio para 'vest'; dos labios para 'best'.",
      },
      {
        target: "vine",
        contrast: "bine",
        hintEn: "Keep the /v/ buzzing before the vowel.",
        hintEs: "Mantén la vibración de /v/ antes de la vocal.",
      },
    ],
    needs_review: true,
  },
  {
    id: "j-y",
    ipa: "/dʒ/ vs /j/",
    titleEn: "Strong /dʒ/ vs Glide /j/ (jet / yet)",
    titleEs: "Fuerte /dʒ/ y suave /j/ (jet / yet)",
    contrastNoteEn:
      "Spanish 'y/ll' can sound close to English 'j'. For English /j/ ('yet'), keep your tongue away from the roof of your mouth so it glides smoothly like 'ee-et'.",
    contrastNoteEs:
      "La 'y/ll' en español a veces suena como la 'j' en inglés. Para /j/ ('yet'), no toques el paladar; deslízalo suave como 'i-et'.",
    tonguePos: { x: 128, y: 78, tipX: 162, tipY: 74, lips: "neutral" },
    pairs: [
      {
        target: "jet",
        contrast: "yet",
        hintEn: "Tap the roof for 'jet'; glide smoothly for 'yet'.",
        hintEs: "Toca el paladar en 'jet'; desliza suave en 'yet'.",
      },
      {
        target: "jam",
        contrast: "yam",
        hintEn: "Strong burst at the start of 'jam'.",
        hintEs: "Inicio firme en 'jam'.",
      },
      {
        target: "joke",
        contrast: "yolk",
        hintEn: "Smooth glide for 'yolk'.",
        hintEs: "Deslizamiento suave para 'yolk'.",
      },
      {
        target: "jaw",
        contrast: "yaw",
        hintEn: "Feel the quick stop-release in 'jaw'.",
        hintEs: "Siente el pequeño impulso en 'jaw'.",
      },
      {
        target: "juice",
        contrast: "use",
        hintEn: "Crisp /dʒ/ starts 'juice'.",
        hintEs: "/dʒ/ firme al inicio de 'juice'.",
      },
    ],
    needs_review: true,
  },
  {
    id: "th-sounds",
    ipa: "/θ/ & /ð/",
    titleEn: "Tongue-Between-Teeth /θ/ & /ð/ (think / sink, then / den)",
    titleEs: "Lengua entre dientes /θ/ y /ð/ (think / sink, then / den)",
    contrastNoteEn:
      "In Latin American Spanish, this sound doesn't exist. Let just the tip of your tongue peek gently between your front teeth and blow soft air (quiet for 'think', buzzing for 'then').",
    contrastNoteEs:
      "En el español de América Latina este sonido no existe. Asoma suavemente la punta de la lengua entre los dientes y sopla aire (suave en 'think', vibrando en 'then').",
    tonguePos: { x: 136, y: 84, tipX: 184, tipY: 84, lips: "tongue-peek" },
    pairs: [
      {
        target: "think",
        contrast: "sink",
        hintEn: "Peek tongue tip between teeth for 'think'.",
        hintEs: "Asoma la punta de la lengua entre los dientes en 'think'.",
      },
      {
        target: "thank",
        contrast: "tank",
        hintEn: "Soft air between teeth for 'thank'.",
        hintEs: "Aire suave entre los dientes en 'thank'.",
      },
      {
        target: "three",
        contrast: "tree",
        hintEn: "Start 'three' with gentle air, not a hard 't'.",
        hintEs: "Empieza 'three' con aire suave, sin 't' dura.",
      },
      {
        target: "then",
        contrast: "den",
        hintEn: "Turn your voice on with tongue between teeth for 'then'.",
        hintEs: "Enciende la voz con la lengua entre los dientes en 'then'.",
      },
      {
        target: "they",
        contrast: "day",
        hintEn: "Gentle buzz between teeth for 'they'.",
        hintEs: "Vibración suave entre los dientes en 'they'.",
      },
    ],
    needs_review: true,
  },
  {
    id: "s-clusters",
    ipa: "Initial s-clusters",
    titleEn: "Smooth Start s-Clusters (school, not 'eschool')",
    titleEs: "Inicio con s + consonante (school, no 'eschool')",
    contrastNoteEn:
      "Spanish adds 'e-' before 'sp/st/sc' (escuela, estrella). In English, start straight on a quiet snake hiss 'ssss...' and slide into the next sound: sss-chool!",
    contrastNoteEs:
      "El español agrega 'e-' antes de 'sp/st/sc' (escuela, estrella). En inglés, empieza directo con un suave 'ssss...' y deslízate: ¡sss-chool!",
    tonguePos: { x: 130, y: 74, tipX: 170, tipY: 70, lips: "smile" },
    pairs: [
      {
        target: "school",
        contrast: "eschool",
        hintEn: "Start right on 'sss-chool' with no 'e' in front.",
        hintEs: "Empieza directo en 'sss-chool' sin 'e' al inicio.",
      },
      {
        target: "star",
        contrast: "estar",
        hintEn: "Hiss 'sss' straight into 'tar'.",
        hintEs: "Desliza 'sss' directo hacia 'tar'.",
      },
      {
        target: "speak",
        contrast: "espeak",
        hintEn: "Whisper 'sss-peak' without adding a syllable.",
        hintEs: "Susurra 'sss-peak' sin agregar otra sílaba.",
      },
      {
        target: "snow",
        contrast: "esnow",
        hintEn: "One smooth syllable: 'sss-now'.",
        hintEs: "Una sola sílaba suave: 'sss-now'.",
      },
    ],
    needs_review: true,
  },
  {
    id: "final-ed",
    ipa: "Final consonants & -ed",
    titleEn: "Final Consonants & -ed Endings (walked / played / wanted)",
    titleEs: "Consonantes finales y terminaciones -ed",
    contrastNoteEn:
      "English packs meaning into the very end of words. Past '-ed' makes 3 sounds: /t/ in 'walked', /d/ in 'played', and an extra beat /ɪd/ ONLY after t or d ('wanted').",
    contrastNoteEs:
      "El inglés guarda significado al final de las palabras. '-ed' suena de 3 formas: /t/ en 'walked', /d/ en 'played' y una sílaba extra /ɪd/ SOLO tras t o d ('wanted').",
    tonguePos: { x: 126, y: 76, tipX: 168, tipY: 66, lips: "neutral" },
    pairs: [
      {
        target: "walked",
        contrast: "walk",
        hintEn: "Crisp /t/ tap at the end: 'walk-t' (1 beat).",
        hintEs: "Toque suave de /t/ al final: 'walk-t' (1 golpe).",
      },
      {
        target: "played",
        contrast: "play",
        hintEn: "Soft /d/ at the end: 'play-d' (1 beat).",
        hintEs: "Suave /d/ al final: 'play-d' (1 golpe).",
      },
      {
        target: "wanted",
        contrast: "want",
        hintEn: "Two beats for 'want-ed' because 'want' ends in t.",
        hintEs: "Dos golpes para 'want-ed' porque termina en t.",
      },
      {
        target: "cat",
        contrast: "cap",
        hintEn: "Finish the final /t/ clearly in 'cat'.",
        hintEs: "Termina claramente la /t/ final en 'cat'.",
      },
      {
        target: "back",
        contrast: "bag",
        hintEn: "Crisp /k/ in 'back'; voiced /g/ in 'bag'.",
        hintEs: "/k/ firme en 'back'; /g/ con voz en 'bag'.",
      },
    ],
    needs_review: true,
  },
  {
    id: "stress-schwa",
    ipa: "Word stress & /ə/",
    titleEn: "Word Stress & the Relaxed Schwa /ə/",
    titleEs: "Acento de palabras y la vocal relajada schwa /ə/",
    contrastNoteEn:
      "Spanish gives every syllable nearly equal time. English makes ONE syllable louder and longer, and relaxes the quiet syllables into a soft 'uh' (schwa /ə/), like ba-NA-na.",
    contrastNoteEs:
      "El español da casi el mismo tiempo a cada sílaba. El inglés hace UNA sílaba más fuerte y larga, y relaja las demás en un suave 'a/e' (schwa /ə/), como ba-NA-na.",
    tonguePos: { x: 122, y: 88, tipX: 152, tipY: 88, lips: "relaxed" },
    pairs: [
      {
        target: "present",
        contrast: "preSENT",
        hintEn: "PRE-sent (a gift) vs pre-SENT (to share).",
        hintEs: "PRE-sent (regalo) vs pre-SENT (presentar).",
      },
      {
        target: "record",
        contrast: "reCORD",
        hintEn: "RE-cord (noun) vs re-CORD (verb).",
        hintEs: "RE-cord (sustantivo) vs re-CORD (verbo).",
      },
      {
        target: "banana",
        contrast: "ba-na-na",
        hintEn: "Relax first and last beats: buh-NA-nuh.",
        hintEs: "Relaja el primero y último: ba-NA-na.",
      },
      {
        target: "animal",
        contrast: "a-ni-mal",
        hintEn: "Strong first beat: AN-uh-muhl.",
        hintEs: "Fuerte primer golpe: AN-i-mal.",
      },
      {
        target: "problem",
        contrast: "prob-lem",
        hintEn: "Strong first beat: PROB-luhm.",
        hintEs: "Fuerte primer golpe: PROB-lem.",
      },
    ],
    needs_review: true,
  },
]);

export const RHYTHM_DRILLS = Object.freeze([
  {
    id: "r-banana",
    text: "banana",
    syllables: [
      { text: "ba", stress: false },
      { text: "NA", stress: true },
      { text: "na", stress: false },
    ],
  },
  {
    id: "r-scientific",
    text: "scientific",
    syllables: [
      { text: "sci", stress: false },
      { text: "en", stress: false },
      { text: "TIF", stress: true },
      { text: "ic", stress: false },
    ],
  },
  {
    id: "r-observation",
    text: "observation",
    syllables: [
      { text: "ob", stress: false },
      { text: "ser", stress: false },
      { text: "VA", stress: true },
      { text: "tion", stress: false },
    ],
  },
  {
    id: "r-important",
    text: "important",
    syllables: [
      { text: "im", stress: false },
      { text: "POR", stress: true },
      { text: "tant", stress: false },
    ],
  },
  {
    id: "r-sentence",
    text: "The WATER cycle MOVES energy.",
    syllables: [
      { text: "The", stress: false },
      { text: "WA-ter", stress: true },
      { text: "cy-cle", stress: false },
      { text: "MOVES", stress: true },
      { text: "EN-er-gy", stress: true },
    ],
  },
]);

export function totalMinimalPairs() {
  return SOUND_FAMILIES.reduce((sum, f) => sum + f.pairs.length, 0);
}

/**
 * Generates an accessible, reduced-motion-safe inline SVG side-profile mouth & tongue diagram.
 */
export function renderMouthDiagramSvg(familyId) {
  const fam = SOUND_FAMILIES.find((f) => f.id === familyId) || SOUND_FAMILIES[0];
  const { x, y, tipX, tipY, lips } = fam.tonguePos;
  const airArrow =
    lips === "tongue-peek" || lips === "rounded" || lips === "teeth-on-lip"
      ? `<path d="M188 84 L212 84" stroke="#0f766e" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 4"/>`
      : "";
  return `<svg viewBox="0 0 230 140" width="230" height="140" role="img" aria-label="Mouth and tongue position diagram for ${fam.titleEn}" style="background:white;border:1px solid var(--aw-border);border-radius:10px;max-width:100%">
    <title>${fam.titleEn}</title>
    <!-- Head & palate outline -->
    <path d="M25 25 C90 15, 165 25, 182 64 L172 68 C155 44, 110 38, 60 55 L52 115 L25 115 Z" fill="#f1f5f2" stroke="#13211e" stroke-width="2"/>
    <!-- Upper & lower teeth -->
    <rect x="169" y="66" width="8" height="12" rx="2" fill="#ffffff" stroke="#13211e" stroke-width="1.5"/>
    <rect x="169" y="92" width="8" height="12" rx="2" fill="#ffffff" stroke="#13211e" stroke-width="1.5"/>
    <!-- Tongue body & tip -->
    <path d="M62 112 Q${x} ${y - 12} ${tipX} ${tipY} Q152 106 112 114 Z" fill="#be123c" fill-opacity="0.78" stroke="#881337" stroke-width="2"/>
    <circle cx="${tipX}" cy="${tipY}" r="4.5" fill="#fbbf24" stroke="#13211e" stroke-width="1.5"/>
    ${airArrow}
    <text x="12" y="132" font-size="11" fill="#3c4f4b">${fam.ipa} · ${lips}</text>
  </svg>`;
}
