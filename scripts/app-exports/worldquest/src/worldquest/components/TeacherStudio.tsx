import React, { useMemo, useState } from 'react';
import { ClipboardCheck, Play, PlusCircle, Printer, Trash2, Users } from 'lucide-react';
import {
  ALL_CONTINENTS,
  ALL_INTERESTS,
  ALL_SUBJECTS,
  WORLDQUEST_GUIDES,
} from '../guidesAndInterests';
import { createCustomTeacherMission } from '../missionEngine';
import { GRADE_BAND_PROFILES, WIDA_DISCLAIMER, WIDA_LEVEL_PROFILES } from '../widaEngine';
import type {
  AcademicSubject,
  Continent,
  GradeBand,
  GuideId,
  InterestTag,
  TeacherAssignment,
  TwrStrategy,
  WidaKeyUse,
  WidaLevel,
  WorldQuestMission,
  WorldQuestStoreState,
} from '../types';

interface TeacherStudioProps {
  missions: WorldQuestMission[];
  state: WorldQuestStoreState;
  onLaunchMission: (mission: WorldQuestMission) => void;
  onAddAssignment: (assignment: Omit<TeacherAssignment, 'id' | 'createdAt'>) => void;
  onRemoveAssignment: (id: string) => void;
  onCreateCustomMission: (mission: WorldQuestMission) => void;
}

export const TeacherStudio: React.FC<TeacherStudioProps> = ({
  missions,
  state,
  onLaunchMission,
  onAddAssignment,
  onRemoveAssignment,
  onCreateCustomMission,
}) => {
  const [activeTab, setActiveTab] = useState<'assign' | 'evidence' | 'author'>('assign');
  const [filterBand, setFilterBand] = useState<GradeBand | 'ALL'>('ALL');
  const [filterSubject, setFilterSubject] = useState<AcademicSubject | 'ALL'>('ALL');
  const [selectedMissionId, setSelectedMissionId] = useState<string>(missions[0]?.id ?? '');
  const [classLabel, setClassLabel] = useState('Period 2 ESOL & Social Studies');
  const [targetWida, setTargetWida] = useState<WidaLevel>(3);
  const [customScaffoldNote, setCustomScaffoldNote] = useState(
    'Encourage students to play witness audio twice and include two glossary terms in their TWR draft.'
  );
  const [printMission, setPrintMission] = useState<WorldQuestMission | null>(null);

  // Authoring form state
  const [authorTitle, setAuthorTitle] = useState('');
  const [authorCity, setAuthorCity] = useState('');
  const [authorCountry, setAuthorCountry] = useState('');
  const [authorContinent, setAuthorContinent] = useState<Continent>('North America');
  const [authorLat, setAuthorLat] = useState('39.2904');
  const [authorLng, setAuthorLng] = useState('-76.6122');
  const [authorBand, setAuthorBand] = useState<GradeBand>('3-5');
  const [authorKeyUse, setAuthorKeyUse] = useState<WidaKeyUse>('Explain');
  const [authorSubject, setAuthorSubject] = useState<AcademicSubject>('Social Studies');
  const [authorInterest, setAuthorInterest] = useState<InterestTag>('Global Cultures');
  const [authorGuide, setAuthorGuide] = useState<GuideId>('maya');
  const [authorTwr, setAuthorTwr] = useState<TwrStrategy>('Because / But / So');
  const [authorBriefing, setAuthorBriefing] = useState('');
  const [authorAudioScript, setAuthorAudioScript] = useState('');
  const [authorSourceExcerpt, setAuthorSourceExcerpt] = useState('');
  const [authorTwrStem, setAuthorTwrStem] = useState('');
  const [authorVocabWord, setAuthorVocabWord] = useState('');
  const [authorVocabDef, setAuthorVocabDef] = useState('');
  const [authorNotice, setAuthorNotice] = useState<string | null>(null);

  const filteredMissions = useMemo(() => {
    return missions.filter((m) => {
      if (filterBand !== 'ALL' && m.gradeBand !== filterBand) return false;
      if (filterSubject !== 'ALL' && !m.subjects.includes(filterSubject)) return false;
      return true;
    });
  }, [missions, filterBand, filterSubject]);

  const activeMission =
    missions.find((m) => m.id === selectedMissionId) ?? filteredMissions[0] ?? missions[0];

  const handleAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMission) return;
    onAddAssignment({
      missionId: activeMission.id,
      classLabel: classLabel.trim() || 'Classroom Group',
      targetGradeBand: activeMission.gradeBand,
      targetWidaLevel: targetWida,
      customScaffoldNote: customScaffoldNote.trim(),
    });
  };

  const handleCreateMission = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createCustomTeacherMission({
      title: authorTitle || 'Community Heritage Field Study',
      city: authorCity || 'Baltimore',
      country: authorCountry || 'United States',
      continent: authorContinent,
      lat: Number(authorLat) || 39.2904,
      lng: Number(authorLng) || -76.6122,
      gradeBand: authorBand,
      widaKeyUse: authorKeyUse,
      subject: authorSubject,
      interest: authorInterest,
      guideId: authorGuide,
      twrStrategy: authorTwr,
      briefing:
        authorBriefing ||
        'Investigate how local community landmarks preserve language, geography, and civic history.',
      audioScript:
        authorAudioScript ||
        'Welcome investigators! Look closely at the neighborhood map and notice how local water, transit, and gathering spaces shaped daily life here.',
      sourceExcerpt:
        authorSourceExcerpt ||
        'Local archival records show how multilingual families built thriving schools, markets, and community centers along this historic corridor.',
      twrStem: authorTwrStem || 'Community landmarks connect past and present',
      vocabWord: authorVocabWord || 'corroborate',
      vocabDefinition:
        authorVocabDef || 'To confirm a clue by checking a second reliable source or witness.',
    });
    onCreateCustomMission(created);
    setAuthorNotice(`Published "${created.title}" (${created.code}) to the live WorldQuest mission catalog.`);
    setAuthorTitle('');
    setAuthorBriefing('');
    setAuthorAudioScript('');
    setAuthorSourceExcerpt('');
  };

  const triggerPrintPacket = (mission: WorldQuestMission) => {
    setPrintMission(mission);
    setTimeout(() => {
      if (typeof window !== 'undefined') window.print();
    }, 120);
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-700">
            ESOL & Content Educator Workspace
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-slate-900">
            WorldQuest Teacher Studio
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Assign WIDA-aligned missions, preview student scaffolds, print classroom packets, review
            real student writing evidence, and author custom local missions.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist">
          {[
            { id: 'assign', label: 'Assign & Preview' },
            { id: 'evidence', label: 'Student Evidence' },
            { id: 'author', label: 'Author Custom Mission' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Assign, Filter & Print Companion Packets */}
      {activeTab === 'assign' && (
        <div className="no-print grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleAssign}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Filter & Assign a Mission ({filteredMissions.length} matching)
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="wqt-1" className="block text-xs font-semibold text-slate-700">Grade Band</label>
                <select
                id="wqt-1"
                  value={filterBand}
                  onChange={(e) => setFilterBand(e.target.value as GradeBand | 'ALL')}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="ALL">All Grade Bands (K–12)</option>
                  {(Object.keys(GRADE_BAND_PROFILES) as GradeBand[]).map((b) => (
                    <option key={b} value={b}>
                      Grades {b} — {GRADE_BAND_PROFILES[b].name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="wqt-2" className="block text-xs font-semibold text-slate-700">Academic Subject</label>
                <select
                id="wqt-2"
                  value={filterSubject}
                  onChange={(e) => setFilterSubject(e.target.value as AcademicSubject | 'ALL')}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="ALL">All Subjects</option>
                  {ALL_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="wqt-3" className="block text-xs font-semibold text-slate-700">Select Mission</label>
              <select
                id="wqt-3"
                value={activeMission?.id ?? ''}
                onChange={(e) => setSelectedMissionId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                {filteredMissions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.code} · {m.title} ({m.city}, {m.gradeBand}, {m.widaKeyUse}, {m.twrTask.strategy})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="wqt-4" className="block text-xs font-semibold text-slate-700">Class / Group Label</label>
                <input
                id="wqt-4"
                  type="text"
                  value={classLabel}
                  onChange={(e) => setClassLabel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label htmlFor="wqt-5" className="block text-xs font-semibold text-slate-700">
                  Target WIDA Scaffold Level
                </label>
                <select
                id="wqt-5"
                  value={targetWida}
                  onChange={(e) => setTargetWida(Number(e.target.value) as WidaLevel)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {([1, 2, 3, 4, 5, 6] as WidaLevel[]).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {WIDA_LEVEL_PROFILES[lvl].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="wqt-6" className="block text-xs font-semibold text-slate-700">
                Teacher Scaffold / Differentiation Note
              </label>
              <textarea
                id="wqt-6"
                rows={2}
                value={customScaffoldNote}
                onChange={(e) => setCustomScaffoldNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                Create Assignment
              </button>
              {activeMission && (
                <>
                  <button
                    type="button"
                    onClick={() => onLaunchMission(activeMission)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Preview Student View
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerPrintPacket(activeMission)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Companion Sheet
                  </button>
                </>
              )}
            </div>
          </form>

          {/* Active Class Assignments */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-900">
              <Users className="h-4 w-4 text-sky-700" />
              Active Assignments ({state.teacherAssignments.length})
            </h2>
            {state.teacherAssignments.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No classroom assignments saved yet. Use the form to assign a mission with custom
                WIDA supports.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {state.teacherAssignments.map((item) => {
                  const mission = missions.find((m) => m.id === item.missionId);
                  return (
                    <div key={item.id} className="rounded-xl border border-slate-200 bg-stone-50 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-slate-900">{item.classLabel}</p>
                          <p className="text-xs text-sky-800">{mission?.title ?? item.missionId}</p>
                        </div>
                        <button
                          type="button"
                          aria-label="Remove assignment"
                          onClick={() => onRemoveAssignment(item.id)}
                          className="text-slate-400 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-1 font-mono text-xs text-slate-500">
                        Grades {item.targetGradeBand} · WIDA L{item.targetWidaLevel}
                      </p>
                      {item.customScaffoldNote && (
                        <p className="mt-1.5 text-xs text-slate-700">{item.customScaffoldNote}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: Observed Student Evidence vs. Practice Indicators */}
      {activeTab === 'evidence' && (
        <div className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
            <strong>Assessment Clarity:</strong> {WIDA_DISCLAIMER} Teachers should review the
            observed student writing artifacts below alongside classroom listening and speaking
            observations.
          </div>

          <div className="grid gap-3 sm:grid-cols-5">
            {Object.entries(state.domainCounts).map(([domain, count]) => (
              <div key={domain} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase text-slate-500">{domain}</p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {count}
                </p>
                <p className="text-xs text-slate-500">practice sessions</p>
              </div>
            ))}
          </div>

          <h3 className="pt-2 font-display text-lg font-semibold text-slate-900">
            Observed Student Artifacts ({state.journalEntries.length})
          </h3>
          {state.journalEntries.length === 0 ? (
            <p className="text-sm text-slate-600">
              Complete any mission in Student Mode to inspect authentic TWR drafts, evidence choices,
              and speaking completion flags here.
            </p>
          ) : (
            <div className="space-y-3">
              {state.journalEntries.map((entry) => (
                <div key={entry.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-900">
                      {entry.missionTitle} ({entry.city})
                    </span>
                    <span className="font-mono">
                      TWR: {entry.twrStrategy} · Speaking: {entry.speakingCompleted ? 'Logged' : 'Pending'}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-slate-800">{entry.writingDraft}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Custom Mission Authoring */}
      {activeTab === 'author' && (
        <form
          onSubmit={handleCreateMission}
          className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-900">
            <PlusCircle className="h-5 w-5 text-emerald-700" />
            Author a Local or Curriculum-Specific Mission
          </h2>
          <p className="text-xs text-slate-600">
            Build a custom mission centered on your school’s neighborhood, a novel study, or an
            upcoming science unit. It publishes immediately to your WorldQuest mission list.
          </p>

          {authorNotice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
              {authorNotice}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="wqt-7" className="block text-xs font-semibold text-slate-700">Mission Title *</label>
              <input
                id="wqt-7"
                required
                type="text"
                value={authorTitle}
                onChange={(e) => setAuthorTitle(e.target.value)}
                placeholder="e.g., Chesapeake Oyster Reef Recovery"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="wqt-8" className="block text-xs font-semibold text-slate-700">City *</label>
              <input
                id="wqt-8"
                required
                type="text"
                value={authorCity}
                onChange={(e) => setAuthorCity(e.target.value)}
                placeholder="Baltimore"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="wqt-9" className="block text-xs font-semibold text-slate-700">Country *</label>
              <input
                id="wqt-9"
                required
                type="text"
                value={authorCountry}
                onChange={(e) => setAuthorCountry(e.target.value)}
                placeholder="United States"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="wqt-10" className="block text-xs font-semibold text-slate-700">Continent</label>
              <select
                id="wqt-10"
                value={authorContinent}
                onChange={(e) => setAuthorContinent(e.target.value as Continent)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                {ALL_CONTINENTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wqt-11" className="block text-xs font-semibold text-slate-700">Grade Band</label>
              <select
                id="wqt-11"
                value={authorBand}
                onChange={(e) => setAuthorBand(e.target.value as GradeBand)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                {(['K-2', '3-5', '6-8', '9-12'] as GradeBand[]).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wqt-12" className="block text-xs font-semibold text-slate-700">WIDA Key Use</label>
              <select
                id="wqt-12"
                value={authorKeyUse}
                onChange={(e) => setAuthorKeyUse(e.target.value as WidaKeyUse)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                {(['Narrate', 'Inform', 'Explain', 'Argue'] as WidaKeyUse[]).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wqt-13" className="block text-xs font-semibold text-slate-700">TWR Strategy</label>
              <select
                id="wqt-13"
                value={authorTwr}
                onChange={(e) => setAuthorTwr(e.target.value as TwrStrategy)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                {(
                  [
                    'Because / But / So',
                    'Sentence Expansion',
                    'Appositives & Combining',
                    'Single-Paragraph Outline',
                  ] as TwrStrategy[]
                ).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-5">
            <div>
              <label htmlFor="wqt-14" className="block text-xs font-semibold text-slate-700">Latitude</label>
              <input
                id="wqt-14"
                type="text"
                value={authorLat}
                onChange={(e) => setAuthorLat(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="wqt-15" className="block text-xs font-semibold text-slate-700">Longitude</label>
              <input
                id="wqt-15"
                type="text"
                value={authorLng}
                onChange={(e) => setAuthorLng(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="wqt-16" className="block text-xs font-semibold text-slate-700">Subject</label>
              <select
                id="wqt-16"
                value={authorSubject}
                onChange={(e) => setAuthorSubject(e.target.value as AcademicSubject)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                {ALL_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wqt-17" className="block text-xs font-semibold text-slate-700">Interest Tag</label>
              <select
                id="wqt-17"
                value={authorInterest}
                onChange={(e) => setAuthorInterest(e.target.value as InterestTag)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                {ALL_INTERESTS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wqt-18" className="block text-xs font-semibold text-slate-700">Guide</label>
              <select
                id="wqt-18"
                value={authorGuide}
                onChange={(e) => setAuthorGuide(e.target.value as GuideId)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              >
                {(Object.keys(WORLDQUEST_GUIDES) as GuideId[]).map((gid) => (
                  <option key={gid} value={gid}>
                    {WORLDQUEST_GUIDES[gid].name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="wqt-19" className="block text-xs font-semibold text-slate-700">Mission Briefing</label>
              <textarea
                id="wqt-19"
                rows={2}
                value={authorBriefing}
                onChange={(e) => setAuthorBriefing(e.target.value)}
                placeholder="Describe the mystery or investigation students will solve..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="wqt-20" className="block text-xs font-semibold text-slate-700">
                Listening Witness Script
              </label>
              <textarea
                id="wqt-20"
                rows={2}
                value={authorAudioScript}
                onChange={(e) => setAuthorAudioScript(e.target.value)}
                placeholder="Write 2–3 sentences spoken by a local specialist..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="wqt-21" className="block text-xs font-semibold text-slate-700">Reading Source Excerpt</label>
              <input
                id="wqt-21"
                type="text"
                value={authorSourceExcerpt}
                onChange={(e) => setAuthorSourceExcerpt(e.target.value)}
                placeholder="Primary evidence or science excerpt..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label htmlFor="wqt-22" className="block text-xs font-semibold text-slate-700">TWR Kernel / Stem</label>
              <input
                id="wqt-22"
                type="text"
                value={authorTwrStem}
                onChange={(e) => setAuthorTwrStem(e.target.value)}
                placeholder="e.g., Oyster reefs filter harbor water"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <p className="block text-xs font-semibold text-slate-700">Key Vocabulary Word & Definition</p>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={authorVocabWord}
                  onChange={(e) => setAuthorVocabWord(e.target.value)}
                  placeholder="Word"
                  aria-label="Key vocabulary word"
                  className="w-1/3 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={authorVocabDef}
                  onChange={(e) => setAuthorVocabDef(e.target.value)}
                  placeholder="Student-friendly definition"
                  aria-label="Student-friendly definition"
                  className="w-2/3 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <PlusCircle className="h-4 w-4" />
            Publish Custom Mission to Catalog
          </button>
        </form>
      )}

      {/* Printable Companion Sheet (visible cleanly on print) */}
      {printMission && (
        <section className="print-clean hidden print:block">
          <h1 className="font-display text-2xl font-bold">
            WorldQuest Companion Sheet — {printMission.title} ({printMission.code})
          </h1>
          <p className="mt-1 text-sm">
            Location: {printMission.city}, {printMission.country} ({printMission.coordinates.lat}°,{' '}
            {printMission.coordinates.lng}°) · Grades {printMission.gradeBand} · WIDA Key Use:{' '}
            {printMission.widaKeyUse} · TWR Strategy: {printMission.twrTask.strategy}
          </p>
          <hr className="my-4" />
          <h2 className="font-bold">1. Mission Briefing</h2>
          <p className="mt-1 text-sm">{printMission.briefing}</p>
          <h2 className="mt-4 font-bold">2. Primary Source Reading</h2>
          <p className="mt-1 text-sm">{printMission.readingSource.excerpt}</p>
          <h2 className="mt-4 font-bold">3. Academic Vocabulary</h2>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {printMission.vocab.map((v) => (
              <li key={v.word}>
                <strong>{v.word}</strong>: {v.definition} (ES: {v.es} / FR: {v.fr})
              </li>
            ))}
          </ul>
          <h2 className="mt-4 font-bold">4. TWR Writing Task ({printMission.twrTask.strategy})</h2>
          <p className="mt-1 text-sm">{printMission.twrTask.prompt}</p>
          <p className="mt-2 text-sm italic">Starter: {printMission.twrTask.stem}</p>
          <div className="mt-6 space-y-6">
            <div className="border-b border-slate-400 pb-4" />
            <div className="border-b border-slate-400 pb-4" />
            <div className="border-b border-slate-400 pb-4" />
          </div>
        </section>
      )}
    </div>
  );
};
