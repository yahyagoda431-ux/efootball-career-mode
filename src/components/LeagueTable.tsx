import React from 'react';
import { Team, Fixture, Player } from '../types/game';
import { getLeagueMeta, getLeagueZones, getPositionZoneType, sortLeagueStandings } from '../data/leagueRules';
import { CrestBadge } from './CrestBadge';
import { PlayerAvatar } from './PlayerAvatar';
import { Trophy, Medal } from 'lucide-react';

interface Props {
  teams: Team[];
  userTeamId: string;
  fixtures: Fixture[];
  currentWeek: number;
  selectedLeagueId?: string;
  language: 'ar' | 'en';
}

export const LeagueTable: React.FC<Props> = ({
  teams,
  userTeamId,
  currentWeek,
  selectedLeagueId,
  language
}) => {
  const activeLeague = getLeagueMeta(
    selectedLeagueId || teams.find(t => t.id === userTeamId)?.leagueId || teams[0]?.leagueId
  );

  const sortedTeams = sortLeagueStandings(teams);
  const zones = getLeagueZones(activeLeague.id, sortedTeams.length);

  // Collect all players across teams to compute Golden Boot top scorers
  const allPlayers: { player: Player; teamId: string; teamBadge: string; teamName: string; teamNameAr: string }[] = [];
  teams.forEach(t => {
    t.players.forEach(p => {
      allPlayers.push({
        player: p,
        teamId: t.id,
        teamBadge: t.badge,
        teamName: t.name,
        teamNameAr: t.nameAr
      });
    });
  });

  const sortedScorers = allPlayers
    .sort(
      (a, b) =>
        (b.player.goals || 0) - (a.player.goals || 0) ||
        (b.player.assists || 0) - (a.player.assists || 0) ||
        b.player.overall - a.player.overall
    )
    .slice(0, 8);

  const getZoneBadgeStyle = (zone: ReturnType<typeof getPositionZoneType>, rank: number) => {
    if (rank === 1 && zone !== 'relegated') {
      return 'bg-[#d4ff00] text-black font-black';
    }
    switch (zone) {
      case 'ucl':
        return 'bg-blue-500/25 text-blue-300 border border-blue-400/40 font-bold';
      case 'uel':
        return 'bg-orange-500/25 text-orange-300 border border-orange-400/40 font-bold';
      case 'uecl':
        return 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 font-bold';
      case 'cwc':
        return 'bg-amber-500/25 text-amber-300 border border-amber-400/40 font-bold';
      case 'supercup':
        return 'bg-purple-500/25 text-purple-300 border border-purple-400/40 font-bold';
      case 'promoted':
        return 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 font-bold';
      case 'relegated':
        return 'bg-rose-500/25 text-rose-300 border border-rose-500/50 font-bold';
      default:
        return 'text-slate-400';
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 font-['Readex_Pro',sans-serif]">
      {/* Active League Showcase Banner */}
      <div className="bg-gradient-to-r from-[#0c142c] via-[#101b3b] to-[#0c142c] border border-slate-800 rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-center text-3xl shadow-lg">
            {activeLeague.countryFlag}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl md:text-2xl font-black text-white font-['Chakra_Petch',sans-serif]">
                {language === 'ar' ? activeLeague.nameAr : activeLeague.name}
              </h1>
              <CrestBadge value={activeLeague.logo} alt={activeLeague.name} className="w-7 h-7" emojiClassName="text-base" />
              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                  zones.tier === 2
                    ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                }`}
              >
                {zones.tier === 2
                  ? language === 'ar'
                    ? 'دوري القسم الثاني'
                    : 'Division 2'
                  : language === 'ar'
                  ? 'الدوري الممتاز'
                  : 'Tier 1'}
              </span>
            </div>
            <p className="text-xs text-[#d4ff00] font-medium flex items-center gap-1.5 mt-0.5">
              <Trophy className="w-3.5 h-3.5" />
              <span>{language === 'ar' ? activeLeague.trophyNameAr : activeLeague.trophyName}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-900/80 border border-slate-800 px-4 py-2 rounded-2xl text-center">
            <span className="block text-[10px] text-slate-400 font-mono uppercase">{language === 'ar' ? 'الجولة الحالية' : 'Round'}</span>
            <span className="text-base font-black text-white font-mono">{currentWeek}</span>
          </div>
          <div className="bg-slate-900/80 border border-slate-800 px-4 py-2 rounded-2xl text-center">
            <span className="block text-[10px] text-slate-400 font-mono uppercase">{language === 'ar' ? 'أندية الدوري' : 'Clubs'}</span>
            <span className="text-base font-black text-[#d4ff00] font-mono">{teams.length}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Cols: Main League Standings Table */}
        <div className="lg:col-span-2 bg-[#0b1021] border border-[#1b2640] rounded-3xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#d4ff00]" />
              <span>{language === 'ar' ? 'جدول الترتيب وقواعد التأهل والهبوط' : 'Standings & Qualification Rules'}</span>
            </h2>
            <span className="text-xs font-mono text-slate-400">
              {language === 'ar' ? `الأسبوع ${currentWeek}` : `Week ${currentWeek}`}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-bold">
                  <th className="py-2.5 px-2 text-start">#</th>
                  <th className="py-2.5 px-2 text-start font-sans">{language === 'ar' ? 'النادي' : 'Club'}</th>
                  <th className="py-2.5 px-2 text-center">{language === 'ar' ? 'لعب' : 'P'}</th>
                  <th className="py-2.5 px-2 text-center">{language === 'ar' ? 'ف' : 'W'}</th>
                  <th className="py-2.5 px-2 text-center">{language === 'ar' ? 'ت' : 'D'}</th>
                  <th className="py-2.5 px-2 text-center">{language === 'ar' ? 'خ' : 'L'}</th>
                  <th className="py-2.5 px-2 text-center">{language === 'ar' ? 'له/عليه' : 'GF/GA'}</th>
                  <th className="py-2.5 px-2 text-center">{language === 'ar' ? 'الفرق' : 'GD'}</th>
                  <th className="py-2.5 px-2 text-center text-[#d4ff00] font-black">{language === 'ar' ? 'النقاط' : 'PTS'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {sortedTeams.map((team, idx) => {
                  const rank = idx + 1;
                  const isUser = team.id === userTeamId;
                  const gd = team.stats.goalsFor - team.stats.goalsAgainst;
                  const zone = getPositionZoneType(activeLeague.id, rank, sortedTeams.length);
                  return (
                    <tr
                      key={team.id}
                      className={`hover:bg-slate-800/40 transition-colors ${
                        isUser ? 'bg-[#152347]/70 font-bold' : ''
                      } ${zone === 'relegated' ? 'bg-rose-950/15' : ''}`}
                    >
                      <td className="py-3 px-2">
                        <span
                          className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[10px] ${getZoneBadgeStyle(
                            zone,
                            rank
                          )}`}
                        >
                          {rank}
                        </span>
                      </td>
                      <td className="py-3 px-2 font-sans font-bold flex items-center gap-2 text-white">
                        <CrestBadge value={team.badge} alt={team.name} className="w-6 h-6" emojiClassName="text-base" />
                        <span>{language === 'ar' ? team.nameAr : team.name}</span>
                        {isUser && (
                          <span className="text-[9px] bg-[#d4ff00] text-black px-1.5 py-0.5 rounded font-black">
                            YOU
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-2 text-center text-slate-300 tabular-nums">{team.stats.played}</td>
                      <td className="py-3 px-2 text-center text-emerald-400 tabular-nums">{team.stats.won}</td>
                      <td className="py-3 px-2 text-center text-amber-400 tabular-nums">{team.stats.drawn}</td>
                      <td className="py-3 px-2 text-center text-rose-400 tabular-nums">{team.stats.lost}</td>
                      <td className="py-3 px-2 text-center text-slate-400 tabular-nums">{team.stats.goalsFor}:{team.stats.goalsAgainst}</td>
                      <td className={`py-3 px-2 text-center tabular-nums ${gd > 0 ? 'text-emerald-400' : gd < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                        {gd > 0 ? `+${gd}` : gd}
                      </td>
                      <td className="py-3 px-2 text-center text-[#d4ff00] font-black text-sm tabular-nums">
                        {team.stats.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Qualification & Relegation/Promotion Zone Legend */}
          <div className="mt-5 pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-3 text-[11px]">
            {zones.ucl && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-400/30 text-blue-200">
                <span className="w-2 h-2 rounded-full bg-blue-400" />
                {language === 'ar'
                  ? `المراكز ${zones.ucl[0]}-${zones.ucl[1]}: دوري أبطال أوروبا`
                  : `Pos ${zones.ucl[0]}-${zones.ucl[1]}: UEFA Champions League`}
              </span>
            )}
            {zones.uel && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-500/15 border border-orange-400/30 text-orange-200">
                <span className="w-2 h-2 rounded-full bg-orange-400" />
                {language === 'ar'
                  ? `المراكز ${zones.uel[0] === zones.uel[1] ? zones.uel[0] : `${zones.uel[0]}-${zones.uel[1]}`}: الدوري الأوروبي`
                  : `Pos ${zones.uel[0] === zones.uel[1] ? zones.uel[0] : `${zones.uel[0]}-${zones.uel[1]}`}: Europa League`}
              </span>
            )}
            {zones.uecl && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                {language === 'ar'
                  ? `المركز ${zones.uecl[0]}: دوري المؤتمر الأوروبي`
                  : `Pos ${zones.uecl[0]}: Conference League`}
              </span>
            )}
            {zones.cwc && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-200">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                {language === 'ar'
                  ? `المراكز ${zones.cwc[0]}-${zones.cwc[1]}: كأس العالم للأندية`
                  : `Pos ${zones.cwc[0]}-${zones.cwc[1]}: Club World Cup`}
              </span>
            )}
            {zones.supercup && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-400/30 text-purple-200">
                <span className="w-2 h-2 rounded-full bg-purple-400" />
                {language === 'ar'
                  ? `المركز ${zones.supercup[0]}: السوبر القاري`
                  : `Pos ${zones.supercup[0]}: Super Cup`}
              </span>
            )}
            {zones.promotion && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                {language === 'ar'
                  ? `المراكز ${zones.promotion[0]}-${zones.promotion[1]}: صعود للدوري الممتاز`
                  : `Pos ${zones.promotion[0]}-${zones.promotion[1]}: Promoted to Tier 1`}
              </span>
            )}
            {zones.relegation && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-200">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                {language === 'ar'
                  ? `المراكز ${zones.relegation[0]}-${zones.relegation[1]}: هبوط إلى دوري القسم الثاني`
                  : `Pos ${zones.relegation[0]}-${zones.relegation[1]}: Relegated to Division 2`}
              </span>
            )}
          </div>
        </div>

        {/* Right Col: Top Scorers (Golden Boot) */}
        <div className="bg-[#0b1021] border border-[#1b2640] rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Medal className="w-5 h-5 text-amber-400" />
              <span>{language === 'ar' ? 'سباق الحذاء الذهبي' : 'Golden Boot Race'}</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              {language === 'ar' ? 'الهدافون' : 'Top Scorers'}
            </span>
          </div>

          <div className="space-y-2.5">
            {sortedScorers.map((item, idx) => {
              const isUserClub = item.teamId === userTeamId;
              return (
                <div
                  key={item.player.id}
                  className={`p-3 border rounded-2xl flex items-center justify-between ${
                    isUserClub
                      ? 'bg-emerald-950/35 border-[#30d158]/40'
                      : 'bg-slate-900/60 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-6 h-6 rounded-xl flex items-center justify-center text-xs font-black font-['Chakra_Petch',sans-serif] shrink-0 ${
                      idx === 0 ? 'bg-amber-400 text-black' : idx === 1 ? 'bg-slate-300 text-black' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {idx + 1}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-[#141a24] border border-slate-700/80 overflow-hidden flex items-end justify-center shrink-0">
                      <PlayerAvatar alt={item.player.name} className="w-9 h-9" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                        <span className="truncate">{language === 'ar' ? item.player.nameAr : item.player.name}</span>
                        <CrestBadge value={item.teamBadge} alt={item.teamName} className="w-4 h-4 shrink-0" emojiClassName="text-xs" />
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono truncate">
                        {language === 'ar' ? item.teamNameAr : item.teamName} · {item.player.position}
                        {(item.player.assists || 0) > 0 && (
                          <span className="text-sky-400 ms-1.5">
                            · {item.player.assists} {language === 'ar' ? 'تمريرة' : 'A'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-end font-mono shrink-0 ms-2">
                    <div className="text-base font-black text-[#d4ff00] tabular-nums">
                      {item.player.goals}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {language === 'ar' ? 'أهداف' : 'Goals'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
