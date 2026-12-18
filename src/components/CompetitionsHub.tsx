import React, { useState, useEffect } from 'react';
import { Team, TournamentId, TournamentState } from '../types/game';
import { EUROPEAN_AND_GLOBAL_TOURNAMENTS, sortTournamentStandings } from '../data/tournaments';
import { soundService } from '../services/sound';
import { CrestBadge } from './CrestBadge';
import {
  Trophy,
  Play,
  FastForward,
  Award,
  Sparkles,
  RotateCcw,
  PlusCircle,
  Crown,
  Table2,
  GitMerge
} from 'lucide-react';

interface Props {
  userTeam: Team;
  allTeamsPool: Team[];
  tournaments: TournamentState[];
  historyTrophies: {
    season: number;
    trophyName: string;
    topScorer: string;
    topScorerGoals: number;
  }[];
  language: 'ar' | 'en';
  onPlayTournamentMatch: (tournamentId: TournamentId, matchId: string) => void;
  onSimTournamentRound: (tournamentId: TournamentId) => void;
  onEnterOrRestartTournament: (tournamentId: TournamentId) => void;
}

export const CompetitionsHub: React.FC<Props> = ({
  userTeam,
  allTeamsPool,
  tournaments,
  historyTrophies,
  language,
  onPlayTournamentMatch,
  onSimTournamentRound,
  onEnterOrRestartTournament
}) => {
  const defaultSelected =
    tournaments.find(t => t.userEntered && t.active)?.id ||
    tournaments[0]?.id ||
    'ucl';
  const [selectedId, setSelectedId] = useState<TournamentId>(defaultSelected);

  const selectedMeta =
    EUROPEAN_AND_GLOBAL_TOURNAMENTS.find(m => m.id === selectedId) ||
    EUROPEAN_AND_GLOBAL_TOURNAMENTS[0];
  const selectedState =
    tournaments.find(t => t.id === selectedId) || tournaments[0];

  const [viewMode, setViewMode] = useState<'league' | 'knockout'>(
    selectedState?.phase === 'league' ? 'league' : 'knockout'
  );
  const [inspectedLeagueRoundIdx, setInspectedLeagueRoundIdx] = useState<number>(0);

  useEffect(() => {
    if (!selectedState) return;
    setViewMode(selectedState.phase === 'league' ? 'league' : 'knockout');
    const maxLeagueIdx = Math.max(0, (selectedState.leagueRoundCount || 1) - 1);
    setInspectedLeagueRoundIdx(Math.min(selectedState.currentRoundIndex, maxLeagueIdx));
  }, [selectedState?.id, selectedState?.phase, selectedState?.currentRoundIndex]);

  const findTeam = (teamId: string | null | undefined): Team | undefined => {
    if (!teamId) return undefined;
    if (teamId === userTeam.id) return userTeam;
    return allTeamsPool.find(t => t.id === teamId);
  };

  const activeRound = selectedState?.rounds[selectedState.currentRoundIndex];
  const userActiveMatch =
    selectedState?.active && activeRound
      ? activeRound.matches.find(
          m =>
            !m.played &&
            (m.homeTeamId === userTeam.id || m.awayTeamId === userTeam.id)
        )
      : undefined;

  const userHome = userActiveMatch
    ? userActiveMatch.homeTeamId === userTeam.id
    : true;
  const cupOpponent = userActiveMatch
    ? findTeam(userHome ? userActiveMatch.awayTeamId : userActiveMatch.homeTeamId)
    : undefined;

  const championTeam = selectedState?.championTeamId
    ? findTeam(selectedState.championTeamId)
    : undefined;

  const leagueRounds = (selectedState?.rounds || []).filter(r => r.isLeaguePhase);
  const knockoutRounds = (selectedState?.rounds || []).filter(r => !r.isLeaguePhase);
  const hasLeaguePhase = leagueRounds.length > 0 && Boolean(selectedState?.leagueStandings);

  const sortedStandings =
    selectedState?.leagueStandings && selectedState.leagueStandings.length > 0
      ? sortTournamentStandings(selectedState.leagueStandings, allTeamsPool)
      : [];

  const inspectedLeagueRound = leagueRounds[inspectedLeagueRoundIdx] || leagueRounds[0];

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6 font-['Readex_Pro',sans-serif]">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0b132b]/95 via-[#131f42]/95 to-[#0b132b]/95 border border-white/10 rounded-3xl p-5 md:p-6 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#2997ff]/30 to-[#d4ff00]/20 border border-white/15 flex items-center justify-center text-3xl shadow-lg">
            {selectedMeta.badge}
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black text-white font-['Chakra_Petch',sans-serif]">
              {language === 'ar'
                ? 'البطولات الأوروبية والعالمية'
                : 'European & Global Championships'}
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              {language === 'ar'
                ? 'نظام الدوري الحقيقي (6 جولات بنقاط وترتيب) ثم الأدوار الإقصائية لأفضل 8 أندية'
                : 'Authentic League Phase (6 Matchdays with Standings) followed by Top-8 Knockouts'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-black/35 border border-white/10 rounded-2xl px-4 py-2.5">
          <Crown className="w-5 h-5 text-[#d4ff00]" />
          <div>
            <div className="text-[10px] font-mono text-slate-400 uppercase">
              {language === 'ar' ? 'الألقاب المحققة' : 'Trophies Won'}
            </div>
            <div className="text-base font-black text-[#d4ff00] font-mono">
              {historyTrophies.length}
            </div>
          </div>
        </div>
      </div>

      {/* Tournament Selector Grid (if multiple) */}
      {tournaments.length > 1 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {EUROPEAN_AND_GLOBAL_TOURNAMENTS.map(meta => {
            const st = tournaments.find(t => t.id === meta.id);
            if (!st) return null;
            const isSelected = selectedId === meta.id;
            const isUserIn = Boolean(st?.userEntered);
            const hasUserMatch = Boolean(
              st?.active &&
                st.rounds[st.currentRoundIndex]?.matches.some(
                  m =>
                    !m.played &&
                    (m.homeTeamId === userTeam.id || m.awayTeamId === userTeam.id)
                )
            );
            const userChampion = st?.championTeamId === userTeam.id;

            return (
              <button
                key={meta.id}
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setSelectedId(meta.id);
                }}
                className={`p-4 rounded-2xl border text-start transition-all cursor-pointer flex flex-col justify-between gap-2 relative overflow-hidden ${
                  isSelected
                    ? 'bg-[#16234a]/90 border-[#d4ff00] shadow-[0_0_24px_rgba(212,255,0,0.18)] scale-[1.01]'
                    : 'bg-[#0b1021]/90 border-white/10 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{meta.badge}</span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                      meta.scope === 'global'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                    }`}
                  >
                    {meta.scope === 'global'
                      ? language === 'ar'
                        ? 'عالمية'
                        : 'WORLD'
                      : language === 'ar'
                      ? 'أوروبية'
                      : 'UEFA'}
                  </span>
                </div>

                <div>
                  <div className="font-extrabold text-sm text-white line-clamp-1">
                    {language === 'ar' ? meta.nameAr : meta.name}
                  </div>
                  <div className="text-[11px] font-mono text-[#d4ff00] mt-0.5">
                    {language === 'ar'
                      ? `جائزة البطل: €${meta.prizeWinner}M`
                      : `Winner: €${meta.prizeWinner}M`}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] pt-1 border-t border-white/10">
                  {userChampion ? (
                    <span className="text-[#d4ff00] font-bold">
                      {language === 'ar' ? '🏆 توجت باللقب!' : '🏆 Champion!'}
                    </span>
                  ) : hasUserMatch ? (
                    <span className="text-emerald-400 font-bold">
                      {language === 'ar' ? '● مباراتك جاهزة' : '● Match Ready'}
                    </span>
                  ) : !st?.active ? (
                    <span className="text-slate-400">
                      {language === 'ar' ? 'انتهت النسخة' : 'Completed'}
                    </span>
                  ) : isUserIn ? (
                    <span className="text-amber-300">
                      {language === 'ar' ? 'خرجت من البطولة' : 'Eliminated'}
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      {language === 'ar' ? 'غير مشارك بعد' : 'Not Entered'}
                    </span>
                  )}
                  <span className="font-mono text-slate-400">#{st?.edition || 1}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected Tournament Spotlight with Official Competition Wallpaper */}
      {selectedState && (
        <div className="relative overflow-hidden bg-[#0b1021]/95 border border-white/15 rounded-3xl shadow-2xl">
          {/* Competition Official Backdrop Layer */}
          {selectedMeta.backdropImage && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <img
                src={selectedMeta.backdropImage}
                alt={selectedMeta.name}
                className="w-full h-full object-cover opacity-35 scale-105"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(8,13,28,0.58) 0%, rgba(8,13,28,0.88) 45%, rgba(8,12,24,0.97) 100%)'
                }}
              />
            </div>
          )}

          <div className="relative z-10 p-5 md:p-6 space-y-5">
            {/* Header Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-3xl border border-white/20 shadow-lg"
                  style={{ backgroundColor: `${selectedMeta.accentColor}30` }}
                >
                  {selectedMeta.badge}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg md:text-xl font-black text-white font-['Chakra_Petch',sans-serif]">
                      {language === 'ar' ? selectedMeta.nameAr : selectedMeta.name}
                    </h2>
                    <span className="text-xs font-mono text-slate-300 bg-black/40 px-2.5 py-0.5 rounded-full border border-white/10">
                      {language === 'ar'
                        ? `النسخة ${selectedState.edition}`
                        : `Edition ${selectedState.edition}`}
                    </span>
                    {selectedState.active && activeRound && (
                      <span
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border"
                        style={{
                          backgroundColor: `${selectedMeta.accentColor}26`,
                          borderColor: `${selectedMeta.accentColor}66`,
                          color: '#ffffff'
                        }}
                      >
                        {language === 'ar' ? activeRound.nameAr : activeRound.nameEn}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    {language === 'ar' ? selectedMeta.subtitleAr : selectedMeta.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {(!selectedState.userEntered || !selectedState.active) && (
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playSuccess();
                      onEnterOrRestartTournament(selectedState.id);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#d4ff00] hover:bg-white text-black font-black text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    {selectedState.active ? (
                      <>
                        <PlusCircle className="w-4 h-4" />
                        <span>
                          {language === 'ar'
                            ? 'المشاركة بهذه البطولة الآن'
                            : 'Enter This Tournament'}
                        </span>
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        <span>
                          {language === 'ar'
                            ? 'بدء نسخة جديدة بمشاركة ناديك'
                            : 'Start New Edition'}
                        </span>
                      </>
                    )}
                  </button>
                )}

                {selectedState.active && !userActiveMatch && (
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      onSimTournamentRound(selectedState.id);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#2997ff] hover:bg-blue-400 text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <FastForward className="w-4 h-4" />
                    <span>
                      {language === 'ar'
                        ? `محاكاة دور (${activeRound?.nameAr || ''})`
                        : `Sim Round (${activeRound?.nameEn || ''})`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Champion Banner */}
            {!selectedState.active && championTeam && (
              <div className="bg-gradient-to-r from-amber-500/20 via-[#d4ff00]/15 to-amber-500/20 border border-[#d4ff00]/50 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <CrestBadge
                    value={championTeam.badge}
                    alt={championTeam.name}
                    className="w-12 h-12"
                    emojiClassName="text-4xl"
                  />
                  <div>
                    <div className="text-xs font-mono text-[#d4ff00] font-bold flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {language === 'ar' ? 'بطل النسخة الحالية:' : 'Reigning Champion:'}
                      </span>
                    </div>
                    <div className="text-lg font-black text-white">
                      {language === 'ar' ? championTeam.nameAr : championTeam.name}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundService.playSuccess();
                    onEnterOrRestartTournament(selectedState.id);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#d4ff00] hover:bg-white text-black font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>
                    {language === 'ar' ? 'إطلاق موسم بطولة جديد' : 'Launch New Edition'}
                  </span>
                </button>
              </div>
            )}

            {/* Active User Match Card */}
            {selectedState.active && userActiveMatch && cupOpponent && (
              <div
                className="rounded-2xl p-5 flex flex-col lg:flex-row items-center justify-between gap-5 border backdrop-blur-md shadow-xl"
                style={{
                  background: `linear-gradient(120deg, ${selectedMeta.accentColor}28 0%, rgba(11,16,33,0.92) 55%, ${selectedMeta.accentColor}22 100%)`,
                  borderColor: `${selectedMeta.accentColor}66`
                }}
              >
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-3 sm:gap-5">
                    <div className="text-center">
                      <div className="w-14 h-14 rounded-2xl bg-black/50 border border-white/15 flex items-center justify-center p-2 mx-auto">
                        <CrestBadge
                          value={userTeam.badge}
                          alt={userTeam.name}
                          className="w-10 h-10"
                          emojiClassName="text-3xl"
                        />
                      </div>
                      <div className="text-xs font-bold text-white mt-1.5">
                        {language === 'ar' ? userTeam.nameAr : userTeam.name}
                      </div>
                      <div className="text-[10px] font-mono text-[#d4ff00]">
                        OVR {userTeam.rating}
                      </div>
                    </div>

                    <div className="px-2 sm:px-3 text-center">
                      <div
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1"
                        style={{
                          backgroundColor: `${selectedMeta.accentColor}30`,
                          color: '#ffffff'
                        }}
                      >
                        {language === 'ar' ? activeRound?.nameAr : activeRound?.nameEn}
                      </div>
                      <div className="text-lg font-black text-white font-['Chakra_Petch',sans-serif] my-0.5">
                        VS
                      </div>
                      <div className="text-[10px] font-mono text-emerald-400">
                        {activeRound?.isLeaguePhase
                          ? language === 'ar'
                            ? 'نقاط الدوري (+3 للفوز)'
                            : 'League Points (+3 Win)'
                          : `+€${selectedMeta.prizeRound}M`}
                      </div>
                    </div>

                    <div className="text-center">
                      <div className="w-14 h-14 rounded-2xl bg-black/50 border border-white/15 flex items-center justify-center p-2 mx-auto">
                        <CrestBadge
                          value={cupOpponent.badge}
                          alt={cupOpponent.name}
                          className="w-10 h-10"
                          emojiClassName="text-3xl"
                        />
                      </div>
                      <div className="text-xs font-bold text-white mt-1.5">
                        {language === 'ar' ? cupOpponent.nameAr : cupOpponent.name}
                      </div>
                      <div className="text-[10px] font-mono text-cyan-400">
                        OVR {cupOpponent.rating}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playSuccess();
                      onPlayTournamentMatch(selectedState.id, userActiveMatch.id);
                    }}
                    className="px-6 py-2.5 rounded-full bg-[#30d158] hover:bg-[#d4ff00] text-black font-black text-xs flex items-center gap-2 transition-all active:scale-95 shadow-lg cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-black" />
                    <span>
                      {language === 'ar' ? 'تقدّم للمباراة' : 'Advance to Match'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Phase Switcher (League Phase Table vs Knockout Bracket) */}
            {hasLeaguePhase && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="inline-flex bg-black/50 border border-white/10 rounded-xl p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      setViewMode('league');
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                      viewMode === 'league'
                        ? 'bg-[#d4ff00] text-black shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Table2 className="w-4 h-4" />
                    <span>
                      {language === 'ar'
                        ? `جدول دوري البطولة (${leagueRounds.length} جولات)`
                        : `League Phase (${leagueRounds.length} Matchdays)`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      setViewMode('knockout');
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                      viewMode === 'knockout'
                        ? 'bg-[#d4ff00] text-black shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <GitMerge className="w-4 h-4" />
                    <span>
                      {language === 'ar'
                        ? 'الأدوار الإقصائية (أفضل 8)'
                        : 'Knockout Bracket (Top 8)'}
                    </span>
                  </button>
                </div>

                <div className="text-[11px] text-slate-300 font-medium">
                  {language === 'ar'
                    ? 'المراكز #1 إلى #8 تتأهل مباشرة إلى ربع النهائي'
                    : 'Positions #1–#8 qualify directly to Quarter-Finals'}
                </div>
              </div>
            )}

            {/* VIEW 1: EUROPEAN LEAGUE PHASE TABLE + MATCHDAY SCHEDULE */}
            {hasLeaguePhase && viewMode === 'league' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Standings Table */}
                <div className="lg:col-span-7 bg-black/45 border border-white/10 rounded-2xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-white/5">
                    <span className="text-xs font-black text-white">
                      {language === 'ar'
                        ? `ترتيب ${selectedMeta.nameAr} - مرحلة الدوري`
                        : `${selectedMeta.name} - League Phase Table`}
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold">
                      {language === 'ar' ? 'المتأهلون: أفضل 8 أندية' : 'TOP 8 ADVANCE'}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-black/40 text-slate-400 font-mono text-[10px]">
                        <tr>
                          <th className="py-2.5 px-3 text-start">#</th>
                          <th className="py-2.5 px-2 text-start">
                            {language === 'ar' ? 'النادي' : 'Club'}
                          </th>
                          <th className="py-2.5 px-2 text-center">
                            {language === 'ar' ? 'ل' : 'P'}
                          </th>
                          <th className="py-2.5 px-2 text-center">
                            {language === 'ar' ? 'ف' : 'W'}
                          </th>
                          <th className="py-2.5 px-2 text-center">
                            {language === 'ar' ? 'ت' : 'D'}
                          </th>
                          <th className="py-2.5 px-2 text-center">
                            {language === 'ar' ? 'خ' : 'L'}
                          </th>
                          <th className="py-2.5 px-2 text-center">GD</th>
                          <th className="py-2.5 px-3 text-center font-black text-white">
                            {language === 'ar' ? 'ن' : 'PTS'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {sortedStandings.map((row, idx) => {
                          const club = findTeam(row.teamId);
                          const pos = idx + 1;
                          const isUser = row.teamId === userTeam.id;
                          const isTop8 = pos <= 8;
                          const gd = row.goalsFor - row.goalsAgainst;

                          return (
                            <tr
                              key={row.teamId}
                              className={`${
                                isUser
                                  ? 'bg-[#d4ff00]/15 text-white font-bold'
                                  : 'text-slate-200 hover:bg-white/5'
                              }`}
                            >
                              <td className="py-2 px-3 font-mono">
                                <span
                                  className={`inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-black ${
                                    isTop8
                                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-500/40'
                                      : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                                  }`}
                                >
                                  {pos}
                                </span>
                              </td>
                              <td className="py-2 px-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  {club && (
                                    <CrestBadge
                                      value={club.badge}
                                      alt={club.name}
                                      className="w-5 h-5"
                                      emojiClassName="text-sm"
                                    />
                                  )}
                                  <span className="truncate">
                                    {club
                                      ? language === 'ar'
                                        ? club.nameAr
                                        : club.name
                                      : row.teamId}
                                  </span>
                                  {isUser && (
                                    <span className="text-[9px] bg-[#d4ff00] text-black px-1.5 rounded font-black shrink-0">
                                      {language === 'ar' ? 'ناديـك' : 'YOU'}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2 px-2 text-center font-mono">{row.played}</td>
                              <td className="py-2 px-2 text-center font-mono text-emerald-400">
                                {row.won}
                              </td>
                              <td className="py-2 px-2 text-center font-mono text-slate-400">
                                {row.drawn}
                              </td>
                              <td className="py-2 px-2 text-center font-mono text-rose-400">
                                {row.lost}
                              </td>
                              <td className="py-2 px-2 text-center font-mono">
                                {gd > 0 ? `+${gd}` : gd}
                              </td>
                              <td className="py-2 px-3 text-center font-mono font-black text-[#d4ff00]">
                                {row.points}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* League Phase Matchdays Viewer */}
                <div className="lg:col-span-5 bg-black/45 border border-white/10 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                    <span className="text-xs font-black text-white">
                      {language === 'ar'
                        ? `مباريات ${inspectedLeagueRound?.nameAr || ''}`
                        : inspectedLeagueRound?.nameEn || ''}
                    </span>
                    <div className="flex items-center gap-1">
                      {leagueRounds.map((_, rIdx) => {
                        const isActiveRound =
                          selectedState.active && rIdx === selectedState.currentRoundIndex;
                        return (
                          <button
                            key={rIdx}
                            type="button"
                            onClick={() => {
                              soundService.playClick();
                              setInspectedLeagueRoundIdx(rIdx);
                            }}
                            className={`w-6 h-6 rounded-md text-[10px] font-mono font-bold transition-all cursor-pointer ${
                              inspectedLeagueRoundIdx === rIdx
                                ? 'bg-[#d4ff00] text-black'
                                : isActiveRound
                                ? 'bg-[#2997ff]/30 text-white border border-[#2997ff]'
                                : 'bg-white/10 text-slate-300 hover:bg-white/20'
                            }`}
                          >
                            {rIdx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
                    {(inspectedLeagueRound?.matches || []).map(m => {
                      const homeT = findTeam(m.homeTeamId);
                      const awayT = findTeam(m.awayTeamId);
                      const involvesUser =
                        m.homeTeamId === userTeam.id || m.awayTeamId === userTeam.id;

                      return (
                        <div
                          key={m.id}
                          className={`rounded-xl border p-2.5 text-xs flex items-center justify-between gap-2 ${
                            involvesUser
                              ? 'bg-[#1a2954]/85 border-[#d4ff00]/70'
                              : 'bg-black/35 border-white/10'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            {homeT && (
                              <CrestBadge
                                value={homeT.badge}
                                alt={homeT.name}
                                className="w-4 h-4"
                                emojiClassName="text-xs"
                              />
                            )}
                            <span
                              className={`truncate ${
                                m.homeTeamId === userTeam.id
                                  ? 'text-[#d4ff00] font-black'
                                  : 'text-slate-200'
                              }`}
                            >
                              {homeT
                                ? language === 'ar'
                                  ? homeT.nameAr
                                  : homeT.name
                                : 'TBD'}
                            </span>
                          </div>

                          <div className="px-2.5 py-1 rounded-lg bg-black/50 font-mono font-black text-white shrink-0">
                            {m.played ? `${m.homeScore} - ${m.awayScore}` : 'VS'}
                          </div>

                          <div className="flex items-center justify-end gap-1.5 min-w-0 flex-1">
                            <span
                              className={`truncate text-end ${
                                m.awayTeamId === userTeam.id
                                  ? 'text-[#d4ff00] font-black'
                                  : 'text-slate-200'
                              }`}
                            >
                              {awayT
                                ? language === 'ar'
                                  ? awayT.nameAr
                                  : awayT.name
                                : 'TBD'}
                            </span>
                            {awayT && (
                              <CrestBadge
                                value={awayT.badge}
                                alt={awayT.name}
                                className="w-4 h-4"
                                emojiClassName="text-xs"
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 2: KNOCKOUT BRACKET (QF → SF → FINAL) */}
            {(!hasLeaguePhase || viewMode === 'knockout') && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(hasLeaguePhase ? knockoutRounds : selectedState.rounds).map(round => {
                  const roundActualIdx = selectedState.rounds.indexOf(round);
                  const isCurrent =
                    selectedState.active &&
                    roundActualIdx === selectedState.currentRoundIndex;
                  return (
                    <div
                      key={round.nameEn}
                      className={`rounded-2xl border p-3.5 space-y-2.5 ${
                        isCurrent
                          ? 'bg-[#101a38]/90 border-[#2997ff]/50'
                          : 'bg-slate-950/65 border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                        <span className="text-xs font-black text-white">
                          {language === 'ar' ? round.nameAr : round.nameEn}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-mono bg-[#2997ff]/20 text-[#2997ff] px-2 py-0.5 rounded-full font-bold">
                            {language === 'ar' ? 'الحالي' : 'LIVE'}
                          </span>
                        )}
                      </div>

                      <div className="space-y-2">
                        {round.matches.map(m => {
                          const homeT = findTeam(m.homeTeamId);
                          const awayT = findTeam(m.awayTeamId);
                          const involvesUser =
                            m.homeTeamId === userTeam.id ||
                            m.awayTeamId === userTeam.id;
                          const homeWon = m.played && m.winnerId === m.homeTeamId;
                          const awayWon = m.played && m.winnerId === m.awayTeamId;

                          return (
                            <div
                              key={m.id}
                              className={`rounded-xl border p-2.5 text-xs space-y-1.5 ${
                                involvesUser
                                  ? 'bg-[#1a2954]/80 border-[#d4ff00]/60'
                                  : 'bg-black/35 border-white/10'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {homeT ? (
                                    <CrestBadge
                                      value={homeT.badge}
                                      alt={homeT.name}
                                      className="w-4 h-4"
                                      emojiClassName="text-xs"
                                    />
                                  ) : (
                                    <span className="w-4 h-4 rounded-full bg-white/10 inline-block shrink-0" />
                                  )}
                                  <span
                                    className={`truncate ${
                                      homeWon
                                        ? 'text-[#d4ff00] font-black'
                                        : m.homeTeamId === userTeam.id
                                        ? 'text-white font-bold'
                                        : 'text-slate-300'
                                    }`}
                                  >
                                    {homeT
                                      ? language === 'ar'
                                        ? homeT.nameAr
                                        : homeT.name
                                      : language === 'ar'
                                      ? 'متأهل من الدوري'
                                      : 'League Qualifier'}
                                  </span>
                                </div>
                                <span className="font-mono font-bold text-white shrink-0">
                                  {m.played ? m.homeScore : '-'}
                                  {m.played && typeof m.homePenalties === 'number'
                                    ? ` (${m.homePenalties})`
                                    : ''}
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {awayT ? (
                                    <CrestBadge
                                      value={awayT.badge}
                                      alt={awayT.name}
                                      className="w-4 h-4"
                                      emojiClassName="text-xs"
                                    />
                                  ) : (
                                    <span className="w-4 h-4 rounded-full bg-white/10 inline-block shrink-0" />
                                  )}
                                  <span
                                    className={`truncate ${
                                      awayWon
                                        ? 'text-[#d4ff00] font-black'
                                        : m.awayTeamId === userTeam.id
                                        ? 'text-white font-bold'
                                        : 'text-slate-300'
                                    }`}
                                  >
                                    {awayT
                                      ? language === 'ar'
                                        ? awayT.nameAr
                                        : awayT.name
                                      : language === 'ar'
                                      ? 'متأهل من الدوري'
                                      : 'League Qualifier'}
                                  </span>
                                </div>
                                <span className="font-mono font-bold text-white shrink-0">
                                  {m.played ? m.awayScore : '-'}
                                  {m.played && typeof m.awayPenalties === 'number'
                                    ? ` (${m.awayPenalties})`
                                    : ''}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Won Trophies History */}
      {historyTrophies.length > 0 && (
        <div className="bg-[#0b1021]/95 border border-white/10 rounded-3xl p-5 shadow-xl">
          <h3 className="text-sm font-black text-white flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-[#d4ff00]" />
            <span>
              {language === 'ar'
                ? 'سجل البطولات والكؤوس المحققة'
                : 'Club European & World Trophy Cabinet'}
            </span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {historyTrophies.map((tr, i) => (
              <div
                key={i}
                className="bg-slate-900/70 border border-[#d4ff00]/30 rounded-2xl p-3 flex items-center gap-3"
              >
                <Trophy className="w-5 h-5 text-[#d4ff00] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white truncate">
                    {tr.trophyName}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    {language === 'ar' ? `الموسم ${tr.season}` : `Season ${tr.season}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
