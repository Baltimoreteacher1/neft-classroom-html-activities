import type { StudentForecastBundle } from '../../../scripts/app-exports/alphalab/src/types/research.ts';

/**
 * Plain-language teacher brief written by fixed rules from the forecast numbers. No AI model is called, so it costs
 * nothing, sends no data anywhere, and can only say what the forecast says. It never claims certainty or causation.
 */
export function generateTeacherActionBrief(bundle: StudentForecastBundle): { brief: string; modelUsed: string } {
  const ranked = [...bundle.domainPredictions].sort((a, b) => a.predictedNext - b.predictedNext);
  const lowest = ranked[0];
  const widest = [...bundle.domainPredictions].sort(
    (a, b) => b.interval80High - b.interval80Low - (a.interval80High - a.interval80Low)
  )[0];
  const lines: string[] = [];
  lines.push(
    `Synthetic profile ${bundle.student.id} (grade band ${bundle.student.gradeBand}). The model projects next-cycle scores in a range, not a single number. ` +
      (lowest
        ? `The lowest projection is ${lowest.domain}: about ${lowest.predictedNext.toFixed(1)} (80% range ${lowest.interval80Low.toFixed(1)}–${lowest.interval80High.toFixed(1)}). `
        : '') +
      (widest
        ? `${widest.domain} has the widest range, so treat it as the least certain. `
        : '') +
      'These are statistical ranges, not official WIDA results or reclassification decisions.'
  );
  lines.push(
    lowest
      ? `Classroom move: plan a short, repeated routine in ${lowest.domain} with a sentence frame, then fade the frame as responses become accurate. Check progress with a quick work sample every two weeks.`
      : 'Classroom move: pick one domain, add a sentence frame, and fade it as responses become accurate.'
  );
  lines.push('Family note: share one concrete thing the learner can do now and one practice routine. Avoid sharing the forecast as a prediction of a final outcome.');
  return { brief: lines.join('\n\n'), modelUsed: 'Rule-based summary (no AI model used)' };
}
