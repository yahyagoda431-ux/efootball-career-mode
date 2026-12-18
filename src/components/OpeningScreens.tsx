import React, { useState } from 'react';
import { soundService } from '../services/sound';
import { CareerSave } from '../types/game';
import { getLeagueMeta, sortLeagueStandings } from '../data/leagueRules';
import { getDifficultyProfile } from '../utils/difficulty';
import { CrestBadge } from './CrestBadge';
import {
  Play,
  RotateCcw,
  PlusCircle,
  ArrowRight,
  Globe,
  Volume2,
  VolumeX,
  Music,
  ChevronLeft,
  HelpCircle,
  X,
  Trash2,
  Trophy,
  Calendar,
  Wallet,
  User,
  UserRoundCheck,
  LogOut,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export interface AccountUiInfo {
  status: 'signed_out' | 'guest' | 'google' | 'facebook';
  displayName?: string | null;
  email?: string | null;
  photoUrl?: string | null;
}

interface SplashProps {
  language: 'ar' | 'en';
  account: AccountUiInfo;
  authLoading?: 'google' | 'facebook' | 'guest' | null;
  authError?: string | null;
  onToggleLanguage: () => void;
  onStart: () => void;
  onGoogleLogin: () => void;
  onFacebookLogin: () => void;
  onGuestLogin: () => void;
  onSignOut: () => void;
}

const GoogleLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.4c-.2 1.2-1.5 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-2H12z"
    />
    <path
      fill="#34A853"
      d="M3.3 7.3l3.2 2.4C7.4 7.7 9.5 6.3 12 6.3c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 8.2 2.2 4.9 4.3 3.3 7.3z"
    />
    <path
      fill="#FBBC05"
      d="M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.5c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 4.9 5.5 8.8 5.5z"
    />
    <path
      fill="#4285F4"
      d="M21.4 12.2c0-.6-.1-1.1-.2-2H12v3.9h5.4c-.3 1.4-1.1 2.4-2 3.1l3 2.5c1.8-1.6 3-4.1 3-7.5z"
    />
  </svg>
);

const FacebookLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.77-1.63 1.57v1.88h2.77l-.44 2.91h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94z" />
  </svg>
);

export const IntroSplashScreen: React.FC<SplashProps> = ({
  language,
  account,
  authLoading = null,
  authError = null,
  onToggleLanguage,
  onStart,
  onGoogleLogin,
  onFacebookLogin,
  onGuestLogin,
  onSignOut
}) => {
  const [muted, setMuted] = useState(soundService.getMuted());
  const [musicMuted, setMusicMuted] = useState(soundService.getMusicMuted());
  const isLinked = account.status === 'google' || account.status === 'facebook';

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#0b1838] flex flex-col justify-between select-none font-['Readex_Pro',sans-serif]">
      {/* Full-Bleed Purple Start Screen Wallpaper */}
      <div className="pointer-events-none fixed inset-0">
        <img
          src="/assets/backgrounds/career_bg_purple.jpg"
          alt="Intro Background"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(20, 8, 36, 0.16) 0%, rgba(12, 4, 24, 0.44) 100%)'
          }}
        />
      </div>

      {/* Top Utility Strip (matching frosted glass pills) */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="font-['Chakra_Petch',sans-serif] font-black text-sm tracking-widest text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)] uppercase">
            eFOOTBALL 27
          </span>

          {account.status !== 'signed_out' && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-white/18 backdrop-blur-xl border border-white/35 text-[11px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]">
              {account.photoUrl ? (
                <img
                  src={account.photoUrl}
                  alt={account.displayName || 'User'}
                  className="w-4 h-4 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <UserRoundCheck className="w-3.5 h-3.5 text-[#5eead4]" />
              )}
              <span className="max-w-[140px] truncate">
                {account.status === 'guest'
                  ? language === 'ar'
                    ? 'ضيف'
                    : 'Guest'
                  : account.displayName || (language === 'ar' ? 'حساب مرتبط' : 'Linked')}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onToggleLanguage();
            }}
            className="px-3 py-1.5 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-xl border border-white/35 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
          >
            <Globe className="w-3.5 h-3.5 text-white" />
            <span>{language === 'ar' ? 'EN' : 'AR'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMusicMuted = soundService.toggleMusicMute();
              setMusicMuted(nextMusicMuted);
              setMuted(soundService.getMuted());
            }}
            className={`p-2 rounded-full backdrop-blur-xl border transition-all cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] ${
              musicMuted
                ? 'bg-white/12 border-white/25 text-white/60'
                : 'bg-white/22 border-white/45 text-white'
            }`}
            aria-label="Toggle music"
          >
            <Music className={`w-4 h-4 ${musicMuted ? 'opacity-60' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMuted = soundService.toggleMute();
              setMuted(nextMuted);
              setMusicMuted(soundService.getMusicMuted());
            }}
            className="p-2 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-xl border border-white/35 text-white cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-200" /> : <Volume2 className="w-4 h-4 text-white" />}
          </button>
        </div>
      </header>

      {/* Center iPhone Liquid-Glass Start Button + Account Linking & Guest Entry */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center gap-5 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => {
            soundService.playClick();
            onStart();
          }}
          className="group relative overflow-hidden px-16 py-5 rounded-[30px] bg-white/20 hover:bg-white/28 backdrop-blur-2xl backdrop-saturate-150 border border-white/55 text-white font-black text-xl sm:text-2xl tracking-wide shadow-[0_24px_60px_rgba(6,14,40,0.38),inset_0_1.5px_1px_rgba(255,255,255,0.8),inset_0_-1.5px_3px_rgba(255,255,255,0.22)] hover:scale-[1.03] active:scale-[0.96] transition-all duration-200 flex items-center gap-3.5 cursor-pointer"
        >
          {/* Specular Top Glass Sheen */}
          <span className="pointer-events-none absolute inset-x-2 top-1 h-1/2 rounded-[24px] bg-gradient-to-b from-white/40 via-white/15 to-transparent" />
          <Play className="relative z-10 w-6 h-6 fill-white text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.28)] transition-transform group-hover:scale-110" />
          <span className="relative z-10 drop-shadow-[0_2px_6px_rgba(0,0,0,0.28)]">
            {language === 'ar' ? 'ابدأ' : 'START'}
          </span>
        </button>

        {/* Liquid Glass Account Linking Card (Google / Facebook / Guest Icon) */}
        <div className="w-full max-w-md rounded-[26px] bg-white/15 backdrop-blur-2xl backdrop-saturate-150 border border-white/38 p-4 shadow-[0_20px_50px_rgba(6,14,40,0.35),inset_0_1px_1px_rgba(255,255,255,0.65)] space-y-3">
          {isLinked ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {account.photoUrl ? (
                  <img
                    src={account.photoUrl}
                    alt={account.displayName || 'Account'}
                    className="w-10 h-10 rounded-full object-cover border border-white/50 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-white/25 border border-white/50 flex items-center justify-center text-white font-black shrink-0">
                    {(account.displayName || 'M').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-white truncate flex items-center gap-1.5">
                    <span>{account.displayName || (language === 'ar' ? 'مدرب مرتبط' : 'Linked Manager')}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5eead4] shrink-0" />
                  </div>
                  <div className="text-[11px] text-white/80 flex items-center gap-1.5 truncate">
                    {account.status === 'google' ? (
                      <>
                        <GoogleLogoIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{language === 'ar' ? 'الحساب مرتبط بجوجل (مزامنة سحابية)' : 'Linked with Google'}</span>
                      </>
                    ) : (
                      <>
                        <FacebookLogoIcon className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                        <span>{language === 'ar' ? 'الحساب مرتبط بفيسبوك (مزامنة سحابية)' : 'Linked with Facebook'}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  onSignOut();
                }}
                className="px-3 py-2 rounded-xl bg-white/15 hover:bg-rose-500/30 border border-white/30 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all shrink-0"
                title={language === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'خروج' : 'Sign out'}</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-[11px] font-bold text-white/90 px-1">
                <span>
                  {account.status === 'guest'
                    ? language === 'ar'
                      ? 'وضع الضيف نشط — اربط حسابك لحفظ التقدم سحابياً'
                      : 'Guest Mode Active — Link account to save in cloud'
                    : language === 'ar'
                      ? 'ربط الحساب السحابي أو الدخول كضيف'
                      : 'Link Account or Enter as Guest'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={authLoading !== null}
                  onClick={() => {
                    soundService.playClick();
                    onGoogleLogin();
                  }}
                  className="py-2.5 px-3 rounded-2xl bg-white/22 hover:bg-white/32 backdrop-blur-xl border border-white/45 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] disabled:opacity-60"
                >
                  {authLoading === 'google' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <GoogleLogoIcon className="w-4 h-4 shrink-0" />
                  )}
                  <span>{language === 'ar' ? 'ربط بجوجل' : 'Google'}</span>
                </button>

                <button
                  type="button"
                  disabled={authLoading !== null}
                  onClick={() => {
                    soundService.playClick();
                    onFacebookLogin();
                  }}
                  className="py-2.5 px-3 rounded-2xl bg-[#1877f2]/35 hover:bg-[#1877f2]/50 backdrop-blur-xl border border-[#60a5fa]/55 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] disabled:opacity-60"
                >
                  {authLoading === 'facebook' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FacebookLogoIcon className="w-4 h-4 text-white shrink-0" />
                  )}
                  <span>{language === 'ar' ? 'ربط بفيسبوك' : 'Facebook'}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={authLoading !== null}
                onClick={() => {
                  soundService.playClick();
                  onGuestLogin();
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-white/14 hover:bg-white/24 backdrop-blur-xl border border-white/32 text-white/95 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] disabled:opacity-60"
              >
                {authLoading === 'guest' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#5eead4]" />
                ) : (
                  <UserRoundCheck className="w-4 h-4 text-[#5eead4]" />
                )}
                <span>
                  {account.status === 'guest'
                    ? language === 'ar'
                      ? 'متابعة اللعب كضيف ✓'
                      : 'Continue as Guest ✓'
                    : language === 'ar'
                      ? 'الدخول كضيف'
                      : 'Enter as Guest'}
                </span>
              </button>
            </>
          )}

          {authError && (
            <div className="text-[11px] leading-relaxed text-amber-100 bg-rose-950/55 border border-rose-300/35 rounded-xl px-3 py-2">
              {authError}
            </div>
          )}
        </div>

        {/* Mobile App / APK Download Button (auto-hides once downloaded or installed) */}
        <PWAInstallButton language={language} variant="card" />
      </main>

      <footer className="relative z-10 py-4 text-center text-xs font-medium text-white/80 drop-shadow-[0_1px_4px_rgba(0,0,0,0.35)]">
        {language === 'ar' ? 'اضغط على ابدأ أو ادخل كضيف للانتقال للقائمة الرئيسية' : 'Press START or Enter as Guest to continue'}
      </footer>
    </div>
  );
};

interface MainMenuProps {
  language: 'ar' | 'en';
  hasExistingSave: boolean;
  savedCareersCount?: number;
  savedSummary?: {
    teamNameAr: string;
    teamNameEn: string;
    season: number;
    week: number;
  } | null;
  account?: AccountUiInfo;
  onToggleLanguage: () => void;
  onStartNewSeason: () => void;
  onCreateCustomClubFlow: () => void;
  onContinueSeason: () => void;
  onBackToSplash: () => void;
}

export const MainMenuScreen: React.FC<MainMenuProps> = ({
  language,
  hasExistingSave,
  savedCareersCount = 0,
  savedSummary,
  account,
  onToggleLanguage,
  onStartNewSeason,
  onCreateCustomClubFlow,
  onContinueSeason,
  onBackToSplash
}) => {
  const [muted, setMuted] = useState(soundService.getMuted());
  const [musicMuted, setMusicMuted] = useState(soundService.getMusicMuted());
  const [focusedKey, setFocusedKey] = useState<string>(hasExistingSave ? 'continue' : 'new_season');
  const [showGuide, setShowGuide] = useState<boolean>(false);

  const menuItems = [
    {
      id: 'new_season',
      titleAr: 'ابدأ الموسم',
      titleEn: 'Start New Season',
      subAr: 'اختر ناديك من الدوريات العالمية وابدأ مسيرتك التدريبية',
      subEn: 'Choose your club from world leagues and begin your career',
      icon: <Play className="w-4 h-4 fill-current" />,
      disabled: false,
      onClick: () => {
        soundService.playClick();
        onStartNewSeason();
      }
    },
    {
      id: 'continue',
      titleAr: 'استكمال الموسم',
      titleEn: 'Continue Season',
      subAr:
        hasExistingSave && savedCareersCount > 1
          ? `${savedCareersCount} أندية محفوظة — اختر ناديك لاستكمال المسيرة`
          : hasExistingSave && savedSummary
            ? `${savedSummary.teamNameAr} · الموسم ${savedSummary.season} · الجولة ${savedSummary.week}`
            : hasExistingSave
              ? 'استعراض الأندية المحفوظة والدخول للمسيرة'
              : 'لا يوجد موسم محفوظ حالياً — ابدأ موسماً جديداً أولاً',
      subEn:
        hasExistingSave && savedCareersCount > 1
          ? `${savedCareersCount} saved clubs — choose a career to resume`
          : hasExistingSave && savedSummary
            ? `${savedSummary.teamNameEn} · Season ${savedSummary.season} · Round ${savedSummary.week}`
            : hasExistingSave
              ? 'View your saved clubs and resume a career'
              : 'No saved season found — start a new season first',
      icon: <RotateCcw className="w-4 h-4" />,
      disabled: !hasExistingSave,
      onClick: () => {
        if (!hasExistingSave) return;
        soundService.playClick();
        onContinueSeason();
      }
    },
    {
      id: 'custom_club',
      titleAr: 'إنشاء نادٍ خاص',
      titleEn: 'Create Your Club',
      subAr: 'صمّم شعارك وألوانك وميزانيتك وابدأ التحدي من الصفر',
      subEn: 'Customize crest, colors, budget and launch from scratch',
      icon: <PlusCircle className="w-4 h-4" />,
      disabled: false,
      onClick: () => {
        soundService.playClick();
        onCreateCustomClubFlow();
      }
    },
    {
      id: 'guide',
      titleAr: 'تعلم كيفية اللعب',
      titleEn: 'How to Play',
      subAr: 'دليل سريع لإدارة الفريق، الأكاديمية، والكشافين',
      subEn: 'Quick overview of tactics, Youth Academy, and scouting',
      icon: <HelpCircle className="w-4 h-4" />,
      disabled: false,
      onClick: () => {
        soundService.playClick();
        setShowGuide(true);
      }
    }
  ];

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#020826] flex flex-col justify-between select-none font-['Readex_Pro',sans-serif] text-white">
      {/* Full-Bleed UEFA Champions League Rebranding Backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <img
          src="/assets/aistudio/UEFA_Champions_League_24_27_Rebranding___Vasava_af1ff017.jpeg"
          alt="Main Menu Background"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              language === 'ar'
                ? 'linear-gradient(270deg, rgba(4, 12, 42, 0.72) 0%, rgba(4, 12, 42, 0.42) 45%, rgba(4, 12, 42, 0.14) 100%), linear-gradient(180deg, rgba(4,12,42,0.34) 0%, transparent 30%, rgba(4,12,42,0.62) 100%)'
                : 'linear-gradient(90deg, rgba(4, 12, 42, 0.72) 0%, rgba(4, 12, 42, 0.42) 45%, rgba(4, 12, 42, 0.14) 100%), linear-gradient(180deg, rgba(4,12,42,0.34) 0%, transparent 30%, rgba(4,12,42,0.62) 100%)'
          }}
        />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onBackToSplash();
            }}
            className="px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-2xl border border-white/35 text-white cursor-pointer transition-all flex items-center gap-1.5 text-xs font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{language === 'ar' ? 'رجوع' : 'Back'}</span>
          </button>

          <span className="font-['Chakra_Petch',sans-serif] font-black text-xl italic tracking-wider text-white drop-shadow">
            FC 27
          </span>

          {account && account.status !== 'signed_out' && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-2xl border border-white/30 text-[11px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]">
              {account.photoUrl ? (
                <img
                  src={account.photoUrl}
                  alt={account.displayName || 'User'}
                  className="w-4 h-4 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <UserRoundCheck className="w-3.5 h-3.5 text-[#5eead4]" />
              )}
              <span className="max-w-[130px] truncate">
                {account.status === 'guest'
                  ? language === 'ar'
                    ? 'دخول كضيف'
                    : 'Guest'
                  : account.displayName || (language === 'ar' ? 'حساب مرتبط' : 'Linked')}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton language={language} variant="compact" />

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onToggleLanguage();
            }}
            className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-2xl border border-white/35 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
          >
            <Globe className="w-3.5 h-3.5 text-[#30d158]" />
            <span>{language === 'ar' ? 'EN' : 'AR'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMusicMuted = soundService.toggleMusicMute();
              setMusicMuted(nextMusicMuted);
              setMuted(soundService.getMuted());
            }}
            className={`p-2 rounded-full backdrop-blur-2xl border transition-all cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] ${
              musicMuted
                ? 'bg-white/12 border-white/25 text-slate-300'
                : 'bg-[#30d158]/25 border-[#30d158]/60 text-[#30d158]'
            }`}
            aria-label="Toggle music"
          >
            <Music className={`w-4 h-4 ${musicMuted ? 'opacity-50' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMuted = soundService.toggleMute();
              setMuted(nextMuted);
              setMusicMuted(soundService.getMusicMuted());
            }}
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-2xl border border-white/35 text-white cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#30d158]" />}
          </button>
        </div>
      </header>

      {/* Main FC Vertical Menu Navigation + Center Season Showcase */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 sm:px-10 py-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-bold tracking-wider uppercase text-[#30d158]">
              {language === 'ar' ? 'طور مهنة المدير الفني' : 'MANAGER CAREER MODE'}
            </p>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white font-['Chakra_Petch',sans-serif] leading-tight">
              {language === 'ar' ? 'القائمة الرئيسية' : 'MAIN MENU'}
            </h1>
          </div>

          <div className="space-y-2.5">
            {menuItems.map(item => {
              const isFocused = focusedKey === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.disabled}
                  onMouseEnter={() => setFocusedKey(item.id)}
                  onClick={item.onClick}
                  className={`w-full px-5 py-4 rounded-2xl text-start transition-all flex items-center justify-between gap-4 border backdrop-blur-2xl ${
                    item.disabled
                      ? 'bg-white/6 border-white/10 text-slate-400 cursor-not-allowed opacity-60'
                      : isFocused
                        ? 'bg-white/22 border-white/65 shadow-[0_18px_45px_rgba(6,16,44,0.38),inset_0_1.5px_1px_rgba(255,255,255,0.75)] cursor-pointer translate-x-1 rtl:-translate-x-1'
                        : 'bg-white/12 hover:bg-white/20 border-white/28 text-white cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.38)]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        item.disabled
                          ? 'bg-white/5 text-slate-500'
                          : isFocused
                            ? 'bg-[#30d158] text-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.65)]'
                            : 'bg-white/15 border border-white/25 text-white'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-base font-black leading-snug">
                        {language === 'ar' ? item.titleAr : item.titleEn}
                      </div>
                      <div className="text-xs text-slate-200/85 truncate mt-0.5">
                        {language === 'ar' ? item.subAr : item.subEn}
                      </div>
                    </div>
                  </div>

                  {!item.disabled && (
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 rtl:rotate-180 transition-colors ${
                        isFocused ? 'text-[#30d158]' : 'text-white/70'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side Showcase: Leaves training pitch & player clearly visible */}
        <div className="lg:col-span-7 flex flex-col items-center lg:items-end justify-end min-h-[220px] lg:min-h-[380px] text-center lg:text-end pointer-events-none">
          <div className="ios-glass-card rounded-3xl px-6 py-4 max-w-sm">
            <div className="text-xs font-bold text-[#d4ff00]">
              {language === 'ar' ? 'تقدّم تصريح الموسم' : 'SEASON PASS PROGRESS'}
            </div>
            <p className="text-xs text-slate-200 mt-1 leading-relaxed">
              {language === 'ar'
                ? 'اختر «ابدأ الموسم» للانتقال إلى اختيار الأندية والدوريات، أو «استكمال الموسم» للدخول فوراً إلى ناديك.'
                : 'Select Start New Season to pick your club, or Continue Season to jump straight into your active career.'}
            </p>
          </div>
        </div>
      </main>

      {/* Bottom Footer Hint Bar matching screenshot */}
      <footer className="relative z-10 max-w-7xl w-full mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-300/85 border-t border-white/10">
        <span>FC HUB</span>
        <span>
          {hasExistingSave
            ? language === 'ar'
              ? 'يوجد موسم محفوظ جاهز للاستكمال'
              : 'Saved season ready to resume'
            : language === 'ar'
              ? 'ابدأ موسمك الأول الآن'
              : 'Start your first season now'}
        </span>
      </footer>

      {/* Optional Guide Modal */}
      {showGuide && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0f1626] border border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-black text-white">
                {language === 'ar' ? 'كيفية اللعب' : 'How to Play'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <li>• {language === 'ar' ? 'اختر ناديك من الدوريات العالمية أو أسّس ناديك الخاص.' : 'Pick any world club or create your own custom club.'}</li>
              <li>• {language === 'ar' ? 'اضغط «تقدّم للمباراة» ليتقدّم التقويم تلقائياً يوماً بيوم ثم يعرض نتيجة المباراة خلال 10 ثوانٍ.' : 'Click Advance to progress days automatically and simulate matches.'}</li>
              <li>• {language === 'ar' ? 'أرسل الكشافين من الأكاديمية إلى أي دولة لمدة 3 أو 6 أو 9 شهور لضم المواهب الشابة.' : 'Send Youth Scouts worldwide for 3, 6, or 9 months from the Academy.'}</li>
              <li>• {language === 'ar' ? 'نافس على الصدارة للتأهل إلى دوري أبطال أوروبا والبطولات القارية.' : 'Compete for top ranks to qualify for Champions League & European cups.'}</li>
            </ul>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[#30d158] text-black font-black text-xs cursor-pointer"
            >
              {language === 'ar' ? 'فهمت' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface SavedCareersProps {
  language: 'ar' | 'en';
  savedCareers: CareerSave[];
  onToggleLanguage: () => void;
  onSelectCareer: (careerId: string) => void;
  onDeleteCareer: (careerId: string) => void;
  onStartNewSeason: () => void;
  onBackToMenu: () => void;
}

export const SavedCareersScreen: React.FC<SavedCareersProps> = ({
  language,
  savedCareers,
  onToggleLanguage,
  onSelectCareer,
  onDeleteCareer,
  onStartNewSeason,
  onBackToMenu
}) => {
  const [muted, setMuted] = useState(soundService.getMuted());
  const [musicMuted, setMusicMuted] = useState(soundService.getMusicMuted());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const formatLastPlayed = (ts?: number) => {
    if (!ts) return language === 'ar' ? 'محفوظ تلقائياً' : 'Auto-saved';
    try {
      return new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(new Date(ts));
    } catch {
      return language === 'ar' ? 'محفوظ تلقائياً' : 'Auto-saved';
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden bg-[#020826] flex flex-col justify-between select-none font-['Readex_Pro',sans-serif] text-white">
      {/* Full-Bleed UEFA Champions League Rebranding Backdrop */}
      <div className="pointer-events-none fixed inset-0">
        <img
          src="/assets/aistudio/UEFA_Champions_League_24_27_Rebranding___Vasava_af1ff017.jpeg"
          alt="Saved Careers Background"
          className="w-full h-full object-cover object-center opacity-55"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(4, 12, 42, 0.72) 0%, rgba(4, 12, 42, 0.56) 45%, rgba(4, 12, 42, 0.84) 100%)'
          }}
        />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 max-w-7xl w-full mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onBackToMenu();
            }}
            className="px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-2xl border border-white/35 text-white cursor-pointer transition-all flex items-center gap-1.5 text-xs font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{language === 'ar' ? 'رجوع' : 'Back'}</span>
          </button>

          <span className="font-['Chakra_Petch',sans-serif] font-black text-xl italic tracking-wider text-white drop-shadow">
            FC 27
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onToggleLanguage();
            }}
            className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-2xl border border-white/35 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
          >
            <Globe className="w-3.5 h-3.5 text-[#30d158]" />
            <span>{language === 'ar' ? 'EN' : 'AR'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMusicMuted = soundService.toggleMusicMute();
              setMusicMuted(nextMusicMuted);
              setMuted(soundService.getMuted());
            }}
            className={`p-2 rounded-full backdrop-blur-2xl border transition-all cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] ${
              musicMuted
                ? 'bg-white/12 border-white/25 text-slate-300'
                : 'bg-[#30d158]/25 border-[#30d158]/60 text-[#30d158]'
            }`}
            aria-label="Toggle music"
          >
            <Music className={`w-4 h-4 ${musicMuted ? 'opacity-50' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMuted = soundService.toggleMute();
              setMuted(nextMuted);
              setMusicMuted(soundService.getMusicMuted());
            }}
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-2xl border border-white/35 text-white cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#30d158]" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 sm:px-10 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
          <div className="space-y-1.5">
            <p className="text-xs font-bold tracking-wider uppercase text-[#30d158]">
              {language === 'ar' ? 'ملفات المسيرة المحفوظة' : 'SAVED CAREERS'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white font-['Chakra_Petch',sans-serif]">
              {language === 'ar' ? 'اختر النادي لاستكمال المسيرة' : 'Select a Club to Resume'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              {language === 'ar'
                ? 'جميع الأندية التي بدأت مسيرتك معها محفوظة هنا بتقدّمها وجدولها الكامل.'
                : 'Every club career you have started is saved here with its full squad and season progress.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onStartNewSeason();
            }}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold flex items-center gap-2 self-start sm:self-auto cursor-pointer transition-colors"
          >
            <PlusCircle className="w-4 h-4 text-[#30d158]" />
            <span>{language === 'ar' ? 'بدء مسيرة بنادٍ جديد' : 'Start New Club Career'}</span>
          </button>
        </div>

        {savedCareers.length === 0 ? (
          <div className="rounded-2xl bg-black/50 backdrop-blur-md border border-white/15 p-10 text-center max-w-lg mx-auto my-10 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center mx-auto text-slate-300">
              <Trophy className="w-7 h-7 text-amber-400" />
            </div>
            <h2 className="text-lg font-black text-white">
              {language === 'ar' ? 'لا توجد مسيرات محفوظة حالياً' : 'No Saved Careers Found'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {language === 'ar'
                ? 'اختر أي نادٍ من الدوريات العالمية لبدء مسيرتك التدريبية الأولى وحفظها تلقائياً.'
                : 'Choose any club from world leagues to launch your first career and save it automatically.'}
            </p>
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                onStartNewSeason();
              }}
              className="px-6 py-3 rounded-xl bg-[#30d158] hover:brightness-110 text-black font-black text-xs inline-flex items-center gap-2 cursor-pointer transition-all"
            >
              <Play className="w-4 h-4 fill-black" />
              <span>{language === 'ar' ? 'اختيار نادٍ والبدء' : 'Pick a Club & Start'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {savedCareers.map((save, idx) => {
              const cid = save.careerId || `save_${idx}`;
              const userClub =
                save.teams?.find(t => t.id === save.userTeamId) || save.teams?.[0];
              if (!userClub) return null;

              const sorted = sortLeagueStandings(save.teams || []);
              const rank = Math.max(1, sorted.findIndex(t => t.id === userClub.id) + 1);
              const leagueMeta = getLeagueMeta(save.selectedLeagueId || userClub.leagueId);
              const primaryColor = userClub.color || '#30d158';
              const secondaryColor = userClub.secondaryColor || '#0f172a';
              const isConfirmingDelete = confirmDeleteId === cid;

              return (
                <div
                  key={cid}
                  className="group relative rounded-2xl bg-[#070f24]/85 backdrop-blur-md border border-white/15 hover:border-[#30d158]/70 transition-all overflow-hidden flex flex-col justify-between shadow-[0_14px_38px_rgba(0,0,0,0.45)]"
                >
                  {/* Club Color Top Accent Bar */}
                  <div
                    className="h-1.5 w-full"
                    style={{
                      background: `linear-gradient(90deg, ${primaryColor}, ${secondaryColor})`
                    }}
                  />

                  <div className="p-5 space-y-4 flex-1">
                    {/* Header: Crest, Club Name, League */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border border-white/15 shadow-inner"
                          style={{
                            background: `linear-gradient(135deg, ${primaryColor}35, rgba(10,18,36,0.9))`
                          }}
                        >
                          <CrestBadge
                            value={userClub.badge}
                            alt={language === 'ar' ? userClub.nameAr : userClub.name}
                            className="w-10 h-10"
                            emojiClassName="text-3xl"
                          />
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-lg font-black text-white truncate">
                            {language === 'ar' ? userClub.nameAr : userClub.name}
                          </h2>
                          <p className="text-xs text-slate-300/90 truncate flex items-center gap-1.5 mt-0.5">
                            <span>{leagueMeta.countryFlag}</span>
                            <span className="truncate">
                              {language === 'ar' ? leagueMeta.nameAr : leagueMeta.name}
                            </span>
                          </p>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/10 text-[11px] font-black text-amber-300 shrink-0 font-['Chakra_Petch',sans-serif]">
                        #{rank}
                      </span>
                    </div>

                    {/* Key Career Metrics Grid */}
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl bg-black/35 border border-white/8 px-3 py-2.5">
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-[#30d158]" />
                          <span>{language === 'ar' ? 'الموسم والجولة' : 'Season & Round'}</span>
                        </div>
                        <div className="font-bold text-white mt-1">
                          {language === 'ar'
                            ? `الموسم ${save.currentSeason || 1} · الجولة ${save.currentWeek || 1}`
                            : `S${save.currentSeason || 1} · Round ${save.currentWeek || 1}`}
                        </div>
                      </div>

                      <div className="rounded-xl bg-black/35 border border-white/8 px-3 py-2.5">
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Trophy className="w-3 h-3 text-amber-400" />
                          <span>{language === 'ar' ? 'النقاط والأهداف' : 'Points & Played'}</span>
                        </div>
                        <div className="font-bold text-white mt-1">
                          {language === 'ar'
                            ? `${userClub.stats?.points ?? 0} نقطة · ${userClub.stats?.played ?? 0} لعب`
                            : `${userClub.stats?.points ?? 0} pts · ${userClub.stats?.played ?? 0} MP`}
                        </div>
                      </div>

                      <div className="rounded-xl bg-black/35 border border-white/8 px-3 py-2.5">
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Wallet className="w-3 h-3 text-sky-400" />
                          <span>{language === 'ar' ? 'ميزانية الانتقالات' : 'Transfer Budget'}</span>
                        </div>
                        <div className="font-bold text-[#30d158] mt-1 font-['Chakra_Petch',sans-serif]">
                          €{userClub.transferBudget}M
                        </div>
                      </div>

                      <div className="rounded-xl bg-black/35 border border-white/8 px-3 py-2.5">
                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                          <User className="w-3 h-3 text-purple-400" />
                          <span>{language === 'ar' ? 'المدرب' : 'Manager'}</span>
                        </div>
                        <div className="font-bold text-white mt-1 truncate">
                          {save.managerName || 'يحيى جودة'}
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
                      <span>{formatLastPlayed(save.lastPlayedAt)}</span>
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded bg-white/8 border border-white/10 text-[10px] font-bold"
                          style={{ color: getDifficultyProfile(save.difficulty).badgeColor }}
                        >
                          {language === 'ar'
                            ? getDifficultyProfile(save.difficulty).labelAr
                            : getDifficultyProfile(save.difficulty).labelEn}
                        </span>
                        <span className="font-semibold text-slate-300">
                          {language === 'ar'
                            ? `تقييم ${userClub.rating}`
                            : `OVR ${userClub.rating}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="px-5 pb-5 pt-2 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundService.playClick();
                        onSelectCareer(cid);
                      }}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-[#30d158] hover:brightness-110 active:scale-[0.99] text-black font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-[0_0_20px_rgba(48,209,88,0.22)]"
                    >
                      <Play className="w-3.5 h-3.5 fill-black" />
                      <span>{language === 'ar' ? 'استكمال المسيرة' : 'Resume Career'}</span>
                    </button>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            onDeleteCareer(cid);
                            setConfirmDeleteId(null);
                          }}
                          className="px-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer transition-colors"
                        >
                          {language === 'ar' ? 'تأكيد' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 font-bold text-xs cursor-pointer transition-colors"
                          aria-label="Cancel delete"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setConfirmDeleteId(cid);
                        }}
                        className="p-2.5 rounded-xl bg-white/8 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 cursor-pointer transition-colors"
                        title={language === 'ar' ? 'حذف المسيرة' : 'Delete Career'}
                        aria-label={language === 'ar' ? 'حذف المسيرة' : 'Delete Career'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="relative z-10 max-w-7xl w-full mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-400 border-t border-white/10">
        <span>FC HUB</span>
        <span>
          {language === 'ar'
            ? `${savedCareers.length} مسيرة محفوظة`
            : `${savedCareers.length} saved careers`}
        </span>
      </footer>
    </div>
  );
};
