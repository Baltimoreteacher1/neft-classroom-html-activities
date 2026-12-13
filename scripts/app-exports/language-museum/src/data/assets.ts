/**
 * Asset registry with configurable base-path resolution so generated artwork
 * loads cleanly whether mounted at root ("/") or under a subpath in
 * https://thelanguagepage.com (GitHub + Cloudflare Pages).
 */

const DEFAULT_BASE =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_LANGUAGE_PAGE_ASSET_BASE) ||
  '';

let runtimeAssetBase = DEFAULT_BASE;

export function setAssetBasePath(basePath: string) {
  runtimeAssetBase = basePath.replace(/\/+$/, '');
}

export function getAssetBasePath(): string {
  return runtimeAssetBase;
}

export function resolveAssetUrl(relativePath: string): string {
  const normalized = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  if (!runtimeAssetBase) return normalized;
  return `${runtimeAssetBase}${normalized}`;
}

export interface SiteAssetEntry {
  id: string;
  filename: string;
  relativePath: string;
  get src(): string;
  alt: string;
  caption: string;
  aspectRatio: '16:9' | '4:3';
  usedIn: readonly string[];
}

function defineAsset(config: Omit<SiteAssetEntry, 'src'>): SiteAssetEntry {
  return {
    ...config,
    get src() {
      return resolveAssetUrl(config.relativePath);
    },
  };
}

export const SITE_ASSETS = {
  heroAtelier: defineAsset({
    id: 'heroAtelier',
    filename: 'hero_language_atelier_1797162205577.jpg',
    relativePath: '/src/assets/images/hero_language_atelier_1797162205577.jpg',
    alt: 'Sunlit modern language museum and learning atelier with ash wood tables, botanical notebooks, and a glass conservatory atrium beyond',
    caption: 'The Language Atelier — Reading, Writing, and Multilingual Discovery',
    aspectRatio: '16:9',
    usedIn: ['OverviewHome'],
  }),
  lightAndMotion: defineAsset({
    id: 'lightAndMotion',
    filename: 'museum_light_motion_1797162200347.jpg',
    relativePath: '/src/assets/images/museum_light_motion_1797162200347.jpg',
    alt: 'Luminist oil painting of a coastal harbor at golden dusk with a stone lighthouse beam, sailboats, pier lanterns, and ascending seabirds',
    caption: 'Light and Motion at Dusk — Interactive Museum Flashlight Tour',
    aspectRatio: '16:9',
    usedIn: ['LanguageMuseum (FlashlightGalleryLab)', 'OverviewHome'],
  }),
  harborClues: defineAsset({
    id: 'harborClues',
    filename: 'museum_harbor_clues_1797162201349.jpg',
    relativePath: '/src/assets/images/museum_harbor_clues_1797162201349.jpg',
    alt: 'Watercolor and ink illustration of a coastal harbor research station with numbered crates, weather vane, tidepool starfish, research vessel, and ferry',
    caption: 'Harbor Research Station — Visual & Textual Evidence Lab',
    aspectRatio: '4:3',
    usedIn: ['LanguageMuseum (HarborCluesLab)', 'OverviewHome'],
  }),
  greenhouseSyntax: defineAsset({
    id: 'greenhouseSyntax',
    filename: 'museum_greenhouse_syntax_1797162202076.jpg',
    relativePath: '/src/assets/images/museum_greenhouse_syntax_1797162202076.jpg',
    alt: 'Editorial botanical illustration of a glass conservatory greenhouse with vaulted iron arches, citrus trees, ferns, terracotta pots, and watering can',
    caption: 'The Syntax Conservatory — Clause & Sentence Architecture',
    aspectRatio: '4:3',
    usedIn: ['LanguageMuseum (GreenhouseSyntaxLab)', 'OverviewHome'],
  }),
  familyTalkTable: defineAsset({
    id: 'familyTalkTable',
    filename: 'family_talk_table_1797162207058.jpg',
    relativePath: '/src/assets/images/family_talk_table_1797162207058.jpg',
    alt: 'Multigenerational family gathered around a wooden dining table sharing dinner, conversation, and an open storybook in warm afternoon light',
    caption: 'The Family Talk Table — Two Minutes of Home-Language Power',
    aspectRatio: '4:3',
    usedIn: ['FamilyCorner', 'OverviewHome'],
  }),
} as const;
