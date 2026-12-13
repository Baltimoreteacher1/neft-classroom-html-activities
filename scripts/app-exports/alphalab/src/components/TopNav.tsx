import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Printer, ArrowLeft } from 'lucide-react';

export type AppSurface =
  | 'teacher_wida'
  | 'teacher_state'
  | 'teacher_scaffolds'
  | 'research_workspace';

interface TopNavProps {
  activeSurface: AppSurface;
  onSelectSurface: (surface: AppSurface) => void;
  onPrintSummary: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeSurface,
  onSelectSurface,
  onPrintSummary,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isResearch = activeSurface === 'research_workspace';

  return (
    <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectSurface('teacher_wida')}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors cursor-pointer"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          The Language Page
        </button>

        {/* Zone 2: Concise single-line navigation links including native Data Analysis dropdown */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onSelectSurface('teacher_wida')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              activeSurface === 'teacher_wida'
                ? 'text-slate-950 border-b-2 border-blue-700'
                : 'hover:text-slate-950'
            }`}
          >
            Teacher Hub
          </button>

          {/* Native Data Analysis Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={dropdownOpen}
              onClick={() => setDropdownOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                activeSurface === 'teacher_state' || activeSurface === 'research_workspace'
                  ? 'text-slate-950 border-b-2 border-blue-700'
                  : 'hover:text-slate-950'
              }`}
            >
              <span>Data Analysis</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 transition-transform duration-150 ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                aria-label="Data Analysis tools"
                className="absolute left-0 mt-2 w-80 bg-white border border-slate-200 rounded-lg shadow-lg py-2 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectSurface('teacher_wida');
                    setDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="text-sm font-semibold text-slate-900">WIDA ACCESS Data Lab</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Teacher-ready growth trajectories, domain ranges, and instructional scaffolds
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectSurface('teacher_state');
                    setDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="text-sm font-semibold text-slate-900">State Assessment Forecasts</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    ELA, Math, Science, and Social Studies benchmark probabilities
                  </div>
                </button>

                <div className="my-1.5 border-t border-slate-100" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectSurface('research_workspace');
                    setDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-blue-50/70 transition-colors cursor-pointer"
                >
                  <div className="text-sm font-semibold text-blue-800">
                    Advanced Research &amp; Model Intelligence
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    AlphaLab adversarial validation, model versions, BKT/IRT lab, and safety controls
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectSurface('teacher_scaffolds')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              activeSurface === 'teacher_scaffolds'
                ? 'text-slate-950 border-b-2 border-blue-700'
                : 'hover:text-slate-950'
            }`}
          >
            Instructional Scaffolds
          </button>

          <button
            type="button"
            onClick={() => onSelectSurface('research_workspace')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
              isResearch ? 'text-blue-700 font-semibold' : 'hover:text-slate-950'
            }`}
          >
            Research Lab
          </button>
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          {isResearch ? (
            <button
              type="button"
              onClick={() => onSelectSurface('teacher_wida')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Teacher View</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPrintSummary}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print Summary</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile compact navigation strip */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-slate-600">
        <button
          type="button"
          onClick={() => onSelectSurface('teacher_wida')}
          className={`whitespace-nowrap py-1 ${activeSurface === 'teacher_wida' ? 'text-blue-700 font-semibold' : ''}`}
        >
          WIDA Data Lab
        </button>
        <button
          type="button"
          onClick={() => onSelectSurface('teacher_state')}
          className={`whitespace-nowrap py-1 ${activeSurface === 'teacher_state' ? 'text-blue-700 font-semibold' : ''}`}
        >
          State Forecasts
        </button>
        <button
          type="button"
          onClick={() => onSelectSurface('teacher_scaffolds')}
          className={`whitespace-nowrap py-1 ${activeSurface === 'teacher_scaffolds' ? 'text-blue-700 font-semibold' : ''}`}
        >
          Scaffolds
        </button>
        <button
          type="button"
          onClick={() => onSelectSurface('research_workspace')}
          className={`whitespace-nowrap py-1 ${isResearch ? 'text-blue-700 font-semibold' : ''}`}
        >
          Advanced Research
        </button>
      </div>
    </header>
  );
};
