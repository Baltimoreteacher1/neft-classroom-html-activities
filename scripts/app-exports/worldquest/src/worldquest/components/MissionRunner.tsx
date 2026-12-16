import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Compass,
  Headphones,
  Languages,
  Lightbulb,
  Map as MapIcon,
  Mic,
  PenTool,
  Plane,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import type { WorldQuestAiAdapter } from '../aiClient';
import { worldQuestAudio } from '../ambientAudio';
import { WORLDQUEST_ASSETS } from '../assets';
import { WORLDQUEST_GUIDES } from '../guidesAndInterests';
import { WQ_LEVEL_EXTRAS } from '../levelExtras';
import { useSpeech } from '../speech';
import type { ExplorerProfile, WorldQuestMission } from '../types';
import {
  GRADE_BAND_PROFILES,
  WIDA_LEVEL_PROFILES,
  getEffectiveWidaLevel,
  getLevelSupport,
} from '../widaEngine';
import { PhotoCredit, PlacePhoto } from './PlacePhoto';
import { QuestionCard } from './QuestionCard';
import { RouteMap } from './RouteMap';
import { FlyIn } from './WorldMap';

export interface MissionRunnerProps {
  mission: WorldQuestMission;
  allMissions: WorldQuestMission[];
  completedIds: string[];
  profile: ExplorerProfile;
  aiAdapter: WorldQuestAiAdapter;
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

/** One job on each screen. `todo` is the single line that tells the student what to do there. */
const STEPS = [
  { name: 'Arrive', icon: Plane, todo: 'Look at the place. Listen to your guide.' },
  { name: 'Map', icon: MapIcon, todo: 'Use the map tools. Then answer one question.' },
  { name: 'Listen', icon: Headphones, todo: 'Play the message. Then answer one question.' },
  { name: 'Read', icon: BookOpen, todo: 'Read the page. Then answer one question.' },
  { name: 'Decide', icon: Compass, todo: 'Choose what your team will do.' },
  { name: 'Speak', icon: Mic, todo: 'Say it out loud. Use your clues.' },
  { name: 'Write', icon: PenTool, todo: 'Write your report. Use your clues.' },
] as const;
const DONE = STEPS.length;

/** Short notes about the draft that a student can act on. It checks form only, never whether an idea is right. */
export function draftNotes(
  draft: string,
  strategy: WorldQuestMission['twrTask']['strategy'],
  targetTerms: string[]
): { ok: boolean; text: string }[] {
  const clean = draft.trim();
  const words = clean ? clean.split(/\s+/).length : 0;
  const lower = clean.toLowerCase();
  const notes = [
    words < 10
      ? { ok: false, text: `You have ${words} ${words === 1 ? 'word' : 'words'}. Add a clue to make it longer.` }
      : { ok: true, text: `You wrote ${words} words.` },
  ];
  if (strategy === 'Because / But / So') {
    const missing = ['because', 'but', 'so'].filter((w) => !new RegExp(`\\b${w}\\b`).test(lower));
    notes.push(
      missing.length
        ? { ok: false, text: `Add a sentence with: ${missing.join(', ')}.` }
        : { ok: true, text: 'You used because, but and so.' }
    );
  } else if (strategy === 'Appositives & Combining') {
    notes.push(
      clean.includes(',')
        ? { ok: true, text: 'You used a comma. Check that it sits around the extra detail.' }
        : { ok: false, text: 'Add a detail between commas, like this: “The city, a busy port, …”' }
    );
  } else if (strategy === 'Single-Paragraph Outline') {
    const sentences = clean.split(/[.!?]+/).filter((x) => x.trim().length > 4).length;
    notes.push(
      sentences >= 3
        ? { ok: true, text: `You wrote ${sentences} sentences.` }
        : { ok: false, text: 'Write at least 3 sentences: your main idea, a clue, and an ending.' }
    );
  } else {
    notes.push({ ok: words >= 10, text: 'Check: did you say who, where, when or why?' });
  }
  const used = targetTerms.filter((t) => lower.includes(t.toLowerCase()));
  notes.push(
    used.length
      ? { ok: true, text: `Mission words you used: ${used.join(', ')}.` }
      : { ok: false, text: `Try one mission word: ${targetTerms.join(', ')}.` }
  );
  return notes;
}

export const MissionRunner: React.FC<MissionRunnerProps> = ({
  mission,
  allMissions,
  completedIds,
  profile,
  aiAdapter,
  onExit,
  onOpenMission,
  onComplete,
}) => {
  const [stage, setStage] = useState(0);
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

  const { effectiveLevel } = getEffectiveWidaLevel(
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
  const [speechRate, setSpeechRate] = useState<number>(widaProfile.speechRate);
  const voice = useSpeech(speechRate);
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

  useEffect(
    () => () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    },
    [recordedUrl]
  );

  // Leaving a step stops the voice, so one screen never talks over the next.
  useEffect(() => voice.stop, [stage]);

  const startRecording = async () => {
    setMicError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('This device has no microphone here. Say it to a partner, then check the list.');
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
      setMicError('The microphone is off. Say it to a partner, then check the list.');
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
      const fallbackReply = `I cannot answer new questions right now. Here is my message again: ${mission.listeningClue.audioScript}`;
      setInterviewLog((prev) => [...prev, { role: 'character', text: fallbackReply }]);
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
      setAiStatusNote('The writing coach is not available now. Use the checks above.');
    }
    setAiBusy(false);
  };

  const selectedDecision = mission.branchingDecision.choices.find((c) => c.id === selectedDecisionId) ?? null;

  const notes = useMemo(
    () => draftNotes(writingDraft, mission.twrTask.strategy, mission.speakingTask.targetTerms),
    [writingDraft, mission.twrTask.strategy, mission.speakingTask.targetTerms]
  );
  const hasWriting = writingDraft.trim().length > 0 && writingDraft.trim() !== mission.twrTask.stem.trim();

  // A right answer becomes a clue. The clues stay in reach while the student decides, speaks and writes.
  const answerText = (q: { options: { id: string; text: string; isCorrect: boolean }[] }, id: string | null) =>
    q.options.find((o) => o.id === id && o.isCorrect)?.text ?? null;
  const mapAnswer = mission.geoMathChallenge.question.options.find((o) => o.id === geoChoice && o.isCorrect);
  const clues = [
    // A bare "30 minutes" says nothing later on, so the map clue keeps its reason.
    { name: 'Map clue', text: mapAnswer?.explanation ?? null, step: 1 },
    { name: 'Listening clue', text: answerText(mission.listeningClue.question, listenChoice), step: 2 },
    { name: 'Reading clue', text: answerText(mission.readingSource.question, readChoice), step: 3 },
  ];
  const found = clues.filter((c) => c.text).length;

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
    if (hasWriting) domainsCompleted.push('Writing');

    worldQuestAudio.playChime();
    onComplete({
      mission,
      decisionChosen: selectedDecision?.label ?? 'No choice yet',
      evidenceCollected: selectedDecision?.evidenceGained ?? '',
      writingDraft: writingDraft.trim() || mission.twrTask.stem,
      speakingCompleted,
      domainsCompleted,
    });
    setStage(DONE);
  };

  const step = STEPS[stage];
  const isStepDone = [
    stage > 0,
    Boolean(clues[0].text),
    Boolean(clues[1].text),
    Boolean(clues[2].text),
    Boolean(selectedDecisionId),
    speakingCompleted,
    hasWriting,
  ];
  const story = profile.gradeBand === 'K-2' ? mission.k2AudioStory : mission.briefing;
  const listenButton = (text: string, label = 'Listen') =>
    voice.speaking === text ? (
      <button type="button" className="wq-hear" onClick={voice.stop}>
        <Square aria-hidden="true" /> Stop
      </button>
    ) : (
      <button type="button" className="wq-hear" onClick={() => voice.speak(text)}>
        <Volume2 aria-hidden="true" /> {label}
      </button>
    );

  const clueTray = (
    <section className="wq-card wq-clues" aria-labelledby="wq-clues-title">
      <h2 id="wq-clues-title" className="wq-h3">
        Your clues ({found} of 3)
      </h2>
      <ul>
        {clues
          .filter((c) => c.text)
          .map((c) => (
            <li key={c.name} className="is-found">
              <strong>{c.name}</strong>
              <span>{c.text}</span>
            </li>
          ))}
        {selectedDecision && (
          <li className="is-found">
            <strong>Your choice</strong>
            <span>{selectedDecision.label}</span>
          </li>
        )}
      </ul>
      {found < clues.length && (
        <p className="wq-missing">
          Still to find:
          {clues
            .filter((c) => !c.text)
            .map((c) => (
              <button key={c.name} type="button" className="wq-link" onClick={() => setStage(c.step)}>
                {c.name}
              </button>
            ))}
        </p>
      )}
    </section>
  );

  return (
    <div className="wq-mission" ref={topRef} style={{ scrollMarginTop: 72 }}>
      <header className="wq-bar">
        <button type="button" onClick={onExit} className="wq-btn is-plain">
          <ArrowLeft aria-hidden="true" /> All places
        </button>
        <h1>{mission.title}</h1>
        <button type="button" aria-expanded={showGlossary} aria-controls="wq-words" onClick={() => setShowGlossary((v) => !v)} className="wq-btn is-plain">
          <Languages aria-hidden="true" /> Words
        </button>
      </header>

      {stage < DONE && (
        <nav aria-label="Mission steps" className="wq-steps">
          <ol>
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <li key={s.name}>
                  <button
                    type="button"
                    aria-current={stage === i ? 'step' : undefined}
                    aria-label={`Step ${i + 1}: ${s.name}${isStepDone[i] ? ', done' : ''}`}
                    onClick={() => setStage(i)}
                    className={`${stage === i ? 'is-on' : ''}${isStepDone[i] ? ' is-done' : ''}`}
                  >
                    <span>{isStepDone[i] && stage !== i ? <Check aria-hidden="true" /> : <Icon aria-hidden="true" />}</span>
                    <b>{s.name}</b>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="wq-todo">
            <strong>
              Step {stage + 1} of {STEPS.length}: {step.name}.
            </strong>{' '}
            {step.todo}
          </p>
        </nav>
      )}

      {showGlossary && stage < DONE && (
        <aside id="wq-words" className="wq-card wq-words" aria-label="Mission words">
          <h2 className="wq-h3">Mission words</h2>
          <ul>
            {mission.vocab.map((item) => (
              <li key={item.word}>
                <div>
                  <strong>{item.word}</strong>
                  {listenButton(`${item.word}. ${item.definition}`)}
                </div>
                <p>{item.definition}</p>
                <p className="wq-note">
                  <span lang="es">{item.es}</span> · <span lang="fr">{item.fr}</span> ·{' '}
                  <span lang="ar" dir="rtl">
                    {item.ar}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {stage === 0 && (
        <>
          <FlyIn mission={mission}>
            <PlacePhoto mission={mission} eager className="wq-fly-photo" />
            <p className="wq-place">
              <span>Welcome to</span> {mission.city}, {mission.country}
            </p>
          </FlyIn>
          <section className="wq-card wq-guide">
            <img src={guidePortrait.src} alt="" />
            <div>
              <h2 className="wq-h3">{guide.name}, your guide</h2>
              <p className="wq-read">{story}</p>
              {listenButton(story, 'Listen to the story')}
            </div>
          </section>
          <PhotoCredit missionId={mission.id} />
        </>
      )}

      {stage === 1 && (
        <div className="wq-two">
          <RouteMap mission={mission} onSpeak={voice.speak} />
          <QuestionCard
            question={{ ...mission.geoMathChallenge.question }}
            seed={`${mission.id}:map`}
            chosen={geoChoice}
            onChoose={setGeoChoice}
            onSpeak={voice.speak}
            hint={
              <div className="wq-fact">
                <p>{mission.geoMathChallenge.prompt}</p>
                {aiHint ? (
                  <p className="wq-hint">
                    <Lightbulb aria-hidden="true" /> {aiHint}
                  </p>
                ) : (
                  <button type="button" onClick={requestAiHint} disabled={aiBusy} className="wq-btn is-plain">
                    <Lightbulb aria-hidden="true" /> {aiBusy ? 'Getting a hint…' : 'Give me a hint'}
                  </button>
                )}
              </div>
            }
          />
        </div>
      )}

      {stage === 2 && (
        <div className="wq-two">
          <section className="wq-card wq-witness">
            <PlacePhoto mission={mission} decorative className="wq-strip" />
            <h2 className="wq-h2">A message from {mission.listeningClue.speakerName}</h2>
            <p className="wq-note">{mission.listeningClue.speakerTitle}</p>
            <div className="wq-player">
              {voice.speaking === mission.listeningClue.audioScript ? (
                <button type="button" className="wq-btn is-main is-big" onClick={voice.stop}>
                  <Square aria-hidden="true" /> Stop
                </button>
              ) : (
                <button type="button" className="wq-btn is-main is-big" onClick={() => voice.speak(mission.listeningClue.audioScript)}>
                  <Play aria-hidden="true" /> Play the message
                </button>
              )}
              <div className="wq-speeds" role="group" aria-label="Voice speed">
                {[
                  { name: 'Slow', rate: 0.75 },
                  { name: 'Normal', rate: 0.95 },
                ].map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    aria-pressed={s.name === 'Slow' ? speechRate < 0.85 : speechRate >= 0.85}
                    onClick={() => setSpeechRate(s.rate)}
                    className="wq-btn is-plain"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
              <button type="button" className="wq-link" aria-expanded={showTranscript} onClick={() => setShowTranscript((v) => !v)}>
                {showTranscript ? 'Hide the words' : 'Show the words'}
              </button>
            </div>
            {showTranscript && <blockquote className="wq-read">“{mission.listeningClue.audioScript}”</blockquote>}
          </section>
          <QuestionCard question={mission.listeningClue.question} seed={`${mission.id}:listen`} chosen={listenChoice} onChoose={setListenChoice} onSpeak={voice.speak} />
        </div>
      )}

      {stage === 3 && (
        <div className="wq-two">
          <article className="wq-card wq-source">
            <p className="wq-note">{mission.readingSource.sourceType}</p>
            <h2 className="wq-h2">{mission.readingSource.sourceTitle}</h2>
            <p className="wq-read">{mission.readingSource.excerpt}</p>
            {listenButton(mission.readingSource.excerpt)}
          </article>
          <QuestionCard question={mission.readingSource.question} seed={`${mission.id}:read`} chosen={readChoice} onChoose={setReadChoice} onSpeak={voice.speak} />
        </div>
      )}

      {stage === 4 && (
        <>
          <section className="wq-card" aria-labelledby="wq-decide-title">
            <div className="wq-ask">
              <h2 id="wq-decide-title" className="wq-h2">
                {mission.branchingDecision.dilemma}
              </h2>
              {listenButton(`${mission.branchingDecision.dilemma} ${mission.branchingDecision.choices.map((c) => c.label).join('. Or, ')}`)}
            </div>
            <div className="wq-choices">
              {mission.branchingDecision.choices.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={selectedDecisionId === c.id}
                  onClick={() => setSelectedDecisionId(c.id)}
                  className={`wq-option${selectedDecisionId === c.id ? ' is-picked' : ''}`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div aria-live="polite">
              {selectedDecision && (
                <div className="wq-reply is-picked">
                  <Compass aria-hidden="true" />
                  <p>
                    <strong>What happened:</strong> {selectedDecision.consequence}
                  </p>
                </div>
              )}
            </div>
          </section>
          {clueTray}
        </>
      )}

      {stage === 5 && (
        <>
          <section className="wq-card" aria-labelledby="wq-speak-title">
            <p className="wq-note">{mission.speakingTask.scenario}</p>
            <div className="wq-ask">
              <h2 id="wq-speak-title" className="wq-h2">
                {mission.speakingTask.prompt}
              </h2>
              {listenButton(mission.speakingTask.prompt)}
            </div>
            {levelSupport.frames.length > 0 && effectiveLevel <= 4 && (
              <ul className="wq-frames">
                {levelSupport.frames.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
            <p className="wq-terms">
              Words to use:{' '}
              {mission.speakingTask.targetTerms.map((t) => (
                <b key={t}>{t}</b>
              ))}
            </p>
            {isRecording ? (
              <button type="button" onClick={stopRecording} className="wq-btn is-main is-big">
                <Square aria-hidden="true" /> Stop recording
              </button>
            ) : (
              <button type="button" onClick={startRecording} className="wq-btn is-main is-big">
                <Mic aria-hidden="true" /> {recordedUrl ? 'Record again' : 'Record my voice'}
              </button>
            )}
            {micError && <p className="wq-hint">{micError}</p>}
            {recordedUrl && (
              <div className="wq-player">
                <audio controls src={recordedUrl} aria-label="Your recording" />
                <p className="wq-note">Only you can hear this. It stays on this page and is not sent anywhere.</p>
              </div>
            )}
            <fieldset className="wq-checks">
              <legend>Check yourself</legend>
              {[
                { key: 'clearVoice', label: 'I spoke slowly and clearly.' },
                { key: 'usedTerm', label: 'I used a mission word.' },
                { key: 'answeredPrompt', label: 'I used a clue.' },
              ].map((item) => (
                <label key={item.key}>
                  <input
                    type="checkbox"
                    checked={selfChecks[item.key as keyof typeof selfChecks]}
                    onChange={(e) => setSelfChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                  />
                  {item.label}
                </label>
              ))}
            </fieldset>
          </section>
          {clueTray}
          <details className="wq-fold">
            <summary>Ask {mission.listeningClue.speakerName} a question</summary>
            <p className="wq-note">This is a computer character, not a real person. Do not type your name or other private facts.</p>
            <div className="wq-chat" aria-live="polite">
              {interviewLog.map((msg, i) => (
                <p key={i} className={msg.role === 'student' ? 'is-me' : ''}>
                  {msg.text}
                </p>
              ))}
            </div>
            <div className="wq-chat-row">
              <input
                type="text"
                value={interviewInput}
                onChange={(e) => setInterviewInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') sendCharacterInterview();
                }}
                aria-label={`Your question for ${mission.listeningClue.speakerName}`}
                placeholder="What should I look at first?"
              />
              <button type="button" disabled={aiBusy || !interviewInput.trim()} onClick={sendCharacterInterview} className="wq-btn is-main">
                {aiBusy ? 'Wait…' : 'Ask'}
              </button>
            </div>
          </details>
        </>
      )}

      {stage === 6 && (
        <>
          {clueTray}
          <section className="wq-card" aria-labelledby="wq-write-title">
            <div className="wq-ask">
              <h2 id="wq-write-title" className="wq-h2">
                {mission.twrTask.prompt}
              </h2>
              {listenButton(mission.twrTask.prompt)}
            </div>
            <p className="wq-note">Your goal: {gradeInfo.targetWritingLength}</p>
            <p className="wq-fact">
              <strong>Start with this:</strong> {mission.twrTask.stem}
            </p>
            <button type="button" aria-expanded={showLevelHelp} aria-controls="wqLevelHelp" onClick={() => setShowLevelHelp((v) => !v)} className="wq-btn is-plain">
              <Lightbulb aria-hidden="true" /> {showLevelHelp ? 'Hide help' : 'Help me write'}
            </button>
            {showLevelHelp && (
              <div id="wqLevelHelp" className="wq-help">
                <h3 className="wq-h3">{levelSupport.frameKind}</h3>
                <ul className="wq-frames">
                  {levelSupport.frames.map((frame) => (
                    <li key={frame}>
                      <span>{frame}</span>
                      <span className="wq-frame-tools">
                        <button type="button" className="wq-hear" aria-label={`Listen: ${frame}`} onClick={() => voice.speak(frame.replace(/_{2,}/g, 'blank'))}>
                          <Volume2 aria-hidden="true" />
                        </button>
                        {levelSupport.band !== '5-6' && (
                          <button
                            type="button"
                            className="wq-btn is-plain"
                            onClick={() => setWritingDraft((d) => `${d}${d && !/\s$/.test(d) ? ' ' : ''}${frame.replace(/\s*…$/, '')} `)}
                          >
                            Use this
                          </button>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <h3 className="wq-h3">Word bank</h3>
                <dl className="wq-bank">
                  {levelSupport.wordBank.map((w) => (
                    <div key={w.word}>
                      <dt>
                        {w.word} <span lang="es">({w.es})</span>
                      </dt>
                      <dd>{w.definition}</dd>
                    </div>
                  ))}
                </dl>
                {levelSupport.model && (
                  <>
                    <button type="button" aria-expanded={showLevelModel} onClick={() => setShowLevelModel((v) => !v)} className="wq-btn is-plain">
                      {showLevelModel ? 'Hide the example' : 'Show an example'}
                    </button>
                    {showLevelModel && (
                      <p className="wq-fact">
                        {levelSupport.model} <em>Now write your own idea in your own words.</em>
                      </p>
                    )}
                  </>
                )}
              </div>
            )}

            <label htmlFor="wq-report" className="wq-h3">
              My report
            </label>
            <textarea id="wq-report" rows={7} value={writingDraft} onChange={(e) => setWritingDraft(e.target.value)} placeholder="Write here…" />
            {hasWriting && (
              <>
            <ul className="wq-notes" aria-label="Checks for your writing">
              {notes.map((n) => (
                <li key={n.text} className={n.ok ? 'is-ok' : ''}>
                  {n.ok ? <Check aria-hidden="true" /> : <PenTool aria-hidden="true" />} {n.text}
                </li>
              ))}
            </ul>
            <div className="wq-row">
              {listenButton(writingDraft, 'Hear my writing')}
              <button type="button" disabled={aiBusy || !hasWriting} onClick={requestAiWritingCoach} className="wq-btn is-plain">
                {aiBusy ? 'Reading…' : 'Ask the writing coach'}
              </button>
              <button type="button" aria-expanded={showExemplar} onClick={() => setShowExemplar((v) => !v)} className="wq-btn is-plain">
                {showExemplar ? 'Hide the finished report' : 'Compare with a finished report'}
              </button>
            </div>
            <div aria-live="polite">
              {(aiWritingFeedback || aiStatusNote) && <p className="wq-fact">{aiWritingFeedback || aiStatusNote}</p>}
            </div>
            {showExemplar && <p className="wq-fact">{mission.twrTask.mentorExemplar}</p>}
              </>
            )}
            <p className="wq-note">Spanish words are a computer draft and need a check by a Spanish speaker. This is practice, not a WIDA score.</p>
          </section>
        </>
      )}

      {stage === DONE && (
        <section className="wq-card wq-finish">
          <PlacePhoto mission={mission} decorative className="wq-strip" />
          <p className="wq-stamp">
            <Award aria-hidden="true" /> {mission.stampCode}
          </p>
          <h2>You finished {mission.city}!</h2>
          <p className="wq-read">
            You earned the <strong>{mission.badgeName}</strong> stamp. Your report is in your Passport.
          </p>
          <div className="wq-fact">
            <strong>Talk about it at home:</strong> {mission.familyExtension[profile.homeLanguage] || mission.familyExtension.en}
          </div>
          <div className="wq-row">
            {nextMission && (
              <button type="button" onClick={() => onOpenMission(nextMission)} className="wq-btn is-main is-big">
                Next place: {nextMission.city} <ArrowRight aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={onExit} className="wq-btn is-plain is-big">
              Back to the map
            </button>
          </div>
        </section>
      )}

      {stage < DONE && (
        <div className="wq-next no-print">
          {stage > 0 ? (
            <button type="button" onClick={() => setStage((s) => s - 1)} className="wq-btn is-plain">
              <ArrowLeft aria-hidden="true" /> Back
            </button>
          ) : (
            <span />
          )}
          {stage < DONE - 1 ? (
            <button type="button" onClick={() => setStage((s) => s + 1)} className="wq-btn is-main is-big">
              Next: {STEPS[stage + 1].name} <ArrowRight aria-hidden="true" />
            </button>
          ) : (
            <button type="button" onClick={finishMission} className="wq-btn is-main is-big">
              <Award aria-hidden="true" /> Get my stamp
            </button>
          )}
        </div>
      )}
    </div>
  );
};
