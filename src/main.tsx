import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { registerLegalBatesWebMcpTools } from './utils/webMcpTools.ts';
import './index.css';

// Register WebMCP tools immediately on page load for in-browser AI agents (navigator.modelContext)
if (typeof window !== 'undefined') {
  registerLegalBatesWebMcpTools();
  window.addEventListener('DOMContentLoaded', () => {
    registerLegalBatesWebMcpTools();
  });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

// Register Workbox Service Worker in production only (deferred until load & idle so precaching
// never competes with FCP/LCP). In development, unregister any stale dev SWs that could cache
// mismatched Vite pre-bundled React dependency hashes.
if (typeof window !== 'undefined') {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      const scheduleRegister = () => {
        import('virtual:pwa-register')
          .then(({ registerSW }) => {
            registerSW({ immediate: false });
          })
          .catch(() => {
            // Ignore SW registration failure in restricted contexts
          });
      };

      window.setTimeout(() => {
        if ('requestIdleCallback' in window) {
          (
            window as unknown as {
              requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void;
            }
          ).requestIdleCallback(scheduleRegister, { timeout: 2500 });
        } else {
          scheduleRegister();
        }
      }, 3500);
    });
  } else if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        for (const reg of registrations) {
          reg.unregister().catch(() => {});
        }
      })
      .catch(() => {});
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => {
          for (const key of keys) {
            caches.delete(key).catch(() => {});
          }
        })
        .catch(() => {});
    }
  }
}
