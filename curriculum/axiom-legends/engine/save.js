const SAVE_KEY = "axiom-legends-v1";

const DEFAULTS = {
  v: 1,
  lang: "en",
  character: { body: 0, color: 0 },
  settings: { assist: false, speak: false, motion: "auto", mute: false, colorblind: false },
  missions: {},
};

export function emptySave() {
  return structuredClone(DEFAULTS);
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw);
    return {
      ...emptySave(),
      ...parsed,
      character: { ...DEFAULTS.character, ...parsed.character },
      settings: { ...DEFAULTS.settings, ...parsed.settings },
      missions: parsed.missions && typeof parsed.missions === "object" ? parsed.missions : {},
    };
  } catch {
    return emptySave();
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* private mode: play continues in memory */
  }
}

export function missionSave(save, id) {
  return (
    save.missions[id] || {
      round: 0,
      salt: 0,
      hints: 0,
      attempts: 0,
      transferClear: false,
      done: false,
      relic: false,
      tags: [],
    }
  );
}
