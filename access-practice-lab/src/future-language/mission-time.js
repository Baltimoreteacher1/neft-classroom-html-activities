// About how long a mission takes in class. A planning estimate by kind of mission, not a measurement; the page says "about".

const MINUTES = { worlds: 15, encounters: 15, voice: 15, simulations: 25, director: 25, council: 25 };
/** Kindergarten and Grade 1 missions are short. */
export const missionMinutes = (m) =>
  m.gradeBand === "K" || m.gradeBand === "1" ? 10 : MINUTES[m.system] || 15;
