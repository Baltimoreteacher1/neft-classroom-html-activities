import { X, ArrowRight, RotateCcw, Download } from 'lucide-react';
import type { LearningStoreState } from '../hooks/useLearningStore';
import type { AppSection } from './OverviewHome';
import type { MuseumLabId } from './LanguageMuseum';
import {
  FLASHLIGHT_HOTSPOTS,
  HARBOR_CLUES,
  GREENHOUSE_PUZZLES,
  SOUND_SIGNAL_TRACKS,
  MORPHOLOGY_DICTIONARY,
} from '../data/museumAndTwrData';

interface ProgressDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  state: LearningStoreState;
  onNavigate: (section: AppSection, lab?: MuseumLabId) => void;
  onReset: () => void;
  showExportZip?: boolean;
}

export function ProgressDrawer({
  isOpen,
  onClose,
  state,
  onNavigate,
  onReset,
  showExportZip = false,
}: ProgressDrawerProps) {
  if (!isOpen) return null;

  const jump = (section: AppSection, lab?: MuseumLabId) => {
    onNavigate(section, lab);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-label="Learning Portfolio">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Saved locally on this device</p>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              My Learning Portfolio
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portfolio"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Language Museum Real Progress */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500">The Language Museum</h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-slate-50/50">
              {[
                {
                  label: 'Light & Motion Vocabulary',
                  done: state.discoveredHotspots.length,
                  total: FLASHLIGHT_HOTSPOTS.length,
                  lab: 'flashlight' as MuseumLabId,
                },
                {
                  label: 'Harbor Clues Evidence',
                  done: state.solvedHarborClues.length,
                  total: HARBOR_CLUES.length,
                  lab: 'harbor' as MuseumLabId,
                },
                {
                  label: 'Greenhouse Syntax Blooms',
                  done: state.grownSentences.length,
                  total: GREENHOUSE_PUZZLES.length,
                  lab: 'greenhouse' as MuseumLabId,
                },
                {
                  label: 'Sound Signal Listening',
                  done: state.completedListeningIds.length,
                  total: SOUND_SIGNAL_TRACKS.length,
                  lab: 'sound' as MuseumLabId,
                },
                {
                  label: 'Word Machine Discoveries',
                  done: state.builtWords.length,
                  total: MORPHOLOGY_DICTIONARY.length,
                  lab: 'wordmachine' as MuseumLabId,
                },
              ].map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={() => jump('museum', row.lab)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-white transition-colors"
                >
                  <span className="text-sm font-medium text-slate-800">{row.label}</span>
                  <span className="inline-flex items-center gap-2 font-mono text-xs text-slate-600 tabular-nums">
                    {row.done}/{row.total}
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Writing, Teacher & Family Real Counts */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500">Studios &amp; Saved Artifacts</h3>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => jump('twr')}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-sky-500 text-left flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">TWR Drafted Pieces</p>
                  <p className="text-xs text-slate-500 mt-0.5">Because/But/So, Expansions, SPOs</p>
                </div>
                <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {state.twrWorks.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => jump('teacher')}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-sky-500 text-left flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">Saved ESOL Lesson Kits</p>
                  <p className="text-xs text-slate-500 mt-0.5">Co-planned Content &amp; Language Bridges</p>
                </div>
                <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {state.savedLessonKits.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => jump('family')}
                className="p-4 rounded-xl border border-slate-200 bg-white hover:border-sky-500 text-left flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">Family Talk Table &amp; Stories</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {state.talkTableSessions} talks · {state.languageStories.length} shared stories
                  </p>
                </div>
                <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {state.talkTableSessions + state.languageStories.length}
                </span>
              </button>
            </div>
          </div>
          {showExportZip && (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <h3 className="text-xs font-semibold text-slate-500">Integration Export</h3>
              <a
                href="/exports/language-page-ai-studio-import.zip"
                download="language-page-ai-studio-import.zip"
                className="w-full inline-flex items-center justify-between px-4 py-3 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/70 text-sky-950 transition-colors"
              >
                <span className="text-xs font-semibold">
                  Download Integration Bundle (.zip)
                </span>
                <Download className="w-4 h-4 text-sky-700 shrink-0" />
              </a>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Includes all React modules, 5 generated artworks, curriculum data, storage adapters, and the migration kit for Codex / Claude Code.
              </p>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Local Progress
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
