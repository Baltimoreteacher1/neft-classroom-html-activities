import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  FlaskConical,
  LineChart,
  Printer,
  ShieldCheck,
} from 'lucide-react';

export type AppSurface =
  | 'teacher_wida'
  | 'teacher_planning'
  | 'teacher_state'
  | 'teacher_scaffolds'
  | 'research_workspace';

interface TopNavProps {
  activeSurface: AppSurface;
  onSelectSurface: (surface: AppSurface) => void;
  onPrintSummary: () => void;
}

const WORKSPACE_TABS: Array<{
  id: AppSurface;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'teacher_wida', label: 'Learner Profiles & Growth', shortLabel: 'Profiles & Growth', icon: LineChart },
  { id: 'teacher_planning', label: 'Lesson & Resource Planner', shortLabel: 'Lesson Planner', icon: ClipboardList },
  { id: 'teacher_state', label: 'State Benchmarks', shortLabel: 'Benchmarks', icon: BookOpen },
  { id: 'teacher_scaffolds', label: 'Scaffolds & Progress', shortLabel: 'Scaffolds', icon: ShieldCheck },
  { id: 'research_workspace', label: 'Research & Models', shortLabel: 'Research Lab', icon: FlaskConical },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeSurface,
  onSelectSurface,
  onPrintSummary,
}) => {
  const isResearch = activeSurface === 'research_workspace';

  return (
    <header className="no-print sticky top-0 z-30">
      {/* Primary Language Page Harbor Header */}
      <div className="bg-[#17324d] text-white border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-4">
          <a
            href="/access-teacher/"
            className="inline-flex items-center gap-3 text-white hover:opacity-95 transition-opacity focus-visible:outline-white rounded-md"
          >
            <span
              className="w-9 h-9 rounded-lg bg-white/95 p-1 flex items-center justify-center shrink-0 shadow-xs"
              aria-hidden="true"
            >
              <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true" focusable="false">
                <rect x="2" y="2" width="17" height="17" rx="5.5" fill="#17324d" />
                <rect x="21" y="2" width="17" height="17" rx="5.5" fill="#1fa6a2" />
                <rect x="2" y="21" width="17" height="17" rx="5.5" fill="#f2765a" />
                <rect x="21" y="21" width="17" height="17" rx="5.5" fill="#f2c15b" />
              </svg>
            </span>
            <span className="flex flex-col leading-tight">
              <strong className="text-base font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
                The Language Page
              </strong>
              <small className="text-[11px] font-medium text-slate-200">
                Teacher Hub · Research &amp; Lesson Planning Lab
              </small>
            </span>
          </a>

          {/* Site-wide Language Page navigation */}
          <nav aria-label="The Language Page site" className="flex flex-wrap items-center gap-2">
            <a
              href="/access-teacher/predictive/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1fa6a2] text-[#0b2337] hover:bg-[#32bbb6] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>WIDA Data Studio</span>
            </a>
            <a
              href="/access-teacher/"
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-white/30 text-white hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              Teachers
            </a>
            <a
              href="/access-practice-lab/students"
              className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium rounded-lg border border-white/30 text-white hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              Students
            </a>
            <a
              href="/access-practice-lab/family-start"
              className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium rounded-lg border border-white/30 text-white hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              Families
            </a>
            <a
              href="/access-practice-lab/search?for=teacher"
              className="hidden md:inline-flex px-3 py-1.5 text-xs font-medium rounded-lg border border-white/30 text-white hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              Find Resources
            </a>
          </nav>
        </div>
      </div>

      {/* Workspace Surface Switcher */}
      <div className="bg-[#fffdf8] border-b border-[#e2ddd2]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Research and Planning Workspace Sections"
            className="flex items-center gap-1.5 overflow-x-auto py-0.5"
          >
            {WORKSPACE_TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = activeSurface === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onSelectSurface(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#17324d] text-white shadow-xs'
                      : 'text-[#17324d]/80 hover:text-[#17324d] hover:bg-[#f1ede3]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isResearch ? (
              <button
                type="button"
                onClick={() => onSelectSurface('teacher_planning')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-[#17324d] bg-[#f1ede3] hover:bg-[#e7e1d3] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <ClipboardList className="w-4 h-4" aria-hidden="true" />
                <span className="hidden md:inline">Open Lesson Planner</span>
                <span className="md:hidden">Planner</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPrintSummary}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Print / Save PDF</span>
                <span className="sm:hidden">Print</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
