// TWR Sentence X-Ray, hand-marked parts: the model sentences the rules in xray.js cannot read on their own (very
// short K-1 sentences, summaries, kernel-and-expansion pairs). Keyed by set id; each entry is [phrase, role] in
// reading order, and every phrase must appear in that set's learn.model (tools/twr-xray.test.mjs checks it).
export const XRAY_MARKS = Object.freeze({
  "k-expand-1": [
    ["The green frog", "who"],
    ["jumps", "does"],
    ["in the pond", "where"],
  ],
  "k-expand-2": [
    ["The kids", "who"],
    ["sing", "does"],
    ["in the room", "where"],
    ["after lunch", "when"],
  ],
  "k-expand-3": [
    ["Mom", "who"],
    ["cooks soup", "does"],
    ["for lunch", "when"],
    ["at home", "where"],
  ],
  "g1-expand-1": [
    ["The red bird", "who"],
    ["sings", "does"],
    ["in the tree", "where"],
    ["every morning", "when"],
  ],
  "g1-expand-2": [
    ["The mail carrier", "who"],
    ["walks", "does"],
    ["down our street", "where"],
    ["every afternoon", "when"],
  ],
  "g1-expand-3": [
    ["We", "who"],
    ["count the blue blocks", "does"],
    ["on the rug", "where"],
    ["today", "when"],
  ],
  "g23-expand-1": [
    ["Bees buzz", "kernel"],
    ["Early in the morning", "when"],
    ["around the garden flowers", "where"],
  ],
  "g23-expand-2": [
    ["People shop", "kernel"],
    ["On Saturday", "when"],
    ["at the farmers market", "where"],
    ["for fresh food", "why"],
  ],
  "g23-expand-3": [
    ["Mia paints", "kernel"],
    ["After lunch", "when"],
    ["on the school wall", "where"],
  ],
  "g35-expand-2": [
    ["Farmers sold vegetables", "kernel"],
    ["in the town square", "where"],
    ["before the sun rose", "when"],
  ],
  "g68-expand-1": [
    ["Last summer", "when"],
    ["researchers measured the glacier", "kernel"],
    ["in Alaska", "where"],
    ["to learn how fast it is thinning", "why"],
  ],
  "g68-expand-2": [
    ["Over two thousand years ago", "when"],
    ["Romans built aqueducts", "kernel"],
    ["across their empire", "where"],
    ["so growing cities could have fresh water", "why"],
  ],
  "g68-expand-3": [
    ["When the lights came on", "when"],
    ["Leila walked", "kernel"],
    ["onto the stage in the town square", "where"],
  ],
  "k-sentence-sense-1": [
    ["The frog", "who"],
    ["hops", "does"],
  ],
  "k-sentence-sense-2": [
    ["The teacher", "who"],
    ["reads", "does"],
  ],
  "k-sentence-sense-3": [
    ["The rain", "who"],
    ["falls", "does"],
  ],
  "g1-sentence-sense-1": [
    ["The ants", "who"],
    ["carry food to the nest", "does"],
  ],
  "g1-sentence-sense-2": [
    ["The firefighter", "who"],
    ["drives the red truck", "does"],
  ],
  "g1-sentence-sense-3": [
    ["A triangle", "who"],
    ["has three sides", "does"],
  ],
  "g23-sentence-sense-1": [
    ["The bat", "who"],
    ["sleeps upside down all day", "does"],
  ],
  "g23-sentence-sense-2": [
    ["The librarian", "who"],
    ["helps children find good books", "does"],
  ],
  "g23-sentence-sense-3": [
    ["A square", "who"],
    ["has four equal sides", "does"],
  ],
  "g35-sentence-sense-2": [
    ["The Nile River", "who"],
    ["flooded every year and left rich soil on its banks", "does"],
  ],
  "g35-sentence-sense-3": [
    ["A denominator", "who"],
    ["tells how many equal parts make up the whole", "does"],
  ],
  "g68-sentence-sense-2": [
    ["Merchants", "who"],
    ["carried silk and spices along the Silk Road for more than a thousand years", "does"],
  ],
  "g68-sentence-sense-3": [
    ["Nadia", "who"],
    ["climbed the spiral staircase", "does"],
    ["while the storm shook the old lighthouse", "when"],
  ],
  "g1-summarize-1": [
    ["Ants", "who"],
    ["build nests underground and store food in them", "key"],
  ],
  "g1-summarize-2": [
    ["Farmers", "who"],
    ["grow food and sell it to people in town", "key"],
  ],
  "g1-summarize-3": [
    ["Coins and bills", "who"],
    ["are money that people use to buy things", "key"],
  ],
  "g23-summarize-2": [
    ["A library", "who"],
    ["is a place where people borrow books for free", "key"],
  ],
  "g23-summarize-3": [
    ["A clock", "who"],
    ["has two hands that show the hours and the minutes", "key"],
  ],
  "g35-summarize-1": [
    ["Frogs", "who"],
    ["grow from eggs into tadpoles and then into adult frogs", "key"],
  ],
  "g35-summarize-2": [
    ["Libraries", "who"],
    ["lend books and offer programs that help a whole community learn", "key"],
  ],
  "g35-summarize-3": [
    ["Jin", "who"],
    ["found a lost kitten and brought it back to its owner", "key"],
  ],
  "g68-summarize-1": [
    ["Glaciers", "who"],
    ["are slow-moving masses of ice that carve and widen valleys as they flow", "key"],
  ],
  "g68-summarize-2": [
    ["Gutenberg's printing press", "who"],
    ["made books cheaper and more common", "key"],
    ["which helped ideas spread", "result"],
  ],
  "g68-summarize-3": [
    ["Teo", "who"],
    ["an apprentice ready to quit", "appositive"],
    ["keeps trying after learning that his teacher also began with mistakes", "key"],
  ],
});
