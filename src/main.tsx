import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/commissioner/latin-400.css';
import '@fontsource/commissioner/latin-500.css';
import '@fontsource/commissioner/latin-600.css';
import '@fontsource/fragment-mono/latin-400.css';
import './index.css';
import App from './App.tsx';

// If an older PWA Service Worker was already controlling this tab and gets replaced by a new build,
// reload once so stale precached bundles are swapped out immediately without looping on fresh installs.
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
