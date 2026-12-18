import React, { useState, useMemo, useEffect } from 'react';
import { Team, Fixture, CareerSave, TournamentId, DifficultyLevel, BoardContract } from '../types/game';
import { getLeagueMeta } from '../data/leagueRules';
import { getDifficultyProfile } from '../utils/difficulty';
import { loadCsvDatabase, CsvDatabaseSnapshot } from '../services/csvDatabase';
import { soundService } from '../services/sound';
import { TransferWindowStatus } from '../utils/transferEngine';
import { CrestBadge } from './CrestBadge';
import {
  Mail,
  Users,
  Monitor,
  Heart,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Mic,
  CheckCircle2,
  Calendar,
  UserPlus,
  Trophy,
  Pause,
  Play,
  Flame,
  Briefcase,
  FileSignature,
  Lock,
  Unlock
} from 'lucide-react';

interface Props {
  userTeam: Team;
  teams: Team[];
  nextFixture: Fixture | undefined;
  opponentTeam: Team | undefined;
  currentWeek: number;
  totalWeeks: number;
  daysUntilMatch: number;
  calendarDayOffset: number;
  isAutoAdvancingDays?: boolean;
  boardConfidence: number;
  fanLoyalty: number;
  difficulty: DifficultyLevel;
  boardContract?: BoardContract;
  unreadBoardCount?: number;
  jobOffersCount?: number;
  onOpenBoardInbox: (initialTab?: 'messages' | 'offers') => void;
  news: CareerSave['news'];
  language: 'ar' | 'en';
  onStartMatch: () => void;
  onOpenPressConference: () => void;
  onNavigateToTab: (tab: 'squad' | 'transfers' | 'training' | 'standings') => void;
  activeCupContext?: {
    tournamentId: TournamentId;
    tournamentNameAr: string;
    tournamentNameEn: string;
    roundNameAr: string;
    roundNameEn: string;
    badge: string;
    accentColor?: string;
    backdropImage?: string;
    opponent: Team;
    isDueNow: boolean;
  } | null;
  onOpenCupBracket?: () => void;
  transferWindow?: TransferWindowStatus;
  homeBackdropImage?: string;
}

export const ClubHub: React.FC<Props> = ({
  userTeam,
  teams,
  nextFixture,
  opponentTeam,
  currentWeek,
  totalWeeks,
  daysUntilMatch,
  calendarDayOffset,
  isAutoAdvancingDays = false,
  boardConfidence,
  difficulty,
  boardContract,
  unreadBoardCount = 0,
  jobOffersCount = 0,
  onOpenBoardInbox,
  news,
  language,
  onStartMatch,
  onOpenPressConference,
  onNavigateToTab,
  activeCupContext,
  onOpenCupBracket,
  transferWindow,
  homeBackdropImage = '/assets/backgrounds/career_bg_orange.jpg'
}) => {
  const [selectedTaskIndex, setSelectedTaskIndex] = useState<number>(0);
  const [activeNewsIndex, setActiveNewsIndex] = useState<number>(0);
  const [newsDragOffset, setNewsDragOffset] = useState<number>(0);
  const newsSwipeRef = React.useRef<{ startX: number; startY: number; active: boolean } | null>(null);
  const [csvSnapshot, setCsvSnapshot] = useState<CsvDatabaseSnapshot | null>(null);

  // Load CSV data silently in the background to enrich world news & matchday reports
  useEffect(() => {
    let mounted = true;
    loadCsvDatabase()
      .then(db => {
        if (mounted) setCsvSnapshot(db);
      })
      .catch(() => {
        // Optional enrichment; degrade gracefully
      });
    return () => {
      mounted = false;
    };
  }, []);

  const currentLeague = useMemo(
    () => getLeagueMeta(userTeam.leagueId),
    [userTeam.leagueId]
  );

  // Compute live league standings rank
  const rankedTeams = useMemo(() => {
    const pool = teams.length > 0 ? teams : [userTeam];
    return [...pool].sort((a, b) => {
      if (b.stats.points !== a.stats.points) return b.stats.points - a.stats.points;
      const gdA = a.stats.goalsFor - a.stats.goalsAgainst;
      const gdB = b.stats.goalsFor - b.stats.goalsAgainst;
      if (gdB !== gdA) return gdB - gdA;
      return b.rating - a.rating;
    });
  }, [teams, userTeam]);

  const userRank = Math.max(1, rankedTeams.findIndex(t => t.id === userTeam.id) + 1);

  // Build social feed carousel combining club news + live CSV world football context
  const mediaFeed = useMemo(() => {
    const items = [...news];
    if (opponentTeam) {
      items.push({
        id: 'hub_next_clash',
        week: currentWeek,
        headlineAr: `العد التنازلي: مواجهة ${userTeam.nameAr} ضد ${opponentTeam.nameAr}`,
        headlineEn: `The beautiful game is back! ${userTeam.name} prepares to face ${opponentTeam.name} in Matchday ${currentWeek}.`,
        detailAr: `ملعب ${
          nextFixture?.homeTeamId === userTeam.id ? userTeam.stadium : opponentTeam.stadium
        } يستعد لاستقبال الجماهير.`,
        detailEn: `All eyes turn to ${
          nextFixture?.homeTeamId === userTeam.id ? userTeam.stadium : opponentTeam.stadium
        } as both sides target three vital points.`,
        category: 'match',
        timestamp: language === 'ar' ? 'اليوم' : 'June 30'
      });
    }
    if (csvSnapshot && csvSnapshot.matches.length > 0) {
      const sampleMatch = csvSnapshot.matches[(currentWeek * 7) % csvSnapshot.matches.length];
      items.push({
        id: 'csv_world_digest',
        week: currentWeek,
        headlineAr: `نشرة الكرة العالمية: ${sampleMatch.homeTeam} ${sampleMatch.homeGoals}-${sampleMatch.awayGoals} ${sampleMatch.awayTeam}`,
        headlineEn: `World Football Digest: ${sampleMatch.homeTeam} ${sampleMatch.homeGoals}-${sampleMatch.awayGoals} ${sampleMatch.awayTeam}`,
        detailAr: `تغطية شاملة من ${csvSnapshot.competitions[currentWeek % Math.max(1, csvSnapshot.competitions.length)]?.name || 'أبرز البطولات'} · ${csvSnapshot.stats.uniquePlayersCount.toLocaleString()}+ لاعب مرصود في شبكة الكشافة.`,
        detailEn: `Global match archive update across ${csvSnapshot.stats.competitionsCount} competitions and ${csvSnapshot.stats.uniquePlayersCount.toLocaleString()}+ scouted players.`,
        category: 'award',
        timestamp: sampleMatch.date || 'Today'
      });
    }
    if (items.length < 3) {
      items.push({
        id: 'hub_market_update',
        week: currentWeek,
        headlineAr: `تقرير الإدارة: ميزانية €${userTeam.transferBudget}M جاهزة لدعم ${userTeam.nameAr}`,
        headlineEn: `Board Update: €${userTeam.transferBudget}M available in ${userTeam.name} transfer budget.`,
        detailAr: `الترتيب الحالي #${userRank} · ثقة الإدارة ${boardConfidence}%`,
        detailEn: `Current league rank #${userRank} · Board confidence ${boardConfidence}%`,
        category: 'board',
        timestamp: language === 'ar' ? `الجولة ${currentWeek}` : `Week ${currentWeek}`
      });
    }
    return items;
  }, [news, opponentTeam, currentWeek, nextFixture, userTeam, csvSnapshot, userRank, boardConfidence, language]);

  const safeNewsIdx = activeNewsIndex % Math.max(1, mediaFeed.length);
  const currentHeadline = mediaFeed[safeNewsIdx];

  // Real advancing day-by-day calendar date calculation (starting Jul 01, 2025)
  const formatCalendarDate = (offsetDays: number) => {
    const d = new Date(2025, 6, 1 + offsetDays);
    const weekdaysAr = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const weekdaysEn = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
    const monthsAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const monthsEn = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const dayNum = String(d.getDate()).padStart(2, '0');
    const shortAr = `${weekdaysAr[d.getDay()]} ${dayNum}`;
    const shortEn = `${weekdaysEn[d.getDay()].slice(0, 3)} ${dayNum}`;
    const fullAr = `${weekdaysAr[d.getDay()]}، ${dayNum} ${monthsAr[d.getMonth()]}`;
    const fullEn = `${weekdaysEn[d.getDay()]}, ${monthsEn[d.getMonth()]} ${dayNum}`;
    return { shortAr, shortEn, fullAr, fullEn };
  };

  const todayDate = formatCalendarDate(calendarDayOffset);
  const dateHeader =
    language === 'ar'
      ? `${todayDate.fullAr} · الجولة ${currentWeek}`
      : `${todayDate.fullEn}`;

  // Build 4-day strip leading directly to Matchday (Day offsets 0..daysUntilMatch)
  const totalStripDays = Math.max(3, daysUntilMatch);
  const stripStartOffset = calendarDayOffset - (totalStripDays - daysUntilMatch);
  const calendarDaysStrip = Array.from({ length: totalStripDays + 1 }, (_, idx) => {
    const dayOffset = stripStartOffset + idx;
    const isMatchday = idx === totalStripDays;
    const isToday = dayOffset === calendarDayOffset;
    const isPast = dayOffset < calendarDayOffset;
    return {
      idx,
      isMatchday,
      isToday,
      isPast,
      ...formatCalendarDate(dayOffset)
    };
  });

  const actionTasks: {
    id: string;
    titleAr: string;
    titleEn: string;
    icon: React.ReactNode;
    onTrigger: () => void;
  }[] = [
    {
      id: 'tactics',
      titleAr: `تحديد الرؤية التكتيكية (${userTeam.tactics.formation})`,
      titleEn: 'Select Tactical Vision',
      icon: <Monitor className="w-4 h-4 text-white" />,
      onTrigger: () => onNavigateToTab('squad')
    },
    {
      id: 'squad',
      titleAr: 'لقاء الفريق والتدريب الأكاديمي',
      titleEn: 'Meet Your Squad & Training',
      icon: <Users className="w-4 h-4 text-slate-300" />,
      onTrigger: () => onNavigateToTab('training')
    },
    {
      id: 'transfers',
      titleAr: !transferWindow
        ? `سوق الانتقالات والكشافة العالمية (€${userTeam.transferBudget}M)`
        : transferWindow.isOpen
          ? `${
              transferWindow.windowType === 'summer' ? 'الميركاتو الصيفي' : 'الميركاتو الشتوي'
            } مفتوح (متبقي ${transferWindow.weeksRemaining} ${
              transferWindow.weeksRemaining === 1 ? 'جولة' : 'جولات'
            }) · €${userTeam.transferBudget}M`
          : transferWindow.nextWindowType === 'winter' && transferWindow.nextWindowStartWeek
            ? `سوق الانتقالات مغلق · يفتح الشتوي جولة ${transferWindow.nextWindowStartWeek}`
            : 'سوق الانتقالات مغلق حتى نهاية الموسم',
      titleEn: !transferWindow
        ? 'Transfers & Global Scouting'
        : transferWindow.isOpen
          ? `${
              transferWindow.windowType === 'summer' ? 'Summer' : 'Winter'
            } Window Open (${transferWindow.weeksRemaining}w left) · €${userTeam.transferBudget}M`
          : transferWindow.nextWindowType === 'winter' && transferWindow.nextWindowStartWeek
            ? `Transfer Window Closed · Opens Week ${transferWindow.nextWindowStartWeek}`
            : 'Transfer Window Closed Until Next Season',
      icon: transferWindow?.isOpen ? (
        <Unlock className="w-4 h-4 text-[#30d158]" />
      ) : transferWindow ? (
        <Lock className="w-4 h-4 text-slate-400" />
      ) : (
        <UserPlus className="w-4 h-4 text-slate-300" />
      ),
      onTrigger: () => onNavigateToTab('transfers')
    },
    ...(activeCupContext && onOpenCupBracket
      ? [
          {
            id: 'active_cup',
            titleAr: `${activeCupContext.badge} مشوار ${activeCupContext.tournamentNameAr} (${activeCupContext.roundNameAr})`,
            titleEn: `${activeCupContext.badge} ${activeCupContext.tournamentNameEn} (${activeCupContext.roundNameEn})`,
            icon: <Trophy className="w-4 h-4 text-[#38bdf8]" />,
            onTrigger: onOpenCupBracket
          }
        ]
      : []),
    {
      id: 'board_contract',
      titleAr:
        jobOffersCount > 0
          ? `عقد الإدارة والعروض (${jobOffersCount} ${jobOffersCount === 1 ? 'عرض نادٍ' : 'عروض أندية'})`
          : boardContract
            ? `شروط مجلس الإدارة: ${boardContract.primaryObjective.titleAr}`
            : 'رسائل مجلس الإدارة وعروض الأندية',
      titleEn:
        jobOffersCount > 0
          ? `Board Contract & Job Offers (${jobOffersCount} New)`
          : boardContract
            ? `Board Condition: ${boardContract.primaryObjective.titleEn}`
            : 'Board Messages & Coaching Offers',
      icon:
        jobOffersCount > 0 ? (
          <Briefcase className="w-4 h-4 text-[#d4ff00]" />
        ) : (
          <FileSignature className="w-4 h-4 text-amber-400" />
        ),
      onTrigger: () => onOpenBoardInbox(jobOffersCount > 0 ? 'offers' : 'messages')
    },
    {
      id: 'email',
      titleAr: 'رسالة جديدة من مساعد المدرب · المؤتمر الصحفي',
      titleEn: 'New Email From Assistant Manager',
      icon: <Mail className="w-4 h-4 text-slate-300" />,
      onTrigger: onOpenPressConference
    }
  ];

  const handleCycleNews = (delta: number) => {
    soundService.playClick();
    setActiveNewsIndex(prev => (prev + delta + mediaFeed.length) % mediaFeed.length);
  };

  const handleNewsPointerDown = (clientX: number, clientY: number, target: EventTarget | null) => {
    if (target instanceof HTMLElement && target.closest('button')) return;
    newsSwipeRef.current = { startX: clientX, startY: clientY, active: true };
  };

  const handleNewsPointerMove = (clientX: number, clientY: number) => {
    const swipe = newsSwipeRef.current;
    if (!swipe || !swipe.active) return;
    const dx = clientX - swipe.startX;
    const dy = clientY - swipe.startY;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) {
      setNewsDragOffset(Math.max(-90, Math.min(90, dx * 0.45)));
    }
  };

  const handleNewsPointerEnd = (clientX: number) => {
    const swipe = newsSwipeRef.current;
    newsSwipeRef.current = null;
    if (!swipe || !swipe.active) {
      setNewsDragOffset(0);
      return;
    }
    const dx = clientX - swipe.startX;
    setNewsDragOffset(0);
    if (Math.abs(dx) >= 36 && mediaFeed.length > 1) {
      // Natural swipe direction in both RTL and LTR
      const isNext = language === 'ar' ? dx > 0 : dx < 0;
      handleCycleNews(isNext ? 1 : -1);
    }
  };

  return (
    <div className="min-h-[calc(100vh-65px)] flex flex-col justify-between relative overflow-hidden bg-transparent font-['Readex_Pro',sans-serif]">
      {/* Dynamic Tournament Backdrop or Rotating Career Home Geometric Wallpaper */}
      {activeCupContext?.isDueNow && activeCupContext.backdropImage ? (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <img
            src={activeCupContext.backdropImage}
            alt={activeCupContext.tournamentNameEn}
            className="w-full h-full object-cover opacity-55 scale-105 transition-all duration-700"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 80% 60% at 35% 45%, rgba(8, 16, 40, 0.35) 0%, rgba(6, 12, 32, 0.72) 70%, rgba(4, 10, 26, 0.85) 100%)'
            }}
          />
        </div>
      ) : (
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <img
            src={homeBackdropImage}
            alt="Career Home Background"
            className="w-full h-full object-cover object-center opacity-90 transition-all duration-700"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(6, 10, 22, 0.56) 0%, rgba(8, 12, 26, 0.42) 45%, rgba(6, 10, 22, 0.62) 100%)'
            }}
          />
        </div>
      )}

      {/* MAIN 2-COLUMN FC 26 MANAGER CAREER STAGE */}
      <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-8 pt-7 pb-6 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* LEFT COLUMN (~54%): Date + Next Event + Advance + Action Task List */}
        <div className="lg:col-span-6 flex flex-col">
          {/* Date Headline */}
          <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-black tracking-tight text-white font-['Chakra_Petch',sans-serif] uppercase leading-none">
            {dateHeader}
          </h1>

          {/* Subtitle + Hairline Divider + Live Difficulty Selector & Board Inbox */}
          <div className="mt-2.5 pb-4 border-b border-white/15 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span>
                {activeCupContext?.isDueNow
                  ? language === 'ar'
                    ? `البطولة القارية: ${activeCupContext.tournamentNameAr} · ${activeCupContext.roundNameAr}`
                    : `Continental Match: ${activeCupContext.tournamentNameEn} · ${activeCupContext.roundNameEn}`
                  : language === 'ar'
                  ? opponentTeam
                    ? `الحدث القادم: مواجهة ${opponentTeam.nameAr} (الجولة ${currentWeek} من ${totalWeeks})`
                    : `الجولة ${currentWeek} من ${totalWeeks}`
                  : opponentTeam
                  ? `Next Match: vs ${opponentTeam.name} (Round ${currentWeek} of ${totalWeeks})`
                  : `Round ${currentWeek} of ${totalWeeks}`}
              </span>
              <span className="text-white/25">·</span>
              <span className="text-[#30d158] font-semibold">
                {language === 'ar'
                  ? `المركز #${userRank} في ${currentLeague.nameAr}`
                  : `#${userRank} in ${currentLeague.name}`}
              </span>
              {transferWindow && (
                <>
                  <span className="text-white/25">·</span>
                  <span
                    className={`font-bold flex items-center gap-1 ${
                      transferWindow.isDeadlineWeek
                        ? 'text-[#d4ff00]'
                        : transferWindow.isOpen
                          ? 'text-[#5eead4]'
                          : 'text-slate-400'
                    }`}
                  >
                    {transferWindow.isOpen ? (
                      <Unlock className="w-3 h-3" />
                    ) : (
                      <Lock className="w-3 h-3" />
                    )}
                    <span>
                      {transferWindow.isOpen
                        ? language === 'ar'
                          ? `${transferWindow.windowType === 'summer' ? 'ميركاتو صيفي' : 'ميركاتو شتوي'} مفتوح`
                          : `${transferWindow.windowType === 'summer' ? 'Summer' : 'Winter'} Window Open`
                        : language === 'ar'
                          ? 'الميركاتو مغلق'
                          : 'Window Closed'}
                    </span>
                  </span>
                </>
              )}
            </div>

            {/* Locked Career Difficulty Badge + Board Messages / Job Offers Pill */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {(() => {
                const prof = getDifficultyProfile(difficulty);
                return (
                  <div
                    className="flex items-center gap-1.5 bg-black/40 border border-white/10 rounded-lg px-2.5 py-1 select-none"
                    title={
                      language === 'ar'
                        ? 'تم تثبيت درجة الصعوبة عند بدء المسيرة'
                        : 'Difficulty is locked for this career'
                    }
                  >
                    <Flame className="w-3 h-3 text-amber-400" />
                    <span className="text-[10px] font-bold text-slate-400">
                      {language === 'ar' ? 'الصعوبة:' : 'Diff:'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-black ${
                        difficulty === 'legend'
                          ? 'bg-rose-500 text-white'
                          : difficulty === 'hard'
                          ? 'bg-amber-400 text-black'
                          : 'bg-[#30d158] text-black'
                      }`}
                    >
                      {language === 'ar' ? prof.labelAr : prof.labelEn}
                    </span>
                    <Lock className="w-2.5 h-2.5 text-slate-400" />
                  </div>
                );
              })()}

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  onOpenBoardInbox(jobOffersCount > 0 ? 'offers' : 'messages');
                }}
                className={`px-3 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  jobOffersCount > 0 || unreadBoardCount > 0
                    ? 'bg-[#d4ff00]/15 border-[#d4ff00]/60 text-[#d4ff00] hover:bg-[#d4ff00] hover:text-black'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>
                  {jobOffersCount > 0
                    ? language === 'ar'
                      ? `${jobOffersCount} عروض أندية`
                      : `${jobOffersCount} Club Offers`
                    : language === 'ar'
                      ? 'رسائل الإدارة والعقد'
                      : 'Board & Contract'}
                </span>
                {(unreadBoardCount > 0 || jobOffersCount > 0) && (
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                )}
              </button>
            </div>
          </div>

          {/* Day-by-Day Calendar Strip up to Matchday */}
          <div className="mt-3 space-y-2">
            {isAutoAdvancingDays && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#d4ff00]/12 border border-[#d4ff00]/35 text-[11px] font-bold text-[#d4ff00]">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#d4ff00] animate-ping" />
                  <span>
                    {daysUntilMatch > 0
                      ? language === 'ar'
                        ? `تقدّم تلقائي في التقويم · متبقي ${daysUntilMatch} ${daysUntilMatch === 1 ? 'يوم' : 'أيام'}`
                        : `Auto-advancing calendar · ${daysUntilMatch} ${daysUntilMatch === 1 ? 'day' : 'days'} left`
                      : language === 'ar'
                        ? 'وصلنا ليوم المباراة! جارٍ دخول الملعب...'
                        : 'Matchday reached! Entering stadium...'}
                  </span>
                </span>
                <span className="font-mono text-[10px] text-white/80">
                  {language === 'ar' ? todayDate.shortAr : todayDate.shortEn}
                </span>
              </div>
            )}
            <div className="grid grid-cols-4 gap-2">
              {calendarDaysStrip.map(slot => (
                <div
                  key={slot.idx}
                  className={`px-2.5 py-2 rounded-lg border text-center transition-all duration-300 ${
                    slot.isToday
                      ? slot.isMatchday
                        ? 'bg-[#30d158]/25 border-[#30d158] text-white shadow-[0_0_18px_rgba(48,209,88,0.3)] scale-[1.03]'
                        : 'bg-[#38bdf8]/20 border-[#38bdf8] text-white shadow-[0_0_14px_rgba(56,189,248,0.22)] scale-[1.02]'
                      : slot.isPast
                        ? 'bg-white/[0.02] border-white/5 text-slate-600 line-through'
                        : slot.isMatchday
                          ? 'bg-white/[0.06] border-[#d4ff00]/40 text-[#d4ff00]'
                          : 'bg-white/[0.04] border-white/10 text-slate-400'
                  }`}
                >
                  <div className="text-[10px] font-bold truncate">
                    {language === 'ar' ? slot.shortAr : slot.shortEn}
                  </div>
                  <div className="text-[9px] font-semibold mt-0.5 truncate">
                    {slot.isMatchday
                      ? language === 'ar'
                        ? '⚽ يوم المباراة'
                        : '⚽ Matchday'
                      : slot.isToday
                        ? language === 'ar'
                          ? 'اليوم'
                          : 'Today'
                        : slot.isPast
                          ? language === 'ar'
                            ? 'تم'
                            : 'Done'
                          : language === 'ar'
                            ? 'تحضير'
                            : 'Prep'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Featured Event Invite Block */}
          <div className="py-6 flex items-start gap-5">
            <div className="w-16 h-16 shrink-0 flex items-center justify-center rounded-xl bg-white/8 border border-white/15">
              {activeCupContext?.isDueNow ? (
                <CrestBadge
                  value={activeCupContext.opponent.badge}
                  alt={activeCupContext.opponent.name}
                  className="w-12 h-12"
                  emojiClassName="text-3xl"
                />
              ) : opponentTeam ? (
                <CrestBadge
                  value={opponentTeam.badge}
                  alt={opponentTeam.name}
                  className="w-12 h-12"
                  emojiClassName="text-3xl"
                />
              ) : (
                <Trophy className="w-9 h-9 text-white" />
              )}
            </div>

            <div className="space-y-3 min-w-0">
              <div className="text-lg sm:text-xl font-black tracking-wide uppercase text-white leading-tight font-['Chakra_Petch',sans-serif] whitespace-pre-line">
                {activeCupContext?.isDueNow
                  ? language === 'ar'
                    ? `${activeCupContext.badge} ${activeCupContext.tournamentNameAr}\n${activeCupContext.roundNameAr} × ${activeCupContext.opponent.nameAr}`
                    : `${activeCupContext.badge} ${activeCupContext.tournamentNameEn}\n${activeCupContext.roundNameEn} vs ${activeCupContext.opponent.name}`
                  : language === 'ar'
                  ? opponentTeam
                    ? `مباراة الجولة ${currentWeek}\nأمام ${opponentTeam.nameAr}`
                    : 'تجهيز الفريق\nللموسم الجديد'
                  : opponentTeam
                    ? `MATCHDAY ${currentWeek} CLASH\nVS ${opponentTeam.name}`
                    : 'SEASON PREPARATIONS\n& CLUB OBJECTIVES'}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    onStartMatch();
                  }}
                  className={`px-6 py-2.5 rounded-full text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
                    isAutoAdvancingDays
                      ? 'bg-[#d4ff00] hover:bg-white text-black shadow-[0_0_24px_rgba(212,255,0,0.35)]'
                      : daysUntilMatch === 0
                        ? 'bg-[#30d158] hover:bg-[#d4ff00] text-black shadow-[0_0_24px_rgba(48,209,88,0.3)]'
                        : 'bg-[#30d158]/90 hover:bg-[#d4ff00] text-black shadow-[0_0_18px_rgba(48,209,88,0.22)]'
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
                        ? 'إيقاف التقدّم'
                        : 'Pause Advance'
                      : language === 'ar'
                        ? 'تقدّم للمباراة'
                        : 'Advance to Match'}
                  </span>
                </button>

                {daysUntilMatch > 0 && (
                  <span className="text-[11px] font-semibold text-slate-300">
                    {language === 'ar'
                      ? `يتبقى ${daysUntilMatch} ${daysUntilMatch === 1 ? 'يوم' : 'أيام'} حتى يوم المباراة`
                      : `${daysUntilMatch} ${daysUntilMatch === 1 ? 'day' : 'days'} until Matchday`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Interactive 4-Row Action Task List (exact cyan focus highlight matching screenshot) */}
          <div className="divide-y divide-white/12 border-t border-b border-white/12">
            {actionTasks.map((task, idx) => {
              const isSelected = selectedTaskIndex === idx;
              return (
                <button
                  key={task.id}
                  type="button"
                  onMouseEnter={() => setSelectedTaskIndex(idx)}
                  onClick={() => {
                    soundService.playClick();
                    setSelectedTaskIndex(idx);
                    task.onTrigger();
                  }}
                  className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-start transition-all cursor-pointer rounded-md ${
                    isSelected
                      ? 'bg-[#08131a]/95 ring-1 ring-[#38bdf8] shadow-[0_0_20px_rgba(56,189,248,0.22)] text-white font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-white/5 font-medium'
                  }`}
                >
                  <span className="shrink-0">{task.icon}</span>
                  <span className="text-xs sm:text-sm truncate">
                    {language === 'ar' ? task.titleAr : task.titleEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN (~46%): Swipeable FC Social Media Spotlight Card */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div
            onMouseDown={e => handleNewsPointerDown(e.clientX, e.clientY, e.target)}
            onMouseMove={e => handleNewsPointerMove(e.clientX, e.clientY)}
            onMouseUp={e => handleNewsPointerEnd(e.clientX)}
            onMouseLeave={() => {
              newsSwipeRef.current = null;
              setNewsDragOffset(0);
            }}
            onTouchStart={e => {
              const t = e.touches[0];
              if (t) handleNewsPointerDown(t.clientX, t.clientY, e.target);
            }}
            onTouchMove={e => {
              const t = e.touches[0];
              if (t) handleNewsPointerMove(t.clientX, t.clientY);
            }}
            onTouchEnd={e => {
              const t = e.changedTouches[0];
              handleNewsPointerEnd(t ? t.clientX : 0);
            }}
            style={{
              transform: newsDragOffset ? `translateX(${newsDragOffset}px)` : undefined
            }}
            className="w-full max-w-[440px] rounded-3xl overflow-hidden ios-glass-card relative touch-pan-y select-none cursor-grab active:cursor-grabbing transition-transform duration-150"
          >
            {/* Lime-Yellow "New" Corner Ribbon */}
            <div className="absolute top-0 right-0 z-20 px-4 py-1.5 bg-[#d4ff00] text-black text-xs font-black rounded-bl-2xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.65)]">
              {language === 'ar' ? 'جديد' : 'New'}
            </div>

            {/* Card Header: Club Crest + Club Name + Verified Check + Date + Swipe Hint */}
            <div className="px-4 py-3 flex items-center justify-between gap-2 bg-white/10 backdrop-blur-xl border-b border-white/20 pe-20">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white/15 border border-white/30 flex items-center justify-center p-1 shrink-0">
                  <CrestBadge
                    value={userTeam.badge}
                    alt={userTeam.name}
                    className="w-7 h-7"
                    emojiClassName="text-xl"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                      {language === 'ar' ? userTeam.nameAr : userTeam.name}
                    </span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#38bdf8] fill-[#38bdf8]/20 shrink-0" />
                  </div>
                  <div className="text-[11px] text-slate-300">
                    {currentHeadline?.timestamp || (language === 'ar' ? `الجولة ${currentWeek}` : `June 30`)}
                  </div>
                </div>
              </div>

              {mediaFeed.length > 1 && (
                <span className="text-[10px] font-bold text-white/75 bg-white/10 border border-white/20 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                  {language === 'ar' ? 'اسحب للتقليب ↔' : 'Swipe ↔'}
                </span>
              )}
            </div>

            {/* Visual Stage */}
            <div className="relative h-72 sm:h-80 overflow-hidden bg-[#0b1318]">
              <img
                src={
                  activeCupContext?.isDueNow && activeCupContext.backdropImage
                    ? activeCupContext.backdropImage
                    : homeBackdropImage
                }
                alt={
                  activeCupContext?.isDueNow
                    ? activeCupContext.tournamentNameEn
                    : userTeam.name
                }
                draggable={false}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-85 transition-all duration-500 pointer-events-none"
              />
              {activeCupContext?.isDueNow && (
                <div
                  className="absolute top-3 left-3 z-20 px-3 py-1 rounded-full text-[10px] font-black border backdrop-blur-md shadow"
                  style={{
                    backgroundColor: `${activeCupContext.accentColor || '#3b82f6'}cc`,
                    borderColor: 'rgba(255,255,255,0.35)',
                    color: '#ffffff'
                  }}
                >
                  {activeCupContext.badge}{' '}
                  {language === 'ar'
                    ? activeCupContext.tournamentNameAr
                    : activeCupContext.tournamentNameEn}
                </div>
              )}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(10,16,20,0.15) 0%, rgba(10,16,20,0.45) 55%, rgba(8,12,15,0.96) 100%)'
                }}
              />

              {/* Centered Club Crest Spotlight */}
              <div className="absolute inset-0 flex items-center justify-center pb-14 pointer-events-none">
                <div
                  className="w-24 h-24 rounded-full flex items-center justify-center border border-white/25 backdrop-blur-md shadow-2xl"
                  style={{ backgroundColor: `${userTeam.color}cc` }}
                >
                  <CrestBadge
                    value={userTeam.badge}
                    alt={userTeam.name}
                    className="w-16 h-16"
                    emojiClassName="text-5xl"
                  />
                </div>
              </div>

              {/* Bottom Caption & Social Metrics */}
              {currentHeadline && (
                <div className="absolute inset-x-0 bottom-0 p-4 space-y-3">
                  <p className="text-xs sm:text-[13px] font-medium text-white/95 leading-relaxed line-clamp-2">
                    {language === 'ar' ? currentHeadline.headlineAr : currentHeadline.headlineEn}
                    {' — '}
                    <span className="text-slate-300">
                      {language === 'ar' ? currentHeadline.detailAr : currentHeadline.detailEn}
                    </span>
                  </p>

                  <div className="flex items-center justify-between text-xs text-slate-200 pt-1">
                    <div className="flex items-center gap-4 font-mono tabular-nums">
                      <span className="flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-white" />
                        <span>5 K</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <MessageCircle className="w-3.5 h-3.5 text-white" />
                        <span>54</span>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        soundService.playClick();
                        onOpenPressConference();
                      }}
                      className="flex items-center gap-1.5 text-xs font-bold text-white hover:text-[#d4ff00] transition-colors cursor-pointer"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'عرض التعليقات' : 'Show Comments'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Compact Swipe Controls + Capped 5-Dot Sliding Window & Counter (never overflows) */}
          <div className="mt-3.5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => handleCycleNews(-1)}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer"
              aria-label="Previous post"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>

            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-xl">
              <div className="flex items-center gap-1.5">
                {(() => {
                  const total = mediaFeed.length;
                  const maxDots = Math.min(5, total);
                  const half = Math.floor(maxDots / 2);
                  let start = Math.max(0, safeNewsIdx - half);
                  if (start + maxDots > total) {
                    start = Math.max(0, total - maxDots);
                  }
                  return Array.from({ length: maxDots }, (_, offset) => {
                    const idx = start + offset;
                    const active = idx === safeNewsIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setActiveNewsIndex(idx);
                        }}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          active
                            ? 'w-5 bg-[#d4ff00]'
                            : 'w-1.5 bg-white/35 hover:bg-white/60'
                        }`}
                        aria-label={`Feed item ${idx + 1}`}
                      />
                    );
                  });
                })()}
              </div>
              <span className="text-[11px] font-mono font-bold text-white/90 tabular-nums border-s border-white/20 ps-2">
                {safeNewsIdx + 1} / {mediaFeed.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleCycleNews(1)}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-slate-200 hover:text-white transition-colors cursor-pointer"
              aria-label="Next post"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
