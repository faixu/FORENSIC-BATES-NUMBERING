import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../utils/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 shadow-lg"
    >
      <span className="h-2 w-2 rounded-full bg-[#1D4ED8] animate-pulse" />
      <WifiOff className="w-3.5 h-3.5 text-[#1D4ED8]" />
      <span>Offline Mode Active — Workbox cached assets &amp; local zero-upload engine ready</span>
    </div>
  );
};
