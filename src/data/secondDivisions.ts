import { Team } from '../types/game';
import { buildClubSquad } from './squadGenerator';

export interface LeagueMetadata {
  id: string;
  name: string;
  nameAr: string;
  country: string;
  countryAr: string;
  countryFlag: string;
  logo: string;
  trophyName: string;
  trophyNameAr: string;
  accentColor: string;
  tier?: 1 | 2;
}

export const SECOND_DIVISION_LEAGUES: LeagueMetadata[] = [
  {
    id: 'league_laliga_2',
    name: 'LaLiga Hypermotion (Div 2)',
    nameAr: 'الدوري الإسباني - القسم الثاني',
    country: 'Spain (Tier 2)',
    countryAr: 'إسبانيا - القسم الثاني',
    countryFlag: '🇪🇸',
    logo: '🛡️',
    trophyName: 'Segunda División Trophy',
    trophyNameAr: 'درع دوري القسم الثاني الإسباني',
    accentColor: '#f59e0b',
    tier: 2
  },
  {
    id: 'league_bundesliga_2',
    name: '2. Bundesliga (Div 2)',
    nameAr: 'الدوري الألماني - القسم الثاني',
    country: 'Germany (Tier 2)',
    countryAr: 'ألمانيا - القسم الثاني',
    countryFlag: '🇩🇪',
    logo: '🛡️',
    trophyName: '2. Bundesliga Shield',
    trophyNameAr: 'درع القسم الثاني الألماني',
    accentColor: '#ef4444',
    tier: 2
  },
  {
    id: 'league_seriea_2',
    name: 'Serie BKT (Div 2)',
    nameAr: 'الدوري الإيطالي - القسم الثاني (سيريا بي)',
    country: 'Italy (Tier 2)',
    countryAr: 'إيطاليا - القسم الثاني',
    countryFlag: '🇮🇹',
    logo: '🛡️',
    trophyName: 'Serie B Trophy',
    trophyNameAr: 'درع دوري القسم الثاني الإيطالي',
    accentColor: '#0ea5e9',
    tier: 2
  },
  {
    id: 'league_saudi_2',
    name: 'Yelo First Division (Div 2)',
    nameAr: 'دوري يلو - القسم الثاني السعودي',
    country: 'Saudi Arabia (Tier 2)',
    countryAr: 'السعودية - القسم الثاني',
    countryFlag: '🇸🇦',
    logo: '🛡️',
    trophyName: 'Yelo League Shield',
    trophyNameAr: 'درع دوري يلو القسم الثاني',
    accentColor: '#10b981',
    tier: 2
  },
  {
    id: 'league_egypt_2',
    name: 'Egyptian Second Division',
    nameAr: 'دوري المحترفين المصري - القسم الثاني',
    country: 'Egypt (Tier 2)',
    countryAr: 'مصر - القسم الثاني',
    countryFlag: '🇪🇬',
    logo: '🛡️',
    trophyName: 'Egyptian Div 2 Shield',
    trophyNameAr: 'درع القسم الثاني المصري',
    accentColor: '#8b5cf6',
    tier: 2
  },
  {
    id: 'league_world_2',
    name: 'World Challenger Division (Div 2)',
    nameAr: 'دوري النخبة - القسم الثاني',
    country: 'International (Tier 2)',
    countryAr: 'دولي - القسم الثاني',
    countryFlag: '🌍',
    logo: '🛡️',
    trophyName: 'World Challenger Shield',
    trophyNameAr: 'درع دوري التحدي العالمي',
    accentColor: '#eab308',
    tier: 2
  },
  {
    id: 'league_ligue1_2',
    name: 'Ligue 2 BKT (Div 2)',
    nameAr: 'الدوري الفرنسي - القسم الثاني',
    country: 'France (Tier 2)',
    countryAr: 'فرنسا - القسم الثاني',
    countryFlag: '🇫🇷',
    logo: '🛡️',
    trophyName: 'Ligue 2 Trophy',
    trophyNameAr: 'درع دوري القسم الثاني الفرنسي',
    accentColor: '#3b82f6',
    tier: 2
  },
  {
    id: 'league_portugal_2',
    name: 'Liga Portugal 2 Meu Super (Div 2)',
    nameAr: 'الدوري البرتغالي - القسم الثاني',
    country: 'Portugal (Tier 2)',
    countryAr: 'البرتغال - القسم الثاني',
    countryFlag: '🇵🇹',
    logo: '🛡️',
    trophyName: 'Liga Portugal 2 Trophy',
    trophyNameAr: 'درع دوري القسم الثاني البرتغالي',
    accentColor: '#16a34a',
    tier: 2
  }
];

function createDiv2Club(
  id: string,
  name: string,
  nameAr: string,
  shortName: string,
  city: string,
  leagueId: string,
  color: string,
  secondaryColor: string,
  badge: string,
  stadium: string,
  rating: number,
  region: 'spain' | 'germany' | 'england' | 'world',
  starName: string,
  starNameAr: string
): Team {
  return {
    id,
    name,
    nameAr,
    shortName,
    city,
    leagueId,
    color,
    secondaryColor,
    badge,
    stadium,
    rating,
    transferBudget: Math.max(8, Math.round((rating - 58) * 1.4)),
    wageBudget: 750,
    isUser: false,
    tactics: {
      formation: '4-3-3',
      mentality: 'balanced',
      playStyle: 'quick_counter',
      pressingHigh: false,
      tempo: 'standard'
    },
    stats: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 },
    players: buildClubSquad(id, rating, region, [
      { name: starName, nameAr: starNameAr, position: 'CF', overall: rating + 2 }
    ])
  };
}

export const SECOND_DIVISION_TEAMS: Team[] = [
  // Spain Div 2 (LaLiga Hypermotion)
  createDiv2Club('team_d2_zaragoza', 'Real Zaragoza', 'ريال سرقسطة', 'ZAR', 'Zaragoza', 'league_laliga_2', '#1d4ed8', '#ffffff', '🦁', 'La Romareda', 73, 'spain', 'M. Soberón', 'سوبيرون'),
  createDiv2Club('team_d2_oviedo', 'Real Oviedo', 'ريال أوفييدو', 'OVI', 'Oviedo', 'league_laliga_2', '#2563eb', '#facc15', '👑', 'Carlos Tartiere', 74, 'spain', 'S. Cazorla', 'سانتي كازورلا'),
  createDiv2Club('team_d2_gijon', 'Sporting Gijón', 'سبورتينغ خيخون', 'GIJ', 'Gijón', 'league_laliga_2', '#dc2626', '#ffffff', '🛡️', 'El Molinón', 73, 'spain', 'J. Otero', 'خوان أوتيرو'),
  createDiv2Club('team_d2_granada', 'Granada CF', 'غرناطة', 'GRA', 'Granada', 'league_laliga_2', '#b91c1c', '#ffffff', '🔴', 'Nuevo Los Cármenes', 74, 'spain', 'M. Uzuni', 'ميرتو أوزوني'),
  createDiv2Club('team_d2_almeria', 'UD Almería', 'ألميريا', 'ALM', 'Almería', 'league_laliga_2', '#ef4444', '#ffffff', '⚔️', 'Power Horse Stadium', 74, 'spain', 'L. J. Suárez', 'لويس خافيير سواريز'),
  createDiv2Club('team_d2_cadiz', 'Cádiz CF', 'قادش', 'CAD', 'Cádiz', 'league_laliga_2', '#facc15', '#1d4ed8', '💛', 'Nuevo Mirandilla', 73, 'spain', 'J. Ontiveros', 'خافي أونتيفيروس'),
  createDiv2Club('team_d2_eibar', 'SD Eibar', 'إيبار', 'EIB', 'Eibar', 'league_laliga_2', '#1e3a8a', '#b91c1c', '🛡️', 'Ipurua', 73, 'spain', 'J. Bautista', 'خون باوتيستا'),

  // Germany Div 2 (2. Bundesliga)
  createDiv2Club('team_d2_kaiserslautern', '1. FC Kaiserslautern', 'كايزرسلاوترن', 'FCK', 'Kaiserslautern', 'league_bundesliga_2', '#dc2626', '#ffffff', '👹', 'Fritz-Walter-Stadion', 74, 'germany', 'R. Ache', 'راغنار أتشي'),
  createDiv2Club('team_d2_karlsruhe', 'Karlsruher SC', 'كارلسروه', 'KSC', 'Karlsruhe', 'league_bundesliga_2', '#1d4ed8', '#ffffff', '🔷', 'BBBank Wildpark', 74, 'germany', 'B. Zivzivadze', 'بودو زيفزيفادزه'),
  createDiv2Club('team_d2_nurnberg', '1. FC Nürnberg', 'نورنبرغ', 'FCN', 'Nuremberg', 'league_bundesliga_2', '#7f1d1d', '#ffffff', '🦅', 'Max-Morlock-Stadion', 74, 'germany', 'S. Tzimas', 'ستيفانوس تزيماس'),
  createDiv2Club('team_d2_hertha', 'Hertha BSC', 'هيرتا برلين', 'BSC', 'Berlin', 'league_bundesliga_2', '#2563eb', '#ffffff', '🐻', 'Olympiastadion', 74, 'germany', 'F. Reese', 'فابيان ريزي'),
  createDiv2Club('team_d2_dusseldorf', 'Fortuna Düsseldorf', 'فورتونا دوسلدورف', 'F95', 'Düsseldorf', 'league_bundesliga_2', '#b91c1c', '#ffffff', '🛡️', 'Merkur Spiel-Arena', 73, 'germany', 'D. Kownacki', 'كوفناتسكي'),
  createDiv2Club('team_d2_hannover', 'Hannover 96', 'هانوفر 96', 'H96', 'Hannover', 'league_bundesliga_2', '#991b1b', '#16a34a', '🟢', 'Heinz von Heiden Arena', 73, 'germany', 'N. Tresoldi', 'تريسولدي'),

  // Italy Div 2 (Serie B)
  createDiv2Club('team_d2_sassuolo', 'US Sassuolo', 'ساسولو', 'SAS', 'Sassuolo', 'league_seriea_2', '#15803d', '#0f172a', '/assets/logos/italy/sassuolo.png', 'Mapei Stadium', 75, 'world', 'D. Berardi', 'دومينيكو بيراردي'),
  createDiv2Club('team_d2_palermo', 'Palermo FC', 'باليرمو', 'PAL', 'Palermo', 'league_seriea_2', '#ec4899', '#0f172a', '🦅', 'Renzo Barbera', 73, 'world', 'M. Brunori', 'ماتيو برونوري'),
  createDiv2Club('team_d2_sampdoria', 'UC Sampdoria', 'سامبدوريا', 'SAM', 'Genoa', 'league_seriea_2', '#1d4ed8', '#ffffff', '⚓', 'Luigi Ferraris', 73, 'world', 'M. Coda', 'ماسيمو كودا'),
  createDiv2Club('team_d2_cremonese', 'US Cremonese', 'كريمونيزي', 'CRE', 'Cremona', 'league_seriea_2', '#991b1b', '#94a3b8', '🎻', 'Giovanni Zini', 73, 'world', 'F. Vázquez', 'فرانكو فاسكيز'),
  createDiv2Club('team_d2_bari', 'SSC Bari', 'باري', 'BAR', 'Bari', 'league_seriea_2', '#dc2626', '#ffffff', '🐓', 'San Nicola', 72, 'world', 'K. Lasagna', 'كيفين لازانيا'),
  createDiv2Club('team_d2_brescia', 'Brescia Calcio', 'بريشيا', 'BRE', 'Brescia', 'league_seriea_2', '#1e40af', '#ffffff', '🦁', 'Mario Rigamonti', 71, 'world', 'G. Borrelli', 'غابرييل بوريلي'),

  // Saudi Div 2 (Yelo First Division)
  createDiv2Club('team_d2_diriyah', 'Diriyah Club', 'نادي الدرعية', 'DIR', 'Diriyah', 'league_saudi_2', '#78350f', '#facc15', '/assets/aistudio/diriyah-club.football-logos.cc_545de38b.png', 'Diriyah Stadium', 73, 'world', 'M. Al-Qahtani', 'محمد القحطاني'),
  createDiv2Club('team_d2_faisaly', 'Al-Faisaly FC', 'الفيصلي السعودي', 'FAI', 'Harmah', 'league_saudi_2', '#7f1d1d', '#ffffff', '/assets/aistudio/al-faisaly-fc.football-logos.cc_3afe316a.png', 'Al Majmaah Stadium', 72, 'world', 'L. Souza', 'لوكاس سوزا'),
  createDiv2Club('team_d2_adalah', 'Al-Adalah FC', 'العدالة السعودي', 'ADA', 'Al-Hulaylah', 'league_saudi_2', '#1d4ed8', '#facc15', '🛡️', 'Prince Abdullah bin Jalawi', 71, 'world', 'R. Lenis', 'رينيه لينيس'),
  createDiv2Club('team_d2_orobah', 'Al-Orobah FC', 'العروبة السعودي', 'ORO', 'Sakakah', 'league_saudi_2', '#eab308', '#15803d', '🦅', 'Al-Orobah Club Stadium', 71, 'world', 'C. Tello', 'كريستيان تيلو'),
  createDiv2Club('team_d2_batin', 'Al-Batin', 'الباطن', 'BAT', 'Hafar Al-Batin', 'league_saudi_2', '#0284c7', '#0f172a', '⚡', 'Al-Batin Stadium', 69, 'world', 'Y. Al-Shammari', 'يوسف الشمري'),
  createDiv2Club('team_d2_ohod', 'Ohod Club', 'أُحد', 'OHO', 'Madinah', 'league_saudi_2', '#eab308', '#78350f', '🏔️', 'Prince Mohammed Stadium', 69, 'world', 'M. Al-Sahlawi', 'محمد السهلاوي'),

  // Egypt Div 2 (Egyptian Second Division)
  createDiv2Club('team_d2_wadidegla', 'Wadi Degla', 'وادي دجلة', 'WDG', 'Cairo', 'league_egypt_2', '#eab308', '#0f172a', '🦌', 'Al Salam Stadium', 71, 'world', 'M. Helal', 'محمد هلال'),
  createDiv2Club('team_d2_mahalla', 'Ghazl El Mahalla', 'غزل المحلة', 'GMH', 'El Mahalla', 'league_egypt_2', '#0ea5e9', '#ffffff', '⚙️', 'El Mahalla Stadium', 71, 'world', 'A. Hamoudi', 'أحمد حمودي'),
  createDiv2Club('team_d2_petrojet', 'Petrojet FC', 'بتروجت', 'PET', 'Suez', 'league_egypt_2', '#1d4ed8', '#dc2626', '🛢️', 'Suez Stadium', 70, 'world', 'M. Gaber', 'ميدو جابر'),
  createDiv2Club('team_d2_tersana', 'Tersana SC', 'الترسانة', 'TER', 'Giza', 'league_egypt_2', '#1e3a8a', '#ffffff', '🔨', 'Mit Okba Stadium', 69, 'world', 'K. Tarek', 'كريم طارق'),
  createDiv2Club('team_d2_aswan', 'Aswan SC', 'أسوان', 'ASW', 'Aswan', 'league_egypt_2', '#0284c7', '#ffffff', '☀️', 'Aswan Stadium', 69, 'world', 'A. Khaled', 'أحمد خالد'),
  createDiv2Club('team_d2_elgouna', 'El Gouna FC', 'الجونة', 'GOU', 'Hurghada', 'league_egypt_2', '#0f172a', '#d4ff00', '🌊', 'Khaled Bichara Stadium', 70, 'world', 'A. Yasser', 'أحمد ياسر'),

  // World Div 2 (World Challenger Division)
  createDiv2Club('team_d2_celtic', 'Celtic FC', 'سيلتيك', 'CEL', 'Glasgow', 'league_world_2', '#15803d', '#ffffff', '🍀', 'Celtic Park', 76, 'england', 'K. Furuhashi', 'كيوجو فوروهاشي'),
  createDiv2Club('team_d2_rangers', 'Rangers FC', 'رينجرز', 'RAN', 'Glasgow', 'league_world_2', '#1d4ed8', '#ffffff', '🦁', 'Ibrox Stadium', 75, 'england', 'J. Tavernier', 'جيمس تافيرنييه'),
  createDiv2Club('team_d2_feyenoord', 'Feyenoord', 'فاينورد', 'FEY', 'Rotterdam', 'league_world_2', '#dc2626', '#ffffff', '🔴', 'De Kuip', 77, 'world', 'S. Giménez', 'سانتياغو خيمينيز'),
  createDiv2Club('team_d2_santos', 'Santos FC', 'سانتوس البرازيلي', 'SAN', 'Santos', 'league_world_2', '#0f172a', '#ffffff', '🐳', 'Vila Belmiro', 76, 'world', 'Neymar Jr', 'نيمار جونيور'),
  createDiv2Club('team_d2_boca', 'Boca Juniors', 'بوكا جونيورز', 'BOC', 'Buenos Aires', 'league_world_2', '#1e3a8a', '#eab308', '⭐', 'La Bombonera', 75, 'world', 'E. Cavani', 'إدينسون كافاني'),
  createDiv2Club('team_d2_river', 'River Plate', 'ريفر بليت', 'RIV', 'Buenos Aires', 'league_world_2', '#dc2626', '#ffffff', '🦅', 'Mâs Monumental', 76, 'world', 'M. Borja', 'ميغيل بورخا'),

  // France Div 2 (Ligue 2 BKT)
  createDiv2Club('team_d2_asse', 'AS Saint-Étienne', 'سانت إيتيان', 'STE', 'Saint-Étienne', 'league_ligue1_2', '#15803d', '#ffffff', '⭐', 'Geoffroy-Guichard', 74, 'world', 'Z. Davitashvili', 'دافيتاشفيلي'),
  createDiv2Club('team_d2_metz', 'FC Metz', 'ميتز', 'MET', 'Metz', 'league_ligue1_2', '#7f1d1d', '#ffffff', '🐉', 'Saint-Symphorien', 73, 'world', 'G. Hein', 'غوتييه هاين'),
  createDiv2Club('team_d2_caen', 'SM Caen', 'كان الفرنسي', 'CAE', 'Caen', 'league_ligue1_2', '#1d4ed8', '#dc2626', '⚔️', 'Michel d’Ornano', 72, 'world', 'A. Mendy', 'ألكسندر ميندي'),
  createDiv2Club('team_d2_grenoble', 'Grenoble Foot 38', 'غرونوبل', 'GRE', 'Grenoble', 'league_ligue1_2', '#1e40af', '#ffffff', '🏔️', 'Stade des Alpes', 71, 'world', 'P. Meïssa Ba', 'با'),
  createDiv2Club('team_d2_guingamp', 'EA Guingamp', 'غانغون', 'GUI', 'Guingamp', 'league_ligue1_2', '#dc2626', '#18181b', '🛡️', 'Roudourou', 71, 'world', 'J. Siwe', 'سيوي'),
  createDiv2Club('team_d2_bastia', 'SC Bastia', 'باستيا', 'BAS', 'Bastia', 'league_ligue1_2', '#1d4ed8', '#ffffff', '🦁', 'Armand Cesari', 71, 'world', 'A. Boutrah', 'بوتراح'),

  // Portugal Div 2 (Liga Portugal 2 Meu Super)
  createDiv2Club('team_d2_pacos', 'FC Paços de Ferreira', 'باسوش دي فيريرا', 'PAF', 'Paços de Ferreira', 'league_portugal_2', '#eab308', '#15803d', '🦫', 'Mata Real', 71, 'world', 'R. Fonte', 'روي فونتي'),
  createDiv2Club('team_d2_maritimo', 'CS Marítimo', 'ماريتيمو', 'MAR', 'Funchal', 'league_portugal_2', '#15803d', '#dc2626', '🦁', 'Barreiros', 72, 'world', 'A. Tagueu', 'تاغيو'),
  createDiv2Club('team_d2_leixoes', 'Leixões SC', 'ليكسويس', 'LEI', 'Matosinhos', 'league_portugal_2', '#dc2626', '#ffffff', '⚓', 'Estádio do Mar', 70, 'world', 'J. Amorim', 'جواو أموريم'),
  createDiv2Club('team_d2_academica', 'Académica de Coimbra', 'أكاديميكا كويمبرا', 'AAC', 'Coimbra', 'league_portugal_2', '#0f172a', '#ffffff', '🎓', 'Cidade de Coimbra', 70, 'world', 'A. Silva', 'أندريه سيلفا'),
  createDiv2Club('team_d2_feirense', 'CD Feirense', 'فيرينسي', 'CDF', 'Santa Maria da Feira', 'league_portugal_2', '#1d4ed8', '#ffffff', '🏰', 'Marcolino de Castro', 70, 'world', 'B. Oche', 'أوتشي'),
  createDiv2Club('team_d2_penafiel', 'FC Penafiel', 'بينافيل', 'PEN', 'Penafiel', 'league_portugal_2', '#b91c1c', '#0f172a', '🛡️', '25 de Abril', 70, 'world', 'G. Barbosa', 'باربوسا')
];
