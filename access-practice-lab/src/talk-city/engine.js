// Talk to Bridge City: the conversation engine. Pure and deterministic, so Node tests drive it exactly as the page does.
//
// A scene is an authored graph (content/talk-city/scenes/*.json). Each turn the learner's words go through
// understand.js and land on one branch:
//   match     every slot the intent needs is there → the character reacts, remembers the slots, moves on
//   partial   part of an answer → ONE follow-up question for the missing slot (then the conversation moves on)
//   unsure    two possible meanings → a clarifying question instead of a guess
//   offtopic  a gentle steer back; the second time the character also says it more simply and offers starters
//   repair    "say it again" / "no entiendo" → the character rephrases more simply and offers sentence starters
//   spanish   the character understands, gives a short English model and invites the learner to try it in English
//   move-on   after the follow-up, or a third miss, the character models one sentence and keeps the talk going
// Characters remember slot values ({fruit}) and use them in later lines. Nothing here scores the learner.
import { findRecast } from "./recast.js";
import { understand } from "./understand.js";

export const BRANCHES = ["match", "partial", "unsure", "offtopic", "repair", "spanish", "move-on"];

/** Engine-written character copy (everything else is authored per scene). Kept here so the copy checks can read it. */
export const ENGINE_COPY = {
  repairLead: { en: "Sure! Let me say it another way.", es: "¡Claro! Lo digo de otra manera." },
  framesOffer: {
    en: "You can use a sentence starter if you want.",
    es: "Puedes usar un inicio de oración si quieres.",
  },
  spanish: {
    en: "I understand! In English you can say: “{model}” Can you try it in English?",
    es: "¡Te entiendo! En inglés puedes decir: “{model}” ¿Puedes intentarlo en inglés?",
  },
  unsureWeak: {
    en: "Hmm, I'm not sure I understood.",
    es: "Mmm, no estoy seguro de haber entendido.",
  },
  unsureChoice: { en: "Hmm, do you mean {a} or {b}?", es: "Mmm, ¿quieres decir {a} o {b}?" },
  moveOn: {
    en: "Let's keep going. You could say: “{model}”",
    es: "Sigamos. Podrías decir: “{model}”",
  },
  recast: { en: "Oh, {echo}?", es: "" },
};

const sub = (text, vars) =>
  String(text || "").replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

/** Show slot values the way a character says them in one language. */
export function slotText(scene, name, values, lang) {
  const slot = scene.slots?.[name];
  if (!slot) return "";
  if (!values?.length) return slot.default?.[lang] || slot.default?.en || "";
  const words = values.map((v) =>
    lang === "es" && slot.type !== "number" ? slot.values?.[v]?.es?.[0] || v : v,
  );
  const joiner = lang === "es" ? " y " : " and ";
  return words.length > 1 ? `${words.slice(0, -1).join(", ")}${joiner}${words.at(-1)}` : words[0];
}

/** Fill {slot} placeholders from memory (or each slot's authored default) in one language. */
export function fillLine(scene, text, memory, lang) {
  return String(text || "").replace(/\{(\w+)\}/g, (m, name) =>
    scene.slots?.[name] ? slotText(scene, name, memory[name], lang) : m,
  );
}

const line = (scene, pair, memory) => ({
  en: fillLine(scene, pair?.en, memory, "en"),
  es: fillLine(scene, pair?.es, memory, "es"),
});
const join = (...parts) => ({
  en: parts
    .map((p) => p.en)
    .filter(Boolean)
    .join(" "),
  es: parts
    .map((p) => p.es)
    .filter(Boolean)
    .join(" "),
});

/** Every Spanish word this scene's slots know, for telling a Spanish turn from an English one. */
export function sceneSpanishWords(scene) {
  const english = new Set();
  const out = new Set();
  const words = (t) => String(t).toLowerCase().split(/[^\p{L}\p{N}']+/u).filter(Boolean);
  for (const slot of Object.values(scene.slots || {}))
    for (const [key, def] of Object.entries(slot.values || {})) {
      for (const w of [key, ...(def.syn || [])].flatMap(words)) english.add(w);
      for (const w of (def.es || []).flatMap(words)) out.add(w);
    }
  for (const node of Object.values(scene.nodes || {}))
    for (const intent of node.intents || []) for (const w of [...(intent.examples || []), ...(intent.keywords || [])].flatMap(words)) english.add(w);
  for (const w of english) out.delete(w);
  return out;
}

/** A new conversation. `independent` is the "On my own" choice: no starters shown until the learner opens them. */
export function startConversation(scene, { independent = true } = {}) {
  const first = scene.nodes[scene.start];
  const state = {
    sceneId: scene.id,
    node: scene.start,
    memory: {},
    pending: null,
    followedUp: false,
    strikes: 0,
    independent,
    supported: !independent,
    supports: independent ? [] : ["frames-chosen"],
    done: false,
    transcript: [],
  };
  state.transcript.push({
    who: "character",
    ...line(scene, first.say, state.memory),
    branch: "start",
  });
  return state;
}

/** Any help the learner opens (starters, a model, a hint) marks the whole conversation as supported. */
export function noteSupport(state, kind) {
  if (!state.supports.includes(kind)) state.supports.push(kind);
  state.supported = true;
  return state;
}

function remember(state, filled) {
  for (const [name, values] of Object.entries(filled || {}))
    if (values?.length) state.memory[name] = values;
}

function advance(scene, state, next) {
  state.pending = null;
  state.followedUp = false;
  state.strikes = 0;
  if (!next || next === "end") {
    state.done = true;
    state.node = "end";
    return line(scene, scene.closing, state.memory);
  }
  state.node = next;
  return line(scene, scene.nodes[next].say, state.memory);
}

function modelLine(scene, node, memory) {
  return {
    en: fillLine(scene, node.model?.en, memory, "en"),
    es: fillLine(scene, node.model?.es, memory, "es"),
  };
}

function moveOn(scene, state, node) {
  const intent = node.intents[0];
  const memory = { ...state.memory };
  const model = modelLine(scene, node, memory).en;
  const lead = {
    en: sub(ENGINE_COPY.moveOn.en, { model }),
    es: sub(ENGINE_COPY.moveOn.es, { model }),
  };
  return {
    branch: "move-on",
    lines: [lead, advance(scene, state, intent.next)],
    expression: "listening",
  };
}

/**
 * One learner turn. Returns { branch, lines: [{en, es}], expression, recast, intentId, offerFrames, done } and records
 * both sides in state.transcript. An empty turn returns null and changes nothing.
 */
export function respond(scene, state, text) {
  const said = String(text || "").trim();
  if (!said || state.done) return null;
  const node = scene.nodes[state.node];
  const u = understand(said, node, scene.slots, { spanishWords: sceneSpanishWords(scene) });
  const studentTurn = { who: "student", text: said, branch: u.kind };
  state.transcript.push(studentTurn);
  let out;

  // The one follow-up has been asked: whatever comes back is combined with what was already said.
  if (state.pending && !["repair", "spanish"].includes(u.kind)) {
    const intent = state.pending.intent;
    const merged = { ...state.pending.filled };
    const again = understand(said, { intents: [intent] }, scene.slots);
    for (const [k, v] of Object.entries(again.ranked?.[0]?.filled || {})) merged[k] = v;
    const complete = (intent.requires || []).every((r) => merged[r]?.length);
    if (complete) u.kind = "match";
    u.best = { intent, filled: merged };
    if (!complete) u.kind = "move-on";
  }

  const recast = ["match", "partial"].includes(u.kind) ? findRecast(said) : null;
  const recastLine = recast
    ? { en: sub(ENGINE_COPY.recast.en, { echo: recast.echo }), es: "" }
    : null;

  if (u.kind === "match") {
    remember(state, u.best.filled);
    const reaction = line(scene, u.best.intent.reply, state.memory);
    const nextLine = advance(scene, state, u.best.intent.next);
    out = {
      branch: "match",
      intentId: u.best.intent.id,
      lines: [recastLine ? join(recastLine, reaction) : reaction, nextLine],
      expression: "happy",
    };
  } else if (u.kind === "partial" && !state.followedUp) {
    remember(state, u.best.filled);
    const missing = u.best.missing?.length ? u.best.missing : u.best.intent.requires;
    state.pending = { intent: u.best.intent, filled: u.best.filled || {} };
    state.followedUp = true;
    const ask = line(scene, scene.slots[missing[0]].ask, state.memory);
    out = {
      branch: "partial",
      intentId: u.best.intent.id,
      lines: [recastLine ? join(recastLine, ask) : ask],
      expression: "thinking",
    };
  } else if (u.kind === "repair") {
    const simpler = line(scene, node.simpler, state.memory);
    out = {
      branch: "repair",
      lines: [join(ENGINE_COPY.repairLead, simpler), ENGINE_COPY.framesOffer],
      expression: "listening",
      offerFrames: true,
    };
  } else if (u.kind === "spanish") {
    remember(state, u.best?.filled);
    const model = modelLine(scene, node, state.memory).en;
    out = {
      branch: "spanish",
      lines: [
        { en: sub(ENGINE_COPY.spanish.en, { model }), es: sub(ENGINE_COPY.spanish.es, { model }) },
      ],
      expression: "happy",
      model,
    };
  } else if (u.kind === "move-on" || (u.kind === "partial" && state.followedUp)) {
    remember(state, u.best?.filled);
    out = moveOn(scene, state, node);
  } else {
    state.strikes += 1;
    if (state.strikes >= 3) out = moveOn(scene, state, node);
    else if (u.kind === "unsure" && u.reason === "choice") {
      const [a, b] = u.best.filled[u.best.ambiguous];
      const name = u.best.ambiguous;
      const vars = (lang) => ({
        a: slotText(scene, name, [a], lang),
        b: slotText(scene, name, [b], lang),
      });
      out = {
        branch: "unsure",
        lines: [
          {
            en: sub(ENGINE_COPY.unsureChoice.en, vars("en")),
            es: sub(ENGINE_COPY.unsureChoice.es, vars("es")),
          },
        ],
        expression: "confused",
      };
    } else if (u.kind === "unsure") {
      out = {
        branch: "unsure",
        lines: [join(ENGINE_COPY.unsureWeak, line(scene, node.simpler, state.memory))],
        expression: "confused",
      };
    } else {
      const steer = line(scene, node.steer, state.memory);
      out =
        state.strikes >= 2
          ? {
              branch: "offtopic",
              lines: [steer, line(scene, node.simpler, state.memory), ENGINE_COPY.framesOffer],
              expression: "confused",
              offerFrames: true,
            }
          : { branch: "offtopic", lines: [steer], expression: "confused" };
    }
  }

  studentTurn.branch = out.branch;
  if (recast) studentTurn.recast = recast;
  for (const l of out.lines)
    state.transcript.push({ who: "character", en: l.en, es: l.es, branch: out.branch });
  return { ...out, recast, done: state.done };
}
