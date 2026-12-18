import { DifficultyLevel, MatchEvent, Player, PlayerInjury, Team } from '../types/game';
import { getDifficultyProfile } from './difficulty';

interface InjuryTemplate {
  typeAr: string;
  typeEn: string;
  minMatches: number;
  maxMatches: number;
  severity: 'minor' | 'moderate' | 'serious';
}

const INJURY_TEMPLATES: InjuryTemplate[] = [
  {
    typeAr: 'شد عضلي خفيف',
    typeEn: 'Minor Muscle Strain',
    minMatches: 1,
    maxMatches: 2,
    severity: 'minor'
  },
  {
    typeAr: 'كدمة قوية في الكاحل',
    typeEn: 'Ankle Contusion',
    minMatches: 1,
    maxMatches: 2,
    severity: 'minor'
  },
  {
    typeAr: 'إجهاد في أوتار الركبة',
    typeEn: 'Hamstring Strain',
    minMatches: 2,
    maxMatches: 3,
    severity: 'moderate'
  },
  {
    typeAr: 'التواء في الكاحل',
    typeEn: 'Ankle Sprain',
    minMatches: 2,
    maxMatches: 4,
    severity: 'moderate'
  },
  {
    typeAr: 'إصابة في العضلة الضامة',
    typeEn: 'Groin Injury',
    minMatches: 2,
    maxMatches: 3,
    severity: 'moderate'
  },
  {
    typeAr: 'تمزق في العضلة الخلفية',
    typeEn: 'Hamstring Tear',
    minMatches: 4,
    maxMatches: 5,
    severity: 'serious'
  },
  {
    typeAr: 'إصابة في أربطة الركبة',
    typeEn: 'Knee Ligament Strain',
    minMatches: 4,
    maxMatches: 6,
    severity: 'serious'
  }
];

export function isPlayerInjured(player?: Player | null): boolean {
  return Boolean(player?.injury && player.injury.matchesRemaining > 0);
}

function pickRandomInjury(isFatigued: boolean): PlayerInjury {
  const pool = isFatigued
    ? INJURY_TEMPLATES
    : INJURY_TEMPLATES.filter(t => t.severity !== 'serious');
  const tpl = pool[Math.floor(Math.random() * pool.length)] || INJURY_TEMPLATES[0];
  const matches =
    tpl.minMatches +
    Math.floor(Math.random() * (tpl.maxMatches - tpl.minMatches + 1));
  return {
    typeAr: tpl.typeAr,
    typeEn: tpl.typeEn,
    matchesRemaining: matches,
    totalMatches: matches,
    severity: tpl.severity
  };
}

/**
 * Ensures any injured players sitting in the Starting XI (slots 0..10) are
 * automatically swapped with healthy bench players so the lineup stays valid.
 */
export function moveInjuredStartersToBench(team: Team): Team {
  const players = [...(team.players || [])];
  for (let i = 0; i < Math.min(11, players.length); i++) {
    if (!isPlayerInjured(players[i])) continue;

    // Prefer healthy bench player matching same position (or GK for slot 0)
    const targetPos = players[i].position;
    let benchIdx = players.findIndex(
      (p, idx) => idx >= 11 && !isPlayerInjured(p) && (i === 0 ? p.position === 'GK' : p.position === targetPos)
    );
    if (benchIdx === -1) {
      benchIdx = players.findIndex(
        (p, idx) => idx >= 11 && !isPlayerInjured(p) && (i === 0 ? true : p.position !== 'GK')
      );
    }
    if (benchIdx === -1) {
      benchIdx = players.findIndex((p, idx) => idx >= 11 && !isPlayerInjured(p));
    }
    if (benchIdx !== -1) {
      const tmp = players[i];
      players[i] = players[benchIdx];
      players[benchIdx] = tmp;
    }
  }
  return { ...team, players };
}

export interface PostMatchConditionResult {
  updatedTeam: Team;
  newlyInjured: { player: Player; injury: PlayerInjury } | null;
  recoveredPlayers: Player[];
  injuryEvent: MatchEvent | null;
}

/**
 * Applies realistic match fatigue to starters, natural bench recovery,
 * match-by-match healing for existing injuries, and dynamic injury risk
 * (higher when playing exhausted players!).
 */
export function processPostMatchFatigueAndInjuries(
  team: Team,
  isUserTeam: boolean,
  difficulty: DifficultyLevel
): PostMatchConditionResult {
  const profile = getDifficultyProfile(difficulty);
  const pressingCost = team.tactics?.pressingHigh ? 3 : 0;

  const recoveredPlayers: Player[] = [];
  const newlyInjuredCandidates: Array<{ idx: number; risk: number }> = [];

  // Step 1: Advance existing injuries & apply fatigue/bench recovery
  const nextPlayers = (team.players || []).map((p, idx) => {
    if (isPlayerInjured(p) && p.injury) {
      const nextRemaining = p.injury.matchesRemaining - 1;
      if (nextRemaining <= 0) {
        const healed: Player = {
          ...p,
          injury: null,
          stamina: Math.max(p.stamina ?? 85, 88),
          form: p.form === 'poor' || p.form === 'terrible' ? 'normal' : p.form
        };
        recoveredPlayers.push(healed);
        return healed;
      }
      return {
        ...p,
        stamina: Math.min(95, (p.stamina ?? 70) + 5),
        injury: {
          ...p.injury,
          matchesRemaining: nextRemaining
        }
      };
    }

    if (idx < 11) {
      const prevStamina = p.stamina ?? 85;
      const loss =
        profile.starterFatigueMin +
        Math.floor(Math.random() * (profile.starterFatigueMax - profile.starterFatigueMin + 1)) +
        (idx === 0 ? -Math.min(4, profile.starterFatigueMin - 2) : pressingCost);
      const nextStamina = Math.max(16, prevStamina - loss);

      // Compute injury risk for this starter (exhausted players are much more vulnerable!)
      let risk = idx === 0 ? 0.005 : 0.015;
      if (prevStamina < 65) risk += 0.035;
      if (nextStamina < 55) risk += 0.045;
      if (team.tactics?.pressingHigh) risk += 0.012;
      if (p.age >= 32) risk += 0.012;
      newlyInjuredCandidates.push({ idx, risk });

      return {
        ...p,
        stamina: nextStamina,
        form: nextStamina < 45 ? ('poor' as const) : p.form
      };
    }

    // Healthy bench player recovers stamina from resting on matchday
    const recoveredStamina = Math.min(100, (p.stamina ?? 85) + profile.benchRecovery);
    return {
      ...p,
      stamina: recoveredStamina,
      form: recoveredStamina >= 82 && p.form === 'poor' ? ('normal' as const) : p.form
    };
  });

  // Step 2: Roll at most 1 new injury per match (only if enough fit players remain)
  let newlyInjured: { player: Player; injury: PlayerInjury } | null = null;
  let injuryEvent: MatchEvent | null = null;

  const currentInjuredCount = nextPlayers.filter(p => isPlayerInjured(p)).length;
  const fitCount = nextPlayers.length - currentInjuredCount;
  const maxAllowedInjuries = isUserTeam ? 3 : 2;

  if (fitCount >= 13 && currentInjuredCount < maxAllowedInjuries && newlyInjuredCandidates.length > 0) {
    // Pick highest-risk fatigued candidate or random starter weighted by risk
    const totalRisk = newlyInjuredCandidates.reduce((s, c) => s + c.risk, 0);
    // Overall match chance capped realistically (~14% normal, up to ~28% if multiple starters exhausted)
    const matchInjuryChance = Math.min(0.32, totalRisk * (isUserTeam ? 1.0 : 0.65));

    if (Math.random() < matchInjuryChance) {
      let roll = Math.random() * totalRisk;
      let chosenIdx = newlyInjuredCandidates[0].idx;
      for (const c of newlyInjuredCandidates) {
        roll -= c.risk;
        if (roll <= 0) {
          chosenIdx = c.idx;
          break;
        }
      }

      const victim = nextPlayers[chosenIdx];
      if (victim && !isPlayerInjured(victim)) {
        const injuredDetails = pickRandomInjury((victim.stamina ?? 80) < 62);
        const injuredPlayer: Player = {
          ...victim,
          injury: injuredDetails,
          form: 'poor'
        };
        nextPlayers[chosenIdx] = injuredPlayer;
        newlyInjured = { player: injuredPlayer, injury: injuredDetails };
        injuryEvent = {
          minute: Math.floor(24 + Math.random() * 62),
          type: 'injury',
          teamId: team.id,
          playerName: victim.name,
          isHome: true,
          descriptionAr: `🚑 إصابة ${victim.nameAr} (${injuredDetails.typeAr}) — يغيب ${injuredDetails.matchesRemaining} ${
            injuredDetails.matchesRemaining === 1 ? 'مباراة' : 'مباريات'
          }.`,
          descriptionEn: `🚑 ${victim.name} injured (${injuredDetails.typeEn}) — out for ${injuredDetails.matchesRemaining} ${
            injuredDetails.matchesRemaining === 1 ? 'match' : 'matches'
          }.`
        };
      }
    }
  }

  const finalTeam = moveInjuredStartersToBench({ ...team, players: nextPlayers });

  return {
    updatedTeam: finalTeam,
    newlyInjured,
    recoveredPlayers,
    injuryEvent
  };
}
