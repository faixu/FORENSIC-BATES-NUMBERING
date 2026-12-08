import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

// Defer Workbox Service Worker registration until after load & idle so precaching
// never competes with FCP/LCP bandwidth on Slow 4G mobile networks.
if (typeof window !== 'undefined') {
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
}
