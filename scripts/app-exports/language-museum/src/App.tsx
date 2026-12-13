/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { GradeBand } from './data/museumAndTwrData';
import { useLearningStore } from './hooks/useLearningStore';
import { OverviewHome, type AppSection } from './components/OverviewHome';
import { LanguageMuseum, type MuseumLabId } from './components/LanguageMuseum';
import { TwrStudio } from './components/TwrStudio';
import { TeacherBridge } from './components/TeacherBridge';
import { FamilyCorner } from './components/FamilyCorner';
import { ProgressDrawer } from './components/ProgressDrawer';

const NAV_ITEMS: { id: AppSection; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'museum', label: 'Museum' },
  { id: 'twr', label: 'TWR Studio' },
  { id: 'teacher', label: 'Teacher Bridge' },
  { id: 'family', label: 'Family Corner' },
];

export default function App() {
  const [section, setSection] = useState<AppSection>('overview');
  const [museumLab, setMuseumLab] = useState<MuseumLabId>('flashlight');
  const [gradeBand, setGradeBand] = useState<GradeBand>('4–5');
  const [portfolioOpen, setPortfolioOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const store = useLearningStore();

  const handleNavigate = (target: AppSection, lab?: MuseumLabId) => {
    setSection(target);
    if (lab) setMuseumLab(lab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('overview')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
          >
            The Language Page
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? 'text-slate-900 border-sky-700 font-semibold'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (with mobile menu button strictly on <md) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPortfolioOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums"
            >
              {store.totalMilestones > 0 ? `My Portfolio (${store.totalMilestones})` : 'My Portfolio'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1"
            aria-label="Mobile Navigation"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  section === item.id
                    ? 'bg-sky-50 text-sky-900 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Main Content Stage */}
      <main className="flex-1">
        {section === 'overview' && (
          <OverviewHome
            gradeBand={gradeBand}
            onGradeBandChange={setGradeBand}
            onNavigate={handleNavigate}
          />
        )}

        {section === 'museum' && (
          <LanguageMuseum
            initialLab={museumLab}
            gradeBand={gradeBand}
            onGradeBandChange={setGradeBand}
            storeState={store.state}
            onRecordHotspot={store.recordHotspot}
            onRecordHarborClue={store.recordHarborClue}
            onRecordGrownSentence={store.recordGrownSentence}
            onRecordListening={store.recordListening}
            onRecordBuiltWord={store.recordBuiltWord}
          />
        )}

        {section === 'twr' && (
          <TwrStudio
            savedWorks={store.state.twrWorks}
            onSaveWork={store.saveTwrWork}
            onDeleteWork={store.deleteTwrWork}
          />
        )}

        {section === 'teacher' && (
          <TeacherBridge
            gradeBand={gradeBand}
            onGradeBandChange={setGradeBand}
            savedKits={store.state.savedLessonKits}
            onSaveKit={store.saveLessonKit}
            onDeleteKit={store.deleteLessonKit}
          />
        )}

        {section === 'family' && (
          <FamilyCorner
            stories={store.state.languageStories}
            talkTableSessions={store.state.talkTableSessions}
            onSaveStory={store.saveLanguageStory}
            onCompleteTalkSession={store.incrementTalkTable}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <p className="font-display text-sm font-semibold text-slate-900">The Language Page</p>
            <p className="max-w-xl leading-relaxed">
              Independent K–8 language development, TWR writing craft, content-teacher ESOL integration, and multilingual family engagement studio. Practice activities are inspired by WIDA ELD Standards and The Writing Revolution (Hochman Method) and are not officially affiliated with WIDA, DRC, or TWR.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0 font-medium text-slate-600">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className="hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </footer>

      {/* Portfolio Drawer (preview harness enables ZIP download) */}
      <ProgressDrawer
        isOpen={portfolioOpen}
        onClose={() => setPortfolioOpen(false)}
        state={store.state}
        onNavigate={handleNavigate}
        onReset={store.resetProgress}
        showExportZip
      />
    </div>
  );
}
