import React from 'react';
import { CheckCircle2, Globe, HeartHandshake, Printer } from 'lucide-react';
import { WORLDQUEST_ASSETS } from '../assets';
import { HOME_LANGUAGES } from '../widaEngine';
import type { HomeLanguage, WorldQuestMission, WorldQuestStoreState } from '../types';

interface FamilyModeProps {
  missions: WorldQuestMission[];
  state: WorldQuestStoreState;
  onChangeLanguage: (lang: HomeLanguage) => void;
  onCompleteFamilyAdventure: () => void;
}

const FAMILY_COPY: Record<
  HomeLanguage,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    progressHeading: string;
    sparkHeading: string;
    completeBtn: string;
    printBtn: string;
    noLoginNote: string;
  }
> = {
  en: {
    eyebrow: 'Multilingual Family Exploration Corner',
    title: 'Explore the World Together at Home',
    subtitle:
      'Every WorldQuest adventure includes a 5-minute family conversation or hands-on activity you can enjoy in your home language—no login or subscription needed.',
    progressHeading: 'Family Explorer Snapshot',
    sparkHeading: 'Mission-Linked Home Conversations',
    completeBtn: 'Log a Family Adventure Together',
    printBtn: 'Print Family Adventure Card',
    noLoginNote: '100% free & private — saved only on this device.',
  },
  es: {
    eyebrow: 'Rincón Familiar Multilingüe',
    title: 'Exploren el Mundo Juntos en Casa',
    subtitle:
      'Cada aventura de WorldQuest incluye una conversación o actividad familiar de 5 minutos en su idioma del hogar, sin necesidad de cuenta ni suscripción.',
    progressHeading: 'Resumen Familiar de Exploración',
    sparkHeading: 'Conversaciones Conectadas con las Misiones',
    completeBtn: 'Registrar Aventura Familiar',
    printBtn: 'Imprimir Tarjeta Familiar',
    noLoginNote: '100% gratuito y privado — guardado solo en este dispositivo.',
  },
  fr: {
    eyebrow: 'Espace Famille Multilingue',
    title: 'Explorez le Monde Ensemble à la Maison',
    subtitle:
      'Chaque mission WorldQuest propose une conversation ou une activité familiale de 5 minutes dans votre langue familiale, sans compte ni abonnement.',
    progressHeading: 'Bilan des Explorations en Famille',
    sparkHeading: 'Idées de Discussions Liées aux Missions',
    completeBtn: 'Valider une Aventure Familiale',
    printBtn: 'Imprimer la Carte Familiale',
    noLoginNote: '100 % gratuit et privé — enregistré uniquement sur cet appareil.',
  },
  ht: {
    eyebrow: 'Kwen Eksplorasyon Fanmi Miltileng',
    title: 'Eksplore Mond lan Ansanm Lakay Ou',
    subtitle:
      'Chak misyon WorldQuest gen yon konvèsasyon oswa aktivite 5 minit fanmi ka fè nan lang lakay yo—san bezwen kont oswa abònman.',
    progressHeading: 'Rezime Eksplorasyon Fanmi',
    sparkHeading: 'Konvèsasyon Lakay ki Konekte ak Misyon yo',
    completeBtn: 'Anrejistre yon Avanti Fanmi',
    printBtn: 'Enprime Kat Fanmi an',
    noLoginNote: '100% gratis epi prive — sove sèlman sou aparèy sa a.',
  },
  ar: {
    eyebrow: 'ركن الاستكشاف العائلي متعدد اللغات',
    title: 'استكشفوا العالم معاً في المنزل',
    subtitle:
      'تتضمن كل مغامرة في WorldQuest نشاطاً عائلياً أو حواراً مدته 5 دقائق بلغتكم الأم دون الحاجة إلى تسجيل دخول أو اشتراك.',
    progressHeading: 'ملخص رحلات العائلة',
    sparkHeading: 'أفكار حوار منزلية مرتبطة بالمهام',
    completeBtn: 'تسجيل مغامرة عائلية مكتملة',
    printBtn: 'طباعة بطاقة العائلة',
    noLoginNote: 'مجاني وخاص بالكامل — يُحفظ على هذا الجهاز فقط.',
  },
};

export const FamilyMode: React.FC<FamilyModeProps> = ({
  missions,
  state,
  onChangeLanguage,
  onCompleteFamilyAdventure,
}) => {
  const lang = state.profile.homeLanguage;
  const langMeta = HOME_LANGUAGES.find((l) => l.code === lang) ?? HOME_LANGUAGES[0];
  const copy = FAMILY_COPY[lang];

  // Prioritize completed missions first, then sample diverse continents
  const completedSet = new Set(state.completedMissionIds);
  const featuredMissions = [
    ...missions.filter((m) => completedSet.has(m.id)),
    ...missions.filter((m) => !completedSet.has(m.id)),
  ].slice(0, 8);

  return (
    <div dir={langMeta.dir} className="space-y-6">
      {/* Header Hero */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="p-6 lg:col-span-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-emerald-700">
              {copy.eyebrow}
            </p>
            <h1 className="mt-2 font-display text-2xl font-semibold text-slate-900 sm:text-3xl">
              {copy.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{copy.subtitle}</p>

            {/* 5-Language Switcher */}
            <div className="no-print mt-5 flex flex-wrap gap-2" role="group" aria-label="Home language selector">
              {HOME_LANGUAGES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onChangeLanguage(item.code)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    lang === item.code
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  {item.native}
                </button>
              ))}
            </div>

            <div className="no-print mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onCompleteFamilyAdventure}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <HeartHandshake className="h-4 w-4" />
                {copy.completeBtn}
              </button>
              <button
                type="button"
                onClick={() => typeof window !== 'undefined' && window.print()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                {copy.printBtn}
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-500">{copy.noLoginNote}</p>
          </div>

          <div className="relative min-h-[220px] lg:col-span-2">
            <img
              src={WORLDQUEST_ASSETS.familyTalkTable.src}
              alt={WORLDQUEST_ASSETS.familyTalkTable.alt}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Family Progress Snapshot */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          {copy.progressHeading}
        </h2>
        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className="rounded-xl bg-stone-50 p-3.5 border border-slate-200">
            <p className="text-xs text-slate-500">Explorer Stamps</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {state.collectedStamps.length}
            </p>
          </div>
          <div className="rounded-xl bg-stone-50 p-3.5 border border-slate-200">
            <p className="text-xs text-slate-500">Family Adventures Logged</p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {state.familyMissionsCompleted}
            </p>
          </div>
          <div className="rounded-xl bg-stone-50 p-3.5 border border-slate-200">
            <p className="text-xs text-slate-500">Journal Stories</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {state.journalEntries.length}
            </p>
          </div>
        </div>
      </section>

      {/* Mission-Linked Home Sparks */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-slate-900">{copy.sparkHeading}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {featuredMissions.map((mission) => (
            <article
              key={mission.id}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-mono font-semibold text-sky-800">
                  {mission.city}, {mission.country} · Grades {mission.gradeBand}
                </span>
                {completedSet.has(mission.id) && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Visited
                  </span>
                )}
              </div>
              <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                {mission.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">
                {mission.familyExtension[lang] || mission.familyExtension.en}
              </p>
              <p className="mt-3 text-xs text-slate-500">
                Key words: {mission.vocab.map((v) => v.word).join(' · ')}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
