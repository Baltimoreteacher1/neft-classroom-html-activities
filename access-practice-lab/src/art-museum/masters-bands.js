// Meet the Artists: which grade bands each artwork is picked for. A pick is shown first and marked in the gallery for
// that band; every artwork stays open to every band. Chosen for what tends to hold each age: animals, bright colour
// and one clear subject for K–2; stories, patterns and how-it-was-made for 3–5; history, power, belief and point of
// view for 6–8. tools/art-museum-masters.test.mjs checks every artwork has a pick and every band has enough of them.
const Y = ["K", "1", "2-3"];
export const BAND_PICKS = Object.freeze({
  // Collection 1 (masters-data-a.js, masters-data-b.js)
  "hokusai-wave": ["2-3", "3-5", "6-8"],
  "vangogh-starry": ["K", "1", "2-3", "3-5"],
  "monet-bridge": Y,
  "vermeer-milkmaid": ["3-5", "6-8"],
  "bruegel-hunters": ["2-3", "3-5"],
  "leonardo-mona": ["3-5", "6-8"],
  "rousseau-tiger": Y,
  "cassatt-bath": ["K", "1"],
  "kandinsky-8": ["1", "2-3", "3-5"],
  "afklint-7": ["6-8"],
  "lange-mother": ["6-8"],
  "posada-catrina": ["3-5", "6-8"],
  "friedrich-wanderer": ["6-8"],
  "qingming-street": ["3-5", "6-8"],
  "nebamun-tomb": ["2-3", "3-5"],
  "exekias-dice": ["3-5", "6-8"],
  "rodin-thinker": ["3-5", "6-8"],
  "bayeux-comet": ["3-5", "6-8"],
  "gayumars-court": ["6-8"],
  "tanner-banjo": ["3-5", "6-8"],
  "velasco-valley": ["6-8"],
  "homer-whip": ["1", "2-3", "3-5"],
  "mccay-nemo": ["K", "1", "2-3", "3-5"],
  "mansur-turkey": Y,
  // Collection 2, picked for K–2 (masters-data-c.js)
  "durer-hare": Y,
  "cassatt-armchair": Y,
  "jakuchu-rooster": Y,
  "hicks-kingdom": Y,
  "marc-bull": ["K", "1"],
  "havell-duck": Y,
  "egypt-cat": ["K", "1", "2-3", "3-5"],
  // Collection 2, picked for 3–5 (masters-data-d.js)
  "arcimboldo-vertumnus": ["1", "2-3", "3-5"],
  "acoma-parrot": ["1", "2-3", "3-5"],
  "seurat-jatte": ["2-3", "3-5"],
  "benin-plaque": ["3-5", "6-8"],
  "kim-ssireum": ["2-3", "3-5"],
  "hiroshige-shower": ["3-5", "6-8"],
  "bonheur-lion": ["K", "1", "2-3", "3-5"],
  "powers-quilt": ["2-3", "3-5"],
  // Collection 2, picked for 6–8 (masters-data-e.js)
  "fan-travelers": ["6-8"],
  "caillebotte-rain": ["3-5", "6-8"],
  "ilkhanid-mihrab": ["3-5", "6-8"],
  "moche-portrait": ["3-5", "6-8"],
  "tlingit-blanket": ["3-5", "6-8"],
  "aztec-stone": ["6-8"],
  "varma-musicians": ["6-8"],
  "kuniyoshi-skeleton": ["6-8"],
  "lewis-arrowmaker": ["3-5", "6-8"],
});
