import { useState, useMemo } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  BookmarkCheck,
  Printer,
  RotateCcw,
  Eye,
  Trash2,
  PenTool,
  Copy,
  Check,
} from 'lucide-react';
import {
  TWR_BBS_PROMPTS,
  TWR_EXPANSION_PROMPTS,
  TWR_COMBINING_PROMPTS,
  TWR_SPO_TEMPLATES,
} from '../data/museumAndTwrData';
import type { SavedTwrWork } from '../hooks/useLearningStore';

type TwrStrategyId = 'bbs' | 'expansion' | 'combining' | 'spo';

interface TwrStudioProps {
  savedWorks: SavedTwrWork[];
  onSaveWork: (work: Omit<SavedTwrWork, 'id' | 'createdAt'>) => void;
  onDeleteWork: (id: string) => void;
}

const TWR_TABS: { id: TwrStrategyId; label: string; subtitle: string }[] = [
  { id: 'bbs', label: 'Because / But / So', subtitle: 'Conjunction Reasoning' },
  { id: 'expansion', label: 'Sentence Expansion', subtitle: 'Kernel to Complex' },
  { id: 'combining', label: 'Appositives & Combining', subtitle: 'Syntactic Variety' },
  { id: 'spo', label: 'Single-Paragraph Outline', subtitle: 'SPO Builder' },
];

export function TwrStudio({ savedWorks, onSaveWork, onDeleteWork }: TwrStudioProps) {
  const [activeTab, setActiveTab] = useState<TwrStrategyId>('bbs');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const handleSaveWithToast = (work: Omit<SavedTwrWork, 'id' | 'createdAt'>) => {
    onSaveWork(work);
    setSaveNotice(`Saved "${work.strategy}" piece to your Writing Portfolio.`);
    window.setTimeout(() => setSaveNotice(null), 3200);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200 no-print">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-amber-800 tracking-wide mb-2">
            The Writing Revolution (Hochman Method) · Content-Embedded Writing Craft
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight text-balance">
            Build Clear Thinking Through Explicit Sentence &amp; Paragraph Craft
          </h1>
          <p className="mt-2.5 text-base text-slate-600 leading-relaxed">
            Writing is the strongest engine for learning content. Practice sentence-level precision and structured outlining across ELA, Science, Math, and Social Studies.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 self-start lg:self-end"
        >
          <Printer className="w-4 h-4 text-slate-600" />
          Print Active Worksheet
        </button>
      </div>

      {/* Strategy Segmented Tabs */}
      <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2 no-print" role="tablist" aria-label="TWR Writing Strategies">
        {TWR_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`ml-2 text-xs ${isActive ? 'text-slate-300' : 'text-slate-400'}`}>
                · {tab.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {saveNotice && (
        <div
          role="status"
          className="mt-4 px-4 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-900 flex items-center gap-2 no-print"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          {saveNotice}
        </div>
      )}

      {/* Active Strategy Studio */}
      <div className="mt-6">
        {activeTab === 'bbs' && <BecauseButSoLab onSave={handleSaveWithToast} />}
        {activeTab === 'expansion' && <SentenceExpansionLab onSave={handleSaveWithToast} />}
        {activeTab === 'combining' && <CombiningAppositivesLab onSave={handleSaveWithToast} />}
        {activeTab === 'spo' && <SingleParagraphOutlineLab onSave={handleSaveWithToast} />}
      </div>

      {/* Saved TWR Portfolio Shelf */}
      {savedWorks.length > 0 && (
        <div className="mt-12 pt-8 border-t border-slate-200 no-print">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Saved Writing Portfolio
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {savedWorks.length} drafted {savedWorks.length === 1 ? 'piece' : 'pieces'} stored locally on this device
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedWorks.slice(0, 6).map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                    <span>
                      {item.strategy} · {item.subject} · Grades {item.gradeBand}
                    </span>
                    <span className="tabular-nums">{item.createdAt}</span>
                  </div>
                  <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                    {item.content}
                  </p>
                </div>
                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onDeleteWork(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
   1. BECAUSE / BUT / SO STUDIO
============================================================================ */
function BecauseButSoLab({
  onSave,
}: {
  onSave: (work: Omit<SavedTwrWork, 'id' | 'createdAt'>) => void;
}) {
  const [selectedPromptId, setSelectedPromptId] = useState(TWR_BBS_PROMPTS[0].id);
  const [customStem, setCustomStem] = useState('');
  const [becauseText, setBecauseText] = useState('');
  const [butText, setButText] = useState('');
  const [soText, setSoText] = useState('');
  const [activeField, setActiveField] = useState<'because' | 'but' | 'so'>('because');
  const [showMentors, setShowMentors] = useState(false);

  const prompt = useMemo(
    () => TWR_BBS_PROMPTS.find((p) => p.id === selectedPromptId) ?? TWR_BBS_PROMPTS[0],
    [selectedPromptId]
  );

  const activeStem = customStem.trim() || prompt.stem;

  const evaluateClause = (text: string) => {
    const cleaned = text.trim();
    const words = cleaned ? cleaned.split(/\s+/).length : 0;
    const hasEndPunct = /[.!?]$/.test(cleaned);
    const vocabHits = prompt.vocabularyBank.filter((w) =>
      cleaned.toLowerCase().includes(w.toLowerCase())
    );
    if (words === 0) return { ready: false, status: 'Awaiting your clause', words, vocabHits };
    if (words < 4) return { ready: false, status: 'Expand into a complete thought (4+ words)', words, vocabHits };
    if (!hasEndPunct) return { ready: true, status: 'Strong clause — add closing punctuation (.)', words, vocabHits };
    return { ready: true, status: 'Complete analytical clause', words, vocabHits };
  };

  const becauseEval = evaluateClause(becauseText);
  const butEval = evaluateClause(butText);
  const soEval = evaluateClause(soText);

  const completedCount = [becauseEval, butEval, soEval].filter((e) => e.ready).length;

  const insertVocabWord = (word: string) => {
    const appendWord = (prev: string) => (prev.trim() ? `${prev.trim()} ${word} ` : `${word} `);
    if (activeField === 'because') setBecauseText(appendWord);
    if (activeField === 'but') setButText(appendWord);
    if (activeField === 'so') setSoText(appendWord);
  };

  const handleSaveAll = () => {
    const combined = [
      `${activeStem} because ${becauseText.trim() || '...'}`,
      `${activeStem}, but ${butText.trim() || '...'}`,
      `${activeStem}, so ${soText.trim() || '...'}`,
    ].join('\n');
    onSave({
      strategy: 'Because / But / So',
      subject: prompt.subject,
      gradeBand: prompt.gradeBand,
      content: combined,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Writing Stage (8 cols) */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6 print-clean">
        {/* Subject Prompt Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            {TWR_BBS_PROMPTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedPromptId(item.id);
                  setCustomStem('');
                  setBecauseText('');
                  setButText('');
                  setSoText('');
                  setShowMentors(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  item.id === selectedPromptId
                    ? 'bg-sky-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.subject} · {item.gradeBand}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setBecauseText('');
              setButText('');
              setSoText('');
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>

        {/* Custom Stem Optional Override */}
        <div className="space-y-1.5">
          <label htmlFor="bbs-stem-input" className="text-xs font-semibold text-slate-600">
            Content Stem (edit to match your own classroom lesson)
          </label>
          <input
            id="bbs-stem-input"
            type="text"
            value={customStem || prompt.stem}
            onChange={(e) => setCustomStem(e.target.value)}
            className="w-full font-display text-lg sm:text-xl font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 focus:bg-white focus:border-sky-600 focus:outline-none"
          />
        </div>

        {/* Three Conjunction Rows */}
        <div className="space-y-5">
          {/* BECAUSE */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-slate-900">
                {activeStem}{' '}
                <span className="font-mono font-semibold text-sky-700 underline underline-offset-4">
                  because
                </span>
              </p>
              <span className="text-xs text-slate-500">Explains WHY (Cause / Reason)</span>
            </div>
            <textarea
              rows={2}
              value={becauseText}
              onFocus={() => setActiveField('because')}
              onChange={(e) => setBecauseText(e.target.value)}
              placeholder="explain the underlying cause or evidence..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <div className="flex items-center justify-between text-xs">
              <span className={becauseEval.ready ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                {becauseEval.status}
              </span>
              <span className="font-mono text-slate-400 tabular-nums">{becauseEval.words} words</span>
            </div>
          </div>

          {/* BUT */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-slate-900">
                {activeStem},{' '}
                <span className="font-mono font-semibold text-amber-800 underline underline-offset-4">
                  but
                </span>
              </p>
              <span className="text-xs text-slate-500">Changes Direction (Contrast / Limitation)</span>
            </div>
            <textarea
              rows={2}
              value={butText}
              onFocus={() => setActiveField('but')}
              onChange={(e) => setButText(e.target.value)}
              placeholder="introduce an unexpected turn, challenge, or contrast..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <div className="flex items-center justify-between text-xs">
              <span className={butEval.ready ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                {butEval.status}
              </span>
              <span className="font-mono text-slate-400 tabular-nums">{butEval.words} words</span>
            </div>
          </div>

          {/* SO */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-slate-900">
                {activeStem},{' '}
                <span className="font-mono font-semibold text-emerald-700 underline underline-offset-4">
                  so
                </span>
              </p>
              <span className="text-xs text-slate-500">Shows RESULT (Effect / Action)</span>
            </div>
            <textarea
              rows={2}
              value={soText}
              onFocus={() => setActiveField('so')}
              onChange={(e) => setSoText(e.target.value)}
              placeholder="state the logical consequence or next action..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <div className="flex items-center justify-between text-xs">
              <span className={soEval.ready ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                {soEval.status}
              </span>
              <span className="font-mono text-slate-400 tabular-nums">{soEval.words} words</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 no-print">
          <button
            type="button"
            disabled={completedCount === 0}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <BookmarkCheck className="w-4 h-4" />
            Save to Portfolio ({completedCount}/3 ready)
          </button>

          <button
            type="button"
            onClick={() => setShowMentors((v) => !v)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
          >
            <Eye className="w-4 h-4" />
            {showMentors ? 'Hide Mentor Exemplars' : 'Compare with Mentor Exemplars'}
          </button>
        </div>

        {showMentors && (
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-semibold text-slate-500">Hochman Mentor Exemplars</p>
            <p className="text-sm text-slate-800 leading-relaxed">{prompt.mentorBecause}</p>
            <p className="text-sm text-slate-800 leading-relaxed">{prompt.mentorBut}</p>
            <p className="text-sm text-slate-800 leading-relaxed">{prompt.mentorSo}</p>
          </div>
        )}
      </div>

      {/* Right Scaffold & Vocabulary Deck (4 cols) */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-6 no-print">
        <div>
          <p className="text-xs font-semibold text-slate-500 mb-1">Active Field: {activeField.toUpperCase()}</p>
          <h3 className="font-display text-xl font-semibold text-slate-900">Academic Word Bank</h3>
          <p className="text-xs text-slate-600 mt-1">
            Click any domain term to insert it directly into your active sentence box.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {prompt.vocabularyBank.map((word) => {
            const used =
              becauseText.toLowerCase().includes(word.toLowerCase()) ||
              butText.toLowerCase().includes(word.toLowerCase()) ||
              soText.toLowerCase().includes(word.toLowerCase());
            return (
              <button
                key={word}
                type="button"
                onClick={() => insertVocabWord(word)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  used
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-sky-500 hover:bg-sky-50'
                }`}
              >
                {used ? `✓ ${word}` : `+ ${word}`}
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-3">
          <h4 className="text-xs font-semibold text-slate-800">Why This Strategy Works</h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            Each conjunction requires a completely different cognitive move—<strong>because</strong> demands causal reasoning, <strong>but</strong> checks for nuanced exceptions, and <strong>so</strong> verifies consequence. Notice the comma placed before <em>but</em> and <em>so</em> when joining two independent clauses.
          </p>
        </div>
      </aside>
    </div>
  );
}

/* ============================================================================
   2. SENTENCE EXPANSION STUDIO
============================================================================ */
function SentenceExpansionLab({
  onSave,
}: {
  onSave: (work: Omit<SavedTwrWork, 'id' | 'createdAt'>) => void;
}) {
  const [promptId, setPromptId] = useState(TWR_EXPANSION_PROMPTS[0].id);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [expandedSentence, setExpandedSentence] = useState('');
  const [showMentor, setShowMentor] = useState(false);

  const prompt = useMemo(
    () => TWR_EXPANSION_PROMPTS.find((p) => p.id === promptId) ?? TWR_EXPANSION_PROMPTS[0],
    [promptId]
  );

  const filledNotesCount = prompt.questionWords.filter((q) => (notes[q.key] ?? '').trim().length > 0).length;
  const wordCount = expandedSentence.trim() ? expandedSentence.trim().split(/\s+/).length : 0;

  const handleLoadSampleNotes = () => {
    const sample: Record<string, string> = {};
    prompt.questionWords.forEach((q) => {
      sample[q.key] = q.sampleNote;
    });
    setNotes(sample);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6 print-clean">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            {TWR_EXPANSION_PROMPTS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPromptId(item.id);
                  setNotes({});
                  setExpandedSentence('');
                  setShowMentor(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  item.id === promptId
                    ? 'bg-sky-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.subject} · {item.gradeBand}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleLoadSampleNotes}
            className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline underline-offset-4 whitespace-nowrap"
          >
            Fill Sample Dotted Notes
          </button>
        </div>

        {/* Kernel Sentence Banner */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <p className="text-xs font-medium text-slate-500">Bare Kernel Sentence</p>
          <p className="font-display text-2xl font-semibold text-slate-900 mt-1">{prompt.kernel}</p>
        </div>

        {/* Step 1: Dotted-Line TWR Note Fragments */}
        <div className="space-y-4">
          <p className="text-xs font-semibold text-slate-700">
            Step 1. Jot brief note fragments (keywords &amp; symbols only, no full sentences yet)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prompt.questionWords.map((q) => (
              <div key={q.key} className="space-y-1">
                <label className="flex items-center justify-between text-xs font-semibold text-slate-800">
                  <span>{q.label}</span>
                  <span className="font-normal text-slate-400">{q.hint}</span>
                </label>
                <input
                  type="text"
                  value={notes[q.key] ?? ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [q.key]: e.target.value }))}
                  placeholder={`e.g., ${q.sampleNote}`}
                  className="w-full pb-1.5 pt-2 px-2 text-sm text-slate-900 bg-transparent twr-dotted-line focus:outline-none focus:bg-sky-50/40"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Step 2: Synthesized Complex Sentence */}
        <div className="space-y-2.5 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between">
            <label htmlFor="expanded-sentence-box" className="text-xs font-semibold text-slate-700">
              Step 2. Combine your notes into one polished sentence (try opening with “When” or “How”)
            </label>
            <span className="font-mono text-xs text-slate-500 tabular-nums">{wordCount} words</span>
          </div>
          <textarea
            id="expanded-sentence-box"
            rows={3}
            value={expandedSentence}
            onChange={(e) => setExpandedSentence(e.target.value)}
            placeholder="Write your expanded sentence here..."
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 no-print">
            <button
              type="button"
              disabled={wordCount < 6}
              onClick={() =>
                onSave({
                  strategy: 'Sentence Expansion',
                  subject: prompt.subject,
                  gradeBand: prompt.gradeBand,
                  content: `Kernel: ${prompt.kernel}\nExpanded: ${expandedSentence.trim()}`,
                })
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <BookmarkCheck className="w-4 h-4" />
              Save Expanded Sentence
            </button>

            <button
              type="button"
              onClick={() => setShowMentor((v) => !v)}
              className="text-sm font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
            >
              {showMentor ? 'Hide Mentor Model' : 'Compare Mentor Model'}
            </button>
          </div>

          {showMentor && (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 leading-relaxed">
              <span className="block text-xs font-semibold text-slate-500 mb-1">Mentor Expansion</span>
              {prompt.mentorExpanded}
            </div>
          )}
        </div>
      </div>

      {/* Right Craft Diagnostics (4 cols) */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5 no-print">
        <h3 className="font-display text-xl font-semibold text-slate-900">Expansion Checklist</h3>
        <ul className="space-y-3 text-xs text-slate-700">
          <li className="flex items-start gap-2.5">
            {filledNotesCount === prompt.questionWords.length ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            )}
            <span>
              Dotted-line planning notes completed ({filledNotesCount}/{prompt.questionWords.length})
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            {wordCount >= 12 ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            )}
            <span>Synthesized into a rich academic sentence (12+ words recommended)</span>
          </li>
          <li className="flex items-start gap-2.5">
            {expandedSentence.includes(',') ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            )}
            <span>Uses a fronted phrase or appositive with comma separation</span>
          </li>
        </ul>
        <p className="text-xs text-slate-500 leading-relaxed pt-3 border-t border-slate-200">
          TWR Tip: Always begin your expanded sentence with the <strong>When</strong> phrase whenever a <em>When</em> question word is provided—it instantly lifts student prose out of repetitive subject-first rhythms.
        </p>
      </aside>
    </div>
  );
}

/* ============================================================================
   3. APPOSITIVES & SENTENCE COMBINING LAB
============================================================================ */
function CombiningAppositivesLab({
  onSave,
}: {
  onSave: (work: Omit<SavedTwrWork, 'id' | 'createdAt'>) => void;
}) {
  const [selectedId, setSelectedId] = useState(TWR_COMBINING_PROMPTS[0].id);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [customDraft, setCustomDraft] = useState('');

  const item = useMemo(
    () => TWR_COMBINING_PROMPTS.find((c) => c.id === selectedId) ?? TWR_COMBINING_PROMPTS[0],
    [selectedId]
  );

  const isCorrectChoice = selectedChoice === item.mentorCombined;

  const commaCount = (customDraft.match(/,/g) || []).length;
  const draftCheck =
    item.technique === 'Appositive Insertion'
      ? commaCount >= 2
        ? 'Great—two commas enclose your appositive cleanly.'
        : 'Remember to place two commas around your renaming appositive phrase.'
      : commaCount >= 1
        ? 'Strong—comma separates your introductory subordinating clause.'
        : 'Add a comma right after your opening dependent clause.';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center gap-1.5 pb-4 border-b border-slate-200">
          {TWR_COMBINING_PROMPTS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedId(p.id);
                setSelectedChoice(null);
                setCustomDraft('');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                p.id === selectedId ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {p.subject} · {p.technique}
            </button>
          ))}
        </div>

        {/* Choppy Source Sentences */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
          <p className="text-xs font-semibold text-slate-500">
            Combine these two short sentences using {item.technique} ({item.targetConnector})
          </p>
          {item.shortSentences.map((s, idx) => (
            <p key={idx} className="text-base font-medium text-slate-900">
              {idx + 1}. {s}
            </p>
          ))}
        </div>

        {/* Diagnostic Multiple Choice */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold text-slate-700">Part A. Select the grammatically strongest combination</p>
          {item.connectorOptions.map((option) => {
            const picked = selectedChoice === option;
            const correct = option === item.mentorCombined;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setSelectedChoice(option)}
                className={`w-full text-left p-3.5 rounded-lg border text-sm transition-colors ${
                  picked && correct
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                    : picked && !correct
                      ? 'bg-amber-50 border-amber-500 text-amber-950'
                      : 'bg-white border-slate-200 hover:border-slate-400 text-slate-800'
                }`}
              >
                {option}
              </button>
            );
          })}
          {selectedChoice && (
            <p className={`text-xs font-semibold ${isCorrectChoice ? 'text-emerald-700' : 'text-amber-700'}`}>
              {isCorrectChoice ? `Exact craft! ${item.ruleTip}` : `Not quite—${item.ruleTip}`}
            </p>
          )}
        </div>

        {/* Part B: Write Your Own */}
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <p className="text-xs font-semibold text-slate-700">
            Part B. Now craft your own combined sentence in your words
          </p>
          <textarea
            rows={3}
            value={customDraft}
            onChange={(e) => setCustomDraft(e.target.value)}
            placeholder={`Write a combined sentence using ${item.technique.toLowerCase()}...`}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-600">{customDraft.trim() ? draftCheck : item.ruleTip}</span>
            <button
              type="button"
              disabled={customDraft.trim().length < 15}
              onClick={() =>
                onSave({
                  strategy: 'Appositives & Combining',
                  subject: item.subject,
                  gradeBand: item.gradeBand,
                  content: customDraft.trim(),
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              Save Revision
            </button>
          </div>
        </div>
      </div>

      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <PenTool className="w-5 h-5 text-amber-700" aria-hidden="true" />
        <h3 className="font-display text-xl font-semibold text-slate-900">{item.technique}</h3>
        <p className="text-sm text-slate-600 leading-relaxed">{item.ruleTip}</p>
        <div className="pt-3 border-t border-slate-200 text-xs text-slate-500 space-y-1.5">
          <p className="font-semibold text-slate-700">High-Leverage Subordinating Starters</p>
          <p className="font-mono text-slate-800 leading-relaxed">
            Although · Even though · Before · After · Since · While · Unless · Whenever
          </p>
        </div>
      </aside>
    </div>
  );
}

/* ============================================================================
   4. SINGLE-PARAGRAPH OUTLINE (SPO) BUILDER
============================================================================ */
function SingleParagraphOutlineLab({
  onSave,
}: {
  onSave: (work: Omit<SavedTwrWork, 'id' | 'createdAt'>) => void;
}) {
  const [templateId, setTemplateId] = useState(TWR_SPO_TEMPLATES[0].id);
  const [ts, setTs] = useState('');
  const [details, setDetails] = useState(['', '', '', '']);
  const [cs, setCs] = useState('');
  const [draftedParagraph, setDraftedParagraph] = useState('');
  const [activeDetailIdx, setActiveDetailIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const template = useMemo(
    () => TWR_SPO_TEMPLATES.find((t) => t.id === templateId) ?? TWR_SPO_TEMPLATES[0],
    [templateId]
  );

  const loadSample = () => {
    setTs(template.sampleTs);
    setDetails([...template.sampleDetails]);
    setCs(template.sampleCs);
  };

  const insertSymbol = (sym: string) => {
    setDetails((prev) =>
      prev.map((val, idx) => (idx === activeDetailIdx ? `${val}${val ? ' ' : ''}${sym} ` : val))
    );
  };

  const handleCopyOutline = async () => {
    const text = [
      `T.S. ${ts}`,
      ...details.map((d, i) => `${i + 1}. ${d}`),
      `C.S. ${cs}`,
      draftedParagraph ? `\nDrafted Paragraph:\n${draftedParagraph}` : '',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6 print-clean">
        {/* Template Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            {TWR_SPO_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTemplateId(t.id);
                  setTs('');
                  setDetails(['', '', '', '']);
                  setCs('');
                  setDraftedParagraph('');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  t.id === templateId ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.subject} · {t.gradeBand}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={loadSample}
            className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline underline-offset-4 whitespace-nowrap"
          >
            Load Exemplar SPO
          </button>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-500">Writing Prompt</p>
          <h2 className="font-display text-xl font-semibold text-slate-900 mt-1">
            {template.promptTitle}
          </h2>
        </div>

        {/* Authentic TWR SPO Lines */}
        <div className="space-y-4">
          {/* Topic Sentence — Solid Line */}
          <div className="space-y-1">
            <label className="text-xs font-mono font-semibold text-slate-900">
              T.S. (Topic Sentence — complete sentence on solid line)
            </label>
            <input
              type="text"
              value={ts}
              onChange={(e) => setTs(e.target.value)}
              placeholder="Write a clear, complete topic sentence introducing your main claim..."
              className="w-full border-b-2 border-slate-800 py-2 px-1 text-sm text-slate-900 bg-transparent focus:border-sky-700 focus:outline-none"
            />
          </div>

          {/* 4 Supporting Details — Dotted Lines */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-semibold text-slate-700">
                1–4. Supporting Details (dotted lines — note fragments &amp; TWR symbols only)
              </span>
              <div className="flex items-center gap-1 no-print">
                {['/', '→', '+', '=', 'w/', 'b/c'].map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => insertSymbol(sym)}
                    title={`Insert TWR shorthand ${sym}`}
                    className="px-2 py-1 text-xs font-mono font-semibold bg-slate-100 hover:bg-sky-100 text-slate-800 rounded border border-slate-200"
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>

            {details.map((val, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold text-slate-500 w-4 shrink-0 tabular-nums">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  value={val}
                  onFocus={() => setActiveDetailIdx(idx)}
                  onChange={(e) =>
                    setDetails((prev) => prev.map((d, i) => (i === idx ? e.target.value : d)))
                  }
                  placeholder={`Key fact, quote, or example #${idx + 1} (fragments only)...`}
                  className="flex-1 py-2 px-1 text-sm text-slate-800 bg-transparent twr-dotted-line focus:outline-none focus:bg-sky-50/40"
                />
              </div>
            ))}
          </div>

          {/* Concluding Sentence — Solid Line */}
          <div className="space-y-1 pt-2">
            <label className="text-xs font-mono font-semibold text-slate-900">
              C.S. (Concluding Sentence — complete sentence echoing T.S. in fresh words)
            </label>
            <input
              type="text"
              value={cs}
              onChange={(e) => setCs(e.target.value)}
              placeholder="Synthesize why your topic matters without repeating T.S. word-for-word..."
              className="w-full border-b-2 border-slate-800 py-2 px-1 text-sm text-slate-900 bg-transparent focus:border-sky-700 focus:outline-none"
            />
          </div>
        </div>

        {/* Paragraph Drafting Area */}
        <div className="pt-4 border-t border-slate-200 space-y-2">
          <label htmlFor="spo-draft" className="text-xs font-semibold text-slate-700">
            Convert Your SPO Into a Cohesive Paragraph (add transitions like For instance, Furthermore, Consequently)
          </label>
          <textarea
            id="spo-draft"
            rows={4}
            value={draftedParagraph}
            onChange={(e) => setDraftedParagraph(e.target.value)}
            placeholder="Turn your T.S., 4 dotted-line details, and C.S. into fluent academic prose..."
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 no-print">
          <button
            type="button"
            disabled={!ts.trim() && !draftedParagraph.trim()}
            onClick={() =>
              onSave({
                strategy: 'Single-Paragraph Outline',
                subject: template.subject,
                gradeBand: template.gradeBand,
                content: draftedParagraph.trim()
                  ? draftedParagraph.trim()
                  : `T.S. ${ts}\n${details.filter(Boolean).map((d, i) => `${i + 1}. ${d}`).join('\n')}\nC.S. ${cs}`,
              })
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
          >
            <BookmarkCheck className="w-4 h-4" />
            Save SPO to Portfolio
          </button>

          <button
            type="button"
            onClick={handleCopyOutline}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Outline Copied' : 'Copy Outline Text'}
          </button>
        </div>
      </div>

      {/* Right TWR Shorthand Reference */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4 no-print">
        <h3 className="font-display text-xl font-semibold text-slate-900">TWR Note-Taking Key</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Keeping dotted lines in brief note form frees working memory so students focus on logical sequence before drafting polished sentences.
        </p>
        <dl className="divide-y divide-slate-100 text-xs">
          {[
            ['/', 'Separates two distinct ideas on one line'],
            ['→', 'Leads to, causes, or results in'],
            ['+', 'And, also, in addition'],
            ['=', 'Equals, defines, or means'],
            ['w/', 'With'],
            ['b/c', 'Because'],
          ].map(([symbol, meaning]) => (
            <div key={symbol} className="py-2 flex items-center justify-between gap-3">
              <dt className="font-mono font-semibold text-sky-800 bg-sky-50 px-2 py-0.5 rounded">{symbol}</dt>
              <dd className="text-slate-600 text-right">{meaning}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}
