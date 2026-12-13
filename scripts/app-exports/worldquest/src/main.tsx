import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { setWorldQuestAssetBasePath } from './worldquest/assets';
import './index.css';

// The export serves its artwork as /src/assets/images/<file>. Mounted on the site this
// becomes /access-practice-lab/future-language/worldquest/src/assets/images/<file>.
setWorldQuestAssetBasePath('/access-practice-lab/future-language/worldquest');

createRoot(document.getElementById('root')!).render(<App />);
