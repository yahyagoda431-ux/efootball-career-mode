import {
  Team,
  TournamentId,
  TournamentMatch,
  TournamentRound,
  TournamentStandingRow,
  TournamentState
} from '../types/game';

export interface TournamentMeta {
  id: TournamentId;
  scope: 'european' | 'global';
  name: string;
  nameAr: string;
  subtitle: string;
  subtitleAr: string;
  badge: string;
  accentColor: string;
  backdropImage?: string;
  prizeWinner: number; // €M
  prizeRound: number; // €M per win / matchday victory
  bracketSize: 8 | 16;
  leaguePhaseRounds: number; // 6 matchdays League Phase for 16-club tournaments, 0 for 8-club Super Cup
  seedTeamIds: string[];
}

export const EUROPEAN_AND_GLOBAL_TOURNAMENTS: TournamentMeta[] = [
  {
    id: 'ucl',
    scope: 'european',
    name: 'UEFA Champions League',
    nameAr: 'دوري أبطال أوروبا',
    subtitle: 'League Phase (6 Matchdays) → Knockout Stage',
    subtitleAr: 'نظام الدوري الحديث (6 جولات أوروبية) ثم الأدوار الإقصائية',
    badge: '🏆',
    accentColor: '#3b82f6',
    backdropImage: '/assets/aistudio/UEFA_Champions_League_24_27_Rebranding___Vasava_af1ff017.jpeg',
    prizeWinner: 28,
    prizeRound: 4,
    bracketSize: 16,
    leaguePhaseRounds: 6,
    seedTeamIds: [
      'team_madrid', 'team_city', 'team_bayern', 'team_psg',
      'team_barca', 'team_arsenal', 'team_liverpool', 'team_inter',
      'team_atletico', 'team_leverkusen', 'team_dortmund', 'team_milan',
      'team_juve', 'team_leipzig', 'team_benfica', 'team_porto'
    ]
  },
  {
    id: 'uel',
    scope: 'european',
    name: 'UEFA Europa League',
    nameAr: 'الدوري الأوروبي',
    subtitle: 'League Phase (6 Matchdays) → Knockout Stage',
    subtitleAr: 'دوري المجموعات الموحد (6 جولات) يليه ربع ونصف النهائي',
    badge: '🥈',
    accentColor: '#f97316',
    backdropImage: '/assets/aistudio/UEL21_Background_5_b73163dc.jpeg',
    prizeWinner: 16,
    prizeRound: 2.5,
    bracketSize: 16,
    leaguePhaseRounds: 6,
    seedTeamIds: [
      'team_united', 'team_chelsea', 'team_spurs', 'team_roma',
      'team_napoli', 'team_atalanta', 'team_sevilla', 'team_sociedad',
      'team_athletic', 'team_villarreal', 'team_betis', 'team_frankfurt',
      'team_stuttgart', 'team_villa', 'team_newcastle', 'team_ajax'
    ]
  },
  {
    id: 'uecl',
    scope: 'european',
    name: 'UEFA Conference League',
    nameAr: 'دوري المؤتمر الأوروبي',
    subtitle: 'League Phase (6 Matchdays) → Knockout Stage',
    subtitleAr: 'مرحلة الدوري من 6 جولات أوروبية ثم الأدوار الإقصائية',
    badge: '🥉',
    accentColor: '#10b981',
    backdropImage: '/assets/aistudio/e38b49e010f43b9188af775a9c50dd51_7f246151.jpg',
    prizeWinner: 10,
    prizeRound: 1.8,
    bracketSize: 16,
    leaguePhaseRounds: 6,
    seedTeamIds: [
      'team_valencia', 'team_celta', 'team_osasuna', 'team_rayo',
      'team_freiburg', 'team_gladbach', 'team_hoffenheim', 'team_bremen',
      'team_mainz', 'team_union', 'team_everton', 'team_westham',
      'team_wolves', 'team_burnley', 'team_southampton', 'team_wrexham'
    ]
  },
  {
    id: 'cwc',
    scope: 'global',
    name: 'FIFA Club World Cup',
    nameAr: 'كأس العالم للأندية',
    subtitle: 'Global League Stage (6 Matchdays) → Knockouts',
    subtitleAr: 'المونديال العالمي بنظام الدوري (6 جولات) يليه خروج المغلوب',
    badge: '🌍',
    accentColor: '#eab308',
    prizeWinner: 40,
    prizeRound: 5,
    bracketSize: 16,
    leaguePhaseRounds: 6,
    seedTeamIds: [
      'team_madrid', 'team_city', 'team_bayern', 'team_inter',
      'team_psg', 'team_hilal', 'team_nassr', 'team_alahly_eg',
      'team_zamalek', 'team_pyramids', 'team_flamengo', 'team_inter_miami',
      'team_barca', 'team_liverpool', 'team_ittihad', 'team_leverkusen'
    ]
  },
  {
    id: 'supercup',
    scope: 'global',
    name: 'Intercontinental & Super Cup',
    nameAr: 'كأس السوبر القاري والعالمي',
    subtitle: '8-Club Champions Elimination Trophy',
    subtitleAr: 'بطولة النخبة السريعة من 8 أندية لحصد السوبر العالمي',
    badge: '👑',
    accentColor: '#a855f7',
    prizeWinner: 18,
    prizeRound: 3.5,
    bracketSize: 8,
    leaguePhaseRounds: 0,
    seedTeamIds: [
      'team_madrid', 'team_city', 'team_bayern', 'team_psg',
      'team_hilal', 'team_alahly_eg', 'team_flamengo', 'team_inter'
    ]
  }
];

export function getTournamentMeta(id: TournamentId | undefined | null): TournamentMeta | undefined {
  if (!id) return undefined;
  return EUROPEAN_AND_GLOBAL_TOURNAMENTS.find(m => m.id === id);
}

/**
 * Generates N unique League Phase matchdays for an even-sized team pool using
 * the circle (Berger) scheduling algorithm so every team plays 1 match per
 * matchday against a unique opponent, balanced Home/Away.
 */
function generateLeaguePhaseRounds(
  meta: TournamentMeta,
  edition: number,
  entrants: string[]
): TournamentRound[] {
  const numTeams = entrants.length;
  if (numTeams < 4 || meta.leaguePhaseRounds <= 0) return [];

  const rotation = [...entrants];
  const fixed = rotation[0];
  let rotating = rotation.slice(1);
  const homeCount: Record<string, number> = {};
  entrants.forEach(id => {
    homeCount[id] = 0;
  });
  const rounds: TournamentRound[] = [];

  for (let r = 0; r < meta.leaguePhaseRounds; r++) {
    const circle = [fixed, ...rotating];
    const matches: TournamentMatch[] = [];

    for (let m = 0; m < numTeams / 2; m++) {
      const a = circle[m];
      const b = circle[numTeams - 1 - m];
      const aHomeMore = homeCount[a] > homeCount[b];
      const bHomeMore = homeCount[b] > homeCount[a];
      const swapHome = aHomeMore ? true : bHomeMore ? false : (r + m) % 2 === 1;
      const homeId = swapHome ? b : a;
      const awayId = swapHome ? a : b;
      homeCount[homeId] = (homeCount[homeId] || 0) + 1;

      matches.push({
        id: `${meta.id}_ed${edition}_lp_r${r}_m${m}`,
        roundIndex: r,
        matchIndex: m,
        homeTeamId: homeId,
        awayTeamId: awayId,
        played: false
      });
    }

    rounds.push({
      nameAr: `مرحلة الدوري · الجولة ${r + 1}`,
      nameEn: `League Phase · Matchday ${r + 1}`,
      isLeaguePhase: true,
      matches
    });

    // Rotate clockwise
    const last = rotating.pop()!;
    rotating = [last, ...rotating];
  }

  return rounds;
}

function getKnockoutRoundLabels(): { nameAr: string; nameEn: string }[] {
  return [
    { nameAr: 'ربع النهائي', nameEn: 'Quarter-Finals' },
    { nameAr: 'نصف النهائي', nameEn: 'Semi-Finals' },
    { nameAr: 'النهائي الكبير', nameEn: 'Grand Final' }
  ];
}

export function sortTournamentStandings(
  standings: TournamentStandingRow[],
  allTeamsPool: Team[]
): TournamentStandingRow[] {
  const teamMap = new Map(allTeamsPool.map(t => [t.id, t]));
  return [...standings].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.goalsFor - a.goalsAgainst;
    const gdB = b.goalsFor - b.goalsAgainst;
    if (gdB !== gdA) return gdB - gdA;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    const ratingA = teamMap.get(a.teamId)?.rating || 75;
    const ratingB = teamMap.get(b.teamId)?.rating || 75;
    return ratingB - ratingA;
  });
}

export function createTournamentBracket(
  meta: TournamentMeta,
  userTeam: Team,
  allTeamsPool: Team[],
  forceUserEntry: boolean,
  edition: number = 1,
  qualifiedTournamentId: TournamentId | null = null
): TournamentState {
  const validIds = new Set(allTeamsPool.map(t => t.id));
  const pool = meta.seedTeamIds.filter(id => validIds.has(id));

  // User enters when earned via league placement, when manually launching,
  // or in Season 1 when the chosen club is natively seeded in UCL / UEL.
  const uclSeeds = EUROPEAN_AND_GLOBAL_TOURNAMENTS[0]?.seedTeamIds || [];
  const isSeason1NativeSeed =
    edition === 1 &&
    !qualifiedTournamentId &&
    ((meta.id === 'ucl' && meta.seedTeamIds.includes(userTeam.id)) ||
      (meta.id === 'uel' &&
        !uclSeeds.includes(userTeam.id) &&
        meta.seedTeamIds.includes(userTeam.id)));

  const userIncluded =
    forceUserEntry || qualifiedTournamentId === meta.id || isSeason1NativeSeed;

  const entrants = [...pool].slice(0, meta.bracketSize);
  if (userIncluded && !entrants.includes(userTeam.id)) {
    entrants[entrants.length - 1] = userTeam.id;
  }

  for (const t of allTeamsPool) {
    if (entrants.length >= meta.bracketSize) break;
    if (!entrants.includes(t.id)) entrants.push(t.id);
  }

  // Mildly shuffle entrants for fresh League Phase / Bracket pairings every season
  const shuffled = [...entrants];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const hasLeaguePhase = meta.leaguePhaseRounds > 0 && shuffled.length === 16;
  const rounds: TournamentRound[] = [];

  if (hasLeaguePhase) {
    const leagueRounds = generateLeaguePhaseRounds(meta, edition, shuffled);
    rounds.push(...leagueRounds);
  }

  const koLabels = getKnockoutRoundLabels();
  const baseRoundOffset = rounds.length;
  let matchCount = 4; // Quarter-Finals = 4 matches (8 clubs)

  for (let r = 0; r < koLabels.length; r++) {
    const roundIdx = baseRoundOffset + r;
    const matches: TournamentMatch[] = [];
    for (let m = 0; m < matchCount; m++) {
      // Only seed immediately for pure 8-team knockout (supercup)
      const directSeed = !hasLeaguePhase && r === 0;
      matches.push({
        id: `${meta.id}_ed${edition}_ko_r${roundIdx}_m${m}`,
        roundIndex: roundIdx,
        matchIndex: m,
        homeTeamId: directSeed ? shuffled[m * 2] : null,
        awayTeamId: directSeed ? shuffled[m * 2 + 1] : null,
        played: false
      });
    }
    rounds.push({
      nameAr: koLabels[r].nameAr,
      nameEn: koLabels[r].nameEn,
      isLeaguePhase: false,
      matches
    });
    matchCount = Math.max(1, matchCount / 2);
  }

  const leagueStandings: TournamentStandingRow[] | undefined = hasLeaguePhase
    ? shuffled.map(teamId => ({
        teamId,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0
      }))
    : undefined;

  return {
    id: meta.id,
    edition,
    active: userIncluded,
    userEntered: userIncluded,
    phase: hasLeaguePhase ? 'league' : 'knockout',
    leagueRoundCount: hasLeaguePhase ? meta.leaguePhaseRounds : 0,
    leagueStandings,
    currentRoundIndex: 0,
    rounds
  };
}

export function initializeCareerTournaments(
  userTeam: Team,
  allTeamsPool: Team[],
  qualifiedTournamentId: TournamentId | null = null,
  edition: number = 1
): TournamentState[] {
  return EUROPEAN_AND_GLOBAL_TOURNAMENTS.map(meta =>
    createTournamentBracket(meta, userTeam, allTeamsPool, false, edition, qualifiedTournamentId)
  );
}

export function getCupRoundTriggerWeek(
  roundIndex: number,
  totalRounds: number,
  totalWeeks: number
): number {
  const safeWeeks = Math.max(6, totalWeeks);
  const ratio = (roundIndex + 1) / (totalRounds + 0.35);
  return Math.min(safeWeeks, Math.max(1 + Math.floor(roundIndex * 0.5), Math.round(safeWeeks * ratio)));
}

export function simulateLeagueMatchScore(homeTeam: Team, awayTeam: Team): {
  homeScore: number;
  awayScore: number;
} {
  const diff = (homeTeam.rating - awayTeam.rating) * 0.045;
  const expectedHome = Math.max(0.4, 1.38 + diff);
  const expectedAway = Math.max(0.35, 1.18 - diff);

  const homeScore = Math.min(5, Math.max(0, Math.round(expectedHome * (0.25 + Math.random() * 1.4))));
  const awayScore = Math.min(5, Math.max(0, Math.round(expectedAway * (0.25 + Math.random() * 1.4))));
  return { homeScore, awayScore };
}

export function simulateKnockoutScore(homeTeam: Team, awayTeam: Team): {
  homeScore: number;
  awayScore: number;
  homePenalties?: number;
  awayPenalties?: number;
  winnerId: string;
} {
  const { homeScore, awayScore } = simulateLeagueMatchScore(homeTeam, awayTeam);

  if (homeScore > awayScore) {
    return { homeScore, awayScore, winnerId: homeTeam.id };
  }
  if (awayScore > homeScore) {
    return { homeScore, awayScore, winnerId: awayTeam.id };
  }

  // Penalty shootout tie-breaker in Knockout Rounds only
  let homePen = 3 + Math.floor(Math.random() * 3);
  let awayPen = 3 + Math.floor(Math.random() * 3);
  if (homePen === awayPen) {
    if (homeTeam.rating + Math.random() * 6 >= awayTeam.rating + Math.random() * 6) {
      homePen += 1;
    } else {
      awayPen += 1;
    }
  }
  return {
    homeScore,
    awayScore,
    homePenalties: homePen,
    awayPenalties: awayPen,
    winnerId: homePen > awayPen ? homeTeam.id : awayTeam.id
  };
}

export function resolveTournamentRoundWithUserResult(
  tournament: TournamentState,
  userTeamId: string,
  allTeamsPool: Team[],
  userMatchId?: string,
  userHomeScore?: number,
  userAwayScore?: number
): {
  updated: TournamentState;
  userAdvanced: boolean;
  userWonTrophy: boolean;
  isLeaguePhaseRound?: boolean;
  leaguePhaseCompleted?: boolean;
  userMatchOutcome?: 'win' | 'draw' | 'loss';
  winnerId?: string;
} {
  const rounds = tournament.rounds.map(r => ({
    ...r,
    matches: r.matches.map(m => ({ ...m }))
  }));
  const rIdx = tournament.currentRoundIndex;
  const currentRound = rounds[rIdx];
  if (!currentRound) {
    return { updated: tournament, userAdvanced: false, userWonTrophy: false };
  }

  const findTeam = (id: string | null) =>
    allTeamsPool.find(t => t.id === id) || allTeamsPool[0];

  const isLeagueRound = Boolean(currentRound.isLeaguePhase);

  // LEAGUE PHASE RESOLUTION (draws allowed, standings accumulate, Top 8 qualify for Quarter-Finals)
  if (isLeagueRound) {
    const standingsMap = new Map<string, TournamentStandingRow>(
      (tournament.leagueStandings || []).map(row => [row.teamId, { ...row }])
    );

    const ensureRow = (teamId: string): TournamentStandingRow => {
      const existing = standingsMap.get(teamId);
      if (existing) return existing;
      const created: TournamentStandingRow = {
        teamId,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0
      };
      standingsMap.set(teamId, created);
      return created;
    };

    let userMatchOutcome: 'win' | 'draw' | 'loss' | undefined;

    currentRound.matches.forEach(m => {
      if (m.played || !m.homeTeamId || !m.awayTeamId) return;

      let hScore = 0;
      let aScore = 0;

      if (
        userMatchId &&
        m.id === userMatchId &&
        typeof userHomeScore === 'number' &&
        typeof userAwayScore === 'number'
      ) {
        hScore = userHomeScore;
        aScore = userAwayScore;
      } else {
        const homeT = findTeam(m.homeTeamId);
        const awayT = findTeam(m.awayTeamId);
        const sim = simulateLeagueMatchScore(homeT, awayT);
        hScore = sim.homeScore;
        aScore = sim.awayScore;
      }

      m.homeScore = hScore;
      m.awayScore = aScore;
      m.winnerId = hScore > aScore ? m.homeTeamId : aScore > hScore ? m.awayTeamId : undefined;
      m.played = true;

      const homeRow = ensureRow(m.homeTeamId);
      const awayRow = ensureRow(m.awayTeamId);

      homeRow.played += 1;
      awayRow.played += 1;
      homeRow.goalsFor += hScore;
      homeRow.goalsAgainst += aScore;
      awayRow.goalsFor += aScore;
      awayRow.goalsAgainst += hScore;

      if (hScore > aScore) {
        homeRow.won += 1;
        homeRow.points += 3;
        awayRow.lost += 1;
      } else if (aScore > hScore) {
        awayRow.won += 1;
        awayRow.points += 3;
        homeRow.lost += 1;
      } else {
        homeRow.drawn += 1;
        awayRow.drawn += 1;
        homeRow.points += 1;
        awayRow.points += 1;
      }

      if (m.homeTeamId === userTeamId || m.awayTeamId === userTeamId) {
        const userGoals = m.homeTeamId === userTeamId ? hScore : aScore;
        const oppGoals = m.homeTeamId === userTeamId ? aScore : hScore;
        userMatchOutcome =
          userGoals > oppGoals ? 'win' : userGoals < oppGoals ? 'loss' : 'draw';
      }
    });

    const sortedStandings = sortTournamentStandings(
      Array.from(standingsMap.values()),
      allTeamsPool
    );

    const nextRoundIndex = rIdx + 1;
    const nextRoundObj = rounds[nextRoundIndex];
    const leagueFinished = !nextRoundObj || !nextRoundObj.isLeaguePhase;

    if (leagueFinished && nextRoundObj) {
      // Seed Top 8 clubs into Quarter-Finals (#1 vs #8, #4 vs #5, #2 vs #7, #3 vs #6)
      const top8 = sortedStandings.slice(0, 8).map(r => r.teamId);
      const qfPairs: [number, number][] = [
        [0, 7],
        [3, 4],
        [1, 6],
        [2, 5]
      ];
      qfPairs.forEach(([hSeed, aSeed], mIdx) => {
        if (nextRoundObj.matches[mIdx]) {
          nextRoundObj.matches[mIdx].homeTeamId = top8[hSeed] || null;
          nextRoundObj.matches[mIdx].awayTeamId = top8[aSeed] || null;
        }
      });

      const userQualified = top8.includes(userTeamId);
      return {
        updated: {
          ...tournament,
          phase: 'knockout',
          currentRoundIndex: nextRoundIndex,
          leagueStandings: sortedStandings,
          rounds
        },
        userAdvanced: userQualified,
        userWonTrophy: false,
        isLeaguePhaseRound: true,
        leaguePhaseCompleted: true,
        userMatchOutcome
      };
    }

    return {
      updated: {
        ...tournament,
        phase: 'league',
        currentRoundIndex: nextRoundIndex,
        leagueStandings: sortedStandings,
        rounds
      },
      userAdvanced: true, // Always advances to next League Phase matchday!
      userWonTrophy: false,
      isLeaguePhaseRound: true,
      leaguePhaseCompleted: false,
      userMatchOutcome
    };
  }

  // KNOCKOUT STAGE RESOLUTION
  let userAdvanced = false;
  let userMatchOutcome: 'win' | 'draw' | 'loss' | undefined;

  currentRound.matches.forEach(m => {
    if (m.played || !m.homeTeamId || !m.awayTeamId) return;

    if (
      userMatchId &&
      m.id === userMatchId &&
      typeof userHomeScore === 'number' &&
      typeof userAwayScore === 'number'
    ) {
      let winnerId = '';
      let homePen: number | undefined;
      let awayPen: number | undefined;
      if (userHomeScore > userAwayScore) {
        winnerId = m.homeTeamId;
      } else if (userAwayScore > userHomeScore) {
        winnerId = m.awayTeamId;
      } else {
        homePen = 4 + Math.floor(Math.random() * 2);
        awayPen = 4 + Math.floor(Math.random() * 2);
        if (homePen === awayPen) {
          if (m.homeTeamId === userTeamId) homePen += 1;
          else awayPen += 1;
        }
        winnerId = homePen > awayPen ? m.homeTeamId : m.awayTeamId;
      }
      m.homeScore = userHomeScore;
      m.awayScore = userAwayScore;
      m.homePenalties = homePen;
      m.awayPenalties = awayPen;
      m.winnerId = winnerId;
      m.played = true;
      if (winnerId === userTeamId) {
        userAdvanced = true;
        userMatchOutcome = 'win';
      } else {
        userMatchOutcome = 'loss';
      }
    } else {
      const homeT = findTeam(m.homeTeamId);
      const awayT = findTeam(m.awayTeamId);
      const sim = simulateKnockoutScore(homeT, awayT);
      m.homeScore = sim.homeScore;
      m.awayScore = sim.awayScore;
      m.homePenalties = sim.homePenalties;
      m.awayPenalties = sim.awayPenalties;
      m.winnerId = sim.winnerId;
      m.played = true;
      if (sim.winnerId === userTeamId) {
        userAdvanced = true;
        userMatchOutcome = 'win';
      }
    }
  });

  const isFinal = rIdx >= rounds.length - 1;
  if (isFinal) {
    const finalMatch = currentRound.matches[0];
    const champId = finalMatch?.winnerId;
    return {
      updated: {
        ...tournament,
        active: false,
        phase: 'knockout',
        championTeamId: champId,
        rounds
      },
      userAdvanced,
      userWonTrophy: champId === userTeamId,
      isLeaguePhaseRound: false,
      userMatchOutcome,
      winnerId: champId
    };
  }

  const nextRound = rounds[rIdx + 1];
  currentRound.matches.forEach((m, idx) => {
    const targetMatch = nextRound.matches[Math.floor(idx / 2)];
    if (targetMatch && m.winnerId) {
      if (idx % 2 === 0) targetMatch.homeTeamId = m.winnerId;
      else targetMatch.awayTeamId = m.winnerId;
    }
  });

  return {
    updated: {
      ...tournament,
      phase: 'knockout',
      currentRoundIndex: rIdx + 1,
      rounds
    },
    userAdvanced,
    userWonTrophy: false,
    isLeaguePhaseRound: false,
    userMatchOutcome
  };
}
