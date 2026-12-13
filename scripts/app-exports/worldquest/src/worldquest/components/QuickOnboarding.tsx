import React, { useState } from 'react';
import { ArrowRight, Check, Compass, Globe2, Sparkles } from 'lucide-react';
import { WORLDQUEST_ASSETS } from '../assets';
import { ALL_INTERESTS, AVATAR_COLORS, WORLDQUEST_GUIDES } from '../guidesAndInterests';
import { GRADE_BAND_PROFILES, HOME_LANGUAGES, WIDA_LEVEL_PROFILES } from '../widaEngine';
import type {
  ExplorerProfile,
  GradeBand,
  GuideId,
  HomeLanguage,
  InterestTag,
  WidaLevel,
} from '../types';

interface QuickOnboardingProps {
  profile: ExplorerProfile;
  onComplete: (patch: Partial<ExplorerProfile>) => void;
  onSkip: () => void;
}

export const QuickOnboarding: React.FC<QuickOnboardingProps> = ({
  profile,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [codename, setCodename] = useState(profile.codename);
  const [avatarColor, setAvatarColor] = useState(profile.avatarColor);
  const [gradeBand, setGradeBand] = useState<GradeBand>(profile.gradeBand);
  const [interests, setInterests] = useState<InterestTag[]>(profile.interests);
  const [favoriteGuide, setFavoriteGuide] = useState<GuideId>(profile.favoriteGuide);
  const [widaLevel, setWidaLevel] = useState<WidaLevel>(profile.widaLevel);
  const [homeLanguage, setHomeLanguage] = useState<HomeLanguage>(profile.homeLanguage);

  const toggleInterest = (tag: InterestTag) => {
    setInterests((prev) =>
      prev.includes(tag)
        ? prev.length > 1
          ? prev.filter((item) => item !== tag)
          : prev
        : [...prev, tag]
    );
  };

  const handleFinish = () => {
    onComplete({
      codename: codename.trim() || 'Atlas Explorer',
      avatarColor,
      gradeBand,
      interests,
      favoriteGuide,
      widaLevel,
      homeLanguage,
      lightweightMapMode: GRADE_BAND_PROFILES[gradeBand].defaultLightweightMap,
      onboardingComplete: true,
    });
  };

  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-md sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-700">
            Quick Start · Step {step} of 3
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900">
            {step === 1 && 'Choose your Explorer Grade Band'}
            {step === 2 && 'Pick your Interests & Expedition Guide'}
            {step === 3 && 'Set Language Scaffolds & Launch'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onSkip}
          className="text-xs font-semibold text-slate-500 underline underline-offset-4 hover:text-slate-800"
        >
          Jump straight into Explorer
        </button>
      </div>

      {/* Step 1: Codename + Grade Band */}
      {step === 1 && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wq-codename"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Explorer Codename (No real last names needed)
              </label>
              <input
                id="wq-codename"
                type="text"
                maxLength={32}
                value={codename}
                onChange={(e) => setCodename(e.target.value)}
                placeholder="e.g., Horizon Navigator"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Passport Badge Color
              </span>
              <div className="mt-2 flex items-center gap-2.5">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    aria-label={color.label}
                    onClick={() => setAvatarColor(color.hex)}
                    className={`h-8 w-8 rounded-full border-2 transition ${
                      avatarColor === color.hex
                        ? 'scale-110 border-slate-900'
                        : 'border-white shadow-xs'
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {(Object.keys(GRADE_BAND_PROFILES) as GradeBand[]).map((band) => {
              const info = GRADE_BAND_PROFILES[band];
              const active = gradeBand === band;
              return (
                <button
                  key={band}
                  type="button"
                  onClick={() => setGradeBand(band)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? 'border-sky-700 bg-sky-50/70 ring-1 ring-sky-700'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold uppercase text-sky-800">
                      Grades {band}
                    </span>
                    {active && <Check className="h-4 w-4 text-sky-700" />}
                  </div>
                  <p className="mt-1 font-display text-base font-semibold text-slate-900">
                    {info.name}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{info.tagline}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 2: Interests + Guide */}
      {step === 2 && (
        <div className="mt-6 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Select what excites you (we tailor missions to your passions)
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {ALL_INTERESTS.map((tag) => {
                const selected = interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-sky-700 bg-sky-700 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Choose your Primary Expedition Guide
            </p>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-3">
              {(Object.keys(WORLDQUEST_GUIDES) as GuideId[]).map((gid) => {
                const guide = WORLDQUEST_GUIDES[gid];
                const active = favoriteGuide === gid;
                const portrait = WORLDQUEST_ASSETS[guide.portraitAsset];
                return (
                  <button
                    key={gid}
                    type="button"
                    onClick={() => setFavoriteGuide(gid)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-sky-700 bg-sky-50/70 ring-1 ring-sky-700'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <img
                      src={portrait.src}
                      alt={portrait.alt}
                      className="h-24 w-full rounded-lg object-cover object-top"
                    />
                    <p className="mt-2 font-display text-sm font-semibold text-slate-900">
                      {guide.name}
                    </p>
                    <p className="text-[11px] text-slate-600">{guide.role}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Step 3: WIDA Level & Home Language */}
      {step === 3 && (
        <div className="mt-6 space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              English Language Development Scaffold Level (WIDA-Aligned · Auto-Fades Over Time)
            </p>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
              {([1, 2, 3, 4, 5, 6] as WidaLevel[]).map((lvl) => {
                const prof = WIDA_LEVEL_PROFILES[lvl];
                const active = widaLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setWidaLevel(lvl)}
                    className={`rounded-lg border p-3 text-left transition ${
                      active
                        ? 'border-sky-700 bg-sky-50 ring-1 ring-sky-700'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900">{prof.label}</p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-600">
                      {prof.independenceNote}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Optional Home Language Glossary & Family Corner Language
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {HOME_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setHomeLanguage(lang.code)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    homeLanguage === lang.code
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {lang.native} ({lang.label})
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Footer Actions */}
      <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-4">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back
          </button>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <Compass className="h-4 w-4 text-sky-700" />
            Ready to play in 3 clicks
          </span>
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Continue
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-800"
          >
            <Globe2 className="h-4 w-4" />
            Launch WorldQuest
            <Sparkles className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};
