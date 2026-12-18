import { MatchEvent, Player, Position, Team } from '../types/game';
import { pickRealisticGoalScorer } from './matchScorer';

export interface PlayerGrowthAlert {
  playerId: string;
  playerName: string;
  playerNameAr: string;
  newOverall: number;
  delta: number; // +1 or -1
  matchRating: number;
}

function clampStat(val: number, min = 40, max = 99): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function getAgeFactor(age: number): number {
  if (age <= 18) return 1.75;
  if (age <= 20) return 1.55;
  if (age <= 23) return 1.35;
  if (age <= 27) return 1.05;
  if (age <= 30) return 0.72;
  if (age <= 32) return 0.45;
  return 0.25;
}

function getPositionCoreStats(
  pos: Position
): Array<keyof Pick<Player, 'pace' | 'shooting' | 'passing' | 'dribbling' | 'defending' | 'physical'>> {
  if (pos === 'GK') return ['defending', 'physical', 'passing'];
  if (pos === 'CB') return ['defending', 'physical', 'passing'];
  if (pos === 'LB' || pos === 'RB') return ['pace', 'defending', 'passing'];
  if (pos === 'DMF') return ['defending', 'passing', 'physical'];
  if (pos === 'CMF' || pos === 'AMF') return ['passing', 'dribbling', 'shooting'];
  if (pos === 'LMF' || pos === 'RMF') return ['pace', 'passing', 'dribbling'];
  return ['shooting', 'pace', 'dribbling']; // LWF, RWF, SS, CF
}

const ASSIST_WEIGHT_BY_POSITION: Record<Position, number> = {
  GK: 0,
  CB: 1.5,
  LB: 8,
  RB: 8,
  DMF: 7,
  CMF: 16,
  LMF: 18,
  RMF: 18,
  AMF: 28,
  LWF: 22,
  RWF: 22,
  SS: 16,
  CF: 10
};

function pickRealisticAssister(team: Team, excludeName?: string): Player | undefined {
  const starters = team.players.slice(0, Math.min(11, team.players.length));
  const candidates = starters.filter(
    p => p.position !== 'GK' && (!excludeName || p.name !== excludeName)
  );
  const pool = candidates.length > 0 ? candidates : starters.filter(p => p.position !== 'GK');
  if (pool.length === 0) return undefined;

  const weighted = pool.map(p => ({
    player: p,
    weight: (ASSIST_WEIGHT_BY_POSITION[p.position] ?? 5) * (Math.max(50, p.passing || p.overall) / 72)
  }));
  const total = weighted.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  for (const entry of weighted) {
    roll -= entry.weight;
    if (roll <= 0) return entry.player;
  }
  return weighted[weighted.length - 1].player;
}

/**
 * Reconciles AI teams whose league stats.goalsFor exceed recorded player.goals
 * (e.g. from older saved careers where AI matches didn't credit scorers).
 */
export function reconcileMissingAiGoals(team: Team): Team {
  const goalsFor = team.stats?.goalsFor || 0;
  const played = team.stats?.played || 0;
  if (goalsFor <= 0 && played <= 0) return team;

  const recordedGoals = team.players.reduce((sum, p) => sum + (p.goals || 0), 0);
  const missingGoals = Math.max(0, goalsFor - recordedGoals);
  if (missingGoals === 0) return team;

  const goalAddById = new Map<string, number>();
  const assistAddById = new Map<string, number>();

  for (let i = 0; i < missingGoals; i++) {
    const scorer = pickRealisticGoalScorer(team);
    if (scorer) {
      goalAddById.set(scorer.id, (goalAddById.get(scorer.id) || 0) + 1);
      if (Math.random() < 0.72) {
        const assister = pickRealisticAssister(team, scorer.name);
        if (assister) {
          assistAddById.set(assister.id, (assistAddById.get(assister.id) || 0) + 1);
        }
      }
    }
  }

  return {
    ...team,
    players: team.players.map((p, idx) => ({
      ...p,
      matchesPlayed: Math.max(
        p.matchesPlayed || 0,
        idx < 11 ? played : idx < 14 ? Math.round(played * 0.4) : 0
      ),
      goals: (p.goals || 0) + (goalAddById.get(p.id) || 0),
      assists: (p.assists || 0) + (assistAddById.get(p.id) || 0)
    }))
  };
}

/**
 * Automatically develops (or declines for inactive veterans) squad players
 * purely based on match minutes, goals/assists, clean sheets, and match performance rating.
 */
export function applyMatchPerformanceProgression(
  team: Team,
  scoredGoals: number,
  concededGoals: number,
  won: boolean,
  draw: boolean,
  matchEvents: MatchEvent[] = []
): {
  updatedTeam: Team;
  growthAlerts: PlayerGrowthAlert[];
} {
  const growthAlerts: PlayerGrowthAlert[] = [];
  const teamEvents = matchEvents.filter(ev => ev.teamId === team.id);

  // Count goals & cards directly from match events by player name
  const eventGoalsByName = new Map<string, number>();
  const eventCardsByName = new Map<string, number>();
  const scorerNamesForAssists: string[] = [];
  teamEvents.forEach(ev => {
    if (!ev.playerName) return;
    if (ev.type === 'goal') {
      eventGoalsByName.set(ev.playerName, (eventGoalsByName.get(ev.playerName) || 0) + 1);
      scorerNamesForAssists.push(ev.playerName);
    } else if (ev.type === 'yellow_card' || ev.type === 'red_card') {
      eventCardsByName.set(ev.playerName, (eventCardsByName.get(ev.playerName) || 0) + 1);
    }
  });

  // Distribute any remaining goals (e.g. AI vs AI simulated matches) realistically across attackers
  const recordedGoalTotal = Array.from(eventGoalsByName.values()).reduce((a, b) => a + b, 0);
  const remainingUnattributedGoals = Math.max(0, scoredGoals - recordedGoalTotal);
  const extraGoalsById = new Map<string, number>();

  for (let g = 0; g < remainingUnattributedGoals; g++) {
    const scorer = pickRealisticGoalScorer(team);
    if (scorer) {
      extraGoalsById.set(scorer.id, (extraGoalsById.get(scorer.id) || 0) + 1);
      scorerNamesForAssists.push(scorer.name);
    }
  }

  // Allocate realistic assists capped by actual team goals scored
  const assistsById = new Map<string, number>();
  for (let g = 0; g < scoredGoals; g++) {
    if (Math.random() < 0.72) {
      const assister = pickRealisticAssister(team, scorerNamesForAssists[g]);
      if (assister) {
        assistsById.set(assister.id, (assistsById.get(assister.id) || 0) + 1);
      }
    }
  }

  const cleanSheet = concededGoals === 0;

  const updatedPlayers = team.players.map((p, idx) => {
    const isStarter = idx < 11;
    // Slight chance a top bench player (idx 11..13) got subbed in
    const isSubbedIn = !isStarter && idx < 14 && (won || !draw ? idx === 11 || Math.random() < 0.6 : Math.random() < 0.45);
    const playedThisMatch = isStarter || isSubbedIn;

    if (!playedThisMatch) {
      // Unused squad player: young talents gain minor training sharpness; older benchwarmers slowly regress
      const currentXp = p.growthProgress ?? 20;
      if (p.age >= 33) {
        const nextXp = currentXp - 12;
        if (nextXp <= -40 && p.overall > 60) {
          const nextOvr = p.overall - 1;
          growthAlerts.push({
            playerId: p.id,
            playerName: p.name,
            playerNameAr: p.nameAr,
            newOverall: nextOvr,
            delta: -1,
            matchRating: p.lastMatchRating ?? 6.2
          });
          return {
            ...p,
            overall: nextOvr,
            pace: clampStat(p.pace - 1),
            stamina: Math.max(55, (p.stamina ?? 85) - 1),
            growthProgress: 0,
            seasonOvrDelta: (p.seasonOvrDelta || 0) - 1
          };
        }
        return { ...p, growthProgress: nextXp };
      }
      return p;
    }

    // Goals & Assists attribution
    const playerGoals = (eventGoalsByName.get(p.name) || 0) + (extraGoalsById.get(p.id) || 0);
    const playerAssists = assistsById.get(p.id) || 0;

    // Calculate realistic 10-point match performance rating
    let rating = 6.2;
    if (won) rating += 0.9;
    else if (draw) rating += 0.25;
    else rating -= 0.45;

    rating += playerGoals * 0.85;
    rating += playerAssists * 0.45;

    const isDefensiveUnit = ['GK', 'CB', 'LB', 'RB', 'DMF'].includes(p.position);
    if (isDefensiveUnit && cleanSheet) {
      rating += 0.75;
    } else if (isDefensiveUnit && concededGoals >= 3) {
      rating -= 0.55;
    }

    const cardPenalty = (eventCardsByName.get(p.name) || 0) * 0.25;
    rating -= cardPenalty;
    rating += (Math.random() - 0.45) * 0.6;
    if (!isStarter) rating -= 0.2;

    const matchRating = Number(Math.max(5.1, Math.min(9.9, rating)).toFixed(1));

    // Calculate automatic progression XP from match rating + age curve
    let baseXp = 0;
    if (matchRating >= 8.4) baseXp = 36;
    else if (matchRating >= 7.6) baseXp = 26;
    else if (matchRating >= 6.9) baseXp = 17;
    else if (matchRating >= 6.2) baseXp = 9;
    else baseXp = 2;

    if (!isStarter) baseXp = Math.round(baseXp * 0.65);

    const xpGain = Math.round(baseXp * getAgeFactor(p.age));
    let nextXp = (p.growthProgress ?? 15) + xpGain;

    let nextOvr = p.overall;
    let nextSeasonDelta = p.seasonOvrDelta || 0;
    let nextPace = p.pace;
    let nextShooting = p.shooting;
    let nextPassing = p.passing;
    let nextDribbling = p.dribbling;
    let nextDefending = p.defending;
    let nextPhysical = p.physical;
    let nextValue = p.value;

    const maxCap = p.age <= 24 ? 95 : p.age <= 29 ? 94 : 91;

    if (nextXp >= 100 && nextOvr < maxCap) {
      nextXp -= 100;
      nextOvr = clampStat(nextOvr + 1, 50, maxCap);
      nextSeasonDelta += 1;

      const coreStats = getPositionCoreStats(p.position);
      const statMap: Record<
        'pace' | 'shooting' | 'passing' | 'dribbling' | 'defending' | 'physical',
        number
      > = {
        pace: nextPace,
        shooting: nextShooting,
        passing: nextPassing,
        dribbling: nextDribbling,
        defending: nextDefending,
        physical: nextPhysical
      };

      coreStats.forEach((statKey, sIdx) => {
        statMap[statKey] = clampStat(statMap[statKey] + (sIdx < 2 ? 2 : 1));
      });

      nextPace = statMap.pace;
      nextShooting = statMap.shooting;
      nextPassing = statMap.passing;
      nextDribbling = statMap.dribbling;
      nextDefending = statMap.defending;
      nextPhysical = statMap.physical;
      nextValue = +(p.value * 1.07).toFixed(1);

      growthAlerts.push({
        playerId: p.id,
        playerName: p.name,
        playerNameAr: p.nameAr,
        newOverall: nextOvr,
        delta: 1,
        matchRating
      });
    } else if (nextXp >= 100) {
      nextXp = 99;
    }

    const nextForm: Player['form'] =
      matchRating >= 8.0
        ? 'excellent'
        : matchRating >= 6.8
        ? 'good'
        : matchRating >= 6.0
        ? 'normal'
        : 'poor';

    return {
      ...p,
      matchesPlayed: (p.matchesPlayed || 0) + 1,
      goals: (p.goals || 0) + playerGoals,
      assists: (p.assists || 0) + playerAssists,
      overall: nextOvr,
      pace: nextPace,
      shooting: nextShooting,
      passing: nextPassing,
      dribbling: nextDribbling,
      defending: nextDefending,
      physical: nextPhysical,
      value: nextValue,
      form: nextForm,
      lastMatchRating: matchRating,
      growthProgress: nextXp,
      seasonOvrDelta: nextSeasonDelta
    };
  });

  const avgRating = Math.round(
    updatedPlayers.slice(0, 11).reduce((sum, pl) => sum + pl.overall, 0) /
      Math.max(1, Math.min(11, updatedPlayers.length))
  );

  return {
    updatedTeam: {
      ...team,
      rating: avgRating,
      players: updatedPlayers
    },
    growthAlerts
  };
}
