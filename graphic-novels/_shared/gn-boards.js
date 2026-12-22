/* Where the blank boards, banners and plates are in the drawings, so live lettering can sit inside them.
 *
 *   book -> frame -> { all: board }           every sign of the panel is set on that one board
 *                  { near: [board, ...] }   a sign goes to the board it was placed on or beside
 *                                            (a sign that is a row of labels puts one label on each)
 *                  { at: [[left %, top %], ...] }  no clear board: where each sign's plaque goes instead
 *   board = [left %, top %, width %, height %, 1 = light board (dark ink) | 0 = dark board (light ink)]
 *
 * A sign with no board here, or too long for it, is lettered on a plaque of its own (gn-cinema.js).
 */
export const BOARDS = {
  "axiom-city-vol-01-the-pattern-engine": {
    "p3-journal": { at: [[51, 32]] },
    "p5-door": { all: [36, 23, 28, 30, 0] },
    "p7-hall": { at: [[32, 9], [47, 9], [62, 9], [77, 9], [92, 9], [35, 84], [43.5, 84], [52, 84], [60.5, 84], [69, 84]] },
    "p13-locks": { at: [[34, 18], [50, 18], [66, 18], [50, 91]] },
    "p15-census": { all: [18.9, 11.0, 65.6, 68.7, 1] },
  },
  "axiom-city-vol-02-the-crooked-census": {
    "p5-logbook": { all: [23.5, 36, 22, 34, 1] },
    "p7-stakeout": { all: [41, 22, 18, 14, 1] },
    "p9-chart": { all: [39.2, 23.8, 22.1, 45.1, 1] },
    "p11-dev": { all: [18.4, 34.7, 16.1, 40.0, 1] },
    "p13-hearing": { all: [45.6, 26.2, 30.9, 45.1, 1] },
    "p15-party": { all: [10, 17, 68, 15, 1] },
    "p15-poster": { all: [27.9, 18.4, 42.6, 34.4, 1] },
    "p2-stall": { at: [[82, 13]] },
  },
  "axiom-city-vol-03-full-velocity": {
    "p2-banner": { all: [28, 11, 41, 15, 1] },
    "p3-tent": { all: [44, 58, 12, 20, 1] },
    "p3-recipe": { all: [24, 47, 24, 42, 1] },
    "p5-board": { all: [35.2, 36.8, 36.9, 22.7, 1] },
    "p11-sign": { all: [12.0, 25.3, 18.4, 46.3, 1] },
    "p15-finish": { all: [11, 30, 30, 15, 1] },
  },
  "axiom-city-vol-04-the-hundred-market": {
    "p2-market": { all: [12.0, 9.8, 77.9, 19.7, 0] },
    "p3-stall": { all: [50.7, 4.9, 40.1, 19.7, 1] },
    "p3-board": { all: [26, 82, 46, 12, 0] },
    "p5-tags": { near: [[9.5, 32, 12.5, 24, 1], [43.5, 32, 14, 33, 1], [80, 32, 11.5, 16, 1]] },
    "p15-permit": { all: [14.8, 33.1, 49.2, 40.5, 1] },
  },
  "axiom-city-vol-05-blueprint-for-brightside": {
    "p2-lot": { all: [14.3, 9.0, 77.4, 21.3, 0] },
    "p3-hargrove": { all: [77.9, 4.1, 16.6, 17.2, 1] },
    "p13-hall": { at: [[38, 16]] },
    "p15-reopen": { all: [2.8, 4.1, 94.5, 26.2, 0] },
  },
  "axiom-city-vol-06-the-expression-engine": {
    "p3-stairs": { all: [3.2, 28.7, 37.8, 67.2, 0] },
    "p11-gears": { near: [[18.9, 50.8, 12.9, 23.0, 1], [65.0, 44.3, 16.6, 28.7, 1]] },
    "p15-wake": { all: [45.6, 10.7, 20.3, 18.0, 1] },
    "p15-cold": { all: [41.0, 71.8, 18.0, 14.7, 1] },
    "p15-glitch": { at: [[50, 88]] },
  },
  "axiom-city-vol-07-below-zero": {
    "p3-thermo": { near: [[58.5, 20.5, 35.5, 24.6, 0]] },
    "p5-ledger": { near: [[10.1, 12.3, 10.6, 25.4, 1], [26.7, 12.3, 20.7, 24.6, 1], [53.5, 12.3, 20.7, 24.6, 1], [79, 10, 14, 28, 1]] },
  },
  "axiom-city-vol-08-the-balance-vault": {
    "p5-scale": { at: [[24, 11], [32, 11], [72, 11]] },
    "p9-lift": { all: [62.2, 25.4, 19.8, 45.1, 1] },
    "p11-gallery": { at: [[50, 9]], near: [[12.4, 20.5, 13.4, 28.7, 1], [32, 18, 8, 44, 1], [43, 18, 10, 44, 1], [59.0, 19.7, 12.4, 41.8, 1], [77.4, 19.7, 12.9, 41.8, 1]] },
    "p13-door": { all: [22.6, 23.8, 27.2, 47.5, 1] },
  },
  "axiom-city-vol-09-cause-and-effect": {
    "p13-hatch": { all: [42.9, 9.3, 17.5, 17.6, 1] },
    "p3-fans": { at: [[84, 14]] },
  },
  "axiom-city-vol-10-boundless": {
    "p3-festival": { all: [46.5, 24.6, 22.1, 50.0, 1] },
    "p5-card": { all: [35.2, 38.7, 29.5, 30.7, 1] },
    "p15-sunrise": { all: [0.8, 1.8, 98.4, 25.2, 0] },
  },
  "agent-academy-l6-1-snack-ops": {
    "p2-board": { all: [52, 15, 38, 28, 1] },
  },
  "agent-academy-l6-10-the-case-of-the-mixed-up-mix": {
    "p2-board": { all: [40.1, 20.5, 34.1, 68.0, 1] },
  },
  "agent-academy-l6-12-meet-on-the-rooftop": {
    "p2-screen": { all: [16, 18, 30, 12, 1] },
  },
  "agent-academy-l6-13-the-academy-gazette-scoop": {
    "p2-board": { all: [44.2, 25.4, 46.5, 58.2, 1] },
  },
  "agent-academy-l6-14-the-gadget-blueprint": {
    "p2-blueprint": { all: [48, 10, 34, 19, 0] },
  },
  "agent-academy-l6-15-the-spy-swap-meet": {
    "p2-bins": { all: [69.1, 23.0, 13.8, 36.1, 1] },
  },
  "agent-academy-l6-2-duel-of-the-decoders": {
    "p2-board": { all: [13, 9, 32, 17, 1] },
  },
  "agent-academy-l6-8-the-broken-code-machine": {
    "p3-board": { all: [58.3, 36.8, 33.1, 44.8, 1] },
  },
  "axiom-city-l6-3-the-power-dial": {
    "p2-board": { all: [43, 27, 18, 34, 0] },
  },
  "axiom-city-l6-4-the-order-lock": {
    "p2-board": { all: [38.7, 39.8, 18.9, 18.5, 0] },
  },
  "axiom-city-u1-e1-benchmark-and-brass": {
    "p3-journal": { all: [43, 18, 15, 20, 1] },
    "p5-door": { at: [[51, 34], [51, 48]] },
  },
  "axiom-city-u1-e2-sequences-and-cubes": {
    "p10-poster": { all: [36.9, 18.4, 48.4, 46.6, 1] },
    "p2-hall": { at: [null, [47, 92]] },
    "p8-core": { at: [[38, 20], [53, 20], [82, 16], [62, 90]] },
  },
  "axiom-city-u1-e3-the-pattern-engine": {
    "p3-forge": { all: [59.9, 36.1, 35.9, 45.1, 0] },
    "p5-gears": { near: [[18.9, 58.2, 9.2, 15.6, 1], [71.9, 50.0, 12.0, 21.3, 1]] },
    "p10-core": { near: [[40.1, 59.8, 18.0, 32.0, 0]] },
    "p12-online": { all: [24.4, 0.8, 48.8, 18.0, 1] },
    "p12-next": { all: [19.7, 6.1, 65.6, 60.1, 1] },
  },
  "axiom-city-u1-e4-exact-change": {
    "p1-crew": { all: [20.3, 2.8, 51.2, 43.5, 1] },
    "p2-hall": { all: [47.5, 17, 25, 38, 0] },
    "p3-floor": { all: [30.9, 18.9, 41.0, 35.2, 1] },
    "p5-tag": { all: [71.0, 36.9, 15.7, 45.1, 1] },
    "p7-bags": { all: [72.8, 7.4, 24.0, 27.0, 1] },
    "p9-receipt": { all: [35.5, 81.1, 22.1, 12.3, 1] },
    "p10-audit": { all: [43, 41, 27, 40, 0] },
    "p12-win": { all: [25.5, 5, 49, 13, 1] },
    "p12-next": { all: [9.0, 16.0, 82.8, 46.6, 1] },
  },
  "axiom-city-u10-e1-festival-to-night-market": {
    "p2-message": { all: [46, 52, 12, 26, 1] },
    "p3-grounds": { all: [31.3, 20.5, 28.6, 50.8, 1] },
    "p5-card": { all: [17.2, 19.0, 67.2, 53.4, 1] },
  },
  "axiom-city-u10-e2-brightside-to-boundless": {
    "p2-lot": { all: [62.2, 15.6, 32.3, 19.7, 1] },
    "p4-grid": { near: [[74.2, 10.7, 25.3, 31.1, 0]] },
    "p8-city": { all: [14, 77, 72, 8.5, 1] },
  },
  "axiom-city-u2-e1-the-question-machine": {
    "p3-form": { near: [[37, 15, 26, 12, 1]] },
    "p5-harbor": { all: [31, 2, 16, 18, 1] },
    "p8-demo": { all: [31, 17, 40, 34, 0] },
    "p9-showdown": { at: [[50, 14]] },
    "p11-revised": { all: [5, 1, 90, 15, 0] },
    "p2-board": { at: [[80, 12]] },
  },
  "axiom-city-u2-e2-the-middle-of-everything": {
    "p2-plaza": { at: [[20, 16]] },
    "p7-poster": { all: [16.1, 17.2, 20.7, 58.2, 1] },
  },
  "axiom-city-u2-e3-fair-shares": {
    "p9-poster": { all: [46.1, 23.1, 23.5, 56.5, 1] },
  },
  "axiom-city-u2-e4-the-honest-number": {
    "p2-hall": { near: [[63.1, 49.2, 9.7, 29.5, 1]] },
    "p3-stall": { at: [[50, 88]] },
    "p8-chamber": { all: [25.8, 27.0, 12.9, 20.5, 1] },
    "p11-poster": { all: [27, 70, 46, 10, 1] },
    "p7-library": { at: [[50, 24]] },
  },
  "axiom-city-u3-e1-mix-and-measure": {
    "p3-table": { at: [[52, 16]] },
    "p5-track": { all: [76.5, 25.0, 16.1, 31.5, 1] },
    "p7-roster": { at: [[60, 14]] },
    "p11-win": { all: [32.7, 29.5, 39.6, 17.2, 1] },
    "p11-plans": { all: [36.9, 11.0, 45.1, 66.3, 1] },
    "p9-order": { at: [[53, 14]] },
  },
  "axiom-city-u3-e2-the-scaling-stage": {
    "p2-station": { all: [76, 52, 12, 28, 1] },
    "p3-notebook": { all: [44, 14, 26, 42, 1] },
    "p7-board": { all: [56.7, 18.0, 25.3, 44.3, 1] },
    "p12-kofi": { all: [20, 68, 60, 22, 1] },
  },
  "axiom-city-u3-e3-across-the-line": {
    "p3-tent": { at: [[50, 14]] },
    "p11-certified": { all: [12, 2, 73, 10, 1] },
    "p11-start": { all: [0.8, 11.0, 98.4, 18.4, 1] },
    "p5-chart": { at: [[36, 16]] },
    "p7-paint": { at: [[34, 16], [68, 16]] },
    "p9-form": { at: [[50, 82]] },
  },
  "axiom-city-u4-e1-per-hundred": {
    "p2-ladder": { all: [21, 4, 58, 13, 0] },
    "p7-stall": { all: [46, 9, 29, 17, 1] },
    "p9-bell": { all: [36.4, 28.7, 26.3, 51.6, 1] },
    "p11-win": { all: [27, 2, 42, 11, 1] },
    "p11-sign": { all: [33.6, 23.3, 36.9, 8.6, 1] },
  },
  "axiom-city-u4-e2-find-the-whole": {
    "p7-stalls": { near: [[20, 72, 16, 18, 1], [75, 71, 16, 18, 0]] },
    "p10-goal": { near: [[32.7, 31.1, 22.1, 40.2, 1]] },
    "p12-chalk": { all: [5.5, 0.8, 85.7, 14.8, 0] },
  },
  "axiom-city-u5-e1-floor-plans": {
    "p9-quote": { all: [58, 42, 30, 38, 1] },
  },
  "axiom-city-u5-e2-solid-ground": {
    "p7-fence": { all: [35.5, 23.0, 39.6, 47.5, 1] },
    "p11-slab": { all: [32.7, 70.5, 35.5, 27.0, 1] },
    "p8-deck": { at: [null, [33, 55]] },
  },
  "axiom-city-u5-e3-wrap-it-up": {
    "p9-flyer": { all: [28.6, 40.7, 16.6, 39.8, 1] },
    "p12-open": { all: [22, 15, 57, 15, 1] },
  },
  "axiom-city-u6-e1-split-the-glitch": {
    "p5-card": { all: [42.4, 33.3, 17.1, 25.9, 1] },
    "p8-board": { at: [[50, 14]] },
    "p9-inner": { all: [8.3, 9.0, 27.2, 33.6, 1] },
    "p7-scrawl": { at: [[48, 88]] },
  },
  "axiom-city-u6-e2-the-power-ring": {
    "p3-board": { all: [54.4, 25.9, 17.5, 51.9, 0] },
    "p5-lock": { at: [[50, 10]] },
    "p7-plate": { all: [25, 28, 49, 42, 1] },
  },
  "axiom-city-u6-e3-the-twin-doors": {
    "p7-keyway": { near: [[46.1, 18.0, 28.6, 33.6, 1]] },
  },
  "axiom-city-u7-e1-lights-out": {
    "p3-steps": { at: [null, [80, 20]] },
    "p5-ledger": { near: [[16.8, 13, 16.6, 32, 1], [33.6, 13, 16.6, 32, 1], [50.6, 13, 16.6, 32, 1], [67.4, 13, 16.6, 26, 1]] },
  },
  "axiom-city-u7-e2-signal-in-the-snow": {
    "p2-tunnel": { all: [33, 14, 43, 38, 0] },
  },
  "axiom-city-u7-e3-the-grid-map": {
    "p8-hall": { all: [6.6, 3.7, 88.5, 23.9, 0] },
    "p6-ring": { at: [null, null, [14, 62], [87, 62]] },
  },
  "axiom-city-u8-e3-the-fog-gallery": {
    "p2-lift": { near: [[17.1, 27.0, 18.9, 24.6, 0]] },
    "p4-gallery": { near: [[37.8, 33.6, 24.4, 24.6, 0]] },
  },
  "axiom-city-u9-e1-lines-that-talk": {
    "p3-fans": { all: [76.5, 31.1, 16.1, 25.4, 0] },
    "p5-graph": { at: [null, [27, 10]] },
  },
  "dungeon-delvers-l7-6-the-rope-bridge": {
    "p2-map": { at: [[78, 58]] },
  },
  "dungeon-delvers-l7-7-design-your-dungeon-room": {
    "p2-pins": { all: [14, 24, 42, 16, 1] },
  },
  "mars-colony-alpha-l9-2-the-rover-trail": {
    "p3-board": { all: [59.0, 21.3, 29.5, 50.0, 1] },
  },
  "screamline-park-l8-1-the-is-it-true-booth": {
    "p3-board": { all: [41.0, 18.0, 29.0, 55.7, 0] },
  },
  "screamline-park-l8-2-the-wobbly-balance-ride": {
    "p4-beam": { all: [39, 32, 23, 14, 1] },
  },
  "screamline-park-l8-4-the-height-rule-hall": {
    "p3-sign": { at: [[36, 20]] },
    "p4-board": { all: [24.4, 27.9, 21.2, 38.5, 0] },
  },
  "screamline-park-l8-5-the-sign-shop": {
    "p3-shop": { all: [55.3, 37.7, 38.2, 41.8, 1] },
  },
  "screamline-park-l8-6-the-coaster-queue": {
    "p5-board": { all: [33.5, 21, 12, 38, 1] },
  },
  "axiom-city-u8-e1-the-antechamber": {
    "p5-scale": { at: [[25, 38], [35, 38], [73, 38]] },
  },
};
