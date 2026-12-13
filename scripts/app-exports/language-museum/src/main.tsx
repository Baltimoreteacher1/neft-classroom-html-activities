import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { setAssetBasePath } from './data/assets';
import './index.css';

// The export serves its artwork as /src/assets/images/<file>. Mounted under the site this
// becomes /access-practice-lab/future-language/language-museum/src/assets/images/<file>.
setAssetBasePath('/access-practice-lab/future-language/language-museum');

createRoot(document.getElementById('root')!).render(<App />);
