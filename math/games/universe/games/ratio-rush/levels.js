// Ratio Rush — level data and world construction. No DOM.
//
// Distances are in miles and time in minutes; one simulated minute is 60
// ticks (one second of play), and one mile is MI pixels. Three lanes: 0 is the
// main line, 1 the upper track, 2 the lower track.
//
// A maintenance cart patrols [x0, x1] on the main line; its crossovers sit at least
// 0.8 mi outside that patrol so the train can always pass it on the side track.
//
// Stops (where the train halts and a console opens):
//   couple   set your gear ratio d : t; you and a partner train leave together
//            and the coupling crane at x + span links you only if you arrive
//            at the same moment (equivalent rates)
//   junction work out how many minutes each branch takes and post both times;
//            a gate at the end of each branch opens at exactly the minute
//            posted for it, and the station lets in whoever arrives first
//   depot    load charge cells for the next leg; efficiency is d miles per
//            t cells; the train rolls until the charge is spent, so too few
//            stops it short of the charger and too many carries it past
//
// Junctions and depots hold several `forms` (sets of numbers). A miss brings in
// the next one, so a time read off a failed run, or a string of guesses, does
// not open the line: the method does.

export const MI = 80;
export const LANE_Y = [420, 300, 540];
export const TICKS_PER_MIN = 60;

const couple = (id, x, span, partner, dOptions, tMax, name) => ({
  id,
  kind: "couple",
  x,
  lane: 0,
  span,
  partner,
  dOptions,
  tMax,
  name,
});
/** A branch: `len` miles at a limit of d miles every t minutes. */
const br = (len, d, t) => ({ len, rate: { d, t } });
/** `forms`: [upper, lower] pairs. */
const junction = (id, x, span, forms) => ({
  id,
  kind: "junction",
  x,
  lane: 0,
  span,
  forms: forms.map(([upper, lower]) => ({ upper, lower })),
});
/** `forms`: motors, d miles for every t cells. */
const depot = (id, x, span, rates) => ({
  id,
  kind: "depot",
  x,
  lane: 0,
  span,
  forms: rates.map(([d, t]) => ({ rate: { d, t } })),
});

export const LEVELS = [
  {
    id: "coupling-run",
    lesson: "3-3",
    len: 44,
    start: 1,
    stops: [
      couple("c1", 4, 6, { d: 3, t: 2 }, [2, 4, 6, 8], 8, "Juniper"),
      couple("c2", 16, 10, { d: 5, t: 4 }, [10, 15, 20], 16, "Maple"),
      couple("c3", 31, 8, { d: 6, t: 8 }, [3, 9, 12], 16, "Cedar"),
    ],
    carts: [{ lane: 0, x0: 12.5, x1: 14.5, x: 13, dir: 1 }],
    crossovers: [11.4, 15.6],
    side: [{ lane: 1, x0: 11, x1: 16 }],
    exit: 43,
  },
  {
    id: "junction-run",
    lesson: "3-5",
    len: 46,
    start: 1,
    stops: [
      junction("j1", 4, 8, [
        [br(12, 8, 3), br(10, 5, 2)],
        [br(15, 6, 2), br(14, 7, 3)],
        [br(9, 6, 3), br(16, 8, 2)],
        [br(18, 9, 2), br(10, 4, 2)],
      ]),
      junction("j2", 18, 8, [
        [br(15, 6, 2), br(12, 2, 1)],
        [br(14, 4, 1), br(12, 8, 2)],
        [br(20, 8, 2), br(9, 3, 2)],
        [br(10, 4, 2), br(18, 8, 2)],
      ]),
      junction("j3", 32, 8, [
        [br(20, 10, 3), br(22, 8, 2)],
        [br(16, 8, 3), br(15, 6, 3)],
        [br(21, 6, 2), br(13, 4, 2)],
        [br(21, 9, 3), br(10, 4, 3)],
      ]),
    ],
    carts: [{ lane: 0, x0: 14.2, x1: 15.8, x: 15, dir: 1 }],
    crossovers: [13.2, 16.8],
    side: [{ lane: 1, x0: 12.8, x1: 17.2 }],
    exit: 45,
  },
  {
    id: "charge-line",
    lesson: "3-8",
    len: 54,
    start: 1,
    budget: 24,
    stops: [
      depot("d1", 3, 15, [[5, 2], [3, 2], [5, 3], [5, 4]]),
      depot("d2", 20, 12, [[3, 1], [4, 3], [3, 2], [6, 5]]),
      depot("d3", 34, 14, [[7, 4], [7, 3], [2, 1], [7, 5]]),
    ],
    carts: [{ lane: 0, x0: 50.5, x1: 51.8, x: 51, dir: 1 }],
    crossovers: [49.6, 52.7],
    side: [{ lane: 1, x0: 49.2, x1: 53.1 }],
    exit: 53.5,
  },
];

/** Build the world for a level. */
export function createWorld(index, seed) {
  const L = LEVELS[index];
  return {
    rng: seed >>> 0 || 1,
    tick: 0,
    level: index,
    len: L.len,
    // the player's locomotive
    train: {
      x: L.start,
      lane: 0,
      v: 0,
      face: 1,
      mode: "drive",
      laneT: 0,
      from: 0,
      bump: 0,
    },
    stops: L.stops.map((s) => ({
      ...s,
      ...(s.forms ? JSON.parse(JSON.stringify(s.forms[0])) : {}),
      form: 0,
      done: 0,
      tries: 0,
      misses: 0,
      ran: 0, // 1 once the current settings have been run: only then are results shown
      posted: null, // junction: the minutes the student posted, { upper, lower }
      // couple: the gear the student set; junction: the branch; depot: cells
      gear: s.kind === "couple" ? { d: s.dOptions[0], t: 1 } : null,
      branch: s.kind === "junction" ? 0 : null,
      cells: s.kind === "depot" ? 0 : null,
    })),
    run: null,
    carts: L.carts.map((c) => ({ ...c })),
    crossovers: L.crossovers.slice(),
    side: L.side.map((s) => ({ ...s })),
    budget: L.budget ?? -1,
    supply: L.budget ?? -1, // what a supply car brings the line back to
    exit: L.exit,
    done: 0,
  };
}
