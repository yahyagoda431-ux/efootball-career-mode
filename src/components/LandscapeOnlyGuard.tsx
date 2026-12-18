import React, { useEffect, useState } from 'react';
import { Maximize2, RotateCw, Smartphone } from 'lucide-react';
import { soundService } from '../services/sound';

interface LandscapeOnlyGuardProps {
  language: 'ar' | 'en';
}

type ScreenOrientationWithLock = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'landscape-primary' | 'landscape-secondary') => Promise<void>;
};

async function tryLockLandscapeOrientation(requestFullscreenFirst = false): Promise<boolean> {
  try {
    if (requestFullscreenFirst && !document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen().catch(() => undefined);
    }
    const orientation = window.screen?.orientation as unknown as ScreenOrientationWithLock | undefined;
    if (orientation && typeof orientation.lock === 'function') {
      await orientation.lock('landscape');
      return true;
    }
  } catch {
    // Browsers on iOS/desktop or non-fullscreen contexts ignore orientation lock
  }
  return false;
}

function checkIsPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export const LandscapeOnlyGuard: React.FC<LandscapeOnlyGuardProps> = ({ language }) => {
  const [isPortrait, setIsPortrait] = useState<boolean>(() => checkIsPortrait());
  const [lockAttempted, setLockAttempted] = useState(false);

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortrait(checkIsPortrait());
    };

    updateOrientation();

    // Attempt native landscape lock automatically if already running as installed standalone app
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      document.referrer.startsWith('android-app://');
    if (isStandalone) {
      void tryLockLandscapeOrientation(false);
    }

    const portraitQuery = window.matchMedia('(orientation: portrait)');
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', updateOrientation);
    portraitQuery.addEventListener('change', updateOrientation);

    return () => {
      window.removeEventListener('resize', updateOrientation);
      window.removeEventListener('orientationchange', updateOrientation);
      portraitQuery.removeEventListener('change', updateOrientation);
    };
  }, []);

  useEffect(() => {
    if (!isPortrait) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isPortrait]);

  if (!isPortrait) return null;

  const handleForceLandscape = async () => {
    soundService.playClick();
    await tryLockLandscapeOrientation(true);
    setLockAttempted(true);
    setIsPortrait(checkIsPortrait());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={language === 'ar' ? 'الوضع الأفقي مطلوب' : 'Landscape Mode Required'}
      className="fixed inset-0 z-[100] bg-[#040a1d]/95 backdrop-blur-2xl flex items-center justify-center p-6 select-none font-['Readex_Pro',sans-serif] text-white"
    >
      {/* Ambient Liquid Glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#1a6cff]/30 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[#30d158]/25 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-sm rounded-[32px] bg-white/14 backdrop-blur-2xl backdrop-saturate-150 border border-white/40 p-7 text-center space-y-5 shadow-[0_28px_70px_rgba(4,10,28,0.65),inset_0_1.5px_1px_rgba(255,255,255,0.65)]">
        {/* Animated Rotating Phone Visual */}
        <div className="relative mx-auto w-24 h-24 rounded-3xl bg-white/12 border border-white/30 flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.5)]">
          <Smartphone className="w-11 h-11 text-[#5eead4] rotate-90 transition-transform duration-700 animate-pulse" />
          <span className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-[#30d158] text-black flex items-center justify-center shadow-lg">
            <RotateCw className="w-4 h-4 animate-spin" style={{ animationDuration: '4s' }} />
          </span>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-black tracking-widest uppercase text-[#5eead4]">
            {language === 'ar' ? 'الوضع المائل فقط' : 'LANDSCAPE ONLY'}
          </p>
          <h2 className="text-xl font-black leading-snug">
            {language === 'ar'
              ? 'قم بإمالة الجهاز للوضع الأفقي للعب'
              : 'Rotate Your Device to Landscape'}
          </h2>
          <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
            {language === 'ar'
              ? 'هذه اللعبة مصممة للعب في الوضع المائل (الأفقي) فقط لتوفير أفضل رؤية للملعب والتشكيلة.'
              : 'This game is designed for landscape orientation only for the best pitch and tactical view.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleForceLandscape}
          className="w-full py-3.5 px-4 rounded-2xl bg-[#30d158] hover:brightness-110 text-black font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-[0_12px_28px_rgba(48,209,88,0.35),inset_0_1px_1px_rgba(255,255,255,0.65)] active:scale-[0.98]"
        >
          <Maximize2 className="w-4 h-4 shrink-0" />
          <span>
            {language === 'ar'
              ? 'تفعيل الوضع المائل (ملء الشاشة)'
              : 'Lock Landscape Fullscreen'}
          </span>
        </button>

        {lockAttempted && (
          <p className="text-[11px] text-amber-200/90 leading-relaxed">
            {language === 'ar'
              ? 'إذا لم يدر الجهاز تلقائياً، فعّل «تدوير الشاشة» من شريط هاتفك وقم بإمالته أفقياً.'
              : 'If the screen did not rotate automatically, enable Auto-Rotate on your device and tilt horizontally.'}
          </p>
        )}
      </div>
    </div>
  );
};

export { tryLockLandscapeOrientation };
