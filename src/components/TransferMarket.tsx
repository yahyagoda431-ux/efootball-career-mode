import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  DifficultyLevel,
  IncomingTransferOffer,
  LoanInfo,
  OfferKind,
  OutgoingTransferOffer,
  Player,
  Position,
  Team,
  TransferSearchStatus
} from '../types/game';
import { FREE_AGENTS_POOL } from '../data/freeAgents';
import { ALL_LEAGUES_META, ALL_MASTER_TEAMS } from '../data/leagueRules';
import {
  buildSearchableWorldPlayers,
  getPlayerNameVariants,
  getTransferWindowStatus,
  normalizePlayerName,
  ROLE_OPTIONS,
  SearchablePlayerEntry,
  TransferWindowStatus
} from '../utils/transferEngine';
import { soundService } from '../services/sound';
import { PlayerAvatar } from './PlayerAvatar';
import { CrestBadge } from './CrestBadge';
import { TransferNegotiationModal } from './TransferNegotiationModal';
import {
  loadCsvDatabase,
  csvRecordToPlayer,
  getCsvRecordTransferMeta,
  CsvPlayerName
} from '../services/csvDatabase';
import {
  Search,
  UserPlus,
  Sparkles,
  Compass,
  Flame,
  AlertCircle,
  Award,
  ArrowLeftRight,
  Flag,
  Trophy,
  Shield,
  SlidersHorizontal,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  Tag,
  Repeat,
  Handshake,
  Lock,
  Unlock,
  Calendar,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface ScoutedGem {
  player: Player;
  potential: number;
  riskLevel: 'low' | 'medium' | 'high';
  scoutNoteAr: string;
  scoutNoteEn: string;
  scoutTier: 'national' | 'continental' | 'elite';
  discountedFee: number;
}

interface Props {
  userTeam: Team;
  allTeamsPool?: Team[];
  availableMarketPlayers: Player[];
  outgoingOffers: OutgoingTransferOffer[];
  incomingOffers: IncomingTransferOffer[];
  outgoingLoanedPlayers: Player[];
  difficulty?: DifficultyLevel;
  onSubmitOutgoingOffer: (offer: Omit<OutgoingTransferOffer, 'id' | 'status' | 'submittedWeek'>) => void;
  onCheckOutgoingResponses: () => void;
  onDismissOutgoingOffer: (offerId: string) => void;
  onCompleteApprovedOffer: (
    offerId: string,
    player: Player,
    paidNowFee: number,
    wage: number,
    exchangePlayerId?: string,
    loanInfo?: LoanInfo
  ) => void;
  onTogglePlayerListing: (playerId: string, listType: 'transfer' | 'loan') => void;
  onRequestClubInterest: () => void;
  onAcceptIncomingOffer: (offerId: string, finalFee?: number, finalWageShare?: number) => void;
  onRejectIncomingOffer: (offerId: string) => void;
  onActivateLoanBuyOption: (playerId: string) => void;
  onRecallLoanedPlayer: (playerId: string) => void;
  onSpendScoutBudget?: (cost: number) => void;
  transferWindow?: TransferWindowStatus;
  language: 'ar' | 'en';
}

const SCOUTING_TIERS = [
  {
    id: 'national' as const,
    titleAr: 'كشاف المواهب الصاعدة المحلي',
    titleEn: 'National Talent Scout',
    cost: 2,
    risk: 'low' as const,
    riskLabelAr: 'مخاطرة منخفضة (مضمون)',
    riskLabelEn: 'Low Risk (Guaranteed)',
    descAr: 'يبحث في دوريات الفئات السنية عن لاعبين واعدين رخيصين جاهزين للتطور في المباريات.',
    descEn: 'Scouts domestic academies for dependable young talents ready for match progression.',
    potentialRange: '78 - 85',
    color: '#10b981'
  },
  {
    id: 'continental' as const,
    titleAr: 'الكشاف القاري المتقدم',
    titleEn: 'Continental Scout Mission',
    cost: 5,
    risk: 'medium' as const,
    riskLabelAr: 'مخاطرة متوسطة / مكافأة عالية',
    riskLabelEn: 'Medium Risk / High Reward',
    descAr: 'جولة استكشافية واسعة بأوروبا وأمريكا اللاتينية لكشف جواهر غير مكتشفة بمهارات مميزة.',
    descEn: 'Expedition across South America and Europe to uncover underrated wunderkinds.',
    potentialRange: '86 - 90',
    color: '#00f0ff'
  },
  {
    id: 'elite' as const,
    titleAr: 'شبكة الكشافين العالمية الذهبية',
    titleEn: 'Global Elite Scouting Network',
    cost: 10,
    risk: 'high' as const,
    riskLabelAr: 'مقامرة كبرى / جائزة أسطورية!',
    riskLabelEn: 'High Stakes / Jackpot Reward!',
    descAr: 'استثمار جريء للبحث عن موهبة جيلية خارقة (Potential 92+) بسعر كشاف مخفض.',
    descEn: 'High-stakes hunt for a generational prodigy at discounted scout rates.',
    potentialRange: '91 - 96+',
    color: '#d4ff00'
  }
];

const GEM_NAMES = [
  { name: 'Lucas Bento', nameAr: 'لوكاس بينتو', nat: 'Brazil', flag: '🇧🇷', pos: 'CF' as const },
  { name: 'Enzo Valenzuela', nameAr: 'إنزو فالينزويلا', nat: 'Argentina', flag: '🇦🇷', pos: 'AMF' as const },
  { name: 'Yassine Belkheir', nameAr: 'ياسين بوالخير', nat: 'Morocco', flag: '🇲🇦', pos: 'RWF' as const },
  { name: 'Matteo Bellini', nameAr: 'ماتيو بيلليني', nat: 'Italy', flag: '🇮🇹', pos: 'CMF' as const },
  { name: 'Abdulaziz Al-Ghamdi', nameAr: 'عبدالعزيز الغامدي', nat: 'Saudi Arabia', flag: '🇸🇦', pos: 'LWF' as const },
  { name: 'Florian Weber', nameAr: 'فلوريان فيبر', nat: 'Germany', flag: '🇩🇪', pos: 'CB' as const },
  { name: 'Kouassi Traore', nameAr: 'كواسي تراوري', nat: 'Ivory Coast', flag: '🇨🇮', pos: 'DMF' as const },
  { name: 'Hiroshi Tanaka', nameAr: 'هيروشي تاناكا', nat: 'Japan', flag: '🇯🇵', pos: 'SS' as const }
];

const POSITION_SECTOR_OPTIONS: {
  id: 'ANY' | 'ATT' | 'MID' | 'DEF' | 'GK';
  labelAr: string;
  labelEn: string;
  subAr: string;
  subEn: string;
  positions: Position[];
  accent: string;
}[] = [
  {
    id: 'ANY',
    labelAr: 'الكل',
    labelEn: 'Any',
    subAr: 'كل المراكز',
    subEn: 'All Positions',
    positions: [],
    accent: 'text-slate-200'
  },
  {
    id: 'ATT',
    labelAr: 'لاعب هجومي',
    labelEn: 'Forward',
    subAr: 'CF · SS · LWF · RWF',
    subEn: 'CF · SS · LWF · RWF',
    positions: ['CF', 'SS', 'LWF', 'RWF'],
    accent: 'text-rose-400'
  },
  {
    id: 'MID',
    labelAr: 'لاعب وسطي',
    labelEn: 'Midfielder',
    subAr: 'AMF · CMF · DMF · LMF · RMF',
    subEn: 'AMF · CMF · DMF · LMF · RMF',
    positions: ['AMF', 'CMF', 'DMF', 'LMF', 'RMF'],
    accent: 'text-emerald-400'
  },
  {
    id: 'DEF',
    labelAr: 'لاعب دفاعي',
    labelEn: 'Defender',
    subAr: 'CB · LB · RB',
    subEn: 'CB · LB · RB',
    positions: ['CB', 'LB', 'RB'],
    accent: 'text-sky-400'
  },
  {
    id: 'GK',
    labelAr: 'حارس مرمى',
    labelEn: 'Goalkeeper',
    subAr: 'GK',
    subEn: 'GK',
    positions: ['GK'],
    accent: 'text-amber-300'
  }
];

function matchesPositionFilter(pos: Position, filterValue: string): boolean {
  if (filterValue === 'ANY') return true;
  const sector = POSITION_SECTOR_OPTIONS.find(s => s.id === filterValue);
  if (sector && sector.positions.length > 0) {
    return sector.positions.includes(pos);
  }
  return pos === filterValue;
}

type FilterTileKey =
  | 'name'
  | 'position'
  | 'nationality'
  | 'status'
  | 'age'
  | 'country'
  | 'league'
  | 'team';

export const TransferMarket: React.FC<Props> = ({
  userTeam,
  allTeamsPool = ALL_MASTER_TEAMS,
  availableMarketPlayers,
  outgoingOffers,
  incomingOffers,
  outgoingLoanedPlayers,
  difficulty = 'hard',
  onSubmitOutgoingOffer,
  onCheckOutgoingResponses,
  onDismissOutgoingOffer,
  onCompleteApprovedOffer,
  onTogglePlayerListing,
  onRequestClubInterest,
  onAcceptIncomingOffer,
  onRejectIncomingOffer,
  onActivateLoanBuyOption,
  onRecallLoanedPlayer,
  onSpendScoutBudget,
  transferWindow,
  language
}) => {
  const activeWindow = transferWindow ?? getTransferWindowStatus(1, 14);
  const isMarketOpen = activeWindow.isOpen;
  const [activeTab, setActiveTab] = useState<'search' | 'outgoing' | 'my_club' | 'scout'>('search');

  // EA FC 26 Search Filters & Results View State
  const [searchView, setSearchView] = useState<'filters' | 'results'>('filters');
  const [focusedTile, setFocusedTile] = useState<FilterTileKey>('position');
  const cardSwipeRef = useRef<{ x: number; y: number } | null>(null);
  const [filterName, setFilterName] = useState<string>('');
  const [filterPosition, setFilterPosition] = useState<string>('ANY');
  const [filterRole, setFilterRole] = useState<string>('ANY');
  const [filterNationality, setFilterNationality] = useState<string>('ANY');
  const [filterStatus, setFilterStatus] = useState<TransferSearchStatus>('any');
  const [filterAgeMin, setFilterAgeMin] = useState<number>(16);
  const [filterAgeMax, setFilterAgeMax] = useState<number>(50);
  const [filterCountry, setFilterCountry] = useState<string>('ANY');
  const [filterLeagueId, setFilterLeagueId] = useState<string>('ANY');
  const [filterTeamId, setFilterTeamId] = useState<string>('ANY');

  // Full global CSV player database (27,500+ players) + progressive pagination
  const [csvPlayerNames, setCsvPlayerNames] = useState<CsvPlayerName[]>([]);
  const [visibleResultsLimit, setVisibleResultsLimit] = useState<number>(48);

  // Initial Outgoing Offer Composer Modal State (Offer First, Negotiate After Approval)
  const [composerTarget, setComposerTarget] = useState<{
    entry: SearchablePlayerEntry;
    kind: OfferKind;
  } | null>(null);
  const [draftFee, setDraftFee] = useState<number>(10);
  const [draftWage, setDraftWage] = useState<number>(60);
  const [draftSigningBonus, setDraftSigningBonus] = useState<number>(0.5);
  const [draftContractYears, setDraftContractYears] = useState<number>(3);
  const [draftLoanMonths, setDraftLoanMonths] = useState<6 | 12>(12);
  const [draftWageShare, setDraftWageShare] = useState<number>(75);
  const [draftIncludeBuyOption, setDraftIncludeBuyOption] = useState<boolean>(true);
  const [draftBuyOption, setDraftBuyOption] = useState<number | undefined>(undefined);

  // Active Negotiation Room (ONLY opened from Approved Outgoing Offer)
  const [activeApprovedOffer, setActiveApprovedOffer] = useState<OutgoingTransferOffer | null>(null);

  // Incoming Club Offer Multi-Round Counter-Negotiation Modal
  const [counteringIncoming, setCounteringIncoming] = useState<IncomingTransferOffer | null>(null);
  const [counterFeeDraft, setCounterFeeDraft] = useState<number>(10);
  const [counterWageDraft, setCounterWageDraft] = useState<number>(80);
  const [counterRound, setCounterRound] = useState<number>(0);
  const [counterClubProposal, setCounterClubProposal] = useState<number | null>(null);
  const [counterFeedback, setCounterFeedback] = useState<string | null>(null);
  const [counterWalked, setCounterWalked] = useState<boolean>(false);

  // Scouting State
  const [isScouting, setIsScouting] = useState(false);
  const [scoutedGems, setScoutedGems] = useState<ScoutedGem[]>([]);
  const [scoutMessage, setScoutMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isMarketOpen) {
      setComposerTarget(null);
      setActiveApprovedOffer(null);
      setCounteringIncoming(null);
    }
  }, [isMarketOpen]);

  useEffect(() => {
    let mounted = true;
    loadCsvDatabase()
      .then(db => {
        if (!mounted) return;
        setCsvPlayerNames(db.playerNames);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleResultsLimit(48);
  }, [
    filterName,
    filterPosition,
    filterRole,
    filterNationality,
    filterStatus,
    filterAgeMin,
    filterAgeMax,
    filterCountry,
    filterLeagueId,
    filterTeamId
  ]);

  const userSquadIds = useMemo(() => {
    const ids = new Set(userTeam.players.map(p => p.id));
    outgoingLoanedPlayers.forEach(lp => ids.add(lp.id));
    return ids;
  }, [userTeam.players, outgoingLoanedPlayers]);

  const userSquadNames = useMemo(() => {
    const names = new Set<string>();
    userTeam.players.forEach(p => names.add(normalizePlayerName(p.name)));
    outgoingLoanedPlayers.forEach(lp => names.add(normalizePlayerName(lp.name)));
    return names;
  }, [userTeam.players, outgoingLoanedPlayers]);

  const toCsvSearchEntry = (record: CsvPlayerName): SearchablePlayerEntry => {
    const player = csvRecordToPlayer(record);
    const meta = getCsvRecordTransferMeta(record);
    const isFree = meta.transferStatus === 'free_agent';
    return {
      player: {
        ...player,
        isFreeAgent: isFree,
        clubId: isFree ? 'free_agent' : 'csv_global',
        clubName: isFree ? 'Free Agent' : 'World Scouting DB',
        clubNameAr: isFree ? 'لاعب حر' : 'قاعدة الكشاف العالمي',
        leagueId: isFree ? 'free_agents' : 'league_world',
        contractYears: meta.contractYears
      },
      clubId: isFree ? 'free_agent' : 'csv_global',
      clubName: isFree ? 'Free Agent' : 'World Scouting DB',
      clubNameAr: isFree ? 'لاعب حر' : 'قاعدة الكشاف العالمي',
      leagueId: isFree ? 'free_agents' : 'league_world',
      leagueNameEn: isFree ? 'Free Agents' : 'World Database',
      leagueNameAr: isFree ? 'لاعبون أحرار' : 'الكشاف العالمي',
      leagueCountry: player.nationality,
      leagueCountryAr: player.nationality,
      transferStatus: meta.transferStatus,
      roleEn: meta.roleEn,
      roleAr: meta.roleAr,
      contractYears: meta.contractYears
    };
  };

  // Baseline 1,500 CSV players always ready for instant browsing across every filter
  const baseCsvEntries = useMemo(() => {
    if (csvPlayerNames.length === 0) return [];
    return csvPlayerNames.slice(0, 1500).map(toCsvSearchEntry);
  }, [csvPlayerNames]);

  // Deep scan across the entire 27,500+ CSV database whenever name/filters narrow down
  const deepCsvMatches = useMemo(() => {
    if (csvPlayerNames.length <= 1500) return [];
    const q = filterName.trim().toLowerCase();
    const hasSpecificFilter =
      Boolean(q) ||
      filterPosition !== 'ANY' ||
      filterRole !== 'ANY' ||
      filterNationality !== 'ANY' ||
      filterAgeMin > 16 ||
      filterAgeMax < 50;

    if (!hasSpecificFilter && filterStatus === 'any') return [];

    const matches: SearchablePlayerEntry[] = [];
    const maxExtra = q ? 300 : 250;
    for (let i = 1500; i < csvPlayerNames.length && matches.length < maxExtra; i++) {
      const rec = csvPlayerNames[i];
      if (q && !rec.displayName.toLowerCase().includes(q)) continue;
      const entry = toCsvSearchEntry(rec);
      const p = entry.player;
      if (!matchesPositionFilter(p.position, filterPosition)) continue;
      if (filterRole !== 'ANY' && entry.roleEn !== filterRole) continue;
      if (filterNationality !== 'ANY' && p.nationality !== filterNationality) continue;
      if (filterStatus !== 'any' && entry.transferStatus !== filterStatus) continue;
      if (p.age < filterAgeMin || p.age > filterAgeMax) continue;
      matches.push(entry);
    }
    return matches;
  }, [
    csvPlayerNames,
    filterName,
    filterPosition,
    filterRole,
    filterNationality,
    filterStatus,
    filterAgeMin,
    filterAgeMax
  ]);

  // Unified World + Free Agents + Market Index (Curated + Clubs + 27,500+ CSV World DB)
  const worldEntries = useMemo(() => {
    const base = buildSearchableWorldPlayers(
      allTeamsPool,
      userTeam.id,
      userSquadIds,
      availableMarketPlayers,
      FREE_AGENTS_POOL,
      userSquadNames
    );
    if (baseCsvEntries.length === 0 && deepCsvMatches.length === 0) return base;

    const seenIds = new Set(base.map(e => e.player.id));
    const seenNameVariants = new Set<string>();

    const registerNameVariants = (name: string) => {
      getPlayerNameVariants(name).forEach(v => seenNameVariants.add(v));
    };

    userTeam.players.forEach(p => registerNameVariants(p.name));
    outgoingLoanedPlayers.forEach(lp => registerNameVariants(lp.name));
    base.forEach(e => registerNameVariants(e.player.name));

    const extras: SearchablePlayerEntry[] = [];
    for (const entry of [...baseCsvEntries, ...deepCsvMatches]) {
      if (seenIds.has(entry.player.id) || userSquadIds.has(entry.player.id)) continue;
      const variants = getPlayerNameVariants(entry.player.name);
      if (variants.some(v => seenNameVariants.has(v))) continue;
      seenIds.add(entry.player.id);
      variants.forEach(v => seenNameVariants.add(v));
      extras.push(entry);
    }
    return [...base, ...extras];
  }, [
    allTeamsPool,
    userTeam.id,
    userTeam.players,
    outgoingLoanedPlayers,
    userSquadIds,
    userSquadNames,
    availableMarketPlayers,
    baseCsvEntries,
    deepCsvMatches
  ]);

  const availableNationalities = useMemo(() => {
    const map = new Map<string, string>();
    worldEntries.forEach(e => {
      if (!map.has(e.player.nationality)) {
        map.set(e.player.nationality, e.player.flag);
      }
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [worldEntries]);

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    ALL_LEAGUES_META.forEach(l => set.add(l.country));
    return Array.from(set).sort();
  }, []);

  const filteredLeagues = useMemo(() => {
    if (filterCountry === 'ANY') return ALL_LEAGUES_META;
    return ALL_LEAGUES_META.filter(l => l.country === filterCountry);
  }, [filterCountry]);

  const filteredTeamsForLeague = useMemo(() => {
    if (filterLeagueId !== 'ANY') {
      return allTeamsPool
        .filter(t => t.leagueId === filterLeagueId && t.id !== userTeam.id)
        .sort((a, b) => b.rating - a.rating);
    }
    if (filterCountry !== 'ANY') {
      const leagueIds = new Set(filteredLeagues.map(l => l.id));
      return allTeamsPool
        .filter(t => t.leagueId && leagueIds.has(t.leagueId) && t.id !== userTeam.id)
        .sort((a, b) => b.rating - a.rating);
    }
    return allTeamsPool
      .filter(t => t.id !== userTeam.id)
      .sort((a, b) => b.rating - a.rating);
  }, [allTeamsPool, filterLeagueId, filterCountry, filteredLeagues, userTeam.id]);

  // Apply all 8 EA FC 26 search filters
  const filteredResults = useMemo(() => {
    const q = filterName.trim().toLowerCase();
    return worldEntries
      .filter(entry => {
        const p = entry.player;
        if (q && !p.name.toLowerCase().includes(q) && !p.nameAr.includes(filterName.trim())) {
          return false;
        }
        if (!matchesPositionFilter(p.position, filterPosition)) {
          return false;
        }
        if (filterRole !== 'ANY' && entry.roleEn !== filterRole) {
          return false;
        }
        if (filterNationality !== 'ANY' && p.nationality !== filterNationality) {
          return false;
        }
        if (filterStatus !== 'any' && entry.transferStatus !== filterStatus) {
          return false;
        }
        if (p.age < filterAgeMin || p.age > filterAgeMax) {
          return false;
        }
        if (filterStatus !== 'free_agent') {
          if (filterCountry !== 'ANY' && entry.leagueCountry !== filterCountry) {
            return false;
          }
          if (filterLeagueId !== 'ANY' && entry.leagueId !== filterLeagueId) {
            return false;
          }
          if (filterTeamId !== 'ANY' && entry.clubId !== filterTeamId) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.player.overall - a.player.overall);
  }, [
    worldEntries,
    filterName,
    filterPosition,
    filterRole,
    filterNationality,
    filterStatus,
    filterAgeMin,
    filterAgeMax,
    filterCountry,
    filterLeagueId,
    filterTeamId
  ]);

  const resetFilters = () => {
    soundService.playClick();
    setFilterName('');
    setFilterPosition('ANY');
    setFilterRole('ANY');
    setFilterNationality('ANY');
    setFilterStatus('any');
    setFilterAgeMin(16);
    setFilterAgeMax(50);
    setFilterCountry('ANY');
    setFilterLeagueId('ANY');
    setFilterTeamId('ANY');
  };

  const openOfferComposer = (entry: SearchablePlayerEntry, kind: OfferKind) => {
    if (!isMarketOpen) return;
    soundService.playClick();
    const p = entry.player;
    setComposerTarget({ entry, kind });
    setDraftWage(p.wage);
    if (kind === 'free_agent') {
      setDraftFee(0);
      setDraftSigningBonus(p.overall >= 81 ? 1.0 : p.overall >= 76 ? 0.5 : 0);
      setDraftContractYears(3);
    } else if (kind === 'loan') {
      setDraftLoanMonths(12);
      setDraftWageShare(75);
      setDraftFee(Math.max(0.5, Number((p.value * 0.1).toFixed(1))));
      setDraftIncludeBuyOption(true);
      setDraftBuyOption(Math.max(2, Number((p.value * 1.1).toFixed(1))));
    } else {
      const ratio = entry.transferStatus === 'transfer_listed' ? 0.85 : 0.92;
      setDraftFee(Math.max(1, Number((p.value * ratio).toFixed(1))));
    }
  };

  const handleConfirmSubmitOffer = () => {
    if (!composerTarget || !isMarketOpen) return;
    const { entry, kind } = composerTarget;
    soundService.playSuccess();
    onSubmitOutgoingOffer({
      kind,
      player: entry.player,
      targetClubId: entry.clubId,
      targetClubName: entry.clubName,
      targetClubNameAr: entry.clubNameAr,
      initialFee: kind === 'free_agent' ? 0 : draftFee,
      offeredWage: draftWage,
      signingBonus: kind === 'free_agent' ? draftSigningBonus : undefined,
      contractYears: kind === 'free_agent' ? draftContractYears : undefined,
      loanDurationMonths: kind === 'loan' ? draftLoanMonths : undefined,
      wageSharePct: kind === 'loan' ? draftWageShare : undefined,
      buyOptionFee: kind === 'loan' && draftIncludeBuyOption ? draftBuyOption : undefined
    });
    if (entry.clubId === 'scout_network') {
      setScoutedGems(prev => prev.filter(g => g.player.id !== entry.player.id));
    }
    setComposerTarget(null);
    setActiveTab('outgoing');
  };

  // Launch Scouting Mission (produces discounted hidden gems that also go through Offer First!)
  const launchScoutingMission = (tier: typeof SCOUTING_TIERS[number]) => {
    if (userTeam.transferBudget < tier.cost) {
      soundService.playKick();
      setScoutMessage(
        language === 'ar'
          ? `ميزانية النادي لا تكفي لتمويل مهمة هذا الكشاف (€${tier.cost}M)!`
          : `Insufficient funds for this scouting mission (€${tier.cost}M)!`
      );
      return;
    }

    soundService.playClick();
    setIsScouting(true);
    setScoutMessage(null);
    if (onSpendScoutBudget) onSpendScoutBudget(tier.cost);

    setTimeout(() => {
      soundService.playSuccess();
      setIsScouting(false);
      const randomSeed = GEM_NAMES[Math.floor(Math.random() * GEM_NAMES.length)];
      let baseOvr = 68;
      let potential = 82;
      let traits = ['موهبة شابة'];
      let noteAr = 'لاعب شاب واعد أظهر لمسات ذكية ويتطور سريعاً بالمشاركة.';
      let noteEn = 'Promising young talent who develops fast with match minutes.';

      if (tier.id === 'national') {
        baseOvr = 65 + Math.floor(Math.random() * 7);
        potential = baseOvr + 12 + Math.floor(Math.random() * 5);
      } else if (tier.id === 'continental') {
        baseOvr = 74 + Math.floor(Math.random() * 7);
        potential = baseOvr + 10 + Math.floor(Math.random() * 5);
        traits = ['انطلاقة مهارية', 'دقة تمرير'];
      } else {
        baseOvr = 81 + Math.floor(Math.random() * 6);
        potential = 91 + Math.floor(Math.random() * 5);
        traits = ['الفتى الذهبي', 'تسديدات قاتلة'];
        noteAr = 'تقرير ذهبي: موهبة جيلية ستقفز بالتقييم مع المباريات!';
        noteEn = 'Gold dossier: Generational prodigy ready to skyrocket with match play!';
      }

      const newPlayer: Player = {
        id: `scouted_gem_${Date.now()}`,
        name: randomSeed.name,
        nameAr: randomSeed.nameAr,
        number: Math.floor(Math.random() * 80) + 11,
        position: randomSeed.pos,
        age: 18 + Math.floor(Math.random() * 4),
        nationality: randomSeed.nat,
        flag: randomSeed.flag,
        overall: baseOvr,
        pace: Math.min(99, baseOvr + 6),
        shooting: Math.min(99, baseOvr + 4),
        passing: Math.min(99, baseOvr + 4),
        dribbling: Math.min(99, baseOvr + 6),
        defending: Math.max(35, baseOvr - 18),
        physical: Math.min(95, baseOvr + 3),
        stamina: 88,
        form: 'excellent',
        value: +(baseOvr * 0.32).toFixed(1),
        wage: Math.max(12, Math.round(baseOvr * 0.75)),
        goals: 0,
        assists: 0,
        yellowCards: 0,
        redCards: 0,
        matchesPlayed: 0,
        morale: 95,
        traits,
        photoSeed: `gem_${Date.now()}`,
        clubId: 'scout_network',
        clubName: 'Partner Academy',
        clubNameAr: 'أكاديمية متعاونة'
      };

      setScoutedGems(prev => [
        {
          player: newPlayer,
          potential,
          riskLevel: tier.risk,
          scoutNoteAr: noteAr,
          scoutNoteEn: noteEn,
          scoutTier: tier.id,
          discountedFee: Math.max(1, +(newPlayer.value * 0.75).toFixed(1))
        },
        ...prev
      ]);
    }, 1400);
  };

  const pendingOutgoingCount = outgoingOffers.filter(o => o.status !== 'rejected').length;
  const approvedOutgoingCount = outgoingOffers.filter(o => o.status === 'approved').length;
  const pendingIncomingCount = incomingOffers.filter(o => o.status === 'pending').length;

  const statusLabel = (s: TransferSearchStatus) => {
    switch (s) {
      case 'free_agent':
        return language === 'ar' ? 'لاعبون أحرار (Free Agents)' : 'Free Agents';
      case 'transfer_listed':
        return language === 'ar' ? 'معروض للبيع' : 'Transfer Listed';
      case 'loan_listed':
        return language === 'ar' ? 'متاح للإعارة' : 'Loan Listed';
      case 'contract_expiring':
        return language === 'ar' ? 'عقد ينتهي قريباً' : 'Expiring Contract';
      default:
        return language === 'ar' ? 'الكل (Any)' : 'Any';
    }
  };

  const selectedLeagueObj = ALL_LEAGUES_META.find(l => l.id === filterLeagueId);
  const selectedTeamObj = allTeamsPool.find(t => t.id === filterTeamId);

  const selectedPositionSector = useMemo(() => {
    const direct = POSITION_SECTOR_OPTIONS.find(s => s.id === filterPosition);
    if (direct) return direct;
    return (
      POSITION_SECTOR_OPTIONS.find(
        s => s.positions.length > 0 && s.positions.includes(filterPosition as Position)
      ) || POSITION_SECTOR_OPTIONS[0]
    );
  }, [filterPosition]);

  const cycleOption = <T,>(items: T[], currentIndex: number, step: 1 | -1): T => {
    const len = items.length;
    if (len === 0) return items[0];
    const safeIdx = currentIndex < 0 ? 0 : currentIndex;
    return items[(safeIdx + step + len) % len];
  };

  const stepPositionSector = (step: 1 | -1) => {
    soundService.playClick();
    const ids = POSITION_SECTOR_OPTIONS.map(s => s.id);
    const curIdx = ids.indexOf(selectedPositionSector.id);
    setFilterPosition(cycleOption(ids, curIdx, step));
  };

  const stepRole = (step: 1 | -1) => {
    soundService.playClick();
    const ids = ROLE_OPTIONS.map(r => r.id);
    const curIdx = ids.indexOf(filterRole);
    setFilterRole(cycleOption(ids, curIdx, step));
  };

  const stepStatus = (step: 1 | -1) => {
    soundService.playClick();
    const statuses: TransferSearchStatus[] = [
      'any',
      'free_agent',
      'transfer_listed',
      'loan_listed',
      'contract_expiring'
    ];
    const next = cycleOption(statuses, statuses.indexOf(filterStatus), step);
    setFilterStatus(next);
    if (next === 'free_agent') {
      setFilterLeagueId('ANY');
      setFilterTeamId('ANY');
    }
  };

  const stepNationality = (step: 1 | -1) => {
    soundService.playClick();
    const list = ['ANY', ...availableNationalities.map(([nat]) => nat)];
    setFilterNationality(cycleOption(list, list.indexOf(filterNationality), step));
  };

  const stepCountry = (step: 1 | -1) => {
    soundService.playClick();
    const list = ['ANY', ...availableCountries];
    const next = cycleOption(list, list.indexOf(filterCountry), step);
    if (next !== 'ANY' && filterStatus === 'free_agent') setFilterStatus('any');
    setFilterCountry(next);
    setFilterLeagueId('ANY');
    setFilterTeamId('ANY');
  };

  const stepLeague = (step: 1 | -1) => {
    soundService.playClick();
    const list = ['ANY', ...filteredLeagues.map(l => l.id)];
    const next = cycleOption(list, list.indexOf(filterLeagueId), step);
    if (next !== 'ANY' && filterStatus === 'free_agent') setFilterStatus('any');
    setFilterLeagueId(next);
    setFilterTeamId('ANY');
  };

  const stepTeam = (step: 1 | -1) => {
    soundService.playClick();
    const list = ['ANY', ...filteredTeamsForLeague.map(t => t.id)];
    const next = cycleOption(list, list.indexOf(filterTeamId), step);
    if (next !== 'ANY' && filterStatus === 'free_agent') setFilterStatus('any');
    setFilterTeamId(next);
  };

  const makeCardSwipeHandlers = (onStep: (step: 1 | -1) => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      cardSwipeRef.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: (e: React.PointerEvent) => {
      const start = cardSwipeRef.current;
      cardSwipeRef.current = null;
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.abs(dx) >= 28 && Math.abs(dx) > Math.abs(dy)) {
        const dir: 1 | -1 = language === 'ar' ? (dx > 0 ? 1 : -1) : dx < 0 ? 1 : -1;
        onStep(dir);
      }
    }
  });

  const handleOpenCounterIncoming = (offer: IncomingTransferOffer) => {
    soundService.playClick();
    setCounteringIncoming(offer);
    setCounterFeeDraft(Number((offer.offeredFee * 1.12).toFixed(1)));
    setCounterWageDraft(Math.min(100, (offer.wageSharePct ?? 75) + 15));
    setCounterRound(0);
    setCounterClubProposal(offer.offeredFee);
    setCounterFeedback(null);
    setCounterWalked(false);
  };

  const handleSubmitCounterIncoming = () => {
    if (!counteringIncoming || counterWalked) return;
    const nextRound = counterRound + 1;
    setCounterRound(nextRound);

    const maxMultiplier =
      difficulty === 'legend' ? 1.15 : difficulty === 'hard' ? 1.22 : 1.3;
    const maxCap = Number((counteringIncoming.offeredFee * maxMultiplier).toFixed(1));

    if (counterFeeDraft <= maxCap) {
      soundService.playSuccess();
      onAcceptIncomingOffer(
        counteringIncoming.id,
        counterFeeDraft,
        counteringIncoming.kind === 'loan' ? counterWageDraft : undefined
      );
      setCounteringIncoming(null);
      return;
    }

    if (nextRound >= 3 || counterFeeDraft > counteringIncoming.offeredFee * 1.48) {
      soundService.playKick();
      setCounterWalked(true);
      setCounterFeedback(
        language === 'ar'
          ? `انسحب نادي ${counteringIncoming.biddingClubNameAr} من المفاوضات لأن مطالبك المالية تفوق ميزانيته. يمكنك التفاوض مع الأندية الأخرى المهتمة.`
          : `${counteringIncoming.biddingClubName} walked away from talks due to high demands. Check other interested clubs.`
      );
      onRejectIncomingOffer(counteringIncoming.id);
      return;
    }

    // Club meets halfway up toward their maxCap
    const steppedOffer = Number(
      Math.min(
        maxCap,
        (counterClubProposal ?? counteringIncoming.offeredFee) +
          (maxCap - (counterClubProposal ?? counteringIncoming.offeredFee)) * 0.55
      ).toFixed(1)
    );
    soundService.playKick();
    setCounterClubProposal(steppedOffer);
    setCounterFeedback(
      language === 'ar'
        ? `عرضنا المضاد: يمكن لنادي ${counteringIncoming.biddingClubNameAr} رفع العرض إلى €${steppedOffer}M فقط. هل تقبل أم تقترح رقماً أقرب؟`
        : `Counter-offer: ${counteringIncoming.biddingClubName} can raise their bid to €${steppedOffer}M. Accept or counter lower?`
    );
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-5 font-['Readex_Pro',sans-serif]">
      {/* Top Navigation & Club Transfer Budget */}
      <div className="bg-[#0b1021] border border-[#1b2640] rounded-2xl p-3.5 md:p-4 flex flex-col lg:flex-row items-center justify-between gap-3 shadow-xl">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setActiveTab('search');
            }}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'search' ? 'bg-[#5eead4] text-black font-extrabold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'بحث عن لاعبين وأحرار' : 'Search Players'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setActiveTab('outgoing');
            }}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'outgoing' ? 'bg-[#d4ff00] text-black font-extrabold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'عروضي والمفاوضات' : 'Sent Offers'}</span>
            {pendingOutgoingCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-black tabular-nums ${
                  approvedOutgoingCount > 0 ? 'bg-emerald-500 text-black' : 'bg-white/15 text-white'
                }`}
              >
                {pendingOutgoingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setActiveTab('my_club');
            }}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'my_club' ? 'bg-[#d4ff00] text-black font-extrabold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'بيع وإعارة لاعبيك' : 'Sell & Loan Squad'}</span>
            {pendingIncomingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-black text-[10px] font-black tabular-nums">
                {pendingIncomingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setActiveTab('scout');
            }}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'scout' ? 'bg-[#00f0ff] text-black font-extrabold' : 'text-cyan-300 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'كشافة المواهب' : 'Scout Gems'}</span>
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="bg-slate-900/90 px-3.5 py-2 rounded-xl border border-slate-800 flex items-center gap-2">
            <span className="text-slate-400">{language === 'ar' ? 'الميزانية:' : 'Budget:'}</span>
            <span className="text-[#d4ff00] font-black text-sm tabular-nums">
              €{userTeam.transferBudget.toFixed(1)}M
            </span>
          </div>
        </div>
      </div>

      {/* Transfer Window Status & Schedule Banner */}
      <div
        className={`rounded-2xl border px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-lg ${
          activeWindow.isDeadlineWeek
            ? 'bg-amber-500/12 border-[#d4ff00]/60'
            : isMarketOpen
              ? 'bg-emerald-500/10 border-emerald-500/40'
              : 'bg-rose-950/35 border-rose-500/40'
        }`}
      >
        <div className="flex items-start md:items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              activeWindow.isDeadlineWeek
                ? 'bg-[#d4ff00] text-black'
                : isMarketOpen
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
            }`}
          >
            {isMarketOpen ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black text-white">
                {isMarketOpen
                  ? activeWindow.windowType === 'summer'
                    ? language === 'ar'
                      ? 'فترة الانتقالات الصيفية مفتوحة الآن'
                      : 'Summer Transfer Window Open'
                    : language === 'ar'
                      ? 'فترة الانتقالات الشتوية مفتوحة الآن'
                      : 'Winter Transfer Window Open'
                  : language === 'ar'
                    ? 'سوق الانتقالات مغلق حالياً'
                    : 'Transfer Window Currently Closed'}
              </span>
              {activeWindow.isDeadlineWeek && (
                <span className="px-2 py-0.5 rounded bg-[#d4ff00] text-black text-[10px] font-black uppercase">
                  {language === 'ar' ? 'الأسبوع الأخير!' : 'Deadline Week!'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300">
              {isMarketOpen
                ? language === 'ar'
                  ? `متبقي ${activeWindow.weeksRemaining} ${
                      activeWindow.weeksRemaining === 1 ? 'جولة' : 'جولات'
                    } حتى إغلاق السوق (الجولات ${activeWindow.windowStartWeek}–${activeWindow.windowEndWeek}).`
                  : `${activeWindow.weeksRemaining} ${
                      activeWindow.weeksRemaining === 1 ? 'round' : 'rounds'
                    } remaining (Weeks ${activeWindow.windowStartWeek}–${activeWindow.windowEndWeek}).`
                : activeWindow.nextWindowType === 'winter' && activeWindow.nextWindowStartWeek
                  ? language === 'ar'
                    ? `تُفتح فترة الانتقالات الشتوية في الجولة ${activeWindow.nextWindowStartWeek} (بعد ${activeWindow.weeksUntilNext} ${
                        activeWindow.weeksUntilNext === 1 ? 'جولة' : 'جولات'
                      }). يمكنك البحث عن أهدافك وعرض لاعبيك مقدماً الآن.`
                    : `Winter window opens on Week ${activeWindow.nextWindowStartWeek} (${activeWindow.weeksUntilNext}w away). You can still scout targets and pre-list players.`
                  : language === 'ar'
                    ? 'أُغلقت الانتقالات الشتوية حتى بداية الموسم الجديد. يمكنك مواصلة الكشف وتجهيز قائمة الراحلين.'
                    : 'Winter window closed until next season. You can keep scouting targets and updating your squad list.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono shrink-0">
          <div
            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 ${
              activeWindow.windowType === 'summer'
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200 font-bold'
                : 'bg-black/35 border-white/10 text-slate-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {language === 'ar'
                ? `الصيفية: ج${activeWindow.summerRange[0]}–${activeWindow.summerRange[1]}`
                : `Summer: W${activeWindow.summerRange[0]}–${activeWindow.summerRange[1]}`}
            </span>
          </div>
          <div
            className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 ${
              activeWindow.windowType === 'winter'
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-200 font-bold'
                : 'bg-black/35 border-white/10 text-slate-400'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {language === 'ar'
                ? `الشتوية: ج${activeWindow.winterRange[0]}–${activeWindow.winterRange[1]}`
                : `Winter: W${activeWindow.winterRange[0]}–${activeWindow.winterRange[1]}`}
            </span>
          </div>
        </div>
      </div>

      {/* =====================================================================
          TAB 1: EA FC 26 STYLE SEARCH PLAYERS & SEARCH FILTERS
      ===================================================================== */}
      {activeTab === 'search' && (
        <div className="space-y-5">
          {/* EA FC 26 Breadcrumb Header matching reference screenshot */}
          <div className="bg-[#121722]/95 border border-white/10 rounded-2xl p-5 md:p-6 shadow-2xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3 text-sm">
                <span className="w-8 h-8 rounded-full border border-white/70 flex items-center justify-center font-['Chakra_Petch',sans-serif] font-black text-[11px] italic">
                  mc
                </span>
                <span className="text-slate-400 font-semibold">
                  {language === 'ar' ? 'الانتقالات' : 'Transfers'}
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-lg font-black text-white">
                  {language === 'ar' ? 'البحث عن لاعبين' : 'Search Players'}
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-xs font-semibold text-slate-300">
                  {searchView === 'filters'
                    ? language === 'ar'
                      ? 'فلاتر البحث'
                      : 'Search Filters'
                    : language === 'ar'
                    ? `نتائج البحث (${filteredResults.length})`
                    : `Results (${filteredResults.length})`}
                </span>
              </div>

              {searchView === 'results' && (
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setSearchView('filters');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#1e2636] hover:bg-[#2a3449] border border-[#5eead4]/50 text-[#5eead4] text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{language === 'ar' ? 'تعديل فلاتر البحث' : 'Edit Search Filters'}</span>
                </button>
              )}
            </div>

            {searchView === 'filters' ? (
              <>
                {/* 4x2 Direct-Swipe Interactive Filter Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* 1. Player Name (Direct Inline Input) */}
                  <div
                    onClick={() => setFocusedTile('name')}
                    className={`rounded-2xl p-5 min-h-[200px] sm:min-h-[215px] flex flex-col items-center justify-between text-center transition-all bg-[#181e2c] ${
                      focusedTile === 'name'
                        ? 'border-2 border-[#5eead4] shadow-[0_0_24px_rgba(94,234,212,0.2)]'
                        : 'border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span className="text-base font-extrabold text-white">
                      {language === 'ar' ? 'اسم اللاعب' : 'Player Name'}
                    </span>
                    <div className="w-14 h-14 rounded-full bg-white/8 flex items-center justify-center text-slate-300">
                      <Search className="w-7 h-7" />
                    </div>
                    <input
                      type="text"
                      value={filterName}
                      onChange={e => setFilterName(e.target.value)}
                      placeholder={language === 'ar' ? 'اكتب اسم اللاعب...' : 'Search player name...'}
                      className="w-full bg-black/40 border border-white/15 rounded-xl px-3 py-2 text-sm text-white text-center placeholder:text-slate-400 focus:outline-none focus:border-[#5eead4]"
                    />
                  </div>

                  {/* 2. Position (Swipe: الكل / هجومي / وسطي / دفاعي / حارس مرمى) & Role */}
                  <div
                    onClick={() => setFocusedTile('position')}
                    {...makeCardSwipeHandlers(stepPositionSector)}
                    className={`rounded-2xl p-5 min-h-[200px] sm:min-h-[215px] flex flex-col items-center justify-between text-center transition-all cursor-grab active:cursor-grabbing select-none bg-[#181e2c] ${
                      focusedTile === 'position'
                        ? 'border-2 border-[#5eead4] shadow-[0_0_24px_rgba(94,234,212,0.2)]'
                        : 'border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span className="text-base font-extrabold text-white">
                      {language === 'ar' ? 'المركز' : 'Position'}
                    </span>
                    <div className="w-full flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepPositionSector(-1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Previous position"
                      >
                        <ChevronRight className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className={`text-base font-black truncate ${selectedPositionSector.accent}`}>
                          {filterPosition !== selectedPositionSector.id && filterPosition !== 'ANY'
                            ? `${language === 'ar' ? selectedPositionSector.labelAr : selectedPositionSector.labelEn} (${filterPosition})`
                            : language === 'ar'
                              ? selectedPositionSector.labelAr
                              : selectedPositionSector.labelEn}
                        </div>
                        <div className="text-xs font-mono text-slate-400 truncate mt-0.5">
                          {language === 'ar' ? selectedPositionSector.subAr : selectedPositionSector.subEn}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepPositionSector(1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Next position"
                      >
                        <ChevronLeft className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    <div className="w-full flex items-center justify-between gap-1 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepRole(-1);
                        }}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
                        aria-label="Previous role"
                      >
                        <ChevronRight className={`w-4 h-4 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                      <span className="text-xs font-bold text-[#d4ff00] truncate">
                        {ROLE_OPTIONS.find(r => r.id === filterRole)?.[language === 'ar' ? 'labelAr' : 'labelEn'] ||
                          filterRole}
                      </span>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepRole(1);
                        }}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
                        aria-label="Next role"
                      >
                        <ChevronLeft className={`w-4 h-4 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* 3. Nationality / Region (Direct Swipe) */}
                  <div
                    onClick={() => setFocusedTile('nationality')}
                    {...makeCardSwipeHandlers(stepNationality)}
                    className={`rounded-2xl p-5 min-h-[200px] sm:min-h-[215px] flex flex-col items-center justify-between text-center transition-all cursor-grab active:cursor-grabbing select-none bg-[#181e2c] ${
                      focusedTile === 'nationality'
                        ? 'border-2 border-[#5eead4] shadow-[0_0_24px_rgba(94,234,212,0.2)]'
                        : 'border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span className="text-base font-extrabold text-white">
                      {language === 'ar' ? 'الجنسية / المنطقة' : 'Nationality/Region'}
                    </span>
                    <div className="w-full flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepNationality(-1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Previous nationality"
                      >
                        <ChevronRight className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                      <div className="flex flex-col items-center justify-center min-w-0">
                        {filterNationality === 'ANY' ? (
                          <Flag className="w-12 h-12 text-slate-400" />
                        ) : (
                          <span className="text-5xl leading-none drop-shadow">
                            {availableNationalities.find(([n]) => n === filterNationality)?.[1] || '🏳️'}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepNationality(1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Next nationality"
                      >
                        <ChevronLeft className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-slate-200 truncate max-w-full">
                      {filterNationality === 'ANY' ? (language === 'ar' ? 'الكل (Any)' : 'Any') : filterNationality}
                    </span>
                  </div>

                  {/* 4. Transfer Status (Direct Swipe) */}
                  <div
                    onClick={() => setFocusedTile('status')}
                    {...makeCardSwipeHandlers(stepStatus)}
                    className={`rounded-2xl p-5 min-h-[200px] sm:min-h-[215px] flex flex-col items-center justify-between text-center transition-all cursor-grab active:cursor-grabbing select-none bg-[#181e2c] ${
                      focusedTile === 'status'
                        ? 'border-2 border-[#5eead4] shadow-[0_0_24px_rgba(94,234,212,0.24)]'
                        : 'border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span className="text-base font-extrabold text-white">
                      {language === 'ar' ? 'حالة الانتقال' : 'Transfer Status'}
                    </span>
                    <div className="w-full flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepStatus(-1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Previous status"
                      >
                        <ChevronRight className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                      <ArrowLeftRight className="w-12 h-12 text-white" />
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepStatus(1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Next status"
                      >
                        <ChevronLeft className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    <div className="w-full py-1.5 px-3 rounded-lg bg-black/45 border border-white/15 text-sm font-bold text-[#5eead4] truncate">
                      {statusLabel(filterStatus)}
                    </div>
                  </div>

                  {/* 5. Age (Direct Inline Controls) */}
                  <div
                    onClick={() => setFocusedTile('age')}
                    className={`rounded-2xl p-5 min-h-[200px] sm:min-h-[215px] flex flex-col items-center justify-between text-center transition-all bg-[#181e2c] ${
                      focusedTile === 'age'
                        ? 'border-2 border-[#5eead4] shadow-[0_0_24px_rgba(94,234,212,0.2)]'
                        : 'border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span className="text-base font-extrabold text-white">
                      {language === 'ar' ? 'العمر' : 'Age'}
                    </span>
                    <div className="w-full space-y-2.5 text-sm font-mono">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">MIN</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setFilterAgeMin(v => Math.max(16, v - 1));
                            }}
                            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white font-black cursor-pointer"
                          >
                            -
                          </button>
                          <span className="text-white font-black tabular-nums w-7 text-center">{filterAgeMin}</span>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setFilterAgeMin(v => Math.min(filterAgeMax, v + 1));
                            }}
                            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white font-black cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400">MAX</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setFilterAgeMax(v => Math.max(filterAgeMin, v - 1));
                            }}
                            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white font-black cursor-pointer"
                          >
                            -
                          </button>
                          <span className="text-white font-black tabular-nums w-7 text-center">{filterAgeMax}</span>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setFilterAgeMax(v => Math.min(50, v + 1));
                            }}
                            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white font-black cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs text-slate-400">
                      {language === 'ar' ? 'تحديد الفئة العمرية' : 'Adjust Range'}
                    </span>
                  </div>

                  {/* 6. Country / Region (Direct Swipe) */}
                  <div
                    onClick={() => setFocusedTile('country')}
                    {...makeCardSwipeHandlers(stepCountry)}
                    className={`rounded-2xl p-5 min-h-[200px] sm:min-h-[215px] flex flex-col items-center justify-between text-center transition-all bg-[#181e2c] cursor-grab active:cursor-grabbing select-none ${
                      focusedTile === 'country'
                        ? 'border-2 border-[#5eead4] shadow-[0_0_24px_rgba(94,234,212,0.2)]'
                        : 'border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span className="text-base font-extrabold text-white">
                      {language === 'ar' ? 'دولة الدوري' : 'Country/Region'}
                    </span>
                    <div className="w-full flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepCountry(-1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Previous country"
                      >
                        <ChevronRight className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                      <Flag className="w-12 h-12 text-slate-300" />
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepCountry(1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Next country"
                      >
                        <ChevronLeft className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-slate-200 truncate max-w-full">
                      {filterCountry === 'ANY' ? (language === 'ar' ? 'الكل (Any)' : 'Any') : filterCountry}
                    </span>
                  </div>

                  {/* 7. League (Direct Swipe — Flag & Name) */}
                  <div
                    onClick={() => setFocusedTile('league')}
                    {...makeCardSwipeHandlers(stepLeague)}
                    className={`rounded-2xl p-5 min-h-[200px] sm:min-h-[215px] flex flex-col items-center justify-between text-center transition-all bg-[#181e2c] cursor-grab active:cursor-grabbing select-none ${
                      focusedTile === 'league'
                        ? 'border-2 border-[#5eead4] shadow-[0_0_24px_rgba(94,234,212,0.2)]'
                        : 'border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span className="text-base font-extrabold text-white">
                      {language === 'ar' ? 'الدوري' : 'League'}
                    </span>
                    <div className="w-full flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepLeague(-1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Previous league"
                      >
                        <ChevronRight className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                      <div className="flex flex-col items-center justify-center">
                        {selectedLeagueObj ? (
                          <span className="text-5xl leading-none drop-shadow">{selectedLeagueObj.countryFlag}</span>
                        ) : (
                          <Trophy className="w-12 h-12 text-slate-400" />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepLeague(1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Next league"
                      >
                        <ChevronLeft className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[#5eead4] truncate max-w-full">
                      {selectedLeagueObj
                        ? language === 'ar'
                          ? selectedLeagueObj.nameAr
                          : selectedLeagueObj.name
                        : language === 'ar'
                        ? 'الكل (Any)'
                        : 'Any'}
                    </span>
                  </div>

                  {/* 8. Team / Club (Direct Swipe + Real Club Crest Badge!) */}
                  <div
                    onClick={() => setFocusedTile('team')}
                    {...makeCardSwipeHandlers(stepTeam)}
                    className={`rounded-2xl p-5 min-h-[200px] sm:min-h-[215px] flex flex-col items-center justify-between text-center transition-all bg-[#181e2c] cursor-grab active:cursor-grabbing select-none ${
                      focusedTile === 'team'
                        ? 'border-2 border-[#5eead4] shadow-[0_0_24px_rgba(94,234,212,0.2)]'
                        : 'border border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span className="text-base font-extrabold text-white">
                      {language === 'ar' ? 'النادي' : 'Team'}
                    </span>
                    <div className="w-full flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepTeam(-1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Previous club"
                      >
                        <ChevronRight className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                      <div className="w-16 h-16 rounded-2xl bg-black/35 border border-white/10 flex items-center justify-center shrink-0">
                        {selectedTeamObj ? (
                          <CrestBadge
                            value={selectedTeamObj.badge}
                            alt={selectedTeamObj.name}
                            className="w-13 h-13"
                            emojiClassName="text-4xl"
                          />
                        ) : (
                          <Shield className="w-10 h-10 text-slate-400" />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          stepTeam(1);
                        }}
                        className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer"
                        aria-label="Next club"
                      >
                        <ChevronLeft className={`w-5 h-5 ${language === 'en' ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[#5eead4] truncate max-w-full">
                      {selectedTeamObj
                        ? language === 'ar'
                          ? selectedTeamObj.nameAr
                          : selectedTeamObj.name
                        : language === 'ar'
                        ? 'الكل (Any)'
                        : 'Any'}
                    </span>
                  </div>
                </div>

                {/* Bottom Action Footer matching EA FC 26 screenshot (Reset | Submit Search) */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'إعادة ضبط الفلاتر' : 'Reset'}</span>
                    </button>
                    <span className="font-mono tabular-nums">
                      {filteredResults.length} {language === 'ar' ? 'لاعب مطابق' : 'matching players'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundService.playSuccess();
                      setSearchView('results');
                    }}
                    className="px-6 py-2.5 rounded-xl bg-[#5eead4] hover:bg-[#d4ff00] text-black font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-lg transition-colors"
                  >
                    <Search className="w-4 h-4" />
                    <span>{language === 'ar' ? 'بدء البحث وعرض النتائج' : 'Submit Search'}</span>
                  </button>
                </div>
              </>
            ) : (
              /* SEARCH RESULTS VIEW (Offer-First — No Instant Buy!) */
              <div className="space-y-4">
                {filteredResults.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <p className="text-sm text-slate-400">
                      {language === 'ar'
                        ? 'لا يوجد لاعبون مطابقون لهذه الفلاتر حالياً.'
                        : 'No players matched your search criteria.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchView('filters')}
                      className="px-4 py-2 rounded-lg bg-[#5eead4] text-black text-xs font-black cursor-pointer"
                    >
                      {language === 'ar' ? 'تعديل فلاتر البحث' : 'Adjust Filters'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 px-1">
                      <span className="font-mono">
                        {language === 'ar'
                          ? `عرض ${Math.min(visibleResultsLimit, filteredResults.length)} من أصل ${filteredResults.length} لاعب مطابق`
                          : `Showing ${Math.min(visibleResultsLimit, filteredResults.length)} of ${filteredResults.length} matching players`}
                      </span>
                      {csvPlayerNames.length > 0 && (
                        <span className="text-[11px] text-[#5eead4] font-bold">
                          {language === 'ar'
                            ? `قاعدة اللاعبين العالمية نشطة (${csvPlayerNames.length.toLocaleString()}+ لاعب)`
                            : `World DB Active (${csvPlayerNames.length.toLocaleString()}+ players)`}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {filteredResults.slice(0, visibleResultsLimit).map(entry => {
                        const p = entry.player;
                        const existingOffer = outgoingOffers.find(
                          o => o.player.id === p.id && o.status !== 'rejected'
                        );
                      return (
                        <div
                          key={p.id}
                          className="bg-[#0b1021] border border-[#1b2640] hover:border-[#5eead4]/60 rounded-2xl p-4 flex flex-col justify-between transition-all shadow-lg"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-11 h-11 rounded-xl bg-[#141a24] border border-slate-700/80 overflow-hidden flex items-end justify-center shrink-0">
                                  <PlayerAvatar alt={p.name} className="w-11 h-11" />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xl font-black font-['Chakra_Petch',sans-serif] text-[#d4ff00]">
                                      {p.overall}
                                    </span>
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-800 text-slate-200 rounded">
                                      {p.position}
                                    </span>
                                  </div>
                                  <h4 className="font-extrabold text-sm text-white truncate">
                                    {language === 'ar' ? p.nameAr : p.name}
                                  </h4>
                                </div>
                              </div>
                              <span className="text-base shrink-0">{p.flag}</span>
                            </div>

                            <div className="text-[11px] text-slate-400 space-y-1 mb-3">
                              <div className="flex items-center justify-between">
                                <span className={entry.transferStatus === 'free_agent' ? 'text-[#5eead4] font-bold' : 'text-slate-300 font-semibold'}>
                                  {language === 'ar' ? entry.clubNameAr : entry.clubName}
                                </span>
                                <span className="font-mono">{p.age} {language === 'ar' ? 'سنة' : 'yo'}</span>
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {language === 'ar' ? entry.roleAr : entry.roleEn} ·{' '}
                                {entry.transferStatus === 'free_agent'
                                  ? language === 'ar'
                                    ? 'لاعب حر (انتقال مجاني)'
                                    : 'Free Agent (€0M)'
                                  : entry.transferStatus === 'loan_listed'
                                  ? language === 'ar'
                                    ? 'متاح للإعارة'
                                    : 'Loan Listed'
                                  : entry.transferStatus === 'transfer_listed'
                                  ? language === 'ar'
                                    ? 'معروض للبيع'
                                    : 'Transfer Listed'
                                  : entry.transferStatus === 'contract_expiring'
                                  ? language === 'ar'
                                    ? 'عقد ينتهي قريباً'
                                    : 'Expiring Contract'
                                  : language === 'ar'
                                  ? entry.leagueNameAr
                                  : entry.leagueNameEn}
                              </div>
                            </div>

                            <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] font-mono mb-3">
                              <div className="bg-slate-900 p-1 rounded-lg">
                                <div className="text-slate-400">PAC</div>
                                <div className="font-bold text-white">{p.pace}</div>
                              </div>
                              <div className="bg-slate-900 p-1 rounded-lg">
                                <div className="text-slate-400">SHO</div>
                                <div className="font-bold text-white">{p.shooting}</div>
                              </div>
                              <div className="bg-slate-900 p-1 rounded-lg">
                                <div className="text-slate-400">PAS</div>
                                <div className="font-bold text-white">{p.passing}</div>
                              </div>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                            <div className="flex items-center justify-between text-xs font-mono">
                              <span className="text-slate-400">{language === 'ar' ? 'القيمة:' : 'Fee:'}</span>
                              <span className="font-bold text-[#d4ff00]">
                                {p.isFreeAgent ? (language === 'ar' ? 'مجاني €0M' : 'Free (€0M)') : `€${p.value}M`}
                              </span>
                              <span className="text-slate-400">{language === 'ar' ? 'الراتب:' : 'Wage:'}</span>
                              <span className="font-bold text-white">€{p.wage}K</span>
                            </div>

                            {!isMarketOpen ? (
                              <button
                                type="button"
                                disabled
                                className="w-full py-2 rounded-xl bg-slate-900 border border-rose-500/30 text-rose-300/80 font-bold text-xs cursor-not-allowed flex items-center justify-center gap-1.5"
                              >
                                <Lock className="w-3.5 h-3.5" />
                                <span>
                                  {activeWindow.nextWindowType === 'winter' && activeWindow.nextWindowStartWeek
                                    ? language === 'ar'
                                      ? `سوق مغلق · يفتح ج${activeWindow.nextWindowStartWeek}`
                                      : `Closed · Opens W${activeWindow.nextWindowStartWeek}`
                                    : language === 'ar'
                                      ? 'سوق الانتقالات مغلق'
                                      : 'Window Closed'}
                                </span>
                              </button>
                            ) : existingOffer ? (
                              existingOffer.status === 'approved' ? (
                                <button
                                  type="button"
                                  onClick={() => setActiveApprovedOffer(existingOffer)}
                                  className="w-full py-2 rounded-xl bg-emerald-400 hover:bg-[#d4ff00] text-black font-black text-xs cursor-pointer flex items-center justify-center gap-1.5"
                                >
                                  <Handshake className="w-3.5 h-3.5" />
                                  <span>{language === 'ar' ? 'وافقوا! ادخل المفاوضات' : 'Approved! Negotiate'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('outgoing')}
                                  className="w-full py-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold text-xs cursor-pointer flex items-center justify-center gap-1.5"
                                >
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>{language === 'ar' ? 'بانتظار رد النادي...' : 'Awaiting Response...'}</span>
                                </button>
                              )
                            ) : p.isFreeAgent ? (
                              <button
                                type="button"
                                onClick={() => openOfferComposer(entry, 'free_agent')}
                                className="w-full py-2 rounded-xl bg-[#5eead4] hover:bg-[#d4ff00] text-black font-extrabold text-xs cursor-pointer flex items-center justify-center gap-1.5"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>{language === 'ar' ? 'إرسال عرض عقد (حر)' : 'Send Contract Offer'}</span>
                              </button>
                            ) : (
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openOfferComposer(entry, 'buy')}
                                  className="py-2 rounded-xl bg-[#d4ff00] hover:brightness-110 text-black font-extrabold text-[11px] cursor-pointer flex items-center justify-center gap-1"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>{language === 'ar' ? 'عرض شراء' : 'Bid Buy'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openOfferComposer(entry, 'loan')}
                                  className="py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500 hover:text-black border border-sky-400/50 text-sky-200 font-extrabold text-[11px] cursor-pointer flex items-center justify-center gap-1 transition-colors"
                                >
                                  <Repeat className="w-3 h-3" />
                                  <span>{language === 'ar' ? 'عرض إعارة' : 'Bid Loan'}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                      })}
                    </div>

                    {filteredResults.length > visibleResultsLimit && (
                      <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            setVisibleResultsLimit(prev => prev + 48);
                          }}
                          className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-xl border border-white/35 text-white font-black text-xs cursor-pointer transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
                        >
                          {language === 'ar'
                            ? `عرض المزيد (+48 لاعب)`
                            : `Load More (+48 Players)`}
                        </button>
                        {filteredResults.length - visibleResultsLimit > 48 && (
                          <button
                            type="button"
                            onClick={() => {
                              soundService.playClick();
                              setVisibleResultsLimit(prev => prev + 200);
                            }}
                            className="px-4 py-2.5 rounded-xl bg-[#5eead4]/20 hover:bg-[#5eead4]/35 border border-[#5eead4]/45 text-[#5eead4] font-black text-xs cursor-pointer transition-all"
                          >
                            {language === 'ar' ? 'عرض +200 لاعب' : 'Load +200 Players'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: SENT OFFERS & APPROVED NEGOTIATION QUEUE
      ===================================================================== */}
      {activeTab === 'outgoing' && (
        <div className="space-y-4">
          <div className="bg-[#0b1021] border border-[#1b2640] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-white">
                {language === 'ar' ? 'العروض المرسلة بانتظار موافقة الأندية' : 'Sent Offers & Club Responses'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {language === 'ar'
                  ? 'لا يتم الشراء مباشرة — أرسل عرضك أولاً، وعند موافقة النادي تدخل غرفة المفاوضات لحسم العقد.'
                  : 'No instant signings — clubs review your initial offer first before opening contract negotiations.'}
              </p>
            </div>
            {isMarketOpen && outgoingOffers.some(o => o.status === 'pending') && (
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  onCheckOutgoingResponses();
                }}
                className="px-4 py-2 rounded-xl bg-[#5eead4] hover:bg-[#d4ff00] text-black font-black text-xs cursor-pointer"
              >
                {language === 'ar' ? 'استلام ردود الأندية الآن' : 'Check Club Responses'}
              </button>
            )}
          </div>

          {!isMarketOpen ? (
            <div className="bg-[#0b1021] border border-rose-500/35 rounded-2xl p-10 text-center space-y-3">
              <Lock className="w-8 h-8 text-rose-400 mx-auto" />
              <p className="text-sm font-bold text-white">
                {language === 'ar'
                  ? 'التعاقدات والمفاوضات متوقفة حالياً لأن سوق الانتقالات مغلق.'
                  : 'Incoming signings and negotiations are paused while the transfer window is closed.'}
              </p>
              <p className="text-xs text-slate-400">
                {activeWindow.nextWindowType === 'winter' && activeWindow.nextWindowStartWeek
                  ? language === 'ar'
                    ? `تُفتح فترة الانتقالات الشتوية في الجولة ${activeWindow.nextWindowStartWeek}.`
                    : `The Winter window opens on Week ${activeWindow.nextWindowStartWeek}.`
                  : language === 'ar'
                    ? 'انتظر بداية الموسم الجديد لفتح الميركاتو الصيفي.'
                    : 'Wait for the new season for the Summer window to open.'}
              </p>
            </div>
          ) : outgoingOffers.length === 0 ? (
            <div className="bg-[#0b1021] border border-slate-800 rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm text-slate-400">
                {language === 'ar'
                  ? 'لم ترسل أي عروض انتقال أو إعارة بعد. ابحث عن لاعبين أو أحرار وأرسل عرضك الأول!'
                  : 'No outgoing offers sent yet. Search players or Free Agents to submit an offer!'}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('search')}
                className="px-4 py-2 rounded-xl bg-[#5eead4] text-black text-xs font-black cursor-pointer"
              >
                {language === 'ar' ? 'البحث عن لاعبين' : 'Search Players'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {outgoingOffers.map(offer => (
                <div
                  key={offer.id}
                  className={`bg-[#0b1021] rounded-2xl p-4 border space-y-3 ${
                    offer.status === 'approved'
                      ? 'border-emerald-400/60'
                      : offer.status === 'rejected'
                      ? 'border-rose-500/45'
                      : 'border-amber-400/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#141a24] overflow-hidden flex items-end justify-center shrink-0">
                        <PlayerAvatar alt={offer.player.name} className="w-11 h-11" />
                      </div>
                      <div>
                        <div className="text-xs font-mono text-slate-400">
                          {offer.kind === 'free_agent'
                            ? language === 'ar'
                              ? 'عقد لاعب حر'
                              : 'Free Agent Offer'
                            : offer.kind === 'loan'
                            ? language === 'ar'
                              ? `عرض إعارة (${offer.loanDurationMonths} شهر)`
                              : `Loan Bid (${offer.loanDurationMonths}m)`
                            : language === 'ar'
                            ? 'عرض شراء دائم'
                            : 'Permanent Bid'}
                        </div>
                        <h4 className="text-sm font-black text-white">
                          {language === 'ar' ? offer.player.nameAr : offer.player.name}{' '}
                          <span className="text-[#d4ff00] font-mono">({offer.player.overall})</span>
                        </h4>
                        <div className="text-[11px] text-slate-400">
                          {language === 'ar' ? offer.targetClubNameAr : offer.targetClubName}
                        </div>
                      </div>
                    </div>

                    <div className="text-end font-mono text-xs">
                      <div className="font-black text-[#d4ff00]">
                        {offer.kind === 'free_agent' ? '€0M' : `€${offer.initialFee}M`}
                      </div>
                      <div className="text-slate-400">€{offer.offeredWage}K/wk</div>
                    </div>
                  </div>

                  {offer.responseHeadlineAr && (
                    <div
                      className={`text-xs p-2.5 rounded-xl border leading-relaxed ${
                        offer.status === 'approved'
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                      }`}
                    >
                      {language === 'ar' ? offer.responseHeadlineAr : offer.responseHeadlineEn}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {offer.status === 'pending' && (
                      <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'قيد دراسة النادي...' : 'Under club review...'}</span>
                      </span>
                    )}

                    {offer.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setActiveApprovedOffer(offer);
                        }}
                        className="flex-1 py-2 px-4 rounded-xl bg-emerald-400 hover:bg-[#d4ff00] text-black font-black text-xs cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Handshake className="w-4 h-4" />
                        <span>{language === 'ar' ? 'دخول غرفة المفاوضات والتوقيع' : 'Open Negotiation Room'}</span>
                      </button>
                    )}

                    {offer.status === 'rejected' && (
                      <button
                        type="button"
                        onClick={() => {
                          onDismissOutgoingOffer(offer.id);
                          openOfferComposer(
                            {
                              player: offer.player,
                              clubId: offer.targetClubId || 'intl_club',
                              clubName: offer.targetClubName,
                              clubNameAr: offer.targetClubNameAr,
                              leagueId: offer.player.leagueId || 'league_world',
                              leagueNameEn: 'Market',
                              leagueNameAr: 'السوق',
                              leagueCountry: offer.player.nationality,
                              leagueCountryAr: offer.player.nationality,
                              transferStatus: 'available',
                              roleEn: 'Player',
                              roleAr: 'لاعب',
                              contractYears: 2
                            },
                            offer.kind
                          );
                        }}
                        className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                      >
                        {language === 'ar' ? 'تقديم عرض جديد أعلى' : 'Submit Improved Offer'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDismissOutgoingOffer(offer.id)}
                      className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 text-xs font-bold cursor-pointer"
                    >
                      {language === 'ar' ? 'إلغاء' : 'Dismiss'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 3: SELL & LOAN YOUR SQUAD + INCOMING OFFERS FROM NEEDY CLUBS
      ===================================================================== */}
      {activeTab === 'my_club' && (
        <div className="space-y-6">
          {/* Incoming Offers Section */}
          <div className="bg-[#0b1021] border border-[#1b2640] rounded-2xl p-4 md:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <Handshake className="w-5 h-5 text-emerald-400" />
                  <span>
                    {language === 'ar'
                      ? 'عروض الأندية الواردة للاعبيك المعروضين'
                      : 'Incoming Club Offers for Listed Players'}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {language === 'ar'
                    ? 'اعرض أي لاعب للبيع أو الإعارة أدناه، وستتواصل معك الأندية التي تحتاج مركزه بعروض شراء أو إعارة.'
                    : 'Place players on your Transfer or Loan List below so clubs needing that position send bids.'}
                </p>
              </div>
              {isMarketOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    onRequestClubInterest();
                  }}
                  className="px-4 py-2 rounded-xl bg-[#d4ff00] hover:brightness-110 text-black font-black text-xs cursor-pointer"
                >
                  {language === 'ar' ? 'تحديث اهتمام الأندية بالمعروضين' : 'Poll Interested Clubs'}
                </button>
              ) : (
                <span className="px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 font-bold text-xs flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {activeWindow.nextWindowType === 'winter' && activeWindow.nextWindowStartWeek
                      ? language === 'ar'
                        ? `العروض تتفعل جولة ${activeWindow.nextWindowStartWeek}`
                        : `Bids open Week ${activeWindow.nextWindowStartWeek}`
                      : language === 'ar'
                        ? 'السوق مغلق'
                        : 'Window Closed'}
                  </span>
                </span>
              )}
            </div>

            {!isMarketOpen ? (
              <div className="p-5 rounded-xl bg-slate-900/70 border border-rose-500/25 text-center text-xs text-slate-300">
                {language === 'ar'
                  ? 'يمكنك تجهيز قائمة البيع والإعارة أدناه من الآن؛ وبمجرد فتح فترة الانتقالات ستصلك عروض الأندية المهتمة فوراً.'
                  : 'Pre-list squad players for sale or loan below — interested clubs will send bids as soon as the transfer window opens.'}
              </div>
            ) : incomingOffers.filter(o => o.status === 'pending').length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-900/70 border border-slate-800 text-center text-xs text-slate-400">
                {language === 'ar'
                  ? 'لا توجد عروض واردة حالياً — ضع لاعباً على قائمة البيع أو الإعارة واضغط تحديث اهتمام الأندية أو تقدّم في الأيام.'
                  : 'No incoming club bids yet — list players for sale or loan below and advance days or poll clubs.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {incomingOffers
                  .filter(o => o.status === 'pending')
                  .map(offer => (
                    <div
                      key={offer.id}
                      className="bg-slate-900/90 border border-emerald-500/35 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <CrestBadge
                            value={offer.biddingClubBadge}
                            alt={offer.biddingClubName}
                            className="w-9 h-9"
                            emojiClassName="text-xl"
                          />
                          <div>
                            <div className="text-xs font-black text-white">
                              {language === 'ar' ? offer.biddingClubNameAr : offer.biddingClubName}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {offer.kind === 'loan'
                                ? language === 'ar'
                                  ? `طلب استعارة · ${offer.loanDurationMonths} شهر`
                                  : `Loan Offer · ${offer.loanDurationMonths}m`
                                : language === 'ar'
                                ? 'عرض شراء نهائي'
                                : 'Transfer Bid'}{' '}
                              · <span className="text-white font-bold">{language === 'ar' ? offer.playerNameAr : offer.playerName}</span> ({offer.playerOverall})
                            </div>
                          </div>
                        </div>

                        <div className="text-end font-mono">
                          <div className="text-sm font-black text-[#d4ff00]">€{offer.offeredFee}M</div>
                          {offer.kind === 'loan' && (
                            <div className="text-[10px] text-emerald-300">
                              {offer.wageSharePct}% {language === 'ar' ? 'راتب' : 'wage'}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-300 bg-black/30 rounded-lg px-3 py-2">
                        {language === 'ar' ? offer.needReasonAr : offer.needReasonEn}
                        {offer.buyOptionFee && (
                          <span className="text-sky-300 ms-1.5 font-mono">
                            ({language === 'ar' ? `خيار شراء €${offer.buyOptionFee}M` : `Buy Opt €${offer.buyOptionFee}M`})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            soundService.playSuccess();
                            onAcceptIncomingOffer(offer.id);
                          }}
                          className="flex-1 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs cursor-pointer flex items-center justify-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{language === 'ar' ? 'قبول' : 'Accept'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenCounterIncoming(offer)}
                          className="flex-1 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-200 font-bold text-xs cursor-pointer"
                        >
                          {language === 'ar' ? 'تفاوض على أعلى' : 'Negotiate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            onRejectIncomingOffer(offer.id);
                          }}
                          className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 font-bold text-xs cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Squad Listing Manager (Transfer List / Loan List / Active Incoming Loan Buyout) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {language === 'ar' ? 'إدارة قائمة البيع والإعارة لفريقك:' : 'Squad Transfer & Loan List:'}
              </h3>
              <span className="text-xs text-slate-400 font-mono">
                {userTeam.players.length} {language === 'ar' ? 'لاعباً' : 'Players'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {userTeam.players.map(player => {
                const isBorrowedLoan = player.loanInfo?.direction === 'incoming';
                return (
                  <div
                    key={player.id}
                    className={`bg-[#0b1021] border rounded-2xl p-4 space-y-3 ${
                      isBorrowedLoan
                        ? 'border-sky-500/45'
                        : player.transferListed
                        ? 'border-rose-500/45'
                        : player.loanListed
                        ? 'border-amber-400/45'
                        : 'border-[#1b2640]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#141a24] border border-slate-700/80 overflow-hidden flex items-end justify-center shrink-0">
                          <PlayerAvatar alt={player.name} className="w-10 h-10" />
                        </div>
                        <span className="text-lg font-black font-['Chakra_Petch',sans-serif] text-[#d4ff00]">
                          {player.overall}
                        </span>
                        <div className="min-w-0">
                          <h4 className="font-extrabold text-xs text-white truncate flex items-center gap-1">
                            <span>{language === 'ar' ? player.nameAr : player.name}</span>
                            <span>{player.flag}</span>
                          </h4>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {player.position} · {player.age}y · €{player.value}M
                          </div>
                        </div>
                      </div>
                    </div>

                    {isBorrowedLoan && player.loanInfo ? (
                      <div className="space-y-2">
                        <div className="text-[11px] text-sky-300 bg-sky-950/40 border border-sky-700/40 rounded-lg px-2.5 py-1.5">
                          {language === 'ar'
                            ? `معار من ${player.loanInfo.otherClubNameAr} (${player.loanInfo.durationMonths} شهر)`
                            : `On loan from ${player.loanInfo.otherClubName} (${player.loanInfo.durationMonths}m)`}
                        </div>
                        {player.loanInfo.buyOptionFee && (
                          <button
                            type="button"
                            disabled={!isMarketOpen}
                            onClick={() => onActivateLoanBuyOption(player.id)}
                            className={`w-full py-1.5 rounded-lg font-black text-xs ${
                              isMarketOpen
                                ? 'bg-[#d4ff00] hover:brightness-110 text-black cursor-pointer'
                                : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {isMarketOpen
                              ? language === 'ar'
                                ? `تفعيل الشراء الدائم (€${player.loanInfo.buyOptionFee}M)`
                                : `Trigger Buy Option (€${player.loanInfo.buyOptionFee}M)`
                              : language === 'ar'
                                ? `بند الشراء €${player.loanInfo.buyOptionFee}M (عند فتح السوق)`
                                : `Buy Option €${player.loanInfo.buyOptionFee}M (Window Closed)`}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            onTogglePlayerListing(player.id, 'transfer');
                          }}
                          className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors ${
                            player.transferListed
                              ? 'bg-rose-500 text-white border-rose-400'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {player.transferListed
                            ? language === 'ar'
                              ? '✓ معروض للبيع'
                              : '✓ Transfer Listed'
                            : language === 'ar'
                            ? 'عرض للبيع'
                            : 'List for Sale'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            onTogglePlayerListing(player.id, 'loan');
                          }}
                          className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors ${
                            player.loanListed
                              ? 'bg-amber-400 text-black border-amber-300 font-extrabold'
                              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {player.loanListed
                            ? language === 'ar'
                              ? '✓ متاح للإعارة'
                              : '✓ Loan Listed'
                            : language === 'ar'
                            ? 'عرض للإعارة'
                            : 'List for Loan'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Outgoing Loaned Players Tracking */}
          {outgoingLoanedPlayers.length > 0 && (
            <div className="bg-[#0b1021] border border-[#1b2640] rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-black text-sky-300">
                {language === 'ar' ? 'لاعبون معارون من ناديك لأندية أخرى:' : 'Players Out on Loan:'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {outgoingLoanedPlayers.map(lp => (
                  <div
                    key={lp.id}
                    className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-black text-white">
                        {language === 'ar' ? lp.nameAr : lp.name}{' '}
                        <span className="text-[#d4ff00] font-mono">({lp.overall})</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {language === 'ar'
                          ? `معار إلى ${lp.loanInfo?.otherClubNameAr || ''}`
                          : `At ${lp.loanInfo?.otherClubName || ''}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRecallLoanedPlayer(lp.id)}
                      className="px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500 hover:text-black text-sky-200 text-[11px] font-bold cursor-pointer"
                    >
                      {language === 'ar' ? 'استدعاء' : 'Recall'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 4: SCOUT REPORT (HIDDEN GEMS -> OFFER FIRST, NO INSTANT SIGN!)
      ===================================================================== */}
      {activeTab === 'scout' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-[#0d1c3a] via-[#09152e] to-[#071026] border border-cyan-500/40 rounded-3xl p-6 shadow-2xl">
            <div className="max-w-2xl mb-5">
              <h2 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
                <Compass className="w-6 h-6 text-[#d4ff00]" />
                <span>{language === 'ar' ? 'غرفة عمليات الكشافة والجواهر الخفية' : 'Scout Operations & Hidden Gems'}</span>
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {language === 'ar'
                  ? 'أرسل كشافين للعثور على جواهر واعدة، ثم أرسل عرضاً أولياً للتفاوض مع أنديتهم.'
                  : 'Deploy scouts to discover gems, then submit an initial offer to negotiate.'}
              </p>
            </div>

            {scoutMessage && (
              <div className="mb-4 p-3 bg-rose-500/20 border border-rose-500 text-rose-200 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{scoutMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SCOUTING_TIERS.map(tier => (
                <div
                  key={tier.id}
                  className="bg-slate-900/90 border border-slate-800 hover:border-cyan-400/60 rounded-2xl p-5 flex flex-col justify-between transition-all shadow-lg"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono font-bold" style={{ color: tier.color }}>
                        {language === 'ar' ? tier.riskLabelAr : tier.riskLabelEn}
                      </span>
                      <span className="text-xs font-mono font-black text-[#d4ff00]">€{tier.cost}M</span>
                    </div>
                    <h4 className="text-base font-extrabold text-white mb-1">
                      {language === 'ar' ? tier.titleAr : tier.titleEn}
                    </h4>
                    <p className="text-xs text-slate-400 mb-3 leading-relaxed">
                      {language === 'ar' ? tier.descAr : tier.descEn}
                    </p>
                    <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800 text-xs font-mono mb-4">
                      <div className="text-slate-400 text-[10px]">
                        {language === 'ar' ? 'الإمكانية المتوقعة:' : 'Expected Potential:'}
                      </div>
                      <div className="font-black text-cyan-300 text-sm">{tier.potentialRange} OVR</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isScouting}
                    onClick={() => launchScoutingMission(tier)}
                    className="w-full py-2.5 bg-gradient-to-r from-[#00f0ff] to-[#0094ff] text-black font-extrabold text-xs rounded-xl hover:brightness-110 cursor-pointer disabled:opacity-50"
                  >
                    {isScouting
                      ? language === 'ar'
                        ? 'جارٍ الاستكشاف...'
                        : 'Scouting...'
                      : language === 'ar'
                      ? `إرسال الكشاف (€${tier.cost}M)`
                      : `Deploy Scout (€${tier.cost}M)`}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {scoutedGems.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {scoutedGems.map(gem => (
                <div
                  key={gem.player.id}
                  className="bg-[#090e21] border border-cyan-500/40 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-xl bg-[#141a24] overflow-hidden flex items-end justify-center">
                        <PlayerAvatar alt={gem.player.name} className="w-11 h-11" />
                      </div>
                      <div>
                        <div className="text-lg font-black text-[#d4ff00]">
                          {gem.player.overall} <span className="text-xs text-slate-300">{gem.player.position}</span>
                        </div>
                        <div className="text-sm font-bold text-white">
                          {language === 'ar' ? gem.player.nameAr : gem.player.name}
                        </div>
                      </div>
                    </div>
                    <div className="text-end font-mono">
                      <div className="text-[10px] text-slate-400">POT</div>
                      <div className="text-base font-black text-[#00f0ff]">{gem.potential}</div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-300 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{language === 'ar' ? gem.scoutNoteAr : gem.scoutNoteEn}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-sm font-black font-mono text-[#d4ff00]">€{gem.discountedFee}M</span>
                    <button
                      type="button"
                      disabled={!isMarketOpen}
                      onClick={() => {
                        openOfferComposer(
                          {
                            player: { ...gem.player, value: gem.discountedFee },
                            clubId: 'scout_network',
                            clubName: 'Partner Academy',
                            clubNameAr: 'أكاديمية متعاونة',
                            leagueId: 'league_world',
                            leagueNameEn: 'Academy',
                            leagueNameAr: 'أكاديمية',
                            leagueCountry: gem.player.nationality,
                            leagueCountryAr: gem.player.nationality,
                            transferStatus: 'transfer_listed',
                            roleEn: 'Prospect',
                            roleAr: 'موهبة شابة',
                            contractYears: 2
                          },
                          'buy'
                        );
                      }}
                      className={`px-4 py-2 rounded-xl font-extrabold text-xs flex items-center gap-1.5 ${
                        isMarketOpen
                          ? 'bg-[#d4ff00] text-black cursor-pointer'
                          : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {isMarketOpen ? <Send className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>
                        {isMarketOpen
                          ? language === 'ar'
                            ? 'إرسال عرض للتفاوض'
                            : 'Send Bid'
                          : language === 'ar'
                            ? 'يُفتح الميركاتو قريباً'
                            : 'Window Closed'}
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* INITIAL OFFER COMPOSER MODAL (MUST SEND OFFER FIRST BEFORE NEGOTIATING) */}
      {composerTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0b1021] border border-[#5eead4]/50 rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-black text-white">
                  {composerTarget.kind === 'free_agent'
                    ? language === 'ar'
                      ? 'تقديم عرض عقد لاعب حر'
                      : 'Submit Free Agent Offer'
                    : composerTarget.kind === 'loan'
                    ? language === 'ar'
                      ? 'تقديم طلب استعارة رسمي'
                      : 'Submit Loan Offer'
                    : language === 'ar'
                    ? 'تقديم عرض شراء أولي'
                    : 'Submit Initial Transfer Bid'}
                </h3>
                <p className="text-xs text-slate-400">
                  {language === 'ar'
                    ? `${composerTarget.entry.player.nameAr} · ${composerTarget.entry.clubNameAr}`
                    : `${composerTarget.entry.player.name} · ${composerTarget.entry.clubName}`}
                </p>
              </div>
              <span className="text-xl font-black font-mono text-[#d4ff00]">
                {composerTarget.entry.player.overall}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              {composerTarget.kind === 'free_agent' ? (
                <>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">{language === 'ar' ? 'الراتب الأسبوعي المعروض:' : 'Weekly Wage:'}</span>
                      <span className="font-mono font-black text-[#5eead4]">€{draftWage}K/wk</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={Math.max(150, composerTarget.entry.player.wage * 2)}
                      step={5}
                      value={draftWage}
                      onChange={e => setDraftWage(Number(e.target.value))}
                      className="w-full accent-[#5eead4]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">{language === 'ar' ? 'مكافأة التوقيع (الانتقال €0M):' : 'Signing Bonus (€0M fee):'}</span>
                      <span className="font-mono font-black text-[#d4ff00]">€{draftSigningBonus}M</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={5}
                      step={0.5}
                      value={draftSigningBonus}
                      onChange={e => setDraftSigningBonus(Number(e.target.value))}
                      className="w-full accent-[#d4ff00]"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">{language === 'ar' ? 'مدة العقد:' : 'Contract Length:'}</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map(y => (
                        <button
                          key={y}
                          type="button"
                          onClick={() => setDraftContractYears(y)}
                          className={`px-2.5 py-1 rounded text-xs font-mono font-bold cursor-pointer ${
                            draftContractYears === y ? 'bg-[#5eead4] text-black' : 'bg-slate-900 text-slate-300'
                          }`}
                        >
                          {y}y
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : composerTarget.kind === 'loan' ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">{language === 'ar' ? 'مدة الإعارة:' : 'Duration:'}</span>
                    <div className="flex gap-1.5">
                      {[6, 12].map(m => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setDraftLoanMonths(m as 6 | 12)}
                          className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                            draftLoanMonths === m ? 'bg-[#5eead4] text-black' : 'bg-slate-900 text-slate-300'
                          }`}
                        >
                          {m} {language === 'ar' ? 'شهر' : 'mo'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">{language === 'ar' ? 'نسبة تحمل الراتب:' : 'Wage Share:'}</span>
                    <div className="flex gap-1.5">
                      {[50, 75, 100].map(pct => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setDraftWageShare(pct)}
                          className={`px-2.5 py-1 rounded text-xs font-mono font-bold cursor-pointer ${
                            draftWageShare === pct ? 'bg-[#d4ff00] text-black' : 'bg-slate-900 text-slate-300'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">{language === 'ar' ? 'رسوم الإعارة المعروضة:' : 'Loan Fee:'}</span>
                      <span className="font-mono font-black text-[#d4ff00]">€{draftFee}M</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(4, Number((composerTarget.entry.player.value * 0.35).toFixed(1)))}
                      step={0.5}
                      value={draftFee}
                      onChange={e => setDraftFee(Number(e.target.value))}
                      className="w-full accent-[#d4ff00]"
                    />
                  </div>
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">
                        {language === 'ar' ? 'إضافة بند خيار الشراء:' : 'Include Buy Option:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDraftIncludeBuyOption(v => !v)}
                        className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                          draftIncludeBuyOption ? 'bg-sky-400 text-black' : 'bg-slate-900 text-slate-400'
                        }`}
                      >
                        {draftIncludeBuyOption
                          ? language === 'ar'
                            ? 'مفعّل'
                            : 'Included'
                          : language === 'ar'
                          ? 'إعارة فقط'
                          : 'Loan Only'}
                      </button>
                    </div>
                    {draftIncludeBuyOption && draftBuyOption !== undefined && (
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-400">{language === 'ar' ? 'قيمة خيار الشراء:' : 'Buy Option Fee:'}</span>
                          <span className="font-mono font-black text-sky-300">€{draftBuyOption}M</span>
                        </div>
                        <input
                          type="range"
                          min={Math.max(1, Number((composerTarget.entry.player.value * 0.7).toFixed(1)))}
                          max={Math.max(5, Number((composerTarget.entry.player.value * 1.6).toFixed(1)))}
                          step={0.5}
                          value={draftBuyOption}
                          onChange={e => setDraftBuyOption(Number(e.target.value))}
                          className="w-full accent-sky-400"
                        />
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">{language === 'ar' ? 'العرض المالي المبدئي:' : 'Initial Transfer Bid:'}</span>
                      <span className="font-mono font-black text-[#d4ff00]">€{draftFee}M</span>
                    </div>
                    <input
                      type="range"
                      min={Math.max(0.5, Number((composerTarget.entry.player.value * 0.5).toFixed(1)))}
                      max={Math.max(5, Number((composerTarget.entry.player.value * 1.6).toFixed(1)))}
                      step={0.5}
                      value={draftFee}
                      onChange={e => setDraftFee(Number(e.target.value))}
                      className="w-full accent-[#d4ff00]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">{language === 'ar' ? 'الراتب المقترح:' : 'Proposed Wage:'}</span>
                      <span className="font-mono font-black text-white">€{draftWage}K/wk</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={Math.max(150, composerTarget.entry.player.wage * 2)}
                      step={5}
                      value={draftWage}
                      onChange={e => setDraftWage(Number(e.target.value))}
                      className="w-full accent-[#5eead4]"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setComposerTarget(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                {language === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmSubmitOffer}
                className="flex-1 py-2.5 rounded-xl bg-[#5eead4] hover:bg-[#d4ff00] text-black text-xs font-black cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'إرسال العرض الآن' : 'Send Offer'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INCOMING CLUB MULTI-ROUND COUNTER-NEGOTIATION MODAL */}
      {counteringIncoming && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0b1021] border border-amber-400/50 rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-white">
                  {language === 'ar'
                    ? `مفاوضة ${counteringIncoming.biddingClubNameAr} على ${counteringIncoming.playerNameAr}`
                    : `Negotiate with ${counteringIncoming.biddingClubName} for ${counteringIncoming.playerName}`}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {language === 'ar' ? counteringIncoming.needReasonAr : counteringIncoming.needReasonEn}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-amber-300 shrink-0">
                {language === 'ar' ? `جولة ${counterRound + 1}/3` : `Round ${counterRound + 1}/3`}
              </span>
            </div>

            {counterFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs leading-relaxed ${
                  counterWalked
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                    : 'bg-amber-500/15 border-amber-400/40 text-amber-100'
                }`}
              >
                {counterFeedback}
              </div>
            )}

            {!counterWalked && (
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-300">
                      {counteringIncoming.kind === 'loan'
                        ? language === 'ar'
                          ? 'رسوم الإعارة المطلوبة:'
                          : 'Counter Loan Fee:'
                        : language === 'ar'
                        ? 'سعر البيع المطلوب:'
                        : 'Counter Asking Price:'}
                    </span>
                    <span className="font-mono font-black text-[#d4ff00]">€{counterFeeDraft}M</span>
                  </div>
                  <input
                    type="range"
                    min={counterClubProposal ?? counteringIncoming.offeredFee}
                    max={Math.max(2, Number((counteringIncoming.offeredFee * 1.55).toFixed(1)))}
                    step={0.5}
                    value={counterFeeDraft}
                    onChange={e => setCounterFeeDraft(Number(e.target.value))}
                    className="w-full accent-[#d4ff00]"
                  />
                </div>

                {counteringIncoming.kind === 'loan' && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">{language === 'ar' ? 'نسبة تحمل الراتب:' : 'Wage Share:'}</span>
                    <div className="flex gap-1.5">
                      {[75, 100].map(pct => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setCounterWageDraft(pct)}
                          className={`px-3 py-1 rounded text-xs font-mono font-bold cursor-pointer ${
                            counterWageDraft === pct ? 'bg-[#d4ff00] text-black' : 'bg-slate-900 text-slate-300'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCounteringIncoming(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                {language === 'ar' ? 'إغلاق' : 'Close'}
              </button>
              {!counterWalked && counterClubProposal !== null && counterRound > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    soundService.playSuccess();
                    onAcceptIncomingOffer(
                      counteringIncoming.id,
                      counterClubProposal,
                      counteringIncoming.kind === 'loan' ? counterWageDraft : undefined
                    );
                    setCounteringIncoming(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-400 text-black text-xs font-black cursor-pointer"
                >
                  {language === 'ar'
                    ? `قبول €${counterClubProposal}M`
                    : `Accept €${counterClubProposal}M`}
                </button>
              )}
              {!counterWalked && (
                <button
                  type="button"
                  onClick={handleSubmitCounterIncoming}
                  className="flex-1 py-2.5 rounded-xl bg-[#d4ff00] text-black text-xs font-black cursor-pointer"
                >
                  {language === 'ar' ? 'إرسال الطلب المالي' : 'Send Counter'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* APPROVED NEGOTIATION ROOM (ONLY AVAILABLE AFTER INITIAL BID IS APPROVED) */}
      {activeApprovedOffer && (
        <TransferNegotiationModal
          player={activeApprovedOffer.player}
          userTeam={userTeam}
          approvedOffer={activeApprovedOffer}
          difficulty={difficulty}
          language={language}
          sellingClubName={
            language === 'ar'
              ? activeApprovedOffer.targetClubNameAr
              : activeApprovedOffer.targetClubName
          }
          onCompleteSigning={(signedPlayer, paidNow, wage, exchangeId, loanInfo) => {
            onCompleteApprovedOffer(
              activeApprovedOffer.id,
              signedPlayer,
              paidNow,
              wage,
              exchangeId,
              loanInfo
            );
            setActiveApprovedOffer(null);
          }}
          onClose={() => setActiveApprovedOffer(null)}
        />
      )}
    </div>
  );
};
