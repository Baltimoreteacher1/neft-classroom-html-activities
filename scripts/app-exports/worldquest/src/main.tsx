import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { setWorldQuestAssetBasePath } from './worldquest/assets';
import './index.css';

// The export serves its artwork as /src/assets/images/<file>. Mounted on the site this
// becomes /access-practice-lab/future-language/worldquest/src/assets/images/<file>.
setWorldQuestAssetBasePath('/access-practice-lab/future-language/worldquest');

// The site's own copy of Plus Jakarta Sans, added here so Vite leaves the address alone.
const font = document.createElement('link');
font.rel = 'stylesheet';
font.href = '/assets/fonts/plus-jakarta-sans-4f1f37.css';
document.head.append(font);

createRoot(document.getElementById('root')!).render(<App />);
