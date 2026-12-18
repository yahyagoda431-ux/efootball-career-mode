import { Player, Position } from '../types/game';

export interface CsvCompetition {
  reepId: string;
  wikidata: string;
  name: string;
  country: string;
  transfermarkt: string;
  fbref: string;
}

export interface CsvMatchRecord {
  date: string;
  time: string;
  comp: string;
  round: string;
  homeTeam: string;
  homeXg: string;
  homeGoals: number;
  awayGoals: number;
  awayXg: string;
  awayTeam: string;
  matchup: string;
}

export interface CsvPlayerName {
  reepId: string;
  name: string;
  alias: string;
  displayName: string;
}

export interface CsvSeasonRecord {
  reepId: string;
  wikidata: string;
  name: string;
}

export interface CsvTeamRecord {
  reepId: string;
  wikidata: string;
  name: string;
  country: string;
  founded: string;
  stadium: string;
  transfermarkt: string;
  fbref: string;
  priorityScore: number;
}

export interface CsvDatabaseSnapshot {
  competitions: CsvCompetition[];
  matches: CsvMatchRecord[];
  playerNames: CsvPlayerName[];
  seasons: CsvSeasonRecord[];
  teams: CsvTeamRecord[];
  stats: {
    competitionsCount: number;
    matchesCount: number;
    namesTotalRows: number;
    uniquePlayersCount: number;
    seasonsCount: number;
    teamsCount: number;
  };
}

const CSV_URLS = {
  competitions: '/assets/aistudio/competitions_61c9cc3a.csv',
  matches: '/assets/aistudio/match_dictionary_597a3079.csv',
  names: '/assets/aistudio/names_43b6464c.csv',
  seasons: '/assets/aistudio/seasons_065e9a9a.csv',
  teams: '/assets/aistudio/teams_41c6fe53.csv'
} as const;

let cachedPromise: Promise<CsvDatabaseSnapshot> | null = null;
let cachedData: CsvDatabaseSnapshot | null = null;

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvRows(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.split(/\r?\n/);
  if (lines.length === 0) return { headers: [], rows: [] };
  const headers = parseCsvLine(lines[0]);
  const rows: string[][] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || !line.trim()) continue;
    rows.push(parseCsvLine(line));
  }
  return { headers, rows };
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const CSV_POSITIONS: Position[] = [
  'CF', 'SS', 'LWF', 'RWF', 'AMF', 'LMF', 'RMF', 'CMF', 'DMF', 'LB', 'RB', 'CB', 'GK'
];
const CSV_COUNTRIES: { nat: string; flag: string }[] = [
  { nat: 'Spain', flag: '🇪🇸' },
  { nat: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { nat: 'France', flag: '🇫🇷' },
  { nat: 'Germany', flag: '🇩🇪' },
  { nat: 'Brazil', flag: '🇧🇷' },
  { nat: 'Argentina', flag: '🇦🇷' },
  { nat: 'Italy', flag: '🇮🇹' },
  { nat: 'Portugal', flag: '🇵🇹' },
  { nat: 'Netherlands', flag: '🇳🇱' },
  { nat: 'Morocco', flag: '🇲🇦' },
  { nat: 'Egypt', flag: '🇪🇬' },
  { nat: 'Saudi Arabia', flag: '🇸🇦' },
  { nat: 'Belgium', flag: '🇧🇪' },
  { nat: 'Croatia', flag: '🇭🇷' },
  { nat: 'Colombia', flag: '🇨🇴' },
  { nat: 'Uruguay', flag: '🇺🇾' },
  { nat: 'Senegal', flag: '🇸🇳' },
  { nat: 'Nigeria', flag: '🇳🇬' },
  { nat: 'Ivory Coast', flag: '🇨🇮' },
  { nat: 'Algeria', flag: '🇩🇿' },
  { nat: 'Tunisia', flag: '🇹🇳' },
  { nat: 'Japan', flag: '🇯🇵' },
  { nat: 'South Korea', flag: '🇰🇷' },
  { nat: 'USA', flag: '🇺🇸' },
  { nat: 'Turkey', flag: '🇹🇷' },
  { nat: 'Denmark', flag: '🇩🇰' },
  { nat: 'Serbia', flag: '🇷🇸' },
  { nat: 'Mexico', flag: '🇲🇽' }
];

function inferCsvRole(pos: Position, seed: number): { en: string; ar: string } {
  switch (pos) {
    case 'GK':
      return seed % 2 === 0
        ? { en: 'Shot Stopper', ar: 'حارس ردود فعل' }
        : { en: 'Goalkeeper', ar: 'حارس مرمى' };
    case 'CB':
      return seed % 2 === 0
        ? { en: 'Ball-Playing Defender', ar: 'مدافع بناء اللعب' }
        : { en: 'Stopper', ar: 'قلب دفاع صلب' };
    case 'LB':
    case 'RB':
      return { en: 'Wingback', ar: 'ظهير هجومي' };
    case 'DMF':
      return { en: 'Holding', ar: 'محور ارتكاز' };
    case 'CMF':
      return seed % 2 === 0
        ? { en: 'Box-to-Box', ar: 'وسط شامل' }
        : { en: 'Playmaker', ar: 'صانع ألعاب' };
    case 'AMF':
    case 'SS':
      return seed % 2 === 0
        ? { en: 'Playmaker', ar: 'صانع ألعاب' }
        : { en: 'False 9', ar: 'مهاجم وهمي' };
    case 'LMF':
    case 'RMF':
    case 'LWF':
    case 'RWF':
      return { en: 'Inside Forward', ar: 'جناح مهاجم' };
    case 'CF':
    default:
      return seed % 3 === 0
        ? { en: 'False 9', ar: 'مهاجم وهمي' }
        : { en: 'Poacher', ar: 'قناص' };
  }
}

export function csvRecordToPlayer(record: CsvPlayerName): Player {
  const h = hashString(record.reepId + record.displayName);
  const pos = CSV_POSITIONS[h % CSV_POSITIONS.length];
  const country = CSV_COUNTRIES[(h >> 3) % CSV_COUNTRIES.length];
  const statusRoll = (h >> 11) % 20;
  const isFreeAgent = statusRoll <= 2; // ~15% veteran free agents
  // Free agents must be older experienced players (30 - 39), never youth prospects
  const age = isFreeAgent ? 30 + ((h >> 5) % 10) : 18 + ((h >> 5) % 16);

  // Weighted overall distribution: mostly 67-81, with some 82-88 club stars; veteran free agents capped 66-80
  const tierRoll = (h >> 7) % 100;
  const rawOverall =
    tierRoll >= 95
      ? 85 + (h % 4) // 85-88 rare elites
      : tierRoll >= 78
      ? 80 + (h % 5) // 80-84 strong starters
      : tierRoll >= 28
      ? 72 + (h % 8) // 72-79 solid pros
      : 65 + (h % 7); // 65-71 depth/prospects
  const overall = isFreeAgent ? Math.min(80, Math.max(66, rawOverall - (age >= 35 ? 4 : 2))) : rawOverall;
  const isGk = pos === 'GK';
  const isAtt = pos === 'CF' || pos === 'SS' || pos === 'LWF' || pos === 'RWF';
  const isDef = pos === 'CB' || pos === 'LB' || pos === 'RB' || pos === 'DMF';

  const agePacePenalty = isFreeAgent ? (age >= 35 ? 6 : 3) : 0;
  const pace = Math.min(97, Math.max(40, overall + (isAtt ? 5 : isGk ? -26 : 0) - agePacePenalty + ((h % 7) - 3)));
  const shooting = Math.min(96, Math.max(25, overall + (isAtt ? 4 : isGk ? -45 : -12) + ((h % 5) - 2)));
  const passing = Math.min(96, Math.max(55, overall + (pos === 'AMF' || pos === 'CMF' ? 5 : -3)));
  const dribbling = Math.min(96, Math.max(42, overall + (isGk ? -34 : isAtt ? 3 : -2)));
  const defending = Math.min(95, Math.max(32, overall + (isDef || isGk ? 3 : -32)));
  const physical = Math.min(95, Math.max(58, overall - 2 + (h % 8)));

  const contractYears = isFreeAgent ? 0 : statusRoll <= 6 ? 1 : 2 + (h % 3);
  const value = isFreeAgent
    ? 0
    : Math.max(1.2, +((Math.pow(Math.max(1, overall - 62), 1.65) * 0.72)).toFixed(1));
  const wage = Math.max(12, Math.round((isFreeAgent ? overall * 0.55 : value * 2.5 + overall * 0.5)));
  const role = inferCsvRole(pos, h);

  return {
    id: `csv_${record.reepId}`,
    name: record.displayName,
    nameAr: record.displayName,
    number: (h % 98) + 1,
    position: pos,
    age,
    nationality: country.nat,
    flag: country.flag,
    overall,
    pace,
    shooting,
    passing,
    dribbling,
    defending,
    physical,
    stamina: 80 + (h % 16),
    form: overall >= 83 ? 'excellent' : overall >= 76 ? 'good' : 'normal',
    value,
    wage,
    goals: 0,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
    matchesPlayed: 0,
    morale: 84 + (h % 14),
    traits: overall >= 82 ? ['تأثير عالمي', 'انضباط تكتيكي'] : isFreeAgent ? ['لاعب حر مخضرم للتعاقد'] : ['لاعب دولي محترف'],
    photoSeed: record.reepId,
    isFreeAgent,
    contractYears,
    roleLabel: role.en,
    roleLabelAr: role.ar
  };
}

export function getCsvRecordTransferMeta(record: CsvPlayerName): {
  transferStatus: 'free_agent' | 'transfer_listed' | 'loan_listed' | 'contract_expiring' | 'available';
  roleEn: string;
  roleAr: string;
  contractYears: number;
} {
  const h = hashString(record.reepId + record.displayName);
  const pos = CSV_POSITIONS[h % CSV_POSITIONS.length];
  const statusRoll = (h >> 11) % 20;
  const isFreeAgent = statusRoll <= 2;
  const age = isFreeAgent ? 30 + ((h >> 5) % 10) : 18 + ((h >> 5) % 16);
  const role = inferCsvRole(pos, h);

  if (isFreeAgent) {
    return { transferStatus: 'free_agent', roleEn: role.en, roleAr: role.ar, contractYears: 0 };
  }
  if (statusRoll <= 6) {
    return { transferStatus: 'contract_expiring', roleEn: role.en, roleAr: role.ar, contractYears: 1 };
  }
  if (statusRoll <= 10 || (age <= 22 && statusRoll <= 13)) {
    return { transferStatus: 'loan_listed', roleEn: role.en, roleAr: role.ar, contractYears: 2 + (h % 2) };
  }
  if (statusRoll <= 15) {
    return { transferStatus: 'transfer_listed', roleEn: role.en, roleAr: role.ar, contractYears: 2 + (h % 3) };
  }
  return { transferStatus: 'available', roleEn: role.en, roleAr: role.ar, contractYears: 2 + (h % 3) };
}

export function getCachedCsvDatabase(): CsvDatabaseSnapshot | null {
  return cachedData;
}

export async function loadCsvDatabase(): Promise<CsvDatabaseSnapshot> {
  if (cachedData) return cachedData;
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    const [compText, matchText, namesText, seasonsText, teamsText] = await Promise.all([
      fetch(CSV_URLS.competitions).then(r => r.text()),
      fetch(CSV_URLS.matches).then(r => r.text()),
      fetch(CSV_URLS.names).then(r => r.text()),
      fetch(CSV_URLS.seasons).then(r => r.text()),
      fetch(CSV_URLS.teams).then(r => r.text())
    ]);

    // 1. Competitions
    const compParsed = parseCsvRows(compText);
    const competitions: CsvCompetition[] = compParsed.rows
      .map(cols => ({
        reepId: cols[0] || '',
        wikidata: cols[1] || '',
        name: cols[2] || '',
        country: cols[3] || '',
        transfermarkt: cols[4] || '',
        fbref: cols[5] || ''
      }))
      .filter(c => c.name);

    // 2. Match Dictionary
    const matchParsed = parseCsvRows(matchText);
    const matches: CsvMatchRecord[] = matchParsed.rows
      .map(cols => ({
        date: cols[0] || '',
        time: cols[1] || '',
        comp: cols[2] || '',
        round: cols[3] || '',
        homeTeam: cols[4] || '',
        homeXg: cols[5] || '0',
        homeGoals: Number(cols[6] || 0),
        awayGoals: Number(cols[7] || 0),
        awayXg: cols[8] || '0',
        awayTeam: cols[9] || '',
        matchup: cols[11] || `${cols[4]} - ${cols[9]}`
      }))
      .filter(m => m.homeTeam && m.awayTeam);

    // 3. Player Names (deduplicate player records by reep_id)
    const namesParsed = parseCsvRows(namesText);
    const playerMap = new Map<string, CsvPlayerName>();
    for (const cols of namesParsed.rows) {
      const reepId = cols[0] || '';
      const name = cols[2] || '';
      const alias = cols[3] || '';
      const displayName = (name || alias).trim();
      if (!displayName) continue;

      if (reepId.startsWith('reep_p')) {
        const existing = playerMap.get(reepId);
        if (!existing || (name && !existing.name)) {
          playerMap.set(reepId, {
            reepId,
            name,
            alias: alias || existing?.alias || '',
            displayName
          });
        }
      }
    }
    const playerNames = Array.from(playerMap.values());

    // 4. Seasons
    const seasonsParsed = parseCsvRows(seasonsText);
    const seasons: CsvSeasonRecord[] = seasonsParsed.rows
      .map(cols => ({
        reepId: cols[0] || '',
        wikidata: cols[1] || '',
        name: cols[2] || ''
      }))
      .filter(s => s.name);

    // 5. Teams
    const teamsParsed = parseCsvRows(teamsText);
    const teams: CsvTeamRecord[] = teamsParsed.rows
      .map(cols => {
        const name = cols[2] || '';
        const country = cols[3] || '';
        const founded = cols[4] || '';
        const rawStadium = cols[5] || '';
        const stadium = rawStadium.startsWith('Q') ? '' : rawStadium;
        const transfermarkt = cols[6] || '';
        const fbref = cols[7] || '';
        const priorityScore =
          (transfermarkt ? 4 : 0) +
          (fbref ? 3 : 0) +
          (stadium ? 2 : 0) +
          (country ? 1 : 0);

        return {
          reepId: cols[0] || '',
          wikidata: cols[1] || '',
          name,
          country,
          founded,
          stadium,
          transfermarkt,
          fbref,
          priorityScore
        };
      })
      .filter(t => t.name)
      .sort((a, b) => b.priorityScore - a.priorityScore || a.name.localeCompare(b.name));

    const snapshot: CsvDatabaseSnapshot = {
      competitions,
      matches,
      playerNames,
      seasons,
      teams,
      stats: {
        competitionsCount: competitions.length,
        matchesCount: matches.length,
        namesTotalRows: namesParsed.rows.length,
        uniquePlayersCount: playerNames.length,
        seasonsCount: seasons.length,
        teamsCount: teams.length
      }
    };

    cachedData = snapshot;
    return snapshot;
  })();

  return cachedPromise;
}
