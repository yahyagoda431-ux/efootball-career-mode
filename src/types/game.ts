export type Position = 
  | 'GK' 
  | 'CB' | 'LB' | 'RB' 
  | 'DMF' | 'CMF' | 'AMF' 
  | 'LMF' | 'RMF'
  | 'LWF' | 'RWF' | 'SS' | 'CF';

export type Condition = 'excellent' | 'good' | 'normal' | 'poor' | 'terrible';

export interface PlayerInjury {
  typeAr: string;
  typeEn: string;
  matchesRemaining: number;
  totalMatches: number;
  severity: 'minor' | 'moderate' | 'serious';
}

export interface Player {
  id: string;
  name: string;
  nameAr: string;
  number: number;
  position: Position;
  age: number;
  nationality: string;
  flag: string;
  overall: number; // 50 - 99
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  stamina: number; // 0 - 100
  form: Condition;
  value: number; // in millions of Euros
  wage: number; // in thousands of Euros / week
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  matchesPlayed: number;
  morale: number; // 0 - 100
  traits?: string[];
  photoSeed: string;
  transferListed?: boolean;
  loanListed?: boolean;
  isFreeAgent?: boolean;
  contractYears?: number;
  roleLabel?: string;
  roleLabelAr?: string;
  clubId?: string;
  clubName?: string;
  clubNameAr?: string;
  leagueId?: string;
  loanInfo?: LoanInfo;
  lastMatchRating?: number;
  growthProgress?: number; // 0 - 100 automatic XP toward next +1 OVR
  seasonOvrDelta?: number; // net OVR gained/lost from match performances
  injury?: PlayerInjury | null;
}

export interface LoanInfo {
  direction: 'incoming' | 'outgoing';
  otherClubId: string;
  otherClubName: string;
  otherClubNameAr: string;
  durationMonths: 6 | 12;
  remainingSeasons: number;
  loanFee: number; // millions
  wageSharePct: number; // % covered by borrowing club (e.g. 50, 75, 100)
  buyOptionFee?: number;
}

export type TransferSearchStatus =
  | 'any'
  | 'free_agent'
  | 'transfer_listed'
  | 'loan_listed'
  | 'contract_expiring';

export type OfferKind = 'buy' | 'loan' | 'free_agent';

export interface OutgoingTransferOffer {
  id: string;
  kind: OfferKind;
  player: Player;
  targetClubId?: string;
  targetClubName: string;
  targetClubNameAr: string;
  initialFee: number; // €M (0 for free agent or loan fee)
  offeredWage: number; // €K/wk
  signingBonus?: number; // €M for free agents
  contractYears?: number;
  loanDurationMonths?: 6 | 12;
  wageSharePct?: number;
  buyOptionFee?: number;
  status: 'pending' | 'approved' | 'rejected';
  submittedWeek: number;
  responseHeadlineAr?: string;
  responseHeadlineEn?: string;
}

export interface IncomingTransferOffer {
  id: string;
  kind: 'buy' | 'loan';
  playerId: string;
  playerName: string;
  playerNameAr: string;
  playerPos: Position;
  playerOverall: number;
  biddingClubId: string;
  biddingClubName: string;
  biddingClubNameAr: string;
  biddingClubBadge: string;
  biddingClubRating: number;
  offeredFee: number; // purchase fee or loan fee
  loanDurationMonths?: 6 | 12;
  wageSharePct?: number;
  buyOptionFee?: number;
  needReasonAr: string;
  needReasonEn: string;
  receivedWeek: number;
  expiresWeek: number;
  status: 'pending' | 'accepted' | 'rejected';
}

export type Formation = '4-3-3' | '4-2-3-1' | '3-5-2' | '4-4-2' | '5-3-2';
export type Mentality = 'defensive' | 'balanced' | 'attacking' | 'ultra_attacking';
export type PlayStyle = 'possession' | 'quick_counter' | 'long_ball' | 'out_wide';

export interface PitchCoordinate {
  top: number; // percentage 5 - 92%
  left: number; // percentage 5 - 92%
}

export interface Tactics {
  formation: Formation;
  mentality: Mentality;
  playStyle: PlayStyle;
  pressingHigh: boolean;
  tempo: 'slow' | 'standard' | 'fast';
  customPitchPositions?: { [playerIndex: number]: PitchCoordinate };
  customPlayerRoles?: { [playerId: string]: Position };
  isFreeFormMode?: boolean;
}

export interface CustomClubConfig {
  name: string;
  nameAr: string;
  shortName: string;
  city: string;
  stadium: string;
  badge: string;
  color: string;
  secondaryColor: string;
  transferBudget: number;
  squadTier?: 'rookie' | 'balanced' | 'strong' | 'stars';
  targetLeagueId?: string;
}

export interface Team {
  id: string;
  name: string;
  nameAr: string;
  shortName: string;
  city: string;
  leagueId?: string;
  color: string;
  secondaryColor: string;
  badge: string;
  stadium: string;
  rating: number; // average OVR
  transferBudget: number; // millions
  wageBudget: number; // thousands
  players: Player[];
  tactics: Tactics;
  isUser: boolean;
  stats: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    points: number;
  };
}

export interface Fixture {
  id: string;
  week: number;
  homeTeamId: string;
  awayTeamId: string;
  homeScore?: number;
  awayScore?: number;
  played: boolean;
  date: string;
}

export interface MatchEvent {
  minute: number;
  type: 'goal' | 'shot_saved' | 'yellow_card' | 'red_card' | 'woodwork' | 'sub' | 'key_moment' | 'injury';
  descriptionAr: string;
  descriptionEn: string;
  teamId: string;
  playerName?: string;
  playerNameAr?: string;
  subInName?: string;
  subOutName?: string;
  subInNameAr?: string;
  subOutNameAr?: string;
  isHome: boolean;
}

export interface MatchStatsSummary {
  homePossession: number;
  awayPossession: number;
  homeShots: number;
  awayShots: number;
  homeChances: number;
  awayChances: number;
}

export type InteractiveMomentType = 'one_on_one' | 'free_kick' | 'penalty' | 'defensive_tackle';

export interface InteractiveMoment {
  type: InteractiveMomentType;
  minute: number;
  attackerName: string;
  defenderOrKeeperName: string;
  isUserAttacking: boolean;
  distanceYard: number;
}

export interface PressQuestion {
  id: string;
  questionAr: string;
  questionEn: string;
  options: {
    textAr: string;
    textEn: string;
    moraleImpact: number;
    fanTrustImpact: number;
    boardTrustImpact: number;
    replyHeadlineAr: string;
    replyHeadlineEn: string;
  }[];
}

export interface SeasonOutcome {
  outcomeType: 'ucl' | 'uel' | 'uecl' | 'cwc' | 'supercup' | 'promoted' | 'relegated' | 'stayed';
  rank: number;
  totalTeams: number;
  previousLeagueId: string;
  nextLeagueId: string;
  qualifiedTournamentId: TournamentId | null;
  prizeMoney: number;
}

export interface YouthPlayer {
  id: string;
  firstName: string;
  lastName: string;
  nameAr: string;
  position: Position;
  age: number;
  nationality: string;
  flag: string;
  overall: number;
  potentialMin: number;
  potentialMax: number;
  heightWeight: string;
  preferredFoot: 'Right' | 'Left';
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
  upwardArrows?: {
    pace?: number;
    shooting?: number;
    passing?: number;
    dribbling?: number;
    defending?: number;
    physical?: number;
  };
  rolesCount: number;
  skillMoves: number;
  weakFoot: number;
  playStyles: string[];
  developmentPlan: string;
  developmentPlanAr: string;
  progressPct: number;
  etaWeeks: number;
  shirtNumber: number;
  seasonOvrDelta?: number;
  lastGrowthNoteAr?: string;
  lastGrowthNoteEn?: string;
}

export type YouthScoutDurationMonths = 3 | 6 | 9;
export type YouthScoutPositionFocus = 'ANY' | 'GK' | 'DEF' | 'MID' | 'ATT';

export interface YouthScoutMission {
  id: string;
  scoutName: string;
  scoutNameAr: string;
  experienceStars: number;
  judgmentStars: number;
  countryCode: string;
  countryNameEn: string;
  countryNameAr: string;
  flag: string;
  durationMonths: YouthScoutDurationMonths;
  remainingDays: number;
  totalDays: number;
  positionFocus: YouthScoutPositionFocus;
  status: 'idle' | 'scouting' | 'completed';
  discoveredPlayers: YouthPlayer[];
}

export type DifficultyLevel = 'easy' | 'normal' | 'hard' | 'legend';
export type BoardStrictness = 'lenient' | 'standard' | 'strict';

export interface BoardObjective {
  id: string;
  titleAr: string;
  titleEn: string;
  type: 'league_title' | 'top_finish' | 'continental_cup' | 'continental_final' | 'promotion';
  targetRank?: number;
  targetTournamentId?: TournamentId;
  achieved?: boolean;
}

export interface BoardMessage {
  id: string;
  week: number;
  season: number;
  type: 'contract' | 'warning' | 'praise' | 'sacked' | 'offer';
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  strictness?: BoardStrictness;
  read: boolean;
  timestamp: string;
}

export interface ClubJobOffer {
  id: string;
  clubId: string;
  clubName: string;
  clubNameAr: string;
  badge: string;
  color: string;
  secondaryColor: string;
  leagueId: string;
  leagueNameAr: string;
  leagueNameEn: string;
  clubRating: number;
  offeredBudget: number;
  salaryPerWeek: number;
  strictness: BoardStrictness;
  conditionAr: string;
  conditionEn: string;
  expiresWeek: number;
  reasonAr: string;
  reasonEn: string;
}

export interface BoardContract {
  clubId: string;
  season: number;
  strictness: BoardStrictness;
  primaryObjective: BoardObjective;
  secondaryObjective?: BoardObjective;
  signedAtWeek: number;
  status: 'active' | 'achieved' | 'failed_sacked';
}

export interface CareerSave {
  careerId?: string;
  lastPlayedAt?: number;
  managerName: string;
  userTeamId: string;
  selectedLeagueId?: string;
  currentSeason: number;
  currentWeek: number;
  totalWeeks: number;
  daysUntilMatch?: number;
  calendarDayOffset?: number;
  boardConfidence: number; // 0 - 100
  fanLoyalty: number; // 0 - 100
  language: 'ar' | 'en';
  difficulty: DifficultyLevel;
  teams: Team[];
  fixtures: Fixture[];
  news: {
    id: string;
    week: number;
    headlineAr: string;
    headlineEn: string;
    detailAr: string;
    detailEn: string;
    category: 'transfer' | 'match' | 'award' | 'board';
    timestamp: string;
  }[];
  historyTrophies: {
    season: number;
    trophyName: string;
    topScorer: string;
    topScorerGoals: number;
  }[];
  tournaments?: TournamentState[];
  qualifiedTournamentId?: TournamentId | null;
  lastSeasonOutcome?: SeasonOutcome;
  youthSquad?: YouthPlayer[];
  youthScouts?: YouthScoutMission[];
  boardContract?: BoardContract;
  boardMessages?: BoardMessage[];
  jobOffers?: ClubJobOffer[];
  outgoingOffers?: OutgoingTransferOffer[];
  incomingOffers?: IncomingTransferOffer[];
  outgoingLoanedPlayers?: Player[];
  worldClubOverrides?: Record<string, Team>;
}

export type TournamentId = 'ucl' | 'uel' | 'uecl' | 'cwc' | 'supercup';

export interface TournamentStandingRow {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export interface TournamentMatch {
  id: string;
  roundIndex: number;
  matchIndex: number;
  homeTeamId: string | null;
  awayTeamId: string | null;
  homeScore?: number;
  awayScore?: number;
  homePenalties?: number;
  awayPenalties?: number;
  winnerId?: string;
  played: boolean;
}

export interface TournamentRound {
  nameAr: string;
  nameEn: string;
  isLeaguePhase?: boolean;
  matches: TournamentMatch[];
}

export interface TournamentState {
  id: TournamentId;
  edition: number;
  active: boolean;
  userEntered: boolean;
  phase?: 'league' | 'knockout';
  leagueRoundCount?: number;
  leagueStandings?: TournamentStandingRow[];
  currentRoundIndex: number;
  championTeamId?: string;
  rounds: TournamentRound[];
}

export interface CompetitionMatchTheme {
  tournamentId: TournamentId;
  nameAr: string;
  nameEn: string;
  roundNameAr: string;
  roundNameEn: string;
  badge: string;
  accentColor: string;
  backdropImage?: string;
}

