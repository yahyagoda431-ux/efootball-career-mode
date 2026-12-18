import React, { useState, useEffect, useMemo } from 'react';
import { Team, CustomClubConfig, DifficultyLevel } from '../types/game';
import { WORLD_LEAGUES } from '../data/initialTeams';
import { EUROPEAN_AND_GLOBAL_TOURNAMENTS } from '../data/tournaments';
import { DIFFICULTY_ORDER, getDifficultyProfile } from '../utils/difficulty';
import { soundService } from '../services/sound';
import { CrestBadge } from './CrestBadge';
import {
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Globe,
  PlusCircle,
  DollarSign,
  Palette,
  X,
  Star,
  Check,
  RotateCcw,
  Trophy,
  Music
} from 'lucide-react';

interface Props {
  teams: Team[];
  onStartNewCareer: (teamId: string, managerName: string, difficulty: DifficultyLevel) => void;
  onCreateCustomClub: (config: CustomClubConfig, managerName: string, difficulty: DifficultyLevel) => void;
  onContinueCareer?: () => void;
  onBackToMenu?: () => void;
  initialCustomClub?: boolean;
  hasExistingSave: boolean;
  language: 'ar' | 'en';
  onToggleLanguage: () => void;
}

const CREST_ICONS = ['🦅', '👑', '⚡', '🦁', '⚔️', '🛡️', '🌙', '🐉', '🦈', '🏆', '🔥', '🐺'];

const COLOR_PRESETS = [
  { nameAr: 'أزرق ملكي وذهبي', nameEn: 'Royal Navy & Gold', primary: '#0a192f', secondary: '#f59e0b' },
  { nameAr: 'قرمزي وأسود', nameEn: 'Crimson & Black', primary: '#991b1b', secondary: '#18181b' },
  { nameAr: 'زمردي وأبيض', nameEn: 'Emerald & White', primary: '#065f46', secondary: '#ffffff' },
  { nameAr: 'سيان وبنفسجي', nameEn: 'Cyan & Violet', primary: '#06b6d4', secondary: '#7c3aed' },
  { nameAr: 'ذهبي وأسود', nameEn: 'Gold & Obsidian', primary: '#eab308', secondary: '#09090b' },
  { nameAr: 'كحلي وسماوي', nameEn: 'Blue & Sky', primary: '#1e3a8a', secondary: '#38bdf8' }
];

function getStarCount(rating: number): number {
  if (rating >= 87) return 5;
  if (rating >= 83) return 4.5;
  if (rating >= 79) return 4;
  if (rating >= 75) return 3.5;
  if (rating >= 71) return 3;
  return 2.5;
}

export const TitleScreen: React.FC<Props> = ({
  teams,
  onStartNewCareer,
  onCreateCustomClub,
  onContinueCareer,
  onBackToMenu,
  initialCustomClub = false,
  hasExistingSave,
  language,
  onToggleLanguage
}) => {
  // Default to Premier League or first league with teams so the iconic Live Start Points table shines immediately
  const [activeLeagueIdx, setActiveLeagueIdx] = useState<number>(() => {
    const eplIdx = WORLD_LEAGUES.findIndex(l => l.id === 'league_epl');
    return eplIdx !== -1 ? eplIdx : 0;
  });
  const [rightTab, setRightTab] = useState<'league' | 'cups'>('league');
  const [isCreatingCustom, setIsCreatingCustom] = useState<boolean>(initialCustomClub);

  useEffect(() => {
    setIsCreatingCustom(Boolean(initialCustomClub));
  }, [initialCustomClub]);

  const activeLeague = WORLD_LEAGUES[activeLeagueIdx] || WORLD_LEAGUES[0];
  const prevLeague = WORLD_LEAGUES[(activeLeagueIdx - 1 + WORLD_LEAGUES.length) % WORLD_LEAGUES.length];
  const nextLeague = WORLD_LEAGUES[(activeLeagueIdx + 1) % WORLD_LEAGUES.length];

  const leagueClubs = useMemo(() => {
    return teams
      .filter(t => t.leagueId === activeLeague.id)
      .sort((a, b) => b.rating - a.rating);
  }, [teams, activeLeague.id]);

  const [selectedTeamId, setSelectedTeamId] = useState<string>(() => {
    const liv = teams.find(t => t.id === 'team_liverpool');
    return liv ? liv.id : teams[0]?.id || 'team_madrid';
  });

  // Keep selected team synchronized when switching leagues
  useEffect(() => {
    if (!leagueClubs.some(c => c.id === selectedTeamId) && leagueClubs.length > 0) {
      setSelectedTeamId(leagueClubs[0].id);
    }
  }, [leagueClubs, selectedTeamId]);

  const selectedTeam =
    leagueClubs.find(t => t.id === selectedTeamId) ||
    leagueClubs[0] ||
    teams[0];

  const [managerName, setManagerName] = useState<string>('يحيى جودة');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('hard');
  const [muted, setMuted] = useState(soundService.getMuted());
  const [musicMuted, setMusicMuted] = useState(soundService.getMusicMuted());

  // Custom Club Creation State
  const [targetLeagueId, setTargetLeagueId] = useState<string>(activeLeague.id || 'league_saudi');
  const [customNameAr, setCustomNameAr] = useState('صقور المجد');
  const [customNameEn, setCustomNameEn] = useState('Glory Falcons FC');
  const [customShortName, setCustomShortName] = useState('GLO');
  const [customCity, setCustomCity] = useState('الرياض');
  const [customStadium, setCustomStadium] = useState('استاد الأساطير الدولي');
  const [customBadge, setCustomBadge] = useState('🦅');
  const [customColor, setCustomColor] = useState('#0a192f');
  const [customSecondaryColor, setCustomSecondaryColor] = useState('#f59e0b');
  const [customBudget, setCustomBudget] = useState<number>(180);

  const cycleLeague = (dir: -1 | 1) => {
    soundService.playClick();
    setActiveLeagueIdx(prev => (prev + dir + WORLD_LEAGUES.length) % WORLD_LEAGUES.length);
  };

  const cycleClub = (dir: -1 | 1) => {
    if (leagueClubs.length === 0) return;
    soundService.playClick();
    const currentIdx = leagueClubs.findIndex(c => c.id === selectedTeam?.id);
    const nextIdx = (Math.max(0, currentIdx) + dir + leagueClubs.length) % leagueClubs.length;
    setSelectedTeamId(leagueClubs[nextIdx].id);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (isCreatingCustom) {
        if (e.key === 'Escape') {
          soundService.playClick();
          setIsCreatingCustom(false);
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        cycleClub(language === 'ar' ? 1 : -1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        cycleClub(language === 'ar' ? -1 : 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handleAdvanceExisting = () => {
    if (!selectedTeam) return;
    soundService.playSuccess();
    onStartNewCareer(selectedTeam.id, managerName.trim() || 'Manager', difficulty);
  };

  const handleLaunchCustom = () => {
    soundService.playSuccess();
    const config: CustomClubConfig = {
      name: customNameEn.trim() || 'Custom FC',
      nameAr: customNameAr.trim() || 'النادي المخصص',
      shortName: (customShortName.trim() || 'CUS').toUpperCase(),
      city:
        customCity.trim() ||
        (targetLeagueId === 'league_saudi'
          ? 'الرياض'
          : targetLeagueId === 'league_egypt'
            ? 'القاهرة'
            : targetLeagueId === 'league_epl'
              ? 'لندن'
              : targetLeagueId === 'league_portugal'
                ? 'لشبونة'
                : 'مدريد'),
      stadium: customStadium.trim() || 'استاد النجوم',
      badge: customBadge,
      color: customColor,
      secondaryColor: customSecondaryColor,
      transferBudget: customBudget,
      squadTier: 'rookie',
      targetLeagueId
    };
    onCreateCustomClub(config, managerName.trim() || 'Manager', difficulty);
  };

  const starValue = getStarCount(selectedTeam?.rating || 78);

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="relative min-h-screen w-full overflow-x-hidden bg-transparent text-white select-none font-['Readex_Pro',sans-serif] flex flex-col justify-between"
    >
      {/* Subtle Liquid-Glass Ambient Light Beams */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute inset-y-0 right-0 w-[42%] opacity-25"
          style={{
            background:
              'linear-gradient(125deg, transparent 35%, rgba(255,255,255,0.08) 50%, transparent 65%)'
          }}
        />
        <div
          className="absolute inset-y-0 left-0 w-[35%] opacity-20"
          style={{
            background:
              'linear-gradient(55deg, transparent 35%, rgba(48,209,88,0.10) 52%, transparent 70%)'
          }}
        />
      </div>

      {/* TOP BAR: Live League Timeline Stepper + Language / Audio Controls */}
      <header className="relative z-10 w-full border-b border-white/25 bg-white/10 backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          {/* Brand Title + Back to Main Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            {onBackToMenu && (
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  onBackToMenu();
                }}
                className="px-2.5 py-1 rounded-md bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-bold text-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                <span>{language === 'ar' ? 'رجوع' : 'Back'}</span>
              </button>
            )}
            <span className="font-['Chakra_Petch',sans-serif] font-black text-base tracking-wider text-white whitespace-nowrap">
              eFOOTBALL 26
            </span>
          </div>

          {/* 3-Stop Interactive League Timeline Stepper (mirrors EA FC timeline header) */}
          <div className="flex items-center gap-3 sm:gap-8 min-w-0">
            <button
              type="button"
              onClick={() => cycleLeague(-1)}
              className="p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
              aria-label="Previous league"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>

            <button
              type="button"
              onClick={() => cycleLeague(-1)}
              className="hidden md:block text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors truncate max-w-[165px] cursor-pointer"
            >
              {language === 'ar' ? prevLeague.nameAr : prevLeague.name.toUpperCase()}
            </button>

            <div className="relative flex flex-col items-center shrink-0">
              <span className="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#30d158] mb-0.5" />
              <span className="text-xs sm:text-sm font-bold tracking-wide text-white whitespace-nowrap">
                {language === 'ar' ? activeLeague.nameAr : activeLeague.name.toUpperCase()}
              </span>
            </div>

            <button
              type="button"
              onClick={() => cycleLeague(1)}
              className="hidden md:block text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors truncate max-w-[165px] cursor-pointer"
            >
              {language === 'ar' ? nextLeague.nameAr : nextLeague.name.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={() => cycleLeague(1)}
              className="p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
              aria-label="Next league"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>

          {/* Language & Mute */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                onToggleLanguage();
              }}
              className="px-2.5 py-1 rounded-md bg-white/8 hover:bg-white/15 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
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
              className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                musicMuted
                  ? 'bg-white/8 hover:bg-white/15 border-white/10 text-slate-400'
                  : 'bg-[#30d158]/15 hover:bg-[#30d158]/25 border-[#30d158]/40 text-[#30d158]'
              }`}
              aria-label={musicMuted ? 'Play background music' : 'Mute background music'}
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
              <Music className={`w-4 h-4 ${musicMuted ? 'opacity-50' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                const nextMuted = soundService.toggleMute();
                setMuted(nextMuted);
                setMusicMuted(soundService.getMusicMuted());
              }}
              className="p-1.5 rounded-md bg-white/8 hover:bg-white/15 border border-white/10 text-slate-200 cursor-pointer transition-colors"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-[#30d158]" />}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT STAGE */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-6 flex items-center">
        {!isCreatingCustom ? (
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* LEFT COLUMN: Mode Toggle + Country Label + Crisp White Club Showcase Card + League Switcher */}
            <div className="lg:col-span-4 flex flex-col items-center space-y-4">
              {/* Top Mode Switcher (mirrors MEN'S / WOMEN'S strip) */}
              <div className="flex items-center gap-6 text-xs font-bold tracking-wider uppercase border-b border-white/10 pb-2 w-full justify-center">
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setIsCreatingCustom(false);
                  }}
                  className="flex items-center gap-1.5 text-white cursor-pointer whitespace-nowrap"
                >
                  <span className="w-4 h-4 rounded-full bg-[#30d158] text-black flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                  <span>{language === 'ar' ? 'الأندية الرسمية' : 'LICENSED CLUBS'}</span>
                </button>

                <span className="h-3.5 w-[1px] bg-white/15" />

                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setTargetLeagueId(activeLeague.id);
                    setIsCreatingCustom(true);
                  }}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  {language === 'ar' ? 'تأسيس نادٍ جديد' : 'CREATE NEW CLUB'}
                </button>
              </div>

              {/* Country Label Above White Card */}
              <div className="text-xs font-extrabold tracking-[0.2em] uppercase text-white/90 flex items-center gap-2">
                <span>{activeLeague.countryFlag}</span>
                <span>{language === 'ar' ? activeLeague.countryAr : activeLeague.country.toUpperCase()}</span>
              </div>

              {/* CRISP FROSTED LIGHT-GLASS CLUB SHOWCASE CARD */}
              {selectedTeam && (
                <div className="no-glass w-full max-w-[330px] bg-white/85 backdrop-blur-2xl backdrop-saturate-150 border border-white/80 text-[#111827] rounded-3xl px-5 py-6 shadow-[0_28px_70px_rgba(4,10,28,0.45),inset_0_2px_1px_rgba(255,255,255,0.95)] flex flex-col items-center justify-between min-h-[275px] relative">
                  {/* Club Name Header */}
                  <h2 className="text-base sm:text-lg font-black tracking-wider uppercase text-center text-[#111827] truncate max-w-[240px]">
                    {language === 'ar' ? selectedTeam.nameAr : selectedTeam.name}
                  </h2>

                  {/* Crest with Left / Right Club Navigation Arrows */}
                  <div className="w-full flex items-center justify-between my-3">
                    <button
                      type="button"
                      onClick={() => cycleClub(language === 'ar' ? 1 : -1)}
                      className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#111827] transition-colors cursor-pointer"
                      aria-label="Previous club"
                    >
                      <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
                    </button>

                    <div className="flex items-center justify-center">
                      <CrestBadge
                        value={selectedTeam.badge}
                        alt={selectedTeam.name}
                        className="w-28 h-28 sm:w-32 sm:h-32 drop-shadow-md"
                        emojiClassName="text-6xl"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => cycleClub(language === 'ar' ? -1 : 1)}
                      className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#111827] transition-colors cursor-pointer"
                      aria-label="Next club"
                    >
                      <ChevronRight className="w-5 h-5 rtl:rotate-180" />
                    </button>
                  </div>

                  {/* 5-Star Rating + Clean Unboxed Club Metrics */}
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="flex items-center gap-1" aria-label={`Club rating ${starValue} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map(idx => {
                        const filled = starValue >= idx;
                        const half = !filled && starValue >= idx - 0.5;
                        return (
                          <Star
                            key={idx}
                            className={`w-4 h-4 ${
                              filled
                                ? 'text-amber-500 fill-amber-500'
                                : half
                                  ? 'text-amber-500 fill-amber-500/50'
                                  : 'text-slate-300 fill-slate-300'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <div className="text-[11px] font-mono font-bold text-slate-500 tabular-nums flex items-center gap-2">
                      <span>OVR {selectedTeam.rating}</span>
                      <span>·</span>
                      <span>€{selectedTeam.transferBudget}M</span>
                    </div>
                  </div>
                </div>
              )}

              {/* League Name Label Below White Card with Quick League Switchers */}
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => cycleLeague(-1)}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Previous league"
                >
                  <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                </button>
                <div className="flex items-center gap-2">
                  <CrestBadge
                    value={activeLeague.logo}
                    alt={activeLeague.name}
                    className="w-5 h-5"
                    emojiClassName="text-sm"
                  />
                  <span className="text-sm font-black tracking-wider uppercase text-white">
                    {language === 'ar' ? activeLeague.nameAr : activeLeague.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => cycleLeague(1)}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Next league"
                >
                  <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>

              {/* Compact Manager Name & Difficulty Inline Row */}
              <div className="w-full max-w-[330px] pt-2 border-t border-white/10 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-slate-400 shrink-0">
                    {language === 'ar' ? 'المدرب:' : 'Manager:'}
                  </label>
                  <input
                    type="text"
                    value={managerName}
                    onChange={e => setManagerName(e.target.value)}
                    className="flex-1 bg-white/6 border border-white/12 focus:border-[#30d158] focus:outline-none rounded-lg px-2.5 py-1 text-xs text-white font-semibold"
                    placeholder={language === 'ar' ? 'يحيى جودة' : 'Manager Name'}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {DIFFICULTY_ORDER.map(lvl => {
                      const prof = getDifficultyProfile(lvl);
                      const isActive = difficulty === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            setDifficulty(lvl);
                          }}
                          className={`py-1 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer ${
                            isActive
                              ? lvl === 'legend'
                                ? 'bg-rose-500 text-white border-rose-400'
                                : lvl === 'hard'
                                ? 'bg-amber-400 text-black border-amber-300'
                                : 'bg-[#30d158] text-black border-[#30d158]'
                              : 'bg-white/5 text-slate-300 border-white/10 hover:border-white/25'
                          }`}
                        >
                          {language === 'ar' ? prof.labelAr : prof.labelEn}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-400 leading-snug text-center">
                    {language === 'ar'
                      ? getDifficultyProfile(difficulty).descAr
                      : getDifficultyProfile(difficulty).descEn}
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: L1 League | Cups R1 + Clean Hairline Standings/Club Selector Table */}
            <div className="lg:col-span-8 flex flex-col">
              {/* L1 / League / Cups / R1 Header Tabs */}
              <div className="flex items-center justify-center gap-4 mb-4">
                <span className="px-2 py-0.5 rounded bg-white/15 text-[10px] font-mono font-bold text-slate-200">
                  L1
                </span>

                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setRightTab('league');
                  }}
                  className={`text-sm font-bold px-2 py-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    rightTab === 'league'
                      ? 'text-white border-[#30d158]'
                      : 'text-slate-400 border-transparent hover:text-slate-200'
                  }`}
                >
                  {language === 'ar' ? 'الدوري' : 'League'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setRightTab('cups');
                  }}
                  className={`text-sm font-bold px-2 py-1 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    rightTab === 'cups'
                      ? 'text-white border-[#30d158]'
                      : 'text-slate-400 border-transparent hover:text-slate-200'
                  }`}
                >
                  {language === 'ar' ? 'البطولات' : 'Cups'}
                </button>

                <span className="px-2 py-0.5 rounded bg-white/15 text-[10px] font-mono font-bold text-slate-200">
                  R1
                </span>
              </div>

              {/* Clean Hairline Table (mirrors screenshot right table) */}
              {rightTab === 'league' ? (
                <div className="w-full overflow-hidden">
                  {/* Table Header */}
                  <div className="grid grid-cols-12 px-3 py-2 text-[11px] font-semibold text-slate-400 border-b border-white/15">
                    <div className="col-span-1 text-center">{language === 'ar' ? '#' : 'Pos'}</div>
                    <div className="col-span-6">{language === 'ar' ? 'النادي' : 'Club'}</div>
                    <div className="col-span-2 text-center">{language === 'ar' ? 'القوة' : 'OVR'}</div>
                    <div className="col-span-1 text-center">{language === 'ar' ? 'الميزانية' : '€M'}</div>
                    <div className="col-span-2 text-center">{language === 'ar' ? 'الخصم التالي' : 'Next Fixture'}</div>
                  </div>

                  {/* Table Body Rows */}
                  <div className="max-h-[410px] overflow-y-auto divide-y divide-white/10">
                    {leagueClubs.map((club, index) => {
                      const isSelected = club.id === selectedTeam?.id;
                      const opponent =
                        leagueClubs[(index + 1) % leagueClubs.length] || club;
                      return (
                        <button
                          key={club.id}
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            setSelectedTeamId(club.id);
                          }}
                          className={`w-full grid grid-cols-12 items-center px-3 py-3 text-start transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-white/10'
                              : 'hover:bg-white/5'
                          }`}
                        >
                          <div className="col-span-1 text-center text-xs font-mono text-slate-300 tabular-nums">
                            {index + 1}
                          </div>

                          <div className="col-span-6 flex items-center gap-3 min-w-0">
                            <CrestBadge
                              value={club.badge}
                              alt={club.name}
                              className="w-6 h-6 shrink-0"
                              emojiClassName="text-lg"
                            />
                            <span className="text-xs sm:text-sm font-extrabold tracking-wide uppercase text-white truncate">
                              {language === 'ar' ? club.nameAr : club.name}
                            </span>
                            {isSelected && (
                              <span className="w-4 h-4 rounded-full bg-[#30d158] text-black flex items-center justify-center shrink-0">
                                <Star className="w-2.5 h-2.5 fill-black" />
                              </span>
                            )}
                          </div>

                          <div className="col-span-2 text-center text-xs sm:text-sm font-mono font-bold text-slate-200 tabular-nums">
                            {club.rating}
                          </div>

                          <div className="col-span-1 text-center text-xs font-mono font-bold text-white tabular-nums">
                            {club.transferBudget}
                          </div>

                          <div className="col-span-2 flex items-center justify-center">
                            <CrestBadge
                              value={opponent.badge}
                              alt={opponent.name}
                              className="w-6 h-6"
                              emojiClassName="text-base"
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* CUPS TAB: European & Global Tournaments List */
                <div className="w-full overflow-hidden">
                  <div className="grid grid-cols-12 px-3 py-2 text-[11px] font-semibold text-slate-400 border-b border-white/15">
                    <div className="col-span-1 text-center">#</div>
                    <div className="col-span-6">{language === 'ar' ? 'البطولة' : 'Tournament'}</div>
                    <div className="col-span-2 text-center">{language === 'ar' ? 'النطاق' : 'Scope'}</div>
                    <div className="col-span-1 text-center">{language === 'ar' ? 'الفرق' : 'Clubs'}</div>
                    <div className="col-span-2 text-center">{language === 'ar' ? 'الجائزة' : 'Prize'}</div>
                  </div>

                  <div className="divide-y divide-white/10">
                    {EUROPEAN_AND_GLOBAL_TOURNAMENTS.map((cup, idx) => (
                      <div
                        key={cup.id}
                        className="grid grid-cols-12 items-center px-3 py-3.5 hover:bg-white/5 transition-colors"
                      >
                        <div className="col-span-1 text-center text-xs font-mono text-slate-400 tabular-nums">
                          {idx + 1}
                        </div>
                        <div className="col-span-6 flex items-center gap-3 min-w-0">
                          <span className="text-xl shrink-0">{cup.badge}</span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                              {language === 'ar' ? cup.nameAr : cup.name}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {language === 'ar' ? cup.subtitleAr : cup.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="col-span-2 text-center text-xs font-semibold text-slate-300">
                          {cup.scope === 'european'
                            ? language === 'ar'
                              ? 'أوروبية'
                              : 'European'
                            : language === 'ar'
                              ? 'عالمية'
                              : 'Global'}
                        </div>
                        <div className="col-span-1 text-center text-xs font-mono text-slate-200 tabular-nums">
                          {cup.bracketSize}
                        </div>
                        <div className="col-span-2 text-center text-xs font-mono font-bold text-[#30d158] tabular-nums">
                          €{cup.prizeWinner}M
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* CUSTOM CLUB CREATION PANEL (preserved from earlier workflow) */
          <div className="w-full max-w-4xl mx-auto bg-[#0d1217]/95 border border-white/15 rounded-2xl p-6 md:p-8 shadow-2xl max-h-[78vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 mb-5">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-[#30d158]" />
                  <span>{language === 'ar' ? 'تأسيس نادٍ جديد وتحديد الميزانية' : 'Create New Club & Set Budget'}</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {language === 'ar'
                    ? 'اختر الدوري والشعار والألوان وميزانية الانتقالات لبناء ناديك الخاص'
                    : 'Choose your league, crest, colors, and initial transfer budget'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatingCustom(false)}
                className="p-2 rounded-lg bg-white/8 hover:bg-white/15 text-slate-200 cursor-pointer"
                aria-label="Back to clubs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-5">
              {/* Target League */}
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-2">
                  {language === 'ar' ? 'الدوري المستهدف:' : 'Target League:'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {WORLD_LEAGUES.map(league => {
                    const isSelected = targetLeagueId === league.id;
                    return (
                      <button
                        key={league.id}
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setTargetLeagueId(league.id);
                          if (league.id === 'league_saudi') setCustomCity('الرياض');
                          else if (league.id === 'league_egypt') setCustomCity('القاهرة');
                          else if (league.id === 'league_epl') setCustomCity('لندن');
                          else if (league.id === 'league_championship') setCustomCity('برمنغهام');
                          else if (league.id === 'league_laliga') setCustomCity('مدريد');
                          else if (league.id === 'league_bundesliga') setCustomCity('ميونخ');
                          else if (league.id === 'league_seriea') setCustomCity('ميلانو');
                          else if (league.id === 'league_portugal') setCustomCity('لشبونة');
                          else setCustomCity('دبي');
                        }}
                        className={`p-2.5 rounded-xl border text-start transition-colors cursor-pointer flex items-center gap-2 ${
                          isSelected
                            ? 'bg-[#30d158]/15 border-[#30d158] text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <span className="text-lg shrink-0">{league.countryFlag}</span>
                        <span className="text-xs font-bold truncate">
                          {language === 'ar' ? league.nameAr : league.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Club Identity & Preview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="md:col-span-2 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {language === 'ar' ? 'اسم النادي (عربي):' : 'Club Name (Ar):'}
                      </label>
                      <input
                        type="text"
                        value={customNameAr}
                        onChange={e => setCustomNameAr(e.target.value)}
                        className="w-full bg-white/5 border border-white/15 focus:border-[#30d158] focus:outline-none rounded-lg px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {language === 'ar' ? 'اسم النادي (إنجليزي):' : 'Club Name (En):'}
                      </label>
                      <input
                        type="text"
                        value={customNameEn}
                        onChange={e => setCustomNameEn(e.target.value)}
                        className="w-full bg-white/5 border border-white/15 focus:border-[#30d158] focus:outline-none rounded-lg px-3 py-2 text-xs text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {language === 'ar' ? 'الاختصار:' : 'Code:'}
                      </label>
                      <input
                        type="text"
                        maxLength={3}
                        value={customShortName}
                        onChange={e => setCustomShortName(e.target.value.toUpperCase())}
                        className="w-full bg-white/5 border border-white/15 focus:border-[#30d158] focus:outline-none rounded-lg px-3 py-2 text-xs text-white font-mono text-center uppercase"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {language === 'ar' ? 'المدينة:' : 'City:'}
                      </label>
                      <input
                        type="text"
                        value={customCity}
                        onChange={e => setCustomCity(e.target.value)}
                        className="w-full bg-white/5 border border-white/15 focus:border-[#30d158] focus:outline-none rounded-lg px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        {language === 'ar' ? 'الملعب:' : 'Stadium:'}
                      </label>
                      <input
                        type="text"
                        value={customStadium}
                        onChange={e => setCustomStadium(e.target.value)}
                        className="w-full bg-white/5 border border-white/15 focus:border-[#30d158] focus:outline-none rounded-lg px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Crest Icons */}
                  <div className="flex items-center gap-1.5 overflow-x-auto p-1.5 bg-white/5 rounded-xl border border-white/10">
                    {CREST_ICONS.map(crest => (
                      <button
                        key={crest}
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setCustomBadge(crest);
                        }}
                        className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center cursor-pointer shrink-0 ${
                          customBadge === crest
                            ? 'bg-[#30d158]/20 border border-[#30d158]'
                            : 'hover:bg-white/10'
                        }`}
                      >
                        {crest}
                      </button>
                    ))}
                  </div>

                  {/* Color Presets */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {COLOR_PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setCustomColor(preset.primary);
                          setCustomSecondaryColor(preset.secondary);
                        }}
                        className={`p-2 rounded-lg border text-xs flex items-center gap-2 cursor-pointer ${
                          customColor === preset.primary && customSecondaryColor === preset.secondary
                            ? 'border-[#30d158] bg-white/10'
                            : 'border-white/10 bg-white/5'
                        }`}
                      >
                        <Palette className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: preset.primary }}
                        />
                        <span className="truncate text-[11px]">
                          {language === 'ar' ? preset.nameAr : preset.nameEn}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* White Mini Preview Card */}
                <div className="bg-white text-[#111827] rounded-xl p-4 flex flex-col items-center justify-between text-center">
                  <div className="text-xs font-black uppercase tracking-wider truncate max-w-full">
                    {language === 'ar' ? customNameAr : customNameEn}
                  </div>
                  <div
                    className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl border-2 my-3"
                    style={{ backgroundColor: customColor, borderColor: customSecondaryColor }}
                  >
                    {customBadge}
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-600 tabular-nums">
                    {customShortName} · €{customBudget}M
                  </div>
                </div>
              </div>

              {/* Transfer Budget */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-[#30d158]" />
                    <span>{language === 'ar' ? 'ميزانية الانتقالات المبدئية:' : 'Initial Transfer Budget:'}</span>
                  </span>
                  <span className="text-sm font-mono font-black text-[#30d158] tabular-nums">
                    €{customBudget}M
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={500}
                  step={10}
                  value={customBudget}
                  onChange={e => setCustomBudget(Number(e.target.value))}
                  className="w-full accent-[#30d158] cursor-pointer"
                />

                {/* Difficulty Picker inside Custom Club creation */}
                <div className="pt-2 border-t border-white/10 space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-300 block">
                    {language === 'ar' ? 'مستوى الصعوبة:' : 'Career Difficulty:'}
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {DIFFICULTY_ORDER.map(lvl => {
                      const prof = getDifficultyProfile(lvl);
                      const isActive = difficulty === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            setDifficulty(lvl);
                          }}
                          className={`py-1.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer ${
                            isActive
                              ? lvl === 'legend'
                                ? 'bg-rose-500 text-white border-rose-400'
                                : lvl === 'hard'
                                ? 'bg-amber-400 text-black border-amber-300'
                                : 'bg-[#30d158] text-black border-[#30d158]'
                              : 'bg-white/5 text-slate-300 border-white/10 hover:border-white/25'
                          }`}
                        >
                          {language === 'ar' ? prof.labelAr : prof.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreatingCustom(false)}
                  className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
                >
                  {language === 'ar' ? 'رجوع' : 'Back'}
                </button>
                <button
                  type="button"
                  onClick={handleLaunchCustom}
                  className="px-6 py-2.5 rounded-lg bg-[#30d158] hover:brightness-110 text-black font-black text-xs cursor-pointer flex items-center gap-2"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{language === 'ar' ? 'تأسيس النادي وبدء الموسم' : 'Create Club & Start'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* BOTTOM CONSOLE ACTION BAR (mirrors Advance / Back / Cycle / Create New Club) */}
      <footer className="relative z-10 w-full glass-footer-dock">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5 sm:gap-7">
            {/* Primary Action: Advance / Start Career */}
            {!isCreatingCustom && (
              <button
                type="button"
                onClick={handleAdvanceExisting}
                className="flex items-center gap-2.5 text-sm font-extrabold text-white hover:text-[#30d158] transition-colors cursor-pointer group whitespace-nowrap"
              >
                <span className="w-6 h-6 rounded-full bg-white text-black group-hover:bg-[#30d158] flex items-center justify-center text-xs font-black transition-colors">
                  ✕
                </span>
                <span>{language === 'ar' ? 'بدء المسيرة' : 'Advance'}</span>
              </button>
            )}

            {/* Continue Saved Career (if save exists) */}
            {hasExistingSave && onContinueCareer && (
              <button
                type="button"
                onClick={() => {
                  soundService.playSuccess();
                  onContinueCareer();
                }}
                className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-200 hover:text-[#30d158] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="w-6 h-6 rounded-full bg-white/15 border border-white/25 flex items-center justify-center">
                  <RotateCcw className="w-3 h-3" />
                </span>
                <span>{language === 'ar' ? 'متابعة المسيرة' : 'Continue'}</span>
              </button>
            )}

            {/* Cycle Leagues */}
            {!isCreatingCustom && (
              <button
                type="button"
                onClick={() => cycleLeague(1)}
                className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="px-1.5 py-0.5 rounded bg-white/15 text-[10px] font-mono">
                  L2 / R2
                </span>
                <span>{language === 'ar' ? 'تبديل الدوري' : 'Cycle Leagues'}</span>
              </button>
            )}

            {/* Create New Club */}
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setTargetLeagueId(activeLeague.id);
                setIsCreatingCustom(v => !v);
              }}
              className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-300 hover:text-[#30d158] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="w-6 h-6 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-[10px] font-mono">
                ▢
              </span>
              <span>
                {isCreatingCustom
                  ? language === 'ar'
                    ? 'عرض الأندية'
                    : 'Back to Clubs'
                  : language === 'ar'
                    ? 'إنشاء نادٍ جديد'
                    : 'Create New Club'}
              </span>
            </button>
          </div>

          <div className="text-[11px] font-mono text-slate-400 hidden sm:block">
            {language === 'ar'
              ? `${WORLD_LEAGUES.length} دوريات · ${teams.length} نادٍ مرخص`
              : `${WORLD_LEAGUES.length} Leagues · ${teams.length} Licensed Clubs`}
          </div>
        </div>
      </footer>
    </div>
  );
};
