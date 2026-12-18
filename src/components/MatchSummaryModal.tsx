import React, { useState, useEffect, useMemo } from 'react';
import { Team, MatchEvent, MatchStatsSummary, CompetitionMatchTheme, Player } from '../types/game';
import { soundService } from '../services/sound';
import { CrestBadge } from './CrestBadge';
import { X, Star, Shield, Activity } from 'lucide-react';

interface Props {
  homeTeam: Team;
  awayTeam: Team;
  homeScore: number;
  awayScore: number;
  events: MatchEvent[];
  stats?: MatchStatsSummary;
  isUserHome: boolean;
  language: 'ar' | 'en';
  competitionTheme?: CompetitionMatchTheme | null;
  onContinue: () => void;
}

type ResultTab = 'fitness' | 'ratings' | 'stats' | 'game_plan';

function deriveFallbackStats(
  homeTeam: Team,
  awayTeam: Team,
  homeScore: number,
  awayScore: number
): MatchStatsSummary {
  const diff = (homeTeam.rating || 75) - (awayTeam.rating || 75);
  const homePossession = Math.max(32, Math.min(68, Math.round(50 + diff * 0.8 + (homeScore - awayScore) * 2)));
  const awayPossession = 100 - homePossession;
  const homeShots = Math.max(homeScore + 1, Math.round(homePossession * 0.11 + homeScore * 1.6));
  const awayShots = Math.max(awayScore + 1, Math.round(awayPossession * 0.11 + awayScore * 1.6));
  return {
    homePossession,
    awayPossession,
    homeShots,
    awayShots,
    homeChances: Math.max(homeScore, Math.round(homeShots * 0.72)),
    awayChances: Math.max(awayScore, Math.round(awayShots * 0.72))
  };
}

function computePlayerMatchRating(
  player: Player,
  idx: number,
  goalsFor: number,
  goalsAgainst: number,
  teamEvents: MatchEvent[]
): number {
  const base = 6.2 + Math.max(0, (player.overall - 70) * 0.03);
  const won = goalsFor > goalsAgainst;
  const draw = goalsFor === goalsAgainst;
  const teamMod = won ? 0.55 : draw ? 0.15 : -0.35;
  const playerGoals = teamEvents.filter(
    e =>
      e.type === 'goal' &&
      (e.playerName === player.name || e.playerNameAr === player.nameAr)
  ).length;
  const hasYellow = teamEvents.some(
    e =>
      e.type === 'yellow_card' &&
      (e.playerName === player.name || e.playerNameAr === player.nameAr)
  );
  const hasRed = teamEvents.some(
    e =>
      e.type === 'red_card' &&
      (e.playerName === player.name || e.playerNameAr === player.nameAr)
  );
  const cleanSheetBonus =
    (player.position === 'GK' || player.position === 'CB' || player.position === 'LB' || player.position === 'RB') &&
    goalsAgainst === 0
      ? 0.5
      : 0;
  const deterministicJitter = ((idx * 17 + player.overall) % 5) * 0.08;

  const raw =
    base +
    teamMod +
    playerGoals * 1.05 +
    cleanSheetBonus +
    deterministicJitter -
    (hasYellow ? 0.3 : 0) -
    (hasRed ? 1.4 : 0);

  return Math.max(4.5, Math.min(9.8, Number(raw.toFixed(1))));
}

function EventSymbol({ type }: { type: MatchEvent['type'] }) {
  if (type === 'goal') {
    return (
      <span
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white text-[#071952] text-[10px] leading-none shadow-sm shrink-0"
        title="Goal"
      >
        ⚽
      </span>
    );
  }
  if (type === 'yellow_card') {
    return (
      <span
        className="inline-block w-2.5 h-3.5 rounded-[2px] bg-amber-400 border border-amber-200/80 shadow-sm -rotate-6 shrink-0"
        title="Yellow Card"
      />
    );
  }
  if (type === 'red_card') {
    return (
      <span
        className="inline-block w-2.5 h-3.5 rounded-[2px] bg-rose-500 border border-rose-200/80 shadow-sm -rotate-6 shrink-0"
        title="Red Card"
      />
    );
  }
  if (type === 'injury') {
    return (
      <span
        className="inline-flex items-center justify-center w-4 h-4 rounded bg-rose-500/25 border border-rose-300/60 text-[10px] text-rose-100 shrink-0"
        title="Injury"
      >
        +
      </span>
    );
  }
  if (type === 'sub') {
    return (
      <span className="inline-flex flex-col items-center justify-center leading-[8px] text-[9px] font-black shrink-0">
        <span className="text-[#30d158]">▲</span>
        <span className="text-[#ff2e63]">▼</span>
      </span>
    );
  }
  return (
    <span className="inline-block w-2 h-2 rounded-full bg-sky-300 shrink-0" />
  );
}

export const MatchSummaryModal: React.FC<Props> = ({
  homeTeam,
  awayTeam,
  homeScore,
  awayScore,
  events,
  stats,
  isUserHome,
  language,
  competitionTheme,
  onContinue
}) => {
  const [activeTab, setActiveTab] = useState<ResultTab>('stats');

  const resolvedStats = useMemo(
    () => stats || deriveFallbackStats(homeTeam, awayTeam, homeScore, awayScore),
    [stats, homeTeam, awayTeam, homeScore, awayScore]
  );

  // Sort events latest minute first (89', 87', 86' ... down to 1') matching the broadcast timeline
  const timelineEvents = useMemo(() => {
    const visibleTypes = new Set<MatchEvent['type']>([
      'goal',
      'yellow_card',
      'red_card',
      'sub',
      'injury'
    ]);
    return [...events]
      .filter(ev => visibleTypes.has(ev.type))
      .sort((a, b) => b.minute - a.minute);
  }, [events]);

  const homeEvents = useMemo(
    () => timelineEvents.filter(e => e.isHome),
    [timelineEvents]
  );
  const awayEvents = useMemo(
    () => timelineEvents.filter(e => !e.isHome),
    [timelineEvents]
  );

  const homeRatings = useMemo(() => {
    return (homeTeam.players || []).slice(0, 11).map((p, idx) => ({
      player: p,
      rating: computePlayerMatchRating(p, idx, homeScore, awayScore, homeEvents)
    }));
  }, [homeTeam.players, homeScore, awayScore, homeEvents]);

  const awayRatings = useMemo(() => {
    return (awayTeam.players || []).slice(0, 11).map((p, idx) => ({
      player: p,
      rating: computePlayerMatchRating(p, idx, awayScore, homeScore, awayEvents)
    }));
  }, [awayTeam.players, awayScore, homeScore, awayEvents]);

  const topRating = useMemo(() => {
    const all = [...homeRatings, ...awayRatings];
    return all.reduce((max, item) => Math.max(max, item.rating), 0);
  }, [homeRatings, awayRatings]);

  const userWon = isUserHome ? homeScore > awayScore : awayScore > homeScore;
  const isDraw = homeScore === awayScore;
  const prizeMoney = userWon ? 3.5 : isDraw ? 1.2 : 0.5;

  // Support keyboard Enter / Space / Escape to advance smoothly
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Enter' || ev.key === 'Escape') {
        ev.preventDefault();
        soundService.playClick();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onContinue]);

  const tabs: Array<{ id: ResultTab; labelEn: string; labelAr: string }> = [
    { id: 'fitness', labelEn: 'FITNESS', labelAr: 'اللياقة' },
    { id: 'ratings', labelEn: 'RATINGS', labelAr: 'التقييمات' },
    { id: 'stats', labelEn: 'STATS', labelAr: 'الإحصائيات' },
    { id: 'game_plan', labelEn: 'GAME PLAN', labelAr: 'خطة اللعب' }
  ];

  const renderEventLabel = (ev: MatchEvent) => {
    if (ev.type === 'sub') {
      const inName = language === 'ar' ? ev.subInNameAr || ev.subInName : ev.subInName || ev.subInNameAr;
      const outName = language === 'ar' ? ev.subOutNameAr || ev.subOutName : ev.subOutName || ev.subOutNameAr;
      return (
        <div className="leading-tight min-w-0">
          <div className="text-xs sm:text-sm font-bold text-white truncate">{inName || ev.playerName || 'Sub In'}</div>
          {outName && (
            <div className="text-[11px] font-medium text-slate-300/80 truncate">{outName}</div>
          )}
        </div>
      );
    }

    const displayName =
      language === 'ar'
        ? ev.playerNameAr || ev.playerName || ev.descriptionAr
        : ev.playerName || ev.playerNameAr || ev.descriptionEn;

    return (
      <span className="text-xs sm:text-sm font-bold text-white truncate">
        {displayName}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#041d67] via-[#0a3ca8] to-[#04164f] text-white flex flex-col justify-between select-none overflow-hidden font-['Readex_Pro',sans-serif]">
      {/* Optional Competition Backdrop softly blended underneath Royal Blue Broadcast Canvas */}
      {competitionTheme?.backdropImage && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
          <img
            src={competitionTheme.backdropImage}
            alt={competitionTheme.nameEn}
            className="w-full h-full object-cover opacity-15"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 28%, rgba(41,227,255,0.22) 0%, rgba(5,32,107,0.82) 55%, rgba(3,18,71,0.96) 100%)'
            }}
          />
        </div>
      )}

      {/* Atmospheric Center Highlight */}
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 24%, rgba(56,189,248,0.20) 0%, transparent 62%)'
        }}
      />

      {/* Main Centered Broadcast Container */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-3 sm:pt-5 pb-2 flex flex-col min-h-0">
        {/* Top Competition Emblem */}
        <div className="flex flex-col items-center justify-center mb-2 shrink-0">
          <div className="w-9 h-9 rounded-full bg-white/10 border border-white/25 flex items-center justify-center text-lg shadow-[0_0_20px_rgba(41,227,255,0.25)]">
            <span>{competitionTheme?.badge || '🏆'}</span>
          </div>
          <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-sky-200/85 mt-1">
            {competitionTheme
              ? language === 'ar'
                ? `${competitionTheme.nameAr} · ${competitionTheme.roundNameAr}`
                : `${competitionTheme.nameEn} · ${competitionTheme.roundNameEn}`
              : language === 'ar'
              ? 'نتيجة المباراة النهائية'
              : 'FULL TIME RESULT'}
          </span>
        </div>

        {/* Top Horizontal Scoreboard Header (Always Home Left / Away Right like Broadcast TV) */}
        <div
          dir="ltr"
          className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6 pb-3 border-b border-white/25 shrink-0"
        >
          {/* Left: Home Club */}
          <div className="flex items-center justify-between gap-2 sm:gap-4 min-w-0">
            <div
              className={`w-3.5 h-3.5 rounded-[3px] shrink-0 ${
                isUserHome
                  ? 'bg-[#29e3ff] shadow-[0_0_12px_rgba(41,227,255,0.8)]'
                  : 'bg-[#09122b] border border-white/20'
              }`}
              title={isUserHome ? 'YOU' : 'CPU'}
            />
            <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 ml-auto">
              <span className="text-sm sm:text-xl font-black tracking-wide uppercase font-['Chakra_Petch',sans-serif] text-white truncate text-right">
                {language === 'ar' ? homeTeam.nameAr : homeTeam.name}
              </span>
              <CrestBadge
                value={homeTeam.badge}
                alt={homeTeam.name}
                className="w-10 h-10 sm:w-12 sm:h-12 shrink-0"
                emojiClassName="text-3xl sm:text-4xl shrink-0"
              />
            </div>
          </div>

          {/* Center Score & 90:00 Clock */}
          <div className="flex flex-col items-center justify-center px-2 sm:px-5 shrink-0">
            <div className="flex items-center gap-3 sm:gap-4 text-4xl sm:text-5xl font-black font-['Chakra_Petch',sans-serif] text-[#29e3ff] tabular-nums leading-none drop-shadow-[0_2px_12px_rgba(41,227,255,0.35)]">
              <span>{homeScore}</span>
              <span className="text-[#29e3ff]/90 text-2xl sm:text-3xl">-</span>
              <span>{awayScore}</span>
            </div>
            <span className="text-xs sm:text-sm font-mono font-bold text-[#29e3ff] mt-1 tabular-nums">
              90:00
            </span>
          </div>

          {/* Right: Away Club */}
          <div className="flex items-center justify-between gap-2 sm:gap-4 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 mr-auto">
              <CrestBadge
                value={awayTeam.badge}
                alt={awayTeam.name}
                className="w-10 h-10 sm:w-12 sm:h-12 shrink-0"
                emojiClassName="text-3xl sm:text-4xl shrink-0"
              />
              <span className="text-sm sm:text-xl font-black tracking-wide uppercase font-['Chakra_Petch',sans-serif] text-white truncate text-left">
                {language === 'ar' ? awayTeam.nameAr : awayTeam.name}
              </span>
            </div>
            <div
              className={`w-3.5 h-3.5 rounded-full shrink-0 ${
                !isUserHome
                  ? 'bg-[#29e3ff] shadow-[0_0_12px_rgba(41,227,255,0.8)]'
                  : 'bg-[#09122b] border border-white/20'
              }`}
              title={!isUserHome ? 'YOU' : 'CPU'}
            />
          </div>
        </div>

        {/* ============================================================
            MIDDLE CONTENT AREA (Switches cleanly between 4 eFootball tabs)
        ============================================================ */}
        <div className="flex-1 min-h-0 flex flex-col justify-center py-2 sm:py-4">
          {activeTab === 'stats' && (
            <div
              dir="ltr"
              className="grid grid-cols-[84px_1fr_84px] sm:grid-cols-[140px_1fr_140px] md:grid-cols-[180px_1fr_180px] items-stretch gap-2 sm:gap-5 h-full max-h-[410px]"
            >
              {/* LEFT: Home Stats Stack */}
              <div className="flex flex-col justify-around items-center text-center py-2">
                <div>
                  <div className="text-[10px] sm:text-xs font-bold tracking-wider uppercase text-[#29e3ff]">
                    {language === 'ar' ? 'الاستحواذ %' : 'POSSESSION %'}
                  </div>
                  <div className="text-3xl sm:text-5xl font-black font-['Chakra_Petch',sans-serif] text-white tabular-nums mt-0.5">
                    {resolvedStats.homePossession}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] sm:text-xs font-bold tracking-wider uppercase text-[#29e3ff]">
                    {language === 'ar' ? 'التسديدات' : 'SHOTS'}
                  </div>
                  <div className="text-3xl sm:text-5xl font-black font-['Chakra_Petch',sans-serif] text-white tabular-nums mt-0.5">
                    {resolvedStats.homeShots}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] sm:text-xs font-bold tracking-wider uppercase text-[#29e3ff]">
                    {language === 'ar' ? 'الفرص' : 'CHANCES'}
                  </div>
                  <div className="text-3xl sm:text-5xl font-black font-['Chakra_Petch',sans-serif] text-white tabular-nums mt-0.5">
                    {resolvedStats.homeChances}
                  </div>
                </div>
              </div>

              {/* CENTER: Dark Navy Translucent Match Timeline Box */}
              <div className="relative bg-[#021042]/75 border border-white/10 rounded-sm flex flex-col min-h-0 shadow-[inset_0_0_32px_rgba(0,0,0,0.35)]">
                <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-3 space-y-2.5">
                  {timelineEvents.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs sm:text-sm text-sky-200/75 font-semibold">
                      {language === 'ar'
                        ? 'نهاية المباراة دون أحداث مسجلة'
                        : 'Full Time — No major match events recorded'}
                    </div>
                  ) : (
                    timelineEvents.map((ev, idx) => (
                      <div
                        key={`${ev.minute}_${ev.type}_${idx}`}
                        className="grid grid-cols-[1fr_44px_1fr] items-center gap-2 sm:gap-3 min-h-[26px]"
                      >
                        {/* Left (Home Event) */}
                        <div className="flex items-center justify-end gap-2 min-w-0">
                          {ev.isHome && (
                            <>
                              <div className="min-w-0 text-right">{renderEventLabel(ev)}</div>
                              <EventSymbol type={ev.type} />
                            </>
                          )}
                        </div>

                        {/* Center Minute */}
                        <div className="text-center font-mono font-bold text-xs sm:text-sm text-[#29e3ff] tabular-nums">
                          {ev.minute}&apos;
                        </div>

                        {/* Right (Away Event) */}
                        <div className="flex items-center justify-start gap-2 min-w-0">
                          {!ev.isHome && (
                            <>
                              <EventSymbol type={ev.type} />
                              <div className="min-w-0 text-left">{renderEventLabel(ev)}</div>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Subtle Bottom Scroll Triangle Indicator */}
                {timelineEvents.length > 5 && (
                  <div className="pb-1 flex justify-center pointer-events-none">
                    <span className="text-[10px] text-[#29e3ff] leading-none">▼</span>
                  </div>
                )}
              </div>

              {/* RIGHT: Away Stats Stack */}
              <div className="flex flex-col justify-around items-center text-center py-2">
                <div>
                  <div className="text-[10px] sm:text-xs font-bold tracking-wider uppercase text-[#29e3ff]">
                    {language === 'ar' ? 'الاستحواذ %' : 'POSSESSION %'}
                  </div>
                  <div className="text-3xl sm:text-5xl font-black font-['Chakra_Petch',sans-serif] text-white tabular-nums mt-0.5">
                    {resolvedStats.awayPossession}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] sm:text-xs font-bold tracking-wider uppercase text-[#29e3ff]">
                    {language === 'ar' ? 'التسديدات' : 'SHOTS'}
                  </div>
                  <div className="text-3xl sm:text-5xl font-black font-['Chakra_Petch',sans-serif] text-white tabular-nums mt-0.5">
                    {resolvedStats.awayShots}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] sm:text-xs font-bold tracking-wider uppercase text-[#29e3ff]">
                    {language === 'ar' ? 'الفرص' : 'CHANCES'}
                  </div>
                  <div className="text-3xl sm:text-5xl font-black font-['Chakra_Petch',sans-serif] text-white tabular-nums mt-0.5">
                    {resolvedStats.awayChances}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ratings' && (
            <div
              dir="ltr"
              className="bg-[#021042]/75 border border-white/10 rounded-sm p-3 sm:p-5 h-full max-h-[410px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6"
            >
              {[
                { team: homeTeam, list: homeRatings },
                { team: awayTeam, list: awayRatings }
              ].map(side => (
                <div key={side.team.id} className="space-y-1.5">
                  <div className="flex items-center gap-2 pb-1.5 border-b border-white/15">
                    <CrestBadge value={side.team.badge} alt={side.team.name} className="w-5 h-5" emojiClassName="text-base" />
                    <span className="text-xs font-black uppercase tracking-wider text-[#29e3ff]">
                      {language === 'ar' ? side.team.nameAr : side.team.name}
                    </span>
                  </div>
                  {side.list.map(({ player, rating }) => {
                    const isMotm = rating >= topRating && topRating > 0;
                    return (
                      <div
                        key={player.id}
                        className="flex items-center justify-between text-xs py-1 border-b border-white/5"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-8 font-mono text-[10px] text-sky-300 font-bold">
                            {player.position}
                          </span>
                          <span className="font-semibold text-white truncate">
                            {language === 'ar' ? player.nameAr : player.name}
                          </span>
                          {isMotm && (
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                          )}
                        </div>
                        <span
                          className={`font-mono font-black tabular-nums px-1.5 py-0.5 rounded text-[11px] ${
                            rating >= 8.0
                              ? 'bg-emerald-500/25 text-emerald-300'
                              : rating >= 7.0
                              ? 'bg-sky-500/20 text-[#29e3ff]'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {rating.toFixed(1)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'fitness' && (
            <div
              dir="ltr"
              className="bg-[#021042]/75 border border-white/10 rounded-sm p-3 sm:p-5 h-full max-h-[410px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6"
            >
              {[homeTeam, awayTeam].map(sideTeam => (
                <div key={sideTeam.id} className="space-y-2">
                  <div className="flex items-center gap-2 pb-1.5 border-b border-white/15">
                    <Activity className="w-4 h-4 text-[#29e3ff]" />
                    <span className="text-xs font-black uppercase tracking-wider text-[#29e3ff]">
                      {language === 'ar' ? sideTeam.nameAr : sideTeam.name}
                    </span>
                  </div>
                  {(sideTeam.players || []).slice(0, 14).map(p => {
                    const inj = Boolean(p.injury && p.injury.matchesRemaining > 0);
                    const stam = p.stamina ?? 85;
                    return (
                      <div key={p.id} className="flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="w-8 font-mono text-[10px] text-slate-300">{p.position}</span>
                          <span className="font-semibold text-white truncate">
                            {language === 'ar' ? p.nameAr : p.name}
                          </span>
                          {inj && p.injury && (
                            <span className="text-[10px] text-rose-300 font-bold shrink-0">
                              🚑 {p.injury.matchesRemaining}m
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 w-28 shrink-0">
                          <div className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
                            <div
                              className={`h-full ${
                                inj
                                  ? 'bg-rose-500'
                                  : stam >= 75
                                  ? 'bg-[#30d158]'
                                  : stam >= 55
                                  ? 'bg-amber-400'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${stam}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] font-bold text-slate-200 w-9 text-right tabular-nums">
                            {stam}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'game_plan' && (
            <div
              dir="ltr"
              className="bg-[#021042]/75 border border-white/10 rounded-sm p-3 sm:p-5 h-full max-h-[410px] overflow-y-auto flex flex-col justify-between gap-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {[homeTeam, awayTeam].map(sideTeam => (
                  <div key={sideTeam.id} className="space-y-2">
                    <div className="flex items-center justify-between pb-1.5 border-b border-white/15">
                      <span className="text-xs font-black uppercase text-[#29e3ff] flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5" />
                        {language === 'ar' ? sideTeam.nameAr : sideTeam.name}
                      </span>
                      <span className="font-mono text-xs font-bold text-white">
                        {sideTeam.tactics?.formation || '4-3-3'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                      {(sideTeam.players || []).slice(0, 11).map(p => (
                        <div key={p.id} className="flex items-center justify-between gap-1 text-slate-200 truncate">
                          <span className="truncate">
                            <span className="font-mono text-sky-300 mr-1">{p.position}</span>
                            {language === 'ar' ? p.nameAr : p.name}
                          </span>
                          <span className="font-mono font-bold text-white shrink-0">{p.overall}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2.5 border-t border-white/15 flex items-center justify-between text-xs font-mono">
                <span className="text-sky-200">
                  {language === 'ar' ? 'عائدات المباراة والرعاة' : 'Matchday Revenue & Gate'}
                </span>
                <span className="text-sm font-black text-[#d4ff00]">+€{prizeMoney}M</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Centered 4-Tab Bar (FITNESS | RATINGS | STATS | GAME PLAN) */}
        <div
          dir="ltr"
          className="flex items-center justify-center gap-6 sm:gap-10 pb-2 shrink-0"
        >
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setActiveTab(tab.id);
                }}
                className={`min-h-[40px] px-2 pb-1.5 text-xs sm:text-sm font-black tracking-wider uppercase font-['Chakra_Petch',sans-serif] transition-colors cursor-pointer whitespace-nowrap shrink-0 border-b-[3px] ${
                  isActive
                    ? 'text-white border-[#ff1e56]'
                    : 'text-slate-300/70 border-transparent hover:text-white'
                }`}
              >
                {language === 'ar' ? tab.labelAr : tab.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-Left Advance Action Bar (Matches Broadcast Screen) */}
      <div
        dir="ltr"
        className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pb-3 sm:pb-4 flex items-center justify-between shrink-0"
      >
        <button
          type="button"
          onClick={() => {
            soundService.playClick();
            onContinue();
          }}
          className="min-h-[44px] px-3 py-1.5 rounded-xl flex items-center gap-2.5 text-white hover:text-[#29e3ff] active:scale-95 transition-all cursor-pointer group"
        >
          <span className="w-6 h-6 rounded-full bg-white/15 group-hover:bg-[#29e3ff]/25 border border-white/40 group-hover:border-[#29e3ff] flex items-center justify-center transition-colors">
            <X className="w-3.5 h-3.5" />
          </span>
          <span className="text-sm font-bold tracking-wide">
            {language === 'ar' ? 'متابعة' : 'Advance'}
          </span>
        </button>

        <span className="text-xs font-mono text-sky-200/80">
          {language === 'ar'
            ? `مكافأة المباراة: +€${prizeMoney}M`
            : `Matchday Prize: +€${prizeMoney}M`}
        </span>
      </div>
    </div>
  );
};
