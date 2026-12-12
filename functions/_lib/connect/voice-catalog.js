export const PREVIEW = Object.freeze({
  en: "Read the directions and say your idea aloud. What evidence supports it? Take your time. You can listen again, revise your answer, or ask for help.",
  es: "Lee las instrucciones y di tu idea en voz alta. ¿Qué evidencia la apoya? Tómate tu tiempo. Puedes volver a escuchar, revisar tu respuesta o pedir ayuda.",
});

// Source: ui.listenDo in tools/lp/data/missions/grades-6-8/community-garden.json.
// The voicemail is spoken by a fictional character and stays in its original voice.
const DIRECTIONS = Object.freeze({
  en: "Listen to or read Ms. Rivera's message. Then answer two questions about what is clear and what is not.",
  es: "Escucha o lee el mensaje de la Sra. Rivera. Después responde dos preguntas sobre lo que está claro y lo que no.",
});

export function lookupVoiceSegment({ activityId, segmentId, contentVersion, locale }) {
  if (
    activityId !== "grades-6-8-mission-community-garden" ||
    segmentId !== "listening-directions" ||
    contentVersion !== "1" ||
    !Object.hasOwn(DIRECTIONS, locale)
  )
    return null;
  return DIRECTIONS[locale];
}
