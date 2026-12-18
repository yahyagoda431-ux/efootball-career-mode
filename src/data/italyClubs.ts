import { Team } from '../types/game';
import { buildClubSquad } from './squadGenerator';

export const ITALY_EXTRA_CLUBS: Team[] = [
  {
    id: 'team_lazio',
    name: 'SS Lazio',
    nameAr: 'لاتسيو',
    shortName: 'LAZ',
    city: 'Rome',
    leagueId: 'league_seriea',
    color: '#38bdf8',
    secondaryColor: '#ffffff',
    badge: '/assets/logos/italy/lazio.png',
    stadium: 'Stadio Olimpico',
    rating: 82,
    transferBudget: 48,
    wageBudget: 2100,
    isUser: false,
    tactics: { formation: '4-2-3-1', mentality: 'attacking', playStyle: 'quick_counter', pressingHigh: true, tempo: 'fast' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('laz', 82, 'world', [
      { name: 'M. Zaccagni', nameAr: 'ماتيا زاكاني', position: 'LWF', overall: 83, nationality: 'Italy', flag: '🇮🇹', number: 10 },
      { name: 'V. Castellanos', nameAr: 'تاتي كاستيلانوس', position: 'CF', overall: 82, nationality: 'Argentina', flag: '🇦🇷', number: 11 },
      { name: 'N. Rovella', nameAr: 'نيكولو روفيلا', position: 'DMF', overall: 81, nationality: 'Italy', flag: '🇮🇹', number: 6 }
    ])
  },
  {
    id: 'team_fiorentina',
    name: 'ACF Fiorentina',
    nameAr: 'فيورنتينا',
    shortName: 'FIO',
    city: 'Florence',
    leagueId: 'league_seriea',
    color: '#7c3aed',
    secondaryColor: '#ffffff',
    badge: '/assets/logos/italy/fiorentina.png',
    stadium: 'Artemio Franchi',
    rating: 81,
    transferBudget: 44,
    wageBudget: 1950,
    isUser: false,
    tactics: { formation: '4-2-3-1', mentality: 'attacking', playStyle: 'possession', pressingHigh: true, tempo: 'standard' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('fio', 81, 'world', [
      { name: 'M. Kean', nameAr: 'مويس كين', position: 'CF', overall: 82, nationality: 'Italy', flag: '🇮🇹', number: 20 },
      { name: 'D. de Gea', nameAr: 'ديفيد دي خيا', position: 'GK', overall: 84, nationality: 'Spain', flag: '🇪🇸', number: 43 },
      { name: 'F. Mastantuono', nameAr: 'فرانكو ماستانتونو', position: 'AMF', overall: 80, age: 19, nationality: 'Argentina', flag: '🇦🇷', number: 30, value: 56 }
    ])
  },
  {
    id: 'team_bologna',
    name: 'Bologna FC',
    nameAr: 'بولونيا',
    shortName: 'BOL',
    city: 'Bologna',
    leagueId: 'league_seriea',
    color: '#991b1b',
    secondaryColor: '#1e3a8a',
    badge: '/assets/logos/italy/bologna.png',
    stadium: 'Renato Dall’Ara',
    rating: 80,
    transferBudget: 40,
    wageBudget: 1700,
    isUser: false,
    tactics: { formation: '4-2-3-1', mentality: 'attacking', playStyle: 'possession', pressingHigh: true, tempo: 'fast' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('bol_it', 80, 'world', [
      { name: 'R. Orsolini', nameAr: 'ريكاردو أورسوليني', position: 'RWF', overall: 82, nationality: 'Italy', flag: '🇮🇹', number: 7 },
      { name: 'L. Ferguson', nameAr: 'لويس فيرغسون', position: 'AMF', overall: 80, nationality: 'Scotland', flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿', number: 19 }
    ])
  },
  {
    id: 'team_torino',
    name: 'Torino FC',
    nameAr: 'تورينو',
    shortName: 'TOR',
    city: 'Turin',
    leagueId: 'league_seriea',
    color: '#7f1d1d',
    secondaryColor: '#ffffff',
    badge: '/assets/logos/italy/torino.png',
    stadium: 'Olimpico Grande Torino',
    rating: 78,
    transferBudget: 30,
    wageBudget: 1350,
    isUser: false,
    tactics: { formation: '3-5-2', mentality: 'balanced', playStyle: 'quick_counter', pressingHigh: false, tempo: 'standard' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('tor', 78, 'world', [
      { name: 'S. Ricci', nameAr: 'صامويل ريتشي', position: 'DMF', overall: 80, nationality: 'Italy', flag: '🇮🇹', number: 28 },
      { name: 'D. Zapata', nameAr: 'دوفان زاباتا', position: 'CF', overall: 80, nationality: 'Colombia', flag: '🇨🇴', number: 91 }
    ])
  },
  {
    id: 'team_como',
    name: 'Como 1907',
    nameAr: 'كومو',
    shortName: 'COM',
    city: 'Como',
    leagueId: 'league_seriea',
    color: '#1d4ed8',
    secondaryColor: '#ffffff',
    badge: '/assets/logos/italy/como.png',
    stadium: 'Giuseppe Sinigaglia',
    rating: 77,
    transferBudget: 42,
    wageBudget: 1300,
    isUser: false,
    tactics: { formation: '4-2-3-1', mentality: 'attacking', playStyle: 'possession', pressingHigh: true, tempo: 'standard' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('com', 77, 'world', [
      { name: 'N. Paz', nameAr: 'نيكو باز', position: 'AMF', overall: 83, age: 22, nationality: 'Argentina', flag: '🇦🇷', number: 79, value: 58 },
      { name: 'P. Cutrone', nameAr: 'باتريك كوتروني', position: 'CF', overall: 77, nationality: 'Italy', flag: '🇮🇹', number: 10 },
      { name: 'A. Diao', nameAr: 'أسان دياو', position: 'LWF', overall: 79, age: 21, nationality: 'Senegal', flag: '🇸🇳', number: 38 }
    ])
  },
  {
    id: 'team_udinese',
    name: 'Udinese Calcio',
    nameAr: 'أودينيزي',
    shortName: 'UDI',
    city: 'Udine',
    leagueId: 'league_seriea',
    color: '#18181b',
    secondaryColor: '#ffffff',
    badge: '/assets/logos/italy/udinese.png',
    stadium: 'Bluenergy Stadium',
    rating: 77,
    transferBudget: 26,
    wageBudget: 1150,
    isUser: false,
    tactics: { formation: '3-5-2', mentality: 'balanced', playStyle: 'quick_counter', pressingHigh: false, tempo: 'standard' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('udi', 77, 'world', [
      { name: 'F. Thauvin', nameAr: 'فلوريان توفان', position: 'RWF', overall: 79, nationality: 'France', flag: '🇫🇷', number: 10 },
      { name: 'L. Lucca', nameAr: 'لورينزو لوكا', position: 'CF', overall: 78, nationality: 'Italy', flag: '🇮🇹', number: 17 }
    ])
  },
  {
    id: 'team_genoa',
    name: 'Genoa CFC',
    nameAr: 'جنوى',
    shortName: 'GEN',
    city: 'Genoa',
    leagueId: 'league_seriea',
    color: '#991b1b',
    secondaryColor: '#1e3a8a',
    badge: '/assets/logos/italy/genoa.png',
    stadium: 'Luigi Ferraris',
    rating: 76,
    transferBudget: 24,
    wageBudget: 1100,
    isUser: false,
    tactics: { formation: '3-5-2', mentality: 'balanced', playStyle: 'long_ball', pressingHigh: false, tempo: 'standard' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('gen', 76, 'world', [
      { name: 'A. Pinamonti', nameAr: 'أندريا بينامونتي', position: 'CF', overall: 78, nationality: 'Italy', flag: '🇮🇹', number: 19 },
      { name: 'M. Frendrup', nameAr: 'مورتن فريندروب', position: 'CMF', overall: 78, nationality: 'Denmark', flag: '🇩🇰', number: 32 }
    ])
  },
  {
    id: 'team_parma',
    name: 'Parma Calcio',
    nameAr: 'بارما',
    shortName: 'PAR',
    city: 'Parma',
    leagueId: 'league_seriea',
    color: '#1d4ed8',
    secondaryColor: '#facc15',
    badge: '/assets/logos/italy/parma.png',
    stadium: 'Ennio Tardini',
    rating: 76,
    transferBudget: 25,
    wageBudget: 1050,
    isUser: false,
    tactics: { formation: '4-2-3-1', mentality: 'attacking', playStyle: 'quick_counter', pressingHigh: true, tempo: 'fast' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('par', 76, 'world', [
      { name: 'D. Man', nameAr: 'دينيس مان', position: 'RWF', overall: 78, nationality: 'Romania', flag: '🇷🇴', number: 98 },
      { name: 'A. Bernabé', nameAr: 'أدريان برنابي', position: 'CMF', overall: 77, nationality: 'Spain', flag: '🇪🇸', number: 10 }
    ])
  },
  {
    id: 'team_cagliari',
    name: 'Cagliari Calcio',
    nameAr: 'كالياري',
    shortName: 'CAG',
    city: 'Cagliari',
    leagueId: 'league_seriea',
    color: '#991b1b',
    secondaryColor: '#1e3a8a',
    badge: '/assets/logos/italy/cagliari.png',
    stadium: 'Unipol Domus',
    rating: 75,
    transferBudget: 20,
    wageBudget: 950,
    isUser: false,
    tactics: { formation: '3-5-2', mentality: 'defensive', playStyle: 'long_ball', pressingHigh: false, tempo: 'standard' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('cag', 75, 'world', [
      { name: 'R. Piccoli', nameAr: 'روبرتو بيكولي', position: 'CF', overall: 76, nationality: 'Italy', flag: '🇮🇹', number: 91 },
      { name: 'N. Zortea', nameAr: 'نادر زورتيا', position: 'RB', overall: 76, nationality: 'Italy', flag: '🇮🇹', number: 19 }
    ])
  },
  {
    id: 'team_lecce',
    name: 'US Lecce',
    nameAr: 'ليتشي',
    shortName: 'LEC',
    city: 'Lecce',
    leagueId: 'league_seriea',
    color: '#dc2626',
    secondaryColor: '#facc15',
    badge: '/assets/logos/italy/lecce.png',
    stadium: 'Via del Mare',
    rating: 74,
    transferBudget: 18,
    wageBudget: 900,
    isUser: false,
    tactics: { formation: '4-3-3', mentality: 'balanced', playStyle: 'quick_counter', pressingHigh: false, tempo: 'standard' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('lec', 74, 'world', [
      { name: 'N. Krstović', nameAr: 'نيكولا كرستوفيتش', position: 'CF', overall: 76, nationality: 'Montenegro', flag: '🇲🇪', number: 9 },
      { name: 'W. Falcone', nameAr: 'فلاديميرو فالكوني', position: 'GK', overall: 77, nationality: 'Italy', flag: '🇮🇹', number: 30 }
    ])
  },
  {
    id: 'team_monza',
    name: 'AC Monza',
    nameAr: 'مونزا',
    shortName: 'MON',
    city: 'Monza',
    leagueId: 'league_seriea',
    color: '#dc2626',
    secondaryColor: '#ffffff',
    badge: '/assets/logos/italy/monza.png',
    stadium: 'U-Power Stadium',
    rating: 74,
    transferBudget: 19,
    wageBudget: 900,
    isUser: false,
    tactics: { formation: '3-5-2', mentality: 'balanced', playStyle: 'possession', pressingHigh: false, tempo: 'standard' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('mon_it', 74, 'world', [
      { name: 'M. Pessina', nameAr: 'ماتيو بيسينا', position: 'CMF', overall: 77, nationality: 'Italy', flag: '🇮🇹', number: 32 },
      { name: 'D. Mota', nameAr: 'داني موتا', position: 'CF', overall: 75, nationality: 'Portugal', flag: '🇵🇹', number: 47 }
    ])
  },
  {
    id: 'team_venezia',
    name: 'Venezia FC',
    nameAr: 'فينيزيا',
    shortName: 'VEN',
    city: 'Venice',
    leagueId: 'league_seriea',
    color: '#15803d',
    secondaryColor: '#f97316',
    badge: '/assets/logos/italy/venezia.png',
    stadium: 'Pier Luigi Penzo',
    rating: 73,
    transferBudget: 16,
    wageBudget: 820,
    isUser: false,
    tactics: { formation: '3-5-2', mentality: 'balanced', playStyle: 'quick_counter', pressingHigh: false, tempo: 'standard' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('ven', 73, 'world', [
      { name: 'J. Pohjanpalo', nameAr: 'جويل بوهيانبالو', position: 'CF', overall: 76, nationality: 'Finland', flag: '🇫🇮', number: 20 },
      { name: 'H. Nicolussi', nameAr: 'هانز نيكولوسي', position: 'CMF', overall: 75, nationality: 'Italy', flag: '🇮🇹', number: 14 }
    ])
  },
  {
    id: 'team_frosinone',
    name: 'Frosinone Calcio',
    nameAr: 'فروزينوني',
    shortName: 'FRO',
    city: 'Frosinone',
    leagueId: 'league_seriea',
    color: '#eab308',
    secondaryColor: '#1d4ed8',
    badge: '/assets/logos/italy/frosinone.png',
    stadium: 'Benito Stirpe',
    rating: 73,
    transferBudget: 15,
    wageBudget: 780,
    isUser: false,
    tactics: { formation: '4-3-3', mentality: 'attacking', playStyle: 'quick_counter', pressingHigh: false, tempo: 'standard' },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad('fro', 73, 'world', [
      { name: 'G. Ambrosino', nameAr: 'جوزيبي أمبروزينو', position: 'CF', overall: 74, nationality: 'Italy', flag: '🇮🇹', number: 10 },
      { name: 'M. Brescianini', nameAr: 'ماركو بريشيانيني', position: 'CMF', overall: 75, nationality: 'Italy', flag: '🇮🇹', number: 4 }
    ])
  }
];
