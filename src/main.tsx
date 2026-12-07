import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { FirebaseProvider } from './contexts/FirebaseContext.tsx';
import './index.css';

// Purge stale service workers and browser Cache Storage so mobile browsers always load fresh UI
if (typeof window !== 'undefined') {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const reg of registrations) {
        reg.unregister();
      }
    }).catch(() => {});
  }
  if ('caches' in window) {
    window.caches.keys().then((keys) => {
      for (const key of keys) {
        window.caches.delete(key);
      }
    }).catch(() => {});
  }
}

// Flag that React has started mounting
if (typeof window !== 'undefined') {
  (window as unknown as { __MATHMATE_MOUNTED__: boolean }).__MATHMATE_MOUNTED__ = true;
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <ErrorBoundary>
        <FirebaseProvider>
          <App />
        </FirebaseProvider>
      </ErrorBoundary>
    </StrictMode>
  );
}
