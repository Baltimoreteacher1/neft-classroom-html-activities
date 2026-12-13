import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Flashlight,
  Sun,
  Volume2,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Mic,
  Square,
  Play,
  Compass,
  Sprout,
  Headphones,
  Cog,
  Eye,
  BookOpen,
} from 'lucide-react';
import { SITE_ASSETS } from '../data/assets';
import {
  GRADE_BANDS,
  FLASHLIGHT_HOTSPOTS,
  HARBOR_CLUES,
  GREENHOUSE_PUZZLES,
  SOUND_SIGNAL_TRACKS,
  PREFIXES,
  ROOTS,
  SUFFIXES,
  MORPHOLOGY_DICTIONARY,
  type GradeBand,
} from '../data/museumAndTwrData';
import { ResilientImage } from './ResilientImage';
import type { LearningStoreState } from '../hooks/useLearningStore';

export type MuseumLabId = 'flashlight' | 'harbor' | 'greenhouse' | 'sound' | 'wordmachine';

interface LanguageMuseumProps {
  initialLab?: MuseumLabId;
  gradeBand: GradeBand;
  onGradeBandChange: (band: GradeBand) => void;
  storeState: LearningStoreState;
  onRecordHotspot: (id: string) => void;
  onRecordHarborClue: (id: string) => void;
  onRecordGrownSentence: (id: string) => void;
  onRecordListening: (id: string) => void;
  onRecordBuiltWord: (word: string) => void;
}

const LAB_TABS: { id: MuseumLabId; label: string; domain: string }[] = [
  { id: 'flashlight', label: 'Light & Motion Tour', domain: 'Visual Vocabulary' },
  { id: 'harbor', label: 'Harbor Clues', domain: 'Reading & Evidence' },
  { id: 'greenhouse', label: 'Syntax Conservatory', domain: 'Sentence Building' },
  { id: 'sound', label: 'Sound Signal', domain: 'Listening & Speaking' },
  { id: 'wordmachine', label: 'Word Machine', domain: 'Morphology' },
];

function speakText(text: string, rate = 0.92, onEnd?: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = rate;
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }
  window.speechSynthesis.speak(utterance);
}

export function LanguageMuseum({
  initialLab = 'flashlight',
  gradeBand,
  onGradeBandChange,
  storeState,
  onRecordHotspot,
  onRecordHarborClue,
  onRecordGrownSentence,
  onRecordListening,
  onRecordBuiltWord,
}: LanguageMuseumProps) {
  const [activeLab, setActiveLab] = useState<MuseumLabId>(initialLab);

  useEffect(() => {
    setActiveLab(initialLab);
  }, [initialLab]);

  // Cancel any active TTS when switching labs or unmounting
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [activeLab]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header Row & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-sky-700 tracking-wide mb-2">
            The Language Museum · Interactive K–8 Practice Labs
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight text-balance">
            Explore Listening, Speaking, Reading, and Syntax in Motion
          </h1>
          <p className="mt-2.5 text-base text-slate-600 leading-relaxed">
            Five hands-on exhibits aligned to WIDA academic language domains. Choose a gallery wing and your grade band to begin practicing.
          </p>
        </div>

        {/* Grade Band Segmented Control */}
        <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
          <span className="text-xs text-slate-500 font-medium">Grade Band</span>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80" role="group" aria-label="Select Grade Band">
            {GRADE_BANDS.map((band) => (
              <button
                key={band}
                type="button"
                onClick={() => onGradeBandChange(band)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  gradeBand === band
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Grades {band}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Exhibit Selector Bar */}
      <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Language Museum Exhibits">
        {LAB_TABS.map((tab) => {
          const isActive = activeLab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveLab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 border ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`ml-2 text-xs ${isActive ? 'text-slate-300' : 'text-slate-400'}`}>
                · {tab.domain}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Exhibit Stage */}
      <div className="mt-6">
        {activeLab === 'flashlight' && (
          <FlashlightGalleryLab
            discoveredIds={storeState.discoveredHotspots}
            onDiscover={onRecordHotspot}
          />
        )}
        {activeLab === 'harbor' && (
          <HarborCluesLab
            solvedIds={storeState.solvedHarborClues}
            onSolve={onRecordHarborClue}
          />
        )}
        {activeLab === 'greenhouse' && (
          <GreenhouseSyntaxLab
            gradeBand={gradeBand}
            grownIds={storeState.grownSentences}
            onGrow={onRecordGrownSentence}
          />
        )}
        {activeLab === 'sound' && (
          <SoundSignalLab
            gradeBand={gradeBand}
            completedIds={storeState.completedListeningIds}
            onComplete={onRecordListening}
          />
        )}
        {activeLab === 'wordmachine' && (
          <WordMachineLab
            builtWords={storeState.builtWords}
            onBuildWord={onRecordBuiltWord}
          />
        )}
      </div>
    </section>
  );
}

/* ============================================================================
   EXHIBIT 1: LIGHT & MOTION FLASHLIGHT TOUR
============================================================================ */
function FlashlightGalleryLab({
  discoveredIds,
  onDiscover,
}: {
  discoveredIds: string[];
  onDiscover: (id: string) => void;
}) {
  const [flashlightOn, setFlashlightOn] = useState(true);
  const [pointer, setPointer] = useState({ x: 26, y: 24 });
  const [selectedId, setSelectedId] = useState<string>(FLASHLIGHT_HOTSPOTS[0].id);
  const [studentSentence, setStudentSentence] = useState('');
  const [showMentor, setShowMentor] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const selectedHotspot = useMemo(
    () => FLASHLIGHT_HOTSPOTS.find((h) => h.id === selectedId) ?? FLASHLIGHT_HOTSPOTS[0],
    [selectedId]
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setPointer({ x, y });
  };

  const handleSelectHotspot = (id: string, x: number, y: number) => {
    setSelectedId(id);
    setPointer({ x, y });
    setStudentSentence('');
    setShowMentor(false);
    onDiscover(id);
  };

  const includesTargetWord = studentSentence
    .toLowerCase()
    .includes(selectedHotspot.word.toLowerCase().slice(0, Math.max(4, selectedHotspot.word.length - 2)));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Interactive Canvas (7 cols) */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Gallery Room 01: Light & Motion at Dusk
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Move the beam across the canvas and click glowing targets · {discoveredIds.length} of {FLASHLIGHT_HOTSPOTS.length} collected
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFlashlightOn((v) => !v)}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            {flashlightOn ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-600" />
                Gallery Lights On
              </>
            ) : (
              <>
                <Flashlight className="w-3.5 h-3.5 text-sky-700" />
                Flashlight Mode
              </>
            )}
          </button>
        </div>

        {/* Interactive Painting Viewport */}
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          className="relative aspect-[16/9] w-full select-none overflow-hidden bg-slate-950 cursor-crosshair"
        >
          <ResilientImage
            src={SITE_ASSETS.lightAndMotion.src}
            alt={SITE_ASSETS.lightAndMotion.alt}
            fallbackTitle={SITE_ASSETS.lightAndMotion.caption}
            containerClassName="w-full h-full"
            className="w-full h-full object-cover"
          />

          {/* Flashlight Darkness Veil */}
          {flashlightOn && (
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-200"
              style={{
                background: `radial-gradient(circle 140px at ${pointer.x}% ${pointer.y}%, rgba(15, 23, 42, 0.04) 0%, rgba(15, 23, 42, 0.45) 55%, rgba(15, 23, 42, 0.88) 100%)`,
              }}
            />
          )}

          {/* Pinpoint Hotspots */}
          {FLASHLIGHT_HOTSPOTS.map((spot, idx) => {
            const isSelected = spot.id === selectedId;
            const isFound = discoveredIds.includes(spot.id);
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => handleSelectHotspot(spot.id, spot.x, spot.y)}
                aria-label={`Inspect ${spot.label}: vocabulary word ${spot.word}`}
                style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-xs font-mono font-semibold transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-white ${
                  isSelected
                    ? 'bg-sky-600 text-white ring-4 ring-white/80 scale-110'
                    : isFound
                      ? 'bg-emerald-600/95 text-white ring-2 ring-white/70 hover:scale-105'
                      : 'bg-slate-900/80 text-amber-200 ring-2 ring-amber-300/80 hover:scale-110'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Discovery Strip Below Painting */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {FLASHLIGHT_HOTSPOTS.map((spot, index) => {
              const found = discoveredIds.includes(spot.id);
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => handleSelectHotspot(spot.id, spot.x, spot.y)}
                  className={`font-medium transition-colors whitespace-nowrap ${
                    spot.id === selectedId
                      ? 'text-sky-700 underline underline-offset-4'
                      : found
                        ? 'text-emerald-700 hover:text-emerald-800'
                        : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {index + 1}. {spot.word}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-slate-500">Tap any number or sweep your lens</span>
        </div>
      </div>

      {/* Right Vocabulary & Writing Deck (5 cols) */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500">
              {selectedHotspot.label} · {selectedHotspot.partOfSpeech}
            </p>
            <h3 className="font-display text-2xl font-semibold text-slate-900 mt-1">
              {selectedHotspot.word}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => speakText(`${selectedHotspot.word}. ${selectedHotspot.definition}`)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            Hear Word
          </button>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{selectedHotspot.definition}</p>

        {/* Multilingual Cognate Bridge */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4">
          <p className="text-xs font-semibold text-slate-700 mb-2">Multilingual Cognate Connections</p>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <span className="block text-slate-500">Español</span>
              <span className="font-semibold text-slate-900">{selectedHotspot.cognates.es}</span>
            </div>
            <div>
              <span className="block text-slate-500">Français</span>
              <span className="font-semibold text-slate-900">{selectedHotspot.cognates.fr}</span>
            </div>
            <div>
              <span className="block text-slate-500">العربية</span>
              <span className="font-semibold text-slate-900">{selectedHotspot.cognates.ar}</span>
            </div>
          </div>
        </div>

        {/* Observation & Descriptive Frame */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-700">Look Closely & Write</p>
          <p className="text-sm text-slate-600">{selectedHotspot.observationPrompt}</p>
          <p className="text-xs font-mono text-sky-900 bg-sky-50/70 border border-sky-200/70 rounded-lg p-3 leading-relaxed">
            Frame: {selectedHotspot.sentenceFrame}
          </p>
          <textarea
            rows={3}
            value={studentSentence}
            onChange={(e) => setStudentSentence(e.target.value)}
            placeholder={`Compose your observation using "${selectedHotspot.word}"...`}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {studentSentence.trim().length > 10 ? (
              includesTargetWord ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Target word integrated cleanly
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                  <AlertCircle className="w-4 h-4" />
                  Try weaving “{selectedHotspot.word}” into your sentence
                </span>
              )
            ) : (
              <span className="text-slate-500">Write a complete sentence to check your word craft</span>
            )}

            <button
              type="button"
              onClick={() => setShowMentor((v) => !v)}
              className="text-sky-700 hover:text-sky-900 font-semibold underline underline-offset-4 whitespace-nowrap"
            >
              {showMentor ? 'Hide Model' : 'View Mentor Model'}
            </button>
          </div>

          {showMentor && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 leading-relaxed">
              <span className="block text-xs font-semibold text-slate-500 mb-1">Mentor Observation</span>
              {selectedHotspot.mentorExample}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   EXHIBIT 2: HARBOR CLUES READING & EVIDENCE LAB
============================================================================ */
function HarborCluesLab({
  solvedIds,
  onSolve,
}: {
  solvedIds: string[];
  onSolve: (id: string) => void;
}) {
  const [selectedClueId, setSelectedClueId] = useState(HARBOR_CLUES[0].id);
  const [pickedOption, setPickedOption] = useState<string | null>(null);

  const clue = useMemo(
    () => HARBOR_CLUES.find((c) => c.id === selectedClueId) ?? HARBOR_CLUES[0],
    [selectedClueId]
  );

  const selectedAnswer = clue.options.find((o) => o.id === pickedOption);

  const handleSelectClue = (id: string) => {
    setSelectedClueId(id);
    setPickedOption(null);
  };

  const handlePickOption = (optionId: string, isCorrect: boolean) => {
    setPickedOption(optionId);
    if (isCorrect) {
      onSolve(clue.id);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Harbor Research Station — Visual & Textual Evidence
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Inspect a numbered marker on the dock to unlock its field log · {solvedIds.length} of {HARBOR_CLUES.length} solved
            </p>
          </div>
          <Compass className="w-4 h-4 text-sky-700" aria-hidden="true" />
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
          <ResilientImage
            src={SITE_ASSETS.harborClues.src}
            alt={SITE_ASSETS.harborClues.alt}
            fallbackTitle={SITE_ASSETS.harborClues.caption}
            containerClassName="w-full h-full"
            className="w-full h-full object-cover"
          />

          {HARBOR_CLUES.map((item, idx) => {
            const isSelected = item.id === selectedClueId;
            const isSolved = solvedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectClue(item.id)}
                aria-label={`Inspect clue ${idx + 1}: ${item.title}`}
                style={{ left: `${item.x}%`, top: `${item.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-xs font-mono font-semibold shadow-md transition-transform duration-150 ${
                  isSelected
                    ? 'bg-sky-700 text-white ring-4 ring-white scale-110'
                    : isSolved
                      ? 'bg-emerald-700 text-white ring-2 ring-white hover:scale-105'
                      : 'bg-slate-900/90 text-white ring-2 ring-white/90 hover:scale-110'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {HARBOR_CLUES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectClue(item.id)}
              className={`font-medium whitespace-nowrap ${
                item.id === selectedClueId
                  ? 'text-sky-700 underline underline-offset-4'
                  : solvedIds.includes(item.id)
                    ? 'text-emerald-700'
                    : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Clue {idx + 1}: {item.title.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Right Field Log & Evidence Check */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="pb-4 border-b border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">Harbor Field Evidence</p>
            <button
              type="button"
              onClick={() => speakText(`${clue.evidenceNote} ${clue.fieldLogQuote}`)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Read Aloud
            </button>
          </div>
          <h3 className="font-display text-2xl font-semibold text-slate-900 mt-1">{clue.title}</h3>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-slate-700 leading-relaxed">{clue.evidenceNote}</p>
          <blockquote className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 italic leading-relaxed">
            {clue.fieldLogQuote}
          </blockquote>
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-900">{clue.question}</p>
          <div className="space-y-2.5">
            {clue.options.map((option) => {
              const isPicked = pickedOption === option.id;
              let stateClasses = 'bg-white border-slate-200 hover:border-slate-400 text-slate-800';
              if (isPicked && option.isCorrect) {
                stateClasses = 'bg-emerald-50 border-emerald-500 text-emerald-950';
              } else if (isPicked && !option.isCorrect) {
                stateClasses = 'bg-amber-50 border-amber-500 text-amber-950';
              }
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handlePickOption(option.id, option.isCorrect)}
                  className={`w-full text-left p-3.5 rounded-lg border text-sm transition-colors ${stateClasses}`}
                >
                  <span className="font-mono text-xs font-semibold uppercase mr-2 text-slate-500">
                    {option.id}.
                  </span>
                  {option.text}
                </button>
              );
            })}
          </div>

          {selectedAnswer && (
            <div
              className={`p-3.5 rounded-lg border text-sm flex items-start gap-2.5 ${
                selectedAnswer.isCorrect
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {selectedAnswer.isCorrect ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              )}
              <span>{selectedAnswer.explanation}</span>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-200">
          <p className="text-xs font-semibold text-slate-600 mb-1.5">Academic Evidence Frame (WIDA Explain)</p>
          <p className="text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3">
            {clue.widaFrame}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   EXHIBIT 3: GREENHOUSE SYNTAX CONSERVATORY
============================================================================ */
function GreenhouseSyntaxLab({
  gradeBand,
  grownIds,
  onGrow,
}: {
  gradeBand: GradeBand;
  grownIds: string[];
  onGrow: (id: string) => void;
}) {
  const puzzle = useMemo(
    () => GREENHOUSE_PUZZLES.find((p) => p.gradeBand === gradeBand) ?? GREENHOUSE_PUZZLES[0],
    [gradeBand]
  );

  // Deterministically scrambled initial tile order
  const scrambledPool = useMemo(() => {
    const copy = [...puzzle.orderedTiles];
    if (copy.length >= 3) {
      return [copy[copy.length - 1], copy[0], ...copy.slice(1, -1)];
    }
    return copy.reverse();
  }, [puzzle]);

  const [placedIds, setPlacedIds] = useState<string[]>([]);
  const [checkedStatus, setCheckedStatus] = useState<'idle' | 'correct' | 'retry'>('idle');

  useEffect(() => {
    setPlacedIds([]);
    setCheckedStatus('idle');
  }, [puzzle.id]);

  const availableTiles = scrambledPool.filter((t) => !placedIds.includes(t.id));
  const placedTiles = placedIds
    .map((id) => puzzle.orderedTiles.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const growthRatio =
    checkedStatus === 'correct'
      ? 1
      : placedTiles.length / Math.max(1, puzzle.orderedTiles.length);

  const handleAddTile = (id: string) => {
    setPlacedIds((prev) => [...prev, id]);
    setCheckedStatus('idle');
  };

  const handleRemoveTile = (id: string) => {
    setPlacedIds((prev) => prev.filter((item) => item !== id));
    setCheckedStatus('idle');
  };

  const handleVerify = () => {
    const isExact =
      placedIds.length === puzzle.orderedTiles.length &&
      placedIds.every((id, index) => id === puzzle.orderedTiles[index].id);
    if (isExact) {
      setCheckedStatus('correct');
      onGrow(puzzle.id);
    } else {
      setCheckedStatus('retry');
    }
  };

  const handleReset = () => {
    setPlacedIds([]);
    setCheckedStatus('idle');
  };

  const assembledSentence = placedTiles.map((t) => t.text).join(' ');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Conservatory Visual & Live Botanical Growth Meter (6 cols) */}
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {puzzle.specimenName}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Grades {puzzle.gradeBand} · {puzzle.focusSkill}
            </p>
          </div>
          <Sprout className="w-4 h-4 text-emerald-700" aria-hidden="true" />
        </div>

        <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
          <ResilientImage
            src={SITE_ASSETS.greenhouseSyntax.src}
            alt={SITE_ASSETS.greenhouseSyntax.alt}
            fallbackTitle={SITE_ASSETS.greenhouseSyntax.caption}
            containerClassName="w-full h-full"
            className="w-full h-full object-cover"
          />

          {/* Live Botanical Growth Overlay Card */}
          <div className="absolute inset-x-4 bottom-4 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg p-4 flex items-center gap-4">
            {/* Dynamic SVG Botanical Plant */}
            <svg viewBox="0 0 80 80" className="w-16 h-16 shrink-0" aria-hidden="true">
              {/* Terracotta Pot */}
              <path d="M22 56 L58 56 L53 74 L27 74 Z" fill="#B45309" opacity="0.85" />
              <rect x="19" y="51" width="42" height="6" rx="2" fill="#92400E" />
              {/* Stem grows smoothly with placement progress */}
              <path
                d={`M40 51 Q38 ${51 - growthRatio * 18} 40 ${51 - growthRatio * 34}`}
                stroke="#047857"
                strokeWidth="3.5"
                fill="none"
                strokeLinecap="round"
              />
              {/* Leaves appear as clauses are added */}
              {growthRatio >= 0.33 && (
                <path d="M40 42 C30 39 25 32 29 29 C34 27 39 34 40 42 Z" fill="#059669" />
              )}
              {growthRatio >= 0.66 && (
                <path d="M40 35 C50 31 55 24 51 21 C46 19 41 27 40 35 Z" fill="#10B981" />
              )}
              {/* Golden Citrus Blossom on mastery */}
              {checkedStatus === 'correct' && (
                <g>
                  <circle cx="40" cy="15" r="7" fill="#F59E0B" />
                  <circle cx="40" cy="15" r="3" fill="#FEF3C7" />
                </g>
              )}
            </svg>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900">
                {checkedStatus === 'correct'
                  ? 'Full Botanical Bloom — Syntax Mastered'
                  : `Growth Stage: ${Math.round(growthRatio * 100)}% (${placedTiles.length}/${puzzle.orderedTiles.length} clauses placed)`}
              </p>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{puzzle.grammarTip}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Interactive Clause Assembly Workbench (6 cols) */}
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div>
          <p className="text-xs font-medium text-emerald-700 mb-1">
            Conservatory Task · {grownIds.length} of {GREENHOUSE_PUZZLES.length} specimens bloomed
          </p>
          <h3 className="font-display text-xl font-semibold text-slate-900">{puzzle.instruction}</h3>
        </div>

        {/* Sentence Assembly Tray */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Your Sentence Planter (click any placed clause to remove)</span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
          <div className="min-h-[104px] p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 flex flex-wrap content-start gap-2.5">
            {placedTiles.length === 0 ? (
              <p className="text-sm text-slate-400 self-center">
                Select clause tiles below in logical syntactic order...
              </p>
            ) : (
              placedTiles.map((tile, index) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleRemoveTile(tile.id)}
                  className="text-left px-3.5 py-2 rounded-lg bg-white border border-sky-300 text-slate-900 shadow-xs hover:border-rose-300 transition-colors"
                >
                  <span className="block text-[11px] font-mono text-sky-700">
                    {index + 1}. {tile.role}
                  </span>
                  <span className="text-sm font-medium">{tile.text}</span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Available Clause Bank */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-600">Available Clause Tiles</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {availableTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => handleAddTile(tile.id)}
                className="text-left p-3.5 rounded-lg border border-slate-200 bg-white hover:border-sky-600 hover:bg-sky-50/40 transition-colors"
              >
                <span className="block text-[11px] font-mono text-slate-500 mb-0.5">{tile.role}</span>
                <span className="text-sm font-medium text-slate-900">{tile.text}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Action & Verification Bar */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={placedTiles.length !== puzzle.orderedTiles.length}
              onClick={handleVerify}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              Check Sentence
            </button>
            {assembledSentence && (
              <button
                type="button"
                onClick={() => speakText(assembledSentence)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Volume2 className="w-4 h-4" />
                Listen
              </button>
            )}
          </div>

          {checkedStatus === 'correct' && (
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Exact syntax! Your botanical sentence bloomed.
            </div>
          )}
          {checkedStatus === 'retry' && (
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              Check the clause roles and punctuation—try adjusting the order.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   EXHIBIT 4: SOUND SIGNAL LISTENING & SPEAKING STUDIO
============================================================================ */
function SoundSignalLab({
  gradeBand,
  completedIds,
  onComplete,
}: {
  gradeBand: GradeBand;
  completedIds: string[];
  onComplete: (id: string) => void;
}) {
  const track = useMemo(
    () => SOUND_SIGNAL_TRACKS.find((t) => t.gradeBand === gradeBand) ?? SOUND_SIGNAL_TRACKS[0],
    [gradeBand]
  );

  const [speed, setSpeed] = useState<number>(0.9);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [pickedOption, setPickedOption] = useState<string | null>(null);

  // Speaking Studio (real browser MediaRecorder)
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [selfChecks, setSelfChecks] = useState({ clearVoice: false, usedFrame: false, usedVocab: false });
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setIsPlaying(false);
    setPickedOption(null);
    setShowTranscript(false);
    setAudioUrl(null);
    setMicError(null);
    setSelfChecks({ clearVoice: false, usedFrame: false, usedVocab: false });
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [track.id]);

  const handlePlayToggle = () => {
    if (isPlaying) {
      window.speechSynthesis?.cancel();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      speakText(track.transcript, speed, () => setIsPlaying(false));
    }
  };

  const handleStartRecording = async () => {
    setMicError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Microphone recording is not available in this browser. Practice aloud with a partner using the frame above.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicError('Microphone permission was declined. You can still rehearse aloud and use the fluency checklist below.');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const pickedAnswerObj = track.options.find((o) => o.id === pickedOption);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Listening Deck (7 cols) */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500">
              Grades {track.gradeBand} · {track.domain} · {track.speakerRole} · {track.durationLabel}
            </p>
            <h2 className="font-display text-2xl font-semibold text-slate-900 mt-1">{track.title}</h2>
          </div>
          <Headphones className="w-5 h-5 text-sky-700 shrink-0" aria-hidden="true" />
        </div>

        {/* Acoustic Player Console */}
        <div className="bg-slate-900 text-white rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handlePlayToggle}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {isPlaying ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? 'Stop Audio' : 'Play Listening Passage'}
            </button>

            <div className="flex items-center gap-1 p-1 bg-slate-800 rounded-lg" role="group" aria-label="Playback Speed">
              {[
                { rate: 0.75, label: '0.75× Careful' },
                { rate: 0.9, label: '0.9× Guided' },
                { rate: 1.0, label: '1.0× Natural' },
              ].map((opt) => (
                <button
                  key={opt.rate}
                  type="button"
                  onClick={() => setSpeed(opt.rate)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors whitespace-nowrap ${
                    speed === opt.rate ? 'bg-white text-slate-900 font-semibold' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Acoustic Waveform Bars */}
          <div className="h-14 flex items-center justify-between gap-1 px-2" aria-hidden="true">
            {Array.from({ length: 36 }).map((_, i) => {
              const baseHeight = 22 + ((i * 19) % 58);
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-all duration-200 ${
                    isPlaying ? 'bg-sky-400' : 'bg-slate-700'
                  }`}
                  style={{
                    height: isPlaying ? `${25 + ((i * 29 + 40) % 70)}%` : `${Math.max(18, baseHeight * 0.45)}%`,
                  }}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>{isPlaying ? 'Audio narration playing...' : 'Ready to listen — adjust speed for comfortable comprehension'}</span>
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="inline-flex items-center gap-1.5 text-sky-300 hover:text-white font-medium whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              {showTranscript ? 'Hide Transcript' : 'Show Transcript'}
            </button>
          </div>
        </div>

        {showTranscript && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
            <p className="text-xs font-semibold text-slate-500">Read-Along Script</p>
            <p className="text-sm text-slate-800 leading-relaxed">{track.transcript}</p>
            <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {track.keyVocab.map((v) => (
                <div key={v.word}>
                  <span className="font-semibold text-slate-900">{v.word}:</span>{' '}
                  <span className="text-slate-600">{v.meaning}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Listening Comprehension Check */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">{track.comprehensionQuestion}</h3>
            {completedIds.includes(track.id) && (
              <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">Completed</span>
            )}
          </div>
          <div className="space-y-2">
            {track.options.map((opt) => {
              const isPicked = pickedOption === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPickedOption(opt.id);
                    if (opt.isCorrect) onComplete(track.id);
                  }}
                  className={`w-full text-left p-3.5 rounded-lg border text-sm transition-colors ${
                    isPicked && opt.isCorrect
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                      : isPicked && !opt.isCorrect
                        ? 'bg-amber-50 border-amber-500 text-amber-950'
                        : 'bg-white border-slate-200 hover:border-slate-400 text-slate-800'
                  }`}
                >
                  <span className="font-mono text-xs uppercase text-slate-500 mr-2">{opt.id}.</span>
                  {opt.text}
                </button>
              );
            })}
          </div>
          {pickedAnswerObj && (
            <p className={`text-xs font-semibold ${pickedAnswerObj.isCorrect ? 'text-emerald-700' : 'text-amber-700'}`}>
              {pickedAnswerObj.isCorrect
                ? 'Accurate listening! Now move to the Speaking Booth to practice summarizing aloud.'
                : 'Listen once more at 0.75× speed or toggle the transcript to verify the key detail.'}
            </p>
          )}
        </div>
      </div>

      {/* Right Speaking Studio (5 cols) */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="pb-4 border-b border-slate-200">
          <p className="text-xs text-slate-500">Oral Fluency & WIDA Speaking Practice</p>
          <h3 className="font-display text-xl font-semibold text-slate-900 mt-1">Speaking Response Booth</h3>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{track.speakingPrompt}</p>

        <div className="p-3.5 bg-sky-50/70 border border-sky-200/80 rounded-lg">
          <p className="text-xs font-semibold text-sky-900 mb-1">Academic Speaking Frame</p>
          <p className="text-xs font-mono text-sky-950 leading-relaxed">{track.speakingFrame}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isRecording ? (
            <button
              type="button"
              onClick={handleStartRecording}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Mic className="w-4 h-4" />
              Record My Response
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecording}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-rose-700 text-white text-sm font-semibold hover:bg-rose-800 transition-colors whitespace-nowrap"
            >
              <Square className="w-4 h-4" />
              Stop Recording
            </button>
          )}
          {isRecording && <span className="text-xs font-semibold text-rose-700">Recording aloud...</span>}
        </div>

        {micError && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-relaxed">
            {micError}
          </p>
        )}

        {audioUrl && (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <p className="text-xs font-semibold text-slate-700">Your Recorded Playback</p>
            <audio controls src={audioUrl} className="w-full h-10" />
          </div>
        )}

        {/* Self-Assessment Speaking Rubric */}
        <div className="pt-4 border-t border-slate-200 space-y-2.5">
          <p className="text-xs font-semibold text-slate-700">Oral Self-Check</p>
          {[
            { key: 'clearVoice' as const, label: 'I spoke at a steady pace loud enough for a listener.' },
            { key: 'usedFrame' as const, label: 'I connected two complete ideas with a strong connector.' },
            { key: 'usedVocab' as const, label: `I included academic vocabulary (${track.keyVocab.map((k) => k.word).join(', ')}).` },
          ].map((item) => (
            <label key={item.key} className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={selfChecks[item.key]}
                onChange={(e) => setSelfChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                className="mt-0.5 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   EXHIBIT 5: WORD MACHINE MORPHOLOGY LAB
============================================================================ */
function WordMachineLab({
  builtWords,
  onBuildWord,
}: {
  builtWords: string[];
  onBuildWord: (word: string) => void;
}) {
  const [prefixId, setPrefixId] = useState('trans');
  const [rootId, setRootId] = useState('port');
  const [suffixId, setSuffixId] = useState('ation');

  const prefixObj = PREFIXES.find((p) => p.id === prefixId) ?? PREFIXES[0];
  const rootObj = ROOTS.find((r) => r.id === rootId) ?? ROOTS[0];
  const suffixObj = SUFFIXES.find((s) => s.id === suffixId) ?? SUFFIXES[0];

  const matchedWord = useMemo(
    () =>
      MORPHOLOGY_DICTIONARY.find(
        (entry) => entry.prefixId === prefixId && entry.rootId === rootId && entry.suffixId === suffixId
      ),
    [prefixId, rootId, suffixId]
  );

  useEffect(() => {
    if (matchedWord) {
      onBuildWord(matchedWord.word);
    }
  }, [matchedWord, onBuildWord]);

  const rawSynthesis = `${prefixId === 'none' ? '' : prefixObj.part.replace('-', '')}${rootObj.part}${
    suffixId === 'none' ? '' : suffixObj.part.split(' ')[0].replace('-', '')
  }`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Mechanical Morpheme Selector (7 cols) */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              The Academic Word Machine
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Combine Latin and Greek morphemes to unlock academic vocabulary · {builtWords.length} of {MORPHOLOGY_DICTIONARY.length} discovered
            </p>
          </div>
          <Cog className="w-5 h-5 text-sky-700" aria-hidden="true" />
        </div>

        {/* 3 Morpheme Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Prefix Column */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">1. Prefix</p>
            <div className="space-y-1.5">
              {PREFIXES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPrefixId(p.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                    prefixId === p.id
                      ? 'bg-sky-50 border-sky-600 text-sky-950'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <span className="block font-mono text-sm font-semibold">{p.part}</span>
                  <span className="block text-[11px] text-slate-500">{p.meaning}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Root Column */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">2. Root</p>
            <div className="space-y-1.5">
              {ROOTS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRootId(r.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                    rootId === r.id
                      ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <span className="block font-mono text-sm font-semibold">{r.part}</span>
                  <span className="block text-[11px] text-slate-500">
                    {r.meaning} · {r.origin}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Suffix Column */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">3. Suffix</p>
            <div className="space-y-1.5">
              {SUFFIXES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSuffixId(s.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg border transition-colors ${
                    suffixId === s.id
                      ? 'bg-amber-50 border-amber-600 text-amber-950'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <span className="block font-mono text-sm font-semibold">{s.part}</span>
                  <span className="block text-[11px] text-slate-500">{s.meaning}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Preset Word Discoveries */}
        <div className="pt-4 border-t border-slate-200">
          <p className="text-xs font-semibold text-slate-600 mb-2.5">
            Featured Academic Combinations (click to inspect)
          </p>
          <div className="flex flex-wrap gap-2">
            {MORPHOLOGY_DICTIONARY.slice(0, 8).map((entry) => (
              <button
                key={entry.word}
                type="button"
                onClick={() => {
                  setPrefixId(entry.prefixId);
                  setRootId(entry.rootId);
                  setSuffixId(entry.suffixId);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  matchedWord?.word === entry.word
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                }`}
              >
                {entry.word}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Synthesized Word Result (5 cols) */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <p className="text-xs text-slate-500 mb-1">Morpheme Equation</p>
          <p className="font-mono text-sm text-slate-900">
            {prefixId !== 'none' ? `${prefixObj.part} (${prefixObj.meaning}) + ` : ''}
            <strong>{rootObj.part}</strong> ({rootObj.meaning})
            {suffixId !== 'none' ? ` + ${suffixObj.part} (${suffixObj.meaning})` : ''}
          </p>
        </div>

        {matchedWord ? (
          <>
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs text-emerald-700 font-semibold">
                  Valid Academic Word · {matchedWord.partOfSpeech} · Grades {matchedWord.gradeBand}
                </p>
                <h3 className="font-display text-3xl font-semibold text-slate-900 mt-1">
                  {matchedWord.word}
                </h3>
                <p className="font-mono text-xs text-slate-500 mt-1">{matchedWord.syllables}</p>
              </div>
              <button
                type="button"
                onClick={() => speakText(`${matchedWord.word}. ${matchedWord.exampleSentence}`)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-lg whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-4 h-4" />
                Pronounce
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{matchedWord.definition}</p>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <p className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-sky-700" />
                In Academic Context
              </p>
              <p className="text-sm text-slate-800 leading-relaxed">{matchedWord.exampleSentence}</p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-200 text-xs">
              <div>
                <span className="block text-slate-500">Español</span>
                <span className="font-semibold text-slate-900">{matchedWord.cognates.es}</span>
              </div>
              <div>
                <span className="block text-slate-500">Français</span>
                <span className="font-semibold text-slate-900">{matchedWord.cognates.fr}</span>
              </div>
              <div>
                <span className="block text-slate-500">العربية</span>
                <span className="font-semibold text-slate-900">{matchedWord.cognates.ar}</span>
              </div>
            </div>
          </>
        ) : (
          <div className="py-8 text-center space-y-3">
            <p className="font-mono text-lg text-slate-400">{rawSynthesis}</p>
            <p className="text-sm font-medium text-slate-800">
              This exact morpheme pair is not a standard English academic word yet.
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              Notice how Greek roots (like <span className="font-mono">scop</span>, <span className="font-mono">graph</span>) pair naturally with Greek prefixes (<span className="font-mono">micro-</span>, <span className="font-mono">bio-</span>), while Latin roots (<span className="font-mono">port</span>, <span className="font-mono">dict</span>, <span className="font-mono">vis</span>) pair with Latin prefixes (<span className="font-mono">trans-</span>, <span className="font-mono">pre-</span>, <span className="font-mono">re-</span>).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
