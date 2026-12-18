import { Formation, PitchCoordinate, Player, Position } from '../types/game';

export interface FormationSlot {
  index: number;
  role: Position;
  fallbacks: Position[];
  top: number;
  left: number;
}

export const FORMATION_SLOTS: Record<Formation, FormationSlot[]> = {
  '4-3-3': [
    { index: 0, role: 'GK', fallbacks: ['GK'], top: 88, left: 50 },
    { index: 1, role: 'CB', fallbacks: ['CB', 'DMF', 'LB', 'RB'], top: 72, left: 35 },
    { index: 2, role: 'CB', fallbacks: ['CB', 'DMF', 'RB', 'LB'], top: 72, left: 65 },
    { index: 3, role: 'LB', fallbacks: ['LB', 'LMF', 'CB', 'RB'], top: 67, left: 16 },
    { index: 4, role: 'RB', fallbacks: ['RB', 'RMF', 'CB', 'LB'], top: 67, left: 84 },
    { index: 5, role: 'DMF', fallbacks: ['DMF', 'CMF', 'CB', 'AMF'], top: 53, left: 50 },
    { index: 6, role: 'CMF', fallbacks: ['CMF', 'AMF', 'DMF', 'LMF'], top: 43, left: 33 },
    { index: 7, role: 'AMF', fallbacks: ['AMF', 'CMF', 'DMF', 'RMF', 'SS'], top: 43, left: 67 },
    { index: 8, role: 'LWF', fallbacks: ['LWF', 'LMF', 'SS', 'CF', 'AMF'], top: 20, left: 20 },
    { index: 9, role: 'RWF', fallbacks: ['RWF', 'RMF', 'SS', 'CF', 'AMF'], top: 20, left: 80 },
    { index: 10, role: 'CF', fallbacks: ['CF', 'SS', 'LWF', 'RWF'], top: 14, left: 50 }
  ],
  '4-2-3-1': [
    { index: 0, role: 'GK', fallbacks: ['GK'], top: 88, left: 50 },
    { index: 1, role: 'CB', fallbacks: ['CB', 'DMF', 'LB', 'RB'], top: 72, left: 37 },
    { index: 2, role: 'CB', fallbacks: ['CB', 'DMF', 'RB', 'LB'], top: 72, left: 63 },
    { index: 3, role: 'LB', fallbacks: ['LB', 'LMF', 'CB', 'RB'], top: 67, left: 16 },
    { index: 4, role: 'RB', fallbacks: ['RB', 'RMF', 'CB', 'LB'], top: 67, left: 84 },
    { index: 5, role: 'DMF', fallbacks: ['DMF', 'CMF', 'CB', 'AMF'], top: 52, left: 38 },
    { index: 6, role: 'CMF', fallbacks: ['CMF', 'DMF', 'AMF', 'CB'], top: 52, left: 62 },
    { index: 7, role: 'AMF', fallbacks: ['AMF', 'SS', 'CMF', 'CF'], top: 34, left: 50 },
    { index: 8, role: 'LWF', fallbacks: ['LWF', 'LMF', 'AMF', 'SS'], top: 31, left: 20 },
    { index: 9, role: 'RWF', fallbacks: ['RWF', 'RMF', 'AMF', 'SS'], top: 31, left: 80 },
    { index: 10, role: 'CF', fallbacks: ['CF', 'SS', 'RWF', 'LWF'], top: 14, left: 50 }
  ],
  '3-5-2': [
    { index: 0, role: 'GK', fallbacks: ['GK'], top: 88, left: 50 },
    { index: 1, role: 'CB', fallbacks: ['CB', 'LB', 'DMF'], top: 72, left: 26 },
    { index: 2, role: 'CB', fallbacks: ['CB', 'DMF', 'RB'], top: 72, left: 50 },
    { index: 3, role: 'CB', fallbacks: ['CB', 'RB', 'DMF'], top: 72, left: 74 },
    { index: 4, role: 'LMF', fallbacks: ['LMF', 'LB', 'LWF', 'CMF'], top: 50, left: 16 },
    { index: 5, role: 'DMF', fallbacks: ['DMF', 'CMF', 'CB'], top: 54, left: 38 },
    { index: 6, role: 'CMF', fallbacks: ['CMF', 'DMF', 'AMF'], top: 54, left: 62 },
    { index: 7, role: 'AMF', fallbacks: ['AMF', 'CMF', 'SS'], top: 37, left: 50 },
    { index: 8, role: 'RMF', fallbacks: ['RMF', 'RB', 'RWF', 'CMF'], top: 50, left: 84 },
    { index: 9, role: 'CF', fallbacks: ['CF', 'SS', 'LWF'], top: 15, left: 36 },
    { index: 10, role: 'SS', fallbacks: ['SS', 'CF', 'RWF', 'AMF'], top: 15, left: 64 }
  ],
  '4-4-2': [
    { index: 0, role: 'GK', fallbacks: ['GK'], top: 88, left: 50 },
    { index: 1, role: 'CB', fallbacks: ['CB', 'DMF', 'LB', 'RB'], top: 72, left: 37 },
    { index: 2, role: 'CB', fallbacks: ['CB', 'DMF', 'RB', 'LB'], top: 72, left: 63 },
    { index: 3, role: 'LB', fallbacks: ['LB', 'LMF', 'CB', 'RB'], top: 67, left: 16 },
    { index: 4, role: 'RB', fallbacks: ['RB', 'RMF', 'CB', 'LB'], top: 67, left: 84 },
    { index: 5, role: 'DMF', fallbacks: ['DMF', 'CMF', 'AMF'], top: 48, left: 36 },
    { index: 6, role: 'CMF', fallbacks: ['CMF', 'AMF', 'DMF'], top: 48, left: 64 },
    { index: 7, role: 'LMF', fallbacks: ['LMF', 'LWF', 'LB', 'AMF'], top: 44, left: 18 },
    { index: 8, role: 'RMF', fallbacks: ['RMF', 'RWF', 'RB', 'AMF'], top: 44, left: 82 },
    { index: 9, role: 'CF', fallbacks: ['CF', 'SS', 'LWF'], top: 15, left: 38 },
    { index: 10, role: 'SS', fallbacks: ['SS', 'CF', 'RWF', 'AMF'], top: 15, left: 62 }
  ],
  '5-3-2': [
    { index: 0, role: 'GK', fallbacks: ['GK'], top: 88, left: 50 },
    { index: 1, role: 'CB', fallbacks: ['CB', 'DMF', 'LB'], top: 74, left: 28 },
    { index: 2, role: 'CB', fallbacks: ['CB', 'DMF', 'RB'], top: 74, left: 50 },
    { index: 3, role: 'CB', fallbacks: ['CB', 'DMF', 'LB'], top: 74, left: 72 },
    { index: 4, role: 'LB', fallbacks: ['LB', 'LMF', 'LWF', 'CB'], top: 66, left: 14 },
    { index: 5, role: 'RB', fallbacks: ['RB', 'RMF', 'RWF', 'CB'], top: 66, left: 86 },
    { index: 6, role: 'CMF', fallbacks: ['DMF', 'CMF', 'LMF'], top: 50, left: 35 },
    { index: 7, role: 'AMF', fallbacks: ['AMF', 'CMF', 'DMF'], top: 45, left: 50 },
    { index: 8, role: 'CMF', fallbacks: ['CMF', 'DMF', 'RMF'], top: 50, left: 65 },
    { index: 9, role: 'CF', fallbacks: ['CF', 'SS', 'LWF'], top: 17, left: 38 },
    { index: 10, role: 'SS', fallbacks: ['SS', 'CF', 'RWF', 'AMF'], top: 17, left: 62 }
  ]
};

export function getFormationDefaultCoords(
  formation: Formation
): { [key: number]: PitchCoordinate } {
  const slots = FORMATION_SLOTS[formation] || FORMATION_SLOTS['4-3-3'];
  const coords: { [key: number]: PitchCoordinate } = {};
  slots.forEach(s => {
    coords[s.index] = { top: s.top, left: s.left };
  });
  return coords;
}

export function alignPlayersToFormation(
  players: Player[],
  formation: Formation,
  customPlayerRoles?: { [playerId: string]: Position },
  startingOnly: boolean = false,
  priorityMode: 'overall' | 'fitness' = 'overall'
): Player[] {
  if (!players || players.length === 0) return players;

  const slots = FORMATION_SLOTS[formation] || FORMATION_SLOTS['4-3-3'];
  const pool = startingOnly ? players.slice(0, 11) : [...players];
  const fixedBench = startingOnly ? players.slice(11) : [];

  const isHealthy = (p: Player): boolean => !(p.injury && p.injury.matchesRemaining > 0);
  const getRole = (p: Player): Position => customPlayerRoles?.[p.id] || p.position;
  const getStamina = (p: Player): number => p.stamina ?? 85;
  const starterCount = Math.min(11, pool.length);
  const assigned: Array<Player | null> = new Array(starterCount).fill(null);
  const usedIds = new Set<string>();

  const sortCandidates = (a: Player, b: Player) => {
    const aH = isHealthy(a) ? 1 : 0;
    const bH = isHealthy(b) ? 1 : 0;
    if (aH !== bH) return bH - aH;
    if (priorityMode === 'fitness') {
      const stamDiff = getStamina(b) - getStamina(a);
      if (stamDiff !== 0) return stamDiff;
      return b.overall - a.overall;
    }
    const ovrDiff = b.overall - a.overall;
    if (ovrDiff !== 0) return ovrDiff;
    return getStamina(b) - getStamina(a);
  };

  if (priorityMode === 'fitness') {
    // Pass 1 (Fitness): Fill GK slot with fittest healthy GK first
    const gkSlot = slots[0];
    if (gkSlot && starterCount > 0) {
      const gkCandidates = pool
        .filter(p => !usedIds.has(p.id) && isHealthy(p) && getRole(p) === 'GK')
        .sort(sortCandidates);
      if (gkCandidates.length > 0) {
        assigned[0] = gkCandidates[0];
        usedIds.add(gkCandidates[0].id);
      }
    }

    // Pass 2 (Fitness): For outfield slots, pick highest recovery/stamina among exact & fallback roles
    // Gives a small role-affinity bonus so healthy exact matches still beat equally fresh fallbacks,
    // while tired starters are reliably replaced by fresh compatible subs.
    for (let i = 0; i < starterCount; i++) {
      if (assigned[i]) continue;
      const slot = slots[i];
      const allowedRoles = [slot.role, ...slot.fallbacks];
      const candidates = pool
        .filter(p => !usedIds.has(p.id) && isHealthy(p) && allowedRoles.includes(getRole(p)))
        .sort((a, b) => {
          const roleA = getRole(a);
          const roleB = getRole(b);
          const bonusA = roleA === slot.role ? 8 : roleA === slot.fallbacks[0] ? 4 : 1;
          const bonusB = roleB === slot.role ? 8 : roleB === slot.fallbacks[0] ? 4 : 1;
          const scoreDiff = getStamina(b) + bonusB - (getStamina(a) + bonusA);
          if (scoreDiff !== 0) return scoreDiff;
          return b.overall - a.overall;
        });
      if (candidates.length > 0) {
        assigned[i] = candidates[0];
        usedIds.add(candidates[0].id);
      }
    }
  } else {
    // Pass 1: Exact position matches (healthy & highest OVR first)
    for (let i = 0; i < starterCount; i++) {
      const slot = slots[i];
      const candidates = pool
        .filter(p => !usedIds.has(p.id) && isHealthy(p) && getRole(p) === slot.role)
        .sort(sortCandidates);
      if (candidates.length > 0) {
        assigned[i] = candidates[0];
        usedIds.add(candidates[0].id);
      }
    }

    // Pass 2: Ordered fallbacks for remaining open slots (healthy first)
    for (let i = 0; i < starterCount; i++) {
      if (assigned[i]) continue;
      const slot = slots[i];
      for (const fb of slot.fallbacks) {
        const candidates = pool
          .filter(p => !usedIds.has(p.id) && isHealthy(p) && getRole(p) === fb)
          .sort(sortCandidates);
        if (candidates.length > 0) {
          assigned[i] = candidates[0];
          usedIds.add(candidates[0].id);
          break;
        }
      }
    }
  }

  // Pass 3: Any remaining healthy player (avoiding putting extra GK outfield if avoidable)
  for (let i = 0; i < starterCount; i++) {
    if (assigned[i]) continue;
    const candidates = pool
      .filter(p => !usedIds.has(p.id))
      .sort((a, b) => {
        const aH = isHealthy(a) ? 1 : 0;
        const bH = isHealthy(b) ? 1 : 0;
        if (aH !== bH) return bH - aH;
        const aIsGk = getRole(a) === 'GK' ? 1 : 0;
        const bIsGk = getRole(b) === 'GK' ? 1 : 0;
        if (i !== 0 && aIsGk !== bIsGk) return aIsGk - bIsGk;
        if (priorityMode === 'fitness') {
          const stamDiff = getStamina(b) - getStamina(a);
          if (stamDiff !== 0) return stamDiff;
          return b.overall - a.overall;
        }
        const ovrDiff = b.overall - a.overall;
        if (ovrDiff !== 0) return ovrDiff;
        return getStamina(b) - getStamina(a);
      });
    if (candidates.length > 0) {
      assigned[i] = candidates[0];
      usedIds.add(candidates[0].id);
    }
  }

  const starters = assigned.filter((p): p is Player => p !== null);
  const remaining = pool.filter(p => !usedIds.has(p.id));
  return [...starters, ...remaining, ...fixedBench];
}

export function isLineupBadlyMisaligned(
  players: Player[],
  formation: Formation,
  customPlayerRoles?: { [playerId: string]: Position }
): boolean {
  if (!players || players.length === 0) return false;
  const starting = players.slice(0, 11);
  const getRole = (p: Player): Position => customPlayerRoles?.[p.id] || p.position;

  // Slot 0 must be GK if the starting XI contains any GK
  const hasGkInXi = starting.some(p => getRole(p) === 'GK');
  if (hasGkInXi && getRole(starting[0]) !== 'GK') {
    return true;
  }

  // Check if any player is placed in a completely opposite line (e.g. CF/LWF/RWF in defense slots 1..4)
  const slots = FORMATION_SLOTS[formation] || FORMATION_SLOTS['4-3-3'];
  const attackers = new Set<Position>(['CF', 'SS', 'LWF', 'RWF']);
  const defenders = new Set<Position>(['GK', 'CB', 'LB', 'RB']);

  for (let i = 0; i < starting.length; i++) {
    const role = getRole(starting[i]);
    const slotRole = slots[i]?.role;
    if (!slotRole) continue;
    if (defenders.has(slotRole) && attackers.has(role)) return true;
    if (attackers.has(slotRole) && defenders.has(role)) return true;
  }
  return false;
}
