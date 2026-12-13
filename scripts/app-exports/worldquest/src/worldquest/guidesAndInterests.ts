import type { GuideCharacter, GuideId, InterestTag, Continent, AcademicSubject } from './types';

export const WORLDQUEST_GUIDES: Record<GuideId, GuideCharacter> = {
  maya: {
    id: 'maya',
    name: 'Captain Maya Solis',
    role: 'Chief Cartographer & Expedition Lead',
    specialty: 'World Geography, Navigation, Mysteries & Scale Math',
    languages: ['English', 'Español', 'Português'],
    portraitAsset: 'guideMaya',
    catchphrase: 'Every map hides a story—and every story starts with a sharp question.',
    bio: 'Born near the Panama Canal, Maya charts shipping lanes, mountain passes, and historical trade routes while mentoring young investigators in spatial reasoning.',
  },
  kenji: {
    id: 'kenji',
    name: 'Dr. Kenji Takahashi',
    role: 'Environmental Scientist & Acoustic Linguist',
    specialty: 'Ecosystems, Wildlife, Climate, Space & Field Audio',
    languages: ['English', '日本語', 'Français'],
    portraitAsset: 'guideKenji',
    catchphrase: 'Listen closely to a habitat and you will hear evidence before you even see it.',
    bio: 'A field ecologist who records reef acoustics, bird migrations, and polar weather telemetry across six continents.',
  },
  nadia: {
    id: 'nadia',
    name: 'Nadia Okafor',
    role: 'Architectural Historian & Cultural Ambassador',
    specialty: 'Architecture, History, Arts, Food Markets & Global Civic Policy',
    languages: ['English', 'Igbo', 'Français', 'العربية'],
    portraitAsset: 'guideNadia',
    catchphrase: 'Buildings, markets, and proverbs preserve how communities solve problems together.',
    bio: 'A museum curator and investigative journalist helping explorers compare primary sources and interview local experts respectfully.',
  },
};

export const ALL_INTERESTS: InterestTag[] = [
  'Sports & Soccer',
  'Animals & Wildlife',
  'Space & Astronomy',
  'Food & Cooking',
  'History & Archaeology',
  'Art & Music',
  'Technology & Engineering',
  'Nature & Environmental Science',
  'Transportation',
  'Architecture',
  'Mysteries & Detective Stories',
  'Global Cultures',
  'Mathematics & Puzzles',
  'Entrepreneurship & Economics',
];

export const ALL_CONTINENTS: Continent[] = [
  'North America',
  'South America',
  'Europe',
  'Africa',
  'Asia',
  'Oceania',
  'Antarctica',
];

export const ALL_SUBJECTS: AcademicSubject[] = [
  'Science',
  'Mathematics',
  'Social Studies',
  'ELA',
];

export const AVATAR_COLORS = [
  { id: 'cerulean', label: 'Ocean Cerulean', hex: '#0369A1' },
  { id: 'viridian', label: 'Rainforest Viridian', hex: '#047857' },
  { id: 'ochre', label: 'Savanna Ochre', hex: '#B45309' },
  { id: 'indigo', label: 'Polar Indigo', hex: '#3730A3' },
  { id: 'crimson', label: 'Atlas Crimson', hex: '#9F1239' },
];
