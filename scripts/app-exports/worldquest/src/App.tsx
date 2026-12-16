import React, { useState } from 'react';
import { Compass } from 'lucide-react';
import { WorldQuestEmbed, type WorldQuestView } from './worldquest';

const NAV_ITEMS: { id: WorldQuestView; label: string }[] = [
  { id: 'explore', label: 'Map' },
  { id: 'missions', label: 'All places' },
  { id: 'passport', label: 'Passport' },
];

/** For adults: in the footer, so a student's menu holds only student places. */
const ADULT_ITEMS: { id: WorldQuestView; label: string }[] = [
  { id: 'teachers', label: 'For teachers' },
  { id: 'families', label: 'For families' },
];

const VIEW_IDS: WorldQuestView[] = ['explore', 'missions', 'passport', 'teachers', 'families'];

/** Read a teacher-friendly deep link: ?view=missions&mission=missing-world-cup-trophy */
function readLink() {
  if (typeof window === 'undefined') return { view: 'explore' as WorldQuestView, missionId: null };
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  return {
    view: VIEW_IDS.includes(view as WorldQuestView) ? (view as WorldQuestView) : 'explore',
    missionId: params.get('mission'),
  };
}

export function App() {
  const link = readLink();
  const [activeView, setActiveView] = useState<WorldQuestView>(link.view);

  return (
    <div className="wq-app min-h-screen bg-[#f2f7fb] text-slate-900">
      <a
        href="#worldquest-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to WorldQuest content
      </a>

      {/* Top bar: name and tabs */}
      <header className="no-print top-0 z-30 md:sticky border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('explore')}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-left"
          >
            <Compass className="h-5 w-5 text-sky-700" aria-hidden="true" />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              WorldQuest
            </span>
          </button>

          {/* Zone 2: Single-Row Navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`whitespace-nowrap text-sm font-semibold transition ${
                    active
                      ? 'text-sky-800 underline decoration-2 underline-offset-8'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Mobile compact nav row */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-2 py-1 md:hidden"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-3 text-sm font-semibold ${
                activeView === item.id ? 'bg-sky-50 text-sky-800' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main id="worldquest-main" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <WorldQuestEmbed
          activeView={activeView}
          onViewChange={setActiveView}
          initialMissionId={link.missionId}
        />
      </main>

      <footer className="no-print mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-slate-600 sm:px-6">
          <p>WorldQuest is practice. It is not an official WIDA or ACCESS score.</p>
          <nav aria-label="For adults" className="flex gap-4">
            {ADULT_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-current={activeView === item.id ? 'page' : undefined}
                onClick={() => {
                  setActiveView(item.id);
                  window.scrollTo(0, 0);
                }}
                className="min-h-11 font-semibold text-sky-800 underline underline-offset-4 hover:text-sky-950"
              >
                {item.label}
              </button>
            ))}
          </nav>
          <a
            href="/access-practice-lab/future-language"
            className="inline-flex items-center gap-1.5 font-semibold text-sky-800 underline underline-offset-4 hover:text-sky-950"
          >
            Back to the Future Language Lab
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
