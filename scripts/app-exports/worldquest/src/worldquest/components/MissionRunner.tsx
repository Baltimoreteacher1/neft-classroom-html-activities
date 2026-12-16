import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Headphones,
  Languages,
  Map as MapIcon,
  MessageSquare,
  Mic,
  PenTool,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import type { WorldQuestAiAdapter } from '../aiClient';
import { worldQuestAudio } from '../ambientAudio';
import { WORLDQUEST_ASSETS } from '../assets';
import { WORLDQUEST_GUIDES } from '../guidesAndInterests';
import {
  GRADE_BAND_PROFILES,
  WIDA_LEVEL_PROFILES,
  getLevelSupport,
  getEffectiveWidaLevel,
} from '../widaEngine';
import { WQ_LEVEL_EXTRAS } from '../levelExtras';
import type { ExplorerProfile, WorldQuestMission } from '../types';
import { WorldGlobeMap } from './WorldGlobeMap';

export interface MissionRunnerProps {
  mission: WorldQuestMission;
  allMissions: WorldQuestMission[];
  completedIds: string[];
  profile: ExplorerProfile;
  aiAdapter: WorldQuestAiAdapter;
  onToggleLightweight: (next: boolean) => void;
  onExit: () => void;
  /** Open another mission straight from the finish screen. */
  onOpenMission: (mission: WorldQuestMission) => void;
  onComplete: (result: {
    mission: WorldQuestMission;
    decisionChosen: string;
    evidenceCollected: string;
    writingDraft: string;
    speakingCompleted: boolean;
    domainsCompleted: ('Listening' | 'Reading' | 'Geography' | 'Speaking' | 'Writing')[];
  }) => void;
}

type MissionStage = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const STAGE_LABELS = [
  '1. Briefing & Map',
  '2. Listening Clue',
  '3. Reading Source',
  '4. Decision',
  '5. Speaking Booth',
  '6. TWR Writing',
];

function evaluateTwrDraft(
  draft: string,
  strategy: WorldQuestMission['twrTask']['strategy'],
  targetTerms: string[]
) {
  const clean = draft.trim();
  const words = clean ? clean.split(/\s+/).length : 0;
  const lower = clean.toLowerCase();
  const hasBecause = /\bbecause\b/.test(lower);
  const hasBut = /\bbut\b|\balthough\b|\bhowever\b/.test(lower);
  const hasSo = /\bso\b|\btherefore\b|\bconsequently\b/.test(lower);
  const hasComma = clean.includes(',');
  const matchedTerms = targetTerms.filter((t) => lower.includes(t.toLowerCase()));

  const notes: string[] = [];
  if (words < 8) {
    notes.push('Add more detail from your map or witness clues (aim for at least 10+ words).');
  } else {
    notes.push(`Strong draft length (${words} words) with clear mission focus.`);
  }

  if (strategy === 'Because / But / So') {
    const missing = [!hasBecause && 'because', !hasBut && 'but', !hasSo && 'so'].filter(Boolean);
    if (missing.length === 0) {
      notes.push('Complete Because / But / So synthesis detected — cause, contrast, and consequence are all present.');
    } else {
      notes.push(`Try strengthening your synthesis by adding: ${missing.join(', ')}.`);
    }
  } else if (strategy === 'Appositives & Combining') {
    notes.push(
      hasComma
        ? 'Comma punctuation detected — verify your appositive renames the noun clearly.'
        : 'Add commas around your appositive phrase (for example: "City, a remarkable hub of ..., ...").'
    );
  } else if (strategy === 'Single-Paragraph Outline') {
    const sentences = clean.split(/[.!?]+/).filter((s) => s.trim().length > 4).length;
    notes.push(
      sentences >= 3
        ? `Multi-sentence paragraph structure detected (${sentences} sentences). Check that your closing sentence wraps up your claim.`
        : 'Expand into at least 3 sentences: Topic Sentence, Supporting Evidence, and Concluding Sentence.'
    );
  } else {
    notes.push('Sentence Expansion check: confirm you added at least two details (Who, Where, When, or Why).');
  }

  if (matchedTerms.length > 0) {
    notes.push(`Academic vocabulary used: ${matchedTerms.join(', ')}.`);
  } else {
    notes.push(`Boost precision by weaving in one target term: ${targetTerms.join(', ')}.`);
  }

  return { words, notes, matchedTerms };
}

export const MissionRunner: React.FC<MissionRunnerProps> = ({
  mission,
  allMissions,
  completedIds,
  profile,
  aiAdapter,
  onToggleLightweight,
  onExit,
  onOpenMission,
  onComplete,
}) => {
  const [stage, setStage] = useState<MissionStage>(0);
  // The next mission to offer: not yet stamped, same grade band first, in list order after this one.
  const nextMission = useMemo(() => {
    const at = allMissions.findIndex((m) => m.id === mission.id);
    const ordered = [...allMissions.slice(at + 1), ...allMissions.slice(0, Math.max(at, 0))];
    const open = ordered.filter((m) => m.id !== mission.id && !completedIds.includes(m.id));
    return open.find((m) => m.gradeBand === mission.gradeBand) ?? open[0] ?? null;
  }, [allMissions, completedIds, mission.id, mission.gradeBand]);
  const topRef = useRef<HTMLDivElement | null>(null);
  const firstStage = useRef(true);
  // Every Back/Next/step click starts the new stage at its top, so nobody lands halfway down a long page.
  useEffect(() => {
    if (firstStage.current) {
      firstStage.current = false;
      return;
    }
    topRef.current?.scrollIntoView({ block: 'start' });
  }, [stage]);
  const guide = WORLDQUEST_GUIDES[mission.guideId];
  const guidePortrait = WORLDQUEST_ASSETS[guide.portraitAsset];
  const gradeInfo = GRADE_BAND_PROFILES[profile.gradeBand];

  const { effectiveLevel, fadedBy } = getEffectiveWidaLevel(
    profile.widaLevel,
    completedIds.length,
    profile.autoFadeScaffolds
  );
  const widaProfile = WIDA_LEVEL_PROFILES[effectiveLevel];
  const levelSupport = useMemo(
    () => getLevelSupport(mission, effectiveLevel, WQ_LEVEL_EXTRAS[mission.id]),
    [mission, effectiveLevel]
  );
  const [showLevelHelp, setShowLevelHelp] = useState<boolean>(effectiveLevel <= 2);
  const [showLevelModel, setShowLevelModel] = useState<boolean>(false);

  // Domain completion tracking
  const [geoChoice, setGeoChoice] = useState<string | null>(null);
  const [listenChoice, setListenChoice] = useState<string | null>(null);
  const [readChoice, setReadChoice] = useState<string | null>(null);
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(null);
  const [showGlossary, setShowGlossary] = useState<boolean>(widaProfile.showCognatesByDefault);

  // Speech synthesis (Listening)
  const [isSpeakingAudio, setIsSpeakingAudio] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(widaProfile.speechRate);
  const [showTranscript, setShowTranscript] = useState<boolean>(effectiveLevel <= 2);

  // Speaking recording & Gemini character interview
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [selfChecks, setSelfChecks] = useState({ clearVoice: false, usedTerm: false, answeredPrompt: false });
  const [interviewInput, setInterviewInput] = useState('');
  const [interviewLog, setInterviewLog] = useState<{ role: 'student' | 'character'; text: string }[]>([]);
  const [aiBusy, setAiBusy] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Writing stage (TWR)
  const [writingDraft, setWritingDraft] = useState(
    effectiveLevel <= 2 ? `${mission.twrTask.stem} ` : ''
  );
  const [showExemplar, setShowExemplar] = useState(false);
  const [aiWritingFeedback, setAiWritingFeedback] = useState<string | null>(null);
  const [aiStatusNote, setAiStatusNote] = useState<string | null>(null);
  const [aiHint, setAiHint] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recordedUrl) {
        URL.revokeObjectURL(recordedUrl);
      }
    };
  }, [recordedUrl]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = speechRate;
    utter.lang = 'en-US';
    utter.onstart = () => setIsSpeakingAudio(true);
    utter.onend = () => setIsSpeakingAudio(false);
    utter.onerror = () => setIsSpeakingAudio(false);
    window.speechSynthesis.speak(utter);
  };

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeakingAudio(false);
    }
  };

  const startRecording = async () => {
    setMicError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('Browser microphone recording is unavailable here. Practice aloud and use the Self-Review checklist below.');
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
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicError('Microphone permission was declined or unavailable. You can still complete the speaking prompt and live character interview below.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const sendCharacterInterview = async () => {
    const question = interviewInput.trim();
    if (!question || aiBusy) return;
    setInterviewInput('');
    setInterviewLog((prev) => [...prev, { role: 'student', text: question }]);
    setAiBusy(true);

    const res = await aiAdapter.requestGuide({
      mode: 'character_interview',
      missionTitle: mission.title,
      locationName: `${mission.city}, ${mission.country}`,
      characterName: mission.listeningClue.speakerName,
      characterRole: mission.listeningClue.speakerTitle,
      gradeBand: profile.gradeBand,
      widaLevel: effectiveLevel,
      studentInput: question,
      homeLanguage: profile.homeLanguage,
    });

    if (res.ok && res.text) {
      setInterviewLog((prev) => [...prev, { role: 'character', text: res.text! }]);
    } else {
      const fallbackReply = `${mission.listeningClue.speakerName} responds: "Great explorer question! Here in ${mission.city}, look closely at ${mission.vocab[0]?.word ?? 'our local evidence'}—${mission.listeningClue.audioScript.slice(0, 145)}..." (Offline expedition reply)`;
      setInterviewLog((prev) => [...prev, { role: 'character', text: fallbackReply }]);
      if (res.errorMessage) setAiStatusNote(res.errorMessage);
    }
    setAiBusy(false);
  };

  const requestAiHint = async () => {
    if (aiBusy) return;
    setAiBusy(true);
    const res = await aiAdapter.requestGuide({
      mode: 'adaptive_hint',
      missionTitle: mission.title,
      locationName: `${mission.city}, ${mission.country}`,
      gradeBand: profile.gradeBand,
      widaLevel: effectiveLevel,
      studentInput: mission.geoMathChallenge.prompt,
      homeLanguage: profile.homeLanguage,
    });
    if (res.ok && res.text) {
      setAiHint(res.text);
    } else {
      setAiHint(mission.geoMathChallenge.hint);
    }
    setAiBusy(false);
  };

  const requestAiWritingCoach = async () => {
    if (!writingDraft.trim() || aiBusy) return;
    setAiBusy(true);
    setAiStatusNote(null);
    const res = await aiAdapter.requestGuide({
      mode: 'writing_feedback',
      missionTitle: mission.title,
      locationName: `${mission.city}, ${mission.country}`,
      gradeBand: profile.gradeBand,
      widaLevel: effectiveLevel,
      twrStrategy: mission.twrTask.strategy,
      studentInput: writingDraft,
      homeLanguage: profile.homeLanguage,
    });
    if (res.ok && res.text) {
      setAiWritingFeedback(res.text);
    } else {
      setAiStatusNote(
        res.errorMessage ||
          'Live AI coach is in offline mode. Built-in TWR structural diagnostics below remain active.'
      );
    }
    setAiBusy(false);
  };

  const selectedDecision =
    mission.branchingDecision.choices.find((c) => c.id === selectedDecisionId) ??
    mission.branchingDecision.choices[0];

  const draftFeedback = useMemo(
    () => evaluateTwrDraft(writingDraft, mission.twrTask.strategy, mission.speakingTask.targetTerms),
    [writingDraft, mission.twrTask.strategy, mission.speakingTask.targetTerms]
  );

  const speakingCompleted =
    Boolean(recordedUrl) ||
    interviewLog.length > 0 ||
    selfChecks.clearVoice ||
    selfChecks.usedTerm ||
    selfChecks.answeredPrompt;

  const finishMission = () => {
    const domainsCompleted: ('Listening' | 'Reading' | 'Geography' | 'Speaking' | 'Writing')[] = [];
    if (geoChoice) domainsCompleted.push('Geography');
    if (listenChoice) domainsCompleted.push('Listening');
    if (readChoice) domainsCompleted.push('Reading');
    if (speakingCompleted) domainsCompleted.push('Speaking');
    if (writingDraft.trim().length > 0) domainsCompleted.push('Writing');

    worldQuestAudio.playChime();
    onComplete({
      mission,
      decisionChosen: selectedDecision.label,
      evidenceCollected: selectedDecision.evidenceGained,
      writingDraft: writingDraft.trim() || mission.twrTask.stem,
      speakingCompleted,
      domainsCompleted,
    });
    setStage(6);
  };

  return (
    <div className="space-y-6" ref={topRef} style={{ scrollMarginTop: 72 }}>
      {/* Top Expedition Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All missions
          </button>
          <div>
            <p className="text-xs font-semibold text-sky-800">
              {stage < 6 ? `Step ${stage + 1} of 6 · ${STAGE_LABELS[stage].replace(/^\d+\.\s*/, '')}` : 'Mission complete'}
              <span className="ml-2 font-normal text-slate-500">
                {mission.city}, {mission.country}
              </span>
            </p>
            <h1 className="font-display text-xl font-semibold text-slate-900 sm:text-2xl">
              {mission.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900">
            Scaffold: L{effectiveLevel}
            {fadedBy > 0 ? ` (Auto-faded +${fadedBy})` : ''}
          </span>
          <button
            type="button"
            onClick={() => setShowGlossary((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              showGlossary
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Languages className="h-3.5 w-3.5" />
            Glossary ({mission.vocab.length})
          </button>
        </div>
      </div>

      {/* Stage Stepper */}
      {stage < 6 && (
        <nav aria-label="Mission steps" className="grid grid-cols-2 gap-2 sm:grid-cols-6">
          {STAGE_LABELS.map((label, idx) => {
            const active = stage === idx;
            const past = stage > idx;
            return (
              <button
                key={label}
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => setStage(idx as MissionStage)}
                className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : past
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Optional Multilingual Glossary Drawer */}
      {showGlossary && stage < 6 && (
        <aside className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wide text-emerald-900">
              Multilingual Contextual Glossary & Cognates
            </h2>
            <span className="text-xs text-emerald-800">Click any word to hear pronunciation</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {mission.vocab.map((item) => (
              <div
                key={item.word}
                className="rounded-xl border border-emerald-200/80 bg-white p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-slate-900">
                    {item.word}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakText(`${item.word}. ${item.definition}`)}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <Volume2 className="h-3 w-3" />
                    Listen
                  </button>
                </div>
                <p className="mt-1 text-slate-700">{item.definition}</p>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  ES: <strong className="text-slate-700">{item.es}</strong> · FR:{' '}
                  <strong className="text-slate-700">{item.fr}</strong> · AR:{' '}
                  <strong className="text-slate-700">{item.ar}</strong>
                </p>
              </div>
            ))}
          </div>
        </aside>
      )}

      {/* STAGE 0: Briefing, Map & Geospatial/Math Investigation */}
      {stage === 0 && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
              <div className="flex items-start gap-4">
                <img
                  src={guidePortrait.src}
                  alt={guidePortrait.alt}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover object-top border border-slate-200"
                />
                <div>
                  <p className="text-xs font-semibold text-sky-800">
                    {guide.name} · {guide.role}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-800">
                    {profile.gradeBand === 'K-2' ? mission.k2AudioStory : mission.briefing}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          profile.gradeBand === 'K-2' ? mission.k2AudioStory : mission.briefing
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Read Briefing Aloud
                    </button>
                    {isSpeakingAudio && (
                      <button
                        type="button"
                        onClick={stopSpeech}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        Stop Audio
                      </button>
                    )}
                    <span className="text-xs text-slate-500">
                      {gradeInfo.name} · {mission.subjects.join(' · ')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-stone-50 p-5">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                <MapIcon className="h-4 w-4 text-sky-700" />
                Route Corridor
              </p>
              <p className="mt-2 font-display text-base font-semibold text-slate-900">
                {mission.city} → {mission.routeTarget.name}
              </p>
              <p className="mt-1 text-xs text-slate-600">{mission.routeTarget.travelNote}</p>
              <p className="mt-3 font-mono text-xs text-slate-700 tabular-nums">
                Distance: ~{mission.routeTarget.approxDistanceKm} km · Elevation:{' '}
                {mission.elevationMeters} m
              </p>
            </div>
          </div>

          <WorldGlobeMap
            missions={allMissions}
            selectedMission={mission}
            completedIds={completedIds}
            lightweightMode={profile.lightweightMapMode}
            onToggleLightweight={onToggleLightweight}
            focusMode="mission"
            reducedMotion={profile.reducedMotion}
          />

          {/* Geospatial / Math Challenge */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-semibold uppercase text-sky-700">
                  Geospatial & Math Investigation · {mission.geoMathChallenge.focus}
                </p>
                <p className="mt-1 text-sm text-slate-800">{mission.geoMathChallenge.prompt}</p>
              </div>
              <button
                type="button"
                onClick={requestAiHint}
                disabled={aiBusy}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {aiBusy ? 'Loading Hint…' : 'Need a Hint?'}
              </button>
            </div>

            {aiHint && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-950">
                <strong>Guide Hint:</strong> {aiHint}
              </p>
            )}

            <p className="mt-4 text-sm font-semibold text-slate-900">
              {mission.geoMathChallenge.question.prompt}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {mission.geoMathChallenge.question.options.map((opt) => {
                const chosen = geoChoice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGeoChoice(opt.id)}
                    className={`rounded-xl border p-3 text-left text-xs font-medium transition ${
                      chosen
                        ? opt.isCorrect
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                          : 'border-amber-500 bg-amber-50 text-amber-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    {opt.text}
                  </button>
                );
              })}
            </div>
            {geoChoice && (
              <p className="mt-3 text-xs text-slate-700">
                {
                  mission.geoMathChallenge.question.options.find((o) => o.id === geoChoice)
                    ?.explanation
                }
              </p>
            )}
          </div>
        </div>
      )}

      {/* STAGE 1: Listening Witness Clue */}
      {stage === 1 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-sky-700">
                <Headphones className="h-4 w-4" />
                Listening Investigation · Field Witness
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
                {mission.listeningClue.speakerName} — {mission.listeningClue.speakerTitle}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="wq-rate" className="text-xs font-medium text-slate-600">
                Speed: {speechRate.toFixed(2)}×
              </label>
              <input
                id="wq-rate"
                type="range"
                min={0.7}
                max={1.1}
                step={0.05}
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="w-24 accent-sky-700"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-4 border border-slate-200">
            <button
              type="button"
              onClick={() => speakText(mission.listeningClue.audioScript)}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800"
            >
              <Play className="h-4 w-4" />
              Play Witness Audio
            </button>
            {isSpeakingAudio && (
              <button
                type="button"
                onClick={stopSpeech}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <Square className="h-3.5 w-3.5" />
                Stop
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="text-xs font-semibold text-sky-800 underline underline-offset-4"
            >
              {showTranscript ? 'Hide Transcript' : 'Show Audio Transcript'}
            </button>
          </div>

          {showTranscript && (
            <blockquote className="mt-4 rounded-xl border border-slate-200 bg-stone-50 p-4 text-sm leading-relaxed text-slate-800">
              “{mission.listeningClue.audioScript}”
            </blockquote>
          )}

          <div className="mt-5">
            <p className="text-sm font-semibold text-slate-900">
              {mission.listeningClue.question.prompt}
            </p>
            <div className="mt-3 space-y-2">
              {mission.listeningClue.question.options.map((opt) => {
                const chosen = listenChoice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setListenChoice(opt.id)}
                    className={`block w-full rounded-xl border p-3.5 text-left text-sm transition ${
                      chosen
                        ? opt.isCorrect
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                          : 'border-amber-500 bg-amber-50 text-amber-950'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {opt.text}
                  </button>
                );
              })}
            </div>
            {listenChoice && (
              <p className="mt-3 text-xs text-slate-700">
                {
                  mission.listeningClue.question.options.find((o) => o.id === listenChoice)
                    ?.explanation
                }
              </p>
            )}
          </div>
        </div>
      )}

      {/* STAGE 2: Reading Primary / Scientific Source */}
      {stage === 2 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-sky-700">
                <BookOpen className="h-4 w-4" />
                Reading Investigation · {mission.readingSource.sourceType}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
                {mission.readingSource.sourceTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => speakText(mission.readingSource.excerpt)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Read Source Aloud
            </button>
          </div>

          <article className="mt-4 rounded-xl border border-slate-200 bg-stone-50 p-5 text-sm leading-7 text-slate-900">
            {mission.readingSource.excerpt}
          </article>

          <div className="mt-5">
            <p className="text-sm font-semibold text-slate-900">
              {mission.readingSource.question.prompt}
            </p>
            <div className="mt-3 space-y-2">
              {mission.readingSource.question.options.map((opt) => {
                const chosen = readChoice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setReadChoice(opt.id)}
                    className={`block w-full rounded-xl border p-3.5 text-left text-sm transition ${
                      chosen
                        ? opt.isCorrect
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                          : 'border-amber-500 bg-amber-50 text-amber-950'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {opt.text}
                  </button>
                );
              })}
            </div>
            {readChoice && (
              <p className="mt-3 text-xs text-slate-700">
                {mission.readingSource.question.options.find((o) => o.id === readChoice)?.explanation}
              </p>
            )}
          </div>
        </div>
      )}

      {/* STAGE 3: Branching Expedition Decision */}
      {stage === 3 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-amber-700">
            <Compass className="h-4 w-4" />
            Meaningful Choice · Field Consequence
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
            {mission.branchingDecision.dilemma}
          </h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {mission.branchingDecision.choices.map((choice) => {
              const active = selectedDecisionId === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => setSelectedDecisionId(choice.id)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-sky-700 bg-sky-50/70 ring-1 ring-sky-700'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="font-mono text-[11px] font-semibold uppercase text-sky-800">
                    {choice.skillFocus}
                  </p>
                  <p className="mt-1 font-display text-base font-semibold text-slate-900">
                    {choice.label}
                  </p>
                  {active && (
                    <div className="mt-3 border-t border-sky-200 pt-3 text-xs text-slate-800">
                      <p>
                        <strong>Outcome:</strong> {choice.consequence}
                      </p>
                      <p className="mt-1.5 font-semibold text-emerald-800">
                        Evidence Added to Passport: {choice.evidenceGained}
                      </p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* STAGE 4: Speaking Booth & Live Character Interview */}
      {stage === 4 && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Audio Recorder & Self-Review */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-sky-700">
              <Mic className="h-4 w-4" />
              Speaking Booth · Record & Self-Review
            </p>
            <p className="mt-2 text-xs text-slate-600">{mission.speakingTask.scenario}</p>
            <p className="mt-2 text-sm font-semibold text-slate-900">
              {mission.speakingTask.prompt}
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
              <span className="font-semibold text-slate-600">Target terms:</span>
              {mission.speakingTask.targetTerms.map((term) => (
                <span
                  key={term}
                  className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-slate-800"
                >
                  {term}
                </span>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  <Mic className="h-3.5 w-3.5" />
                  Record Voice Report
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  <Square className="h-3.5 w-3.5" />
                  Stop Recording
                </button>
              )}
            </div>

            {micError && (
              <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-900">{micError}</p>
            )}

            {recordedUrl && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-1.5 text-xs font-semibold text-slate-700">
                  Play Back Your Field Recording (stored locally in this browser tab only)
                </p>
                <audio controls src={recordedUrl} className="w-full" />
              </div>
            )}

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              <p className="text-xs font-semibold text-slate-700">Self-Review Checklist</p>
              {[
                { key: 'clearVoice', label: 'I spoke clearly at a steady pace.' },
                { key: 'usedTerm', label: 'I used at least one mission vocabulary word.' },
                { key: 'answeredPrompt', label: 'I supported my statement with a clue from the mission.' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={selfChecks[item.key as keyof typeof selfChecks]}
                    onChange={(e) =>
                      setSelfChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-sky-700"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </div>

          {/* Interactive Character Interview (Gemini Proxy + Offline Fallback) */}
          <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
            <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-emerald-700">
              <MessageSquare className="h-4 w-4" />
              Interview {mission.listeningClue.speakerName}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Ask a follow-up question in English to gather deeper context for your report.
            </p>

            <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-3 min-h-[180px] max-h-[260px]">
              {interviewLog.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Try asking: “What evidence should I notice first in {mission.city}?”
                </p>
              ) : (
                interviewLog.map((msg, i) => (
                  <div
                    key={i}
                    className={`rounded-lg p-2.5 text-xs leading-relaxed ${
                      msg.role === 'student'
                        ? 'ml-8 bg-sky-700 text-white'
                        : 'mr-6 border border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    {msg.text}
                  </div>
                ))
              )}
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={interviewInput}
                onChange={(e) => setInterviewInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') sendCharacterInterview();
                }}
                placeholder={`Ask ${mission.listeningClue.speakerName} a question…`}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
              />
              <button
                type="button"
                disabled={aiBusy || !interviewInput.trim()}
                onClick={sendCharacterInterview}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-45"
              >
                {aiBusy ? 'Sending…' : 'Ask'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 5: TWR Writing Performance Task */}
      {stage === 5 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-sky-700">
                <PenTool className="h-4 w-4" />
                Writing Studio · TWR Strategy: {mission.twrTask.strategy}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-slate-900">
                {mission.twrTask.prompt}
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Target: {gradeInfo.targetWritingLength}
            </span>
          </div>

          {/* Leveled WIDA supports: frames, word bank and a model for this learner's level */}
          <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/60 p-4">
            <p className="text-xs text-slate-700">
              <strong>Kernel / Starter:</strong> {mission.twrTask.stem}
            </p>
            <button
              type="button"
              aria-expanded={showLevelHelp}
              aria-controls="wqLevelHelp"
              onClick={() => setShowLevelHelp((v) => !v)}
              className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-sky-700 bg-white px-3.5 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100"
            >
              <Languages className="h-4 w-4" />
              {showLevelHelp ? 'Hide help' : 'Need help? Show frames for my level'}
            </button>
            {showLevelHelp && (
              <div id="wqLevelHelp" className="mt-3 space-y-3 text-sm text-slate-800">
                <p className="text-xs font-bold uppercase tracking-wide text-sky-900">
                  {levelSupport.bandLabel} · {levelSupport.frameKind} ({mission.widaKeyUse})
                </p>
                <ul className="space-y-1.5">
                  {levelSupport.frames.map((frame, i) => (
                    <li key={i} className="flex flex-wrap items-center gap-2">
                      <span className="flex-1">{frame}</span>
                      <button
                        type="button"
                        onClick={() => speakText(frame.replace(/_{2,}/g, 'blank'))}
                        aria-label={`Listen: ${frame}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md bg-white text-slate-700 hover:bg-slate-100"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      {levelSupport.band === '3-4' && (
                        <button
                          type="button"
                          onClick={() =>
                            setWritingDraft((d) => `${d}${d && !d.endsWith(' ') ? ' ' : ''}${frame.replace(/\s*…$/, '')} `)
                          }
                          className="min-h-[44px] rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Use starter
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-sky-900">Word bank</p>
                  <dl className="mt-1 grid gap-2 sm:grid-cols-2">
                    {levelSupport.wordBank.map((w) => (
                      <div key={w.word} className="rounded-lg border border-sky-100 bg-white p-2 text-xs">
                        <dt className="font-semibold text-slate-900">
                          {w.word}{' '}
                          <span lang="es" className="font-normal italic text-slate-600">
                            ({w.es})
                          </span>
                        </dt>
                        <dd className="mt-0.5 text-slate-700">{w.definition}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                {levelSupport.model && (
                  <div>
                    <button
                      type="button"
                      aria-expanded={showLevelModel}
                      onClick={() => setShowLevelModel((v) => !v)}
                      className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {showLevelModel ? 'Hide model' : 'Show a model for my level'}
                    </button>
                    {showLevelModel && (
                      <p className="mt-2 rounded-lg bg-white p-3 text-sm leading-relaxed">
                        {levelSupport.model}
                        <span className="mt-1 block text-xs text-slate-500">
                          Use it as a guide, then write your own idea in your own words.
                        </span>
                      </p>
                    )}
                  </div>
                )}
                <p className="text-[11px] text-slate-500">
                  Spanish glosses are machine-assisted and need native review. Practice supports, not WIDA scores.
                </p>
              </div>
            )}
          </div>

          <textarea
            rows={5}
            value={writingDraft}
            onChange={(e) => setWritingDraft(e.target.value)}
            placeholder="Write your field report here using evidence from the map, witness, and source…"
            aria-label="Mission writing journal draft"
            className="mt-4 w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed text-slate-900 focus:border-sky-600 focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={aiBusy || !writingDraft.trim()}
                onClick={requestAiWritingCoach}
                className="rounded-lg border border-sky-700 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-900 hover:bg-sky-100 disabled:opacity-45"
              >
                {aiBusy ? 'Reviewing…' : 'Get AI Writing Coach Feedback'}
              </button>
              <button
                type="button"
                onClick={() => setShowExemplar((v) => !v)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {showExemplar ? 'Hide Mentor Exemplar' : 'Compare Mentor Exemplar'}
              </button>
            </div>

            <button
              type="button"
              onClick={finishMission}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Award className="h-4 w-4" />
              Stamp Passport & Complete Mission
            </button>
          </div>

          {showExemplar && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-stone-50 p-4 text-xs leading-relaxed text-slate-800">
              <p className="font-semibold text-slate-900">Mentor Exemplar ({mission.twrTask.strategy}):</p>
              <p className="mt-1">{mission.twrTask.mentorExemplar}</p>
            </div>
          )}

          {/* Deterministic Built-in Diagnostics + Optional Gemini Feedback */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Built-In TWR Structural Check
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                {draftFeedback.notes.map((n, i) => (
                  <li key={i}>• {n}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                Formative Writing Coach
              </p>
              {aiWritingFeedback ? (
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-800">
                  {aiWritingFeedback}
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  {aiStatusNote ||
                    'Click "Get AI Writing Coach Feedback" for WIDA-aligned praise and one focused revision tip.'}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STAGE 6: Mission Complete Celebration */}
      {stage === 6 && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
          <p className="mt-3 font-mono text-xs font-bold uppercase tracking-wider text-emerald-800">
            Passport Stamp Earned · {mission.stampCode}
          </p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-slate-900">
            Mission Accomplished: {mission.city}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
            You earned the <strong>{mission.badgeName}</strong> badge, archived{' '}
            <strong>{selectedDecision.evidenceGained}</strong>, and saved your writing report to your
            Global Explorer Journal.
          </p>

          <div className="mx-auto mt-6 max-w-lg rounded-xl border border-slate-200 bg-stone-50 p-4 text-left text-xs text-slate-700">
            <p className="font-semibold text-slate-900">Family Conversation Spark (Home Extension):</p>
            <p className="mt-1">{mission.familyExtension[profile.homeLanguage] || mission.familyExtension.en}</p>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onExit}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Choose another mission
            </button>
            {nextMission && (
              <button
                type="button"
                onClick={() => onOpenMission(nextMission)}
                className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
              >
                Next: {nextMission.title} →
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom Step Navigation: stays on screen, names where Back and Next go */}
      {stage < 6 && (
        <div className="no-print sticky bottom-3 z-20 flex items-center justify-between gap-3 rounded-2xl border border-slate-300 bg-white/95 p-3 shadow-lg backdrop-blur-xs">
          <button
            type="button"
            disabled={stage === 0}
            onClick={() => setStage((s) => Math.max(0, s - 1) as MissionStage)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Back{stage > 0 ? `: ${STAGE_LABELS[stage - 1].replace(/^\d+\.\s*/, '')}` : ''}
          </button>
          <span className="hidden text-xs font-semibold text-slate-500 sm:inline">
            Step {stage + 1} of 6
          </span>
          {stage < 5 ? (
            <button
              type="button"
              onClick={() => setStage((s) => Math.min(5, s + 1) as MissionStage)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Next: {STAGE_LABELS[stage + 1].replace(/^\d+\.\s*/, '')}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <span className="text-right text-xs text-slate-600">
              Last step. Finish your writing, then stamp your passport above.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
