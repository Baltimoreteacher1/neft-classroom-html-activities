/** The short game skips the second solo round and keeps the shared finish. */
export function gameFlow({ quick, rounds, story, intro, team, reveal, party }) {
  return [story, () => intro(rounds[0]), ...(quick ? [] : [() => intro(rounds[1])]), team, reveal, party];
}
