/**
 * Portable public API for integrating upgraded modules into https://thelanguagepage.com
 * (GitHub: Baltimoreteacher1/neft-classroom-html-activities).
 *
 * Import individual studios directly or mount them chrome-free using
 * <LanguagePageEmbed /> or mountLanguagePageModule().
 */

// Chrome-free embed hosts (recommended for existing site navigation)
export {
  LanguagePageEmbed,
  mountLanguagePageModule,
  type LanguagePageEmbedProps,
  type MountedModuleHandle,
} from './LanguagePageEmbed';

// Individual studio components (no standalone header or footer)
export { LanguageMuseum, type MuseumLabId } from '../components/LanguageMuseum';
export { TwrStudio } from '../components/TwrStudio';
export { TeacherBridge } from '../components/TeacherBridge';
export { FamilyCorner } from '../components/FamilyCorner';
export { OverviewHome, type AppSection } from '../components/OverviewHome';
export { ProgressDrawer } from '../components/ProgressDrawer';
export { ResilientImage } from '../components/ResilientImage';

// Persistence & Save/Resume Adapters
export {
  useLearningStore,
  DEFAULT_LEARNING_STATE,
  type LearningStoreState,
  type SavedTwrWork,
  type SavedLessonKit,
  type SavedLanguageStory,
  type UseLearningStoreOptions,
} from '../hooks/useLearningStore';

export {
  createLocalStorageAdapter,
  createMemoryStorageAdapter,
  serializePortfolioState,
  deserializePortfolioState,
  DEFAULT_STORAGE_KEY,
  type LearningStorageAdapter,
} from './storageAdapter';

// Asset Registry & Base-Path Configuration
export {
  SITE_ASSETS,
  setAssetBasePath,
  getAssetBasePath,
  resolveAssetUrl,
  type SiteAssetEntry,
} from '../data/assets';

// Curriculum & Multilingual Datasets
export * from '../data/museumAndTwrData';
export * from '../data/teacherAndFamilyData';
