import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { CareerSave, DifficultyLevel, Player, Team } from '../types/game';
import { alignPlayersToFormation } from '../utils/formationSlots';
import { generateSeasonFixtures } from '../data/initialTeams';

function sanitizeId(raw: string, fallback: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned || fallback;
}

function resolveProvider(user: User): 'google.com' | 'facebook.com' | 'anonymous' {
  if (user.isAnonymous) return 'anonymous';
  const pid = user.providerData?.[0]?.providerId;
  if (pid === 'facebook.com') return 'facebook.com';
  return 'google.com';
}

function isTransientUnavailableError(error: unknown): boolean {
  const code = (error as { code?: string })?.code;
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return code === 'unavailable' || msg.includes('offline') || msg.includes('unavailable');
}

export async function syncUserProfileToCloud(user: User): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
  const uid = user.uid;
  const provider = resolveProvider(user);
  const rawName = (user.displayName || (user.isAnonymous ? 'ضيف eFootball' : 'Manager')).trim();
  const displayName = (rawName || 'Manager').slice(0, 100);
  const photoUrl = (user.photoURL || '').slice(0, 500);

  const publicPath = `users/${uid}/public/profile`;
  const publicRef = doc(db, 'users', uid, 'public', 'profile');

  try {
    const existingPublic = await getDoc(publicRef);
    if (!existingPublic.exists()) {
      await setDoc(publicRef, {
        ownerId: uid,
        displayName,
        ...(photoUrl ? { photoUrl } : {}),
        provider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(publicRef, {
        displayName,
        ...(photoUrl ? { photoUrl } : {}),
        provider,
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    if (isTransientUnavailableError(error)) return;
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }

  if (user.email) {
    const privatePath = `users/${uid}/private/info`;
    const privateRef = doc(db, 'users', uid, 'private', 'info');
    const safeEmail = user.email.trim().slice(0, 200);
    try {
      const existingPrivate = await getDoc(privateRef);
      if (!existingPrivate.exists()) {
        await setDoc(privateRef, {
          ownerId: uid,
          email: safeEmail,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } else {
        await updateDoc(privateRef, {
          email: safeEmail,
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      if (isTransientUnavailableError(error)) return;
      handleFirestoreError(error, OperationType.WRITE, privatePath);
    }
  }
}

function compactPlayerForCloud(p: Player): Record<string, unknown> {
  return {
    id: String(p.id).slice(0, 80),
    name: String(p.name).slice(0, 80),
    nameAr: String(p.nameAr || p.name).slice(0, 80),
    number: Number(p.number) || 1,
    position: p.position,
    age: Number(p.age) || 24,
    nationality: String(p.nationality || 'World').slice(0, 60),
    flag: String(p.flag || '🏳️').slice(0, 12),
    overall: Number(p.overall) || 70,
    pace: Number(p.pace) || 70,
    shooting: Number(p.shooting) || 65,
    passing: Number(p.passing) || 70,
    dribbling: Number(p.dribbling) || 70,
    defending: Number(p.defending) || 60,
    physical: Number(p.physical) || 70,
    stamina: Number(p.stamina) || 85,
    form: p.form || 'normal',
    value: Number(p.value) || 1,
    wage: Number(p.wage) || 15,
    goals: Number(p.goals) || 0,
    assists: Number(p.assists) || 0,
    yellowCards: Number(p.yellowCards) || 0,
    redCards: Number(p.redCards) || 0,
    matchesPlayed: Number(p.matchesPlayed) || 0,
    morale: Number(p.morale) || 85,
    photoSeed: String(p.photoSeed || p.id).slice(0, 60)
  };
}

export async function syncCareerSummaryToCloud(uid: string, save: CareerSave): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;

  const careerId = sanitizeId(save.careerId || `career_${save.userTeamId}`, 'career_default');
  const userTeam = save.teams?.find(t => t.id === save.userTeamId) || save.teams?.[0];
  if (!userTeam) return;

  const validDiffs: DifficultyLevel[] = ['easy', 'normal', 'hard', 'legend'];
  const difficulty: DifficultyLevel = validDiffs.includes(save.difficulty) ? save.difficulty : 'hard';
  const language: 'ar' | 'en' = save.language === 'en' ? 'en' : 'ar';

  const userTeamSnapshot = {
    id: sanitizeId(userTeam.id, 'team_user').slice(0, 80),
    name: (userTeam.name || 'Club').slice(0, 100),
    nameAr: (userTeam.nameAr || userTeam.name || 'النادي').slice(0, 100),
    shortName: (userTeam.shortName || 'CLB').slice(0, 10),
    color: (userTeam.color || '#1e40af').slice(0, 24),
    secondaryColor: (userTeam.secondaryColor || '#ffffff').slice(0, 24),
    badge: (userTeam.badge || '⚽').slice(0, 300),
    stadium: (userTeam.stadium || 'Stadium').slice(0, 100),
    rating: Number(userTeam.rating) || 75,
    transferBudget: Number(userTeam.transferBudget) || 20,
    wageBudget: Number(userTeam.wageBudget) || 500,
    tactics: userTeam.tactics || {
      formation: '4-3-3',
      mentality: 'balanced',
      playStyle: 'possession',
      pressingHigh: false,
      tempo: 'standard'
    },
    stats: userTeam.stats || { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: (userTeam.players || []).slice(0, 45).map(compactPlayerForCloud)
  };

  const leagueStandings = (save.teams || []).slice(0, 30).map(t => ({
    id: String(t.id).slice(0, 80),
    played: Number(t.stats?.played) || 0,
    won: Number(t.stats?.won) || 0,
    drawn: Number(t.stats?.drawn) || 0,
    lost: Number(t.stats?.lost) || 0,
    goalsFor: Number(t.stats?.goalsFor) || 0,
    goalsAgainst: Number(t.stats?.goalsAgainst) || 0,
    points: Number(t.stats?.points) || 0
  }));

  const path = `users/${uid}/careers/${careerId}`;
  const docRef = doc(db, 'users', uid, 'careers', careerId);

  const sharedFields = {
    managerName: (save.managerName || 'يحيى جودة').trim().slice(0, 80) || 'يحيى جودة',
    userTeamId: sanitizeId(save.userTeamId, 'team_user').slice(0, 80),
    userTeamName: (userTeam.name || 'Club').trim().slice(0, 100) || 'Club',
    userTeamNameAr: (userTeam.nameAr || userTeam.name || 'النادي').trim().slice(0, 100) || 'النادي',
    selectedLeagueId: sanitizeId(save.selectedLeagueId || userTeam.leagueId || 'league_saudi', 'league_saudi').slice(0, 80),
    currentSeason: Math.max(1, Math.min(100, Number(save.currentSeason) || 1)),
    currentWeek: Math.max(1, Math.min(100, Number(save.currentWeek) || 1)),
    totalWeeks: Math.max(1, Math.min(100, Number(save.totalWeeks) || 14)),
    boardConfidence: Math.max(0, Math.min(100, Number(save.boardConfidence) ?? 85)),
    fanLoyalty: Math.max(0, Math.min(100, Number(save.fanLoyalty) ?? 85)),
    difficulty,
    language,
    lastPlayedAt: Math.max(0, Number(save.lastPlayedAt) || Date.now()),
    userTeamSnapshot,
    leagueStandings,
    updatedAt: serverTimestamp()
  };

  try {
    const existingDoc = await getDoc(docRef);
    if (!existingDoc.exists()) {
      await setDoc(docRef, {
        ownerId: uid,
        careerId,
        ...sharedFields,
        createdAt: serverTimestamp()
      });
    } else {
      await updateDoc(docRef, sharedFields);
    }
  } catch (error) {
    if (isTransientUnavailableError(error)) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface CloudCareerRecord {
  ownerId: string;
  careerId: string;
  managerName: string;
  userTeamId: string;
  userTeamName: string;
  userTeamNameAr: string;
  selectedLeagueId: string;
  currentSeason: number;
  currentWeek: number;
  totalWeeks: number;
  boardConfidence: number;
  fanLoyalty: number;
  difficulty: DifficultyLevel;
  language: 'ar' | 'en';
  lastPlayedAt: number;
  userTeamSnapshot?: {
    id: string;
    name: string;
    nameAr: string;
    shortName: string;
    color: string;
    secondaryColor: string;
    badge: string;
    stadium: string;
    rating: number;
    transferBudget: number;
    wageBudget: number;
    tactics: Team['tactics'];
    stats: Team['stats'];
    players: Player[];
  };
  leagueStandings?: Array<{
    id: string;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    points: number;
  }>;
}

export async function loadCloudCareers(uid: string): Promise<CloudCareerRecord[]> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return [];
  const path = `users/${uid}/careers`;
  try {
    const q = query(
      collection(db, 'users', uid, 'careers'),
      where('ownerId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(d => d.data() as CloudCareerRecord)
      .sort((a, b) => (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0));
  } catch (error) {
    if (isTransientUnavailableError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteCloudCareer(uid: string, careerId: string): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const safeCid = sanitizeId(careerId, '');
  if (!safeCid) return;
  const path = `users/${uid}/careers/${safeCid}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'careers', safeCid));
  } catch (error) {
    if (isTransientUnavailableError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function hydrateCloudCareerToFullSave(
  rec: CloudCareerRecord,
  masterTeams: Team[]
): CareerSave {
  const snap = rec.userTeamSnapshot;
  const leagueTeamsBase = (JSON.parse(JSON.stringify(masterTeams)) as Team[]).filter(
    t => t.leagueId === rec.selectedLeagueId
  );

  const standingsMap = new Map((rec.leagueStandings || []).map(s => [s.id, s]));

  let hydratedTeams: Team[] = leagueTeamsBase.map(t => {
    const st = standingsMap.get(t.id);
    if (t.id === rec.userTeamId && snap) {
      return {
        ...t,
        ...snap,
        isUser: true,
        leagueId: rec.selectedLeagueId,
        players: alignPlayersToFormation(
          snap.players || t.players,
          snap.tactics?.formation || '4-3-3',
          snap.tactics?.customPlayerRoles
        )
      };
    }
    return {
      ...t,
      isUser: false,
      stats: st
        ? {
            played: st.played,
            won: st.won,
            drawn: st.drawn,
            lost: st.lost,
            goalsFor: st.goalsFor,
            goalsAgainst: st.goalsAgainst,
            points: st.points
          }
        : t.stats
    };
  });

  // Custom club not present in INITIAL_TEAMS
  if (!hydratedTeams.some(t => t.id === rec.userTeamId) && snap) {
    const customClub: Team = {
      id: snap.id,
      name: snap.name,
      nameAr: snap.nameAr,
      shortName: snap.shortName,
      city: 'Custom City',
      leagueId: rec.selectedLeagueId,
      color: snap.color,
      secondaryColor: snap.secondaryColor,
      badge: snap.badge,
      stadium: snap.stadium,
      rating: snap.rating,
      transferBudget: snap.transferBudget,
      wageBudget: snap.wageBudget,
      isUser: true,
      tactics: snap.tactics,
      stats: snap.stats,
      players: alignPlayersToFormation(
        snap.players || [],
        snap.tactics?.formation || '4-3-3',
        snap.tactics?.customPlayerRoles
      )
    };
    const opponents = hydratedTeams.slice(0, 5);
    hydratedTeams = [customClub, ...opponents];
  }

  const fixtures = generateSeasonFixtures(hydratedTeams).map(f => ({
    ...f,
    played: f.week < rec.currentWeek
  }));

  return {
    careerId: rec.careerId,
    lastPlayedAt: rec.lastPlayedAt,
    managerName: rec.managerName,
    userTeamId: rec.userTeamId,
    selectedLeagueId: rec.selectedLeagueId,
    currentSeason: rec.currentSeason,
    currentWeek: rec.currentWeek,
    totalWeeks: rec.totalWeeks,
    daysUntilMatch: 3,
    calendarDayOffset: Math.max(0, rec.currentWeek - 1),
    boardConfidence: rec.boardConfidence,
    fanLoyalty: rec.fanLoyalty,
    language: rec.language,
    difficulty: rec.difficulty,
    teams: hydratedTeams,
    fixtures,
    news: [],
    historyTrophies: []
  };
}
