import { useState, useEffect } from 'react';
import {
  Printer,
  BookmarkCheck,
  Copy,
  Check,
  Trash2,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { GRADE_BANDS, type GradeBand } from '../data/museumAndTwrData';
import {
  CONTENT_SUBJECTS,
  WIDA_KEY_USES,
  ELD_LEVELS,
  CURRICULUM_BRIDGES,
  type ContentSubject,
  type WidaKeyUse,
  type EldLevel,
} from '../data/teacherAndFamilyData';
import type { SavedLessonKit } from '../hooks/useLearningStore';

interface TeacherBridgeProps {
  gradeBand: GradeBand;
  onGradeBandChange: (band: GradeBand) => void;
  savedKits: SavedLessonKit[];
  onSaveKit: (kit: Omit<SavedLessonKit, 'id' | 'savedAt'>) => void;
  onDeleteKit: (id: string) => void;
}

export function TeacherBridge({
  gradeBand,
  onGradeBandChange,
  savedKits,
  onSaveKit,
  onDeleteKit,
}: TeacherBridgeProps) {
  const [subject, setSubject] = useState<ContentSubject>('Science · IQWST');
  const [keyUse, setKeyUse] = useState<WidaKeyUse>('Explain');
  const [focusEld, setFocusEld] = useState<EldLevel>('Level 3 (Developing)');

  const blueprint = CURRICULUM_BRIDGES[subject];

  const [customLessonTitle, setCustomLessonTitle] = useState('');
  const [contentObj, setContentObj] = useState(blueprint.contentObjective);
  const [languageObj, setLanguageObj] = useState(blueprint.languageObjectives[keyUse]);
  const [savedToast, setSavedToast] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setContentObj(blueprint.contentObjective);
    setLanguageObj(blueprint.languageObjectives[keyUse]);
    setCustomLessonTitle(`${subject.split(' · ')[0]}: ${blueprint.unitFocus}`);
  }, [subject, keyUse, blueprint]);

  const handleSaveKit = () => {
    const [subjLabel, currLabel] = subject.split(' · ');
    onSaveKit({
      title: customLessonTitle.trim() || blueprint.unitFocus,
      subject: subjLabel,
      curriculum: currLabel,
      gradeBand,
      keyUse,
      eldLevel: focusEld,
      contentObjective: contentObj,
      languageObjective: languageObj,
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 3000);
  };

  const handleCopyKit = async () => {
    const summary = [
      `THE LANGUAGE PAGE — CONTENT & ESOL LESSON BRIDGE`,
      `Lesson: ${customLessonTitle}`,
      `Curriculum: ${subject} | Grades ${gradeBand} | WIDA Key Use: ${keyUse}`,
      `\nCONTENT OBJECTIVE:\n${contentObj}`,
      `\nLANGUAGE OBJECTIVE:\n${languageObj}`,
      `\nCO-TEACHING ROUTINE: ${blueprint.routine.name} (${blueprint.routine.duration})`,
      ...blueprint.routine.steps.map((s, i) => `${i + 1}. ${s}`),
      `\nTWR WRITING MOVE:\n${blueprint.twrIntegrationMove}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200 no-print">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-indigo-800 tracking-wide mb-2">
            Content-Teacher ESOL Integration · Curriculum &amp; Language Bridge
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight text-balance">
            Co-Plan High-Rigor Content Lessons With Built-In ESOL Scaffolds
          </h1>
          <p className="mt-2.5 text-base text-slate-600 leading-relaxed">
            Built for ELA, Math, Science, and Social Studies teachers collaborating with ESOL specialists. Pair WIDA Key Language Uses, 3-tier supports, TWR moves, and 5-language cognates in under two minutes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyKit}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4 text-slate-600" />}
            {copied ? 'Copied Plan' : 'Copy Plan'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            Print Lesson Kit
          </button>
          <button
            type="button"
            onClick={handleSaveKit}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap"
          >
            <BookmarkCheck className="w-4 h-4" />
            Save to Toolkit
          </button>
        </div>
      </div>

      {savedToast && (
        <div
          role="status"
          className="mt-4 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-900 flex items-center gap-2 no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          Lesson kit saved to your Teacher Toolkit.
        </div>
      )}

      {/* Configurator Controls Bar */}
      <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 no-print">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-600">Core Curriculum Bridge</label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value as ContentSubject)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
          >
            {CONTENT_SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-600">Grade Band</label>
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
            {GRADE_BANDS.map((band) => (
              <button
                key={band}
                type="button"
                onClick={() => onGradeBandChange(band)}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors tabular-nums ${
                  gradeBand === band ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {band}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-600">WIDA Key Language Use</label>
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
            {WIDA_KEY_USES.map((use) => (
              <button
                key={use}
                type="button"
                onClick={() => setKeyUse(use)}
                className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  keyUse === use ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {use}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-600">Highlight Priority ELD Tier</label>
          <select
            value={focusEld}
            onChange={(e) => setFocusEld(e.target.value as EldLevel)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
          >
            {ELD_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Editable Lesson Bridge Document */}
      <div className="mt-6 space-y-8 print-clean">
        {/* Section 1: Editable Dual Objectives */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div className="flex-1 min-w-[240px]">
              <p className="text-xs text-slate-500">
                {subject} · Grades {gradeBand} · WIDA Key Use: {keyUse}
              </p>
              <input
                type="text"
                value={customLessonTitle}
                onChange={(e) => setCustomLessonTitle(e.target.value)}
                aria-label="Lesson Title"
                className="mt-1 w-full font-display text-2xl font-semibold text-slate-900 bg-transparent focus:bg-slate-50 rounded px-1 -ml-1 focus:outline-none"
              />
            </div>
            <Layers className="w-5 h-5 text-indigo-700 shrink-0 no-print" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label htmlFor="content-obj" className="text-xs font-semibold text-slate-700">
                Content Objective (Standards-Aligned Rigor)
              </label>
              <textarea
                id="content-obj"
                rows={3}
                value={contentObj}
                onChange={(e) => setContentObj(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed focus:bg-white focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="lang-obj" className="text-xs font-semibold text-indigo-900">
                Paired Language Objective ({keyUse} Function + Support)
              </label>
              <textarea
                id="lang-obj"
                rows={3}
                value={languageObj}
                onChange={(e) => setLanguageObj(e.target.value)}
                className="w-full rounded-lg border border-indigo-200 bg-indigo-50/40 px-3.5 py-2.5 text-sm text-slate-900 leading-relaxed focus:bg-white focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Three-Tier Differentiated Scaffolds */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[
            { tier: ELD_LEVELS[0], data: blueprint.tier12Scaffold },
            { tier: ELD_LEVELS[1], data: blueprint.tier3Scaffold },
            { tier: ELD_LEVELS[2], data: blueprint.tier45Scaffold },
          ].map(({ tier, data }) => {
            const isFocused = focusEld === tier;
            return (
              <div
                key={tier}
                className={`rounded-xl p-6 border flex flex-col justify-between gap-4 transition-colors ${
                  isFocused
                    ? 'bg-sky-50/50 border-sky-500'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{tier}</p>
                    <h3 className="font-display text-lg font-semibold text-slate-900 mt-0.5">
                      {data.label}
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {data.frames.map((frame, i) => (
                      <p
                        key={i}
                        className="font-mono text-xs text-slate-800 bg-white border border-slate-200 rounded-lg p-2.5 leading-relaxed"
                      >
                        {frame}
                      </p>
                    ))}
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                  <span className="font-semibold text-slate-800 block mb-0.5">Visual &amp; Access Move</span>
                  {data.visualMove}
                </div>
              </div>
            );
          })}
        </div>

        {/* Section 3: High-Leverage Routine + TWR Move + Cognate Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Co-Teaching Routine & TWR Bridge (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="pb-3 border-b border-slate-200">
              <p className="text-xs text-slate-500">
                High-Leverage Co-Teaching Routine · {blueprint.routine.duration}
              </p>
              <h3 className="font-display text-xl font-semibold text-slate-900 mt-0.5">
                {blueprint.routine.name}
              </h3>
              <p className="text-xs text-slate-600 mt-1">{blueprint.routine.purpose}</p>
            </div>

            <ol className="space-y-2.5 text-sm text-slate-700">
              {blueprint.routine.steps.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-sky-700 mt-0.5 tabular-nums">
                    0{i + 1}.
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>

            <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-lg space-y-1">
              <p className="text-xs font-semibold text-amber-900">Integrated TWR Writing Move</p>
              <p className="text-xs text-amber-950 leading-relaxed">{blueprint.twrIntegrationMove}</p>
            </div>
          </div>

          {/* 5-Language Cognate Bridge Matrix (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="font-display text-xl font-semibold text-slate-900">
                Cross-Linguistic Cognate &amp; Home-Language Bridge
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Activate students’ multilingual repertoires before introducing dense content readings
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-3 px-4 font-semibold">English Term</th>
                    <th className="py-3 px-3 font-semibold">Español</th>
                    <th className="py-3 px-3 font-semibold">Français</th>
                    <th className="py-3 px-3 font-semibold">Kreyòl</th>
                    <th className="py-3 px-4 font-semibold">العربية</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {blueprint.cognates.map((row) => (
                    <tr key={row.english} className="align-top">
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-900 block">{row.english}</span>
                        <span className="text-[11px] text-slate-500 leading-snug block mt-0.5">
                          {row.studentFriendlyMeaning}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-medium text-sky-900">{row.spanish}</td>
                      <td className="py-3.5 px-3 font-medium text-slate-700">{row.french}</td>
                      <td className="py-3.5 px-3 font-medium text-slate-700">{row.creole}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-700">{row.arabic}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Lesson Kits Toolkit */}
      {savedKits.length > 0 && (
        <div className="mt-12 pt-8 border-t border-slate-200 no-print">
          <h2 className="font-display text-xl font-semibold text-slate-900 mb-4">
            Saved Teacher Toolkit ({savedKits.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedKits.map((kit) => (
              <article
                key={kit.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      {kit.subject} · {kit.curriculum} · Grades {kit.gradeBand} · {kit.keyUse}
                    </p>
                    <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                      {kit.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteKit(kit.id)}
                    aria-label="Remove saved kit"
                    className="text-slate-400 hover:text-rose-700 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong>Language Objective:</strong> {kit.languageObjective}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
