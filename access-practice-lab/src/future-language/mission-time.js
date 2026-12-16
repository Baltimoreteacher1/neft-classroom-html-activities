// About how long a mission takes in class. A planning estimate by kind of mission, not a measurement; the page says "about".

const MINUTES = { worlds: 15, encounters: 15, voice: 15, simulations: 25, director: 25, council: 25 };
// Listen-loop missions with their own length (loop-seq.js): the garden is a play path under 4 minutes.
const OWN_MINUTES = { "fs35-robot-lab": 15, "wk-sunny-garden": 4, "w1-school-garden": 4 };

/** Kindergarten and Grade 1 missions are short. */
export const missionMinutes = (m) =>
  OWN_MINUTES[m.id] || (m.gradeBand === "K" || m.gradeBand === "1" ? 10 : MINUTES[m.system] || 15);
