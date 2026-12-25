const KEY = "dovy-adventures-v2";
const blank = () => ({ pages: {}, solved: {}, flags: {}, cores: [], sound: false, lab: [] });

let data = blank();
try {
  data = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
} catch {
  // Private browsing or a damaged record: start fresh and keep playing.
}

export const state = () => data;

export function save(change) {
  change(data);
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Saving is a convenience; the story still works without it.
  }
}

export function reset() {
  save((d) => Object.assign(d, blank()));
}
