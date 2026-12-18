import { SeasonOutcome, Team, TournamentId } from '../types/game';
import { INITIAL_TEAMS, WORLD_LEAGUES } from './initialTeams';
import { LeagueMetadata, SECOND_DIVISION_LEAGUES, SECOND_DIVISION_TEAMS } from './secondDivisions';

export const ALL_LEAGUES_META: LeagueMetadata[] = [
  ...WORLD_LEAGUES.map(l => ({
    ...l,
    tier: (l.id === 'league_championship' ? 2 : 1) as 1 | 2
  })),
  ...SECOND_DIVISION_LEAGUES
];

export const ALL_MASTER_TEAMS: Team[] = [...INITIAL_TEAMS, ...SECOND_DIVISION_TEAMS];

export function getLeagueMeta(leagueId?: string): LeagueMetadata {
  return (
    ALL_LEAGUES_META.find(l => l.id === leagueId) ||
    ALL_LEAGUES_META[0]
  );
}

export interface LeagueRuleZones {
  tier: 1 | 2;
  secondDivisionId?: string;
  firstDivisionId?: string;
  ucl?: [number, number];
  uel?: [number, number];
  uecl?: [number, number];
  cwc?: [number, number];
  supercup?: [number, number];
  promotion?: [number, number];
  relegation?: [number, number];
}

const DIVISION_PAIR_SECOND: Record<string, string> = {
  league_epl: 'league_championship',
  league_laliga: 'league_laliga_2',
  league_bundesliga: 'league_bundesliga_2',
  league_seriea: 'league_seriea_2',
  league_ligue1: 'league_ligue1_2',
  league_portugal: 'league_portugal_2',
  league_saudi: 'league_saudi_2',
  league_egypt: 'league_egypt_2',
  league_world: 'league_world_2'
};

const DIVISION_PAIR_FIRST: Record<string, string> = {
  league_championship: 'league_epl',
  league_laliga_2: 'league_laliga',
  league_bundesliga_2: 'league_bundesliga',
  league_seriea_2: 'league_seriea',
  league_ligue1_2: 'league_ligue1',
  league_portugal_2: 'league_portugal',
  league_saudi_2: 'league_saudi',
  league_egypt_2: 'league_egypt',
  league_world_2: 'league_world'
};

export function getLeagueZones(leagueId: string, totalTeams: number): LeagueRuleZones {
  const n = Math.max(4, totalTeams);

  // Tier 2 Divisions -> Fight for Promotion to Division 1
  if (DIVISION_PAIR_FIRST[leagueId]) {
    const promoSpots = n >= 16 ? 3 : 2;
    return {
      tier: 2,
      firstDivisionId: DIVISION_PAIR_FIRST[leagueId],
      promotion: [1, Math.min(promoSpots, n - 1)]
    };
  }

  const secondDivisionId = DIVISION_PAIR_SECOND[leagueId] || 'league_world_2';
  const relCount = n >= 16 ? 3 : 2;
  const relStart = Math.max(2, n - relCount + 1);
  const maxQualSpot = relStart - 1;

  // Non-European leagues -> Club World Cup & Intercontinental Super Cup
  if (leagueId === 'league_saudi' || leagueId === 'league_egypt') {
    const cwcEnd = Math.min(n >= 8 ? 2 : 1, maxQualSpot);
    const superStart = cwcEnd + 1;
    return {
      tier: 1,
      secondDivisionId,
      cwc: [1, cwcEnd],
      supercup: superStart <= maxQualSpot ? [superStart, Math.min(superStart, maxQualSpot)] : undefined,
      relegation: [relStart, n]
    };
  }

  // European / World Elite Top-Tier Rules
  if (leagueId === 'league_laliga' || leagueId === 'league_epl' || leagueId === 'league_ligue1') {
    const uclEnd = Math.min(n >= 9 ? 4 : 2, maxQualSpot);
    const uelStart = uclEnd + 1;
    const uelEnd = Math.min(n >= 9 ? 6 : 3, maxQualSpot);
    const ueclSpot = uelEnd + 1;
    return {
      tier: 1,
      secondDivisionId,
      ucl: [1, uclEnd],
      uel: uelStart <= uelEnd ? [uelStart, uelEnd] : undefined,
      uecl: ueclSpot <= maxQualSpot ? [ueclSpot, ueclSpot] : undefined,
      relegation: [relStart, n]
    };
  }

  if (leagueId === 'league_portugal') {
    const uclEnd = Math.min(2, maxQualSpot);
    const uelSpot = uclEnd + 1;
    const ueclSpot = uelSpot + 1;
    return {
      tier: 1,
      secondDivisionId,
      ucl: [1, uclEnd],
      uel: uelSpot <= maxQualSpot ? [uelSpot, uelSpot] : undefined,
      uecl: ueclSpot <= maxQualSpot ? [ueclSpot, ueclSpot] : undefined,
      relegation: [relStart, n]
    };
  }

  if (leagueId === 'league_bundesliga') {
    const uclEnd = Math.min(n >= 12 ? 4 : 2, maxQualSpot);
    const uelSpot = uclEnd + 1;
    const ueclSpot = uelSpot + 1;
    return {
      tier: 1,
      secondDivisionId,
      ucl: [1, uclEnd],
      uel: uelSpot <= maxQualSpot ? [uelSpot, uelSpot] : undefined,
      uecl: ueclSpot <= maxQualSpot ? [ueclSpot, ueclSpot] : undefined,
      relegation: [relStart, n]
    };
  }

  // Serie A / World Elite (6 teams by default, scales up if larger)
  const uclEnd = Math.min(n >= 12 ? 4 : 2, maxQualSpot);
  const uelSpot = uclEnd + 1;
  const ueclSpot = uelSpot + 1;
  return {
    tier: 1,
    secondDivisionId,
    ucl: [1, uclEnd],
    uel: uelSpot <= maxQualSpot ? [uelSpot, uelSpot] : undefined,
    uecl: ueclSpot <= maxQualSpot ? [ueclSpot, ueclSpot] : undefined,
    relegation: [relStart, n]
  };
}

export function getPositionZoneType(
  leagueId: string,
  rank: number,
  totalTeams: number
): SeasonOutcome['outcomeType'] {
  const zones = getLeagueZones(leagueId, totalTeams);
  const inRange = (r?: [number, number]) => Boolean(r && rank >= r[0] && rank <= r[1]);

  if (inRange(zones.promotion)) return 'promoted';
  if (inRange(zones.relegation)) return 'relegated';
  if (inRange(zones.ucl)) return 'ucl';
  if (inRange(zones.uel)) return 'uel';
  if (inRange(zones.uecl)) return 'uecl';
  if (inRange(zones.cwc)) return 'cwc';
  if (inRange(zones.supercup)) return 'supercup';
  return 'stayed';
}

export function evaluateSeasonOutcome(
  leagueId: string,
  rank: number,
  totalTeams: number,
  isUserChampion: boolean
): SeasonOutcome {
  const zones = getLeagueZones(leagueId, totalTeams);
  const outcomeType = getPositionZoneType(leagueId, rank, totalTeams);

  let nextLeagueId = leagueId;
  let qualifiedTournamentId: TournamentId | null = null;
  let prizeMoney = 8;

  if (outcomeType === 'relegated' && zones.secondDivisionId) {
    nextLeagueId = zones.secondDivisionId;
    prizeMoney = 4;
  } else if (outcomeType === 'promoted' && zones.firstDivisionId) {
    nextLeagueId = zones.firstDivisionId;
    prizeMoney = isUserChampion ? 22 : 16;
  } else if (outcomeType === 'ucl' || outcomeType === 'uel' || outcomeType === 'uecl' || outcomeType === 'cwc' || outcomeType === 'supercup') {
    qualifiedTournamentId = outcomeType;
    prizeMoney = isUserChampion ? 35 : outcomeType === 'ucl' || outcomeType === 'cwc' ? 24 : 15;
  } else {
    prizeMoney = isUserChampion ? 30 : 10;
  }

  return {
    outcomeType,
    rank,
    totalTeams,
    previousLeagueId: leagueId,
    nextLeagueId,
    qualifiedTournamentId,
    prizeMoney
  };
}

export function sortLeagueStandings(teams: Team[]): Team[] {
  return [...teams].sort((a, b) => {
    if (b.stats.points !== a.stats.points) return b.stats.points - a.stats.points;
    const gdA = a.stats.goalsFor - a.stats.goalsAgainst;
    const gdB = b.stats.goalsFor - b.stats.goalsAgainst;
    if (gdB !== gdA) return gdB - gdA;
    if (b.stats.goalsFor !== a.stats.goalsFor) return b.stats.goalsFor - a.stats.goalsFor;
    return b.rating - a.rating;
  });
}

function resetTeamSeasonStats(team: Team, leagueId: string, bonusBudget: number): Team {
  return {
    ...team,
    leagueId,
    transferBudget: +(team.transferBudget + bonusBudget).toFixed(1),
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: team.players.map(p => ({
      ...p,
      goals: 0,
      assists: 0,
      yellowCards: 0,
      redCards: 0,
      matchesPlayed: 0
    }))
  };
}

/**
 * Transitions the league table into the next season:
 * - Relegated user moves to Division 2 alongside bottom AI clubs + fresh Div 2 opponents.
 * - Promoted user moves up to Division 1 alongside top Div 2 clubs + Div 1 opponents.
 * - Otherwise swaps relegated/promoted AI teams in the current division for realistic turnover.
 */
export function buildNextSeasonTeams(
  currentTeams: Team[],
  userTeamId: string,
  outcome: SeasonOutcome,
  allWorldTeams: Team[] = ALL_MASTER_TEAMS
): Team[] {
  const sorted = sortLeagueStandings(currentTeams);
  const userClub = sorted.find(t => t.id === userTeamId) || sorted[0];
  const nextLeagueId = outcome.nextLeagueId;

  // Case 1: User moved to a different division (Relegated to Div 2 OR Promoted to Div 1)
  if (nextLeagueId !== outcome.previousLeagueId) {
    const targetMasterClubs = (JSON.parse(JSON.stringify(allWorldTeams)) as Team[])
      .filter(t => t.leagueId === nextLeagueId && t.id !== userTeamId)
      .map(t => ({ ...t, isUser: false }));

    const partnerRelegatedOrPromoted =
      outcome.outcomeType === 'relegated'
        ? sorted.filter(t => t.id !== userTeamId).slice(-1)
        : sorted.filter(t => t.id !== userTeamId).slice(0, 1);

    const maxOpponents = outcome.outcomeType === 'promoted' && targetMasterClubs.length >= 16 ? 19 : Math.max(5, Math.min(17, targetMasterClubs.length));
    const trimmedTarget = targetMasterClubs
      .filter(t => !partnerRelegatedOrPromoted.some(p => p.id === t.id))
      .slice(0, Math.max(4, maxOpponents - partnerRelegatedOrPromoted.length));

    const nextDivisionTeams = [
      resetTeamSeasonStats({ ...userClub, isUser: true }, nextLeagueId, outcome.prizeMoney),
      ...partnerRelegatedOrPromoted.map(t => resetTeamSeasonStats({ ...t, isUser: false }, nextLeagueId, 12)),
      ...trimmedTarget.map(t => resetTeamSeasonStats(t, nextLeagueId, 8))
    ];

    return nextDivisionTeams;
  }

  // Case 2: User stayed in the same division -> refresh stats & rotate bottom clubs with Div 2 / Div 1
  const zones = getLeagueZones(nextLeagueId, sorted.length);
  const partnerId = zones.tier === 1 ? zones.secondDivisionId : zones.firstDivisionId;

  if (zones.tier === 1 && zones.relegation && partnerId) {
    const relCount = zones.relegation[1] - zones.relegation[0] + 1;
    const survivors = sorted.slice(0, Math.max(2, sorted.length - relCount));
    const existingIds = new Set(survivors.map(t => t.id));
    const promotedReplacements = (JSON.parse(JSON.stringify(allWorldTeams)) as Team[])
      .filter(t => t.leagueId === partnerId && !existingIds.has(t.id))
      .slice(0, relCount)
      .map(t => resetTeamSeasonStats({ ...t, isUser: false }, nextLeagueId, 14));

    const nextPool = [
      ...survivors.map(t =>
        resetTeamSeasonStats(t, nextLeagueId, t.id === userTeamId ? outcome.prizeMoney : 18)
      ),
      ...promotedReplacements
    ];
    return nextPool;
  }

  return sorted.map(t =>
    resetTeamSeasonStats(t, nextLeagueId, t.id === userTeamId ? outcome.prizeMoney : 15)
  );
}
