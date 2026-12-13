import React, { useEffect, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Info,
  Printer,
} from 'lucide-react';
import type { StudentForecastBundle, SyntheticStudentRecord } from '../types/research';
import type { AppSurface } from './TopNav';

interface TeacherWorkspaceProps {
  activeSurface: Exclude<AppSurface, 'research_workspace'>;
  onSelectSurface: (surface: AppSurface) => void;
  profiles: SyntheticStudentRecord[];
  selectedStudentId: string;
  onSelectStudentId: (id: string) => void;
  forecast: StudentForecastBundle | null;
  loading: boolean;
  error: string | null;
}

export const TeacherWorkspace: React.FC<TeacherWorkspaceProps> = ({
  activeSurface,
  onSelectSurface,
  profiles,
  selectedStudentId,
  onSelectStudentId,
  forecast,
  loading,
  error,
}) => {
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const [aiBrief, setAiBrief] = useState<{ brief: string; modelUsed: string } | null>(null);
  const [aiBriefLoading, setAiBriefLoading] = useState(false);
  const [aiBriefError, setAiBriefError] = useState<string | null>(null);

  useEffect(() => {
    setAiBrief(null);
    setAiBriefError(null);
  }, [selectedStudentId, forecast?.activeModelVersion]);

  const handleGenerateAiBrief = async () => {
    if (!forecast) return;
    setAiBriefLoading(true);
    setAiBriefError(null);
    try {
      const res = await fetch(`/api/alphalab/teacher/ai-brief/${encodeURIComponent(forecast.student.id)}`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        setAiBriefError(data.error || 'Could not generate teacher summary.');
      } else {
        setAiBrief(data);
      }
    } catch {
      setAiBriefError('Network error while requesting plain-language brief.');
    } finally {
      setAiBriefLoading(false);
    }
  };

  const handleDownloadSummary = () => {
    if (!forecast) return;
    const lines = [
      `THE LANGUAGE PAGE — TEACHER PREDICTIVE & INSTRUCTIONAL SUMMARY`,
      `Notice: Synthetic Benchmark Demonstration Data (Not Real Student Records)`,
      `Generated with Active Validated Model: ${forecast.activeModelName} (${forecast.activeModelVersion})`,
      ``,
      `Learner Profile: ${forecast.student.displayLabel}`,
      `Synthetic ID: ${forecast.student.id} | Grade Band: ${forecast.student.gradeBand} | Service Model: ${forecast.student.serviceProfile}`,
      ``,
      `PLAIN-LANGUAGE SUMMARY`,
      forecast.plainLanguageSummary,
      ``,
      `WIDA ACCESS PROJECTED PROFICIENCY RANGES (80% INTERVAL)`,
      ...forecast.domainPredictions.map(
        (d) =>
          `- ${d.domain}: Current ${d.currentScore.toFixed(1)} -> Projected ${d.predictedNext.toFixed(1)} (80% range ${d.interval80Low.toFixed(1)}–${d.interval80High.toFixed(1)}) · ${d.priorityLevel} · Confidence: ${d.confidenceLabel}`
      ),
      ``,
      `PROBABILITY OF REACHING COMPOSITE THRESHOLDS NEXT CYCLE`,
      `- Reach 4.0+: ${forecast.thresholdProbabilities.reach40}%`,
      `- Reach 4.5+: ${forecast.thresholdProbabilities.reach45}%`,
      `- Reach 4.8+: ${forecast.thresholdProbabilities.reach48}%`,
      ``,
      `STATE ASSESSMENT STATISTICAL FORECASTS (FORECASTS ONLY — NOT OBSERVED ACHIEVEMENT)`,
      ...forecast.stateForecasts.map(
        (s) =>
          `- ${s.subject}: Projected ${s.predictedScore} (range ${s.intervalLow}–${s.intervalHigh}) · Benchmark probability: ${s.benchmarkProbability}%`
      ),
      ``,
      `INSTRUCTIONAL PRIORITIES & SCAFFOLDS`,
      ...forecast.recommendations.flatMap((r) => [
        `* [${r.priority}] ${r.title}`,
        `  Scaffold: ${r.widaScaffold}`,
        r.writingRevolutionStrategy ? `  Writing Revolution Strategy: ${r.writingRevolutionStrategy}` : '',
        `  Language Objective: ${r.languageObjective}`,
        `  Resource: ${r.languagePageResource.section} — ${r.languagePageResource.title}`,
        `  Progress Monitoring: ${r.progressMonitoringCheck}`,
      ]),
      ``,
      `IMPORTANT LIMITATIONS`,
      ...forecast.predictionLimitations.map((l) => `- ${l}`),
    ].filter(Boolean);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TLP-Teacher-Summary-${forecast.student.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !forecast) {
    return (
      <main className="max-w-[1200px] mx-auto px-6 py-10">
        <div className="space-y-6 animate-pulse">
          <div className="h-8 w-80 bg-slate-200 rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 bg-white border border-slate-200 rounded-lg" />
            ))}
          </div>
          <div className="h-80 bg-white border border-slate-200 rounded-lg" />
        </div>
      </main>
    );
  }

  if (error || !forecast) {
    return (
      <main className="max-w-[1200px] mx-auto px-6 py-10">
        <div className="bg-white border border-red-200 rounded-lg p-6">
          <h1 className="text-lg font-semibold text-slate-900">Unable to load predictive summary</h1>
          <p className="text-sm text-slate-600 mt-1">{error || 'No forecast data returned from the research backend.'}</p>
        </div>
      </main>
    );
  }

  const overallPred = forecast.domainPredictions[0];
  const primaryFocusDomain =
    forecast.domainPredictions.find((d) => d.priorityLevel === 'Primary Focus' && d.domain !== 'Overall') ??
    forecast.domainPredictions[2];

  // Build trajectory chart series: Year 1, Year 2, Year 3 (observed synthetic) -> Projected Year 4 (with 80% range band)
  const trajectoryData = [
    ...forecast.student.history.map((h) => ({
      cycle: h.yearLabel,
      observed: h.scores.overall,
      projected: h.cycleIndex === 3 ? h.scores.overall : null,
      rangeBand: h.cycleIndex === 3 ? [h.scores.overall, h.scores.overall] : null,
      literacy: h.scores.literacy,
      oral: h.scores.oral,
    })),
    {
      cycle: 'SY 2026–27 (Forecast)',
      observed: null,
      projected: overallPred.predictedNext,
      rangeBand: [overallPred.interval80Low, overallPred.interval80High],
      literacy: forecast.domainPredictions.find((d) => d.domain === 'Literacy')?.predictedNext ?? null,
      oral: forecast.domainPredictions.find((d) => d.domain === 'Oral Language')?.predictedNext ?? null,
    },
  ];

  return (
    <main className="max-w-[1200px] mx-auto px-6 py-8 space-y-8">
      {/* Context & Profile Selector Bar */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-medium text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>Data Analysis</span>
              <span aria-hidden="true">/</span>
              <span>Teacher Predictive Summary</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 font-medium">Synthetic Demonstration Data (Not Real Student Records)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
              Multilingual Learner Growth &amp; Instructional Guide
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Automatically powered by the active sandbox model ({forecast.activeModelName},{' '}
              <span className="font-mono text-xs text-slate-700">{forecast.activeModelVersion}</span>). No setup or statistical
              configuration required.
            </p>
          </div>

          <div className="no-print flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <label htmlFor="synthetic-student-select" className="sr-only">
              Select synthetic learner profile
            </label>
            <select
              id="synthetic-student-select"
              value={selectedStudentId}
              onChange={(e) => onSelectStudentId(e.target.value)}
              className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-medium focus:border-blue-700 min-w-[280px]"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayLabel}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleDownloadSummary}
              className="h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download Summary</span>
            </button>
          </div>
        </div>

        {/* Sub-view segmented selector */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex max-w-full overflow-x-auto items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onSelectSurface('teacher_wida')}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeSurface === 'teacher_wida'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              WIDA ACCESS Growth
            </button>
            <button
              type="button"
              onClick={() => onSelectSurface('teacher_state')}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeSurface === 'teacher_state'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              State Assessment Forecasts
            </button>
            <button
              type="button"
              onClick={() => onSelectSurface('teacher_scaffolds')}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeSurface === 'teacher_scaffolds'
                  ? 'bg-white text-slate-950 shadow-sm'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Scaffolds &amp; Progress Monitoring
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSelectSurface('research_workspace')}
            className="text-sm font-medium text-blue-700 hover:text-blue-900 underline underline-offset-4 whitespace-nowrap cursor-pointer"
          >
            Open Advanced Research &amp; Model Intelligence
          </button>
        </div>
      </section>

      {/* Plain-Language Executive Takeaway + 4-Metric Strip */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6 print-break-inside-avoid">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="text-xs font-medium text-slate-500">
              {forecast.student.id} · Grade {forecast.student.grade === 0 ? 'K' : forecast.student.grade} ({forecast.student.gradeBand}) · {forecast.student.serviceProfile}
            </div>
            <h2 className="text-lg font-semibold text-slate-950">Plain-Language Finding</h2>
            <p className="text-sm text-slate-700 leading-relaxed">{forecast.plainLanguageSummary}</p>
          </div>

          <div className="no-print shrink-0">
            <button
              type="button"
              onClick={handleGenerateAiBrief}
              disabled={aiBriefLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>{aiBriefLoading ? 'Drafting brief...' : 'Draft Classroom Action Brief'}</span>
            </button>
          </div>
        </div>

        {aiBriefError && (
          <div role="alert" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
            {aiBriefError}
          </div>
        )}

        {aiBrief && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="text-xs font-medium text-slate-500">
              Plain-Language Action Brief · Synthesized on de-identified synthetic summary via {aiBrief.modelUsed}
            </div>
            <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">{aiBrief.brief}</div>
          </div>
        )}

        {/* 4-Column KPI Strip separated cleanly by hairline borders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-slate-200">
          <div>
            <div className="text-xs font-medium text-slate-500">Current Overall Composite</div>
            <div className="mt-1 text-2xl font-bold text-slate-950 tabular-nums font-mono">
              {overallPred.currentScore.toFixed(1)}
            </div>
            <div className="mt-1 text-xs text-slate-500">Observed SY 2025–26 (synthetic)</div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Projected Next-Year Range</div>
            <div className="mt-1 text-2xl font-bold text-blue-700 tabular-nums font-mono">
              {overallPred.interval80Low.toFixed(1)} – {overallPred.interval80High.toFixed(1)}
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              Point estimate {overallPred.predictedNext.toFixed(1)} · 80% calibrated range
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Likelihood of Reaching 4.5+</div>
            <div className="mt-1 text-2xl font-bold text-slate-950 tabular-nums font-mono">
              {forecast.thresholdProbabilities.reach45}%
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              4.0+: {forecast.thresholdProbabilities.reach40}% · 4.8+: {forecast.thresholdProbabilities.reach48}%
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Primary Instructional Leverage</div>
            <div className="mt-1 text-2xl font-bold text-slate-950">
              {primaryFocusDomain.domain}
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              Current {primaryFocusDomain.currentScore.toFixed(1)} → Projected {primaryFocusDomain.predictedNext.toFixed(1)}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION A: WIDA ACCESS Growth Trajectory & Domain Table */}
      {(activeSurface === 'teacher_wida' || activeSurface === 'teacher_scaffolds') && (
        <section className="space-y-6">
          {activeSurface === 'teacher_wida' && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 print-break-inside-avoid">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-slate-950">
                    WIDA ACCESS Longitudinal Growth Trajectory &amp; Uncertainty Band
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Shaded band shows the calibrated 80% prediction interval for next school year; dashed reference line marks 4.5 exit watch.
                  </p>
                </div>
                <div className="text-xs text-slate-600 flex items-center gap-4 tabular-nums">
                  <span>Overall Composite</span>
                  <span>·</span>
                  <span>Literacy (50R/50W)</span>
                  <span>·</span>
                  <span>Oral (50L/50S)</span>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={trajectoryData} margin={{ top: 12, right: 20, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="cycle" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis domain={[1, 6]} ticks={[1, 2, 3, 4, 5, 6]} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#CBD5E1',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <ReferenceLine
                      y={4.5}
                      stroke="#64748B"
                      strokeDasharray="4 4"
                      label={{ value: '4.5 Reference', position: 'insideTopRight', fill: '#475569', fontSize: 11 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="rangeBand"
                      fill="#DBEAFE"
                      stroke="none"
                      name="80% Forecast Range"
                    />
                    <Line
                      type="monotone"
                      dataKey="observed"
                      stroke="#0F172A"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#0F172A' }}
                      name="Observed Synthetic Overall"
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="projected"
                      stroke="#1D4ED8"
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                      dot={{ r: 5, fill: '#1D4ED8' }}
                      name="Projected Overall"
                    />
                    <Line
                      type="monotone"
                      dataKey="literacy"
                      stroke="#0F766E"
                      strokeWidth={1.75}
                      dot={{ r: 3, fill: '#0F766E' }}
                      name="Literacy Composite"
                    />
                    <Line
                      type="monotone"
                      dataKey="oral"
                      stroke="#94A3B8"
                      strokeWidth={1.75}
                      dot={{ r: 3, fill: '#94A3B8' }}
                      name="Oral Language"
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Accessible Domain Comparison Table */}
          {activeSurface === 'teacher_wida' && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold text-slate-950">Domain-by-Domain Predicted Proficiency</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Official WIDA composite weighting: 35% Reading, 35% Writing, 15% Listening, 15% Speaking.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTechnicalDetails((v) => !v)}
                  className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  <span>{showTechnicalDetails ? 'Hide 90% technical bounds' : 'Show 90% technical bounds'}</span>
                  {showTechnicalDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th scope="col" className="py-3 px-6">Domain / Composite</th>
                      <th scope="col" className="py-3 px-4 text-right">Current</th>
                      <th scope="col" className="py-3 px-4 text-right">Projected</th>
                      <th scope="col" className="py-3 px-4 text-right">80% Likely Range</th>
                      {showTechnicalDetails && (
                        <th scope="col" className="py-3 px-4 text-right">90% Conformal Band</th>
                      )}
                      <th scope="col" className="py-3 px-4">Confidence</th>
                      <th scope="col" className="py-3 px-6">Instructional Priority</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {forecast.domainPredictions.map((row) => (
                      <tr key={row.domain} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-6 font-medium text-slate-900">{row.domain}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {row.currentScore.toFixed(1)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-950">
                          {row.predictedNext.toFixed(1)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                          {row.interval80Low.toFixed(1)} – {row.interval80High.toFixed(1)}
                        </td>
                        {showTechnicalDetails && (
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500">
                            {row.interval90Low.toFixed(1)} – {row.interval90High.toFixed(1)}
                          </td>
                        )}
                        <td className="py-3 px-4 text-xs font-medium text-slate-700">
                          {row.confidenceLabel}
                        </td>
                        <td className="py-3 px-6 text-xs font-medium">
                          <span
                            className={
                              row.priorityLevel === 'Primary Focus'
                                ? 'text-amber-800 font-semibold'
                                : row.priorityLevel === 'Growth Opportunity'
                                  ? 'text-blue-800'
                                  : 'text-emerald-800'
                            }
                          >
                            {row.priorityLevel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SECTION B: State Assessment Predictive Intelligence */}
      {(activeSurface === 'teacher_state' || activeSurface === 'teacher_wida') && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-950">
              State Assessment Predictive Intelligence (Cross-Subject Forecasts)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Statistical forecasts linking WIDA English language proficiency domains to subject-area benchmark probabilities (benchmark cutoff = 250 on synthetic 200–300 scale). Forecasts are clearly separated from observed achievement.
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {forecast.stateForecasts.map((subj) => (
              <div key={subj.subject} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-4 space-y-1.5">
                  <div className="text-base font-semibold text-slate-950">{subj.subject}</div>
                  <div className="text-xs text-slate-500">{subj.scaleName}</div>
                  <div className="pt-2 flex items-baseline gap-6 tabular-nums">
                    <div>
                      <div className="text-xs text-slate-500">Forecast Range</div>
                      <div className="text-lg font-bold font-mono text-blue-700">
                        {subj.intervalLow}–{subj.intervalHigh}
                      </div>
                      <div className="text-xs text-slate-500">Point est. {subj.predictedScore}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Benchmark Probability</div>
                      <div className="text-lg font-bold font-mono text-slate-950">
                        {subj.benchmarkProbability}%
                      </div>
                      <div className="text-xs text-slate-500">
                        Observed synthetic: {subj.observedSyntheticBaseline}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-8 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-700">Language Demand Analysis</div>
                    <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">{subj.languageDemandNote}</p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-700">Academic Content Supports</div>
                    <ul className="mt-1 space-y-1 text-sm text-slate-700 list-disc pl-5">
                      {subj.contentSupportRecommendations.map((tip) => (
                        <li key={tip}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION C: Instructional Priorities, Scaffolds & Language Page Resources */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden print-break-inside-avoid">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-950">
            Recommended Instructional Scaffolds &amp; Progress Monitoring
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Mapped directly to WIDA Can-Do supports, The Writing Revolution strategies, and native Language Page classroom resources.
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {forecast.recommendations.map((rec) => (
            <article key={rec.id} className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-medium text-slate-500">
                  <span
                    className={
                      rec.priority === 'Immediate'
                        ? 'text-amber-800 font-semibold'
                        : rec.priority === 'Secondary'
                          ? 'text-blue-800 font-semibold'
                          : 'text-slate-700 font-semibold'
                    }
                  >
                    {rec.priority} Priority
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span>{rec.targetDomain}</span>
                  <span aria-hidden="true"> · </span>
                  <span>Basis: {rec.evidenceBasis}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700">
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {rec.languagePageResource.section}: {rec.languagePageResource.title}
                  </span>
                </div>
              </div>

              <h3 className="text-base font-semibold text-slate-950">{rec.title}</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{rec.rationale}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-sm">
                <div>
                  <div className="text-xs font-semibold text-slate-700">WIDA Proficiency-Sensitive Scaffold</div>
                  <p className="text-slate-600 mt-0.5 leading-relaxed">{rec.widaScaffold}</p>
                </div>
                {rec.writingRevolutionStrategy && (
                  <div>
                    <div className="text-xs font-semibold text-slate-700">The Writing Revolution Strategy</div>
                    <p className="text-slate-600 mt-0.5 leading-relaxed">{rec.writingRevolutionStrategy}</p>
                  </div>
                )}
                <div>
                  <div className="text-xs font-semibold text-slate-700">Draft Language Objective</div>
                  <p className="text-slate-600 mt-0.5 leading-relaxed">{rec.languageObjective}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-700">Progress-Monitoring Suggestion</div>
                  <p className="text-slate-600 mt-0.5 leading-relaxed">{rec.progressMonitoringCheck}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Plain-Language Explanation of Prediction Limitations */}
      <section className="bg-slate-50 border border-slate-200 rounded-lg p-6 space-y-3 print-break-inside-avoid">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Info className="w-4 h-4 text-slate-600" aria-hidden="true" />
            <span>Understanding Prediction Limitations &amp; Data Governance</span>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-950 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print this report</span>
          </button>
        </div>
        <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-5 leading-relaxed">
          {forecast.predictionLimitations.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>
    </main>
  );
};
