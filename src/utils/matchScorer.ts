import { Player, Position, Team } from '../types/game';

const GOAL_WEIGHT_BY_POSITION: Record<Position, number> = {
  GK: 0,
  CB: 0.7,
  LB: 0.9,
  RB: 0.9,
  DMF: 2.5,
  CMF: 7,
  LMF: 10,
  RMF: 10,
  AMF: 18,
  LWF: 25,
  RWF: 25,
  SS: 34,
  CF: 42
};

const SHOT_WEIGHT_BY_POSITION: Record<Position, number> = {
  GK: 0,
  CB: 1,
  LB: 1.8,
  RB: 1.8,
  DMF: 4,
  CMF: 9,
  LMF: 13,
  RMF: 13,
  AMF: 20,
  LWF: 26,
  RWF: 26,
  SS: 32,
  CF: 38
};

const CARD_WEIGHT_BY_POSITION: Record<Position, number> = {
  GK: 0.2,
  CB: 16,
  LB: 14,
  RB: 14,
  DMF: 18,
  CMF: 11,
  LMF: 6,
  RMF: 6,
  AMF: 4,
  LWF: 3.5,
  RWF: 3.5,
  SS: 3,
  CF: 3
};

function getEffectiveRole(team: Team, player: Player): Position {
  return team.tactics?.customPlayerRoles?.[player.id] || player.position;
}

function weightedPick(entries: Array<{ player: Player; weight: number }>): Player | undefined {
  if (entries.length === 0) return undefined;
  const total = entries.reduce((sum, item) => sum + Math.max(0, item.weight), 0);
  if (total <= 0) return entries[entries.length - 1].player;

  let roll = Math.random() * total;
  for (const entry of entries) {
    roll -= Math.max(0, entry.weight);
    if (roll <= 0) return entry.player;
  }
  return entries[entries.length - 1].player;
}

/**
 * Picks a realistic goalscorer from the active starting lineup.
 * Strictly excludes goalkeepers and heavily favors forwards and attacking/central midfielders.
 */
export function pickRealisticGoalScorer(team: Team): Player | undefined {
  const pool = team.players && team.players.length > 0 ? team.players : [];
  if (pool.length === 0) return undefined;

  const starters = pool.slice(0, Math.min(11, pool.length));
  const outfieldStarters = starters.filter(p => getEffectiveRole(team, p) !== 'GK');
  const candidates =
    outfieldStarters.length > 0
      ? outfieldStarters
      : pool.filter(p => getEffectiveRole(team, p) !== 'GK');

  if (candidates.length === 0) return undefined;

  const weighted = candidates.map(player => {
    const role = getEffectiveRole(team, player);
    const baseWeight = GOAL_WEIGHT_BY_POSITION[role] ?? 4;
    const shootingFactor = Math.pow(
      Math.max(45, player.shooting || player.overall || 70) / 72,
      1.35
    );
    return {
      player,
      weight: baseWeight * shootingFactor
    };
  });

  return weightedPick(weighted);
}

/**
 * Picks a realistic shot-taker for live match shots & near-misses (excludes GK).
 */
export function pickRealisticShotTaker(team: Team): Player | undefined {
  const pool = team.players && team.players.length > 0 ? team.players : [];
  if (pool.length === 0) return undefined;

  const starters = pool.slice(0, Math.min(11, pool.length));
  const outfield = starters.filter(p => getEffectiveRole(team, p) !== 'GK');
  const candidates =
    outfield.length > 0 ? outfield : pool.filter(p => getEffectiveRole(team, p) !== 'GK');

  if (candidates.length === 0) return undefined;

  const weighted = candidates.map(player => {
    const role = getEffectiveRole(team, player);
    const baseWeight = SHOT_WEIGHT_BY_POSITION[role] ?? 5;
    const skillFactor = Math.max(45, player.shooting || player.overall || 70) / 75;
    return {
      player,
      weight: baseWeight * skillFactor
    };
  });

  return weightedPick(weighted);
}

/**
 * Picks an attacker or attacking midfielder for interactive moments (1v1, free kick, penalty).
 */
export function pickKeyMomentAttacker(team: Team): Player | undefined {
  const pool = team.players && team.players.length > 0 ? team.players : [];
  if (pool.length === 0) return undefined;

  const starters = pool.slice(0, Math.min(11, pool.length));
  const primaryAttackers = starters.filter(p => {
    const r = getEffectiveRole(team, p);
    return r === 'CF' || r === 'SS' || r === 'LWF' || r === 'RWF' || r === 'AMF';
  });

  if (primaryAttackers.length > 0) {
    return weightedPick(
      primaryAttackers.map(player => ({
        player,
        weight: (GOAL_WEIGHT_BY_POSITION[getEffectiveRole(team, player)] || 20) * ((player.shooting || 70) / 70)
      }))
    );
  }

  return pickRealisticGoalScorer(team);
}

/**
 * Picks a realistic defensive player for defensive key moments (excludes GK).
 */
export function pickKeyMomentDefender(team: Team): Player | undefined {
  const pool = team.players && team.players.length > 0 ? team.players : [];
  if (pool.length === 0) return undefined;

  const starters = pool.slice(0, Math.min(11, pool.length));
  const defenders = starters.filter(p => {
    const r = getEffectiveRole(team, p);
    return r === 'CB' || r === 'LB' || r === 'RB' || r === 'DMF';
  });
  if (defenders.length > 0) {
    return defenders[Math.floor(Math.random() * defenders.length)];
  }
  return starters.find(p => getEffectiveRole(team, p) !== 'GK') || starters[0];
}

/**
 * Picks a realistic player likely to receive a yellow card (heavily favors defenders & DMs).
 */
export function pickYellowCardPlayer(team: Team): Player | undefined {
  const pool = team.players && team.players.length > 0 ? team.players : [];
  if (pool.length === 0) return undefined;

  const starters = pool.slice(0, Math.min(11, pool.length));
  const weighted = starters.map(player => ({
    player,
    weight: CARD_WEIGHT_BY_POSITION[getEffectiveRole(team, player)] ?? 5
  }));
  return weightedPick(weighted);
}
