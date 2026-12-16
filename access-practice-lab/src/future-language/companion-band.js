// The Future Language Lab opens two apps that keep their own grade band: the Learning Studios (/studios, key
// "lp-progress-v1") and WorldQuest (key "worldquest_language_adventures_v1"). Neither reads ?grades=, so a student
// who chose Grades 6-8 here landed in Grades 3-5 there. Before the student follows a link into either one, the lab
// writes its band into both keys (same origin, so one localStorage). Only the band is touched; every other saved
// field is kept. Both apps cover 3-5 and 6-8 only, so any other band leaves them alone.

export const STUDIOS_KEY = "lp-progress-v1";
export const WORLDQUEST_KEY = "worldquest_language_adventures_v1";
const SHARED_BANDS = new Set(["3-5", "6-8"]);

const readObject = (store, key) => {
  try {
    const value = JSON.parse(store.getItem(key) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
};

/** The two records after the band is written in, or null when there is nothing to write. Pure. */
export function companionBandRecords(band, store) {
  if (!SHARED_BANDS.has(band)) return null;
  const studios = readObject(store, STUDIOS_KEY);
  const wq = readObject(store, WORLDQUEST_KEY);
  const wqProfile = wq.profile && typeof wq.profile === "object" ? wq.profile : {};
  if (studios.band === band && wqProfile.gradeBand === band) return null;
  return {
    [STUDIOS_KEY]: { ...studios, band },
    [WORLDQUEST_KEY]: { ...wq, profile: { ...wqProfile, gradeBand: band } },
  };
}

/** Write the lab's band into the two companion apps. Storage that is blocked or full is not an error. */
export function syncCompanionBand(band, store = globalThis.localStorage) {
  if (!store) return;
  try {
    const records = companionBandRecords(band, store);
    if (!records) return;
    for (const [key, value] of Object.entries(records)) store.setItem(key, JSON.stringify(value));
  } catch {
    /* private browsing or quota: the apps keep their own band */
  }
}
