// Voice casting for WIDA Practice Tests audio: every speaker in a script gets one steady voice, the way a
// recorded test uses one actor per role. Adults get adult voices, students get the child voices, the
// narrator and the test administrator stay calm and neutral. Pure (no DOM): the player
// (src/wida/audio.js) and the clip renderer (tools/tts/wida-tts-manifest.mjs) both cast with it, so a
// rendered clip always matches what the player asks for.

/** Recorded (Amazon Polly) voices by role. Ivy and Justin are child voices. */
export const ROLE_VOICES = {
  narrator: ["Joanna"],
  guide: ["Matthew"],
  womanAdult: ["Kendra", "Salli"],
  manAdult: ["Matthew", "Joey"],
  girl: ["Ivy", "Kimberly"],
  boy: ["Justin", "Joey"],
};

/** Device-voice fallback per role: persona for the lab's voice picker and a gentle pitch (no cartoon voices). */
export const ROLE_DEVICE = {
  narrator: { persona: "narrator", pitch: 1 },
  guide: { persona: "teacher", pitch: 0.95 },
  womanAdult: { persona: "teacher", pitch: 1.02 },
  manAdult: { persona: "teacher", pitch: 0.9 },
  girl: { persona: "student", pitch: 1.1 },
  boy: { persona: "student", pitch: 1.04 },
};

const FEMALE_NAMES = new Set(
  "ana amara amina ava bella camila carmen chloe daniela elena emma eva fatima grace hana isabel jada jasmine kim kira layla lena lily lina lucia luna maria maya mia mina nadia naomi nora olivia priya rosa sara sarah sofia sophia talia tara valeria yara zara zoe ella anya leah aisha rina keiko mei lucy june iris hazel ruby pat".split(
    " ",
  ),
);
const MALE_NAMES = new Set(
  "ben carlos daniel david diego eli ethan gabriel hector ivan jack jamal james javier jon jonah jun kai leo liam lucas luis marco mateo max miguel noah omar oscar pablo rafael sam samir theo tomas tomás victor yusuf ahmed ali andre dev finn hugo ian joey kevin malik nico raj ravi sami tariq".split(
    " ",
  ),
);

/** The role a speaker label names. `order` breaks ties for names we cannot place. */
export function roleOf(speaker, order = 0) {
  const s = String(speaker || "")
    .trim()
    .toLowerCase();
  if (!s || /^(narrator|announcer|test|voice)/.test(s)) return "narrator";
  if (
    /^(ms\.?|mrs\.?|miss|mom|mother|grandma|grandmother|aunt|woman|lady|librarian|principal|nurse)\b/.test(
      s,
    )
  )
    return "womanAdult";
  if (
    /^(mr\.?|dad|father|grandpa|grandfather|uncle|man|ranger|farmer|officer|mayor|chef|captain)\b/.test(
      s,
    )
  )
    return "manAdult";
  if (
    /^(teacher|guide|instructor|presenter|professor|dr\.?|coach|advisor|scientist|reporter|host|speaker)\b/.test(
      s,
    )
  )
    return order % 2 ? "manAdult" : "womanAdult";
  if (/^girl/.test(s)) return "girl";
  if (/^boy/.test(s)) return "boy";
  if (/^(student|classmate|partner|child|kid)/.test(s)) return order % 2 ? "boy" : "girl";
  const first = s.split(/\s+/)[0].replace(/[^a-záéíóúñ]/g, "");
  if (FEMALE_NAMES.has(first)) return "girl";
  if (MALE_NAMES.has(first)) return "boy";
  return order % 2 ? "boy" : "girl";
}

/** Split "Speaker: words"; a line without a speaker is the narrator's. */
export function parseLine(line) {
  const m = String(line || "").match(/^\s*([A-Z][\w .'’-]{0,30}):\s+(.*)$/);
  return m
    ? { speaker: m[1].trim(), text: m[2].trim() }
    : { speaker: "Narrator", text: String(line || "").trim() };
}

/**
 * Cast every speaker in `context` (all the lines that belong together, e.g. a folder's script and its item
 * audio) and return the voice for each line of `lines`. `fixed` pins speakers to roles or voices
 * ({ Narrator: "guide" } or { Student: "Ivy" }). Two speakers never share a recorded voice when another
 * voice for their role is free.
 */
export function castLines(lines, { context = lines, fixed = {} } = {}) {
  const parsed = (Array.isArray(context) ? context : [context]).map(parseLine);
  const cast = new Map();
  const used = new Set();
  const unknownOrder = { n: 0 };
  for (const { speaker } of parsed) {
    if (cast.has(speaker)) continue;
    const pin = fixed[speaker];
    let role;
    let voice;
    if (pin && ROLE_VOICES[pin]) role = pin;
    else if (pin) {
      voice = pin;
      role = Object.keys(ROLE_VOICES).find((r) => ROLE_VOICES[r].includes(pin)) || "narrator";
    } else role = roleOf(speaker, unknownOrder.n++);
    if (!voice) voice = ROLE_VOICES[role].find((v) => !used.has(v)) || ROLE_VOICES[role][0];
    used.add(voice);
    cast.set(speaker, { role, voice });
  }
  return (Array.isArray(lines) ? lines : [lines])
    .map(parseLine)
    .filter((l) => l.text)
    .map((l) => {
      const c = cast.get(l.speaker) || {
        role: roleOf(l.speaker),
        voice: ROLE_VOICES[roleOf(l.speaker)][0],
      };
      return { ...l, ...c, device: ROLE_DEVICE[c.role] };
    });
}

/** Speaking test: the test administrator (Mr. Díaz) and the model student (Amara) always sound the same. */
export const SPEAKING_CAST = {
  Narrator: "Matthew",
  Teacher: "Matthew",
  "Mr. Díaz": "Matthew",
  Student: "Ivy",
  Amara: "Ivy",
};
