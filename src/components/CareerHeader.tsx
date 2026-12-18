import React from 'react';
import { Team } from '../types/game';
import { soundService } from '../services/sound';
import { Play, Pause, Calendar, Volume2, VolumeX, Globe, Star, Music } from 'lucide-react';
import { CrestBadge } from './CrestBadge';
import { TransferWindowStatus } from '../utils/transferEngine';

export type CareerTab = 'hub' | 'squad' | 'transfers' | 'training' | 'standings';

interface Props {
  userTeam: Team;
  managerName: string;
  currentWeek: number;
  totalWeeks: number;
  daysUntilMatch: number;
  isAutoAdvancingDays?: boolean;
  activeTab: CareerTab;
  onTabChange: (tab: CareerTab) => void;
  onStartMatch: () => void;
  language: 'ar' | 'en';
  onToggleLanguage: () => void;
  boardConfidence: number;
  activeCupBadge?: string | null;
  transferWindow?: TransferWindowStatus;
}

export const CareerHeader: React.FC<Props> = ({
  userTeam,
  currentWeek,
  daysUntilMatch,
  isAutoAdvancingDays = false,
  activeTab,
  onTabChange,
  onStartMatch,
  language,
  onToggleLanguage,
  boardConfidence,
  activeCupBadge,
  transferWindow
}) => {
  const [muted, setMuted] = React.useState(soundService.getMuted());
  const [musicMuted, setMusicMuted] = React.useState(soundService.getMusicMuted());

  const navItems: { id: CareerTab; labelAr: string; labelEn: string }[] = [
    { id: 'hub', labelAr: 'المركز', labelEn: 'Central' },
    { id: 'squad', labelAr: 'التشكيلة', labelEn: 'Squad' },
    { id: 'transfers', labelAr: 'الانتقالات', labelEn: 'Transfers' },
    { id: 'training', labelAr: 'الأكاديمية', labelEn: 'Academy' },
    { id: 'standings', labelAr: 'المكتب', labelEn: 'Office' }
  ];

  // 5-segment manager rating bar matching FC 26 top-right meter
  const filledSegments = Math.max(1, Math.min(5, Math.round((boardConfidence / 100) * 5)));

  return (
    <header className="bg-white/[0.10] backdrop-blur-2xl backdrop-saturate-150 border-b border-white/25 shadow-[0_12px_32px_rgba(4,10,28,0.28),inset_0_1px_0_rgba(255,255,255,0.35)] select-none font-['Readex_Pro',sans-serif]">
      <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Circular (mc) emblem + L2 Home + Single-Line Text Navigation */}
        <div className="flex items-center gap-5 min-w-0">
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onTabChange('hub');
            }}
            className="flex items-center gap-2.5 group cursor-pointer shrink-0"
            title={language === 'ar' ? 'الرئيسية' : 'Home'}
          >
            <div className="w-9 h-9 rounded-full border-2 border-white/85 flex items-center justify-center font-['Chakra_Petch',sans-serif] font-black text-xs italic tracking-tighter text-white group-hover:bg-white group-hover:text-black transition-colors">
              mc
            </div>
            <div className="hidden sm:flex flex-col items-center leading-none">
              <span className="px-1.5 py-[1px] rounded bg-white/15 text-[9px] font-mono text-slate-300 mb-0.5">
                L2
              </span>
              <span className="text-xs font-extrabold text-white whitespace-nowrap">
                {language === 'ar' ? 'الرئيسية' : 'Home'}
              </span>
            </div>
          </button>

          {/* Horizontal Clean Text Links (L1 / R1 switcher aesthetic) */}
          <nav className="hidden lg:flex items-center gap-5">
            <span className="px-1.5 py-0.5 rounded bg-white/12 text-[9px] font-mono text-slate-300 shrink-0">
              L1 · R1
            </span>
            {navItems.map(item => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    onTabChange(item.id);
                  }}
                  className={`py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer relative flex items-center gap-1.5 ${
                    isActive
                      ? 'text-white font-extrabold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <span>{language === 'ar' ? item.labelAr : item.labelEn}</span>
                  {item.id === 'transfers' && transferWindow && (
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-black leading-none whitespace-nowrap ${
                        transferWindow.isDeadlineWeek
                          ? 'bg-[#d4ff00] text-black'
                          : transferWindow.isOpen
                            ? 'bg-[#30d158]/20 text-[#30d158] border border-[#30d158]/40'
                            : 'bg-white/10 text-slate-400 border border-white/10'
                      }`}
                    >
                      {transferWindow.isDeadlineWeek
                        ? language === 'ar'
                          ? 'أيام أخيرة'
                          : 'Deadline'
                        : transferWindow.isOpen
                          ? language === 'ar'
                            ? 'مفتوح'
                            : 'Open'
                          : language === 'ar'
                            ? 'مغلق'
                            : 'Closed'}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#30d158]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Club Crest + Name + Segmented Green Confidence Meter + Actions */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {/* Club Identity + Green Rating Bar (exact FC 26 top-right corner) */}
          <div className="hidden sm:flex items-center gap-2.5">
            <CrestBadge
              value={userTeam.badge}
              alt={userTeam.name}
              className="w-7 h-7"
              emojiClassName="text-xl"
            />
            <div className="flex flex-col">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-white leading-tight">
                <span className="truncate max-w-[125px]">
                  {language === 'ar' ? userTeam.nameAr : userTeam.name}
                </span>
                <span className="text-[11px] font-mono text-[#d4ff00] tabular-nums">
                  €{userTeam.transferBudget}M
                </span>
              </div>
              <div className="flex items-center gap-1 mt-1">
                {[1, 2, 3, 4, 5].map(seg => (
                  <span
                    key={seg}
                    className={`h-1.5 w-4 rounded-[1px] ${
                      seg <= filledSegments ? 'bg-[#30d158]' : 'bg-white/20'
                    }`}
                  />
                ))}
                <span className="w-3.5 h-3.5 rounded-full border border-[#d4ff00]/70 flex items-center justify-center ms-0.5">
                  <Star className="w-2 h-2 text-[#d4ff00] fill-[#d4ff00]" />
                </span>
              </div>
            </div>
          </div>

          <div className="h-6 w-[1px] bg-white/10 hidden sm:block" />

          {/* Compact Utility Buttons */}
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onToggleLanguage();
            }}
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 flex items-center justify-center text-slate-200 cursor-pointer transition-colors"
            title={language === 'ar' ? 'English' : 'العربية'}
          >
            <Globe className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMusicMuted = soundService.toggleMusicMute();
              setMusicMuted(nextMusicMuted);
              setMuted(soundService.getMuted());
            }}
            className={`w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
              musicMuted
                ? 'bg-white/8 hover:bg-white/15 border-white/15 text-slate-400'
                : 'bg-[#30d158]/15 hover:bg-[#30d158]/25 border-[#30d158]/40 text-[#30d158]'
            }`}
            title={
              language === 'ar'
                ? musicMuted
                  ? 'تشغيل الموسيقى'
                  : 'كتم الموسيقى'
                : musicMuted
                  ? 'Play Music'
                  : 'Mute Music'
            }
          >
            <Music className={`w-3.5 h-3.5 ${musicMuted ? 'opacity-50' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMuted = soundService.toggleMute();
              setMuted(nextMuted);
              setMusicMuted(soundService.getMusicMuted());
            }}
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 flex items-center justify-center text-slate-200 cursor-pointer transition-colors"
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#30d158]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onStartMatch();
            }}
            className={`px-3.5 py-1.5 text-xs font-extrabold text-black rounded-full transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
              isAutoAdvancingDays
                ? 'bg-[#d4ff00] hover:bg-white shadow-[0_0_18px_rgba(212,255,0,0.4)]'
                : daysUntilMatch > 0
                  ? 'bg-white/90 hover:bg-[#d4ff00]'
                  : activeCupBadge
                    ? 'bg-[#38bdf8] hover:bg-white'
                    : 'bg-[#30d158] hover:bg-[#d4ff00]'
            }`}
          >
            {isAutoAdvancingDays ? (
              <Pause className="w-3.5 h-3.5 fill-black" />
            ) : daysUntilMatch > 0 ? (
              <Calendar className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-black" />
            )}
            <span>
              {isAutoAdvancingDays
                ? language === 'ar'
                  ? daysUntilMatch > 0
                    ? `يتقدّم تلقائياً (-${daysUntilMatch}ي) · إيقاف`
                    : 'وصلنا ليوم المباراة...'
                  : daysUntilMatch > 0
                    ? `Advancing (-${daysUntilMatch}d) · Stop`
                    : 'Matchday...'
                : daysUntilMatch > 0
                  ? language === 'ar'
                    ? `تقدّم للمباراة (-${daysUntilMatch} يوم)`
                    : `Advance (-${daysUntilMatch}d)`
                  : activeCupBadge
                    ? `${activeCupBadge} ${language === 'ar' ? 'تقدّم للمباراة' : 'Matchday'}`
                    : language === 'ar'
                      ? `تقدّم للمباراة (ج${currentWeek})`
                      : `Matchday (W${currentWeek})`}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Compact Nav Strip */}
      <nav className="flex lg:hidden items-center gap-4 px-4 pb-2.5 overflow-x-auto border-t border-white/5 pt-2">
        {navItems.map(item => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundService.playClick();
                onTabChange(item.id);
              }}
              className={`py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border-b-2 flex items-center gap-1.5 ${
                isActive
                  ? 'text-white border-[#30d158]'
                  : 'text-slate-400 border-transparent'
              }`}
            >
              <span>{language === 'ar' ? item.labelAr : item.labelEn}</span>
              {item.id === 'transfers' && transferWindow && (
                <span
                  className={`w-2 h-2 rounded-full ${
                    transferWindow.isDeadlineWeek
                      ? 'bg-[#d4ff00]'
                      : transferWindow.isOpen
                        ? 'bg-[#30d158]'
                        : 'bg-slate-500'
                  }`}
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
