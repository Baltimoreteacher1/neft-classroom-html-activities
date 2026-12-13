import { useState, useEffect, useMemo } from 'react';
import {
  Shuffle,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Copy,
  Check,
  Printer,
  HeartHandshake,
  Globe,
} from 'lucide-react';
import { SITE_ASSETS } from '../data/assets';
import {
  FAMILY_LANGUAGES,
  FAMILY_UI,
  TALK_SETTINGS,
  TALK_PROMPTS,
  FAMILY_MINI_ROUTINES,
  type FamilyLang,
  type TalkSetting,
} from '../data/teacherAndFamilyData';
import { ResilientImage } from './ResilientImage';
import type { SavedLanguageStory } from '../hooks/useLearningStore';

interface FamilyCornerProps {
  stories: SavedLanguageStory[];
  talkTableSessions: number;
  onSaveStory: (story: Omit<SavedLanguageStory, 'id' | 'createdAt'>) => void;
  onCompleteTalkSession: () => void;
}

const TWO_MINUTES = 120;

export function FamilyCorner({
  stories,
  talkTableSessions,
  onSaveStory,
  onCompleteTalkSession,
}: FamilyCornerProps) {
  const [lang, setLang] = useState<FamilyLang>('en');
  const [setting, setSetting] = useState<TalkSetting>('dinner');
  const [promptIndex, setPromptIndex] = useState(0);

  // 2-Minute Talk Table Timer
  const [secondsLeft, setSecondsLeft] = useState(TWO_MINUTES);
  const [isRunning, setIsRunning] = useState(false);
  const [timerCompleted, setTimerCompleted] = useState(false);

  // Language Story Builder
  const [childName, setChildName] = useState('');
  const [homeLanguage, setHomeLanguage] = useState('Español / English');
  const [storySetting, setStorySetting] = useState('Dinner Table');
  const [newWords, setNewWords] = useState('');
  const [storyText, setStoryText] = useState('');
  const [storySavedToast, setStorySavedToast] = useState(false);
  const [copiedStory, setCopiedStory] = useState(false);

  const langMeta = FAMILY_LANGUAGES.find((l) => l.code === lang) ?? FAMILY_LANGUAGES[0];
  const ui = FAMILY_UI[lang];

  const settingPrompts = useMemo(
    () => TALK_PROMPTS.filter((p) => p.setting === setting),
    [setting]
  );

  const activePrompt = settingPrompts[promptIndex % settingPrompts.length] ?? TALK_PROMPTS[0];

  useEffect(() => {
    setPromptIndex(0);
  }, [setting]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setIsRunning(false);
          setTimerCompleted(true);
          onCompleteTalkSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, onCompleteTalkSession]);

  const formatClock = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  const progressFraction = (TWO_MINUTES - secondsLeft) / TWO_MINUTES;
  const ringCircumference = 2 * Math.PI * 36;
  const ringOffset = ringCircumference * (1 - progressFraction);

  const handleSpinPrompt = () => {
    if (settingPrompts.length > 1) {
      setPromptIndex((prev) => (prev + 1) % settingPrompts.length);
    } else {
      // Cycle to next setting when only 1 prompt exists in current setting
      const idx = TALK_SETTINGS.findIndex((s) => s.id === setting);
      const nextSetting = TALK_SETTINGS[(idx + 1) % TALK_SETTINGS.length].id;
      setSetting(nextSetting);
    }
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(TWO_MINUTES);
    setTimerCompleted(false);
  };

  const handleSaveStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!childName.trim() || !storyText.trim()) return;
    onSaveStory({
      childName: childName.trim(),
      homeLanguage: homeLanguage.trim() || langMeta.nativeName,
      setting: storySetting,
      newWords: newWords.trim(),
      storyText: storyText.trim(),
    });
    setStorySavedToast(true);
    window.setTimeout(() => setStorySavedToast(false), 3000);
  };

  const handleCopyStory = async () => {
    const text = [
      `Home-to-School Language Story — The Language Page`,
      `Student: ${childName || 'Our Learner'}`,
      `Home Language: ${homeLanguage}`,
      `Moment: ${storySetting}`,
      newWords ? `Favorite Words & Ideas: ${newWords}` : '',
      `Story: ${storyText}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedStory(true);
      window.setTimeout(() => setCopiedStory(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <section
      dir={langMeta.dir}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12"
    >
      {/* Top Language Bar + Editorial Hero Split */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 no-print">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <Globe className="w-4 h-4 text-sky-700" aria-hidden="true" />
            <span>Choose Family Language</span>
          </div>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80" role="group" aria-label="Family Corner Language Selector">
            {FAMILY_LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLang(item.code)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  lang === item.code
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.nativeName}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-xs font-medium text-rose-800">
                Family Corner &amp; Talk Table · {langMeta.nativeName}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight leading-tight text-balance">
                {ui.headline}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed">{ui.subhead}</p>
            </div>

            <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-1.5">
              <p className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                {ui.assetPromiseTitle}
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">{ui.assetPromiseBody}</p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <ResilientImage
              src={SITE_ASSETS.familyTalkTable.src}
              alt={SITE_ASSETS.familyTalkTable.alt}
              fallbackTitle={SITE_ASSETS.familyTalkTable.caption}
              containerClassName="w-full h-full min-h-[260px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* 2-Minute Talk Table Interactive Spinner & Timer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs text-slate-500 tabular-nums">
              {talkTableSessions} completed family talks logged
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
              {ui.talkTableTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-1">{ui.talkTableSubtitle}</p>
          </div>

          <button
            type="button"
            onClick={handleSpinPrompt}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start md:self-end"
          >
            <Shuffle className="w-4 h-4" />
            {ui.spinButton}
          </button>
        </div>

        {/* Context Selector Buttons */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Everyday Talk Setting">
          {TALK_SETTINGS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSetting(item.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                setting === item.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {item.labels[lang]}
            </button>
          ))}
        </div>

        {/* Two-Zone Talk Prompt & Gentle Countdown Timer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Prompt Card (8 cols) */}
          <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
            <p className="text-xs font-semibold text-sky-800">
              {activePrompt.settingLabels[lang]}
            </p>
            <p className="font-display text-xl sm:text-2xl font-medium text-slate-900 leading-snug">
              “{activePrompt.prompt[lang]}”
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-700">{ui.followUpLabel}</p>
                <ul className="space-y-1 text-sm text-slate-600">
                  {activePrompt.followUps[lang].map((q, idx) => (
                    <li key={idx}>• {q}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-700">{ui.homeTipLabel}</p>
                <p className="text-sm text-slate-600 leading-relaxed">{activePrompt.tip[lang]}</p>
              </div>
            </div>
          </div>

          {/* 2-Minute Visual Timer (4 cols) */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center text-center space-y-4">
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 88 88" aria-hidden="true">
                <circle cx="44" cy="44" r="36" fill="none" stroke="#E2E8F0" strokeWidth="6" />
                <circle
                  cx="44"
                  cy="44"
                  r="36"
                  fill="none"
                  stroke={timerCompleted ? '#047857' : '#0369A1'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="absolute font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatClock(secondsLeft)}
              </span>
            </div>

            {timerCompleted && (
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {ui.timerDone}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (secondsLeft === 0) {
                    setSecondsLeft(TWO_MINUTES);
                    setTimerCompleted(false);
                  }
                  setIsRunning((r) => !r);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
              >
                {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isRunning ? ui.pauseTimer : ui.startTimer}
              </button>
              <button
                type="button"
                onClick={handleResetTimer}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetTimer}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Home-to-School Language Story Builder + 5-Minute Routines */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSaveStory}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 print-clean"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900">{ui.storyTitle}</h2>
              <p className="text-sm text-slate-600 mt-1">{ui.storySubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 no-print whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Card
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">{ui.childNameLabel}</label>
              <input
                type="text"
                required
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="e.g., Mateo"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">{ui.homeLangLabel}</label>
              <input
                type="text"
                value={homeLanguage}
                onChange={(e) => setHomeLanguage(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">{ui.settingLabel}</label>
              <input
                type="text"
                value={storySetting}
                onChange={(e) => setStorySetting(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">{ui.newWordsLabel}</label>
              <input
                type="text"
                value={newWords}
                onChange={(e) => setNewWords(e.target.value)}
                placeholder="e.g., reflejo / reflection, tidepool"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">{ui.storyNoteLabel}</label>
            <textarea
              required
              rows={3}
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              placeholder="Write a brief note in any language celebrating a conversation, curiosity question, or story from home..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 no-print">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {ui.saveStoryBtn}
            </button>

            <button
              type="button"
              onClick={handleCopyStory}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              {copiedStory ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedStory ? ui.copiedMsg : ui.copyStoryBtn}
            </button>
          </div>

          {storySavedToast && (
            <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Language Story saved and ready to share with your child’s teacher!
            </p>
          )}
        </form>

        {/* Zero-Stress Routines & Recent Stories (5 cols) */}
        <div className="lg:col-span-5 space-y-6 no-print">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-xl font-semibold text-slate-900">{ui.routinesHeading}</h3>
            <div className="divide-y divide-slate-100">
              {FAMILY_MINI_ROUTINES.map((routine) => (
                <div key={routine.id} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="text-xs text-slate-500 font-mono">{routine.duration}</p>
                  <h4 className="text-sm font-semibold text-slate-900 mt-0.5">{routine.title}</h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{routine.description}</p>
                </div>
              ))}
            </div>
          </div>

          {stories.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Recent Language Stories ({stories.length})
              </h3>
              <div className="space-y-3">
                {stories.slice(0, 3).map((st) => (
                  <div key={st.id} className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-lg space-y-1">
                    <p className="text-xs text-slate-500">
                      {st.childName} · {st.homeLanguage} · {st.createdAt}
                    </p>
                    <p className="text-sm text-slate-800 leading-relaxed">{st.storyText}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
