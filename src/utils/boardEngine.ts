import {
  BoardContract,
  BoardMessage,
  BoardObjective,
  BoardStrictness,
  ClubJobOffer,
  DifficultyLevel,
  SeasonOutcome,
  Team,
  TournamentId,
  TournamentState
} from '../types/game';
import { getLeagueMeta } from '../data/leagueRules';
import { EUROPEAN_AND_GLOBAL_TOURNAMENTS } from '../data/tournaments';

/**
 * Generates an official Club Board Contract with explicit season conditions
 * and board strictness (lenient, standard, or strict = immediate contract termination if failed).
 */
export function generateClubContract(
  team: Team,
  leagueId: string,
  season: number,
  difficulty: DifficultyLevel,
  qualifiedTournamentId?: TournamentId | null,
  tournaments?: TournamentState[],
  forcedStrictness?: BoardStrictness
): BoardContract {
  const leagueMeta = getLeagueMeta(leagueId || team.leagueId);
  const isTier2 = leagueMeta.tier === 2;
  const rating = team.rating || 76;

  // Determine Board Strictness
  const strictness: BoardStrictness =
    forcedStrictness ||
    (difficulty === 'legend' || (rating >= 83 && difficulty !== 'easy')
      ? 'strict'
      : difficulty === 'hard' || rating >= 79
      ? 'standard'
      : 'lenient');

  // Check if club is participating in an active European/Continental competition (e.g. UCL)
  const activeCup = tournaments?.find(t => t.userEntered && t.active);
  const cupId = qualifiedTournamentId || activeCup?.id || null;
  const cupMeta = cupId
    ? EUROPEAN_AND_GLOBAL_TOURNAMENTS.find(c => c.id === cupId)
    : null;

  let primaryObjective: BoardObjective;
  let secondaryObjective: BoardObjective | undefined;

  if (isTier2) {
    primaryObjective = {
      id: `obj_promo_s${season}`,
      type: 'promotion',
      targetRank: 2,
      titleAr: `الصعود المباشر إلى ${getLeagueMeta(leagueId).nameAr.replace('القسم الثاني', 'الدوري الممتاز')} (المركز 1 أو 2)`,
      titleEn: `Earn direct promotion (Finish Top 2 in ${leagueMeta.name})`
    };
  } else if (cupMeta && (cupMeta.id === 'ucl' || rating >= 83)) {
    const demandWin = strictness === 'strict' || rating >= 84;
    primaryObjective = {
      id: `obj_cup_s${season}`,
      type: demandWin ? 'continental_cup' : 'continental_final',
      targetTournamentId: cupMeta.id,
      titleAr: demandWin
        ? `التتويج بلقب ${cupMeta.nameAr} هذا الموسم`
        : `بلوغ نصف نهائي أو نهائي ${cupMeta.nameAr}`,
      titleEn: demandWin
        ? `Win the ${cupMeta.name} trophy this season`
        : `Reach the ${cupMeta.name} Semi-Finals or Final`
    };
    secondaryObjective = {
      id: `obj_league_sec_s${season}`,
      type: 'top_finish',
      targetRank: 3,
      titleAr: `إنهاء ${leagueMeta.nameAr} ضمن المراكز الثلاثة الأولى`,
      titleEn: `Finish Top 3 in ${leagueMeta.name}`
    };
  } else if (rating >= 81) {
    primaryObjective = {
      id: `obj_title_s${season}`,
      type: 'league_title',
      targetRank: 1,
      titleAr: `الفوز بلقب ${leagueMeta.nameAr}`,
      titleEn: `Win the ${leagueMeta.name} title`
    };
    secondaryObjective = {
      id: `obj_top2_s${season}`,
      type: 'top_finish',
      targetRank: 2,
      titleAr: 'التأهل القاري المباشر (المركز 1 أو 2)',
      titleEn: 'Qualify directly for Continental competition (Top 2)'
    };
  } else if (rating >= 76) {
    primaryObjective = {
      id: `obj_top3_s${season}`,
      type: 'top_finish',
      targetRank: 3,
      titleAr: `إنهاء ${leagueMeta.nameAr} في المركز #3 أو أفضل`,
      titleEn: `Finish #3 or higher in ${leagueMeta.name}`
    };
  } else {
    primaryObjective = {
      id: `obj_top4_s${season}`,
      type: 'top_finish',
      targetRank: 4,
      titleAr: `ضمان البقاء وإنهاء الدوري في المركز #4 أو أفضل`,
      titleEn: `Secure safety and finish #4 or higher in ${leagueMeta.name}`
    };
  }

  return {
    clubId: team.id,
    season,
    strictness,
    primaryObjective,
    secondaryObjective,
    signedAtWeek: 1,
    status: 'active'
  };
}

/**
 * Generates the official Welcome & Contract Conditions letter from the Board of Directors.
 */
export function generateContractBoardMessage(
  team: Team,
  contract: BoardContract,
  managerName: string,
  week: number
): BoardMessage {
  const strictTextAr =
    contract.strictness === 'strict'
      ? '⚠️ موقف الإدارة: متشدد للغاية — في حال الإخفاق في تحقيق الشرط الرئيسي سيتم فسخ العقد فوراً.'
      : contract.strictness === 'standard'
      ? '📋 موقف الإدارة: قياسي — سيخضع استمرارك لتقييم النتائج وثقة مجلس الإدارة.'
      : '🤝 موقف الإدارة: متفهم — تمنحك الإدارة مساحة لبناء الفريق مع السعي لتحقيق الهدف.';

  const strictTextEn =
    contract.strictness === 'strict'
      ? '⚠️ Board Stance: STRICT — Failure to meet the primary condition triggers immediate contract termination.'
      : contract.strictness === 'standard'
      ? '📋 Board Stance: STANDARD — Your future is tied to objective completion and board confidence.'
      : '🤝 Board Stance: LENIENT — The board supports your long-term project while aiming for targets.';

  return {
    id: `bmsg_contract_${team.id}_s${contract.season}_${Date.now()}`,
    week,
    season: contract.season,
    type: 'contract',
    strictness: contract.strictness,
    titleAr: `خطاب رسمي من مجلس إدارة ${team.nameAr}: شروط التعاقد`,
    titleEn: `Official Letter from ${team.name} Board: Contract Terms`,
    bodyAr: `السيد ${managerName}، نرحب بك على رأس الجهاز الفني لنادي ${team.nameAr} في الموسم ${contract.season}.\n\nالشرط الأساسي في عقدك: «${contract.primaryObjective.titleAr}».${
      contract.secondaryObjective
        ? `\nهدف إضافي: ${contract.secondaryObjective.titleAr}.`
        : ''
    }\n\n${strictTextAr}`,
    bodyEn: `Dear ${managerName}, welcome as head coach of ${team.name} for Season ${contract.season}.\n\nPrimary Contract Condition: "${contract.primaryObjective.titleEn}".${
      contract.secondaryObjective
        ? `\nSecondary Target: ${contract.secondaryObjective.titleEn}.`
        : ''
    }\n\n${strictTextEn}`,
    read: false,
    timestamp: `الموسم ${contract.season} · الجولة ${week}`
  };
}

/**
 * Evaluates whether the manager fulfilled the Board Contract at Season Finale,
 * and determines if a strict board terminates (sacks) the manager.
 */
export function evaluateEndOfSeasonContract(
  contract: BoardContract | undefined,
  team: Team,
  rank: number,
  isUserChampion: boolean,
  tournaments: TournamentState[],
  seasonOutcome: SeasonOutcome,
  boardConfidence: number
): {
  achieved: boolean;
  sacked: boolean;
  message: BoardMessage;
} {
  if (!contract) {
    return {
      achieved: true,
      sacked: false,
      message: {
        id: `bmsg_eos_${Date.now()}`,
        week: 1,
        season: 1,
        type: 'praise',
        titleAr: 'تقييم نهاية الموسم',
        titleEn: 'End of Season Review',
        bodyAr: `انهى ${team.nameAr} الموسم في المركز #${rank}.`,
        bodyEn: `${team.name} finished Season #${rank}.`,
        read: false,
        timestamp: 'نهاية الموسم'
      }
    };
  }

  const obj = contract.primaryObjective;
  let achieved = false;

  if (obj.type === 'league_title') {
    achieved = isUserChampion;
  } else if (obj.type === 'promotion') {
    achieved = seasonOutcome.outcomeType === 'promoted';
  } else if (obj.type === 'top_finish') {
    achieved = rank <= (obj.targetRank || 4);
  } else if (obj.type === 'continental_cup' || obj.type === 'continental_final') {
    const cup = tournaments.find(t => t.id === obj.targetTournamentId);
    if (!cup || !cup.userEntered) {
      // Fallback: if cup wasn't entered, winning domestic title satisfies board
      achieved = isUserChampion;
    } else if (obj.type === 'continental_cup') {
      achieved = cup.championTeamId === team.id;
    } else {
      // Final / Semi-final check: won trophy OR reached last 2 rounds
      const reachedDeep =
        cup.championTeamId === team.id ||
        cup.currentRoundIndex >= Math.max(0, cup.rounds.length - 2);
      achieved = reachedDeep;
    }
  }

  const sacked =
    !achieved &&
    (contract.strictness === 'strict' ||
      (contract.strictness === 'standard' && (boardConfidence < 45 || seasonOutcome.outcomeType === 'relegated')));

  const message: BoardMessage = sacked
    ? {
        id: `bmsg_sacked_${Date.now()}`,
        week: 99,
        season: contract.season,
        type: 'sacked',
        strictness: contract.strictness,
        titleAr: `⚠️ قرار رسمي من مجلس إدارة ${team.nameAr}: فسخ التعاقد!`,
        titleEn: `⚠️ Official Statement from ${team.name}: Contract Terminated`,
        bodyAr: `اجتمع مجلس إدارة ${team.nameAr} وقرر فسخ عقدك فوراً بعد الإخفاق في تحقيق الشرط التعاقدي: «${obj.titleAr}».\n\nيمكنك الآن مراجعة عروض الأندية الأخرى التي ترغب في التعاقد معك لاستكمال مسيرتك التدريبية.`,
        bodyEn: `The ${team.name} board has terminated your contract with immediate effect after failing to meet the required objective: "${obj.titleEn}".\n\nReview incoming coaching offers from interested clubs to continue your managerial career.`,
        read: false,
        timestamp: `نهاية الموسم ${contract.season}`
      }
    : achieved
    ? {
        id: `bmsg_achieved_${Date.now()}`,
        week: 99,
        season: contract.season,
        type: 'praise',
        strictness: contract.strictness,
        titleAr: `✅ تهنئة من مجلس إدارة ${team.nameAr}: تم تحقيق الشرط التعاقدي!`,
        titleEn: `✅ ${team.name} Board: Contract Objective Achieved!`,
        bodyAr: `تشيد الإدارة بنجاحك في تحقيق الهدف المتفق عليه («${obj.titleAr}»)، وتؤكد تجديد الثقة الكاملة بك للموسم القادم.`,
        bodyEn: `The board congratulates you on achieving "${obj.titleEn}" and pledges full backing for next season.`,
        read: false,
        timestamp: `نهاية الموسم ${contract.season}`
      }
    : {
        id: `bmsg_warn_eos_${Date.now()}`,
        week: 99,
        season: contract.season,
        type: 'warning',
        strictness: contract.strictness,
        titleAr: `📋 مراجعة إدارة ${team.nameAr}: فرصة أخيرة في الموسم الجديد`,
        titleEn: `📋 ${team.name} Board Review: Final Chance Next Season`,
        bodyAr: `لم يتحقق الهدف الرئيسي («${obj.titleAr}») هذا الموسم، لكن الإدارة المتفهمة منحتك فرصة أخيرة لإثبات جدارتك في الموسم المقبل.`,
        bodyEn: `Although "${obj.titleEn}" was missed, the board has decided to grant you one more season to turn things around.`,
        read: false,
        timestamp: `نهاية الموسم ${contract.season}`
      };

  return { achieved, sacked, message };
}

/**
 * Generates incoming coaching job offers from other clubs across world leagues.
 * Strong clubs scout high-reputation managers; mid-tier/rebuilding clubs send rescue offers if sacked.
 */
export function generateIncomingClubOffers(
  currentTeamId: string,
  allTeamsPool: Team[],
  currentWeek: number,
  isSacked: boolean,
  boardConfidence: number,
  userRank: number,
  existingOffers: ClubJobOffer[] = []
): ClubJobOffer[] {
  const candidates = allTeamsPool.filter(t => t.id !== currentTeamId);
  if (candidates.length === 0) return existingOffers;

  // Filter pool realistically based on manager reputation / situation
  const desiredPool = isSacked
    ? candidates.filter(t => t.rating <= 82)
    : userRank <= 2 || boardConfidence >= 80
    ? candidates.filter(t => t.rating >= 78)
    : candidates.filter(t => t.rating >= 74 && t.rating <= 83);

  const pool = desiredPool.length >= 3 ? desiredPool : candidates;
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const count = isSacked ? 3 : 2;

  const picked = shuffled.slice(0, count);
  return picked.map((club, idx) => {
    const lMeta = getLeagueMeta(club.leagueId);
    const strictness: BoardStrictness =
      club.rating >= 83 ? 'strict' : club.rating >= 77 ? 'standard' : 'lenient';

    const conditionAr =
      club.rating >= 84
        ? 'المنافسة على دوري أبطال أوروبا والتتويج بلقب الدوري'
        : club.rating >= 79
        ? `التأهل القاري وإنهاء ${lMeta.nameAr} في المراكز الثلاثة الأولى`
        : `بناء مشروع تنافسي وإنهاء ${lMeta.nameAr} في النصف الأول`;

    const conditionEn =
      club.rating >= 84
        ? 'Compete for UEFA Champions League & win the league title'
        : club.rating >= 79
        ? `Qualify for Europe & finish Top 3 in ${lMeta.name}`
        : `Build a competitive squad & finish Top Half in ${lMeta.name}`;

    const reasonAr = isSacked
      ? `رغم نهاية تجربتك السابقة، تؤمن إدارة ${club.nameAr} بقدرتك على قيادة مشروع جديد في ${lMeta.nameAr}.`
      : `تتابع إدارة ${club.nameAr} نجاحك وتعرض عليك تولي القيادة الفنية فوراً بميزانية أكبر!`;

    const reasonEn = isSacked
      ? `Following your recent departure, ${club.name} wants to hand you a fresh start in ${lMeta.name}.`
      : `${club.name} has been tracking your tactical rise and wants you as their new head coach immediately!`;

    return {
      id: `offer_${club.id}_${Date.now()}_${idx}`,
      clubId: club.id,
      clubName: club.name,
      clubNameAr: club.nameAr,
      badge: club.badge,
      color: club.color,
      secondaryColor: club.secondaryColor,
      leagueId: club.leagueId || 'league_epl',
      leagueNameAr: lMeta.nameAr,
      leagueNameEn: lMeta.name,
      clubRating: club.rating,
      offeredBudget: Math.max(club.transferBudget, Math.round(club.rating * 1.4)),
      salaryPerWeek: Math.round(club.rating * 1.8),
      strictness,
      conditionAr,
      conditionEn,
      expiresWeek: currentWeek + 4,
      reasonAr,
      reasonEn
    };
  });
}
