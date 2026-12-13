import { useState, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { setAssetBasePath } from '../data/assets';
import type { GradeBand } from '../data/museumAndTwrData';
import { useLearningStore, type LearningStoreState } from '../hooks/useLearningStore';
import type { LearningStorageAdapter } from './storageAdapter';
import { OverviewHome, type AppSection } from '../components/OverviewHome';
import { LanguageMuseum, type MuseumLabId } from '../components/LanguageMuseum';
import { TwrStudio } from '../components/TwrStudio';
import { TeacherBridge } from '../components/TeacherBridge';
import { FamilyCorner } from '../components/FamilyCorner';
import { ProgressDrawer } from '../components/ProgressDrawer';

export interface LanguagePageEmbedProps {
  /** Which upgraded studio to render inside your existing page layout (no standalone header/footer). */
  module: AppSection;
  /** Optional initial Language Museum exhibit when module="museum". */
  initialLab?: MuseumLabId;
  /** Initial or controlled grade band. */
  gradeBand?: GradeBand;
  /** Callback fired when the learner switches grade bands inside the module. */
  onGradeBandChange?: (band: GradeBand) => void;
  /** Optional base path prefix for generated images (e.g., "/language-page-upgrade"). */
  assetBasePath?: string;
  /** Custom storage adapter to connect directly to thelanguagepage.com's existing save/resume system. */
  storageAdapter?: LearningStorageAdapter;
  /** Custom localStorage key when using the default localStorage adapter. */
  storageKey?: string;
  /** Optional initial state snapshot to hydrate from an external save/resume payload. */
  initialState?: Partial<LearningStoreState>;
  /** Fires whenever progress, TWR drafts, lesson kits, or family stories change. */
  onStateChange?: (state: LearningStoreState) => void;
  /**
   * Optional router bridge: called when a user clicks an internal cross-studio link
   * (such as from OverviewHome or ProgressDrawer). Return false or omit to keep internal state navigation.
   */
  onNavigateExternal?: (target: AppSection, lab?: MuseumLabId) => void;
  /** Optional controlled portfolio drawer visibility (for binding to a button in your existing site header). */
  portfolioOpen?: boolean;
  onPortfolioClose?: () => void;
}

/**
 * Zero-chrome embeddable host for integrating any Language Page studio directly
 * into an existing Vite/React route or static HTML page without standalone
 * header/footer navigation.
 */
export function LanguagePageEmbed({
  module,
  initialLab = 'flashlight',
  gradeBand: controlledBand,
  onGradeBandChange,
  assetBasePath,
  storageAdapter,
  storageKey,
  initialState,
  onStateChange,
  onNavigateExternal,
  portfolioOpen = false,
  onPortfolioClose,
}: LanguagePageEmbedProps) {
  const [activeModule, setActiveModule] = useState<AppSection>(module);
  const [activeLab, setActiveLab] = useState<MuseumLabId>(initialLab);
  const [internalBand, setInternalBand] = useState<GradeBand>(controlledBand ?? '4–5');

  useEffect(() => {
    setActiveModule(module);
  }, [module]);

  useEffect(() => {
    setActiveLab(initialLab);
  }, [initialLab]);

  useEffect(() => {
    if (controlledBand) setInternalBand(controlledBand);
  }, [controlledBand]);

  useEffect(() => {
    if (typeof assetBasePath === 'string') {
      setAssetBasePath(assetBasePath);
    }
  }, [assetBasePath]);

  const effectiveBand = controlledBand ?? internalBand;

  const handleBandChange = (band: GradeBand) => {
    setInternalBand(band);
    onGradeBandChange?.(band);
  };

  const handleNavigate = (target: AppSection, lab?: MuseumLabId) => {
    if (onNavigateExternal) {
      onNavigateExternal(target, lab);
      return;
    }
    setActiveModule(target);
    if (lab) setActiveLab(lab);
  };

  const store = useLearningStore({
    adapter: storageAdapter,
    storageKey,
    initialState,
    onStateChange,
  });

  return (
    <div className="tlp-embed-root bg-[#F8FAFC] text-[#0F172A]">
      {activeModule === 'overview' && (
        <OverviewHome
          gradeBand={effectiveBand}
          onGradeBandChange={handleBandChange}
          onNavigate={handleNavigate}
        />
      )}

      {activeModule === 'museum' && (
        <LanguageMuseum
          initialLab={activeLab}
          gradeBand={effectiveBand}
          onGradeBandChange={handleBandChange}
          storeState={store.state}
          onRecordHotspot={store.recordHotspot}
          onRecordHarborClue={store.recordHarborClue}
          onRecordGrownSentence={store.recordGrownSentence}
          onRecordListening={store.recordListening}
          onRecordBuiltWord={store.recordBuiltWord}
        />
      )}

      {activeModule === 'twr' && (
        <TwrStudio
          savedWorks={store.state.twrWorks}
          onSaveWork={store.saveTwrWork}
          onDeleteWork={store.deleteTwrWork}
        />
      )}

      {activeModule === 'teacher' && (
        <TeacherBridge
          gradeBand={effectiveBand}
          onGradeBandChange={handleBandChange}
          savedKits={store.state.savedLessonKits}
          onSaveKit={store.saveLessonKit}
          onDeleteKit={store.deleteLessonKit}
        />
      )}

      {activeModule === 'family' && (
        <FamilyCorner
          stories={store.state.languageStories}
          talkTableSessions={store.state.talkTableSessions}
          onSaveStory={store.saveLanguageStory}
          onCompleteTalkSession={store.incrementTalkTable}
        />
      )}

      <ProgressDrawer
        isOpen={portfolioOpen}
        onClose={() => onPortfolioClose?.()}
        state={store.state}
        onNavigate={handleNavigate}
        onReset={store.resetProgress}
      />
    </div>
  );
}

export interface MountedModuleHandle {
  update: (nextProps: Partial<LanguagePageEmbedProps>) => void;
  unmount: () => void;
}

/**
 * Vanilla JS / Static HTML mount helper for multi-page HTML architectures
 * (such as Baltimoreteacher1/neft-classroom-html-activities).
 *
 * Example in any existing HTML page:
 *   import { mountLanguagePageModule } from './language-page/integration';
 *   const handle = mountLanguagePageModule('#museum-root', {
 *     module: 'museum',
 *     initialLab: 'flashlight',
 *     gradeBand: '4–5',
 *     onNavigateExternal: (section) => { window.location.href = `/${section}.html`; }
 *   });
 */
export function mountLanguagePageModule(
  target: HTMLElement | string,
  props: LanguagePageEmbedProps
): MountedModuleHandle {
  const container =
    typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;

  if (!container) {
    throw new Error(`[TheLanguagePage] Mount target not found: ${String(target)}`);
  }

  let currentProps: LanguagePageEmbedProps = { ...props };
  const root: Root = createRoot(container);
  root.render(<LanguagePageEmbed {...currentProps} />);

  return {
    update(nextProps) {
      currentProps = { ...currentProps, ...nextProps };
      root.render(<LanguagePageEmbed {...currentProps} />);
    },
    unmount() {
      root.unmount();
    },
  };
}
