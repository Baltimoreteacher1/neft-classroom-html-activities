// The last two moves of the investigation loop, revise and apply, as optional writing under each
// investigation. Saved as extra keys in state.notes; progress never counts them.
// Units 2–9 only. Units 1 and 10 stay as they are.

const MOVES = [
  {
    id: 'revise',
    label: 'Revise: what would I change in my explanation?',
    hint: 'Test one more setting first. “At first I thought ___, but ___, so now ___.”',
    report: 'revision',
  },
  {
    id: 'apply',
    label: 'Apply: where else would this work?',
    hint: '“This also works for ___ because ___.” Or: “It does not work for ___ because ___.”',
    report: 'new situation',
  },
];

const hasLoop = (lab) => lab.unit >= 2 && lab.unit <= 9;
const key = (move, i) => `investigate-${move.id}-${i}`;

/** Markup for one investigation. It starts open when the student already wrote something. */
export function loopFields(lab, state, i, textArea) {
  if (!hasLoop(lab)) return '';
  const open = MOVES.some((move) => String(state.notes[key(move, i)] || '').trim());
  return `<details class="studio-how inv-loop"${open ? ' open' : ''}><summary>Revise and apply (optional)</summary>${MOVES.map((move) => textArea(key(move, i), move.label, move.hint)).join('')}</details>`;
}

/** Headings for the download and print report. */
export function loopLabels(lab) {
  if (!hasLoop(lab)) return {};
  return Object.fromEntries(
    lab.investigate.flatMap((_, i) => MOVES.map((move) => [key(move, i), `Investigation ${i + 1}, ${move.report}`])),
  );
}
