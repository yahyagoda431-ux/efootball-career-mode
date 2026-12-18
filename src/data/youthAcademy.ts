import {
  Position,
  Player,
  YouthPlayer,
  YouthScoutMission,
  YouthScoutDurationMonths,
  YouthScoutPositionFocus
} from '../types/game';

export type WorldRegion = 'europe' | 'south_america' | 'africa_arab' | 'north_america' | 'asia_oceania';

export interface ScoutingCountry {
  code: string;
  nameEn: string;
  nameAr: string;
  flag: string;
  region: WorldRegion;
  firstNames: string[];
  lastNames: string[];
}

export const WORLD_REGIONS_META: { id: WorldRegion; nameAr: string; nameEn: string }[] = [
  { id: 'africa_arab', nameAr: 'العالم العربي وأفريقيا', nameEn: 'Arab World & Africa' },
  { id: 'europe', nameAr: 'أوروبا', nameEn: 'Europe' },
  { id: 'south_america', nameAr: 'أمريكا الجنوبية', nameEn: 'South America' },
  { id: 'north_america', nameAr: 'أمريكا الشمالية', nameEn: 'North America' },
  { id: 'asia_oceania', nameAr: 'آسيا وأوقيانوسيا', nameEn: 'Asia & Oceania' }
];

export const WORLD_SCOUTING_COUNTRIES: ScoutingCountry[] = [
  // Arab World & Africa
  { code: 'EG', nameEn: 'Egypt', nameAr: 'مصر', flag: '🇪🇬', region: 'africa_arab', firstNames: ['Omar', 'Youssef', 'Ziad', 'Karim', 'Marwan', 'Hamza'], lastNames: ['El-Shenawy', 'Mansour', 'Adel', 'Ashraf', 'Fathi', 'Gabr'] },
  { code: 'SA', nameEn: 'Saudi Arabia', nameAr: 'السعودية', flag: '🇸🇦', region: 'africa_arab', firstNames: ['Salem', 'Firas', 'Abdulrahman', 'Turki', 'Nawaf', 'Musab'], lastNames: ['Al-Dossari', 'Al-Buraikan', 'Al-Juwayr', 'Al-Ghamdi', 'Al-Harbi', 'Al-Qahtani'] },
  { code: 'MA', nameEn: 'Morocco', nameAr: 'المغرب', flag: '🇲🇦', region: 'africa_arab', firstNames: ['Bilal', 'Ilias', 'Azzedine', 'Yassine', 'Soufiane', 'Adam'], lastNames: ['El Khannouss', 'Ben Seghir', 'Bounou', 'Dari', 'Ziyech', 'Amrabat'] },
  { code: 'DZ', nameEn: 'Algeria', nameAr: 'الجزائر', flag: '🇩🇿', region: 'africa_arab', firstNames: ['Rayan', 'Amine', 'Fares', 'Anis', 'Badredine', 'Yanis'], lastNames: ['Bouanani', 'Chaibi', 'Gouiri', 'Ait-Nouri', 'Bennacer', 'Maza'] },
  { code: 'TN', nameEn: 'Tunisia', nameAr: 'تونس', flag: '🇹🇳', region: 'africa_arab', firstNames: ['Hannibal', 'Elias', 'Mohamed', 'Yassine', 'Aissa', 'Seif'], lastNames: ['Mejbri', 'Achouri', 'Ben Romdhane', 'Laidouni', 'Talbi', 'Saad'] },
  { code: 'AE', nameEn: 'United Arab Emirates', nameAr: 'الإمارات', flag: '🇦🇪', region: 'africa_arab', firstNames: ['Sultan', 'Harib', 'Yahya', 'Khalid', 'Zayed', 'Ali'], lastNames: ['Adil', 'Suhail', 'Al-Ghassani', 'Al-Balushi', 'Al-Hashimi', 'Mabkhout'] },
  { code: 'QA', nameEn: 'Qatar', nameAr: 'قطر', flag: '🇶🇦', region: 'africa_arab', firstNames: ['Akram', 'Almoez', 'Jassem', 'Homam', 'Tarek', 'Mostafa'], lastNames: ['Afif', 'Gaber', 'Ahmed', 'Salman', 'Meshaal', 'Al-Rawi'] },
  { code: 'SN', nameEn: 'Senegal', nameAr: 'السنغال', flag: '🇸🇳', region: 'africa_arab', firstNames: ['Lamine', 'Pape', 'Iliman', 'Habib', 'Moussa', 'Cheikh'], lastNames: ['Camara', 'Sarr', 'Ndiaye', 'Diarra', 'Diallo', 'Gueye'] },
  { code: 'NG', nameEn: 'Nigeria', nameAr: 'نيجيريا', flag: '🇳🇬', region: 'africa_arab', firstNames: ['Victor', 'Samuel', 'Raphael', 'Tolu', 'Chuba', 'Ibrahim'], lastNames: ['Osimhen', 'Chukwueze', 'Onyedika', 'Arokodare', 'Bassey', 'Iwobi'] },
  { code: 'CI', nameEn: 'Ivory Coast', nameAr: 'كوت ديفوار', flag: '🇨🇮', region: 'africa_arab', firstNames: ['Oumar', 'Simon', 'Karim', 'Wilfried', 'Sekou', 'Jean'], lastNames: ['Diakite', 'Adingra', 'Konate', 'Kessie', 'Singo', 'Fofana'] },
  { code: 'GH', nameEn: 'Ghana', nameAr: 'غانا', flag: '🇬🇭', region: 'africa_arab', firstNames: ['Mohammed', 'Ernest', 'Abdul', 'Kamaldeen', 'Tariq', 'Jordan'], lastNames: ['Kudus', 'Nuamah', 'Fatawu', 'Sulemana', 'Lamptey', 'Mensah'] },
  { code: 'CM', nameEn: 'Cameroon', nameAr: 'الكاميرون', flag: '🇨🇲', region: 'africa_arab', firstNames: ['Carlos', 'Bryan', 'Eric', 'Andre', 'Nouhou', 'Olivier'], lastNames: ['Baleba', 'Mbeumo', 'Anguissa', 'Tolo', 'Onana', 'Ntcham'] },

  // Europe
  { code: 'EN', nameEn: 'England', nameAr: 'إنجلترا', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', region: 'europe', firstNames: ['Ethan', 'Kobbie', 'Jude', 'Lewis', 'Cole', 'Myles'], lastNames: ['Nwaneri', 'Mainoo', 'Wharton', 'Gray', 'Miley', 'Bellingham'] },
  { code: 'ES', nameEn: 'Spain', nameAr: 'إسبانيا', flag: '🇪🇸', region: 'europe', firstNames: ['Lamine', 'Pau', 'Gavi', 'Marc', 'Pablo', 'Alex'], lastNames: ['Cubarsi', 'Torre', 'Casado', 'Bernal', 'Navarro', 'Fermin'] },
  { code: 'FR', nameEn: 'France', nameAr: 'فرنسا', flag: '🇫🇷', region: 'europe', firstNames: ['Warren', 'Desire', 'Leny', 'Mathys', 'Rayan', 'Eli'], lastNames: ['Zaire-Emery', 'Doue', 'Yoro', 'Tel', 'Cherki', 'Kroupi'] },
  { code: 'DE', nameEn: 'Germany', nameAr: 'ألمانيا', flag: '🇩🇪', region: 'europe', firstNames: ['Florian', 'Jamal', 'Aleksandar', 'Tom', 'Paul', 'Finn'], lastNames: ['Wirtz', 'Pavlovic', 'Bischof', 'Wanner', 'Jeltsch', 'Ouédraogo'] },
  { code: 'IT', nameEn: 'Italy', nameAr: 'إيطاليا', flag: '🇮🇹', region: 'europe', firstNames: ['Francesco', 'Giorgio', 'Tommaso', 'Niccolo', 'Matteo', 'Simone'], lastNames: ['Camarda', 'Scalvini', 'Baldanzi', 'Pisilli', 'Ruggeri', 'Pafundi'] },
  { code: 'PT', nameEn: 'Portugal', nameAr: 'البرتغال', flag: '🇵🇹', region: 'europe', firstNames: ['Joao', 'Geovany', 'Rodrigo', 'Antonio', 'Tiago', 'Gustavo'], lastNames: ['Neves', 'Quenda', 'Mora', 'Silva', 'Tomas', 'Sa'] },
  { code: 'NL', nameEn: 'Netherlands', nameAr: 'هولندا', flag: '🇳🇱', region: 'europe', firstNames: ['Jorrel', 'Xavi', 'Kenneth', 'Ryan', 'Givairo', 'Kees'], lastNames: ['Hato', 'Simons', 'Taylor', 'Read', 'Smit', 'Babadi'] },
  { code: 'BE', nameEn: 'Belgium', nameAr: 'بلجيكا', flag: '🇧🇪', region: 'europe', firstNames: ['Arthur', 'Julien', 'Romeo', 'Malick', 'Zeno', 'Kyriani'], lastNames: ['Vermeeren', 'Duranville', 'Lavia', 'Fofana', 'Debast', 'Sabbe'] },
  { code: 'DK', nameEn: 'Denmark', nameAr: 'الدنمارك', flag: '🇩🇰', region: 'europe', firstNames: ['Soren', 'Oscar', 'Patrick', 'Conrad', 'Lucas', 'Mikkel'], lastNames: ['Rasmussen', 'Hojlund', 'Dorgu', 'Harder', 'Froholdt', 'Damsgaard'] },
  { code: 'NO', nameEn: 'Norway', nameAr: 'النرويج', flag: '🇳🇴', region: 'europe', firstNames: ['Antonio', 'Sverre', 'Andreas', 'Oscar', 'Martin', 'Sindre'], lastNames: ['Nusa', 'Nypan', 'Schjelderup', 'Bobb', 'Egeli', 'Solberg'] },
  { code: 'HR', nameEn: 'Croatia', nameAr: 'كرواتيا', flag: '🇭🇷', region: 'europe', firstNames: ['Martin', 'Luka', 'Petar', 'Matija', 'Bruno', 'Lovro'], lastNames: ['Baturina', 'Sucic', 'Vuskovic', 'Frigan', 'Durdov', 'Kovacic'] },
  { code: 'TR', nameEn: 'Turkey', nameAr: 'تركيا', flag: '🇹🇷', region: 'europe', firstNames: ['Arda', 'Kenan', 'Semih', 'Can', 'Emre', 'Yusuf'], lastNames: ['Guler', 'Yildiz', 'Kilicsoy', 'Uzun', 'Demir', 'Akcicek'] },

  // South America
  { code: 'BR', nameEn: 'Brazil', nameAr: 'البرازيل', flag: '🇧🇷', region: 'south_america', firstNames: ['Estevao', 'Endrick', 'Vitor', 'Savio', 'Gabriel', 'Lucas'], lastNames: ['Willian', 'Roque', 'Reis', 'Moscardo', 'Beraldo', 'Guilherme'] },
  { code: 'AR', nameEn: 'Argentina', nameAr: 'الأرجنتين', flag: '🇦🇷', region: 'south_america', firstNames: ['Claudio', 'Franco', 'Valentin', 'Alejandro', 'Nico', 'Santiago'], lastNames: ['Echeverri', 'Mastantuono', 'Barco', 'Paz', 'Castro', 'Prestianni'] },
  { code: 'UY', nameEn: 'Uruguay', nameAr: 'أوروغواي', flag: '🇺🇾', region: 'south_america', firstNames: ['Luciano', 'Facundo', 'Rodrigo', 'Joaquin', 'Mateo', 'Agustin'], lastNames: ['Rodriguez', 'Pellistri', 'Zalazar', 'Lavega', 'Alvarez', 'Bentancur'] },
  { code: 'CO', nameEn: 'Colombia', nameAr: 'كولومبيا', flag: '🇨🇴', region: 'south_america', firstNames: ['Yaser', 'Jhon', 'Oscar', 'Daniel', 'Kevin', 'Mateo'], lastNames: ['Asprilla', 'Duran', 'Cortes', 'Puerta', 'Mantilla', 'Monsalve'] },
  { code: 'EC', nameEn: 'Ecuador', nameAr: 'الإكوادور', flag: '🇪🇨', region: 'south_america', firstNames: ['Kendry', 'Piero', 'Nilson', 'Jeremy', 'Moises', 'Joel'], lastNames: ['Paez', 'Hincapie', 'Angulo', 'Sarmiento', 'Ordonez', 'Caicedo'] },
  { code: 'CL', nameEn: 'Chile', nameAr: 'تشيلي', flag: '🇨🇱', region: 'south_america', firstNames: ['Dario', 'Lucas', 'Vicente', 'Damian', 'Ivan', 'Alexander'], lastNames: ['Osorio', 'Assadi', 'Pizarro', 'Roman', 'Aravena', 'Cepeda'] },

  // North America
  { code: 'CA', nameEn: 'Canada', nameAr: 'كندا', flag: '🇨🇦', region: 'north_america', firstNames: ['Joey', 'Alphonso', 'Ismael', 'Jonathan', 'Liam', 'Promise'], lastNames: ['Powell', 'Kone', 'David', 'Millar', 'Bombito', 'Sigur'] },
  { code: 'US', nameEn: 'United States', nameAr: 'أمريكا', flag: '🇺🇸', region: 'north_america', firstNames: ['Cavan', 'Cade', 'Paxten', 'Ricardo', 'Cole', 'Diego'], lastNames: ['Sullivan', 'Cowell', 'Aaronson', 'Pepi', 'Campbell', 'Luna'] },
  { code: 'MX', nameEn: 'Mexico', nameAr: 'المكسيك', flag: '🇲🇽', region: 'north_america', firstNames: ['Gilberto', 'Rodrigo', 'Mateo', 'Cesar', 'Obed', 'Fidel'], lastNames: ['Mora', 'Huescas', 'Chavez', 'Vargas', 'Ambriz', 'Montiel'] },

  // Asia & Oceania
  { code: 'JP', nameEn: 'Japan', nameAr: 'اليابان', flag: '🇯🇵', region: 'asia_oceania', firstNames: ['Takefusa', 'Kota', 'Joel', 'Sota', 'Rento', 'Kuryu'], lastNames: ['Kubo', 'Takai', 'Fujita', 'Kitano', 'Takaoka', 'Matsuki'] },
  { code: 'KR', nameEn: 'South Korea', nameAr: 'كوريا الجنوبية', flag: '🇰🇷', region: 'asia_oceania', firstNames: ['Min-Hyeok', 'Kang-In', 'Ji-Soo', 'Jun-Ho', 'Seung-Ho', 'Do-Young'], lastNames: ['Yang', 'Lee', 'Kim', 'Bae', 'Yoon', 'Kang'] },
  { code: 'AU', nameEn: 'Australia', nameAr: 'أستراليا', flag: '🇦🇺', region: 'asia_oceania', firstNames: ['Nestory', 'Garang', 'Jordan', 'Alessandro', 'Alex', 'Paul'], lastNames: ['Irankunda', 'Kuol', 'Bos', 'Circati', 'Robertson', 'Okon'] }
];

export interface DevelopmentPlanOption {
  id: string;
  nameEn: string;
  nameAr: string;
  boosts: ('pace' | 'shooting' | 'passing' | 'dribbling' | 'defending' | 'physical')[];
}

export const DEVELOPMENT_PLANS: Record<Position, DevelopmentPlanOption[]> = {
  GK: [
    { id: 'gk_balanced', nameEn: 'Goalkeeper', nameAr: 'حارس مرمى متكامل', boosts: ['defending', 'physical', 'passing'] },
    { id: 'gk_sweeper', nameEn: 'Sweeper Keeper', nameAr: 'حارس ليبرو', boosts: ['passing', 'pace', 'defending'] }
  ],
  CB: [
    { id: 'cb_stopper', nameEn: 'Stopper', nameAr: 'قلب دفاع صلب', boosts: ['defending', 'physical'] },
    { id: 'cb_ball_playing', nameEn: 'Ball-Playing Defender', nameAr: 'مدافع بناء الهجمات', boosts: ['defending', 'passing', 'dribbling'] }
  ],
  LB: [
    { id: 'fb_fullback', nameEn: 'Fullback', nameAr: 'ظهير متوازن', boosts: ['defending', 'pace', 'passing'] },
    { id: 'fb_att_wingback', nameEn: 'Attacking Wingback', nameAr: 'ظهير هجومي', boosts: ['pace', 'passing', 'dribbling'] }
  ],
  RB: [
    { id: 'fb_att_wingback', nameEn: 'Attacking Wingback', nameAr: 'ظهير هجومي', boosts: ['pace', 'passing', 'dribbling'] },
    { id: 'fb_fullback', nameEn: 'Fullback', nameAr: 'ظهير متوازن', boosts: ['defending', 'pace', 'physical'] }
  ],
  DMF: [
    { id: 'dmf_holding', nameEn: 'Holding Midfielder', nameAr: 'محور ارتكاز دفاعي', boosts: ['defending', 'passing', 'physical'] },
    { id: 'dmf_dlp', nameEn: 'Deep-Lying Playmaker', nameAr: 'صانع لعب متأخر', boosts: ['passing', 'dribbling', 'defending'] }
  ],
  CMF: [
    { id: 'cmf_box2box', nameEn: 'Box-to-Box', nameAr: 'وسط شامل (Box-to-Box)', boosts: ['passing', 'physical', 'pace'] },
    { id: 'cmf_playmaker', nameEn: 'Playmaker', nameAr: 'صانع ألعاب', boosts: ['passing', 'dribbling', 'shooting'] }
  ],
  AMF: [
    { id: 'amf_playmaker', nameEn: 'Classic Playmaker', nameAr: 'صانع ألعاب كلاسيكي', boosts: ['passing', 'dribbling', 'shooting'] },
    { id: 'amf_shadow', nameEn: 'Shadow Striker', nameAr: 'مهاجم متأخر', boosts: ['shooting', 'pace', 'dribbling'] }
  ],
  LMF: [
    { id: 'wm_wide', nameEn: 'Wide Midfielder', nameAr: 'جناح وسط عريض', boosts: ['pace', 'passing', 'dribbling'] },
    { id: 'wm_inside', nameEn: 'Inside Forward', nameAr: 'مهاجم داخلي', boosts: ['pace', 'shooting', 'dribbling'] }
  ],
  RMF: [
    { id: 'wm_inside', nameEn: 'Inside Forward', nameAr: 'مهاجم داخلي', boosts: ['pace', 'shooting', 'dribbling'] },
    { id: 'wm_wide', nameEn: 'Wide Midfielder', nameAr: 'جناح وسط عريض', boosts: ['pace', 'passing', 'dribbling'] }
  ],
  LWF: [
    { id: 'wf_inside', nameEn: 'Inside Forward', nameAr: 'جناح هداف داخلي', boosts: ['pace', 'shooting', 'dribbling'] },
    { id: 'wf_winger', nameEn: 'Classic Winger', nameAr: 'جناح كلاسيكي', boosts: ['pace', 'dribbling', 'passing'] }
  ],
  RWF: [
    { id: 'wf_inside', nameEn: 'Inside Forward', nameAr: 'جناح هداف داخلي', boosts: ['pace', 'shooting', 'dribbling'] },
    { id: 'wf_winger', nameEn: 'Classic Winger', nameAr: 'جناح كلاسيكي', boosts: ['pace', 'dribbling', 'passing'] }
  ],
  SS: [
    { id: 'ss_complete', nameEn: 'Second Striker', nameAr: 'مهاجم ثانٍ متحرك', boosts: ['dribbling', 'shooting', 'passing'] },
    { id: 'ss_poacher', nameEn: 'Poacher', nameAr: 'قناص منطقة الجزاء', boosts: ['shooting', 'pace', 'physical'] }
  ],
  CF: [
    { id: 'cf_poacher', nameEn: 'Poacher', nameAr: 'قناص أهداف', boosts: ['shooting', 'pace', 'physical'] },
    { id: 'cf_target', nameEn: 'Target Forward', nameAr: 'رأس حربة محطة', boosts: ['physical', 'shooting', 'dribbling'] }
  ]
};

const PLAYSTYLES_POOL = [
  'Quick Step',
  'Rapid',
  'Finesse Shot',
  'Incisive Pass',
  'Technical',
  'Trickster',
  'Intercept',
  'Bruiser',
  'Relentless',
  'First Touch'
];

export const SCOUT_MISSION_OPTIONS: {
  months: YouthScoutDurationMonths;
  days: number;
  baseCost: number;
  expectedTalents: number;
  labelAr: string;
  labelEn: string;
}[] = [
  { months: 3, days: 12, baseCost: 0.6, expectedTalents: 4, labelAr: '3 شهور', labelEn: '3 Months' },
  { months: 6, days: 24, baseCost: 1.1, expectedTalents: 7, labelAr: '6 شهور', labelEn: '6 Months' },
  { months: 9, days: 36, baseCost: 1.6, expectedTalents: 11, labelAr: '9 شهور', labelEn: '9 Months' }
];

export function createInitialYouthSquad(): YouthPlayer[] {
  return [
    {
      id: 'yp_init_1',
      firstName: 'Petr',
      lastName: 'Xhoma',
      nameAr: 'بيتر خوما',
      position: 'GK',
      age: 16,
      nationality: 'Croatia',
      flag: '🇭🇷',
      overall: 55,
      potentialMin: 55,
      potentialMax: 64,
      heightWeight: '6\'2"/178 lbs',
      preferredFoot: 'Right',
      pace: 51,
      shooting: 32,
      passing: 54,
      dribbling: 48,
      defending: 56,
      physical: 59,
      upwardArrows: { defending: 1, physical: 1, passing: 1 },
      rolesCount: 1,
      skillMoves: 1,
      weakFoot: 2,
      playStyles: ['Footwork'],
      developmentPlan: 'Goalkeeper',
      developmentPlanAr: 'حارس مرمى متكامل',
      progressPct: 62,
      etaWeeks: 5,
      shirtNumber: 71
    },
    {
      id: 'yp_init_2',
      firstName: 'Rafael',
      lastName: 'Molina',
      nameAr: 'رافاييل مولينا',
      position: 'RB',
      age: 15,
      nationality: 'Spain',
      flag: '🇪🇸',
      overall: 55,
      potentialMin: 66,
      potentialMax: 86,
      heightWeight: '5\'9"/152 lbs',
      preferredFoot: 'Right',
      pace: 74,
      shooting: 41,
      passing: 56,
      dribbling: 58,
      defending: 53,
      physical: 52,
      upwardArrows: { pace: 2, passing: 1, dribbling: 1 },
      rolesCount: 2,
      skillMoves: 3,
      weakFoot: 3,
      playStyles: ['Rapid', 'Whipped Pass'],
      developmentPlan: 'Attacking Wingback',
      developmentPlanAr: 'ظهير هجومي',
      progressPct: 74,
      etaWeeks: 4,
      shirtNumber: 74
    },
    {
      id: 'yp_init_3',
      firstName: 'Federico',
      lastName: 'Castro',
      nameAr: 'فيديريكو كاسترو',
      position: 'LB',
      age: 16,
      nationality: 'Argentina',
      flag: '🇦🇷',
      overall: 52,
      potentialMin: 69,
      potentialMax: 89,
      heightWeight: '5\'8"/148 lbs',
      preferredFoot: 'Left',
      pace: 71,
      shooting: 39,
      passing: 52,
      dribbling: 55,
      defending: 51,
      physical: 50,
      upwardArrows: { pace: 1, defending: 2, passing: 1 },
      rolesCount: 1,
      skillMoves: 3,
      weakFoot: 3,
      playStyles: ['Jockey'],
      developmentPlan: 'Fullback',
      developmentPlanAr: 'ظهير متوازن',
      progressPct: 45,
      etaWeeks: 6,
      shirtNumber: 77
    },
    {
      id: 'yp_init_4',
      firstName: 'Soren',
      lastName: 'Rasmussen',
      nameAr: 'سورين راسموسن',
      position: 'RMF',
      age: 15,
      nationality: 'Denmark',
      flag: '🇩🇰',
      overall: 50,
      potentialMin: 84,
      potentialMax: 94,
      heightWeight: '5\'10"/156 lbs',
      preferredFoot: 'Left',
      pace: 76,
      shooting: 52,
      passing: 49,
      dribbling: 57,
      defending: 34,
      physical: 48,
      upwardArrows: { pace: 2, shooting: 2, dribbling: 1 },
      rolesCount: 2,
      skillMoves: 4,
      weakFoot: 4,
      playStyles: ['Quick Step', 'Finesse Shot', 'Technical'],
      developmentPlan: 'Inside Forward',
      developmentPlanAr: 'مهاجم داخلي',
      progressPct: 80,
      etaWeeks: 3,
      shirtNumber: 88
    },
    {
      id: 'yp_init_5',
      firstName: 'Abdulrahman',
      lastName: 'Al Najeeb',
      nameAr: 'عبدالرحمن النجيب',
      position: 'DMF',
      age: 14,
      nationality: 'Saudi Arabia',
      flag: '🇸🇦',
      overall: 49,
      potentialMin: 71,
      potentialMax: 91,
      heightWeight: '5\'9"/150 lbs',
      preferredFoot: 'Right',
      pace: 61,
      shooting: 40,
      passing: 54,
      dribbling: 51,
      defending: 52,
      physical: 56,
      upwardArrows: { defending: 2, passing: 1, physical: 1 },
      rolesCount: 1,
      skillMoves: 3,
      weakFoot: 3,
      playStyles: ['Intercept', 'Incisive Pass'],
      developmentPlan: 'Holding Midfielder',
      developmentPlanAr: 'محور ارتكاز دفاعي',
      progressPct: 50,
      etaWeeks: 8,
      shirtNumber: 82
    },
    {
      id: 'yp_init_6',
      firstName: 'Ibrahim',
      lastName: 'Jones',
      nameAr: 'إبراهيم جونز',
      position: 'CF',
      age: 15,
      nationality: 'England',
      flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
      overall: 49,
      potentialMin: 70,
      potentialMax: 94,
      heightWeight: '5\'11"/163 lbs',
      preferredFoot: 'Right',
      pace: 73,
      shooting: 55,
      passing: 42,
      dribbling: 52,
      defending: 28,
      physical: 54,
      upwardArrows: { shooting: 2, pace: 1, physical: 1 },
      rolesCount: 1,
      skillMoves: 3,
      weakFoot: 4,
      playStyles: ['Rapid', 'Power Shot'],
      developmentPlan: 'Poacher',
      developmentPlanAr: 'قناص أهداف',
      progressPct: 58,
      etaWeeks: 6,
      shirtNumber: 90
    },
    {
      id: 'yp_init_7',
      firstName: 'Joey',
      lastName: 'Powell',
      nameAr: 'جوي باول',
      position: 'LMF',
      age: 14,
      nationality: 'Canada',
      flag: '🇨🇦',
      overall: 47,
      potentialMin: 79,
      potentialMax: 94,
      heightWeight: '5\'5"/134 lbs',
      preferredFoot: 'Right',
      pace: 70,
      shooting: 37,
      passing: 43,
      dribbling: 49,
      defending: 30,
      physical: 47,
      upwardArrows: { pace: 2, passing: 1, dribbling: 1, defending: 1, physical: 1 },
      rolesCount: 1,
      skillMoves: 3,
      weakFoot: 3,
      playStyles: ['Quick Step'],
      developmentPlan: 'Wide Midfielder',
      developmentPlanAr: 'جناح وسط عريض',
      progressPct: 68,
      etaWeeks: 7,
      shirtNumber: 99
    }
  ];
}

export function createInitialYouthScouts(): YouthScoutMission[] {
  return [
    {
      id: 'scout_slot_1',
      scoutName: 'Karim El-Masri',
      scoutNameAr: 'كريم المصري',
      experienceStars: 4,
      judgmentStars: 5,
      countryCode: 'EG',
      countryNameEn: 'Egypt',
      countryNameAr: 'مصر',
      flag: '🇪🇬',
      durationMonths: 3,
      remainingDays: 0,
      totalDays: 12,
      positionFocus: 'ANY',
      status: 'idle',
      discoveredPlayers: []
    },
    {
      id: 'scout_slot_2',
      scoutName: 'Lucas Mendes',
      scoutNameAr: 'لوكاس مينديز',
      experienceStars: 5,
      judgmentStars: 4,
      countryCode: 'BR',
      countryNameEn: 'Brazil',
      countryNameAr: 'البرازيل',
      flag: '🇧🇷',
      durationMonths: 6,
      remainingDays: 0,
      totalDays: 24,
      positionFocus: 'ANY',
      status: 'idle',
      discoveredPlayers: []
    },
    {
      id: 'scout_slot_3',
      scoutName: 'Marco Rossi',
      scoutNameAr: 'ماركو روسي',
      experienceStars: 3,
      judgmentStars: 4,
      countryCode: 'IT',
      countryNameEn: 'Italy',
      countryNameAr: 'إيطاليا',
      flag: '🇮🇹',
      durationMonths: 9,
      remainingDays: 0,
      totalDays: 36,
      positionFocus: 'ANY',
      status: 'idle',
      discoveredPlayers: []
    }
  ];
}

const POSITION_POOLS: Record<YouthScoutPositionFocus, Position[]> = {
  ANY: ['GK', 'CB', 'LB', 'RB', 'DMF', 'CMF', 'AMF', 'LMF', 'RMF', 'LWF', 'RWF', 'CF'],
  GK: ['GK'],
  DEF: ['CB', 'LB', 'RB'],
  MID: ['DMF', 'CMF', 'AMF', 'LMF', 'RMF'],
  ATT: ['LWF', 'RWF', 'SS', 'CF']
};

export function generateScoutedYouthPlayer(
  countryCode: string,
  positionFocus: YouthScoutPositionFocus,
  judgmentStars: number
): YouthPlayer {
  const country =
    WORLD_SCOUTING_COUNTRIES.find(c => c.code === countryCode) || WORLD_SCOUTING_COUNTRIES[0];
  const firstName =
    country.firstNames[Math.floor(Math.random() * country.firstNames.length)];
  const lastName =
    country.lastNames[Math.floor(Math.random() * country.lastNames.length)];

  const posList = POSITION_POOLS[positionFocus] || POSITION_POOLS.ANY;
  const position = posList[Math.floor(Math.random() * posList.length)];
  const age = 14 + Math.floor(Math.random() * 4); // 14..17

  const qualityBonus = (judgmentStars - 3) * 3;
  const overall = Math.max(46, Math.min(68, 47 + Math.floor(Math.random() * 14) + Math.max(0, qualityBonus)));
  const potentialMin = Math.max(overall + 10, Math.min(84, 62 + judgmentStars * 3 + Math.floor(Math.random() * 10)));
  const potentialMax = Math.max(potentialMin + 8, Math.min(95, potentialMin + 10 + Math.floor(Math.random() * 11)));

  const plans = DEVELOPMENT_PLANS[position] || DEVELOPMENT_PLANS.CMF;
  const plan = plans[0];

  const feetFt = 5;
  const feetIn = 5 + Math.floor(Math.random() * 7);
  const lbs = 132 + Math.floor(Math.random() * 42);

  const isAtt = ['CF', 'SS', 'LWF', 'RWF', 'LMF', 'RMF', 'AMF'].includes(position);
  const isDef = ['CB', 'LB', 'RB', 'DMF', 'GK'].includes(position);

  const pace = Math.min(85, Math.max(40, overall + (isAtt ? 16 : 6) + Math.floor(Math.random() * 10)));
  const shooting = Math.min(80, Math.max(25, overall + (isAtt ? 4 : -14) + Math.floor(Math.random() * 10)));
  const passing = Math.min(80, Math.max(35, overall + (position === 'CMF' || position === 'AMF' ? 8 : 0) + Math.floor(Math.random() * 8)));
  const dribbling = Math.min(82, Math.max(34, overall + (isAtt ? 8 : -4) + Math.floor(Math.random() * 9)));
  const defending = Math.min(78, Math.max(24, overall + (isDef ? 6 : -18) + Math.floor(Math.random() * 8)));
  const physical = Math.min(78, Math.max(38, overall + (isDef ? 6 : -2) + Math.floor(Math.random() * 9)));

  const arrows: YouthPlayer['upwardArrows'] = {};
  plan.boosts.forEach((stat, idx) => {
    arrows[stat] = idx === 0 ? 2 : 1;
  });

  const playStyleCount = Math.min(3, Math.max(1, Math.floor(judgmentStars / 2) + (Math.random() > 0.5 ? 1 : 0)));
  const shuffledStyles = [...PLAYSTYLES_POOL].sort(() => Math.random() - 0.5).slice(0, playStyleCount);

  return {
    id: `yp_${country.code.toLowerCase()}_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    firstName,
    lastName,
    nameAr: `${firstName} ${lastName}`,
    position,
    age,
    nationality: country.nameEn,
    flag: country.flag,
    overall,
    potentialMin,
    potentialMax,
    heightWeight: `${feetFt}'${feetIn}"/${lbs} lbs`,
    preferredFoot: Math.random() > 0.28 ? 'Right' : 'Left',
    pace,
    shooting,
    passing,
    dribbling,
    defending,
    physical,
    upwardArrows: arrows,
    rolesCount: 1 + (Math.random() > 0.65 ? 1 : 0),
    skillMoves: position === 'GK' ? 1 : Math.min(5, 2 + Math.floor(Math.random() * 3)),
    weakFoot: Math.min(5, 2 + Math.floor(Math.random() * 3)),
    playStyles: shuffledStyles,
    developmentPlan: plan.nameEn,
    developmentPlanAr: plan.nameAr,
    progressPct: 15 + Math.floor(Math.random() * 65),
    etaWeeks: 3 + Math.floor(Math.random() * 7),
    shirtNumber: 60 + Math.floor(Math.random() * 39)
  };
}

export function promoteYouthToSeniorPlayer(yp: YouthPlayer): Player {
  const fullName = `${yp.firstName} ${yp.lastName}`;
  const value = +(Math.max(0.8, (yp.overall - 40) * 0.18 + (yp.potentialMax - 70) * 0.12)).toFixed(1);
  return {
    id: `senior_${yp.id}`,
    name: fullName,
    nameAr: yp.nameAr || fullName,
    number: yp.shirtNumber || 77,
    position: yp.position,
    age: yp.age,
    nationality: yp.nationality,
    flag: yp.flag,
    overall: Math.max(55, yp.overall),
    pace: yp.pace,
    shooting: yp.shooting,
    passing: yp.passing,
    dribbling: yp.dribbling,
    defending: yp.defending,
    physical: yp.physical,
    stamina: 96,
    form: 'excellent',
    value,
    wage: 8,
    goals: 0,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
    matchesPlayed: 0,
    morale: 95,
    traits: yp.playStyles,
    photoSeed: yp.id
  };
}

export interface AcademyPerformanceContext {
  won: boolean;
  draw: boolean;
  scoredGoals: number;
  concededGoals: number;
  boardConfidence: number;
  isCupMatch?: boolean;
}

export interface YouthLevelUpAlert {
  youth: YouthPlayer;
  newOverall: number;
  delta: number;
}

function applyYouthXpAndLevelUp(
  yp: YouthPlayer,
  xpGain: number,
  noteAr?: string,
  noteEn?: string
): { updated: YouthPlayer; leveledUp: YouthLevelUpAlert | null } {
  if (yp.overall >= yp.potentialMax) {
    return {
      updated: {
        ...yp,
        progressPct: 100,
        etaWeeks: 0
      },
      leveledUp: null
    };
  }

  let nextProgress = (yp.progressPct || 0) + xpGain;
  if (nextProgress >= 100) {
    let levelsGained = 0;
    let nextOvr = yp.overall;
    let nextPace = yp.pace;
    let nextShooting = yp.shooting;
    let nextPassing = yp.passing;
    let nextDribbling = yp.dribbling;
    let nextDefending = yp.defending;
    let nextPhysical = yp.physical;

    // Resolve plan boosts so chosen academy development plan directly shapes stat gains
    const plans = DEVELOPMENT_PLANS[yp.position] || DEVELOPMENT_PLANS.CMF;
    const activePlan =
      plans.find(pl => pl.nameEn === yp.developmentPlan) || plans[0];

    while (nextProgress >= 100 && nextOvr < yp.potentialMax) {
      nextProgress -= 100;
      nextOvr += 1;
      levelsGained += 1;

      const planBoostSet = new Set(activePlan.boosts);
      nextPace = Math.min(
        99,
        nextPace + (yp.upwardArrows?.pace ? 1 : 0) + (planBoostSet.has('pace') ? 1 : 0)
      );
      nextShooting = Math.min(
        99,
        nextShooting + (yp.upwardArrows?.shooting ? 1 : 0) + (planBoostSet.has('shooting') ? 1 : 0)
      );
      nextPassing = Math.min(
        99,
        nextPassing + (yp.upwardArrows?.passing ? 1 : 0) + (planBoostSet.has('passing') ? 1 : 0)
      );
      nextDribbling = Math.min(
        99,
        nextDribbling + (yp.upwardArrows?.dribbling ? 1 : 0) + (planBoostSet.has('dribbling') ? 1 : 0)
      );
      nextDefending = Math.min(
        99,
        nextDefending + (yp.upwardArrows?.defending ? 1 : 0) + (planBoostSet.has('defending') ? 1 : 0)
      );
      nextPhysical = Math.min(
        99,
        nextPhysical + (yp.upwardArrows?.physical ? 1 : 0) + (planBoostSet.has('physical') ? 1 : 0)
      );
    }

    const updated: YouthPlayer = {
      ...yp,
      overall: nextOvr,
      pace: nextPace,
      shooting: nextShooting,
      passing: nextPassing,
      dribbling: nextDribbling,
      defending: nextDefending,
      physical: nextPhysical,
      progressPct: nextOvr >= yp.potentialMax ? 100 : Math.min(99, nextProgress),
      etaWeeks: nextOvr >= yp.potentialMax ? 0 : Math.max(1, Math.ceil((100 - nextProgress) / 14)),
      seasonOvrDelta: (yp.seasonOvrDelta || 0) + levelsGained,
      lastGrowthNoteAr: noteAr || yp.lastGrowthNoteAr,
      lastGrowthNoteEn: noteEn || yp.lastGrowthNoteEn
    };

    return {
      updated,
      leveledUp: levelsGained > 0 ? { youth: updated, newOverall: nextOvr, delta: levelsGained } : null
    };
  }

  return {
    updated: {
      ...yp,
      progressPct: Math.min(99, nextProgress),
      etaWeeks: Math.max(1, Math.ceil((100 - Math.min(99, nextProgress)) / 14)),
      lastGrowthNoteAr: noteAr || yp.lastGrowthNoteAr,
      lastGrowthNoteEn: noteEn || yp.lastGrowthNoteEn
    },
    leveledUp: null
  };
}

/**
 * Automatically develops Youth Academy players after every match based on team & positional performance
 * (wins, goals scored, clean sheets, cup stage, and club momentum).
 */
export function advanceYouthAcademyByMatchPerformance(
  youthSquad: YouthPlayer[],
  ctx: AcademyPerformanceContext
): {
  nextYouthSquad: YouthPlayer[];
  leveledUpPlayers: YouthLevelUpAlert[];
  xpSummary: { baseXp: number; maxXp: number };
} {
  const leveledUpPlayers: YouthLevelUpAlert[] = [];
  const baseMatchXp = ctx.won ? 24 : ctx.draw ? 15 : 8;
  const momentumBonus = ctx.boardConfidence >= 80 ? 6 : ctx.boardConfidence >= 65 ? 3 : 0;
  const cupBonus = ctx.isCupMatch ? 6 : 0;

  let minXp = 999;
  let maxXp = 0;

  const nextYouthSquad = youthSquad.map(yp => {
    const isAttacking = ['CF', 'SS', 'LWF', 'RWF', 'AMF', 'LMF', 'RMF'].includes(yp.position);
    const isDefensive = ['GK', 'CB', 'LB', 'RB', 'DMF'].includes(yp.position);

    let rolePerformanceBonus = 0;
    let reasonAr = ctx.won ? 'فوز الفريق رفع حماس الأكاديمية' : ctx.draw ? 'تعادل وتدريب متوازن' : 'تدريب تصحيحي بعد المباراة';
    let reasonEn = ctx.won ? 'Team win boosted academy morale' : ctx.draw ? 'Draw training progression' : 'Post-match corrective training';

    if (isAttacking && ctx.scoredGoals >= 3) {
      rolePerformanceBonus += 12;
      reasonAr = 'تألق هجومي (+3 أهداف) سرّع تطور المهاجمين والوسط';
      reasonEn = '3+ goals surged attacking & midfield prospects';
    } else if (isAttacking && ctx.scoredGoals >= 2) {
      rolePerformanceBonus += 6;
    }

    if (isDefensive && ctx.concededGoals === 0) {
      rolePerformanceBonus += 12;
      reasonAr = 'شباك نظيفة عززت تطور المدافعين والحراس';
      reasonEn = 'Clean sheet accelerated defensive & GK growth';
    } else if (isDefensive && ctx.concededGoals <= 1 && ctx.won) {
      rolePerformanceBonus += 5;
    }

    if (!isAttacking && !isDefensive && (ctx.won || ctx.scoredGoals >= 2)) {
      rolePerformanceBonus += 7;
    }

    // Higher-potential wonderkids absorb coaching slightly faster
    const potentialFactor = yp.potentialMax >= 88 ? 1.15 : yp.potentialMax >= 80 ? 1.05 : 0.95;
    const totalXp = Math.max(
      6,
      Math.round((baseMatchXp + momentumBonus + cupBonus + rolePerformanceBonus) * potentialFactor)
    );
    minXp = Math.min(minXp, totalXp);
    maxXp = Math.max(maxXp, totalXp);

    const res = applyYouthXpAndLevelUp(yp, totalXp, reasonAr, reasonEn);
    if (res.leveledUp) {
      leveledUpPlayers.push(res.leveledUp);
    }
    return res.updated;
  });

  return {
    nextYouthSquad,
    leveledUpPlayers,
    xpSummary: {
      baseXp: minXp === 999 ? baseMatchXp : minXp,
      maxXp: maxXp || baseMatchXp
    }
  };
}

export function advanceYouthAcademyProgress(
  youthSquad: YouthPlayer[],
  youthScouts: YouthScoutMission[],
  daysAdvanced: number = 1,
  boardConfidence: number = 75
): {
  nextYouthSquad: YouthPlayer[];
  nextYouthScouts: YouthScoutMission[];
  newDiscoveriesCount: number;
  leveledUpPlayers: YouthLevelUpAlert[];
} {
  let newDiscoveriesCount = 0;
  const leveledUpPlayers: YouthLevelUpAlert[] = [];
  const dailyXpPerDay = boardConfidence >= 80 ? 5 : 4;

  const nextYouthSquad = youthSquad.map(yp => {
    const res = applyYouthXpAndLevelUp(yp, daysAdvanced * dailyXpPerDay);
    if (res.leveledUp) {
      leveledUpPlayers.push(res.leveledUp);
    }
    return res.updated;
  });

  const nextYouthScouts = youthScouts.map(scout => {
    if (scout.status !== 'scouting') return scout;
    const prevRemaining = scout.remainingDays;
    const nextRemaining = Math.max(0, prevRemaining - daysAdvanced);

    // Every 4 days of scouting progress yields a fresh wave of discovered prospects
    const prevBucket = Math.floor((scout.totalDays - prevRemaining) / 4);
    const nextBucket = Math.floor((scout.totalDays - nextRemaining) / 4);
    const wavesToAdd = Math.max(0, nextBucket - prevBucket);

    let updatedDiscovered = [...scout.discoveredPlayers];
    if (wavesToAdd > 0 || (nextRemaining === 0 && updatedDiscovered.length === 0)) {
      const count = Math.max(1, wavesToAdd) * (scout.judgmentStars >= 4 ? 2 : 1);
      for (let i = 0; i < count; i++) {
        if (updatedDiscovered.length < 12) {
          updatedDiscovered.push(
            generateScoutedYouthPlayer(scout.countryCode, scout.positionFocus, scout.judgmentStars)
          );
          newDiscoveriesCount += 1;
        }
      }
    }

    return {
      ...scout,
      remainingDays: nextRemaining,
      status: nextRemaining === 0 ? ('completed' as const) : ('scouting' as const),
      discoveredPlayers: updatedDiscovered
    };
  });

  return { nextYouthSquad, nextYouthScouts, newDiscoveriesCount, leveledUpPlayers };
}
