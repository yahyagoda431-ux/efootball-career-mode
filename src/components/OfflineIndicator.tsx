import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC<{ language?: 'ar' | 'en' }> = ({ language = 'ar' }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 inset-x-0 z-50 flex justify-center px-4 pointer-events-none"
    >
      <div className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/25 backdrop-blur-2xl border border-amber-300/45 text-amber-100 text-xs font-bold shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
        <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <span>
          {language === 'ar'
            ? 'أنت تعمل الآن بدون إنترنت — اللعب والحفظ المحلي مستمران'
            : 'Offline mode — Career play and local saves remain active'}
        </span>
      </div>
    </div>
  );
};
