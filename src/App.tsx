/**
 * eFootball Career Mode / Master League Simulator
 * @license Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Team, Player, Fixture, CareerSave, MatchEvent, MatchStatsSummary, Tactics, CustomClubConfig, TournamentId, TournamentState, CompetitionMatchTheme, YouthPlayer, YouthScoutMission, YouthScoutDurationMonths, YouthScoutPositionFocus, DifficultyLevel, BoardContract, BoardMessage, ClubJobOffer, OutgoingTransferOffer, IncomingTransferOffer, LoanInfo } from './types/game';
import { INITIAL_TEAMS, TRANSFER_MARKET_POOL, generateSeasonFixtures, PRESS_QUESTIONS, createCustomClubTeam } from './data/initialTeams';
import { EUROPEAN_AND_GLOBAL_TOURNAMENTS, getTournamentMeta, initializeCareerTournaments, createTournamentBracket, resolveTournamentRoundWithUserResult, getCupRoundTriggerWeek, simulateLeagueMatchScore } from './data/tournaments';
import { ALL_MASTER_TEAMS, buildNextSeasonTeams, evaluateSeasonOutcome, getLeagueMeta, sortLeagueStandings } from './data/leagueRules';
import { createInitialYouthSquad, createInitialYouthScouts, WORLD_SCOUTING_COUNTRIES, SCOUT_MISSION_OPTIONS, generateScoutedYouthPlayer, promoteYouthToSeniorPlayer, advanceYouthAcademyProgress, advanceYouthAcademyByMatchPerformance, YouthLevelUpAlert } from './data/youthAcademy';
import { alignPlayersToFormation, isLineupBadlyMisaligned } from './utils/formationSlots';
import { getDifficultyProfile, computeEffectiveMatchRating } from './utils/difficulty';
import { generateClubContract, generateContractBoardMessage, evaluateEndOfSeasonContract, generateIncomingClubOffers } from './utils/boardEngine';
import {
  evaluateOutgoingOffer,
  generateIncomingOffersForClub,
  getTransferWindowStatus
} from './utils/transferEngine';
import { applyMatchPerformanceProgression, reconcileMissingAiGoals } from './utils/playerProgression';
import { pickRealisticGoalScorer, pickYellowCardPlayer } from './utils/matchScorer';
import { isPlayerInjured, processPostMatchFatigueAndInjuries } from './utils/injuries';
import { soundService } from './services/sound';
import {
  auth,
  signInAsGuestSession,
  signInOrLinkWithFacebook,
  signInOrLinkWithGoogle,
  signOutFirebaseUser
} from './firebase';
import {
  deleteCloudCareer,
  hydrateCloudCareerToFullSave,
  loadCloudCareers,
  syncCareerSummaryToCloud,
  syncUserProfileToCloud
} from './services/cloudSync';
import { TitleScreen } from './components/TitleScreen';
import { AccountUiInfo, IntroSplashScreen, MainMenuScreen, SavedCareersScreen } from './components/OpeningScreens';
import { CareerHeader, CareerTab } from './components/CareerHeader';
import { ClubHub } from './components/ClubHub';
import { SquadTactics } from './components/SquadTactics';
import { TransferMarket } from './components/TransferMarket';
import { TrainingHub } from './components/TrainingHub';
import { CompetitionsHub } from './components/CompetitionsHub';
import { LeagueTable } from './components/LeagueTable';
import { MatchEngine } from './components/MatchEngine';
import { MatchSummaryModal } from './components/MatchSummaryModal';
import { MatchSimCountdownModal } from './components/MatchSimCountdownModal';
import { PressConference } from './components/PressConference';
import { SeasonTrophyModal } from './components/SeasonTrophyModal';
import { BoardInboxModal } from './components/BoardInboxModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LandscapeOnlyGuard, tryLockLandscapeOrientation } from './components/LandscapeOnlyGuard';
import { TrophyCeremony3D, TrophyCeremonyConfig, TrophyStyle } from './components/TrophyCeremony3D';

function resolveTrophyStyleForTournament(tid: TournamentId): TrophyStyle {
  if (tid === 'ucl') return 'ucl';
  if (tid === 'cwc' || tid === 'supercup') return 'premier';
  return 'chalice';
}

function resolveTrophyStyleForLeague(leagueId: string): TrophyStyle {
  if (
    leagueId === 'league_epl' ||
    leagueId === 'league_championship' ||
    leagueId === 'league_world' ||
    leagueId === 'league_world_2'
  ) {
    return 'premier';
  }
  return 'chalice';
}

const SAVE_KEY = 'efootball_career_save_v1';
const SAVES_LIST_KEY = 'efootball_career_saves_list_v1';
const IN_GAME_ORANGE_BG = '/assets/backgrounds/career_bg_orange.jpg';

export default function App() {
  const [gameState, setGameState] = useState<'INTRO' | 'MAIN_MENU' | 'SAVED_CAREERS' | 'TITLE' | 'CAREER' | 'MATCH' | 'SEASON_FINALE'>('INTRO');
  const [activeTab, setActiveTab] = useState<CareerTab>('hub');
  const [hasExistingSave, setHasExistingSave] = useState<boolean>(false);
  const [savedCareers, setSavedCareers] = useState<CareerSave[]>([]);
  const [activeCareerId, setActiveCareerId] = useState<string>('career_default');
  const [openCustomClubOnTitle, setOpenCustomClubOnTitle] = useState<boolean>(false);
  const [savedSummary, setSavedSummary] = useState<{
    teamNameAr: string;
    teamNameEn: string;
    season: number;
    week: number;
  } | null>(null);

  // Account & Cloud Auth State (Google, Facebook, Guest)
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [localGuestActive, setLocalGuestActive] = useState<boolean>(() => {
    try {
      return localStorage.getItem('efootball_guest_mode') === '1';
    } catch {
      return false;
    }
  });
  const [authLoading, setAuthLoading] = useState<'google' | 'facebook' | 'guest' | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const cloudSyncTimerRef = useRef<number | null>(null);

  // Career state
  const [managerName, setManagerName] = useState<string>('يحيى جودة');
  const [userTeamId, setUserTeamId] = useState<string>('team_madrid');
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>('league_saudi');
  const [currentSeason, setCurrentSeason] = useState<number>(1);
  const [currentWeek, setCurrentWeek] = useState<number>(1);
  const [totalWeeks, setTotalWeeks] = useState<number>(14);
  const [daysUntilMatch, setDaysUntilMatch] = useState<number>(3);
  const [calendarDayOffset, setCalendarDayOffset] = useState<number>(0);
  const [isAutoAdvancingDays, setIsAutoAdvancingDays] = useState<boolean>(false);
  const [boardConfidence, setBoardConfidence] = useState<number>(85);
  const [fanLoyalty, setFanLoyalty] = useState<number>(88);
  const [language, setLanguage] = useState<'ar' | 'en'>('ar');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('hard');
  const [teams, setTeams] = useState<Team[]>(INITIAL_TEAMS);
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [availableMarketPlayers, setAvailableMarketPlayers] = useState<Player[]>(TRANSFER_MARKET_POOL);
  const [news, setNews] = useState<CareerSave['news']>([]);
  const [tournaments, setTournaments] = useState<TournamentState[]>([]);
  const [qualifiedTournamentId, setQualifiedTournamentId] = useState<TournamentId | null>(null);
  const [historyTrophies, setHistoryTrophies] = useState<CareerSave['historyTrophies']>([]);
  const [youthSquad, setYouthSquad] = useState<YouthPlayer[]>(() => createInitialYouthSquad());
  const [youthScouts, setYouthScouts] = useState<YouthScoutMission[]>(() => createInitialYouthScouts());
  const [boardContract, setBoardContract] = useState<BoardContract | undefined>(undefined);
  const [boardMessages, setBoardMessages] = useState<BoardMessage[]>([]);
  const [jobOffers, setJobOffers] = useState<ClubJobOffer[]>([]);
  const [outgoingOffers, setOutgoingOffers] = useState<OutgoingTransferOffer[]>([]);
  const [incomingOffers, setIncomingOffers] = useState<IncomingTransferOffer[]>([]);
  const [outgoingLoanedPlayers, setOutgoingLoanedPlayers] = useState<Player[]>([]);
  const [worldClubOverrides, setWorldClubOverrides] = useState<Record<string, Team>>({});
  const [isBoardInboxOpen, setIsBoardInboxOpen] = useState(false);
  const [boardInboxInitialTab, setBoardInboxInitialTab] = useState<'messages' | 'offers'>('messages');
  const [isCupModalOpen, setIsCupModalOpen] = useState(false);
  
  // In-Match & 10-Second Simulation state
  const [activeMatchFixture, setActiveMatchFixture] = useState<Fixture | null>(null);
  const [activeTournamentMatch, setActiveTournamentMatch] = useState<{
    tournamentId: TournamentId;
    matchId: string;
    fixture: Fixture;
    competitionTheme: CompetitionMatchTheme | null;
  } | null>(null);
  const [pendingSimMatch, setPendingSimMatch] = useState<{
    fixture: Fixture;
    homeTeam: Team;
    awayTeam: Team;
    homeScore: number;
    awayScore: number;
    events: MatchEvent[];
    stats?: MatchStatsSummary;
    cupContext?: {
      tournamentId: TournamentId;
      matchId: string;
      fixture: Fixture;
      competitionTheme: CompetitionMatchTheme | null;
    } | null;
  } | null>(null);
  const [lastMatchResult, setLastMatchResult] = useState<{
    homeScore: number;
    awayScore: number;
    events: MatchEvent[];
    stats?: MatchStatsSummary;
    homeTeamId: string;
    awayTeamId: string;
    isCup?: boolean;
    competitionTheme?: CompetitionMatchTheme | null;
    wonTrophyConfig?: TrophyCeremonyConfig | null;
  } | null>(null);

  const [activeTrophyCelebration, setActiveTrophyCelebration] = useState<TrophyCeremonyConfig | null>(null);
  const [postTrophySeasonFinalePending, setPostTrophySeasonFinalePending] = useState(false);

  // Press Conference Modal state
  const [isPressOpen, setIsPressOpen] = useState(false);
  const [currentPressQuestion, setCurrentPressQuestion] = useState(PRESS_QUESTIONS[0]);

  // Helper to update summary banner from latest career
  const syncSavedSummaryFromList = (list: CareerSave[]) => {
    setSavedCareers(list);
    setHasExistingSave(list.length > 0);
    const latest = list[0];
    if (!latest) {
      setSavedSummary(null);
      return;
    }
    const savedTeam = latest.teams?.find(t => t.id === latest.userTeamId) || latest.teams?.[0];
    if (savedTeam) {
      setSavedSummary({
        teamNameAr: savedTeam.nameAr,
        teamNameEn: savedTeam.name,
        season: latest.currentSeason || 1,
        week: latest.currentWeek || 1
      });
    } else {
      setSavedSummary(null);
    }
  };

  // Check saved careers list (and migrate legacy single save if present) on initial mount
  useEffect(() => {
    try {
      let list: CareerSave[] = [];
      const listRaw = localStorage.getItem(SAVES_LIST_KEY);
      if (listRaw) {
        const parsedList = JSON.parse(listRaw);
        if (Array.isArray(parsedList)) {
          list = parsedList
            .filter(item => item && Array.isArray(item.teams) && item.teams.length > 0)
            .map((item, idx) => ({
              ...item,
              careerId: item.careerId || `career_${item.userTeamId || 'club'}_${idx + 1}`,
              lastPlayedAt: item.lastPlayedAt || Date.now() - idx * 1000
            }));
        }
      }

      const savedRaw = localStorage.getItem(SAVE_KEY);
      if (list.length === 0 && savedRaw) {
        const parsed: CareerSave = JSON.parse(savedRaw);
        if (parsed && Array.isArray(parsed.teams) && parsed.teams.length > 0) {
          const migrated: CareerSave = {
            ...parsed,
            careerId: parsed.careerId || `career_${parsed.userTeamId || 'legacy'}_1`,
            lastPlayedAt: parsed.lastPlayedAt || Date.now()
          };
          list = [migrated];
          localStorage.setItem(SAVES_LIST_KEY, JSON.stringify(list));
        }
      }

      list.sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0));
      syncSavedSummaryFromList(list);
    } catch {
      // ignore
    }
  }, []);

  // Subscribe to Firebase Auth readiness & sync cloud profile + careers
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async user => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) return;
      try {
        await syncUserProfileToCloud(user);
      } catch {
        // handled/logged inside syncUserProfileToCloud
      }

      if (!user.isAnonymous) {
        try {
          const cloudList = await loadCloudCareers(user.uid);
          if (cloudList.length > 0) {
            setSavedCareers(prev => {
              const mergedMap = new Map<string, CareerSave>();
              prev.forEach(item => {
                if (item.careerId) mergedMap.set(item.careerId, item);
              });
              cloudList.forEach(cloudRec => {
                const existing = mergedMap.get(cloudRec.careerId);
                if (!existing || (cloudRec.lastPlayedAt || 0) > (existing.lastPlayedAt || 0)) {
                  mergedMap.set(cloudRec.careerId, hydrateCloudCareerToFullSave(cloudRec, INITIAL_TEAMS));
                }
              });
              const merged = Array.from(mergedMap.values()).sort(
                (a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0)
              );
              try {
                localStorage.setItem(SAVES_LIST_KEY, JSON.stringify(merged));
              } catch {
                // ignore
              }
              setHasExistingSave(merged.length > 0);
              const latest = merged[0];
              if (latest) {
                const savedTeam = latest.teams?.find(t => t.id === latest.userTeamId) || latest.teams?.[0];
                if (savedTeam) {
                  setSavedSummary({
                    teamNameAr: savedTeam.nameAr,
                    teamNameEn: savedTeam.name,
                    season: latest.currentSeason || 1,
                    week: latest.currentWeek || 1
                  });
                }
              }
              return merged;
            });
          }
        } catch {
          // ignore if offline or rules still syncing
        }
      }
    });
    return () => {
      unsubscribe();
      if (cloudSyncTimerRef.current) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, []);

  const accountUi: AccountUiInfo = useMemo(() => {
    if (firebaseUser) {
      if (firebaseUser.isAnonymous) {
        return {
          status: 'guest',
          displayName: language === 'ar' ? 'ضيف' : 'Guest'
        };
      }
      const pid = firebaseUser.providerData?.[0]?.providerId;
      return {
        status: pid === 'facebook.com' ? 'facebook' : 'google',
        displayName: firebaseUser.displayName || firebaseUser.email || (language === 'ar' ? 'مدرب' : 'Manager'),
        email: firebaseUser.email,
        photoUrl: firebaseUser.photoURL
      };
    }
    if (localGuestActive) {
      return {
        status: 'guest',
        displayName: language === 'ar' ? 'ضيف' : 'Guest'
      };
    }
    return { status: 'signed_out' };
  }, [firebaseUser, localGuestActive, language]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthLoading('google');
    try {
      const user = await signInOrLinkWithGoogle();
      try {
        localStorage.removeItem('efootball_guest_mode');
      } catch {
        // ignore
      }
      setLocalGuestActive(false);
      await syncUserProfileToCloud(user).catch(() => {});
      soundService.playSuccess();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else {
        setAuthError(
          language === 'ar'
            ? 'تعذّر ربط حساب جوجل حالياً. تأكد من السماح بالنوافذ المنبثقة وحاول مرة أخرى.'
            : 'Could not connect Google account. Allow popups and try again.'
        );
      }
    } finally {
      setAuthLoading(null);
    }
  };

  const handleFacebookLogin = async () => {
    setAuthError(null);
    setAuthLoading('facebook');
    try {
      const user = await signInOrLinkWithFacebook();
      try {
        localStorage.removeItem('efootball_guest_mode');
      } catch {
        // ignore
      }
      setLocalGuestActive(false);
      await syncUserProfileToCloud(user).catch(() => {});
      soundService.playSuccess();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/operation-not-allowed' || code === 'auth/unauthorized-domain') {
        setAuthError(
          language === 'ar'
            ? 'لتفعيل ربط فيسبوك، يرجى تفعيل مزوّد Facebook في Firebase Console (Authentication -> Sign-in method -> Facebook) وإضافة App ID و App Secret. يمكنك الربط بجوجل أو الدخول كضيف الآن.'
            : 'Enable Facebook in Firebase Console (Authentication -> Sign-in method -> Facebook) with your App ID & Secret. Google Sign-In and Guest Mode work immediately.'
        );
      } else {
        setAuthError(
          language === 'ar'
            ? 'تعذّر إتمام تسجيل فيسبوك. تأكد من تفعيل الإعدادات أو استخدم جوجل / الدخول كضيف.'
            : 'Facebook sign-in could not complete. Try Google or Guest Mode.'
        );
      }
    } finally {
      setAuthLoading(null);
    }
  };

  const handleGuestLogin = async () => {
    setAuthError(null);
    setAuthLoading('guest');
    try {
      await signInAsGuestSession();
      try {
        localStorage.setItem('efootball_guest_mode', '1');
      } catch {
        // ignore
      }
      setLocalGuestActive(true);
      soundService.playSuccess();
      setGameState('MAIN_MENU');
    } finally {
      setAuthLoading(null);
    }
  };

  const handleSignOutAccount = async () => {
    setAuthError(null);
    try {
      await signOutFirebaseUser();
      localStorage.removeItem('efootball_guest_mode');
    } catch {
      // ignore
    }
    setLocalGuestActive(false);
  };

  // Save career state helper (upserts active career into multi-club saves list)
  const saveCareer = (updatedSave: Partial<CareerSave>) => {
    try {
      const resolvedCareerId = updatedSave.careerId ?? activeCareerId;
      const currentSave: CareerSave = {
        careerId: resolvedCareerId,
        lastPlayedAt: Date.now(),
        managerName: updatedSave.managerName ?? managerName,
        userTeamId: updatedSave.userTeamId ?? userTeamId,
        selectedLeagueId: updatedSave.selectedLeagueId ?? selectedLeagueId,
        currentSeason: updatedSave.currentSeason ?? currentSeason,
        currentWeek: updatedSave.currentWeek ?? currentWeek,
        totalWeeks: updatedSave.totalWeeks ?? totalWeeks,
        daysUntilMatch: updatedSave.daysUntilMatch ?? daysUntilMatch,
        calendarDayOffset: updatedSave.calendarDayOffset ?? calendarDayOffset,
        boardConfidence: updatedSave.boardConfidence ?? boardConfidence,
        fanLoyalty: updatedSave.fanLoyalty ?? fanLoyalty,
        language: updatedSave.language ?? language,
        difficulty: updatedSave.difficulty ?? difficulty,
        teams: updatedSave.teams ?? teams,
        fixtures: updatedSave.fixtures ?? fixtures,
        news: updatedSave.news ?? news,
        historyTrophies: updatedSave.historyTrophies ?? historyTrophies,
        tournaments: updatedSave.tournaments ?? tournaments,
        qualifiedTournamentId:
          updatedSave.qualifiedTournamentId !== undefined
            ? updatedSave.qualifiedTournamentId
            : qualifiedTournamentId,
        youthSquad: updatedSave.youthSquad ?? youthSquad,
        youthScouts: updatedSave.youthScouts ?? youthScouts,
        boardContract: updatedSave.boardContract !== undefined ? updatedSave.boardContract : boardContract,
        boardMessages: updatedSave.boardMessages ?? boardMessages,
        jobOffers: updatedSave.jobOffers ?? jobOffers,
        outgoingOffers: updatedSave.outgoingOffers ?? outgoingOffers,
        incomingOffers: updatedSave.incomingOffers ?? incomingOffers,
        outgoingLoanedPlayers: updatedSave.outgoingLoanedPlayers ?? outgoingLoanedPlayers,
        worldClubOverrides: updatedSave.worldClubOverrides ?? worldClubOverrides
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(currentSave));

      setSavedCareers(prev => {
        const filtered = prev.filter(item => item.careerId !== resolvedCareerId);
        const nextList = [currentSave, ...filtered].sort(
          (a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0)
        );
        try {
          localStorage.setItem(SAVES_LIST_KEY, JSON.stringify(nextList));
        } catch {
          // ignore storage quota
        }
        return nextList;
      });
      setHasExistingSave(true);
      const savedTeam = currentSave.teams?.find(t => t.id === currentSave.userTeamId) || currentSave.teams?.[0];
      if (savedTeam) {
        setSavedSummary({
          teamNameAr: savedTeam.nameAr,
          teamNameEn: savedTeam.name,
          season: currentSave.currentSeason || 1,
          week: currentSave.currentWeek || 1
        });
      }

      if (authReady && firebaseUser) {
        const uid = firebaseUser.uid;
        if (cloudSyncTimerRef.current) {
          window.clearTimeout(cloudSyncTimerRef.current);
        }
        cloudSyncTimerRef.current = window.setTimeout(() => {
          syncCareerSummaryToCloud(uid, currentSave).catch(() => {});
        }, 1500);
      }
    } catch {
      // storage quota or incognito
    }
  };

  // Start a fresh new career
  const handleStartNewCareer = (
    teamId: string,
    mgrName: string,
    diff: DifficultyLevel
  ) => {
    const chosenTeam = INITIAL_TEAMS.find(t => t.id === teamId);
    const targetLeague = chosenTeam?.leagueId || 'league_saudi';
    setSelectedLeagueId(targetLeague);

    // Keep all teams from the chosen league
    const leagueTeams = (JSON.parse(JSON.stringify(INITIAL_TEAMS)) as Team[])
      .filter(t => t.leagueId === targetLeague);

    leagueTeams.forEach(t => {
      t.isUser = t.id === teamId;
    });

    const generatedFixtures = generateSeasonFixtures(leagueTeams);
    const seasonWeeks = generatedFixtures.length > 0 ? Math.max(...generatedFixtures.map(f => f.week)) : 10;

    const initialNews: CareerSave['news'] = [
      {
        id: 'news_1',
        week: 1,
        headlineAr: `رسمياً: تعيين ${mgrName} مديراً فنياً جديداً للنادي!`,
        headlineEn: `Official: ${mgrName} appointed as new Manager!`,
        detailAr: 'أعلنت إدارة النادي اليوم تعيين المدرب رسمياً وحددت شروط العقد للموسم الجديد.',
        detailEn: 'The club board unveiled the new manager with official contract objectives for the campaign.',
        category: 'board',
        timestamp: 'اليوم'
      }
    ];

    const userClubObj = leagueTeams.find(t => t.id === teamId) || leagueTeams[0];
    const pool = [...leagueTeams, ...ALL_MASTER_TEAMS.filter(it => !leagueTeams.some(lt => lt.id === it.id))];
    const initTournaments = initializeCareerTournaments(userClubObj, pool, null, 1);

    const diffProfile = getDifficultyProfile(diff);
    const initContract = generateClubContract(userClubObj, targetLeague, 1, diff, null, initTournaments);
    const initBoardMsg = generateContractBoardMessage(userClubObj, initContract, mgrName, 1);

    const newCareerId = `career_${teamId}_${Date.now()}`;
    setActiveCareerId(newCareerId);
    setUserTeamId(teamId);
    setManagerName(mgrName);
    setDifficulty(diff);
    setCurrentSeason(1);
    setCurrentWeek(1);
    setTotalWeeks(seasonWeeks);
    setDaysUntilMatch(3);
    setCalendarDayOffset(0);
    setIsAutoAdvancingDays(false);
    setBoardConfidence(diffProfile.initialBoard);
    setFanLoyalty(85);
    setTeams(leagueTeams);
    setFixtures(generatedFixtures);
    const freshYouth = createInitialYouthSquad();
    const freshScouts = createInitialYouthScouts();
    setNews(initialNews);
    setTournaments(initTournaments);
    setQualifiedTournamentId(null);
    setHistoryTrophies([]);
    setYouthSquad(freshYouth);
    setYouthScouts(freshScouts);
    setBoardContract(initContract);
    setBoardMessages([initBoardMsg]);
    setJobOffers([]);
    setOutgoingOffers([]);
    setIncomingOffers([]);
    const initialOverrides: Record<string, Team> = {};
    leagueTeams.forEach(t => {
      initialOverrides[t.id] = { ...t, isUser: t.id === teamId };
    });

    setOutgoingLoanedPlayers([]);
    setWorldClubOverrides(initialOverrides);
    setAvailableMarketPlayers(TRANSFER_MARKET_POOL);
    setGameState('CAREER');
    setActiveTab('hub');
    setBoardInboxInitialTab('messages');
    setIsBoardInboxOpen(true);

    saveCareer({
      careerId: newCareerId,
      managerName: mgrName,
      userTeamId: teamId,
      selectedLeagueId: targetLeague,
      difficulty: diff,
      currentSeason: 1,
      currentWeek: 1,
      totalWeeks: seasonWeeks,
      daysUntilMatch: 3,
      calendarDayOffset: 0,
      boardConfidence: diffProfile.initialBoard,
      fanLoyalty: 85,
      teams: leagueTeams,
      fixtures: generatedFixtures,
      news: initialNews,
      tournaments: initTournaments,
      qualifiedTournamentId: null,
      historyTrophies: [],
      youthSquad: freshYouth,
      youthScouts: freshScouts,
      boardContract: initContract,
      boardMessages: [initBoardMsg],
      jobOffers: [],
      outgoingOffers: [],
      incomingOffers: [],
      outgoingLoanedPlayers: [],
      worldClubOverrides: initialOverrides
    });
  };

  // Start new career with a custom-created club and custom budget
  const handleCreateCustomClub = (
    config: CustomClubConfig,
    mgrName: string,
    diff: DifficultyLevel
  ) => {
    const targetLeague = config.targetLeagueId || 'league_saudi';
    setSelectedLeagueId(targetLeague);

    const customTeam = createCustomClubTeam(config);
    // Opponents from the selected target league
    const cpuTeams = (JSON.parse(JSON.stringify(INITIAL_TEAMS)) as Team[])
      .filter(t => t.leagueId === targetLeague)
      .slice(0, 5) // 1 user custom club + 5 league powerhouses = 6 teams
      .map(t => ({ ...t, isUser: false }));

    const freshTeams = [customTeam, ...cpuTeams];
    const generatedFixtures = generateSeasonFixtures(freshTeams);
    const seasonWeeks = generatedFixtures.length > 0 ? Math.max(...generatedFixtures.map(f => f.week)) : 10;

    const initialNews: CareerSave['news'] = [
      {
        id: 'news_custom_1',
        week: 1,
        headlineAr: `رسمياً: تأسيس نادي ${config.nameAr} برئاسة وتدريب ${mgrName}!`,
        headlineEn: `Official: ${config.name} founded under manager ${mgrName}!`,
        detailAr: `انطلق النادي الجديد رسمياً في الدوري بميزانية تعاقدات ضخمة تبلغ €${config.transferBudget}M.`,
        detailEn: `The newly founded club entered the league with a war chest of €${config.transferBudget}M.`,
        category: 'board',
        timestamp: 'اليوم'
      }
    ];

    const pool = [...freshTeams, ...ALL_MASTER_TEAMS.filter(it => !freshTeams.some(ft => ft.id === it.id))];
    const initTournaments = initializeCareerTournaments(customTeam, pool, null, 1);

    const diffProfile = getDifficultyProfile(diff);
    const initContract = generateClubContract(customTeam, targetLeague, 1, diff, null, initTournaments);
    const initBoardMsg = generateContractBoardMessage(customTeam, initContract, mgrName, 1);

    const newCareerId = `career_${customTeam.id}_${Date.now()}`;
    setActiveCareerId(newCareerId);
    setUserTeamId(customTeam.id);
    setManagerName(mgrName);
    setDifficulty(diff);
    setCurrentSeason(1);
    setCurrentWeek(1);
    setTotalWeeks(seasonWeeks);
    setDaysUntilMatch(3);
    setCalendarDayOffset(0);
    setIsAutoAdvancingDays(false);
    setBoardConfidence(diffProfile.initialBoard);
    setFanLoyalty(90);
    setTeams(freshTeams);
    setFixtures(generatedFixtures);
    const freshYouth = createInitialYouthSquad();
    const freshScouts = createInitialYouthScouts();
    setNews(initialNews);
    setTournaments(initTournaments);
    setQualifiedTournamentId(null);
    setHistoryTrophies([]);
    setYouthSquad(freshYouth);
    setYouthScouts(freshScouts);
    setBoardContract(initContract);
    setBoardMessages([initBoardMsg]);
    setJobOffers([]);
    setOutgoingOffers([]);
    setIncomingOffers([]);
    const initialOverrides: Record<string, Team> = {};
    freshTeams.forEach(t => {
      initialOverrides[t.id] = { ...t, isUser: t.id === customTeam.id };
    });

    setOutgoingLoanedPlayers([]);
    setWorldClubOverrides(initialOverrides);
    setAvailableMarketPlayers(TRANSFER_MARKET_POOL);
    setGameState('CAREER');
    setActiveTab('hub');
    setBoardInboxInitialTab('messages');
    setIsBoardInboxOpen(true);

    saveCareer({
      careerId: newCareerId,
      managerName: mgrName,
      userTeamId: customTeam.id,
      selectedLeagueId: targetLeague,
      difficulty: diff,
      currentSeason: 1,
      currentWeek: 1,
      totalWeeks: seasonWeeks,
      daysUntilMatch: 3,
      calendarDayOffset: 0,
      boardConfidence: diffProfile.initialBoard,
      fanLoyalty: 90,
      teams: freshTeams,
      fixtures: generatedFixtures,
      news: initialNews,
      tournaments: initTournaments,
      qualifiedTournamentId: null,
      historyTrophies: [],
      youthSquad: freshYouth,
      youthScouts: freshScouts,
      boardContract: initContract,
      boardMessages: [initBoardMsg],
      jobOffers: [],
      outgoingOffers: [],
      incomingOffers: [],
      outgoingLoanedPlayers: [],
      worldClubOverrides: initialOverrides
    });
  };

  // Delete a specific saved career slot
  const handleDeleteSavedCareer = (careerId: string) => {
    const nextList = savedCareers.filter(item => item.careerId !== careerId);
    try {
      localStorage.setItem(SAVES_LIST_KEY, JSON.stringify(nextList));
      if (nextList[0]) {
        localStorage.setItem(SAVE_KEY, JSON.stringify(nextList[0]));
      } else {
        localStorage.removeItem(SAVE_KEY);
      }
    } catch {
      // ignore
    }
    syncSavedSummaryFromList(nextList);
    if (authReady && firebaseUser) {
      deleteCloudCareer(firebaseUser.uid, careerId).catch(() => {});
    }
  };

  // Continue selected or latest saved career
  const handleContinueCareer = (targetCareerId?: string) => {
    try {
      let parsed: CareerSave | undefined = targetCareerId
        ? savedCareers.find(item => item.careerId === targetCareerId)
        : savedCareers[0];

      if (!parsed) {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          parsed = JSON.parse(raw);
        }
      }

      if (parsed) {
        if (!Array.isArray(parsed.teams) || parsed.teams.length === 0) {
          handleStartNewCareer('team_madrid', 'يحيى جودة', 'normal');
          return;
        }
        const resolvedCid = parsed.careerId || targetCareerId || `career_${parsed.userTeamId}_1`;
        setActiveCareerId(resolvedCid);
        const normalizedTeams: Team[] = parsed.teams.map(t => {
          const masterMatch = ALL_MASTER_TEAMS.find(m => m.id === t.id);
          const baseTactics: Tactics = t.tactics || {
            formation: '4-3-3',
            mentality: 'balanced',
            playStyle: 'possession',
            pressingHigh: false,
            tempo: 'standard'
          };
          const rawPlayers = Array.isArray(t.players) ? t.players : [];
          const shouldAutoFix =
            !baseTactics.isFreeFormMode &&
            isLineupBadlyMisaligned(rawPlayers, baseTactics.formation, baseTactics.customPlayerRoles);
          const builtTeam: Team = {
            ...t,
            badge: masterMatch?.badge || t.badge,
            players: shouldAutoFix
              ? alignPlayersToFormation(
                  rawPlayers,
                  baseTactics.formation,
                  baseTactics.customPlayerRoles,
                  true
                )
              : rawPlayers,
            stats: t.stats || { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
            tactics: baseTactics
          };
          return t.id !== parsed.userTeamId ? reconcileMissingAiGoals(builtTeam) : builtTeam;
        });
        const resolvedUserTeam =
          normalizedTeams.find(t => t.id === parsed.userTeamId) || normalizedTeams[0];
        setUserTeamId(resolvedUserTeam.id);
        setManagerName(parsed.managerName || 'يحيى جودة');
        if (parsed.selectedLeagueId) {
          setSelectedLeagueId(parsed.selectedLeagueId);
        } else if (resolvedUserTeam.leagueId) {
          setSelectedLeagueId(resolvedUserTeam.leagueId);
        }
        setCurrentSeason(parsed.currentSeason || 1);
        setCurrentWeek(parsed.currentWeek || 1);
        setTotalWeeks(parsed.totalWeeks || 14);
        setDaysUntilMatch(typeof parsed.daysUntilMatch === 'number' ? parsed.daysUntilMatch : 3);
        setIsAutoAdvancingDays(false);
        setCalendarDayOffset(
          typeof parsed.calendarDayOffset === 'number'
            ? parsed.calendarDayOffset
            : Math.max(0, ((parsed.currentWeek || 1) - 1) * 4)
        );
        setBoardConfidence(typeof parsed.boardConfidence === 'number' ? parsed.boardConfidence : 85);
        setFanLoyalty(typeof parsed.fanLoyalty === 'number' ? parsed.fanLoyalty : 88);
        setLanguage(parsed.language || 'ar');
        setDifficulty(parsed.difficulty || 'normal');
        const pool = [...normalizedTeams, ...ALL_MASTER_TEAMS.filter(it => !normalizedTeams.some(nt => nt.id === it.id))];
        const savedQual = parsed.qualifiedTournamentId ?? null;
        const restoredTournaments =
          Array.isArray(parsed.tournaments) && parsed.tournaments.length > 0
            ? parsed.tournaments.map(st => {
                const meta = getTournamentMeta(st.id);
                if (
                  meta &&
                  meta.leaguePhaseRounds > 0 &&
                  !st.leagueStandings &&
                  st.currentRoundIndex === 0
                ) {
                  return createTournamentBracket(
                    meta,
                    resolvedUserTeam,
                    pool,
                    st.userEntered,
                    st.edition || parsed.currentSeason || 1,
                    savedQual
                  );
                }
                return st;
              })
            : initializeCareerTournaments(resolvedUserTeam, pool, savedQual, parsed.currentSeason || 1);
        setTeams(normalizedTeams);
        setFixtures(Array.isArray(parsed.fixtures) ? parsed.fixtures : []);
        const seenNewsIds = new Set<string>();
        const normalizedNews = (Array.isArray(parsed.news) ? parsed.news : []).map((n, idx) => {
          const baseId = n?.id || `news_legacy_${idx}`;
          const uniqueId = seenNewsIds.has(baseId) ? `${baseId}_${idx}` : baseId;
          seenNewsIds.add(uniqueId);
          return uniqueId === n.id ? n : { ...n, id: uniqueId };
        });
        setNews(normalizedNews);
        setTournaments(restoredTournaments);
        setYouthSquad(
          Array.isArray(parsed.youthSquad) && parsed.youthSquad.length > 0
            ? parsed.youthSquad
            : createInitialYouthSquad()
        );
        setYouthScouts(
          Array.isArray(parsed.youthScouts) && parsed.youthScouts.length > 0
            ? parsed.youthScouts
            : createInitialYouthScouts()
        );
        setQualifiedTournamentId(savedQual);
        setHistoryTrophies(Array.isArray(parsed.historyTrophies) ? parsed.historyTrophies : []);

        const restoredDiff: DifficultyLevel = parsed.difficulty || 'normal';
        const restoredContract =
          parsed.boardContract ||
          generateClubContract(
            resolvedUserTeam,
            parsed.selectedLeagueId || resolvedUserTeam.leagueId || 'league_saudi',
            parsed.currentSeason || 1,
            restoredDiff,
            savedQual,
            restoredTournaments
          );
        const restoredMessages =
          Array.isArray(parsed.boardMessages) && parsed.boardMessages.length > 0
            ? parsed.boardMessages
            : [
                generateContractBoardMessage(
                  resolvedUserTeam,
                  restoredContract,
                  parsed.managerName || 'يحيى جودة',
                  parsed.currentWeek || 1
                )
              ];
        setBoardContract(restoredContract);
        setBoardMessages(restoredMessages);
        setJobOffers(Array.isArray(parsed.jobOffers) ? parsed.jobOffers : []);
        setOutgoingOffers(Array.isArray(parsed.outgoingOffers) ? parsed.outgoingOffers : []);
        setIncomingOffers(Array.isArray(parsed.incomingOffers) ? parsed.incomingOffers : []);
        setOutgoingLoanedPlayers(
          Array.isArray(parsed.outgoingLoanedPlayers) ? parsed.outgoingLoanedPlayers : []
        );
        const restoredOverrides: Record<string, Team> = {};
        if (parsed.worldClubOverrides && typeof parsed.worldClubOverrides === 'object') {
          Object.entries(parsed.worldClubOverrides).forEach(([cid, clubObj]) => {
            if (clubObj && Array.isArray(clubObj.players)) {
              const masterMatch = ALL_MASTER_TEAMS.find(m => m.id === cid);
              const cleaned = {
                ...clubObj,
                isUser: cid === resolvedUserTeam.id,
                badge: masterMatch?.badge || clubObj.badge
              };
              restoredOverrides[cid] = cid !== resolvedUserTeam.id ? reconcileMissingAiGoals(cleaned) : cleaned;
            }
          });
        }
        normalizedTeams.forEach(nt => {
          restoredOverrides[nt.id] = { ...nt, isUser: nt.id === resolvedUserTeam.id };
        });
        setWorldClubOverrides(restoredOverrides);

        const ownedIds = new Set<string>();
        Object.values(restoredOverrides).forEach(club => {
          club.players.forEach(p => ownedIds.add(p.id));
        });
        setAvailableMarketPlayers(TRANSFER_MARKET_POOL.filter(p => !ownedIds.has(p.id)));
        setIsBoardInboxOpen(restoredContract.status === 'failed_sacked');

        setGameState('CAREER');
        setActiveTab('hub');
      }
    } catch {
      handleStartNewCareer('team_madrid', 'يحيى جودة', 'hard');
    }
  };

  const userTeam = teams.find(t => t.id === userTeamId) || teams[0];
  const allTeamsPool = useMemo(() => {
    const map = new Map<string, Team>();
    ALL_MASTER_TEAMS.forEach(t => map.set(t.id, t));
    Object.values(worldClubOverrides).forEach(t => map.set(t.id, t));
    teams.forEach(t => map.set(t.id, t));
    return Array.from(map.values());
  }, [teams, worldClubOverrides]);

  const transferWindow = useMemo(
    () => getTransferWindowStatus(currentWeek, totalWeeks),
    [currentWeek, totalWeeks]
  );

  // Active qualified European / Continental tournament for this season
  const activeUserTournament = useMemo(
    () => tournaments.find(t => t.userEntered && t.active) || null,
    [tournaments]
  );

  const activeCupMeta = useMemo(
    () =>
      activeUserTournament
        ? EUROPEAN_AND_GLOBAL_TOURNAMENTS.find(m => m.id === activeUserTournament.id) || null
        : null,
    [activeUserTournament]
  );

  const activeCupRound = activeUserTournament
    ? activeUserTournament.rounds[activeUserTournament.currentRoundIndex]
    : undefined;

  const pendingUserCupMatch = activeCupRound
    ? activeCupRound.matches.find(
        m => !m.played && (m.homeTeamId === userTeamId || m.awayTeamId === userTeamId)
      )
    : undefined;

  const isCupMatchDueNow = Boolean(
    activeUserTournament &&
      pendingUserCupMatch &&
      currentWeek >=
        getCupRoundTriggerWeek(
          activeUserTournament.currentRoundIndex,
          activeUserTournament.rounds.length,
          totalWeeks
        )
  );

  const cupOpponentTeam = pendingUserCupMatch
    ? allTeamsPool.find(
        t =>
          t.id ===
          (pendingUserCupMatch.homeTeamId === userTeamId
            ? pendingUserCupMatch.awayTeamId
            : pendingUserCupMatch.homeTeamId)
      )
    : undefined;

  const activeCupContext =
    activeUserTournament && activeCupMeta && activeCupRound && cupOpponentTeam
      ? {
          tournamentId: activeUserTournament.id,
          tournamentNameAr: activeCupMeta.nameAr,
          tournamentNameEn: activeCupMeta.name,
          roundNameAr: activeCupRound.nameAr,
          roundNameEn: activeCupRound.nameEn,
          badge: activeCupMeta.badge,
          accentColor: activeCupMeta.accentColor,
          backdropImage: activeCupMeta.backdropImage,
          opponent: cupOpponentTeam,
          isDueNow: isCupMatchDueNow
        }
      : null;

  // Find next league fixture for the user
  const nextFixture = fixtures.find(
    f => !f.played && (f.homeTeamId === userTeamId || f.awayTeamId === userTeamId)
  );

  const opponentTeam = nextFixture
    ? teams.find(t => t.id === (nextFixture.homeTeamId === userTeamId ? nextFixture.awayTeamId : nextFixture.homeTeamId))
    : undefined;

  // Pre-compute match score, stats & progressive events for the 10-second match simulation
  const buildSimulatedMatchPayload = (
    homeTeam: Team,
    awayTeam: Team,
    allowDraw: boolean
  ): { homeScore: number; awayScore: number; events: MatchEvent[]; stats: MatchStatsSummary } => {
    const profile = getDifficultyProfile(difficulty);
    const isUserHome = homeTeam.id === userTeamId;
    const isUserAway = awayTeam.id === userTeamId;

    const userMentalityBoost =
      userTeam.tactics?.mentality === 'ultra_attacking'
        ? 0.3
        : userTeam.tactics?.mentality === 'attacking'
        ? 0.16
        : userTeam.tactics?.mentality === 'defensive'
        ? -0.18
        : 0;

    const homeEffective = computeEffectiveMatchRating(homeTeam, difficulty, isUserHome);
    const awayEffective = computeEffectiveMatchRating(awayTeam, difficulty, isUserAway);

    const ratingDiff = (homeEffective - awayEffective) * 0.065;
    const homeGoalDiffMod = isUserHome
      ? profile.userGoalMod + userMentalityBoost
      : isUserAway
      ? profile.aiGoalMod - userMentalityBoost * 0.35
      : 0;
    const awayGoalDiffMod = isUserAway
      ? profile.userGoalMod + userMentalityBoost
      : isUserHome
      ? profile.aiGoalMod - userMentalityBoost * 0.35
      : 0;

    const expectedHome = Math.max(0.3, 1.32 + ratingDiff + 0.16 + homeGoalDiffMod);
    const expectedAway = Math.max(0.28, 1.15 - ratingDiff + awayGoalDiffMod);

    let homeScore = Math.min(5, Math.max(0, Math.round(expectedHome * (0.28 + Math.random() * 1.35))));
    let awayScore = Math.min(5, Math.max(0, Math.round(expectedAway * (0.28 + Math.random() * 1.35))));

    if (!allowDraw && homeScore === awayScore) {
      if (isUserHome) homeScore += difficulty === 'legend' || difficulty === 'hard' ? 0 : 1;
      if (homeScore === awayScore) {
        if (Math.random() < (isUserHome && difficulty === 'easy' ? 0.72 : 0.45)) homeScore += 1;
        else awayScore += 1;
      }
    }

    const simEvents: MatchEvent[] = [];

    for (let i = 0; i < homeScore; i++) {
      const scorer = pickRealisticGoalScorer(homeTeam);
      if (scorer) {
        simEvents.push({
          minute: Math.floor(8 + Math.random() * 79),
          type: 'goal',
          teamId: homeTeam.id,
          playerName: scorer.name,
          playerNameAr: scorer.nameAr,
          isHome: true,
          descriptionAr: `هدف ${homeTeam.nameAr} بتوقيع ${scorer.nameAr}!`,
          descriptionEn: `Goal for ${homeTeam.name} by ${scorer.name}!`
        });
      }
    }

    for (let i = 0; i < awayScore; i++) {
      const scorer = pickRealisticGoalScorer(awayTeam);
      if (scorer) {
        simEvents.push({
          minute: Math.floor(8 + Math.random() * 79),
          type: 'goal',
          teamId: awayTeam.id,
          playerName: scorer.name,
          playerNameAr: scorer.nameAr,
          isHome: false,
          descriptionAr: `هدف ${awayTeam.nameAr} بتوقيع ${scorer.nameAr}!`,
          descriptionEn: `Goal for ${awayTeam.name} by ${scorer.name}!`
        });
      }
    }

    // Yellow & occasional second-yellow/red cards for both sides
    const hCardPlayer = pickYellowCardPlayer(homeTeam);
    if (hCardPlayer) {
      const cardMin = Math.floor(25 + Math.random() * 48);
      simEvents.push({
        minute: cardMin,
        type: 'yellow_card',
        teamId: homeTeam.id,
        playerName: hCardPlayer.name,
        playerNameAr: hCardPlayer.nameAr,
        isHome: true,
        descriptionAr: `بطاقة صفراء على ${hCardPlayer.nameAr} بعد تدخل قوي.`,
        descriptionEn: `Yellow card shown to ${hCardPlayer.name}.`
      });
      if (Math.random() < 0.14) {
        simEvents.push({
          minute: Math.min(89, cardMin + 6 + Math.floor(Math.random() * 14)),
          type: 'red_card',
          teamId: homeTeam.id,
          playerName: hCardPlayer.name,
          playerNameAr: hCardPlayer.nameAr,
          isHome: true,
          descriptionAr: `طرد! بطاقة حمراء لـ ${hCardPlayer.nameAr}.`,
          descriptionEn: `Red card! ${hCardPlayer.name} is sent off.`
        });
      }
    }

    const aCardPlayer = pickYellowCardPlayer(awayTeam);
    if (aCardPlayer && Math.random() < 0.78) {
      const cardMin = Math.floor(22 + Math.random() * 52);
      simEvents.push({
        minute: cardMin,
        type: 'yellow_card',
        teamId: awayTeam.id,
        playerName: aCardPlayer.name,
        playerNameAr: aCardPlayer.nameAr,
        isHome: false,
        descriptionAr: `بطاقة صفراء على ${aCardPlayer.nameAr}.`,
        descriptionEn: `Yellow card shown to ${aCardPlayer.name}.`
      });
      if (Math.random() < 0.16) {
        simEvents.push({
          minute: Math.min(89, cardMin + 5 + Math.floor(Math.random() * 15)),
          type: 'red_card',
          teamId: awayTeam.id,
          playerName: aCardPlayer.name,
          playerNameAr: aCardPlayer.nameAr,
          isHome: false,
          descriptionAr: `طرد! بطاقة حمراء لـ ${aCardPlayer.nameAr}.`,
          descriptionEn: `Red card! ${aCardPlayer.name} is sent off.`
        });
      }
    }

    // Realistic 2nd-half tactical substitutions
    const addTeamSubEvent = (teamObj: Team, isHomeSide: boolean, minBase: number) => {
      const benchPool = (teamObj.players || []).slice(11).filter(p => !isPlayerInjured(p) && p.position !== 'GK');
      const starterPool = (teamObj.players || []).slice(1, 11);
      if (benchPool.length === 0 || starterPool.length === 0) return;
      const subIn = benchPool[Math.floor(Math.random() * Math.min(4, benchPool.length))];
      const subOut =
        starterPool.find(sp => sp.position === subIn.position) ||
        starterPool[starterPool.length - 1];
      simEvents.push({
        minute: Math.min(88, minBase + Math.floor(Math.random() * 12)),
        type: 'sub',
        teamId: teamObj.id,
        isHome: isHomeSide,
        subInName: subIn.name,
        subInNameAr: subIn.nameAr,
        subOutName: subOut.name,
        subOutNameAr: subOut.nameAr,
        descriptionAr: `تبديل: دخول ${subIn.nameAr} وخروج ${subOut.nameAr}`,
        descriptionEn: `Sub: ${subIn.name} on for ${subOut.name}`
      });
    };

    addTeamSubEvent(homeTeam, true, 60);
    if (Math.random() < 0.7) addTeamSubEvent(homeTeam, true, 75);
    addTeamSubEvent(awayTeam, false, 62);
    if (Math.random() < 0.7) addTeamSubEvent(awayTeam, false, 76);

    simEvents.sort((a, b) => a.minute - b.minute);

    // Realistic Possession %, Shots & Chances correlated with team rating, play style & score
    const homeStylePos = homeTeam.tactics?.playStyle === 'possession' ? 4 : homeTeam.tactics?.playStyle === 'long_ball' ? -3 : 0;
    const awayStylePos = awayTeam.tactics?.playStyle === 'possession' ? 4 : awayTeam.tactics?.playStyle === 'long_ball' ? -3 : 0;
    const rawHomePoss = Math.round(
      50 + (homeEffective - awayEffective) * 0.9 + homeStylePos - awayStylePos + (Math.random() * 10 - 5)
    );
    const homePossession = Math.max(30, Math.min(70, rawHomePoss));
    const awayPossession = 100 - homePossession;

    const homeShots = Math.max(homeScore + 1, Math.round(3 + homePossession * 0.1 + homeScore * 1.4 + Math.random() * 3));
    const awayShots = Math.max(awayScore + 1, Math.round(3 + awayPossession * 0.1 + awayScore * 1.4 + Math.random() * 3));
    const homeChances = Math.max(homeScore, Math.min(homeShots, Math.round(homeShots * 0.68 + homeScore * 0.5)));
    const awayChances = Math.max(awayScore, Math.min(awayShots, Math.round(awayShots * 0.68 + awayScore * 0.5)));

    return {
      homeScore,
      awayScore,
      events: simEvents,
      stats: {
        homePossession,
        awayPossession,
        homeShots,
        awayShots,
        homeChances,
        awayChances
      }
    };
  };

  // Post-match fatigue, injury risk roll, and match-by-match injury healing are handled by processPostMatchFatigueAndInjuries

  // Enter Season Finale with Contract Evaluation (may trigger strict board sacking)
  const enterSeasonFinaleWithReview = (
    teamsSnapshot: Team[] = teams,
    tournamentsSnapshot: TournamentState[] = tournaments,
    boardConfSnapshot: number = boardConfidence
  ) => {
    const sorted = sortLeagueStandings(teamsSnapshot);
    const champ = sorted[0] || teamsSnapshot.find(t => t.id === userTeamId) || teamsSnapshot[0];
    const uTeam = teamsSnapshot.find(t => t.id === userTeamId) || teamsSnapshot[0];
    const rank = Math.max(1, sorted.findIndex(t => t.id === userTeamId) + 1);
    const outcome = evaluateSeasonOutcome(
      selectedLeagueId || uTeam.leagueId || 'league_saudi',
      rank,
      sorted.length,
      champ.id === userTeamId
    );

    const review = evaluateEndOfSeasonContract(
      boardContract,
      uTeam,
      rank,
      champ.id === userTeamId,
      tournamentsSnapshot,
      outcome,
      boardConfSnapshot
    );

    const nextContract: BoardContract | undefined = boardContract
      ? {
          ...boardContract,
          status: review.sacked ? 'failed_sacked' : review.achieved ? 'achieved' : 'active'
        }
      : undefined;

    const nextMsgs = [review.message, ...boardMessages];
    const nextOffers = review.sacked
      ? generateIncomingClubOffers(
          userTeamId,
          allTeamsPool,
          currentWeek,
          true,
          boardConfSnapshot,
          rank,
          jobOffers
        )
      : jobOffers;

    setBoardContract(nextContract);
    setBoardMessages(nextMsgs);
    setJobOffers(nextOffers);
    setGameState('SEASON_FINALE');

    if (champ.id === userTeamId) {
      const leagueId = selectedLeagueId || uTeam.leagueId || 'league_saudi';
      const leagueMeta = getLeagueMeta(leagueId);
      setActiveTrophyCelebration({
        style: resolveTrophyStyleForLeague(leagueId),
        titleAr: `بطل ${leagueMeta.nameAr}`,
        titleEn: `${leagueMeta.name} Champions`,
        backdropImage: IN_GAME_ORANGE_BG
      });
    }

    saveCareer({
      boardContract: nextContract,
      boardMessages: nextMsgs,
      jobOffers: nextOffers
    });
  };

  // Launch the 10-second match simulation immediately once Matchday is reached
  const launchMatchSimulationNow = () => {
    if (pendingSimMatch || lastMatchResult || boardContract?.status === 'failed_sacked') return;

    if (isCupMatchDueNow && activeUserTournament && pendingUserCupMatch) {
      handlePlayTournamentMatch(activeUserTournament.id, pendingUserCupMatch.id);
      return;
    }
    if (!nextFixture || !opponentTeam) {
      enterSeasonFinaleWithReview();
      return;
    }

    const isUserHome = nextFixture.homeTeamId === userTeamId;
    const homeTeam = isUserHome ? userTeam : opponentTeam;
    const awayTeam = isUserHome ? opponentTeam : userTeam;
    const { homeScore, awayScore, events, stats } = buildSimulatedMatchPayload(homeTeam, awayTeam, true);

    setActiveTournamentMatch(null);
    setActiveMatchFixture(nextFixture);
    setPendingSimMatch({
      fixture: nextFixture,
      homeTeam,
      awayTeam,
      homeScore,
      awayScore,
      events,
      stats,
      cupContext: null
    });
  };

  // Pause auto-advancing if the user switches away from the main Central hub
  useEffect(() => {
    if (activeTab !== 'hub' && isAutoAdvancingDays) {
      setIsAutoAdvancingDays(false);
    }
  }, [activeTab, isAutoAdvancingDays]);

  // Automatic day-by-day calendar progression showing each day pass until Matchday
  useEffect(() => {
    if (!isAutoAdvancingDays || gameState !== 'CAREER' || pendingSimMatch || lastMatchResult || activeTrophyCelebration) {
      return;
    }

    if (daysUntilMatch > 0) {
      const timer = window.setTimeout(() => {
        const nextDays = daysUntilMatch - 1;
        const nextOffset = calendarDayOffset + 1;
        const recoveredTeams = teams.map(t =>
          t.id === userTeamId
            ? {
                ...t,
                players: t.players.map((p, idx) => {
                  if (isPlayerInjured(p)) {
                    return {
                      ...p,
                      stamina: Math.min(95, (p.stamina ?? 70) + 2)
                    };
                  }
                  // Bench/reserve players recover much faster during rest days between matches!
                  const dailyGain = idx >= 11 ? 9 : 4;
                  const nextStamina = Math.min(100, (p.stamina ?? 80) + dailyGain);
                  return {
                    ...p,
                    stamina: nextStamina,
                    form:
                      nextStamina >= 82 && p.form === 'poor'
                        ? ('normal' as const)
                        : p.form
                  };
                })
              }
            : t
        );
        const { nextYouthSquad, nextYouthScouts, leveledUpPlayers } = advanceYouthAcademyProgress(
          youthSquad,
          youthScouts,
          1,
          boardConfidence
        );

        const youthDailyNews: CareerSave['news'] = leveledUpPlayers.slice(0, 2).map((al, i) => ({
          id: `news_youth_day_${al.youth.id}_${Date.now()}_${i}`,
          week: currentWeek,
          headlineAr: `🌟 تطور موهبة الأكاديمية: ${al.youth.firstName} ${al.youth.lastName} يرتفع إلى ${al.newOverall}!`,
          headlineEn: `🌟 Academy Breakthrough: ${al.youth.firstName} ${al.youth.lastName} rises to ${al.newOverall} OVR!`,
          detailAr: `التدريب اليومي المتواصل في الأكاديمية رفع تقييمه بمقدار +${al.delta} نحو إمكاناته (${al.youth.potentialMax}).`,
          detailEn: `Daily Academy coaching lifted his OVR by +${al.delta} toward his ${al.youth.potentialMax} potential.`,
          category: 'award',
          timestamp: language === 'ar' ? 'الأكاديمية' : 'Academy'
        }));

        // Resolve pending outgoing & incoming offers ONLY while a Transfer Window is open
        const activeWindow = getTransferWindowStatus(currentWeek, totalWeeks);
        let transferNewsToAdd: CareerSave['news'] = [];
        const resolvedOutgoing = activeWindow.isOpen
          ? outgoingOffers.map(offer => {
              if (offer.status !== 'pending') return offer;
              const res = evaluateOutgoingOffer(offer, difficulty);
              transferNewsToAdd.push({
                id: `news_offer_resp_${offer.id}_${Date.now()}`,
                week: currentWeek,
                headlineAr: res.headlineAr,
                headlineEn: res.headlineEn,
                detailAr:
                  res.status === 'approved'
                    ? 'افتح تبويب «العروض المرسلة» في سوق الانتقالات لدخول غرفة المفاوضات.'
                    : 'يمكنك مراجعة الرد في «العروض المرسلة» وتقديم عرض محسّن.',
                detailEn:
                  res.status === 'approved'
                    ? 'Open Sent Offers in Transfers to enter the Negotiation Room.'
                    : 'Check Sent Offers to submit an improved bid.',
                category: 'transfer',
                timestamp: `الجولة ${currentWeek}`
              });
              return {
                ...offer,
                status: res.status,
                responseHeadlineAr: res.headlineAr,
                responseHeadlineEn: res.headlineEn
              };
            })
          : outgoingOffers;

        // Generate incoming bids for transfer-listed or loan-listed squad players during open window
        const activeUserTeam = recoveredTeams.find(t => t.id === userTeamId) || userTeam;
        const nextIncoming = activeWindow.isOpen
          ? generateIncomingOffersForClub(
              activeUserTeam,
              allTeamsPool,
              currentWeek,
              difficulty,
              incomingOffers,
              false
            )
          : incomingOffers;

        const hasNewDailyNews = youthDailyNews.length > 0 || transferNewsToAdd.length > 0;
        const nextNewsList = hasNewDailyNews
          ? [...youthDailyNews, ...transferNewsToAdd, ...news].slice(0, 40)
          : news;

        soundService.playClick();
        setDaysUntilMatch(nextDays);
        setCalendarDayOffset(nextOffset);
        setTeams(recoveredTeams);
        setYouthSquad(nextYouthSquad);
        setYouthScouts(nextYouthScouts);
        setOutgoingOffers(resolvedOutgoing);
        setIncomingOffers(nextIncoming);
        if (hasNewDailyNews) {
          setNews(nextNewsList);
        }
        saveCareer({
          daysUntilMatch: nextDays,
          calendarDayOffset: nextOffset,
          teams: recoveredTeams,
          youthSquad: nextYouthSquad,
          youthScouts: nextYouthScouts,
          outgoingOffers: resolvedOutgoing,
          incomingOffers: nextIncoming,
          news: nextNewsList
        });
      }, 850);
      return () => window.clearTimeout(timer);
    }

    // Reached Matchday (daysUntilMatch === 0): pause briefly to highlight Matchday, then start match
    const matchLaunchTimer = window.setTimeout(() => {
      setIsAutoAdvancingDays(false);
      soundService.playSuccess();
      launchMatchSimulationNow();
    }, 750);
    return () => window.clearTimeout(matchLaunchTimer);
  }, [isAutoAdvancingDays, daysUntilMatch, calendarDayOffset, gameState, pendingSimMatch, lastMatchResult]);

  // Single Advance Action: starts automatic day-by-day countdown (or pauses if running), then runs match
  const handleStartMatch = () => {
    if (pendingSimMatch || lastMatchResult) return;

    if (isAutoAdvancingDays) {
      setIsAutoAdvancingDays(false);
      return;
    }

    if (daysUntilMatch > 0) {
      if (activeTab !== 'hub') {
        setActiveTab('hub');
      }
      setIsAutoAdvancingDays(true);
      return;
    }

    launchMatchSimulationNow();
  };

  // Launch 10-second simulation for European / World Championship match (League Phase or Knockout)
  const handlePlayTournamentMatch = (tournamentId: TournamentId, matchId: string) => {
    if (pendingSimMatch) return;
    const tState = tournaments.find(t => t.id === tournamentId);
    const meta = getTournamentMeta(tournamentId);
    const round = tState?.rounds[tState.currentRoundIndex];
    const cupMatch = round?.matches.find(m => m.id === matchId);
    if (!tState || !round || !cupMatch || !cupMatch.homeTeamId || !cupMatch.awayTeamId) return;

    const homeTeam = allTeamsPool.find(t => t.id === cupMatch.homeTeamId) || userTeam;
    const awayTeam = allTeamsPool.find(t => t.id === cupMatch.awayTeamId) || userTeam;
    const { homeScore, awayScore, events, stats } = buildSimulatedMatchPayload(
      homeTeam,
      awayTeam,
      Boolean(round.isLeaguePhase)
    );

    const cupFixture: Fixture = {
      id: cupMatch.id,
      week: currentWeek,
      homeTeamId: cupMatch.homeTeamId,
      awayTeamId: cupMatch.awayTeamId,
      played: false,
      date: language === 'ar' ? round.nameAr : round.nameEn
    };

    const competitionTheme: CompetitionMatchTheme | null = meta
      ? {
          tournamentId: meta.id,
          nameAr: meta.nameAr,
          nameEn: meta.name,
          roundNameAr: round.nameAr,
          roundNameEn: round.nameEn,
          badge: meta.badge,
          accentColor: meta.accentColor,
          backdropImage: meta.backdropImage
        }
      : null;

    const ctx = { tournamentId, matchId, fixture: cupFixture, competitionTheme };
    setActiveTournamentMatch(ctx);
    setActiveMatchFixture(cupFixture);
    setPendingSimMatch({
      fixture: cupFixture,
      homeTeam,
      awayTeam,
      homeScore,
      awayScore,
      events,
      stats,
      cupContext: ctx
    });
  };

  // Simulate current round of a tournament without user match
  const handleSimTournamentRound = (tournamentId: TournamentId) => {
    const updatedTournaments = tournaments.map(t => {
      if (t.id !== tournamentId) return t;
      return resolveTournamentRoundWithUserResult(t, userTeamId, allTeamsPool).updated;
    });
    setTournaments(updatedTournaments);
    saveCareer({ tournaments: updatedTournaments });
  };

  // Enter or start a new edition of a European/World tournament
  const handleEnterOrRestartTournament = (tournamentId: TournamentId) => {
    const meta = EUROPEAN_AND_GLOBAL_TOURNAMENTS.find(m => m.id === tournamentId);
    if (!meta) return;
    const updatedTournaments = tournaments.map(t => {
      if (t.id !== tournamentId) return t;
      const nextEdition = t.active ? t.edition : t.edition + 1;
      return createTournamentBracket(meta, userTeam, allTeamsPool, true, nextEdition);
    });
    setTournaments(updatedTournaments);
    saveCareer({ tournaments: updatedTournaments });
  };

  // Complete match and update standings or tournament bracket
  const handleMatchFinish = (
    homeScore: number,
    awayScore: number,
    events: MatchEvent[],
    statsOrFixture?: MatchStatsSummary | Fixture,
    cupContextOverride?: {
      tournamentId: TournamentId;
      matchId: string;
      fixture: Fixture;
      competitionTheme?: CompetitionMatchTheme | null;
    } | null,
    statsOverride?: MatchStatsSummary
  ) => {
    const isFixtureArg = Boolean(statsOrFixture && 'homeTeamId' in statsOrFixture);
    const fixtureOverride = isFixtureArg ? (statsOrFixture as Fixture) : undefined;
    const resolvedMatchStats = statsOverride || (!isFixtureArg ? (statsOrFixture as MatchStatsSummary | undefined) : undefined);
    const cupContext = cupContextOverride !== undefined ? cupContextOverride : activeTournamentMatch;
    const targetFixture = fixtureOverride || cupContext?.fixture || activeMatchFixture;
    if (!targetFixture) return;

    // Handle European / Global Championship Match (League Phase or Knockout)
    if (cupContext) {
      const meta = EUROPEAN_AND_GLOBAL_TOURNAMENTS.find(m => m.id === cupContext.tournamentId);
      let userWonTrophy = false;
      let userAdvanced = false;
      let isLeaguePhaseRound = false;
      let leaguePhaseCompleted = false;
      let userMatchOutcome: 'win' | 'draw' | 'loss' | undefined;
      let winnerPrize = 0.8;

      const updatedTournaments = tournaments.map(t => {
        if (t.id !== cupContext.tournamentId) return t;
        const res = resolveTournamentRoundWithUserResult(
          t,
          userTeamId,
          allTeamsPool,
          cupContext.matchId,
          homeScore,
          awayScore
        );
        userAdvanced = res.userAdvanced;
        userWonTrophy = res.userWonTrophy;
        isLeaguePhaseRound = Boolean(res.isLeaguePhaseRound);
        leaguePhaseCompleted = Boolean(res.leaguePhaseCompleted);
        userMatchOutcome = res.userMatchOutcome;
        return res.updated;
      });

      if (userWonTrophy) {
        winnerPrize = meta?.prizeWinner || 25;
        confetti({ particleCount: 140, spread: 85, origin: { y: 0.6 } });
      } else if (isLeaguePhaseRound) {
        winnerPrize =
          userMatchOutcome === 'win'
            ? meta?.prizeRound || 2.8
            : userMatchOutcome === 'draw'
            ? 1.1
            : 0.4;
      } else if (userAdvanced) {
        winnerPrize = meta?.prizeRound || 3;
      }

      const isUserMatchHome = targetFixture.homeTeamId === userTeamId;
      const userCupScored = isUserMatchHome ? homeScore : awayScore;
      const userCupConceded = isUserMatchHome ? awayScore : homeScore;
      const userCupWon = userCupScored > userCupConceded;
      const userCupDraw = userCupScored === userCupConceded;
      let cupGrowthNews: CareerSave['news'] = [];
      let cupInjuryNews: CareerSave['news'] = [];
      let cupInjuryEvent: MatchEvent | null = null;

      const updatedTeams = teams.map(t => {
        if (t.id !== userTeamId) return t;
        const budgeted: Team = {
          ...t,
          transferBudget: +(t.transferBudget + winnerPrize).toFixed(1)
        };
        const prog = applyMatchPerformanceProgression(
          budgeted,
          userCupScored,
          userCupConceded,
          userCupWon,
          userCupDraw,
          events
        );
        if (prog.growthAlerts.length > 0) {
          cupGrowthNews = prog.growthAlerts.slice(0, 2).map((al, i) => ({
            id: `news_prog_cup_${al.playerId}_${Date.now()}_${i}`,
            week: currentWeek,
            headlineAr:
              al.delta > 0
                ? `📈 تطور تلقائي: ${al.playerNameAr} يرتفع تقييمه إلى ${al.newOverall}!`
                : `📉 تراجع بدني: ${al.playerNameAr} ينخفض تقييمه إلى ${al.newOverall}`,
            headlineEn:
              al.delta > 0
                ? `📈 Match Growth: ${al.playerName} rises to ${al.newOverall} OVR!`
                : `📉 Decline: ${al.playerName} drops to ${al.newOverall} OVR`,
            detailAr: `بناءً على أدائه القاري وتقييم المباراة (${al.matchRating}/10).`,
            detailEn: `Driven by continental match performance (${al.matchRating}/10).`,
            category: 'award',
            timestamp: language === 'ar' ? 'تطور تلقائي' : 'Auto Growth'
          }));
        }
        const cond = processPostMatchFatigueAndInjuries(prog.updatedTeam, true, difficulty);
        if (cond.newlyInjured) {
          const { player, injury } = cond.newlyInjured;
          cupInjuryEvent = cond.injuryEvent
            ? { ...cond.injuryEvent, playerNameAr: player.nameAr, isHome: isUserMatchHome }
            : null;
          cupInjuryNews.push({
            id: `news_inj_cup_${player.id}_${Date.now()}`,
            week: currentWeek,
            headlineAr: `🚑 إصابة ${player.nameAr}: يغيب ${injury.matchesRemaining} ${
              injury.matchesRemaining === 1 ? 'مباراة' : 'مباريات'
            }!`,
            headlineEn: `🚑 Injury Blow: ${player.name} out for ${injury.matchesRemaining} ${
              injury.matchesRemaining === 1 ? 'match' : 'matches'
            }!`,
            detailAr: `التشخيص الطبي: ${injury.typeAr}. تم نقله تلقائياً من التشكيلة الأساسية حتى يكتمل شفاؤه.`,
            detailEn: `Diagnosis: ${injury.typeEn}. Automatically moved to the bench until recovered.`,
            category: 'board',
            timestamp: language === 'ar' ? 'تقرير طبي' : 'Medical'
          });
        }
        cond.recoveredPlayers.forEach((rp, idx) => {
          cupInjuryNews.push({
            id: `news_heal_cup_${rp.id}_${Date.now()}_${idx}`,
            week: currentWeek,
            headlineAr: `✅ عودة من الإصابة: ${rp.nameAr} جاهز للمشاركة!`,
            headlineEn: `✅ Injury Return: ${rp.name} is fully fit again!`,
            detailAr: `أنهى برنامجه التأهيلي بنجاح ويمكن إشراكه في التشكيلة الأساسية الآن.`,
            detailEn: `Completed rehab and is cleared for first-team selection.`,
            category: 'board',
            timestamp: language === 'ar' ? 'تقرير طبي' : 'Medical'
          });
        });
        return cond.updatedTeam;
      });

      const updatedUserCupTeam = updatedTeams.find(t => t.id === userTeamId) || userTeam;
      const cupTopPlayer = [...updatedUserCupTeam.players].sort(
        (a, b) =>
          (b.goals || 0) - (a.goals || 0) ||
          (b.assists || 0) - (a.assists || 0) ||
          (a.position === 'GK' ? 1 : 0) - (b.position === 'GK' ? 1 : 0) ||
          b.overall - a.overall
      )[0];

      const newTrophies = userWonTrophy && meta
        ? [
            ...historyTrophies,
            {
              season: currentSeason,
              trophyName: language === 'ar' ? meta.nameAr : meta.name,
              topScorer: cupTopPlayer ? (language === 'ar' ? cupTopPlayer.nameAr : cupTopPlayer.name) : managerName,
              topScorerGoals: cupTopPlayer?.goals || userCupScored
            }
          ]
        : historyTrophies;

      const cupNews: CareerSave['news'][0] = {
        id: `news_cup_${Date.now()}`,
        week: currentWeek,
        headlineAr: userWonTrophy
          ? `🏆 إنجاز تاريخي: ${userTeam.nameAr} بطل ${meta?.nameAr || 'البطولة'}!`
          : isLeaguePhaseRound && leaguePhaseCompleted
          ? userAdvanced
            ? `🌟 تأهل رسمي: ${userTeam.nameAr} يعبر مرحلة الدوري إلى ربع نهائي ${meta?.nameAr || ''}!`
            : `نهاية مشوار ${userTeam.nameAr} في مرحلة الدوري لـ ${meta?.nameAr || 'البطولة'}`
          : isLeaguePhaseRound
          ? userMatchOutcome === 'win'
            ? `انتصار قاري: ${userTeam.nameAr} يحصد 3 نقاط في ${meta?.nameAr || ''}!`
            : userMatchOutcome === 'draw'
            ? `تعادل أوروبي: ${userTeam.nameAr} يضيف نقطة في جدول ${meta?.nameAr || ''}`
            : `تعثر في مرحلة الدوري لـ ${userTeam.nameAr} والمشوار مستمر في ${meta?.nameAr || ''}`
          : userAdvanced
          ? `تأهل مثير لـ ${userTeam.nameAr} في ${meta?.nameAr || 'البطولة القارية'}!`
          : `خروج ${userTeam.nameAr} من ${meta?.nameAr || 'البطولة القارية'}`,
        headlineEn: userWonTrophy
          ? `🏆 Historic Glory: ${userTeam.name} wins ${meta?.name || 'Championship'}!`
          : isLeaguePhaseRound && leaguePhaseCompleted
          ? userAdvanced
            ? `🌟 Qualified! ${userTeam.name} advances from League Phase to Quarter-Finals!`
            : `${userTeam.name} eliminated at the end of ${meta?.name || 'Tournament'} League Phase`
          : isLeaguePhaseRound
          ? userMatchOutcome === 'win'
            ? `Continental Win: ${userTeam.name} claims 3 points in ${meta?.name || 'League Phase'}!`
            : userMatchOutcome === 'draw'
            ? `Continental Draw: ${userTeam.name} earns 1 point in ${meta?.name || 'League Phase'}`
            : `Setback in ${meta?.name || 'League Phase'}, campaign continues!`
          : userAdvanced
          ? `${userTeam.name} advances in ${meta?.name || 'Tournament'}!`
          : `${userTeam.name} knocked out of ${meta?.name || 'Tournament'}`,
        detailAr: `النتيجة ${homeScore} - ${awayScore}. حصل النادي على مكافأة قارية €${winnerPrize}M.`,
        detailEn: `Final score ${homeScore} - ${awayScore}. Club earned €${winnerPrize}M tournament prize.`,
        category: 'award',
        timestamp: language === 'ar' ? 'بطولة قارية' : 'Continental'
      };

      const nextDaysAfterCup = 2;
      const nextOffsetAfterCup = calendarDayOffset + 1;

      const activeCupWindow = getTransferWindowStatus(currentWeek, totalWeeks);
      let cupOfferNews: CareerSave['news'] = [];
      const resolvedCupOutgoing = activeCupWindow.isOpen
        ? outgoingOffers.map(offer => {
            if (offer.status !== 'pending') return offer;
            const res = evaluateOutgoingOffer(offer, difficulty);
            cupOfferNews.push({
              id: `news_offer_cup_${offer.id}_${Date.now()}`,
              week: currentWeek,
              headlineAr: res.headlineAr,
              headlineEn: res.headlineEn,
              detailAr:
                res.status === 'approved'
                  ? 'افتح تبويب «عروضي والمفاوضات» في سوق الانتقالات لدخول غرفة المفاوضات.'
                  : 'يمكنك مراجعة الرد في «عروضي والمفاوضات» وتقديم عرض محسّن.',
              detailEn:
                res.status === 'approved'
                  ? 'Open Sent Offers in Transfers to enter the Negotiation Room.'
                  : 'Check Sent Offers to submit an improved bid.',
              category: 'transfer',
              timestamp: `الجولة ${currentWeek}`
            });
            return {
              ...offer,
              status: res.status,
              responseHeadlineAr: res.headlineAr,
              responseHeadlineEn: res.headlineEn
            };
          })
        : outgoingOffers;

      const cupYouthProg = advanceYouthAcademyByMatchPerformance(youthSquad, {
        won: userCupWon,
        draw: userCupDraw,
        scoredGoals: userCupScored,
        concededGoals: userCupConceded,
        boardConfidence,
        isCupMatch: true
      });
      const cupYouthNews: CareerSave['news'] = cupYouthProg.leveledUpPlayers
        .slice(0, 3)
        .map((al: YouthLevelUpAlert, i: number) => ({
          id: `news_youth_cup_${al.youth.id}_${Date.now()}_${i}`,
          week: currentWeek,
          headlineAr: `🌟 تطور موهبة الأكاديمية: ${al.youth.firstName} ${al.youth.lastName} يرتفع إلى ${al.newOverall}!`,
          headlineEn: `🌟 Academy Breakthrough: ${al.youth.firstName} ${al.youth.lastName} rises to ${al.newOverall} OVR!`,
          detailAr:
            al.youth.lastGrowthNoteAr ||
            `الأداء القاري وخطة ${al.youth.developmentPlanAr} رفعا تقييمه بمقدار +${al.delta}.`,
          detailEn:
            al.youth.lastGrowthNoteEn ||
            `Continental performance & ${al.youth.developmentPlan} focus lifted OVR by +${al.delta}.`,
          category: 'award',
          timestamp: language === 'ar' ? 'الأكاديمية' : 'Academy'
        }));

      const mergedCupNews = [
        cupNews,
        ...cupYouthNews,
        ...cupInjuryNews,
        ...cupOfferNews,
        ...cupGrowthNews,
        ...news
      ].slice(0, 40);
      const cupDisplayEvents = cupInjuryEvent ? [...events, cupInjuryEvent] : events;
      setTeams(updatedTeams);
      setYouthSquad(cupYouthProg.nextYouthSquad);
      setTournaments(updatedTournaments);
      setHistoryTrophies(newTrophies);
      setDaysUntilMatch(nextDaysAfterCup);
      setCalendarDayOffset(nextOffsetAfterCup);
      setOutgoingOffers(resolvedCupOutgoing);
      setNews(mergedCupNews);
      const wonCupTrophyConfig: TrophyCeremonyConfig | null =
        userWonTrophy && meta
          ? {
              style: resolveTrophyStyleForTournament(meta.id),
              titleAr: meta.nameAr,
              titleEn: meta.name,
              backdropImage:
                meta.backdropImage ||
                cupContext.competitionTheme?.backdropImage ||
                IN_GAME_ORANGE_BG,
              accentColor: meta.accentColor
            }
          : null;

      setLastMatchResult({
        homeScore,
        awayScore,
        events: cupDisplayEvents,
        stats: resolvedMatchStats,
        homeTeamId: targetFixture.homeTeamId,
        awayTeamId: targetFixture.awayTeamId,
        isCup: true,
        competitionTheme: cupContext.competitionTheme || null,
        wonTrophyConfig: wonCupTrophyConfig
      });

      saveCareer({
        teams: updatedTeams,
        youthSquad: cupYouthProg.nextYouthSquad,
        tournaments: updatedTournaments,
        historyTrophies: newTrophies,
        daysUntilMatch: nextDaysAfterCup,
        calendarDayOffset: nextOffsetAfterCup,
        outgoingOffers: resolvedCupOutgoing,
        news: mergedCupNews
      });
      return;
    }

    const isUserHome = targetFixture.homeTeamId === userTeamId;
    const userWon = isUserHome ? homeScore > awayScore : awayScore > homeScore;
    const isDraw = homeScore === awayScore;
    const diffProfile = getDifficultyProfile(difficulty);

    // Difficulty-scaled Match Revenue
    const prizeMoney = userWon ? diffProfile.prizeWin : isDraw ? diffProfile.prizeDraw : diffProfile.prizeLoss;

    let leagueGrowthNews: CareerSave['news'] = [];
    let leagueInjuryNews: CareerSave['news'] = [];
    let leagueInjuryEvent: MatchEvent | null = null;

    // Update teams stats + automatic match-performance player progression, fatigue, & injuries
    const updatedTeams = teams.map(t => {
      const isHome = t.id === targetFixture.homeTeamId;
      const isAway = t.id === targetFixture.awayTeamId;

      if (!isHome && !isAway) return t;

      const scored = isHome ? homeScore : awayScore;
      const conceded = isHome ? awayScore : homeScore;
      const won = scored > conceded;
      const draw = scored === conceded;

      const newStats = {
        played: t.stats.played + 1,
        won: t.stats.won + (won ? 1 : 0),
        drawn: t.stats.drawn + (draw ? 1 : 0),
        lost: t.stats.lost + (!won && !draw ? 1 : 0),
        goalsFor: t.stats.goalsFor + scored,
        goalsAgainst: t.stats.goalsAgainst + conceded,
        points: t.stats.points + (won ? 3 : draw ? 1 : 0)
      };

      const baseUpdated: Team = {
        ...t,
        transferBudget: t.id === userTeamId ? +(t.transferBudget + prizeMoney).toFixed(1) : t.transferBudget,
        stats: newStats
      };

      const prog = applyMatchPerformanceProgression(
        baseUpdated,
        scored,
        conceded,
        won,
        draw,
        events
      );

      if (t.id === userTeamId && prog.growthAlerts.length > 0) {
        leagueGrowthNews = prog.growthAlerts.slice(0, 3).map((al, i) => ({
          id: `news_prog_${al.playerId}_${Date.now()}_${i}`,
          week: currentWeek,
          headlineAr:
            al.delta > 0
              ? `📈 تطور تلقائي: ${al.playerNameAr} يصل إلى تقييم ${al.newOverall}!`
              : `📉 تراجع فني: ${al.playerNameAr} ينخفض تقييمه إلى ${al.newOverall}`,
          headlineEn:
            al.delta > 0
              ? `📈 Match Growth: ${al.playerName} reaches ${al.newOverall} OVR!`
              : `📉 Decline: ${al.playerName} drops to ${al.newOverall} OVR`,
          detailAr: `تطور تلقائي نتيجة مستواه وتقييمه (${al.matchRating}/10) في المباراة.`,
          detailEn: `Automatic attribute boost earned from match rating (${al.matchRating}/10).`,
          category: 'award',
          timestamp: `الجولة ${currentWeek}`
        }));
      }

      if (t.id === userTeamId) {
        const cond = processPostMatchFatigueAndInjuries(prog.updatedTeam, true, difficulty);
        if (cond.newlyInjured) {
          const { player, injury } = cond.newlyInjured;
          leagueInjuryEvent = cond.injuryEvent
            ? { ...cond.injuryEvent, playerNameAr: player.nameAr, isHome: isUserHome }
            : null;
          leagueInjuryNews.push({
            id: `news_inj_${player.id}_${Date.now()}`,
            week: currentWeek,
            headlineAr: `🚑 إصابة ${player.nameAr}: يغيب ${injury.matchesRemaining} ${
              injury.matchesRemaining === 1 ? 'مباراة' : 'مباريات'
            }!`,
            headlineEn: `🚑 Injury Blow: ${player.name} out for ${injury.matchesRemaining} ${
              injury.matchesRemaining === 1 ? 'match' : 'matches'
            }!`,
            detailAr: `التشخيص الطبي: ${injury.typeAr}. تم إبعاده إلى الدكة لحين تعافيه.`,
            detailEn: `Diagnosis: ${injury.typeEn}. Moved out of the starting XI until recovered.`,
            category: 'board',
            timestamp: `الجولة ${currentWeek}`
          });
        }
        cond.recoveredPlayers.forEach((rp, idx) => {
          leagueInjuryNews.push({
            id: `news_heal_${rp.id}_${Date.now()}_${idx}`,
            week: currentWeek,
            headlineAr: `✅ عودة من الإصابة: ${rp.nameAr} تعافى وجاهز للعب!`,
            headlineEn: `✅ Injury Return: ${rp.name} is fully fit again!`,
            detailAr: `أكمل فترة العلاج بنجاح ويمكن الاعتماد عليه مجدداً في التشكيلة الأساسية.`,
            detailEn: `Completed recovery and is available for starting selection again.`,
            category: 'board',
            timestamp: `الجولة ${currentWeek}`
          });
        });
        return cond.updatedTeam;
      }

      return prog.updatedTeam;
    });

    // Mark fixture as played
    const updatedFixtures = fixtures.map(f => {
      if (f.id === targetFixture.id) {
        return { ...f, homeScore, awayScore, played: true };
      }
      return f;
    });

    // Simulate all other matches of the current week realistically AND credit AI player goals/assists/minutes!
    const aiMatchOutcomes = new Map<string, { scored: number; conceded: number }>();
    updatedFixtures.forEach(f => {
      if (!f.played && f.week === currentWeek) {
        const homeT = updatedTeams.find(t => t.id === f.homeTeamId);
        const awayT = updatedTeams.find(t => t.id === f.awayTeamId);
        if (homeT && awayT) {
          const sim = simulateLeagueMatchScore(homeT, awayT);
          // Give top AI rivals extra edge on Hard/Legend so title race is intense
          f.homeScore =
            homeT.rating >= 80 && diffProfile.cpuContenderBoost > 0.1 && Math.random() < diffProfile.cpuContenderBoost
              ? Math.min(5, sim.homeScore + 1)
              : sim.homeScore;
          f.awayScore =
            awayT.rating >= 80 && diffProfile.cpuContenderBoost > 0.1 && Math.random() < diffProfile.cpuContenderBoost
              ? Math.min(5, sim.awayScore + 1)
              : sim.awayScore;
        } else {
          f.homeScore = Math.floor(Math.random() * 3);
          f.awayScore = Math.floor(Math.random() * 3);
        }
        f.played = true;

        if (homeT && awayT) {
          aiMatchOutcomes.set(homeT.id, { scored: f.homeScore, conceded: f.awayScore });
          aiMatchOutcomes.set(awayT.id, { scored: f.awayScore, conceded: f.homeScore });
        }
      }
    });

    const finalTeams: Team[] = updatedTeams.map(t => {
      const aiOutcome = aiMatchOutcomes.get(t.id);
      if (!aiOutcome) {
        return t.id !== userTeamId ? reconcileMissingAiGoals(t) : t;
      }

      const { scored, conceded } = aiOutcome;
      const won = scored > conceded;
      const draw = scored === conceded;

      const updatedAiTeam: Team = {
        ...t,
        stats: {
          played: t.stats.played + 1,
          won: t.stats.won + (won ? 1 : 0),
          drawn: t.stats.drawn + (draw ? 1 : 0),
          lost: t.stats.lost + (!won && !draw ? 1 : 0),
          goalsFor: t.stats.goalsFor + scored,
          goalsAgainst: t.stats.goalsAgainst + conceded,
          points: t.stats.points + (won ? 3 : draw ? 1 : 0)
        }
      };

      const aiProg = applyMatchPerformanceProgression(
        updatedAiTeam,
        scored,
        conceded,
        won,
        draw,
        []
      );
      return reconcileMissingAiGoals(aiProg.updatedTeam);
    });

    // Difficulty-scaled Board & Fan adjustments
    const newBoard = Math.min(
      100,
      Math.max(
        5,
        boardConfidence + (userWon ? diffProfile.boardWin : isDraw ? diffProfile.boardDraw : diffProfile.boardLoss)
      )
    );
    const newFan = Math.min(
      100,
      Math.max(
        5,
        fanLoyalty + (userWon ? diffProfile.fanWin : isDraw ? diffProfile.fanDraw : diffProfile.fanLoss)
      )
    );

    // Check Mid-Season Board Warning / Strict Sacking + Incoming Club Coaching Offers
    const nextRank = Math.max(
      1,
      sortLeagueStandings(finalTeams).findIndex(t => t.id === userTeamId) + 1
    );
    let nextContract = boardContract;
    let nextBoardMessages = [...boardMessages];
    let nextOffers = [...jobOffers];

    const isMidSeasonSacked =
      currentWeek >= 4 &&
      newBoard <= 14 &&
      (boardContract?.strictness === 'strict' || difficulty === 'hard' || difficulty === 'legend');

    if (isMidSeasonSacked && boardContract) {
      nextContract = { ...boardContract, status: 'failed_sacked' };
      nextBoardMessages = [
        {
          id: `bmsg_sacked_mid_${Date.now()}`,
          week: currentWeek,
          season: currentSeason,
          type: 'sacked',
          strictness: boardContract.strictness,
          titleAr: `⚠️ فسخ التعاقد فوراً من إدارة ${userTeam.nameAr}!`,
          titleEn: `⚠️ Immediate Contract Termination at ${userTeam.name}!`,
          bodyAr: `نظراً لتدهور النتائج وتراجع ثقة الإدارة إلى ${newBoard}%، قرر مجلس الإدارة المتشدد فسخ عقدك فوراً.\n\nتوجد عروض من أندية أخرى تنتظر ردك الآن لتولي تدريبها!`,
          bodyEn: `With board confidence dropping to ${newBoard}%, the strict board has terminated your contract.\n\nNew coaching offers from interested clubs await your decision!`,
          read: false,
          timestamp: `الجولة ${currentWeek}`
        },
        ...nextBoardMessages
      ];
      nextOffers = generateIncomingClubOffers(
        userTeamId,
        allTeamsPool,
        currentWeek,
        true,
        newBoard,
        nextRank,
        nextOffers
      );
    } else if (!userWon && newBoard <= 38 && currentWeek % 2 === 0) {
      nextBoardMessages = [
        {
          id: `bmsg_warn_${currentWeek}_${Date.now()}`,
          week: currentWeek,
          season: currentSeason,
          type: 'warning',
          strictness: boardContract?.strictness,
          titleAr: `تحذير عاجل من مجلس إدارة ${userTeam.nameAr}`,
          titleEn: `Urgent Warning from ${userTeam.name} Board`,
          bodyAr: `تراجعت ثقة الإدارة إلى ${newBoard}%. نذكّرك بشرط عقدك («${
            boardContract?.primaryObjective.titleAr || 'تحقيق الأهداف'
          }») — استمرار نزيف النقاط قد يؤدي لفسخ التعاقد!`,
          bodyEn: `Board confidence has slipped to ${newBoard}%. Remember your contract condition ("${
            boardContract?.primaryObjective.titleEn || 'season target'
          }") — results must improve immediately.`,
          read: false,
          timestamp: `الجولة ${currentWeek}`
        },
        ...nextBoardMessages.slice(0, 12)
      ];
    }

    // Every 3 rounds (weeks 3, 6, 9, 12), other clubs send coaching job offers!
    if (!isMidSeasonSacked && currentWeek >= 2 && currentWeek % 3 === 0) {
      nextOffers = generateIncomingClubOffers(
        userTeamId,
        allTeamsPool,
        currentWeek,
        false,
        newBoard,
        nextRank,
        nextOffers
      );
      if (nextOffers[0]) {
        nextBoardMessages = [
          {
            id: `bmsg_offer_${currentWeek}_${Date.now()}`,
            week: currentWeek,
            season: currentSeason,
            type: 'offer',
            titleAr: `📩 عرض تدريبي جديد: ${nextOffers[0].clubNameAr} يطلب التعاقد معك!`,
            titleEn: `📩 New Coaching Offer: ${nextOffers[0].clubName} wants you!`,
            bodyAr: `أرسل نادي ${nextOffers[0].clubNameAr} (${nextOffers[0].leagueNameAr}) عرضاً رسمياً لتولي تدريبه بميزانية €${nextOffers[0].offeredBudget}M. افتح تبويب «عروض الأندية» لمراجعة الشروط.`,
            bodyEn: `${nextOffers[0].clubName} (${nextOffers[0].leagueNameEn}) sent an official managerial offer with a €${nextOffers[0].offeredBudget}M budget. Open Coaching Offers to review terms.`,
            read: false,
            timestamp: `الجولة ${currentWeek}`
          },
          ...nextBoardMessages.slice(0, 14)
        ];
      }
    }

    // New match headline news
    const matchHeadline: CareerSave['news'][0] = {
      id: `news_match_s${currentSeason}_w${currentWeek}_${Date.now()}`,
      week: currentWeek,
      headlineAr: userWon 
        ? `انتصار مهم لـ ${userTeam.nameAr} في الجولة ${currentWeek}!` 
        : isDraw 
        ? `تعادل تكتيكي لـ ${userTeam.nameAr}` 
        : `هزيمة قاسية لـ ${userTeam.nameAr}`,
      headlineEn: userWon
        ? `Key victory for ${userTeam.name} on matchday ${currentWeek}!`
        : isDraw
        ? `Tactical stalemate for ${userTeam.name}`
        : `Costly defeat for ${userTeam.name}`,
      detailAr: `انتهت المباراة بنتيجة ${homeScore} - ${awayScore}. حصد الفريق مكافأة قدرها €${prizeMoney}M.`,
      detailEn: `Match ended ${homeScore} - ${awayScore}. Club earned €${prizeMoney}M prize money.`,
      category: 'match',
      timestamp: `الجولة ${currentWeek}`
    };

    const nextWk = currentWeek + 1;
    const nextDays = 3;
    const nextOffset = calendarDayOffset + 1;

    // Transfer Window transition lifecycle (Summer -> Closed -> Winter -> Closed)
    const prevWin = getTransferWindowStatus(currentWeek, totalWeeks);
    const nextWin = getTransferWindowStatus(nextWk, totalWeeks);
    const postMatchUserTeam = finalTeams.find(t => t.id === userTeamId) || userTeam;

    let postMatchOfferNews: CareerSave['news'] = [];
    let postMatchOutgoing: OutgoingTransferOffer[] = [];
    let postMatchIncoming: IncomingTransferOffer[] = [];

    if (nextWin.isOpen) {
      const justOpenedWinter = !prevWin.isOpen && nextWin.windowType === 'winter';
      if (justOpenedWinter) {
        postMatchOfferNews.push({
          id: `news_win_open_${nextWk}_${Date.now()}`,
          week: nextWk,
          headlineAr: '🔓 فتح فترة الانتقالات الشتوية رسمياً!',
          headlineEn: '🔓 Winter Transfer Window is Now Open!',
          detailAr: `انطلق الميركاتو الشتوي (الجولات ${nextWin.windowStartWeek} إلى ${nextWin.windowEndWeek}). يمكنك الآن التعاقد مع لاعبين، استعارة نجوم، واستقبال عروض الأندية.`,
          detailEn: `The Winter window is open (Weeks ${nextWin.windowStartWeek}–${nextWin.windowEndWeek}). Sign targets, loan players, and field bids now.`,
          category: 'transfer',
          timestamp: `الجولة ${nextWk}`
        });
      } else if (nextWin.isDeadlineWeek && !prevWin.isDeadlineWeek) {
        postMatchOfferNews.push({
          id: `news_win_deadline_${nextWk}_${Date.now()}`,
          week: nextWk,
          headlineAr: '⏳ الأسبوع الأخير في سوق الانتقالات (Deadline Week)!',
          headlineEn: '⏳ Transfer Deadline Week!',
          detailAr: `تبقت جولة واحدة فقط قبل إغلاق ${
            nextWin.windowType === 'summer' ? 'الميركاتو الصيفي' : 'الميركاتو الشتوي'
          }. أحسم صفقاتك قبل صافرة النهاية!`,
          detailEn: `Final round before the ${
            nextWin.windowType === 'summer' ? 'Summer' : 'Winter'
          } transfer window slams shut!`,
          category: 'transfer',
          timestamp: `الجولة ${nextWk}`
        });
      }

      postMatchOutgoing = outgoingOffers.map(offer => {
        if (offer.status !== 'pending') return offer;
        const res = evaluateOutgoingOffer(offer, difficulty);
        postMatchOfferNews.push({
          id: `news_offer_post_${offer.id}_${Date.now()}`,
          week: currentWeek,
          headlineAr: res.headlineAr,
          headlineEn: res.headlineEn,
          detailAr:
            res.status === 'approved'
              ? 'افتح تبويب «عروضي والمفاوضات» في سوق الانتقالات لدخول غرفة المفاوضات.'
              : 'يمكنك مراجعة الرد في «عروضي والمفاوضات» وتقديم عرض محسّن.',
          detailEn:
            res.status === 'approved'
              ? 'Open Sent Offers in Transfers to enter the Negotiation Room.'
              : 'Check Sent Offers to submit an improved bid.',
          category: 'transfer',
          timestamp: `الجولة ${currentWeek}`
        });
        return {
          ...offer,
          status: res.status,
          responseHeadlineAr: res.headlineAr,
          responseHeadlineEn: res.headlineEn
        };
      });

      postMatchIncoming = generateIncomingOffersForClub(
        postMatchUserTeam,
        allTeamsPool,
        nextWk,
        difficulty,
        justOpenedWinter ? [] : incomingOffers,
        justOpenedWinter
      );
    } else if (prevWin.isOpen && !nextWin.isOpen && nextWk <= totalWeeks) {
      // Window just slammed shut: expire unresolved offers & announce closure
      postMatchOfferNews.push({
        id: `news_win_close_${nextWk}_${Date.now()}`,
        week: nextWk,
        headlineAr: '🔒 إغلاق سوق الانتقالات رسمياً!',
        headlineEn: '🔒 Transfer Window Officially Closed!',
        detailAr:
          nextWin.nextWindowType === 'winter' && nextWin.nextWindowStartWeek
            ? `أُغلقت فترة الانتقالات وتنتهي جميع المفاوضات الجارية. تُفتح فترة الانتقالات الشتوية في الجولة ${nextWin.nextWindowStartWeek}.`
            : 'أُغلقت فترة الانتقالات الشتوية حتى نهاية الموسم. ركّز الآن على المنافسة في البطولات!',
        detailEn:
          nextWin.nextWindowType === 'winter' && nextWin.nextWindowStartWeek
            ? `The window has closed and active talks expired. Winter window opens on Week ${nextWin.nextWindowStartWeek}.`
            : 'The Winter window is closed until next summer. Focus shifts fully to matches!',
        category: 'transfer',
        timestamp: `الجولة ${nextWk}`
      });
    }

    const userLeagueScored = isUserHome ? homeScore : awayScore;
    const userLeagueConceded = isUserHome ? awayScore : homeScore;
    const leagueYouthProg = advanceYouthAcademyByMatchPerformance(youthSquad, {
      won: userWon,
      draw: isDraw,
      scoredGoals: userLeagueScored,
      concededGoals: userLeagueConceded,
      boardConfidence: newBoard,
      isCupMatch: false
    });
    const leagueYouthNews: CareerSave['news'] = leagueYouthProg.leveledUpPlayers
      .slice(0, 3)
      .map((al: YouthLevelUpAlert, i: number) => ({
        id: `news_youth_lg_${al.youth.id}_${Date.now()}_${i}`,
        week: currentWeek,
        headlineAr: `🌟 تطور موهبة الأكاديمية: ${al.youth.firstName} ${al.youth.lastName} يرتفع إلى ${al.newOverall}!`,
        headlineEn: `🌟 Academy Breakthrough: ${al.youth.firstName} ${al.youth.lastName} rises to ${al.newOverall} OVR!`,
        detailAr:
          al.youth.lastGrowthNoteAr ||
          `أداء الفريق في الدوري وخطة ${al.youth.developmentPlanAr} رفعا تقييمه بمقدار +${al.delta}.`,
        detailEn:
          al.youth.lastGrowthNoteEn ||
          `Match performance & ${al.youth.developmentPlan} focus lifted OVR by +${al.delta}.`,
        category: 'award',
        timestamp: language === 'ar' ? 'الأكاديمية' : 'Academy'
      }));

    const nextNewsAfterMatch = [
      matchHeadline,
      ...leagueYouthNews,
      ...leagueInjuryNews,
      ...postMatchOfferNews,
      ...leagueGrowthNews,
      ...news
    ].slice(0, 40);
    const leagueDisplayEvents = leagueInjuryEvent ? [...events, leagueInjuryEvent] : events;

    setCurrentWeek(nextWk);
    setDaysUntilMatch(nextDays);
    setCalendarDayOffset(nextOffset);
    setBoardConfidence(newBoard);
    setFanLoyalty(newFan);
    setTeams(finalTeams);
    setYouthSquad(leagueYouthProg.nextYouthSquad);
    setFixtures(updatedFixtures);
    setBoardContract(nextContract);
    setBoardMessages(nextBoardMessages);
    setJobOffers(nextOffers);
    setOutgoingOffers(postMatchOutgoing);
    setIncomingOffers(postMatchIncoming);
    setNews(nextNewsAfterMatch);

    setLastMatchResult({
      homeScore,
      awayScore,
      events: leagueDisplayEvents,
      stats: resolvedMatchStats,
      homeTeamId: targetFixture.homeTeamId,
      awayTeamId: targetFixture.awayTeamId,
      isCup: false
    });

    saveCareer({
      currentWeek: nextWk,
      daysUntilMatch: nextDays,
      calendarDayOffset: nextOffset,
      boardConfidence: newBoard,
      fanLoyalty: newFan,
      teams: finalTeams,
      youthSquad: leagueYouthProg.nextYouthSquad,
      fixtures: updatedFixtures,
      boardContract: nextContract,
      boardMessages: nextBoardMessages,
      jobOffers: nextOffers,
      outgoingOffers: postMatchOutgoing,
      incomingOffers: postMatchIncoming,
      news: nextNewsAfterMatch
    });
  };

  // Close match summary and return to hub (or launch 3D Trophy Ceremony / Season Finale / Sacked Inbox)
  const handleReturnToHub = () => {
    const wonTrophy = lastMatchResult?.wonTrophyConfig || null;
    setLastMatchResult(null);
    setActiveMatchFixture(null);
    setActiveTournamentMatch(null);

    if (boardContract?.status === 'failed_sacked') {
      setGameState('CAREER');
      setActiveTab('hub');
      setBoardInboxInitialTab('offers');
      setIsBoardInboxOpen(true);
      return;
    }

    const hasRemainingCupMatch = tournaments.some(
      t =>
        t.userEntered &&
        t.active &&
        t.rounds[t.currentRoundIndex]?.matches.some(
          m => !m.played && (m.homeTeamId === userTeamId || m.awayTeamId === userTeamId)
        )
    );

    const readyForSeasonFinale = currentWeek > totalWeeks && !hasRemainingCupMatch;

    if (wonTrophy) {
      setGameState('CAREER');
      setActiveTab('hub');
      setPostTrophySeasonFinalePending(readyForSeasonFinale);
      setActiveTrophyCelebration(wonTrophy);
      return;
    }

    if (readyForSeasonFinale) {
      enterSeasonFinaleWithReview(teams, tournaments, boardConfidence);
    } else {
      setGameState('CAREER');
      setActiveTab('hub');
    }
  };

  // Update tactics (only re-align lineup when user explicitly switches formation or resets from free-form mode)
  const handleUpdateTactics = (newTactics: Tactics) => {
    const updatedTeams = teams.map(t => {
      if (t.id === userTeamId) {
        const formationChanged = newTactics.formation !== t.tactics?.formation;
        const resetRequested = Boolean(
          t.tactics?.isFreeFormMode &&
            !newTactics.isFreeFormMode &&
            !newTactics.customPitchPositions
        );
        const nextPlayers =
          formationChanged || resetRequested
            ? alignPlayersToFormation(
                t.players,
                newTactics.formation,
                newTactics.customPlayerRoles,
                true
              )
            : t.players;
        return { ...t, tactics: newTactics, players: nextPlayers };
      }
      return t;
    });
    setTeams(updatedTeams);
    saveCareer({ teams: updatedTeams });
  };

  // Explicitly snap every starter into their best natural position slot
  const handleAutoAlignSquad = (
    pickBestFromFullSquad: boolean = false,
    priorityMode: 'overall' | 'fitness' = 'overall',
    preserveFreeForm: boolean = false
  ) => {
    const updatedTeams = teams.map(t => {
      if (t.id === userTeamId) {
        const formation = t.tactics?.formation || '4-3-3';
        const nextTactics: Tactics = preserveFreeForm
          ? t.tactics
          : {
              ...t.tactics,
              isFreeFormMode: false,
              customPitchPositions: undefined
            };
        const nextPlayers = alignPlayersToFormation(
          t.players,
          formation,
          nextTactics.customPlayerRoles,
          !pickBestFromFullSquad,
          priorityMode
        );
        return { ...t, tactics: nextTactics, players: nextPlayers };
      }
      return t;
    });
    setTeams(updatedTeams);
    saveCareer({ teams: updatedTeams });
  };

  // Swap players (prevent placing an injured player into the Starting XI slots 0..10)
  const handleSwapPlayers = (id1: string, id2: string) => {
    const updatedTeams = teams.map(t => {
      if (t.id === userTeamId) {
        const players = [...t.players];
        const idx1 = players.findIndex(p => p.id === id1);
        const idx2 = players.findIndex(p => p.id === id2);
        if (idx1 !== -1 && idx2 !== -1) {
          const p1Injured = isPlayerInjured(players[idx1]);
          const p2Injured = isPlayerInjured(players[idx2]);
          if ((p1Injured && idx2 < 11) || (p2Injured && idx1 < 11)) {
            return t;
          }
          const temp = players[idx1];
          players[idx1] = players[idx2];
          players[idx2] = temp;
        }
        return { ...t, players };
      }
      return t;
    });
    setTeams(updatedTeams);
    saveCareer({ teams: updatedTeams });
  };

  // 1. Submit initial Buy / Loan / Free-Agent offer (only during open transfer windows!)
  const handleSubmitOutgoingOffer = (
    offerDraft: Omit<OutgoingTransferOffer, 'id' | 'status' | 'submittedWeek'>
  ) => {
    if (!transferWindow.isOpen) return;
    const newOffer: OutgoingTransferOffer = {
      ...offerDraft,
      id: `out_${offerDraft.player.id}_${Date.now()}`,
      status: 'pending',
      submittedWeek: currentWeek
    };

    const nextOutgoing = [newOffer, ...outgoingOffers];
    const bidNews: CareerSave['news'][0] = {
      id: `news_bid_sent_${Date.now()}`,
      week: currentWeek,
      headlineAr:
        offerDraft.kind === 'free_agent'
          ? `عرض عقد حر: ${userTeam.nameAr} يتواصل مع وكيل ${offerDraft.player.nameAr}`
          : offerDraft.kind === 'loan'
          ? `طلب إعارة رسمي: ${userTeam.nameAr} يطلب استعارة ${offerDraft.player.nameAr}`
          : `عرض شراء رسمي: ${userTeam.nameAr} يتقدم بـ €${offerDraft.initialFee}M لضم ${offerDraft.player.nameAr}`,
      headlineEn:
        offerDraft.kind === 'free_agent'
          ? `Free Agent Approach: ${userTeam.name} contacts ${offerDraft.player.name}`
          : offerDraft.kind === 'loan'
          ? `Loan Bid Sent: ${userTeam.name} approaches for ${offerDraft.player.name}`
          : `Official Bid: ${userTeam.name} offers €${offerDraft.initialFee}M for ${offerDraft.player.name}`,
      detailAr: 'العرض قيد المراجعة الآن؛ سيصلك رد النادي/الوكيل مع تقدم الأيام أو عند فحص الردود.',
      detailEn: 'Bid is pending review; reply arrives as days advance or via Check Replies.',
      category: 'transfer',
      timestamp: `الجولة ${currentWeek}`
    };

    const nextNews = [bidNews, ...news];
    setOutgoingOffers(nextOutgoing);
    setNews(nextNews);
    saveCareer({ outgoingOffers: nextOutgoing, news: nextNews });
  };

  // 2. Check & resolve all pending outgoing offers immediately
  const handleCheckOutgoingResponses = () => {
    if (!transferWindow.isOpen) return;
    let addedNews: CareerSave['news'] = [];
    const resolved = outgoingOffers.map(offer => {
      if (offer.status !== 'pending') return offer;
      const res = evaluateOutgoingOffer(offer, difficulty);
      addedNews.push({
        id: `news_resp_${offer.id}_${Date.now()}`,
        week: currentWeek,
        headlineAr: res.headlineAr,
        headlineEn: res.headlineEn,
        detailAr:
          res.status === 'approved'
            ? 'يمكنك الآن دخول غرفة المفاوضات لإتمام التوقيع!'
            : 'يمكنك إرسال عرض جديد بقيمة أو راتب أفضل.',
        detailEn:
          res.status === 'approved'
            ? 'You may now enter the Negotiation Room to finalize!'
            : 'Submit an improved offer to try again.',
        category: 'transfer',
        timestamp: `الجولة ${currentWeek}`
      });
      return {
        ...offer,
        status: res.status,
        responseHeadlineAr: res.headlineAr,
        responseHeadlineEn: res.headlineEn
      };
    });

    const nextNews = addedNews.length > 0 ? [...addedNews, ...news] : news;
    setOutgoingOffers(resolved);
    if (addedNews.length > 0) setNews(nextNews);
    saveCareer({ outgoingOffers: resolved, news: nextNews });
  };

  const handleDismissOutgoingOffer = (offerId: string) => {
    const nextOutgoing = outgoingOffers.filter(o => o.id !== offerId);
    setOutgoingOffers(nextOutgoing);
    saveCareer({ outgoingOffers: nextOutgoing });
  };

  // 3. Finalize an approved offer after negotiation (Buy / Loan IN / Free Agent)
  const handleCompleteApprovedOffer = (
    offerId: string,
    player: Player,
    paidNowFee: number,
    wage: number,
    exchangePlayerId?: string,
    loanInfo?: LoanInfo
  ) => {
    if (!transferWindow.isOpen) return;

    const currentUserClub = teams.find(t => t.id === userTeamId) || userTeam;
    const exchangedPlayer = exchangePlayerId
      ? currentUserClub.players.find(p => p.id === exchangePlayerId)
      : undefined;

    const isRealSellingClub = Boolean(
      !loanInfo &&
        player.clubId &&
        player.clubId !== userTeamId &&
        player.clubId !== 'free_agent' &&
        player.clubId !== 'csv_global' &&
        player.clubId !== 'intl_market'
    );

    const applySellingClubUpdate = (club: Team): Team => {
      const remaining = club.players.filter(p => p.id !== player.id);
      const nextClubPlayers = exchangedPlayer
        ? [
            ...remaining,
            {
              ...exchangedPlayer,
              isFreeAgent: false,
              transferListed: false,
              loanListed: false,
              loanInfo: undefined,
              clubId: club.id,
              clubName: club.name,
              clubNameAr: club.nameAr,
              leagueId: club.leagueId
            }
          ]
        : remaining;
      return {
        ...club,
        transferBudget: +(club.transferBudget + paidNowFee).toFixed(1),
        players: nextClubPlayers,
        rating: Math.round(
          nextClubPlayers.reduce((acc, p) => acc + p.overall, 0) / Math.max(1, nextClubPlayers.length)
        )
      };
    };

    const updatedTeams = teams.map(t => {
      if (t.id === userTeamId) {
        const signedPlayer: Player = {
          ...player,
          wage,
          isFreeAgent: false,
          transferListed: false,
          loanListed: false,
          loanInfo,
          clubId: t.id,
          clubName: t.name,
          clubNameAr: t.nameAr,
          leagueId: t.leagueId
        };
        let nextPlayers: Player[];
        if (exchangePlayerId) {
          const exchangeIdx = t.players.findIndex(p => p.id === exchangePlayerId);
          if (exchangeIdx !== -1 && exchangeIdx < 11) {
            nextPlayers = [...t.players];
            nextPlayers[exchangeIdx] = signedPlayer;
          } else {
            const remainingSquad = t.players.filter(p => p.id !== exchangePlayerId);
            nextPlayers = [...remainingSquad, signedPlayer];
          }
        } else {
          nextPlayers = [...t.players, signedPlayer];
        }
        return {
          ...t,
          transferBudget: Math.max(0, +(t.transferBudget - paidNowFee).toFixed(1)),
          players: nextPlayers,
          rating: Math.round(
            nextPlayers.reduce((acc, p) => acc + p.overall, 0) / Math.max(1, nextPlayers.length)
          )
        };
      }
      if (isRealSellingClub && player.clubId && t.id === player.clubId) {
        return applySellingClubUpdate(t);
      }
      return t;
    });

    const nextOverrides: Record<string, Team> = { ...worldClubOverrides };
    updatedTeams.forEach(t => {
      nextOverrides[t.id] = { ...t, isUser: t.id === userTeamId };
    });

    // If the selling club is outside the current league table, update it in worldClubOverrides too
    if (isRealSellingClub && player.clubId && !updatedTeams.some(t => t.id === player.clubId)) {
      const baseSeller =
        nextOverrides[player.clubId] ||
        ALL_MASTER_TEAMS.find(m => m.id === player.clubId);
      if (baseSeller) {
        const clonedSeller = JSON.parse(JSON.stringify(baseSeller)) as Team;
        nextOverrides[player.clubId] = {
          ...applySellingClubUpdate(clonedSeller),
          isUser: false
        };
      }
    }

    const nextOutgoing = outgoingOffers.filter(o => o.id !== offerId);
    const updatedMarket = availableMarketPlayers.filter(p => p.id !== player.id);

    const dealTypeHeadlineAr = loanInfo
      ? `صفقة إعارة رسمية: ${userTeam.nameAr} يستعير ${player.nameAr} (${loanInfo.durationMonths} شهور)!`
      : player.isFreeAgent
      ? `توقيع حر: ${userTeam.nameAr} يضم ${player.nameAr} مجاناً!`
      : `صفقة مكتملة: ${userTeam.nameAr} يتعاقد مع ${player.nameAr}!`;
    const dealTypeHeadlineEn = loanInfo
      ? `Loan Completed: ${userTeam.name} signs ${player.name} on ${loanInfo.durationMonths}m loan!`
      : player.isFreeAgent
      ? `Free Transfer: ${userTeam.name} signs free agent ${player.name}!`
      : `Transfer Complete: ${userTeam.name} signs ${player.name}!`;

    const transferNews: CareerSave['news'][0] = {
      id: `news_trans_${Date.now()}`,
      week: currentWeek,
      headlineAr: dealTypeHeadlineAr,
      headlineEn: dealTypeHeadlineEn,
      detailAr: loanInfo
        ? `رسوم الإعارة €${paidNowFee}M · نسبة تحمل الراتب ${loanInfo.wageSharePct}%${
            loanInfo.buyOptionFee ? ` · خيار شراء €${loanInfo.buyOptionFee}M` : ''
          }.`
        : `أُغلقت الصفقة بنجاح مقابل €${paidNowFee}M وراتب أسبوعي €${wage}K.`,
      detailEn: loanInfo
        ? `Loan fee €${paidNowFee}M · ${loanInfo.wageSharePct}% wage share${
            loanInfo.buyOptionFee ? ` · Buy option €${loanInfo.buyOptionFee}M` : ''
          }.`
        : `Deal completed for €${paidNowFee}M and €${wage}K/wk wage.`,
      category: 'transfer',
      timestamp: `الجولة ${currentWeek}`
    };

    const nextNews = [transferNews, ...news];
    setTeams(updatedTeams);
    setWorldClubOverrides(nextOverrides);
    setOutgoingOffers(nextOutgoing);
    setAvailableMarketPlayers(updatedMarket);
    setNews(nextNews);

    saveCareer({
      teams: updatedTeams,
      worldClubOverrides: nextOverrides,
      outgoingOffers: nextOutgoing,
      news: nextNews
    });
  };

  // 4. Put squad player on Transfer List or Loan List (NO instant sale — awaits club bids!)
  const handleTogglePlayerListing = (playerId: string, listType: 'transfer' | 'loan') => {
    const updatedTeams = teams.map(t => {
      if (t.id !== userTeamId) return t;
      return {
        ...t,
        players: t.players.map(p => {
          if (p.id !== playerId) return p;
          if (listType === 'transfer') {
            return { ...p, transferListed: !p.transferListed };
          }
          return { ...p, loanListed: !p.loanListed };
        })
      };
    });

    const nextUserClub = updatedTeams.find(t => t.id === userTeamId) || userTeam;
    const nextIncoming = transferWindow.isOpen
      ? generateIncomingOffersForClub(
          nextUserClub,
          allTeamsPool,
          currentWeek,
          difficulty,
          incomingOffers,
          true
        )
      : incomingOffers;

    setTeams(updatedTeams);
    setIncomingOffers(nextIncoming);
    saveCareer({ teams: updatedTeams, incomingOffers: nextIncoming });
  };

  // 5. Explicitly request/refresh incoming offers from clubs needing listed players
  const handleRequestClubInterest = () => {
    if (!transferWindow.isOpen) return;
    const nextIncoming = generateIncomingOffersForClub(
      userTeam,
      allTeamsPool,
      currentWeek,
      difficulty,
      incomingOffers,
      true
    );
    setIncomingOffers(nextIncoming);
    saveCareer({ incomingOffers: nextIncoming });
  };

  // 6. Accept incoming Buy or Loan OUT offer from a club
  const handleAcceptIncomingOffer = (
    offerId: string,
    finalFee?: number,
    finalWageShare?: number
  ) => {
    if (!transferWindow.isOpen) return;
    const offer = incomingOffers.find(o => o.id === offerId);
    if (!offer) return;
    const targetPlayer = userTeam.players.find(p => p.id === offer.playerId);
    if (!targetPlayer) return;

    const settledFee = finalFee !== undefined ? finalFee : offer.offeredFee;
    const settledWageShare = finalWageShare !== undefined ? finalWageShare : offer.wageSharePct ?? 80;

    const addSoldPlayerToBuyer = (club: Team): Team => {
      const alreadyHas = club.players.some(p => p.id === targetPlayer.id);
      const nextPlayers = alreadyHas
        ? club.players
        : [
            ...club.players,
            {
              ...targetPlayer,
              clubId: club.id,
              clubName: club.name,
              clubNameAr: club.nameAr,
              leagueId: club.leagueId,
              isFreeAgent: false,
              transferListed: false,
              loanListed: false,
              loanInfo: undefined
            }
          ];
      return {
        ...club,
        transferBudget: Math.max(0, +(club.transferBudget - settledFee).toFixed(1)),
        players: nextPlayers,
        rating: Math.round(
          nextPlayers.reduce((acc, p) => acc + p.overall, 0) / Math.max(1, nextPlayers.length)
        )
      };
    };

    const updatedTeams = teams.map(t => {
      if (t.id === userTeamId) {
        const nextPlayers = t.players.filter(p => p.id !== offer.playerId);
        return {
          ...t,
          transferBudget: +(t.transferBudget + settledFee).toFixed(1),
          players: nextPlayers,
          rating: Math.round(
            nextPlayers.reduce((acc, p) => acc + p.overall, 0) / Math.max(1, nextPlayers.length)
          )
        };
      }
      if (offer.kind === 'buy' && t.id === offer.biddingClubId) {
        return addSoldPlayerToBuyer(t);
      }
      return t;
    });

    const nextOverrides: Record<string, Team> = { ...worldClubOverrides };
    updatedTeams.forEach(t => {
      nextOverrides[t.id] = { ...t, isUser: t.id === userTeamId };
    });

    if (
      offer.kind === 'buy' &&
      offer.biddingClubId &&
      !updatedTeams.some(t => t.id === offer.biddingClubId)
    ) {
      const baseBuyer =
        nextOverrides[offer.biddingClubId] ||
        ALL_MASTER_TEAMS.find(m => m.id === offer.biddingClubId);
      if (baseBuyer) {
        const clonedBuyer = JSON.parse(JSON.stringify(baseBuyer)) as Team;
        nextOverrides[offer.biddingClubId] = {
          ...addSoldPlayerToBuyer(clonedBuyer),
          isUser: false
        };
      }
    }

    let nextOutgoingLoaned = [...outgoingLoanedPlayers];
    if (offer.kind === 'loan') {
      const loanedOutPlayer: Player = {
        ...targetPlayer,
        clubId: userTeamId,
        clubName: userTeam.name,
        clubNameAr: userTeam.nameAr,
        transferListed: false,
        loanListed: false,
        loanInfo: {
          direction: 'outgoing',
          otherClubId: offer.biddingClubId,
          otherClubName: offer.biddingClubName,
          otherClubNameAr: offer.biddingClubNameAr,
          durationMonths: offer.loanDurationMonths || 12,
          remainingSeasons: 1,
          loanFee: settledFee,
          wageSharePct: settledWageShare,
          buyOptionFee: offer.buyOptionFee
        }
      };
      nextOutgoingLoaned = [loanedOutPlayer, ...nextOutgoingLoaned];
    }

    const nextIncoming = incomingOffers.filter(o => o.playerId !== offer.playerId);
    const dealNews: CareerSave['news'][0] = {
      id: `news_inc_accept_${Date.now()}`,
      week: currentWeek,
      headlineAr:
        offer.kind === 'loan'
          ? `إعارة رسمية: ${targetPlayer.nameAr} ينتقل معاراً إلى ${offer.biddingClubNameAr}`
          : `بيع رسمي: ${targetPlayer.nameAr} ينتقل إلى ${offer.biddingClubNameAr} مقابل €${settledFee}M`,
      headlineEn:
        offer.kind === 'loan'
          ? `Loan Out: ${targetPlayer.name} joins ${offer.biddingClubName} on loan`
          : `Player Sold: ${targetPlayer.name} departs to ${offer.biddingClubName} for €${settledFee}M`,
      detailAr:
        offer.kind === 'loan'
          ? `حصل النادي على رسوم إعارة €${settledFee}M ويتحمل النادي المستعير ${settledWageShare}% من الراتب.`
          : `أُبرمت الصفقة ودخل خزينة النادي مبلغ €${settledFee}M.`,
      detailEn:
        offer.kind === 'loan'
          ? `Club receives €${settledFee}M loan fee with ${settledWageShare}% wage covered.`
          : `Club treasury received €${settledFee}M transfer fee.`,
      category: 'transfer',
      timestamp: `الجولة ${currentWeek}`
    };

    const nextNews = [dealNews, ...news];
    setTeams(updatedTeams);
    setWorldClubOverrides(nextOverrides);
    setIncomingOffers(nextIncoming);
    setOutgoingLoanedPlayers(nextOutgoingLoaned);
    setNews(nextNews);

    saveCareer({
      teams: updatedTeams,
      worldClubOverrides: nextOverrides,
      incomingOffers: nextIncoming,
      outgoingLoanedPlayers: nextOutgoingLoaned,
      news: nextNews
    });
  };

  const handleRejectIncomingOffer = (offerId: string) => {
    const nextIncoming = incomingOffers.filter(o => o.id !== offerId);
    setIncomingOffers(nextIncoming);
    saveCareer({ incomingOffers: nextIncoming });
  };

  // 7. Activate permanent Buy Option on an incoming loaned player
  const handleActivateLoanBuyOption = (playerId: string) => {
    if (!transferWindow.isOpen) return;
    const loaned = userTeam.players.find(p => p.id === playerId && p.loanInfo?.buyOptionFee);
    if (!loaned || !loaned.loanInfo?.buyOptionFee) return;
    const fee = loaned.loanInfo.buyOptionFee;
    if (userTeam.transferBudget < fee) return;

    const updatedTeams = teams.map(t => {
      if (t.id !== userTeamId) return t;
      return {
        ...t,
        transferBudget: +(t.transferBudget - fee).toFixed(1),
        players: t.players.map(p =>
          p.id === playerId ? { ...p, loanInfo: undefined } : p
        )
      };
    });

    const buyNews: CareerSave['news'][0] = {
      id: `news_buyopt_${Date.now()}`,
      week: currentWeek,
      headlineAr: `تفعيل خيار الشراء: ${loaned.nameAr} يوقّع نهائياً مع ${userTeam.nameAr}!`,
      headlineEn: `Option Triggered: ${loaned.name} joins ${userTeam.name} permanently!`,
      detailAr: `دفع النادي قيمة بند الشراء (€${fee}M) وأصبح اللاعب ملكاً للنادي.`,
      detailEn: `Club activated the €${fee}M buyout option.`,
      category: 'transfer',
      timestamp: `الجولة ${currentWeek}`
    };

    const nextNews = [buyNews, ...news];
    const nextOverrides = { ...worldClubOverrides };
    updatedTeams.forEach(t => {
      nextOverrides[t.id] = { ...t, isUser: t.id === userTeamId };
    });
    setTeams(updatedTeams);
    setWorldClubOverrides(nextOverrides);
    setNews(nextNews);
    saveCareer({ teams: updatedTeams, worldClubOverrides: nextOverrides, news: nextNews });
  };

  // 8. Recall a player currently out on loan back to squad
  const handleRecallLoanedPlayer = (playerId: string) => {
    const recalled = outgoingLoanedPlayers.find(p => p.id === playerId);
    if (!recalled) return;

    const restoredPlayer: Player = {
      ...recalled,
      loanInfo: undefined,
      loanListed: false
    };

    const updatedTeams = teams.map(t =>
      t.id === userTeamId ? { ...t, players: [...t.players, restoredPlayer] } : t
    );
    const nextOutgoingLoaned = outgoingLoanedPlayers.filter(p => p.id !== playerId);
    const nextOverrides = { ...worldClubOverrides };
    updatedTeams.forEach(t => {
      nextOverrides[t.id] = { ...t, isUser: t.id === userTeamId };
    });

    setTeams(updatedTeams);
    setWorldClubOverrides(nextOverrides);
    setOutgoingLoanedPlayers(nextOutgoingLoaned);
    saveCareer({ teams: updatedTeams, worldClubOverrides: nextOverrides, outgoingLoanedPlayers: nextOutgoingLoaned });
  };

  // Spend scout report budget for scouting missions
  const handleSpendScoutBudget = (cost: number) => {
    const updatedTeams = teams.map(t => {
      if (t.id === userTeamId) {
        return {
          ...t,
          transferBudget: Math.max(0, +(t.transferBudget - cost).toFixed(1))
        };
      }
      return t;
    });
    setTeams(updatedTeams);
    saveCareer({ teams: updatedTeams });
  };

  // Natural stamina recovery happens automatically during rest days between matches

  // Youth Academy Handlers
  const handlePromoteYouthPlayer = (youthId: string) => {
    const yp = youthSquad.find(y => y.id === youthId);
    if (!yp) return;
    const promotedPlayer = promoteYouthToSeniorPlayer(yp);
    const updatedTeams = teams.map(t =>
      t.id === userTeamId
        ? {
            ...t,
            players: [
              ...t.players,
              {
                ...promotedPlayer,
                clubId: t.id,
                clubName: t.name,
                clubNameAr: t.nameAr,
                leagueId: t.leagueId
              }
            ]
          }
        : t
    );
    const nextYouth = youthSquad.filter(y => y.id !== youthId);
    const promoNews: CareerSave['news'][0] = {
      id: `news_youth_promo_${Date.now()}`,
      week: currentWeek,
      headlineAr: `تصعيد موهبة: ${yp.firstName} ${yp.lastName} ينضم للفريق الأول!`,
      headlineEn: `Academy Graduate: ${yp.firstName} ${yp.lastName} promoted to First Team!`,
      detailAr: `وقّع اللاعب الشاب (${yp.position}) عقده الاحترافي مع الفريق الأول بتقييم ${promotedPlayer.overall}.`,
      detailEn: `The ${yp.age}-year-old ${yp.position} steps up to the senior squad at ${promotedPlayer.overall} OVR.`,
      category: 'board',
      timestamp: `الجولة ${currentWeek}`
    };
    const nextNews = [promoNews, ...news];
    const nextOverrides = { ...worldClubOverrides };
    updatedTeams.forEach(t => {
      nextOverrides[t.id] = { ...t, isUser: t.id === userTeamId };
    });
    setTeams(updatedTeams);
    setWorldClubOverrides(nextOverrides);
    setYouthSquad(nextYouth);
    setNews(nextNews);
    saveCareer({ teams: updatedTeams, worldClubOverrides: nextOverrides, youthSquad: nextYouth, news: nextNews });
  };

  const handleReleaseYouthPlayer = (youthId: string) => {
    const nextYouth = youthSquad.filter(y => y.id !== youthId);
    setYouthSquad(nextYouth);
    saveCareer({ youthSquad: nextYouth });
  };

  const handleChangeYouthPlan = (youthId: string, planNameEn: string, planNameAr: string) => {
    const nextYouth = youthSquad.map(y =>
      y.id === youthId ? { ...y, developmentPlan: planNameEn, developmentPlanAr: planNameAr } : y
    );
    setYouthSquad(nextYouth);
    saveCareer({ youthSquad: nextYouth });
  };

  const handleDispatchYouthScout = (
    scoutId: string,
    countryCode: string,
    durationMonths: YouthScoutDurationMonths,
    positionFocus: YouthScoutPositionFocus
  ) => {
    const opt = SCOUT_MISSION_OPTIONS.find(o => o.months === durationMonths) || SCOUT_MISSION_OPTIONS[0];
    if (userTeam.transferBudget < opt.baseCost) return;
    const country = WORLD_SCOUTING_COUNTRIES.find(c => c.code === countryCode) || WORLD_SCOUTING_COUNTRIES[0];
    const scoutObj = youthScouts.find(s => s.id === scoutId);
    if (!scoutObj) return;

    const updatedTeams = teams.map(t =>
      t.id === userTeamId
        ? { ...t, transferBudget: Math.max(0, +(t.transferBudget - opt.baseCost).toFixed(1)) }
        : t
    );

    // Deliver initial scouting sighting right away so player sees immediate activity
    const initialFindings: YouthPlayer[] = [
      generateScoutedYouthPlayer(country.code, positionFocus, scoutObj.judgmentStars)
    ];

    const nextScouts = youthScouts.map(s =>
      s.id === scoutId
        ? {
            ...s,
            countryCode: country.code,
            countryNameEn: country.nameEn,
            countryNameAr: country.nameAr,
            flag: country.flag,
            durationMonths,
            totalDays: opt.days,
            remainingDays: opt.days,
            positionFocus,
            status: 'scouting' as const,
            discoveredPlayers: initialFindings
          }
        : s
    );

    setTeams(updatedTeams);
    setYouthScouts(nextScouts);
    saveCareer({ teams: updatedTeams, youthScouts: nextScouts });
  };

  const handleSignScoutedYouth = (scoutId: string, youthId: string) => {
    const scout = youthScouts.find(s => s.id === scoutId);
    const prospect = scout?.discoveredPlayers.find(p => p.id === youthId);
    if (!prospect) return;

    const nextYouth = [prospect, ...youthSquad];
    const nextScouts = youthScouts.map(s =>
      s.id === scoutId
        ? { ...s, discoveredPlayers: s.discoveredPlayers.filter(p => p.id !== youthId) }
        : s
    );
    setYouthSquad(nextYouth);
    setYouthScouts(nextScouts);
    saveCareer({ youthSquad: nextYouth, youthScouts: nextScouts });
  };

  const handleDismissScoutedYouth = (scoutId: string, youthId: string) => {
    const nextScouts = youthScouts.map(s =>
      s.id === scoutId
        ? { ...s, discoveredPlayers: s.discoveredPlayers.filter(p => p.id !== youthId) }
        : s
    );
    setYouthScouts(nextScouts);
    saveCareer({ youthScouts: nextScouts });
  };

  // Press Conference Answer
  const handlePressAnswer = (
    moraleImpact: number,
    fanTrustImpact: number,
    boardTrustImpact: number,
    headlineAr: string,
    headlineEn: string
  ) => {
    const newMorale = Math.min(100, Math.max(10, fanLoyalty + fanTrustImpact));
    const newBoard = Math.min(100, Math.max(10, boardConfidence + boardTrustImpact));

    const pressNews: CareerSave['news'][0] = {
      id: `news_press_${Date.now()}`,
      week: currentWeek,
      headlineAr,
      headlineEn,
      detailAr: `تصريحات مثيرة للمدرب ${managerName} تثير تفاعل المشجعين والإدارة.`,
      detailEn: `Bold quotes from manager ${managerName} spark debate across the press room.`,
      category: 'board',
      timestamp: `الجولة ${currentWeek}`
    };

    setFanLoyalty(newMorale);
    setBoardConfidence(newBoard);
    setNews(prev => [pressNews, ...prev]);
    setIsPressOpen(false);

    saveCareer({
      fanLoyalty: newMorale,
      boardConfidence: newBoard,
      news: [pressNews, ...news]
    });
  };

  // Determine league standings, champion, and end-of-season qualification / promotion / relegation outcome
  const sortedTeams = useMemo(() => sortLeagueStandings(teams), [teams]);
  const championTeam = sortedTeams[0] || userTeam;
  const isUserChampion = championTeam.id === userTeamId;
  const userRank = Math.max(1, sortedTeams.findIndex(t => t.id === userTeamId) + 1);
  const seasonOutcome = useMemo(
    () =>
      evaluateSeasonOutcome(
        selectedLeagueId || userTeam.leagueId || 'league_saudi',
        userRank,
        sortedTeams.length,
        isUserChampion
      ),
    [selectedLeagueId, userTeam.leagueId, userRank, sortedTeams.length, isUserChampion]
  );

  // Advance to next season applying relegation to Division 2, promotion to Tier 1, and European qualification
  const handleStartNextSeason = () => {
    const nextSeasonNum = currentSeason + 1;

    // Resolve expiring Loans: return incoming loans, trigger AI buy-options on high-performing outgoing loans,
    // and bring back remaining outgoing loaned players with +2 OVR match growth abroad!
    let loanBuyoutCash = 0;
    const loanSettlementNews: CareerSave['news'] = [];
    const returnedLoanPlayers: Player[] = [];

    outgoingLoanedPlayers.forEach(lp => {
      const optFee = lp.loanInfo?.buyOptionFee;
      if (optFee && lp.overall >= 74 && Math.random() < 0.42) {
        loanBuyoutCash = +(loanBuyoutCash + optFee).toFixed(1);
        loanSettlementNews.push({
          id: `news_loan_buyout_${lp.id}_${Date.now()}`,
          week: 1,
          headlineAr: `تفعيل بند الشراء: ${lp.loanInfo?.otherClubNameAr || 'النادي المستعير'} يضم ${lp.nameAr} مقابل €${optFee}M`,
          headlineEn: `Loan Buyout Triggered: ${lp.loanInfo?.otherClubName || 'Borrowing club'} signs ${lp.name} for €${optFee}M`,
          detailAr: `بعد تألقه خلال فترة الإعارة، فعّل النادي خيار الشراء الدائم وأضيفت €${optFee}M لميزانيتك.`,
          detailEn: `After a strong loan spell, the buy option was exercised (+€${optFee}M to budget).`,
          category: 'transfer',
          timestamp: `الموسم ${nextSeasonNum}`
        });
      } else {
        returnedLoanPlayers.push({
          ...lp,
          overall: Math.min(96, lp.overall + 2),
          pace: Math.min(99, lp.pace + 2),
          passing: Math.min(99, lp.passing + 2),
          dribbling: Math.min(99, lp.dribbling + 2),
          seasonOvrDelta: 2,
          loanInfo: undefined,
          loanListed: false
        });
      }
    });

    const teamsWithLoansResolved = teams.map(t => {
      if (t.id !== userTeamId) return t;
      const keptPlayers = t.players.filter(p => !p.loanInfo || p.loanInfo.direction !== 'incoming');
      return {
        ...t,
        transferBudget: +(t.transferBudget + loanBuyoutCash).toFixed(1),
        players: [...keptPlayers, ...returnedLoanPlayers].map(p => ({
          ...p,
          seasonOvrDelta: p.seasonOvrDelta || 0,
          injury: null,
          stamina: 100
        }))
      };
    });

    const nextTeams = buildNextSeasonTeams(teamsWithLoansResolved, userTeamId, seasonOutcome, allTeamsPool);
    const freshFixtures = generateSeasonFixtures(nextTeams);
    const nextTotalWeeks =
      freshFixtures.length > 0 ? Math.max(...freshFixtures.map(f => f.week)) : 10;

    const nextUserClub = nextTeams.find(t => t.id === userTeamId) || nextTeams[0];
    const nextWorldOverrides: Record<string, Team> = { ...worldClubOverrides };
    teamsWithLoansResolved.forEach(t => {
      nextWorldOverrides[t.id] = { ...t, isUser: false };
    });
    nextTeams.forEach(t => {
      nextWorldOverrides[t.id] = { ...t, isUser: t.id === userTeamId };
    });
    const nextAllPool = [
      ...nextTeams,
      ...Object.values(nextWorldOverrides).filter(wt => !nextTeams.some(nt => nt.id === wt.id)),
      ...ALL_MASTER_TEAMS.filter(
        it => !nextTeams.some(nt => nt.id === it.id) && !nextWorldOverrides[it.id]
      )
    ];
    const nextTournaments = initializeCareerTournaments(
      nextUserClub,
      nextAllPool,
      seasonOutcome.qualifiedTournamentId,
      nextSeasonNum
    );

    const nextLeagueMeta = getLeagueMeta(seasonOutcome.nextLeagueId);
    const qualCupMeta = seasonOutcome.qualifiedTournamentId
      ? EUROPEAN_AND_GLOBAL_TOURNAMENTS.find(t => t.id === seasonOutcome.qualifiedTournamentId)
      : null;

    const transitionNews: CareerSave['news'][0] = {
      id: `news_season_${nextSeasonNum}_${Date.now()}`,
      week: 1,
      headlineAr:
        seasonOutcome.outcomeType === 'relegated'
          ? `بداية مرحلة جديدة: ${nextUserClub.nameAr} في ${nextLeagueMeta.nameAr}`
          : seasonOutcome.outcomeType === 'promoted'
          ? `عودة الأبطال: ${nextUserClub.nameAr} يصعد رسمياً إلى ${nextLeagueMeta.nameAr}!`
          : qualCupMeta
          ? `تحدي قاري: ${nextUserClub.nameAr} يستعد لخوض ${qualCupMeta.nameAr} هذا الموسم!`
          : `انطلاق الموسم ${nextSeasonNum}: ${nextUserClub.nameAr} في ${nextLeagueMeta.nameAr}`,
      headlineEn:
        seasonOutcome.outcomeType === 'relegated'
          ? `New Chapter: ${nextUserClub.name} begins in ${nextLeagueMeta.name}`
          : seasonOutcome.outcomeType === 'promoted'
          ? `Promoted: ${nextUserClub.name} returns to ${nextLeagueMeta.name}!`
          : qualCupMeta
          ? `Continental Campaign: ${nextUserClub.name} enters ${qualCupMeta.name}!`
          : `Season ${nextSeasonNum} Kickoff: ${nextUserClub.name} in ${nextLeagueMeta.name}`,
      detailAr: qualCupMeta
        ? `بعد إنهاء الموسم السابق في المركز #${seasonOutcome.rank}، سيخوض الفريق مباريات ${qualCupMeta.nameAr} بجانب منافسات الدوري.`
        : `تم تحديث جدول المباريات وميزانية النادي (+€${seasonOutcome.prizeMoney}M) لانطلاق الموسم ${nextSeasonNum}.`,
      detailEn: qualCupMeta
        ? `Having finished #${seasonOutcome.rank} last season, the club will compete in ${qualCupMeta.name} alongside the league.`
        : `Fixtures and club budget (+€${seasonOutcome.prizeMoney}M) updated for Season ${nextSeasonNum}.`,
      category: 'board',
      timestamp: language === 'ar' ? `الموسم ${nextSeasonNum}` : `Season ${nextSeasonNum}`
    };

    const nextNews = [transitionNews, ...loanSettlementNews, ...news].slice(0, 40);
    const nextSeasonYouth = youthSquad.map(yp => ({
      ...yp,
      age: Math.min(18, yp.age + 1),
      seasonOvrDelta: 0,
      lastGrowthNoteAr: undefined,
      lastGrowthNoteEn: undefined
    }));

    const nextOffsetSeason = calendarDayOffset + 10;
    const nextContract = generateClubContract(
      nextUserClub,
      seasonOutcome.nextLeagueId,
      nextSeasonNum,
      difficulty,
      seasonOutcome.qualifiedTournamentId,
      nextTournaments
    );
    const nextContractMsg = generateContractBoardMessage(
      nextUserClub,
      nextContract,
      managerName,
      1
    );
    const nextMsgs = [nextContractMsg, ...boardMessages];

    setSelectedLeagueId(seasonOutcome.nextLeagueId);
    setQualifiedTournamentId(seasonOutcome.qualifiedTournamentId);
    setCurrentSeason(nextSeasonNum);
    setCurrentWeek(1);
    setTotalWeeks(nextTotalWeeks);
    setDaysUntilMatch(3);
    setCalendarDayOffset(nextOffsetSeason);
    setFixtures(freshFixtures);
    setTeams(nextTeams);
    setWorldClubOverrides(nextWorldOverrides);
    setYouthSquad(nextSeasonYouth);
    setTournaments(nextTournaments);
    setNews(nextNews);
    setBoardContract(nextContract);
    setBoardMessages(nextMsgs);
    setOutgoingOffers([]);
    setIncomingOffers([]);
    setOutgoingLoanedPlayers([]);
    setGameState('CAREER');
    setActiveTab('hub');
    setBoardInboxInitialTab('messages');
    setIsBoardInboxOpen(true);

    saveCareer({
      selectedLeagueId: seasonOutcome.nextLeagueId,
      qualifiedTournamentId: seasonOutcome.qualifiedTournamentId,
      currentSeason: nextSeasonNum,
      currentWeek: 1,
      totalWeeks: nextTotalWeeks,
      daysUntilMatch: 3,
      calendarDayOffset: nextOffsetSeason,
      fixtures: freshFixtures,
      teams: nextTeams,
      worldClubOverrides: nextWorldOverrides,
      youthSquad: nextSeasonYouth,
      tournaments: nextTournaments,
      news: nextNews,
      boardContract: nextContract,
      boardMessages: nextMsgs,
      outgoingOffers: [],
      incomingOffers: [],
      outgoingLoanedPlayers: []
    });
  };

  // Refresh external club job offers from agent
  const handleRefreshJobOffers = () => {
    const freshOffers = generateIncomingClubOffers(
      userTeamId,
      allTeamsPool,
      currentWeek,
      boardContract?.status === 'failed_sacked',
      boardConfidence,
      userRank,
      jobOffers
    );
    setJobOffers(freshOffers);
    saveCareer({ jobOffers: freshOffers });
  };

  // Decline an external club coaching offer
  const handleDeclineJobOffer = (offerId: string) => {
    const nextOffers = jobOffers.filter(o => o.id !== offerId);
    setJobOffers(nextOffers);
    saveCareer({ jobOffers: nextOffers });
  };

  // Accept an external club coaching offer -> move manager to that club & preserve old club's bought/existing squad
  const handleAcceptJobOffer = (offerId: string) => {
    const offer = jobOffers.find(o => o.id === offerId);
    if (!offer) return;

    // 1. Preserve the club we are leaving with ALL players bought & all existing players (nothing lost unless sold)
    const oldLoanReturns: Player[] = outgoingLoanedPlayers
      .filter(lp => !lp.clubId || lp.clubId === userTeamId)
      .map(lp => ({
        ...lp,
        loanInfo: undefined,
        loanListed: false
      }));

    const nextWorldOverrides: Record<string, Team> = { ...worldClubOverrides };
    teams.forEach(t => {
      if (t.id === userTeamId) {
        const existingIds = new Set(t.players.map(p => p.id));
        const mergedPlayers = [
          ...t.players,
          ...oldLoanReturns.filter(rp => !existingIds.has(rp.id))
        ];
        nextWorldOverrides[t.id] = {
          ...t,
          isUser: false,
          players: mergedPlayers,
          rating: Math.round(
            mergedPlayers.reduce((acc, p) => acc + p.overall, 0) / Math.max(1, mergedPlayers.length)
          )
        };
      } else {
        nextWorldOverrides[t.id] = { ...t, isUser: false };
      }
    });

    // 2. Load target league using living world club rosters (keeping every club's bought/existing squad)
    const targetLeague = offer.leagueId || 'league_epl';
    const resolveLivingClub = (clubId: string): Team | undefined => {
      const fromOverride = nextWorldOverrides[clubId];
      if (fromOverride) return JSON.parse(JSON.stringify(fromOverride)) as Team;
      const fromMaster = ALL_MASTER_TEAMS.find(m => m.id === clubId);
      if (fromMaster) return JSON.parse(JSON.stringify(fromMaster)) as Team;
      return undefined;
    };

    const targetLeagueIds = new Set<string>();
    ALL_MASTER_TEAMS.forEach(t => {
      if (t.leagueId === targetLeague) targetLeagueIds.add(t.id);
    });
    Object.values(nextWorldOverrides).forEach(t => {
      if (t.leagueId === targetLeague) targetLeagueIds.add(t.id);
    });
    targetLeagueIds.add(offer.clubId);

    const baseLeagueTeams: Team[] = [];
    targetLeagueIds.forEach(cid => {
      const club = resolveLivingClub(cid);
      if (!club) return;
      baseLeagueTeams.push({
        ...club,
        isUser: cid === offer.clubId,
        leagueId: club.leagueId || targetLeague,
        transferBudget: cid === offer.clubId ? Math.max(club.transferBudget, offer.offeredBudget) : club.transferBudget,
        stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
        players: club.players.map(p => ({
          ...p,
          goals: 0,
          assists: 0,
          yellowCards: 0,
          redCards: 0,
          matchesPlayed: 0
        }))
      });
    });

    baseLeagueTeams.forEach(t => {
      nextWorldOverrides[t.id] = { ...t, isUser: t.id === offer.clubId };
    });

    const newUserClub = baseLeagueTeams.find(t => t.id === offer.clubId) || baseLeagueTeams[0];
    const generatedFixtures = generateSeasonFixtures(baseLeagueTeams);
    const nextTotalWeeks = generatedFixtures.length > 0 ? Math.max(...generatedFixtures.map(f => f.week)) : 10;
    const poolMap = new Map<string, Team>();
    ALL_MASTER_TEAMS.forEach(t => poolMap.set(t.id, t));
    Object.values(nextWorldOverrides).forEach(t => poolMap.set(t.id, t));
    baseLeagueTeams.forEach(t => poolMap.set(t.id, t));
    const pool = Array.from(poolMap.values());
    const nextTournaments = initializeCareerTournaments(newUserClub, pool, newUserClub.rating >= 83 ? 'ucl' : null, currentSeason);

    const newContract = generateClubContract(
      newUserClub,
      targetLeague,
      currentSeason,
      difficulty,
      newUserClub.rating >= 83 ? 'ucl' : null,
      nextTournaments,
      offer.strictness
    );
    const newMsg = generateContractBoardMessage(newUserClub, newContract, managerName, 1);
    const nextMsgs = [newMsg, ...boardMessages];
    const diffProfile = getDifficultyProfile(difficulty);

    const moveNews: CareerSave['news'][0] = {
      id: `news_move_${Date.now()}`,
      week: 1,
      headlineAr: `انتقال تدريبي ضخم: ${managerName} يتولى تدريب ${newUserClub.nameAr}!`,
      headlineEn: `Managerial Switch: ${managerName} takes charge of ${newUserClub.name}!`,
      detailAr: `وقّع المدرب عقده الجديد مع ${newUserClub.nameAr} بميزانية €${newUserClub.transferBudget}M وشرط تعاقدي واضح من الإدارة.`,
      detailEn: `Signed new contract with ${newUserClub.name}, receiving €${newUserClub.transferBudget}M budget.`,
      category: 'board',
      timestamp: `الموسم ${currentSeason}`
    };

    const nextNews = [moveNews, ...news];

    setSelectedLeagueId(targetLeague);
    setUserTeamId(newUserClub.id);
    setCurrentWeek(1);
    setTotalWeeks(nextTotalWeeks);
    setDaysUntilMatch(3);
    setCalendarDayOffset(calendarDayOffset + 5);
    setBoardConfidence(diffProfile.initialBoard);
    setFanLoyalty(85);
    setTeams(baseLeagueTeams);
    setWorldClubOverrides(nextWorldOverrides);
    setFixtures(generatedFixtures);
    setTournaments(nextTournaments);
    setQualifiedTournamentId(newUserClub.rating >= 83 ? 'ucl' : null);
    setBoardContract(newContract);
    setBoardMessages(nextMsgs);
    setJobOffers([]);
    setOutgoingOffers([]);
    setIncomingOffers([]);
    setOutgoingLoanedPlayers([]);
    setNews(nextNews);
    setGameState('CAREER');
    setActiveTab('hub');
    setBoardInboxInitialTab('messages');
    setIsBoardInboxOpen(true);

    saveCareer({
      userTeamId: newUserClub.id,
      selectedLeagueId: targetLeague,
      currentWeek: 1,
      totalWeeks: nextTotalWeeks,
      daysUntilMatch: 3,
      calendarDayOffset: calendarDayOffset + 5,
      boardConfidence: diffProfile.initialBoard,
      fanLoyalty: 85,
      teams: baseLeagueTeams,
      worldClubOverrides: nextWorldOverrides,
      fixtures: generatedFixtures,
      tournaments: nextTournaments,
      qualifiedTournamentId: newUserClub.rating >= 83 ? 'ucl' : null,
      boardContract: newContract,
      boardMessages: nextMsgs,
      jobOffers: [],
      outgoingOffers: [],
      incomingOffers: [],
      outgoingLoanedPlayers: [],
      news: nextNews
    });
  };

  // Reset current active career slot
  const handleResetCareer = () => {
    setIsBoardInboxOpen(false);
    handleDeleteSavedCareer(activeCareerId);
    setGameState('MAIN_MENU');
  };

  // Determine true Golden Boot top scorer across ALL teams in the active league
  let topScorer: { name: string; nameAr: string; goals: number; assists: number; overall: number } | null = null;
  teams.forEach(t => {
    t.players.forEach(p => {
      const goals = p.goals || 0;
      const assists = p.assists || 0;
      if (
        !topScorer ||
        goals > topScorer.goals ||
        (goals === topScorer.goals && assists > topScorer.assists) ||
        (goals === topScorer.goals && assists === topScorer.assists && p.overall > topScorer.overall)
      ) {
        topScorer = { name: p.name, nameAr: p.nameAr, goals, assists, overall: p.overall };
      }
    });
  });
  const resolvedTopScorer = topScorer || { name: '—', nameAr: '—', goals: 0 };

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="ios-liquid-theme min-h-screen relative bg-[#040a1a] text-slate-100 flex flex-col selection:bg-[#30d158] selection:text-black overflow-x-hidden"
    >
      {/* Global In-Game Warm Amber Backdrop (Preserves Tournament Backdrops & Purple Start Screen) */}
      <div className="aurora-bg">
        <img
          src={IN_GAME_ORANGE_BG}
          alt=""
          className="w-full h-full object-cover object-center opacity-85"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6, 10, 22, 0.56) 0%, rgba(8, 12, 26, 0.44) 48%, rgba(6, 10, 22, 0.66) 100%)'
          }}
        />
      </div>

      {/* 0A. Opening Splash Screen (Account Linking + Start) */}
      {gameState === 'INTRO' && (
        <IntroSplashScreen
          language={language}
          account={accountUi}
          authLoading={authLoading}
          authError={authError}
          onToggleLanguage={() => setLanguage(l => (l === 'ar' ? 'en' : 'ar'))}
          onStart={() => {
            void tryLockLandscapeOrientation(true);
            setGameState('MAIN_MENU');
          }}
          onGoogleLogin={handleGoogleLogin}
          onFacebookLogin={handleFacebookLogin}
          onGuestLogin={handleGuestLogin}
          onSignOut={handleSignOutAccount}
        />
      )}

      {/* 0B. FC Main Menu Screen (Start Season vs Continue Season) */}
      {gameState === 'MAIN_MENU' && (
        <MainMenuScreen
          language={language}
          hasExistingSave={hasExistingSave}
          savedCareersCount={savedCareers.length}
          savedSummary={savedSummary}
          account={accountUi}
          onToggleLanguage={() => setLanguage(l => (l === 'ar' ? 'en' : 'ar'))}
          onStartNewSeason={() => {
            setOpenCustomClubOnTitle(false);
            setGameState('TITLE');
          }}
          onCreateCustomClubFlow={() => {
            setOpenCustomClubOnTitle(true);
            setGameState('TITLE');
          }}
          onContinueSeason={() => setGameState('SAVED_CAREERS')}
          onBackToSplash={() => setGameState('INTRO')}
        />
      )}

      {/* 0C. Saved Club Careers Screen */}
      {gameState === 'SAVED_CAREERS' && (
        <SavedCareersScreen
          language={language}
          savedCareers={savedCareers}
          onToggleLanguage={() => setLanguage(l => (l === 'ar' ? 'en' : 'ar'))}
          onSelectCareer={(careerId) => handleContinueCareer(careerId)}
          onDeleteCareer={handleDeleteSavedCareer}
          onStartNewSeason={() => {
            setOpenCustomClubOnTitle(false);
            setGameState('TITLE');
          }}
          onBackToMenu={() => setGameState('MAIN_MENU')}
        />
      )}

      {/* 1. Club Selection Screen State */}
      {gameState === 'TITLE' && (
        <TitleScreen
          teams={teams}
          onStartNewCareer={handleStartNewCareer}
          onCreateCustomClub={handleCreateCustomClub}
          onContinueCareer={() => setGameState('SAVED_CAREERS')}
          onBackToMenu={() => setGameState('MAIN_MENU')}
          initialCustomClub={openCustomClubOnTitle}
          hasExistingSave={hasExistingSave}
          language={language}
          onToggleLanguage={() => setLanguage(l => (l === 'ar' ? 'en' : 'ar'))}
        />
      )}

      {/* 2. Career Hub Navigation & Views */}
      {gameState === 'CAREER' && (
        <>
          <div className="relative z-20">
            <CareerHeader
              userTeam={userTeam}
              managerName={managerName}
              currentWeek={currentWeek}
              totalWeeks={totalWeeks}
              daysUntilMatch={daysUntilMatch}
              isAutoAdvancingDays={isAutoAdvancingDays}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onStartMatch={handleStartMatch}
              language={language}
              onToggleLanguage={() => setLanguage(l => (l === 'ar' ? 'en' : 'ar'))}
              boardConfidence={boardConfidence}
              activeCupBadge={activeCupContext?.isDueNow ? activeCupContext.badge : null}
              transferWindow={transferWindow}
            />
          </div>

          <main className="relative z-10 flex-1 pb-12">
            {activeTab === 'hub' && (
              <ClubHub
                userTeam={userTeam}
                teams={teams}
                nextFixture={nextFixture}
                opponentTeam={opponentTeam}
                currentWeek={currentWeek}
                totalWeeks={totalWeeks}
                daysUntilMatch={daysUntilMatch}
                calendarDayOffset={calendarDayOffset}
                isAutoAdvancingDays={isAutoAdvancingDays}
                boardConfidence={boardConfidence}
                fanLoyalty={fanLoyalty}
                difficulty={difficulty}
                boardContract={boardContract}
                unreadBoardCount={boardMessages.filter(m => !m.read).length}
                jobOffersCount={jobOffers.length}
                onOpenBoardInbox={(initialTab = 'messages') => {
                  setBoardInboxInitialTab(initialTab);
                  const readMsgs = boardMessages.map(m => ({ ...m, read: true }));
                  setBoardMessages(readMsgs);
                  saveCareer({ boardMessages: readMsgs });
                  setIsBoardInboxOpen(true);
                }}
                news={news}
                language={language}
                onStartMatch={handleStartMatch}
                onOpenPressConference={() => {
                  const randomQ = PRESS_QUESTIONS[Math.floor(Math.random() * PRESS_QUESTIONS.length)];
                  setCurrentPressQuestion(randomQ);
                  setIsPressOpen(true);
                }}
                onNavigateToTab={setActiveTab}
                activeCupContext={activeCupContext}
                onOpenCupBracket={
                  activeCupContext ? () => setIsCupModalOpen(true) : undefined
                }
                transferWindow={transferWindow}
                homeBackdropImage={IN_GAME_ORANGE_BG}
              />
            )}

            {activeTab === 'squad' && (
              <SquadTactics
                userTeam={userTeam}
                onUpdateTactics={handleUpdateTactics}
                onSwapPlayers={handleSwapPlayers}
                onAutoAlignSquad={handleAutoAlignSquad}
                language={language}
              />
            )}

            {activeTab === 'transfers' && (
              <TransferMarket
                userTeam={userTeam}
                allTeamsPool={allTeamsPool}
                availableMarketPlayers={availableMarketPlayers}
                outgoingOffers={outgoingOffers}
                incomingOffers={incomingOffers}
                outgoingLoanedPlayers={outgoingLoanedPlayers}
                difficulty={difficulty}
                transferWindow={transferWindow}
                onSubmitOutgoingOffer={handleSubmitOutgoingOffer}
                onCheckOutgoingResponses={handleCheckOutgoingResponses}
                onDismissOutgoingOffer={handleDismissOutgoingOffer}
                onCompleteApprovedOffer={handleCompleteApprovedOffer}
                onTogglePlayerListing={handleTogglePlayerListing}
                onRequestClubInterest={handleRequestClubInterest}
                onAcceptIncomingOffer={handleAcceptIncomingOffer}
                onRejectIncomingOffer={handleRejectIncomingOffer}
                onActivateLoanBuyOption={handleActivateLoanBuyOption}
                onRecallLoanedPlayer={handleRecallLoanedPlayer}
                onSpendScoutBudget={handleSpendScoutBudget}
                language={language}
              />
            )}

            {activeTab === 'training' && (
              <TrainingHub
                userTeam={userTeam}
                youthSquad={youthSquad}
                youthScouts={youthScouts}
                onPromoteYouthPlayer={handlePromoteYouthPlayer}
                onReleaseYouthPlayer={handleReleaseYouthPlayer}
                onChangeYouthPlan={handleChangeYouthPlan}
                onDispatchYouthScout={handleDispatchYouthScout}
                onSignScoutedYouth={handleSignScoutedYouth}
                onDismissScoutedYouth={handleDismissScoutedYouth}
                language={language}
              />
            )}

            {activeTab === 'standings' && (
              <LeagueTable
                teams={teams}
                userTeamId={userTeamId}
                fixtures={fixtures}
                currentWeek={currentWeek}
                selectedLeagueId={selectedLeagueId}
                language={language}
              />
            )}
          </main>
        </>
      )}

      {/* 3. Live Match Simulation Engine */}
      {gameState === 'MATCH' && activeMatchFixture && (() => {
        const matchHome =
          activeMatchFixture.homeTeamId === userTeamId
            ? userTeam
            : allTeamsPool.find(t => t.id === activeMatchFixture.homeTeamId) || opponentTeam;
        const matchAway =
          activeMatchFixture.awayTeamId === userTeamId
            ? userTeam
            : allTeamsPool.find(t => t.id === activeMatchFixture.awayTeamId) || opponentTeam;
        if (!matchHome || !matchAway) return null;
        return (
          <MatchEngine
            homeTeam={matchHome}
            awayTeam={matchAway}
            isUserHome={activeMatchFixture.homeTeamId === userTeamId}
            language={language}
            competitionTheme={activeTournamentMatch?.competitionTheme || null}
            onMatchFinish={handleMatchFinish}
            onExit={handleReturnToHub}
          />
        );
      })()}

      {/* 10-Second Matchday Simulation Overlay */}
      {pendingSimMatch && (
        <MatchSimCountdownModal
          homeTeam={pendingSimMatch.homeTeam}
          awayTeam={pendingSimMatch.awayTeam}
          finalHomeScore={pendingSimMatch.homeScore}
          finalAwayScore={pendingSimMatch.awayScore}
          events={pendingSimMatch.events}
          language={language}
          competitionTheme={pendingSimMatch.cupContext?.competitionTheme || null}
          onComplete={() => {
            const completed = pendingSimMatch;
            setPendingSimMatch(null);
            handleMatchFinish(
              completed.homeScore,
              completed.awayScore,
              completed.events,
              completed.fixture,
              completed.cupContext ?? null,
              completed.stats
            );
          }}
        />
      )}

      {/* Post Match Summary Modal */}
      {lastMatchResult && (() => {
        const summaryHome = allTeamsPool.find(t => t.id === lastMatchResult.homeTeamId) || userTeam;
        const summaryAway = allTeamsPool.find(t => t.id === lastMatchResult.awayTeamId) || userTeam;
        return (
          <MatchSummaryModal
            homeTeam={summaryHome}
            awayTeam={summaryAway}
            homeScore={lastMatchResult.homeScore}
            awayScore={lastMatchResult.awayScore}
            events={lastMatchResult.events}
            stats={lastMatchResult.stats}
            isUserHome={lastMatchResult.homeTeamId === userTeamId}
            language={language}
            competitionTheme={lastMatchResult.competitionTheme || null}
            onContinue={handleReturnToHub}
          />
        );
      })()}

      {/* Press Conference Modal */}
      {isPressOpen && (
        <PressConference
          question={currentPressQuestion}
          managerName={managerName}
          language={language}
          onAnswerChosen={handlePressAnswer}
          onClose={() => setIsPressOpen(false)}
        />
      )}

      {/* Earned European / Continental Cup Bracket Modal (opened from Hub when qualified) */}
      {isCupModalOpen && activeUserTournament && (
        <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xl overflow-y-auto p-3 sm:p-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex justify-end mb-3">
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setIsCupModalOpen(false);
                }}
                className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-xl border border-white/35 text-white font-bold text-xs transition-all cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]"
              >
                {language === 'ar' ? '✕ إغلاق' : '✕ Close'}
              </button>
            </div>
            <CompetitionsHub
              userTeam={userTeam}
              allTeamsPool={allTeamsPool}
              tournaments={tournaments.filter(t => t.userEntered)}
              historyTrophies={historyTrophies}
              language={language}
              onPlayTournamentMatch={(tid, mid) => {
                setIsCupModalOpen(false);
                handlePlayTournamentMatch(tid, mid);
              }}
              onSimTournamentRound={handleSimTournamentRound}
              onEnterOrRestartTournament={handleEnterOrRestartTournament}
            />
          </div>
        </div>
      )}

      {/* Boardroom Inbox, Contract Terms & Club Job Offers Modal */}
      {isBoardInboxOpen && (
        <BoardInboxModal
          userTeam={userTeam}
          contract={boardContract}
          messages={boardMessages}
          jobOffers={jobOffers}
          boardConfidence={boardConfidence}
          isSacked={boardContract?.status === 'failed_sacked'}
          initialTab={boardInboxInitialTab}
          language={language}
          onAcceptOffer={handleAcceptJobOffer}
          onDeclineOffer={handleDeclineJobOffer}
          onRefreshOffers={handleRefreshJobOffers}
          onResetCareer={handleResetCareer}
          onClose={() => setIsBoardInboxOpen(false)}
        />
      )}

      {/* Season Finale Trophy Ceremony */}
      {gameState === 'SEASON_FINALE' && (
        <SeasonTrophyModal
          championTeam={championTeam}
          userTeam={userTeam}
          isUserChampion={isUserChampion}
          seasonOutcome={seasonOutcome}
          topScorerName={language === 'ar' ? resolvedTopScorer.nameAr : resolvedTopScorer.name}
          topScorerGoals={resolvedTopScorer.goals}
          seasonNumber={currentSeason}
          isSackedByBoard={boardContract?.status === 'failed_sacked'}
          boardConditionText={
            language === 'ar'
              ? boardContract?.primaryObjective.titleAr
              : boardContract?.primaryObjective.titleEn
          }
          onReviewClubOffers={() => {
            setGameState('CAREER');
            setBoardInboxInitialTab('offers');
            setIsBoardInboxOpen(true);
          }}
          onWatch3DTrophy={
            isUserChampion
              ? () => {
                  const leagueId = selectedLeagueId || userTeam.leagueId || 'league_saudi';
                  const leagueMeta = getLeagueMeta(leagueId);
                  setActiveTrophyCelebration({
                    style: resolveTrophyStyleForLeague(leagueId),
                    titleAr: `بطل ${leagueMeta.nameAr}`,
                    titleEn: `${leagueMeta.name} Champions`,
                    backdropImage: IN_GAME_ORANGE_BG
                  });
                }
              : undefined
          }
          language={language}
          onStartNextSeason={handleStartNextSeason}
          onResetCareer={handleResetCareer}
        />
      )}

      {/* 3D Championship Trophy Ceremony Video */}
      {activeTrophyCelebration && (
        <TrophyCeremony3D
          config={activeTrophyCelebration}
          club={userTeam}
          seasonNumber={currentSeason}
          language={language}
          onClose={() => {
            setActiveTrophyCelebration(null);
            if (postTrophySeasonFinalePending) {
              setPostTrophySeasonFinalePending(false);
              enterSeasonFinaleWithReview(teams, tournaments, boardConfidence);
            }
          }}
        />
      )}

      <OfflineIndicator language={language} />
      <LandscapeOnlyGuard language={language} />
    </div>
  );
}
