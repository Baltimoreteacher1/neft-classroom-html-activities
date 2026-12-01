// Shared Teacher Studio flag checks for BCPSS language-lab features that are not their own kind
// file (say_it_back.js hosts its own copy of this exact pattern; this hosts the rest - language
// studio AND the Writing Lab and vocabulary surfaces, which import makeFlagCheck directly rather
// than duplicating it, since the pattern is identical everywhere it's used). Same precedence
// everywhere: an explicit `overrides` value (tests) > the teacher's local device toggle (set from
// a Teacher Studio checkbox) > the committed registry default. Every key here ships dark
// (default: false in shared/flags/registry.js) — see isSayItBackEnabled's doc comment for why.
import registry from "../../../shared/flags/registry.js";

export function makeFlagCheck(key) {
  const localKey = `bcpss:flag:${key}`;
  function readLocalOverride() {
    try {
      const raw = localStorage.getItem(localKey);
      if (raw === "true") return true;
      if (raw === "false") return false;
    } catch {
      /* storage blocked: behave as if no override was set */
    }
    return null;
  }
  function setLocalOverride(value) {
    try {
      if (value == null) localStorage.removeItem(localKey);
      else localStorage.setItem(localKey, String(Boolean(value)));
    } catch {
      /* storage blocked: the toggle has no effect, same as leaving it unset */
    }
  }
  function isEnabled(overrides = {}) {
    if (typeof overrides?.[key] === "boolean") return overrides[key];
    const local = readLocalOverride();
    if (typeof local === "boolean") return local;
    const entry = registry.flags.find((f) => f.key === key);
    return Boolean(entry?.default);
  }
  return { key, isEnabled, setLocalOverride, readLocalOverride };
}

export const WHY_THATS_TRICKY_FLAG_KEY = "why_thats_tricky";
export const whyThatsTricky = makeFlagCheck(WHY_THATS_TRICKY_FLAG_KEY);

export const FADING_FRAMES_FLAG_KEY = "fading_frames";
export const fadingFramesFlag = makeFlagCheck(FADING_FRAMES_FLAG_KEY);

export const LISTENING_LADDER_FLAG_KEY = "listening_ladder";
export const listeningLadderFlag = makeFlagCheck(LISTENING_LADDER_FLAG_KEY);

export const STRONGER_AND_CLEARER_FLAG_KEY = "stronger_and_clearer";
export const strongerAndClearerFlag = makeFlagCheck(STRONGER_AND_CLEARER_FLAG_KEY);

export const WORD_RETURN_FLAG_KEY = "word_return";
export const wordReturnFlag = makeFlagCheck(WORD_RETURN_FLAG_KEY);

export const COGNATE_LENS_FLAG_KEY = "cognate_lens";
export const cognateLensFlag = makeFlagCheck(COGNATE_LENS_FLAG_KEY);

export const LANGUAGE_SNAPSHOT_FLAG_KEY = "language_snapshot";
export const languageSnapshotFlag = makeFlagCheck(LANGUAGE_SNAPSHOT_FLAG_KEY);

export const LOOK_FORS_CARD_FLAG_KEY = "look_fors_card";
export const lookForsCardFlag = makeFlagCheck(LOOK_FORS_CARD_FLAG_KEY);

export const LANGUAGE_MOVE_PASSPORT_FLAG_KEY = "language_move_passport";
export const languageMovePassportFlag = makeFlagCheck(LANGUAGE_MOVE_PASSPORT_FLAG_KEY);
