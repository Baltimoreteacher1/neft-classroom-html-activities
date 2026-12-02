// Turn a device's saved practice into the per-activity values a completion code carries. Pure: the lab passes in how to
// read a record and whether an activity counts as complete. Only work saved at or after `start` counts, so a device that
// was used by someone else earlier does not hand the next student a finished set.
import { RESULT, resultFromBand } from "./code.js";

/**
 * @param {{ ids: string[], start: number, resultOf: (id: string) => { date?: string, band?: string, practiceBand?: string } | undefined,
 *   isComplete: (id: string) => boolean }} args
 * @returns {number[]} one RESULT value per id (0 = not finished)
 */
export function resultsFromRecords({ ids, start, resultOf, isComplete }) {
  return ids.map((id) => {
    const r = resultOf(id);
    const at = Date.parse(r?.date || "");
    if (!isComplete(id) || !Number.isFinite(at) || at < start) return RESULT.NOT_FINISHED;
    return resultFromBand(r.band || r.practiceBand);
  });
}
