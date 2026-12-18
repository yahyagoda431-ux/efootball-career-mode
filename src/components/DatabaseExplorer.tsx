import React, { useState, useEffect, useMemo } from 'react';
import { Player, Team } from '../types/game';
import {
  loadCsvDatabase,
  CsvDatabaseSnapshot,
  csvRecordToPlayer
} from '../services/csvDatabase';
import { soundService } from '../services/sound';
import { PlayerAvatar } from './PlayerAvatar';
import { TransferNegotiationModal } from './TransferNegotiationModal';
import {
  Database,
  Search,
  Users,
  Shield,
  Trophy,
  Calendar,
  History,
  UserPlus,
  MapPin,
  Loader2
} from 'lucide-react';

interface Props {
  userTeam: Team;
  onSignPlayer: (player: Player, transferFee: number, wage: number, exchangePlayerId?: string) => void;
  language: 'ar' | 'en';
}

type DbTab = 'players' | 'teams' | 'competitions' | 'matches' | 'seasons';

export const DatabaseExplorer: React.FC<Props> = ({
  userTeam,
  onSignPlayer,
  language
}) => {
  const [db, setDb] = useState<CsvDatabaseSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<DbTab>('players');
  const [query, setQuery] = useState<string>('');
  const [negotiatingPlayer, setNegotiatingPlayer] = useState<Player | null>(null);

  useEffect(() => {
    let active = true;
    loadCsvDatabase()
      .then(snapshot => {
        if (active) {
          setDb(snapshot);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError(language === 'ar' ? 'تعذر تحميل ملفات البيانات CSV.' : 'Failed to load CSV datasets.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [language]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredPlayers = useMemo(() => {
    if (!db) return [];
    const list = normalizedQuery
      ? db.playerNames.filter(
          p =>
            p.displayName.toLowerCase().includes(normalizedQuery) ||
            p.alias.toLowerCase().includes(normalizedQuery)
        )
      : db.playerNames;
    return list.slice(0, 48).map(csvRecordToPlayer);
  }, [db, normalizedQuery]);

  const filteredTeams = useMemo(() => {
    if (!db) return [];
    const list = normalizedQuery
      ? db.teams.filter(
          t =>
            t.name.toLowerCase().includes(normalizedQuery) ||
            t.country.toLowerCase().includes(normalizedQuery) ||
            t.stadium.toLowerCase().includes(normalizedQuery)
        )
      : db.teams;
    return list.slice(0, 60);
  }, [db, normalizedQuery]);

  const filteredCompetitions = useMemo(() => {
    if (!db) return [];
    const list = normalizedQuery
      ? db.competitions.filter(
          c =>
            c.name.toLowerCase().includes(normalizedQuery) ||
            c.country.toLowerCase().includes(normalizedQuery)
        )
      : db.competitions;
    return list.slice(0, 120);
  }, [db, normalizedQuery]);

  const filteredMatches = useMemo(() => {
    if (!db) return [];
    if (!normalizedQuery) return db.matches;
    return db.matches.filter(
      m =>
        m.homeTeam.toLowerCase().includes(normalizedQuery) ||
        m.awayTeam.toLowerCase().includes(normalizedQuery) ||
        m.comp.toLowerCase().includes(normalizedQuery)
    );
  }, [db, normalizedQuery]);

  const filteredSeasons = useMemo(() => {
    if (!db) return [];
    const list = normalizedQuery
      ? db.seasons.filter(s => s.name.toLowerCase().includes(normalizedQuery))
      : db.seasons;
    return list.slice(0, 90);
  }, [db, normalizedQuery]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-8 flex flex-col items-center justify-center min-h-[420px] font-['Readex_Pro',sans-serif]">
        <Loader2 className="w-10 h-10 text-[#00f0ff] animate-spin mb-3" />
        <p className="text-sm font-bold text-white">
          {language === 'ar'
            ? 'جارٍ تحميل وفهرسة قواعد بيانات كرة القدم (CSV)...'
            : 'Loading and indexing global football CSV datasets...'}
        </p>
      </div>
    );
  }

  if (error || !db) {
    return (
      <div className="max-w-4xl mx-auto p-6 text-center text-rose-400 text-sm">
        {error || 'Database unavailable'}
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6 font-['Readex_Pro',sans-serif]">
      {/* Header & Loaded CSV Stats */}
      <div className="bg-[#0b1021] border border-[#1b2640] rounded-3xl p-5 md:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl md:text-2xl font-black text-white flex items-center gap-2.5 font-['Chakra_Petch',sans-serif]">
              <Database className="w-6 h-6 text-[#00f0ff]" />
              <span>
                {language === 'ar'
                  ? 'قاعدة البيانات العالمية المحملة (CSV)'
                  : 'Loaded Global Football CSV Database'}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {language === 'ar'
                ? 'تم تحميل وربط ملفات الأندية واللاعبين والبطولات والمواسم وسجل المباريات بنجاح — يمكنك البحث والتعاقد مع أي لاعب مباشرة.'
                : 'All 5 CSV datasets loaded and indexed — search clubs, competitions, historical xG matches, or sign any player.'}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900/90 px-4 py-2 rounded-xl border border-slate-800 text-xs font-mono">
            <span className="text-slate-400">{language === 'ar' ? 'ميزانيتك:' : 'Budget:'}</span>
            <span className="text-[#d4ff00] font-black">€{userTeam.transferBudget}M</span>
          </div>
        </div>

        {/* 5 Dataset Summary Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            {
              id: 'players' as const,
              icon: <Users className="w-4 h-4 text-[#d4ff00]" />,
              labelAr: 'أسماء اللاعبين',
              labelEn: 'Player Names',
              count: db.stats.namesTotalRows.toLocaleString()
            },
            {
              id: 'teams' as const,
              icon: <Shield className="w-4 h-4 text-[#00f0ff]" />,
              labelAr: 'الأندية العالمية',
              labelEn: 'World Clubs',
              count: db.stats.teamsCount.toLocaleString()
            },
            {
              id: 'competitions' as const,
              icon: <Trophy className="w-4 h-4 text-amber-400" />,
              labelAr: 'البطولات والدوريات',
              labelEn: 'Competitions',
              count: db.stats.competitionsCount.toLocaleString()
            },
            {
              id: 'matches' as const,
              icon: <History className="w-4 h-4 text-emerald-400" />,
              labelAr: 'سجل المباريات xG',
              labelEn: 'Match Archive',
              count: db.stats.matchesCount.toLocaleString()
            },
            {
              id: 'seasons' as const,
              icon: <Calendar className="w-4 h-4 text-purple-400" />,
              labelAr: 'المواسم التاريخية',
              labelEn: 'Seasons',
              count: db.stats.seasonsCount.toLocaleString()
            }
          ].map(card => (
            <button
              key={card.id}
              type="button"
              onClick={() => {
                soundService.playClick();
                setActiveSubTab(card.id);
              }}
              className={`p-3 rounded-2xl border text-start transition-all cursor-pointer ${
                activeSubTab === card.id
                  ? 'bg-[#152347] border-[#00f0ff] shadow-lg'
                  : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                {card.icon}
                <span className="text-sm font-black font-mono text-white">{card.count}</span>
              </div>
              <div className="text-[11px] font-bold text-slate-300 truncate">
                {language === 'ar' ? card.labelAr : card.labelEn}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-[#0b1021] border border-[#1b2640] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 left-3" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={
              language === 'ar'
                ? 'ابحث بالاسم، النادي، الدولة، الملعب، أو البطولة...'
                : 'Search by player, club, country, stadium, or competition...'
            }
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00f0ff]"
          />
        </div>

        <div className="text-xs font-mono text-slate-400">
          {activeSubTab === 'players' && `${db.playerNames.length.toLocaleString()} ${language === 'ar' ? 'لاعب فريد متاح' : 'unique players'}`}
          {activeSubTab === 'teams' && `${db.teams.length.toLocaleString()} ${language === 'ar' ? 'نادي مسجل' : 'clubs indexed'}`}
          {activeSubTab === 'competitions' && `${db.competitions.length} ${language === 'ar' ? 'بطولة' : 'competitions'}`}
          {activeSubTab === 'matches' && `${db.matches.length} ${language === 'ar' ? 'مباراة تاريخية' : 'historical matches'}`}
          {activeSubTab === 'seasons' && `${db.seasons.length.toLocaleString()} ${language === 'ar' ? 'موسم' : 'seasons'}`}
        </div>
      </div>

      {/* SUBTAB 1: PLAYERS FROM names_43b6464c.csv */}
      {activeSubTab === 'players' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredPlayers.map(player => (
            <div
              key={player.id}
              className="bg-[#0b1021] border border-[#1b2640] hover:border-[#00f0ff]/60 rounded-2xl p-4 flex flex-col justify-between transition-all shadow-lg"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#141a24] border border-slate-700/80 overflow-hidden flex items-end justify-center shrink-0">
                      <PlayerAvatar alt={player.name} className="w-11 h-11" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-lg font-black font-['Chakra_Petch',sans-serif] text-[#d4ff00]">
                          {player.overall}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded">
                          {player.position}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-sm text-white truncate">{player.name}</h4>
                    </div>
                  </div>
                  <span className="text-base shrink-0">{player.flag}</span>
                </div>

                <div className="text-[11px] text-slate-400 font-mono mb-3">
                  {player.nationality} · {player.age} {language === 'ar' ? 'سنة' : 'yo'} · €{player.value}M
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setNegotiatingPlayer(player);
                }}
                className="w-full py-2 bg-gradient-to-r from-[#00f0ff] to-[#0094ff] text-black font-extrabold text-xs rounded-xl hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'التفاوض والتعاقد' : 'Negotiate & Sign'}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* SUBTAB 2: TEAMS FROM teams_41c6fe53.csv */}
      {activeSubTab === 'teams' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTeams.map(team => (
            <div
              key={team.reepId}
              className="bg-[#0b1021] border border-[#1b2640] rounded-2xl p-4 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-black text-sm text-white">{team.name}</h4>
                  {team.country && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300 shrink-0">
                      {team.country}
                    </span>
                  )}
                </div>
                {team.stadium && (
                  <div className="text-xs text-slate-400 flex items-center gap-1 mt-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#d4ff00] shrink-0" />
                    <span className="truncate">{team.stadium}</span>
                  </div>
                )}
              </div>
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>{team.founded ? `Est. ${team.founded.slice(0, 4)}` : 'Club Record'}</span>
                <span>{team.reepId}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUBTAB 3: COMPETITIONS FROM competitions_61c9cc3a.csv */}
      {activeSubTab === 'competitions' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredCompetitions.map(comp => (
            <div
              key={comp.reepId}
              className="bg-[#0b1021] border border-[#1b2640] rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-white truncate">{comp.name}</h4>
                <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                  {comp.country || 'International'} · {comp.reepId}
                </div>
              </div>
              <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            </div>
          ))}
        </div>
      )}

      {/* SUBTAB 4: HISTORICAL MATCHES FROM match_dictionary_597a3079.csv */}
      {activeSubTab === 'matches' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMatches.map((m, idx) => (
            <div
              key={`${m.date}_${idx}`}
              className="bg-[#0b1021] border border-[#1b2640] rounded-2xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-cyan-300">
                <span>{m.comp} · {m.round}</span>
                <span className="text-slate-400">{m.date} {m.time}</span>
              </div>
              <div className="flex items-center justify-between bg-slate-900/75 rounded-xl px-4 py-3">
                <span className="font-bold text-xs sm:text-sm text-white truncate max-w-[36%]">{m.homeTeam}</span>
                <div className="text-center px-2">
                  <div className="text-lg font-black font-['Chakra_Petch',sans-serif] text-[#d4ff00]">
                    {m.homeGoals} - {m.awayGoals}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    xG: {Number(m.homeXg).toFixed(2)} vs {Number(m.awayXg).toFixed(2)}
                  </div>
                </div>
                <span className="font-bold text-xs sm:text-sm text-white truncate max-w-[36%] text-end">{m.awayTeam}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUBTAB 5: SEASONS FROM seasons_065e9a9a.csv */}
      {activeSubTab === 'seasons' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredSeasons.map(season => (
            <div
              key={season.reepId}
              className="bg-[#0b1021] border border-[#1b2640] rounded-xl px-4 py-3 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-bold text-white truncate">{season.name}</span>
              <span className="text-[10px] font-mono text-slate-500 shrink-0">{season.reepId}</span>
            </div>
          ))}
        </div>
      )}

      {/* New Transfer Negotiation Modal */}
      {negotiatingPlayer && (
        <TransferNegotiationModal
          player={negotiatingPlayer}
          userTeam={userTeam}
          language={language}
          onCompleteSigning={(signedPlayer, paidNow, wage, exchangeId) => {
            onSignPlayer(signedPlayer, paidNow, wage, exchangeId);
            setNegotiatingPlayer(null);
          }}
          onClose={() => setNegotiatingPlayer(null)}
        />
      )}
    </div>
  );
};
