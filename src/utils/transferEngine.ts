import {
  DifficultyLevel,
  IncomingTransferOffer,
  OutgoingTransferOffer,
  Player,
  Position,
  Team,
  TransferSearchStatus
} from '../types/game';
import { getLeagueMeta } from '../data/leagueRules';
import { getDifficultyProfile } from './difficulty';

export interface TransferWindowStatus {
  isOpen: boolean;
  windowType: 'summer' | 'winter' | 'closed';
  isDeadlineWeek: boolean;
  windowStartWeek: number;
  windowEndWeek: number;
  weeksRemaining: number;
  nextWindowType: 'winter' | 'summer_next_season' | null;
  nextWindowStartWeek: number | null;
  weeksUntilNext: number | null;
  summerRange: [number, number];
  winterRange: [number, number];
}

export function getTransferWindowStatus(
  currentWeek: number,
  totalWeeks: number
): TransferWindowStatus {
  const safeTotal = Math.max(8, totalWeeks || 10);
  const summerStart = 1;
  const summerEnd = Math.min(4, Math.max(3, Math.round(safeTotal * 0.22)));
  const winterStart = Math.max(summerEnd + 2, Math.floor(safeTotal * 0.5));
  const winterEnd = Math.min(safeTotal - 1, winterStart + 1);

  if (currentWeek >= summerStart && currentWeek <= summerEnd) {
    return {
      isOpen: true,
      windowType: 'summer',
      isDeadlineWeek: currentWeek === summerEnd,
      windowStartWeek: summerStart,
      windowEndWeek: summerEnd,
      weeksRemaining: summerEnd - currentWeek + 1,
      nextWindowType: 'winter',
      nextWindowStartWeek: winterStart,
      weeksUntilNext: winterStart - currentWeek,
      summerRange: [summerStart, summerEnd],
      winterRange: [winterStart, winterEnd]
    };
  }

  if (currentWeek >= winterStart && currentWeek <= winterEnd) {
    return {
      isOpen: true,
      windowType: 'winter',
      isDeadlineWeek: currentWeek === winterEnd,
      windowStartWeek: winterStart,
      windowEndWeek: winterEnd,
      weeksRemaining: winterEnd - currentWeek + 1,
      nextWindowType: 'summer_next_season',
      nextWindowStartWeek: null,
      weeksUntilNext: Math.max(1, safeTotal - currentWeek + 1),
      summerRange: [summerStart, summerEnd],
      winterRange: [winterStart, winterEnd]
    };
  }

  if (currentWeek < winterStart) {
    return {
      isOpen: false,
      windowType: 'closed',
      isDeadlineWeek: false,
      windowStartWeek: summerStart,
      windowEndWeek: summerEnd,
      weeksRemaining: 0,
      nextWindowType: 'winter',
      nextWindowStartWeek: winterStart,
      weeksUntilNext: winterStart - currentWeek,
      summerRange: [summerStart, summerEnd],
      winterRange: [winterStart, winterEnd]
    };
  }

  return {
    isOpen: false,
    windowType: 'closed',
    isDeadlineWeek: false,
    windowStartWeek: winterStart,
    windowEndWeek: winterEnd,
    weeksRemaining: 0,
    nextWindowType: 'summer_next_season',
    nextWindowStartWeek: null,
    weeksUntilNext: Math.max(1, safeTotal - currentWeek + 1),
    summerRange: [summerStart, summerEnd],
    winterRange: [winterStart, winterEnd]
  };
}

export interface SearchablePlayerEntry {
  player: Player;
  clubId: string;
  clubName: string;
  clubNameAr: string;
  clubBadge?: string;
  leagueId: string;
  leagueNameEn: string;
  leagueNameAr: string;
  leagueCountry: string;
  leagueCountryAr: string;
  transferStatus: 'available' | Exclude<TransferSearchStatus, 'any'>;
  roleEn: string;
  roleAr: string;
  contractYears: number;
}

export const ROLE_OPTIONS: { id: string; labelEn: string; labelAr: string }[] = [
  { id: 'ANY', labelEn: 'Any', labelAr: 'الكل' },
  { id: 'Poacher', labelEn: 'Poacher', labelAr: 'قناص' },
  { id: 'False 9', labelEn: 'False 9', labelAr: 'مهاجم وهمي' },
  { id: 'Inside Forward', labelEn: 'Inside Forward', labelAr: 'جناح مهاجم' },
  { id: 'Playmaker', labelEn: 'Playmaker', labelAr: 'صانع ألعاب' },
  { id: 'Box-to-Box', labelEn: 'Box-to-Box', labelAr: 'وسط شامل' },
  { id: 'Holding', labelEn: 'Holding', labelAr: 'محور ارتكاز' },
  { id: 'Wingback', labelEn: 'Wingback', labelAr: 'ظهير هجومي' },
  { id: 'Stopper', labelEn: 'Stopper', labelAr: 'قلب دفاع صلب' },
  { id: 'Ball-Playing Defender', labelEn: 'Ball-Playing CB', labelAr: 'مدافع بناء لعب' },
  { id: 'Shot Stopper', labelEn: 'Shot Stopper', labelAr: 'حارس مرمى' }
];

function inferDefaultRole(pos: Position, seedHash: number): { en: string; ar: string } {
  switch (pos) {
    case 'GK':
      return { en: 'Shot Stopper', ar: 'حارس مرمى' };
    case 'CB':
      return seedHash % 2 === 0
        ? { en: 'Stopper', ar: 'قلب دفاع صلب' }
        : { en: 'Ball-Playing Defender', ar: 'مدافع بناء لعب' };
    case 'LB':
    case 'RB':
      return { en: 'Wingback', ar: 'ظهير هجومي' };
    case 'DMF':
      return { en: 'Holding', ar: 'محور ارتكاز' };
    case 'CMF':
      return seedHash % 2 === 0
        ? { en: 'Box-to-Box', ar: 'وسط شامل' }
        : { en: 'Playmaker', ar: 'صانع ألعاب' };
    case 'AMF':
    case 'SS':
      return seedHash % 2 === 0
        ? { en: 'Playmaker', ar: 'صانع ألعاب' }
        : { en: 'False 9', ar: 'مهاجم وهمي' };
    case 'LMF':
    case 'RMF':
    case 'LWF':
    case 'RWF':
      return { en: 'Inside Forward', ar: 'جناح مهاجم' };
    case 'CF':
    default:
      return seedHash % 3 === 0
        ? { en: 'False 9', ar: 'مهاجم وهمي' }
        : { en: 'Poacher', ar: 'قناص' };
  }
}

function stableHash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function normalizePlayerName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\./g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getPlayerNameVariants(name: string): string[] {
  const norm = normalizePlayerName(name);
  if (!norm) return [];
  const variants = new Set<string>([norm]);
  const tokens = norm.split(' ');
  // Turn full first names (length >= 3, e.g. "Erling Haaland", "Mohamed El Shenawy")
  // into initial+rest keys without collapsing intentional 2-letter disambiguations like "Jo. Bellingham"
  if (tokens.length >= 2 && tokens[0].length >= 3 && tokens[0] !== 'al' && tokens[0] !== 'el') {
    variants.add(`${tokens[0][0]} ${tokens.slice(1).join(' ')}`);
    if (tokens.length > 2) {
      variants.add(`${tokens[0][0]} ${tokens[tokens.length - 1]}`);
    }
  }
  return Array.from(variants);
}

export function buildSearchableWorldPlayers(
  allMasterTeams: Team[],
  userTeamId: string,
  userSquadPlayerIds: Set<string>,
  extraMarketPlayers: Player[],
  freeAgents: Player[],
  userSquadPlayerNames?: Set<string>
): SearchablePlayerEntry[] {
  const entries: SearchablePlayerEntry[] = [];
  const seenIds = new Set<string>(userSquadPlayerIds);
  const seenNames = new Set<string>(userSquadPlayerNames ?? []);

  const userMasterTeam = allMasterTeams.find(t => t.id === userTeamId);
  if (userMasterTeam) {
    userMasterTeam.players.forEach(p => {
      seenIds.add(p.id);
      getPlayerNameVariants(p.name).forEach(v => seenNames.add(v));
    });
  }

  // 1. Real Club Squads across ALL World Leagues (authoritative source of club ownership)
  allMasterTeams.forEach(team => {
    if (team.id === userTeamId) return;
    const leagueMeta = getLeagueMeta(team.leagueId);
    team.players.forEach((p, pIdx) => {
      const variants = getPlayerNameVariants(p.name);
      if (seenIds.has(p.id) || variants.some(v => seenNames.has(v))) return;
      seenIds.add(p.id);
      variants.forEach(v => seenNames.add(v));
      const h = stableHash(p.id + team.id);
      const role = inferDefaultRole(p.position, h);
      const contractYears = p.age >= 32 || h % 6 === 0 ? 1 : 2 + (h % 3);

      let transferStatus: SearchablePlayerEntry['transferStatus'] = 'available';
      if (p.age <= 22 && pIdx >= 11) {
        transferStatus = 'loan_listed';
      } else if (pIdx >= 14 && h % 2 === 0) {
        transferStatus = 'transfer_listed';
      } else if (contractYears === 1) {
        transferStatus = 'contract_expiring';
      } else {
        transferStatus = h % 5 === 0 ? 'transfer_listed' : h % 7 === 0 ? 'loan_listed' : 'available';
      }

      entries.push({
        player: {
          ...p,
          clubId: team.id,
          clubName: team.name,
          clubNameAr: team.nameAr,
          leagueId: team.leagueId,
          contractYears,
          roleLabel: role.en,
          roleLabelAr: role.ar
        },
        clubId: team.id,
        clubName: team.name,
        clubNameAr: team.nameAr,
        clubBadge: team.badge,
        leagueId: team.leagueId || 'league_world',
        leagueNameEn: leagueMeta.name,
        leagueNameAr: leagueMeta.nameAr,
        leagueCountry: leagueMeta.country,
        leagueCountryAr: leagueMeta.countryAr,
        transferStatus,
        roleEn: role.en,
        roleAr: role.ar,
        contractYears
      });
    });
  });

  // 2. Veteran Free Agents Pool
  freeAgents.forEach((p, idx) => {
    const normName = normalizePlayerName(p.name);
    if (seenIds.has(p.id) || seenNames.has(normName)) return;
    seenIds.add(p.id);
    seenNames.add(normName);
    const role =
      p.roleLabel && p.roleLabelAr
        ? { en: p.roleLabel, ar: p.roleLabelAr }
        : inferDefaultRole(p.position, idx);
    entries.push({
      player: {
        ...p,
        isFreeAgent: true,
        clubId: 'free_agent',
        clubName: 'Free Agent',
        clubNameAr: 'لاعب حر',
        contractYears: 0,
        roleLabel: role.en,
        roleLabelAr: role.ar
      },
      clubId: 'free_agent',
      clubName: 'Free Agent',
      clubNameAr: 'لاعب حر',
      leagueId: 'free_agents',
      leagueNameEn: 'Free Agents',
      leagueNameAr: 'لاعبون أحرار',
      leagueCountry: p.nationality,
      leagueCountryAr: p.nationality,
      transferStatus: 'free_agent',
      roleEn: role.en,
      roleAr: role.ar,
      contractYears: 0
    });
  });

  // 3. Extra Featured Market Pool (Transfer Listed / Loan Listed / Market Stars)
  extraMarketPlayers.forEach(p => {
    const variants = getPlayerNameVariants(p.name);
    if (seenIds.has(p.id) || variants.some(v => seenNames.has(v))) return;
    seenIds.add(p.id);
    variants.forEach(v => seenNames.add(v));
    const h = stableHash(p.id);
    const role = inferDefaultRole(p.position, h);
    const contractYears = p.age >= 31 ? 1 : 2 + (h % 3);
    const transferStatus: Exclude<TransferSearchStatus, 'any'> =
      p.age <= 22 && p.overall <= 81
        ? 'loan_listed'
        : contractYears === 1
        ? 'contract_expiring'
        : 'transfer_listed';

    entries.push({
      player: {
        ...p,
        clubId: 'intl_market',
        clubName: 'International Club',
        clubNameAr: 'نادي دولي',
        leagueId: 'league_world',
        contractYears,
        roleLabel: role.en,
        roleLabelAr: role.ar
      },
      clubId: 'intl_market',
      clubName: 'International Club',
      clubNameAr: 'نادي دولي',
      leagueId: 'league_world',
      leagueNameEn: 'World Market',
      leagueNameAr: 'السوق العالمي',
      leagueCountry: p.nationality,
      leagueCountryAr: p.nationality,
      transferStatus,
      roleEn: role.en,
      roleAr: role.ar,
      contractYears
    });
  });

  return entries;
}

export function evaluateOutgoingOffer(
  offer: OutgoingTransferOffer,
  difficulty: DifficultyLevel
): {
  status: 'approved' | 'rejected';
  headlineAr: string;
  headlineEn: string;
} {
  const diff = getDifficultyProfile(difficulty);
  const p = offer.player;

  // Case 1: Free Agent Approach (€0M transfer fee, evaluates salary + signing bonus)
  if (offer.kind === 'free_agent' || p.isFreeAgent) {
    const minWage = Math.round(p.wage * (difficulty === 'legend' ? 1.02 : difficulty === 'hard' ? 0.96 : 0.88));
    const minBonus = p.overall >= 81 ? 1.0 : p.overall >= 76 ? 0.5 : 0;
    const offeredBonus = offer.signingBonus || 0;

    if (offer.offeredWage >= minWage && offeredBonus >= minBonus) {
      return {
        status: 'approved',
        headlineAr: `وافق وكيل ${p.nameAr} على الدخول في المفاوضات النهائية لتوقيع العقد المجاني!`,
        headlineEn: `${p.name}'s agent accepted your approach — ready to negotiate final contract terms!`
      };
    }

    return {
      status: 'rejected',
      headlineAr: `رفض وكيل ${p.nameAr} العرض المبدئي؛ يطلب راتباً لا يقل عن €${minWage}K أسبوعياً ومكافأة توقيع €${minBonus}M.`,
      headlineEn: `${p.name}'s agent declined the approach — expects at least €${minWage}K/wk wage and €${minBonus}M bonus.`
    };
  }

  // Case 2: Loan Approach
  if (offer.kind === 'loan') {
    const isUntouchableStar = p.overall >= 85 && p.age >= 23 && !p.loanListed;
    const minWageShare = difficulty === 'legend' ? 75 : difficulty === 'hard' ? 65 : 50;
    const wageShare = offer.wageSharePct ?? 75;
    const minLoanFee = p.loanListed ? 0 : Math.max(0.5, Number((p.value * 0.06).toFixed(1)));

    if (isUntouchableStar && offer.initialFee < p.value * 0.2) {
      return {
        status: 'rejected',
        headlineAr: `رفض ${offer.targetClubNameAr} إعارة ${p.nameAr}؛ اللاعب ركيزة أساسية ولا يُعار إلا برسوم إعارة قوية.`,
        headlineEn: `${offer.targetClubName} rejected the loan bid; ${p.name} is a key starter unless loan fee is higher.`
      };
    }

    if (wageShare < minWageShare || offer.initialFee < minLoanFee) {
      return {
        status: 'rejected',
        headlineAr: `رفض ${offer.targetClubNameAr} طلب الإعارة لضعف المقابل (يُطلب ${minWageShare}% من الراتب ورسوم €${minLoanFee}M).`,
        headlineEn: `${offer.targetClubName} declined loan request — demands ${minWageShare}%+ wage coverage and €${minLoanFee}M fee.`
      };
    }

    return {
      status: 'approved',
      headlineAr: `وافق ${offer.targetClubNameAr} مبدئياً على إعارة ${p.nameAr}! ادخل غرفة المفاوضات لحسم الشروط.`,
      headlineEn: `${offer.targetClubName} approved loan talks for ${p.name}! Enter Negotiation Room to finalize.`
    };
  }

  // Case 3: Permanent Buy Approach (Listed players are easier to open talks for; key players demand serious bids)
  const listedDiscount = p.transferListed ? 0.78 : p.overall >= 85 ? 0.96 : 0.88;
  const askingFloor = Number((p.value * diff.askingPriceMultiplier * listedDiscount).toFixed(1));
  if (offer.initialFee >= askingFloor) {
    return {
      status: 'approved',
      headlineAr: `قبل ${offer.targetClubNameAr} مبدئياً عرضك (€${offer.initialFee}M) لـ ${p.nameAr} وفتح باب التفاوض الرسمي!`,
      headlineEn: `${offer.targetClubName} accepted your €${offer.initialFee}M approach for ${p.name} — ready to negotiate!`
    };
  }

  return {
    status: 'rejected',
    headlineAr: `رفض ${offer.targetClubNameAr} العرض الأولي (€${offer.initialFee}M) لـ ${p.nameAr} — يطلبون عرضاً يقارب €${askingFloor}M لبدء المفاوضات.`,
    headlineEn: `${offer.targetClubName} rejected the €${offer.initialFee}M initial bid — wants around €${askingFloor}M to open talks.`
  };
}

function positionNeedGroup(pos: Position): 'GK' | 'DEF' | 'MID' | 'ATT' {
  if (pos === 'GK') return 'GK';
  if (pos === 'CB' || pos === 'LB' || pos === 'RB') return 'DEF';
  if (pos === 'DMF' || pos === 'CMF' || pos === 'AMF' || pos === 'LMF' || pos === 'RMF') return 'MID';
  return 'ATT';
}

export function generateIncomingOffersForClub(
  userTeam: Team,
  allTeamsPool: Team[],
  currentWeek: number,
  difficulty: DifficultyLevel,
  existingOffers: IncomingTransferOffer[],
  forceForListedOnly: boolean = false
): IncomingTransferOffer[] {
  const activePending = existingOffers.filter(
    o =>
      o.status === 'pending' &&
      o.expiresWeek >= currentWeek &&
      userTeam.players.some(p => p.id === o.playerId)
  );
  const existingClubOfferKeys = new Set(
    activePending.map(o => `${o.playerId}_${o.kind}_${o.biddingClubId}`)
  );
  const perPlayerKindCount = new Map<string, number>();
  activePending.forEach(o => {
    const k = `${o.playerId}_${o.kind}`;
    perPlayerKindCount.set(k, (perPlayerKindCount.get(k) || 0) + 1);
  });

  // Find listed players first, then high-demand unlisted squad members if none listed
  const transferListed = userTeam.players.filter(p => p.transferListed && !p.loanInfo);
  const loanListed = userTeam.players.filter(p => p.loanListed && !p.loanInfo);

  const candidates: { player: Player; kind: 'buy' | 'loan'; priority: number }[] = [];
  transferListed.forEach(p => candidates.push({ player: p, kind: 'buy', priority: 3 }));
  loanListed.forEach(p => candidates.push({ player: p, kind: 'loan', priority: 3 }));

  if (!forceForListedOnly && candidates.length === 0 && userTeam.players.length > 13) {
    const hotStars = userTeam.players
      .filter(p => !p.loanInfo && (p.overall >= 80 || p.age <= 22))
      .slice(0, 2);
    hotStars.forEach(p => {
      candidates.push({
        player: p,
        kind: p.age <= 21 ? 'loan' : 'buy',
        priority: 1
      });
    });
  }

  const otherClubs = allTeamsPool.filter(t => t.id !== userTeam.id && t.players.length > 0);
  if (otherClubs.length === 0 || candidates.length === 0) {
    return activePending;
  }

  const diffProfile = getDifficultyProfile(difficulty);
  const newOffers: IncomingTransferOffer[] = [];

  for (const cand of candidates) {
    if (activePending.length + newOffers.length >= 8) break;
    const pairKey = `${cand.player.id}_${cand.kind}`;
    const alreadyCount = perPlayerKindCount.get(pairKey) || 0;
    const targetOffersForCandidate = cand.priority >= 3 ? 2 : 1;
    if (alreadyCount >= targetOffersForCandidate) continue;

    const group = positionNeedGroup(cand.player.position);

    // Score & rank clubs by genuine positional need (lowest depth or lowest OVR at position)
    const scoredClubs = otherClubs
      .map(club => {
        const samePosPlayers = club.players.filter(cp => cp.position === cand.player.position);
        const bestAtPos = samePosPlayers.reduce((acc, cp) => Math.max(acc, cp.overall), 65);
        const sameGroupCount = club.players.filter(
          cp => positionNeedGroup(cp.position) === group
        ).length;
        const ovrGap = cand.player.overall - bestAtPos;
        const fitsNeed = ovrGap >= -3 || sameGroupCount <= 4 || samePosPlayers.length <= 1;
        const fitsTier =
          cand.kind === 'loan'
            ? club.rating <= cand.player.overall + 9
            : club.transferBudget >= cand.player.value * 0.45 || club.rating >= 74;
        const needScore =
          (ovrGap > 0 ? ovrGap * 3 : 0) +
          (samePosPlayers.length === 0 ? 12 : samePosPlayers.length === 1 ? 6 : 0) +
          (sameGroupCount <= 3 ? 5 : 0);
        return { club, bestAtPos, samePosCount: samePosPlayers.length, fitsNeed, fitsTier, needScore };
      })
      .filter(
        item =>
          item.fitsNeed &&
          item.fitsTier &&
          !existingClubOfferKeys.has(`${cand.player.id}_${cand.kind}_${item.club.id}`)
      )
      .sort((a, b) => b.needScore - a.needScore || Math.random() - 0.5);

    const slotsLeft = Math.min(
      targetOffersForCandidate - alreadyCount,
      8 - (activePending.length + newOffers.length)
    );
    const buyers = scoredClubs.slice(0, Math.max(1, slotsLeft));

    buyers.forEach(({ club: buyer, bestAtPos, samePosCount }, idx) => {
      const clubOfferKey = `${cand.player.id}_${cand.kind}_${buyer.id}`;
      if (existingClubOfferKeys.has(clubOfferKey)) return;
      existingClubOfferKeys.add(clubOfferKey);

      const bidVariance =
        (difficulty === 'legend'
          ? 0.84 + Math.random() * 0.14
          : difficulty === 'hard'
          ? 0.88 + Math.random() * 0.16
          : 0.94 + Math.random() * 0.18) +
        (idx === 1 ? 0.04 : 0);

      const needDetailAr =
        samePosCount <= 1
          ? `يعاني من نقص عددي في مركز (${cand.player.position}) ويحتاجه فوراً`
          : `أفضل لاعب لديهم في مركز (${cand.player.position}) تقييمه ${bestAtPos} — يريدون تطويراً أساسياً`;
      const needDetailEn =
        samePosCount <= 1
          ? `Short on ${cand.player.position} depth and urgently needs reinforcement`
          : `Best current ${cand.player.position} is ${bestAtPos} OVR — seeking an immediate upgrade`;

      if (cand.kind === 'buy') {
        const offeredFee = Math.max(
          1,
          Number((cand.player.value * bidVariance * (diffProfile.prizeWin >= 1.5 ? 1 : 0.96)).toFixed(1))
        );
        newOffers.push({
          id: `inc_buy_${cand.player.id}_${buyer.id}_${Date.now()}_${idx}_${Math.floor(Math.random() * 999)}`,
          kind: 'buy',
          playerId: cand.player.id,
          playerName: cand.player.name,
          playerNameAr: cand.player.nameAr,
          playerPos: cand.player.position,
          playerOverall: cand.player.overall,
          biddingClubId: buyer.id,
          biddingClubName: buyer.name,
          biddingClubNameAr: buyer.nameAr,
          biddingClubBadge: buyer.badge,
          biddingClubRating: buyer.rating,
          offeredFee,
          needReasonAr: needDetailAr,
          needReasonEn: needDetailEn,
          receivedWeek: currentWeek,
          expiresWeek: currentWeek + 3,
          status: 'pending'
        });
      } else {
        const durationMonths: 6 | 12 = Math.random() < 0.45 ? 6 : 12;
        const wageSharePct = difficulty === 'legend' ? 70 : difficulty === 'hard' ? 80 : 100;
        const loanFee = Math.max(
          0.5,
          Number((cand.player.value * (durationMonths === 12 ? 0.16 : 0.09)).toFixed(1))
        );
        const includeBuyOpt = Math.random() < 0.65;
        const buyOptionFee = includeBuyOpt
          ? Math.max(2, Number((cand.player.value * 1.08).toFixed(1)))
          : undefined;

        newOffers.push({
          id: `inc_loan_${cand.player.id}_${buyer.id}_${Date.now()}_${idx}_${Math.floor(Math.random() * 999)}`,
          kind: 'loan',
          playerId: cand.player.id,
          playerName: cand.player.name,
          playerNameAr: cand.player.nameAr,
          playerPos: cand.player.position,
          playerOverall: cand.player.overall,
          biddingClubId: buyer.id,
          biddingClubName: buyer.name,
          biddingClubNameAr: buyer.nameAr,
          biddingClubBadge: buyer.badge,
          biddingClubRating: buyer.rating,
          offeredFee: loanFee,
          loanDurationMonths: durationMonths,
          wageSharePct,
          buyOptionFee,
          needReasonAr: `${needDetailAr} — ويعرض تغطية ${wageSharePct}% من الراتب`,
          needReasonEn: `${needDetailEn} — offers ${wageSharePct}% wage coverage`,
          receivedWeek: currentWeek,
          expiresWeek: currentWeek + 3,
          status: 'pending'
        });
      }
    });
  }

  return [...newOffers, ...activePending];
}
