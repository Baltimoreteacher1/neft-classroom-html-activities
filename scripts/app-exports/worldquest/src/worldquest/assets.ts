const DEFAULT_BASE =
  (typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_WORLDQUEST_ASSET_BASE) ||
  '';

let runtimeBase = DEFAULT_BASE;

export function setWorldQuestAssetBasePath(basePath: string) {
  runtimeBase = basePath.replace(/\/+$/, '');
}

export function getWorldQuestAssetBasePath(): string {
  return runtimeBase;
}

export function resolveWorldQuestAsset(relativePath: string): string {
  const clean = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
  return runtimeBase ? `${runtimeBase}${clean}` : clean;
}

function makeAsset(id: string, filename: string, alt: string, aspectRatio: '16:9' | '4:3' | '1:1') {
  const relativePath = `/src/assets/images/${filename}`;
  return {
    id,
    filename,
    relativePath,
    aspectRatio,
    alt,
    get src() {
      return resolveWorldQuestAsset(relativePath);
    },
  };
}

export const WORLDQUEST_ASSETS = {
  heroExpedition: makeAsset(
    'heroExpedition',
    'wq_hero_expedition_1797165092573.jpg',
    'WorldQuest global exploration command headquarters with relief globe, brass compass, field journals, and sunlit coastal windows',
    '16:9'
  ),
  guideMaya: makeAsset(
    'guideMaya',
    'wq_guide_maya_1797165091118.jpg',
    'Illustrated portrait of Captain Maya Solis, Chief Cartographer and Global Expedition Mentor',
    '1:1'
  ),
  guideKenji: makeAsset(
    'guideKenji',
    'wq_guide_kenji_1797165093992.jpg',
    'Illustrated portrait of Dr. Kenji Takahashi, Wildlife Ecologist and Acoustic Linguist',
    '1:1'
  ),
  guideNadia: makeAsset(
    'guideNadia',
    'wq_guide_nadia_1797165095120.jpg',
    'Illustrated portrait of Nadia Okafor, Architectural Historian and Cultural Ambassador',
    '1:1'
  ),
  panoramaLandmarks: makeAsset(
    'panoramaLandmarks',
    'wq_panorama_landmarks_1797165095273.jpg',
    'Panoramic expedition artwork uniting the Amazon River, ancient desert rock carvings, snow-capped Himalayas, and a twilight harbor bridge',
    '16:9'
  ),
  panoramaEcosystems: makeAsset(
    'panoramaEcosystems',
    'wq_panorama_ecosystems_1797165095963.jpg',
    'Panoramic biome artwork uniting Great Barrier Reef coral gardens, East African savanna wildlife, and an Antarctic scientific station under aurora skies',
    '16:9'
  ),
  harborClues: makeAsset(
    'harborClues',
    'museum_harbor_clues_1797162201349.jpg',
    'Illustrated coastal harbor research station with tidepool, weather vane, specimen crates, research vessel, and ferry',
    '4:3'
  ),
  lightAndMotion: makeAsset(
    'lightAndMotion',
    'museum_light_motion_1797162200347.jpg',
    'Oil painting of a coastal harbor at dusk with stone lighthouse, sailboats, pier lanterns, and seabirds',
    '16:9'
  ),
  greenhouseSyntax: makeAsset(
    'greenhouseSyntax',
    'museum_greenhouse_syntax_1797162202076.jpg',
    'Botanical illustration of a sunlit Victorian glass conservatory filled with ferns and citrus trees',
    '4:3'
  ),
  familyTalkTable: makeAsset(
    'familyTalkTable',
    'family_talk_table_1797162207058.jpg',
    'Multigenerational family gathered warmly around a wooden table sharing stories and conversation',
    '4:3'
  ),
} as const;
