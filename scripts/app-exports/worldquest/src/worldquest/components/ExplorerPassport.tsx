import React, { useState } from 'react';
import { Award, BookMarked, Download, Globe2, RotateCcw, Shield, SlidersHorizontal, Stamp } from 'lucide-react';
import { ALL_INTERESTS, AVATAR_COLORS, WORLDQUEST_GUIDES } from '../guidesAndInterests';
import {
  GRADE_BAND_PROFILES,
  WIDA_DISCLAIMER,
  WIDA_LEVEL_PROFILES,
  getEffectiveWidaLevel,
} from '../widaEngine';
import type {
  ExplorerProfile,
  GradeBand,
  GuideId,
  InterestTag,
  WidaLevel,
  WorldQuestStoreState,
} from '../types';

interface ExplorerPassportProps {
  state: WorldQuestStoreState;
  totalMissionsCount: number;
  onUpdateProfile: (patch: Partial<ExplorerProfile>) => void;
  onResetProgress: () => void;
}

export const ExplorerPassport: React.FC<ExplorerPassportProps> = ({
  state,
  totalMissionsCount,
  onUpdateProfile,
  onResetProgress,
}) => {
  const [editingProfile, setEditingProfile] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const { profile, collectedStamps, collectedEvidence, unlockedBadges, journalEntries, domainCounts } = state;
  const guide = WORLDQUEST_GUIDES[profile.favoriteGuide];
  const { effectiveLevel, fadedBy } = getEffectiveWidaLevel(
    profile.widaLevel,
    state.completedMissionIds.length,
    profile.autoFadeScaffolds
  );

  const maxDomain = Math.max(
    1,
    domainCounts.listening,
    domainCounts.speaking,
    domainCounts.reading,
    domainCounts.writing,
    domainCounts.geography
  );

  const exportJournalJson = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        codename: profile.codename,
        gradeBand: profile.gradeBand,
        stamps: collectedStamps,
        badges: unlockedBadges,
        evidence: collectedEvidence,
        journalEntries,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `worldquest-passport-${profile.codename.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleInterest = (tag: InterestTag) => {
    const next = profile.interests.includes(tag)
      ? profile.interests.length > 1
        ? profile.interests.filter((t) => t !== tag)
        : profile.interests
      : [...profile.interests, tag];
    onUpdateProfile({ interests: next });
  };

  return (
    <div className="space-y-6">
      {/* Passport Identity Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-xs"
              style={{ backgroundColor: profile.avatarColor }}
              aria-hidden="true"
            >
              <Globe2 className="h-8 w-8" />
            </div>
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-700">
                Global Explorer Passport · Grades {profile.gradeBand}
              </p>
              <h1 className="mt-0.5 font-display text-2xl font-semibold text-slate-900">
                {profile.codename}
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                {GRADE_BAND_PROFILES[profile.gradeBand].name} · Guide: {guide.name} · Active Scaffold: WIDA Level{' '}
                {effectiveLevel}
                {fadedBy > 0 ? ` (auto-faded +${fadedBy})` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditingProfile((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {editingProfile ? 'Close Settings' : 'Customize Explorer'}
            </button>
            <button
              type="button"
              onClick={exportJournalJson}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export Journal JSON
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Missions Completed</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {state.completedMissionIds.length}
              <span className="text-sm font-normal text-slate-400"> / {totalMissionsCount}</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Passport Stamps</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {collectedStamps.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Evidence Collected</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {collectedEvidence.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Badges Unlocked</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {unlockedBadges.length}
            </p>
          </div>
        </div>

        {/* Inline Profile Customization Drawer */}
        {editingProfile && (
          <div className="mt-6 space-y-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Codename</label>
                <input
                  type="text"
                  maxLength={32}
                  value={profile.codename}
                  onChange={(e) => onUpdateProfile({ codename: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Grade Band</label>
                <select
                  value={profile.gradeBand}
                  onChange={(e) => onUpdateProfile({ gradeBand: e.target.value as GradeBand })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {(Object.keys(GRADE_BAND_PROFILES) as GradeBand[]).map((b) => (
                    <option key={b} value={b}>
                      Grades {b} — {GRADE_BAND_PROFILES[b].name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Base WIDA Scaffold Level
                </label>
                <select
                  value={profile.widaLevel}
                  onChange={(e) => onUpdateProfile({ widaLevel: Number(e.target.value) as WidaLevel })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                >
                  {([1, 2, 3, 4, 5, 6] as WidaLevel[]).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {WIDA_LEVEL_PROFILES[lvl].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">Badge Color:</span>
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label}
                    onClick={() => onUpdateProfile({ avatarColor: c.hex })}
                    className={`h-6 w-6 rounded-full border-2 ${
                      profile.avatarColor === c.hex ? 'border-slate-900 scale-110' : 'border-white'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700">Primary Guide:</span>
                {(Object.keys(WORLDQUEST_GUIDES) as GuideId[]).map((gid) => (
                  <button
                    key={gid}
                    type="button"
                    onClick={() => onUpdateProfile({ favoriteGuide: gid })}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                      profile.favoriteGuide === gid
                        ? 'bg-sky-700 text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    {WORLDQUEST_GUIDES[gid].name.split(' ')[0]}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={profile.autoFadeScaffolds}
                  onChange={(e) => onUpdateProfile({ autoFadeScaffolds: e.target.checked })}
                  className="h-4 w-4 accent-sky-700"
                />
                Gradually fade WIDA scaffolds every 3 completed missions
              </label>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700">Personal Interests</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ALL_INTERESTS.map((tag) => {
                  const active = profile.interests.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleInterest(tag)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                        active
                          ? 'bg-sky-700 text-white'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Skill Mastery Map & Stamps */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            5-Domain Practice Growth
          </h2>
          <p className="mt-1 text-xs text-slate-500">{WIDA_DISCLAIMER}</p>

          <div className="mt-4 space-y-3">
            {[
              { label: 'Listening Clues', count: domainCounts.listening, color: 'bg-sky-600' },
              { label: 'Speaking Reports', count: domainCounts.speaking, color: 'bg-emerald-600' },
              { label: 'Reading Sources', count: domainCounts.reading, color: 'bg-indigo-600' },
              { label: 'TWR Writing Drafts', count: domainCounts.writing, color: 'bg-amber-600' },
              { label: 'Geospatial & Math', count: domainCounts.geography, color: 'bg-rose-600' },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-xs font-medium text-slate-700">
                  <span>{item.label}</span>
                  <span className="font-mono tabular-nums">{item.count} logged</span>
                </div>
                <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${Math.min(100, (item.count / Math.max(maxDomain, 5)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-900">
            <Stamp className="h-5 w-5 text-amber-700" />
            Passport Stamps & Badges
          </h2>

          <div className="mt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Stamps Collected ({collectedStamps.length})
            </p>
            {collectedStamps.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                Complete your first WorldQuest mission to ink your first international passport stamp.
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {collectedStamps.map((code) => (
                  <span
                    key={code}
                    className="rounded-lg border-2 border-dashed border-sky-700/60 bg-sky-50 px-3 py-1 font-mono text-xs font-bold text-sky-900"
                  >
                    {code}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Explorer Badges ({unlockedBadges.length})
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {unlockedBadges.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950"
                >
                  <Award className="h-3.5 w-3.5 text-amber-700" />
                  {badge}
                </span>
              ))}
            </div>
          </div>

          {collectedEvidence.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Field Evidence Vault ({collectedEvidence.length})
              </p>
              <ul className="mt-2 space-y-1 text-xs text-slate-700">
                {collectedEvidence.map((ev) => (
                  <li key={ev} className="flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5 text-emerald-700" />
                    {ev}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* Exploration Journal Archive */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-slate-900">
            <BookMarked className="h-5 w-5 text-sky-700" />
            Personal Exploration Journal ({journalEntries.length})
          </h2>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Local Progress
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-rose-700">Clear all local stamps & drafts?</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-md bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {journalEntries.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            Your saved field notes, branching decisions, and TWR writing drafts appear here automatically
            as you finish missions.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {journalEntries.map((entry) => (
              <article
                key={entry.id}
                className="rounded-xl border border-slate-200 bg-stone-50 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-sky-800">
                    {entry.city}, {entry.country} · {entry.twrStrategy}
                  </span>
                  <span>{new Date(entry.completedAt).toLocaleDateString()}</span>
                </div>
                <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                  {entry.missionTitle}
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                  {entry.writingDraft}
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  <strong>Decision:</strong> {entry.decisionChosen} ·{' '}
                  <strong>Evidence:</strong> {entry.evidenceCollected}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
