import { DifficultyLevel, Player, Position, Team } from '../types/game';
import { FORMATION_SLOTS } from './formationSlots';

export interface DifficultyProfile {
  id: DifficultyLevel;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  badgeColor: string;
  userGoalMod: number;
  aiGoalMod: number;
  starterFatigueMin: number;
  starterFatigueMax: number;
  benchRecovery: number;
  staminaLowThreshold: number;
  outOfPosPenalty: number;
  prizeWin: number;
  prizeDraw: number;
  prizeLoss: number;
  boardWin: number;
  boardDraw: number;
  boardLoss: number;
  fanWin: number;
  fanDraw: number;
  fanLoss: number;
  askingPriceMultiplier: number;
  minOfferRatio: number;
  walkoutMaxAttempts: number;
  initialBoard: number;
  cpuContenderBoost: number;
}

export const DIFFICULTY_PROFILES: Record<DifficultyLevel, DifficultyProfile> = {
  easy: {
    id: 'easy',
    labelAr: 'سهل',
    labelEn: 'Easy',
    descAr: 'تفوق هجومي مريح، إجهاد منخفض، ومفاوضات انتقالات مرنة.',
    descEn: 'Attacking edge, gentle fatigue, and forgiving transfer talks.',
    badgeColor: '#30d158',
    userGoalMod: 0.35,
    aiGoalMod: -0.22,
    starterFatigueMin: 5,
    starterFatigueMax: 9,
    benchRecovery: 10,
    staminaLowThreshold: 40,
    outOfPosPenalty: 0.25,
    prizeWin: 4.5,
    prizeDraw: 1.6,
    prizeLoss: 0.7,
    boardWin: 5,
    boardDraw: 1,
    boardLoss: -3,
    fanWin: 6,
    fanDraw: 2,
    fanLoss: -3,
    askingPriceMultiplier: 1.0,
    minOfferRatio: 0.82,
    walkoutMaxAttempts: 5,
    initialBoard: 95,
    cpuContenderBoost: -0.08
  },
  normal: {
    id: 'normal',
    labelAr: 'متوسط',
    labelEn: 'Normal',
    descAr: 'توازن واقعي في قوة الخصوم وإجهاد اللاعبين وضغط الإدارة.',
    descEn: 'Balanced opponent strength, realistic stamina drain, and board pressure.',
    badgeColor: '#38bdf8',
    userGoalMod: 0,
    aiGoalMod: 0.14,
    starterFatigueMin: 10,
    starterFatigueMax: 15,
    benchRecovery: 8,
    staminaLowThreshold: 55,
    outOfPosPenalty: 0.65,
    prizeWin: 3.2,
    prizeDraw: 1.1,
    prizeLoss: 0.3,
    boardWin: 3,
    boardDraw: 0,
    boardLoss: -6,
    fanWin: 4,
    fanDraw: 0,
    fanLoss: -5,
    askingPriceMultiplier: 1.14,
    minOfferRatio: 0.88,
    walkoutMaxAttempts: 4,
    initialBoard: 85,
    cpuContenderBoost: 0.05
  },
  hard: {
    id: 'hard',
    labelAr: 'صعب',
    labelEn: 'Hard',
    descAr: 'خصوم شرسون، إجهاد حقيقي يتطلب المداورة، وأسعار انتقالات أعلى.',
    descEn: 'Tough AI rivals, demanding match fatigue, and tougher negotiations.',
    badgeColor: '#f59e0b',
    userGoalMod: -0.22,
    aiGoalMod: 0.42,
    starterFatigueMin: 15,
    starterFatigueMax: 21,
    benchRecovery: 7,
    staminaLowThreshold: 65,
    outOfPosPenalty: 1.15,
    prizeWin: 2.3,
    prizeDraw: 0.7,
    prizeLoss: 0.1,
    boardWin: 2,
    boardDraw: -2,
    boardLoss: -9,
    fanWin: 3,
    fanDraw: -1,
    fanLoss: -8,
    askingPriceMultiplier: 1.26,
    minOfferRatio: 0.93,
    walkoutMaxAttempts: 3,
    initialBoard: 75,
    cpuContenderBoost: 0.18
  },
  legend: {
    id: 'legend',
    labelAr: 'أسطوري',
    labelEn: 'Legend',
    descAr: 'تحدي أقصى: دفاعات حديدية، أخطاء التشكيل مكلفة، وإدارة لا ترحم!',
    descEn: 'Maximum challenge: lethal opponents, costly fatigue, and ruthless board.',
    badgeColor: '#ef4444',
    userGoalMod: -0.4,
    aiGoalMod: 0.72,
    starterFatigueMin: 19,
    starterFatigueMax: 26,
    benchRecovery: 6,
    staminaLowThreshold: 72,
    outOfPosPenalty: 1.65,
    prizeWin: 1.7,
    prizeDraw: 0.4,
    prizeLoss: 0,
    boardWin: 2,
    boardDraw: -3,
    boardLoss: -12,
    fanWin: 2,
    fanDraw: -2,
    fanLoss: -10,
    askingPriceMultiplier: 1.38,
    minOfferRatio: 0.96,
    walkoutMaxAttempts: 2,
    initialBoard: 68,
    cpuContenderBoost: 0.3
  }
};

export const DIFFICULTY_ORDER: DifficultyLevel[] = ['easy', 'normal', 'hard', 'legend'];

export function getDifficultyProfile(level?: DifficultyLevel): DifficultyProfile {
  return DIFFICULTY_PROFILES[level || 'normal'] || DIFFICULTY_PROFILES.normal;
}

const CLOSE_POSITIONS: Record<Position, Position[]> = {
  GK: ['GK'],
  CB: ['CB', 'DMF'],
  LB: ['LB', 'LMF', 'CB'],
  RB: ['RB', 'RMF', 'CB'],
  DMF: ['DMF', 'CMF', 'CB'],
  CMF: ['CMF', 'DMF', 'AMF'],
  AMF: ['AMF', 'CMF', 'SS'],
  LMF: ['LMF', 'LWF', 'LB', 'CMF'],
  RMF: ['RMF', 'RWF', 'RB', 'CMF'],
  LWF: ['LWF', 'LMF', 'SS', 'CF'],
  RWF: ['RWF', 'RMF', 'SS', 'CF'],
  SS: ['SS', 'CF', 'AMF'],
  CF: ['CF', 'SS', 'LWF', 'RWF']
};

function isPositionCompatible(playerPos: Position, slotRole: Position): boolean {
  if (playerPos === slotRole) return true;
  if (slotRole === 'GK' || playerPos === 'GK') return false;
  return (CLOSE_POSITIONS[slotRole] || []).includes(playerPos);
}

/**
 * Computes effective match rating for the user's starting XI, accounting for
 * starter quality, match fatigue, and out-of-position placements under the current difficulty.
 */
export function computeEffectiveMatchRating(
  team: Team,
  difficulty: DifficultyLevel,
  applyUserPenalties: boolean
): number {
  const starters = (team.players || []).slice(0, 11);
  if (starters.length === 0) return team.rating || 75;

  const avgStarterOvr =
    starters.reduce((sum: number, p: Player) => sum + (p.overall || 75), 0) / starters.length;

  if (!applyUserPenalties) {
    return avgStarterOvr;
  }

  const profile = getDifficultyProfile(difficulty);
  const formation = team.tactics?.formation || '4-3-3';
  const slots = FORMATION_SLOTS[formation] || FORMATION_SLOTS['4-3-3'];

  // Stamina penalty when starters are fatigued
  const avgStamina =
    starters.reduce((sum: number, p: Player) => sum + (p.stamina ?? 85), 0) / starters.length;
  const staminaPenalty =
    avgStamina < profile.staminaLowThreshold
      ? (profile.staminaLowThreshold - avgStamina) * 0.14
      : 0;

  // Out-of-position & injury penalty
  let posPenalty = 0;
  starters.forEach((p, idx) => {
    if (p.injury && p.injury.matchesRemaining > 0) {
      posPenalty += 7;
    }
    const slotRole = slots[idx]?.role;
    if (!slotRole) return;
    if (slotRole === 'GK' && p.position !== 'GK') {
      posPenalty += 8;
    } else if (!isPositionCompatible(p.position, slotRole)) {
      posPenalty += profile.outOfPosPenalty;
    }
  });

  return Math.max(52, avgStarterOvr - staminaPenalty - posPenalty);
}
