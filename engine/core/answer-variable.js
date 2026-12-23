// A table key such as "12t" names a variable its own row introduces ("t = number
// of tickets"). A bare "12" answers a different question, although the shared
// matcher would drop the letter as a unit. A unit the row never uses on its own
// ("0.946 L") stays optional.
export const lacksRowVariable = (input, keys, givens) =>
  keys.some((key) => {
    const letter = /^-?\d+(?:\.\d+)?([a-z])$/i.exec(String(key).trim())?.[1];
    if (!letter) return false;
    const alone = new RegExp("(?<![a-z])" + letter + "(?![a-z])", "i");
    return givens.some((given) => alone.test(String(given))) && !alone.test(String(input));
  });
