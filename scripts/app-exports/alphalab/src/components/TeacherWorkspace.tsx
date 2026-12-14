import React, { useEffect, useMemo, useState } from 'react';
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
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  Download,
  FileText,
  Info,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import type { GradeBand, StudentForecastBundle, SyntheticStudentRecord } from '../types/research';
import type { AppSurface } from './TopNav';
import { getResourcesForDomainAndBand, resolveResourceHref } from '../data/languagePageResources';

interface TeacherWorkspaceProps {
  activeSurface: Exclude<AppSurface, 'research_workspace' | 'teacher_planning'>;
  onSelectSurface: (surface: AppSurface) => void;
  profiles: SyntheticStudentRecord[];
  selectedStudentId: string;
  onSelectStudentId: (id: string) => void;
  forecast: StudentForecastBundle | null;
  loading: boolean;
  error: string | null;
}

const DOMAIN_BAR_STYLES: Record<string, { bar: string; bg: string; text: string }> = {
  Listening: { bar: 'bg-[#0f8b8d]', bg: 'bg-[#e6f6f6]', text: 'text-[#0f8b8d]' },
  Speaking: { bar: 'bg-[#d97706]', bg: 'bg-[#fef3c7]', text: 'text-[#b45309]' },
  Reading: { bar: 'bg-[#1d4ed8]', bg: 'bg-[#eff6ff]', text: 'text-[#1d4ed8]' },
  Writing: { bar: 'bg-[#e05a47]', bg: 'bg-[#fff1ed]', text: 'text-[#c2410c]' },
};

function widaLevelName(score: number): string {
  if (score < 2.0) return 'Entering';
  if (score < 3.0) return 'Emerging';
  if (score < 4.0) return 'Developing';
  if (score < 5.0) return 'Expanding';
  if (score < 6.0) return 'Bridging';
  return 'Reaching';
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
  const [gradeBandFilter, setGradeBandFilter] = useState<'All' | GradeBand>('All');
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const [aiBrief, setAiBrief] = useState<{ brief: string; modelUsed: string } | null>(null);
  const [aiBriefLoading, setAiBriefLoading] = useState(false);
  const [aiBriefError, setAiBriefError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checkedProgress, setCheckedProgress] = useState<Record<string, boolean>>({});

  // Illustrative What-If Practice Leverage Explorer
  const [simMinutes, setSimMinutes] = useState<number>(45);
  const [simFrames, setSimFrames] = useState<number>(3);
  const [simVocab, setSimVocab] = useState<number>(3);

  const filteredProfiles = useMemo(() => {
    if (gradeBandFilter === 'All') return profiles;
    return profiles.filter((p) => p.gradeBand === gradeBandFilter);
  }, [profiles, gradeBandFilter]);

  useEffect(() => {
    if (
      filteredProfiles.length > 0 &&
      !filteredProfiles.some((p) => p.id === selectedStudentId)
    ) {
      onSelectStudentId(filteredProfiles[0].id);
    }
  }, [filteredProfiles, selectedStudentId, onSelectStudentId]);

  useEffect(() => {
    setAiBrief(null);
    setAiBriefError(null);
    if (forecast?.student.practice) {
      setSimMinutes(Math.round(forecast.student.practice.weeklyPracticeMinutes));
      setSimFrames(Math.round(forecast.student.practice.writingRevolutionFramesPerWeek));
      setSimVocab(Math.round(forecast.student.practice.academicVocabReviewsPerWeek));
    }
  }, [selectedStudentId, forecast?.activeModelVersion, forecast?.student.practice]);

  const copySnippet = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // Clipboard not available
    }
  };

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
          `- ${d.domain}: Current ${d.currentScore.toFixed(1)} -> Projected ${d.predictedNext.toFixed(1)} (80% range ${d.interval80Low.toFixed(1)}–${d.interval80High.toFixed(1)}) · ${d.priorityLevel} · Confidence: ${d.confidenceLabel}`,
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
          `- ${s.subject}: Projected ${s.predictedScore} (range ${s.intervalLow}–${s.intervalHigh}) · Benchmark probability: ${s.benchmarkProbability}%`,
      ),
      ``,
      `INSTRUCTIONAL PRIORITIES & SCAFFOLDS`,
      ...forecast.recommendations.flatMap((r) => [
        `* [${r.priority}] ${r.title}`,
        `  Scaffold: ${r.widaScaffold}`,
        r.writingRevolutionStrategy ? `  Writing Revolution Strategy: ${r.writingRevolutionStrategy}` : '',
        `  Language Objective: ${r.languageObjective}`,
        `  Resource: ${r.languagePageResource.section} — ${r.languagePageResource.title} (https://thelanguagepage.com${resolveResourceHref(r.languagePageResource.routeHint, r.targetDomain)})`,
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
      <main className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
        <div className="space-y-6 animate-pulse">
          <div className="h-8 w-80 bg-slate-200 rounded" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 bg-white border border-[#e2ddd2] rounded-xl" />
            ))}
          </div>
          <div className="h-80 bg-white border border-[#e2ddd2] rounded-xl" />
        </div>
      </main>
    );
  }

  if (error || !forecast) {
    return (
      <main className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-red-200 rounded-xl p-6">
          <h1 className="text-lg font-bold text-[#17324d]">Unable to load predictive summary</h1>
          <p className="text-sm text-slate-600 mt-1">{error || 'No forecast data returned from the research backend.'}</p>
        </div>
      </main>
    );
  }

  const overallPred = forecast.domainPredictions[0];
  const fourDomains = forecast.domainPredictions.filter((d) =>
    ['Listening', 'Speaking', 'Reading', 'Writing'].includes(d.domain),
  );
  const primaryFocusDomain =
    forecast.domainPredictions.find((d) => d.priorityLevel === 'Primary Focus' && d.domain !== 'Overall') ??
    forecast.domainPredictions[2];

  // Illustrative What-If sensitivity calculation (explicitly labeled illustrative)
  const baseMinutes = forecast.student.practice.weeklyPracticeMinutes;
  const baseFrames = forecast.student.practice.writingRevolutionFramesPerWeek;
  const baseVocab = forecast.student.practice.academicVocabReviewsPerWeek;
  const illustrativeDelta =
    (simMinutes - baseMinutes) * 0.0028 +
    (simFrames - baseFrames) * 0.032 +
    (simVocab - baseVocab) * 0.022;
  const clampedDelta = Math.max(-0.25, Math.min(0.45, illustrativeDelta));
  const simulatedDomainScore = Math.max(
    1.0,
    Math.min(6.0, primaryFocusDomain.predictedNext + clampedDelta),
  );
  const simulatedReach45 = Math.max(
    1,
    Math.min(99, Math.round(forecast.thresholdProbabilities.reach45 + clampedDelta * 32)),
  );

  // Build trajectory chart series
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

  const matchedResources = getResourcesForDomainAndBand(
    primaryFocusDomain.domain,
    forecast.student.gradeBand,
  ).slice(0, 3);

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Context & Profile Selector Bar */}
      <section className="atlas-card rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#e2ddd2] pb-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-semibold text-[#0f8b8d] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>WIDA ACCESS Growth &amp; Planning</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-800">Synthetic Demonstration Profile</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17324d]">
              Multilingual Learner Growth &amp; Instructional Guide
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Explore growth ranges, instructional leverage, and matched Language Page activities powered by{' '}
              <span className="font-semibold text-[#17324d]">{forecast.activeModelName}</span>{' '}
              (<span className="font-mono text-xs">{forecast.activeModelVersion}</span>).
            </p>
          </div>

          <div className="no-print flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelectSurface('teacher_planning')}
              className="h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-white bg-[#17324d] hover:bg-[#214568] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardList className="w-4 h-4" aria-hidden="true" />
              <span>Plan Lesson for {forecast.student.id}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSummary}
              className="h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-[#17324d] bg-white border border-[#e2ddd2] hover:bg-[#f1ede3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export Summary</span>
            </button>
          </div>
        </div>

        {/* Grade Band Filter + Profile Selector */}
        <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter profiles by grade band">
            <span className="text-xs font-semibold text-slate-500 mr-1">Grade band:</span>
            {(['All', 'K-2', '3-5', '6-8', '9-12'] as const).map((band) => (
              <button
                key={band}
                type="button"
                onClick={() => setGradeBandFilter(band)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  gradeBandFilter === band
                    ? 'bg-[#17324d] text-white border-[#17324d]'
                    : 'bg-white text-[#17324d]/80 border-[#e2ddd2] hover:bg-[#f1ede3]'
                }`}
              >
                {band === 'All' ? 'All Grades' : `Grades ${band}`}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="synthetic-student-select" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
              Learner profile:
            </label>
            <select
              id="synthetic-student-select"
              value={selectedStudentId}
              onChange={(e) => onSelectStudentId(e.target.value)}
              className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-[#17324d] font-medium focus:border-[#1d4ed8] min-w-[260px] flex-1"
            >
              {filteredProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayLabel}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Plain-Language Executive Takeaway + 4-Metric Strip + 4-Domain Bar Strip */}
      <section className="atlas-card rounded-xl p-6 space-y-6 print-break-inside-avoid">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="text-xs font-semibold text-slate-500">
              {forecast.student.id} · Grade {forecast.student.grade === 0 ? 'K' : forecast.student.grade} ({forecast.student.gradeBand}) · {forecast.student.serviceProfile}
            </div>
            <h2 className="text-lg font-bold text-[#17324d]">Plain-Language Finding</h2>
            <p className="text-sm text-slate-700 leading-relaxed">{forecast.plainLanguageSummary}</p>
          </div>

          <div className="no-print shrink-0">
            <button
              type="button"
              onClick={handleGenerateAiBrief}
              disabled={aiBriefLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#1d4ed8] bg-[#eff6ff] hover:bg-[#dbeafe] border border-[#bfdbfe] rounded-lg transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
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
          <div className="bg-white border border-[#e2ddd2] rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-slate-500">
                Plain-Language Action Brief · {aiBrief.modelUsed}
              </div>
              <button
                type="button"
                onClick={() => copySnippet('ai-brief', aiBrief.brief)}
                className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline cursor-pointer"
              >
                {copiedKey === 'ai-brief' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'ai-brief' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-line">{aiBrief.brief}</div>
          </div>
        )}

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-5 border-t border-[#e2ddd2]">
          <div>
            <div className="text-xs font-medium text-slate-500">Current Overall Composite</div>
            <div className="mt-1 text-2xl font-bold text-[#17324d] tabular-nums font-mono">
              {overallPred.currentScore.toFixed(1)}{' '}
              <span className="text-sm font-sans font-semibold text-slate-600">
                {widaLevelName(overallPred.currentScore)}
              </span>
            </div>
            <div className="mt-1 text-xs text-slate-500">Observed SY 2025–26 (synthetic)</div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Projected Next-Year Range</div>
            <div className="mt-1 text-2xl font-bold text-[#1d4ed8] tabular-nums font-mono">
              {overallPred.interval80Low.toFixed(1)} – {overallPred.interval80High.toFixed(1)}
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              Point estimate {overallPred.predictedNext.toFixed(1)} · 80% calibrated range
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Likelihood of Reaching 4.5+</div>
            <div className="mt-1 text-2xl font-bold text-[#17324d] tabular-nums font-mono">
              {forecast.thresholdProbabilities.reach45}%
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              4.0+: {forecast.thresholdProbabilities.reach40}% · 4.8+: {forecast.thresholdProbabilities.reach48}%
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-500">Primary Instructional Leverage</div>
            <div className="mt-1 text-2xl font-bold text-[#c2410c]">
              {primaryFocusDomain.domain}
            </div>
            <div className="mt-1 text-xs text-slate-600 tabular-nums">
              Current {primaryFocusDomain.currentScore.toFixed(1)} → Projected {primaryFocusDomain.predictedNext.toFixed(1)}
            </div>
          </div>
        </div>

        {/* At-a-Glance 4-Domain Visual Strip */}
        <div className="pt-5 border-t border-[#e2ddd2] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
              Current vs. Projected 4-Domain Profile (1.0–6.0 WIDA Scale)
            </h3>
            <span className="text-xs text-slate-500">Dashed marker = 4.5 exit watch</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {fourDomains.map((d) => {
              const style = DOMAIN_BAR_STYLES[d.domain] || DOMAIN_BAR_STYLES.Reading;
              const currentPct = Math.min(100, Math.max(0, ((d.currentScore - 1) / 5) * 100));
              const projPct = Math.min(100, Math.max(0, ((d.predictedNext - 1) / 5) * 100));
              const watchPct = ((4.5 - 1) / 5) * 100; // 70%
              return (
                <div key={d.domain} className="bg-white border border-[#e2ddd2] rounded-lg p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold ${style.bg} ${style.text}`}>
                      {d.domain}
                    </span>
                    <span className="text-xs font-mono font-semibold text-[#17324d] tabular-nums">
                      {d.currentScore.toFixed(1)} → {d.predictedNext.toFixed(1)}
                    </span>
                  </div>
                  <div className="relative h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`absolute inset-y-0 left-0 opacity-30 rounded-full ${style.bar}`}
                      style={{ width: `${projPct}%` }}
                    />
                    <div
                      className={`absolute inset-y-0 left-0 rounded-full ${style.bar}`}
                      style={{ width: `${currentPct}%` }}
                    />
                    <div
                      className="absolute inset-y-0 w-0.5 bg-[#17324d]/60"
                      style={{ left: `${watchPct}%` }}
                      title="4.5 Exit Watch"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>{widaLevelName(d.currentScore)}</span>
                    <span className="font-medium text-slate-700">{d.priorityLevel}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION A: WIDA ACCESS Growth Trajectory + Illustrative Leverage Explorer + Domain Table */}
      {activeSurface === 'teacher_wida' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Trajectory Chart */}
            <div className="lg:col-span-8 atlas-card rounded-xl p-6 space-y-4 print-break-inside-avoid">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#17324d]">
                    WIDA ACCESS Longitudinal Growth Trajectory &amp; Uncertainty Band
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Shaded band shows the calibrated 80% prediction interval for next school year; dashed line marks 4.5 exit watch.
                  </p>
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
                      stroke="#17324d"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#17324d' }}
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
                      stroke="#0f8b8d"
                      strokeWidth={1.75}
                      dot={{ r: 3, fill: '#0f8b8d' }}
                      name="Literacy Composite"
                    />
                    <Line
                      type="monotone"
                      dataKey="oral"
                      stroke="#d97706"
                      strokeWidth={1.75}
                      dot={{ r: 3, fill: '#d97706' }}
                      name="Oral Language"
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Interactive Instructional Leverage Explorer */}
            <aside className="no-print lg:col-span-4 atlas-card rounded-xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#0f8b8d]" aria-hidden="true" />
                  <h2 className="text-base font-bold text-[#17324d]">
                    Practice Leverage Explorer
                  </h2>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Adjust weekly instructional habits to see the illustrative sensitivity on{' '}
                  <strong className="text-[#17324d]">{primaryFocusDomain.domain}</strong> in the synthetic model.
                </p>

                <div className="space-y-3.5 pt-1">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-[#17324d] mb-1">
                      <label htmlFor="sim-minutes">Language Page Practice</label>
                      <span className="font-mono tabular-nums">{simMinutes} min/wk</span>
                    </div>
                    <input
                      id="sim-minutes"
                      type="range"
                      min={15}
                      max={90}
                      step={5}
                      value={simMinutes}
                      onChange={(e) => setSimMinutes(Number(e.target.value))}
                      className="w-full accent-[#17324d]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-[#17324d] mb-1">
                      <label htmlFor="sim-frames">Writing Revolution Frames</label>
                      <span className="font-mono tabular-nums">{simFrames} frames/wk</span>
                    </div>
                    <input
                      id="sim-frames"
                      type="range"
                      min={0}
                      max={6}
                      step={1}
                      value={simFrames}
                      onChange={(e) => setSimFrames(Number(e.target.value))}
                      className="w-full accent-[#0f8b8d]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-[#17324d] mb-1">
                      <label htmlFor="sim-vocab">Academic Vocab Retrieval</label>
                      <span className="font-mono tabular-nums">{simVocab} sessions/wk</span>
                    </div>
                    <input
                      id="sim-vocab"
                      type="range"
                      min={0}
                      max={5}
                      step={1}
                      value={simVocab}
                      onChange={(e) => setSimVocab(Number(e.target.value))}
                      className="w-full accent-[#1d4ed8]"
                    />
                  </div>
                </div>

                <div className="bg-white border border-[#e2ddd2] rounded-lg p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Illustrative {primaryFocusDomain.domain}:</span>
                    <span className="font-mono font-bold text-[#17324d] tabular-nums">
                      {simulatedDomainScore.toFixed(2)}{' '}
                      <span className={clampedDelta >= 0 ? 'text-[#0f8b8d]' : 'text-[#c2410c]'}>
                        ({clampedDelta >= 0 ? '+' : ''}{clampedDelta.toFixed(2)})
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Illustrative 4.5+ Likelihood:</span>
                    <span className="font-mono font-bold text-[#17324d] tabular-nums">
                      {simulatedReach45}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 pt-1">
                    Illustrative sensitivity only; not a real-student causal guarantee.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectSurface('teacher_planning')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0f8b8d] hover:bg-[#0c7476] rounded-lg transition-colors cursor-pointer"
              >
                <ClipboardList className="w-4 h-4" aria-hidden="true" />
                <span>Build {primaryFocusDomain.domain} Lesson Plan</span>
              </button>
            </aside>
          </div>

          {/* Quick Matched Resources Strip */}
          <div className="atlas-card rounded-xl p-6 space-y-4 no-print">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#17324d]">
                  Quick Classroom Launchpad for {primaryFocusDomain.domain} (Grades {forecast.student.gradeBand})
                </h2>
                <p className="text-xs text-slate-600">
                  Jump directly into live Language Page activities matched to this learner&apos;s highest-leverage domain.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectSurface('teacher_planning')}
                className="text-xs font-semibold text-[#1d4ed8] hover:underline whitespace-nowrap cursor-pointer"
              >
                Open full Lesson &amp; Resource Planner →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {matchedResources.map((res) => (
                <a
                  key={res.id}
                  href={res.href}
                  className="group bg-white border border-[#e2ddd2] hover:border-[#17324d] rounded-lg p-4 flex flex-col justify-between gap-2 transition-all"
                >
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-[#0f8b8d]">{res.section} · {res.timeLabel}</div>
                    <div className="text-sm font-bold text-[#17324d] group-hover:text-[#1d4ed8] flex items-start justify-between gap-2">
                      <span>{res.title}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-[#1d4ed8]" aria-hidden="true" />
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{res.summary}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Accessible Domain Comparison Table */}
          <div className="atlas-card rounded-xl overflow-hidden print-break-inside-avoid">
            <div className="px-6 py-4 border-b border-[#e2ddd2] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#17324d]">Domain-by-Domain Predicted Proficiency</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Official WIDA composite weighting: 35% Reading, 35% Writing, 15% Listening, 15% Speaking.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTechnicalDetails((v) => !v)}
                className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-[#1d4ed8] hover:text-[#1e40af] cursor-pointer"
              >
                <span>{showTechnicalDetails ? 'Hide 90% technical bounds' : 'Show 90% technical bounds'}</span>
                {showTechnicalDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable domain proficiency table">
              <table className="w-full text-left border-collapse bg-white">
                <thead>
                  <tr className="border-b border-[#e2ddd2] bg-[#f8f6f1] text-xs font-semibold text-slate-600">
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
                    <tr key={row.domain} className="hover:bg-[#f8f6f1]/60 transition-colors">
                      <td className="py-3 px-6 font-semibold text-[#17324d]">{row.domain}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {row.currentScore.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#17324d]">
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
                      <td className="py-3 px-6 text-xs font-semibold">
                        <span
                          className={
                            row.priorityLevel === 'Primary Focus'
                              ? 'text-[#c2410c]'
                              : row.priorityLevel === 'Growth Opportunity'
                                ? 'text-[#1d4ed8]'
                                : 'text-[#0f8b8d]'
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
        </section>
      )}

      {/* SECTION B: State Assessment Predictive Intelligence */}
      {(activeSurface === 'teacher_state' || activeSurface === 'teacher_wida') && (
        <section className="atlas-card rounded-xl overflow-hidden print-break-inside-avoid">
          <div className="px-6 py-4 border-b border-[#e2ddd2] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#17324d]">
                State Assessment Predictive Intelligence (Cross-Subject Forecasts)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Statistical forecasts linking WIDA domains to subject-area benchmark probabilities (benchmark cutoff = 250 on synthetic 200–300 scale).
              </p>
            </div>
            <a
              href="/access-teacher/predictive/mstar/"
              className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline whitespace-nowrap"
            >
              <span>Open MSTAR Predictions &amp; Planning</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="divide-y divide-[#e2ddd2] bg-white">
            {forecast.stateForecasts.map((subj) => (
              <div key={subj.subject} className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-4 space-y-1.5">
                  <div className="text-base font-bold text-[#17324d]">{subj.subject}</div>
                  <div className="text-xs text-slate-500">{subj.scaleName}</div>
                  <div className="pt-2 flex items-baseline gap-6 tabular-nums">
                    <div>
                      <div className="text-xs text-slate-500">Forecast Range</div>
                      <div className="text-lg font-bold font-mono text-[#1d4ed8]">
                        {subj.intervalLow}–{subj.intervalHigh}
                      </div>
                      <div className="text-xs text-slate-500">Point est. {subj.predictedScore}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Benchmark Probability</div>
                      <div className="text-lg font-bold font-mono text-[#17324d]">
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
                    <div className="text-xs font-semibold text-[#17324d]">Language Demand Analysis</div>
                    <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">{subj.languageDemandNote}</p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#17324d]">Academic Content Supports</div>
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

      {/* SECTION C: Instructional Priorities, Scaffolds & Clickable Language Page Resources */}
      <section className="atlas-card rounded-xl overflow-hidden print-break-inside-avoid">
        <div className="px-6 py-4 border-b border-[#e2ddd2] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#17324d]">
              Recommended Instructional Scaffolds &amp; Progress Monitoring
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Mapped directly to WIDA Can-Do supports, The Writing Revolution strategies, and live Language Page classroom tools.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectSurface('teacher_planning')}
            className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#17324d] bg-[#f1ede3] hover:bg-[#e7e1d3] rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Customize in Lesson Planner</span>
          </button>
        </div>

        <div className="divide-y divide-[#e2ddd2] bg-white">
          {forecast.recommendations.map((rec) => {
            const href = resolveResourceHref(rec.languagePageResource.routeHint, rec.targetDomain);
            const checked = Boolean(checkedProgress[rec.id]);
            return (
              <article key={rec.id} className="p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-medium text-slate-500">
                    <span
                      className={
                        rec.priority === 'Immediate'
                          ? 'text-[#c2410c] font-bold'
                          : rec.priority === 'Secondary'
                            ? 'text-[#1d4ed8] font-bold'
                            : 'text-[#0f8b8d] font-bold'
                      }
                    >
                      {rec.priority} Priority
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{rec.targetDomain}</span>
                    <span aria-hidden="true"> · </span>
                    <span>Basis: {rec.evidenceBasis}</span>
                  </div>
                  <a
                    href={href}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold text-[#1d4ed8] bg-[#eff6ff] hover:bg-[#dbeafe] transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {rec.languagePageResource.section}: {rec.languagePageResource.title}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>

                <h3 className="text-base font-bold text-[#17324d]">{rec.title}</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{rec.rationale}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-sm">
                  <div className="bg-[#f8f6f1] border border-[#e2ddd2] rounded-lg p-3.5">
                    <div className="text-xs font-bold text-[#17324d]">WIDA Proficiency-Sensitive Scaffold</div>
                    <p className="text-slate-700 mt-1 leading-relaxed text-xs sm:text-sm">{rec.widaScaffold}</p>
                  </div>
                  {rec.writingRevolutionStrategy && (
                    <div className="bg-[#f8f6f1] border border-[#e2ddd2] rounded-lg p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-bold text-[#17324d]">The Writing Revolution Strategy</div>
                        <button
                          type="button"
                          onClick={() => copySnippet(`twr-${rec.id}`, rec.writingRevolutionStrategy || '')}
                          className="no-print text-[11px] font-semibold text-[#1d4ed8] hover:underline cursor-pointer"
                        >
                          {copiedKey === `twr-${rec.id}` ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <p className="text-slate-700 mt-1 leading-relaxed text-xs sm:text-sm">{rec.writingRevolutionStrategy}</p>
                    </div>
                  )}
                  <div className="bg-[#f8f6f1] border border-[#e2ddd2] rounded-lg p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-[#17324d]">Draft Language Objective</div>
                      <button
                        type="button"
                        onClick={() => copySnippet(`obj-${rec.id}`, rec.languageObjective)}
                        className="no-print text-[11px] font-semibold text-[#1d4ed8] hover:underline cursor-pointer"
                      >
                        {copiedKey === `obj-${rec.id}` ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <p className="text-slate-700 mt-1 leading-relaxed text-xs sm:text-sm">{rec.languageObjective}</p>
                  </div>
                  <div className="bg-[#f8f6f1] border border-[#e2ddd2] rounded-lg p-3.5">
                    <div className="text-xs font-bold text-[#17324d]">Progress-Monitoring Check</div>
                    <label className="mt-1.5 flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedProgress((prev) => ({ ...prev, [rec.id]: !prev[rec.id] }))
                        }
                        className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#17324d]"
                      />
                      <span className={`text-xs sm:text-sm leading-relaxed ${checked ? 'line-through text-slate-500' : 'text-slate-700'}`}>
                        {rec.progressMonitoringCheck}
                      </span>
                    </label>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Plain-Language Explanation of Prediction Limitations */}
      <section className="atlas-card rounded-xl p-6 space-y-3 print-break-inside-avoid">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#17324d]">
            <Info className="w-4 h-4 text-[#0f8b8d]" aria-hidden="true" />
            <span>Understanding Prediction Limitations &amp; Data Governance</span>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 text-xs font-semibold text-[#17324d] hover:underline cursor-pointer"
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
