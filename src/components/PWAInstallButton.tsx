import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Check,
  Copy,
  X,
  Share,
  MoreVertical,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { soundService } from '../services/sound';

interface PWAInstallButtonProps {
  language: 'ar' | 'en';
  variant?: 'card' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  variant = 'card',
}) => {
  const { isInstallable, isInstalled, isIOS, install, markAsInstalled } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Disappear completely once the APK / mobile app has been downloaded or installed
  if (isInstalled) {
    return null;
  }

  const appUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://ais-pre-23yv7hbwvbg3uxd3dcujsf-442401831617.europe-west2.run.app';

  const handleClick = async () => {
    soundService.playClick();
    if (isInstallable) {
      const result = await install();
      if (result === 'accepted') {
        return;
      }
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    soundService.playClick();
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      setCopiedUrl(false);
    }
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          className="px-3.5 py-2 rounded-full bg-[#30d158]/22 hover:bg-[#30d158]/34 backdrop-blur-2xl border border-[#30d158]/55 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
        >
          <Download className="w-3.5 h-3.5 text-[#5eead4] shrink-0" />
          <span>{language === 'ar' ? 'تحميل APK' : 'Get App'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full max-w-md group relative overflow-hidden py-3 px-5 rounded-[22px] bg-[#30d158]/22 hover:bg-[#30d158]/32 backdrop-blur-2xl backdrop-saturate-150 border border-[#5eead4]/55 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2.5 cursor-pointer transition-all shadow-[0_14px_36px_rgba(6,14,40,0.34),inset_0_1px_1px_rgba(255,255,255,0.65)] active:scale-[0.98]"
        >
          <span className="pointer-events-none absolute inset-x-3 top-0.5 h-1/2 rounded-full bg-gradient-to-b from-white/30 to-transparent" />
          <Download className="relative z-10 w-4 h-4 text-[#5eead4] shrink-0 transition-transform group-hover:-translate-y-0.5" />
          <span className="relative z-10 drop-shadow-[0_1px_4px_rgba(0,0,0,0.3)]">
            {isInstallable
              ? language === 'ar'
                ? 'تثبيت نسخة الهاتف الآن (APK / تطبيق)'
                : 'Install Mobile App Now (APK / PWA)'
              : language === 'ar'
                ? 'تنزيل نسخة الهاتف (APK / تطبيق بدون إنترنت)'
                : 'Download Mobile Version (APK / Offline App)'}
          </span>
        </button>
      )}

      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[28px] bg-[#0b1838]/92 backdrop-blur-2xl border border-white/35 p-5 sm:p-6 space-y-4 text-white shadow-[0_24px_60px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.45)]">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#30d158]/25 border border-[#30d158]/50 flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-[#5eead4]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black leading-tight">
                    {language === 'ar'
                      ? 'تثبيت وتحميل نسخة الهاتف (APK)'
                      : 'Install & Package Mobile APK'}
                  </h3>
                  <p className="text-[11px] text-white/70">
                    {language === 'ar'
                      ? 'تعمل بملء الشاشة وبدون إنترنت كأي تطبيق أصلي'
                      : 'Full-screen offline mobile experience'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Option 1: Direct One-Tap Install on Phone Browser */}
            <div className="rounded-2xl bg-white/10 border border-white/20 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-black text-[#5eead4]">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {isIOS
                    ? language === 'ar'
                      ? 'على الآيفون (Safari):'
                      : 'On iPhone / iPad (Safari):'
                    : language === 'ar'
                      ? 'التثبيت المباشر على الأندرويد (Chrome):'
                      : 'Direct Android Install (Chrome):'}
                </span>
              </div>

              {isIOS ? (
                <ol className="text-xs text-white/90 space-y-1.5 leading-relaxed">
                  <li className="flex items-center gap-1.5">
                    <span>1.</span>
                    <span>{language === 'ar' ? 'اضغط أيقونة المشاركة' : 'Tap the Share button'}</span>
                    <Share className="w-3.5 h-3.5 text-sky-300 inline shrink-0" />
                    <span>{language === 'ar' ? 'أسفل المتصفح.' : 'at the bottom.'}</span>
                  </li>
                  <li>
                    {language === 'ar'
                      ? '2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).'
                      : '2. Select "Add to Home Screen".'}
                  </li>
                </ol>
              ) : (
                <ol className="text-xs text-white/90 space-y-1.5 leading-relaxed">
                  <li className="flex items-center gap-1.5 flex-wrap">
                    <span>1.</span>
                    <span>
                      {language === 'ar'
                        ? 'افتح اللعبة في متصفح Chrome على هاتفك واضغط قائمة'
                        : 'Open the game in Chrome on Android and tap menu'}
                    </span>
                    <MoreVertical className="w-3.5 h-3.5 text-[#5eead4] inline shrink-0" />
                  </li>
                  <li>
                    {language === 'ar'
                      ? '2. اختر «تثبيت التطبيق» (Install App) وستظهر الأيقونة على شاشة هاتفك فوراً وتعمل أوفلاين.'
                      : '2. Choose "Install App" to add it to your Android home screen with offline play.'}
                  </li>
                </ol>
              )}
            </div>

            {/* Option 2: Build standalone signed .APK via PWABuilder */}
            <div className="rounded-2xl bg-white/8 border border-white/18 p-3.5 space-y-2.5">
              <div className="text-xs font-black text-white">
                {language === 'ar'
                  ? 'لإنشاء ملف .apk مستقل للتثبيت أو النشر:'
                  : 'To generate a standalone .apk file:'}
              </div>
              <p className="text-[11px] text-white/80 leading-relaxed">
                {language === 'ar'
                  ? 'التطبيق مجهّز بملف Manifest وأيقونات وService Worker جاهز للتحويل مباشرة إلى حزمة APK عبر موقع PWABuilder باستخدام رابط اللعبة التالي:'
                  : 'Your app is configured with a complete Web App Manifest, icons, and offline Service Worker ready to package into an Android .apk via PWABuilder using this URL:'}
              </p>

              <div className="flex items-center gap-2 bg-black/35 border border-white/15 rounded-xl px-2.5 py-2">
                <span className="text-[11px] text-slate-200 truncate flex-1 font-mono" dir="ltr">
                  {appUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#30d158]" />
                      <span>{language === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'نسخ' : 'Copy'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Downloaded / Hide Button */}
            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  markAsInstalled();
                  setShowGuideModal(false);
                }}
                className="w-full py-3 rounded-2xl bg-[#30d158] hover:brightness-110 text-black font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-[0_10px_25px_rgba(48,209,88,0.35)]"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {language === 'ar'
                    ? 'تم تنزيل وتثبيت النسخة ✓ (إخفاء زر التنزيل)'
                    : 'Downloaded & Installed ✓ (Hide Button)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/18 text-white/85 font-bold text-xs cursor-pointer transition-all"
              >
                {language === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
