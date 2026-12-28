/** A key idea's lead sentence and its numbered points. Splits only where the numbering runs 1., 2., 3., so a
 *  sentence that merely ends in a number ("…fit in 4.") stays whole. */
export function numberedParts(text) {
  let next = 1;
  return text.split(/\s(?=\d+\.\s)/).reduce((out, piece) => {
    if (piece.startsWith(`${next}. `)) {
      next++;
      out.push(piece);
    } else if (out.length) out[out.length - 1] += ` ${piece}`;
    else out.push(piece);
    return out;
  }, []);
}
