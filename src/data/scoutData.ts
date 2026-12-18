import { Player, Position } from '../types/game';

export interface ScoutMission {
  id: 'regional' | 'continental' | 'elite';
  titleAr: string;
  titleEn: string;
  cost: number; // in Millions of Euros
  durationAr: string;
  durationEn: string;
  riskAr: string;
  riskEn: string;
  riskLevel: 'low' | 'medium' | 'high';
  successRate: number; // percentage
  descAr: string;
  descEn: string;
  icon: string;
}

export const SCOUT_MISSIONS: ScoutMission[] = [
  {
    id: 'regional',
    titleAr: 'كشافة الأكاديميات المحلية',
    titleEn: 'Regional Academy Scouting',
    cost: 1.2,
    durationAr: 'تقرير فوري',
    durationEn: 'Instant Dossier',
    riskAr: 'مخاطرة منخفضة (OVR 68 - 79)',
    riskEn: 'Low Risk (68 - 79 OVR)',
    riskLevel: 'low',
    successRate: 85,
    descAr: 'تمشيط أكاديميات الأندية المحلية للبحث عن موهبة شابة بتكلفة انتقال زهيدة جداً وراتب منخفض.',
    descEn: 'Scour local grassroots academies for undiscovered young talent at bargain fees and humble wages.',
    icon: '🌱'
  },
  {
    id: 'continental',
    titleAr: 'بعثة الكشافة القارية (أمريكا الجنوبية وأوروبا)',
    titleEn: 'Continental Talent Mission',
    cost: 3.5,
    durationAr: 'تقرير فوري',
    durationEn: 'Instant Dossier',
    riskAr: 'مخاطرة متوازنة (OVR 78 - 86)',
    riskEn: 'Medium Risk (78 - 86 OVR)',
    riskLevel: 'medium',
    successRate: 70,
    descAr: 'إرسال كشافة دوليين إلى بطولات الشباب الكبرى للكشف عن جوهرة صاعدة مرشحة للانفجار الكروي.',
    descEn: 'Deploy international scouts to elite youth tournaments to discover breakthrough wonderkids.',
    icon: '🌎'
  },
  {
    id: 'elite',
    titleAr: 'شبكة الكشافة العالمية النخبوية (Elite Gold)',
    titleEn: 'World-Class Global Syndicate',
    cost: 8.0,
    durationAr: 'تقرير فوري',
    durationEn: 'Instant Dossier',
    riskAr: 'مخاطرة عالية / مكافأة خرافية (OVR 87 - 94)',
    riskEn: 'High Risk / Mega Reward (87 - 94 OVR)',
    riskLevel: 'high',
    successRate: 80,
    descAr: 'استثمار جريء في شبكة وكلاء النخبة للكشف عن سوبر ستار مخفي أو موهبة ذهبية بشرط جزائي مخفض!',
    descEn: 'High-stakes syndicate hunt for generational prodigies or superstars with discounted buyout clauses.',
    icon: '💎'
  }
];

export interface ScoutReportResult {
  id: string;
  missionId: 'regional' | 'continental' | 'elite';
  player: Player;
  potential: number;
  scoutNotesAr: string;
  scoutNotesEn: string;
  stars: number; // 1 - 5
  discountedFee: number; // fee to sign immediately
  discountedWage: number;
  isJackpot: boolean;
  isFlop: boolean;
  discoveredAt: string;
}

const TALENT_FIRST_NAMES_AR = ['ليوناردو', 'يوسف', 'ماتيو', 'إنزو', 'كريم', 'فيكتور', 'لوكاس', 'تياغو', 'ريان', 'ألكسندر', 'سفيان', 'جوليان'];
const TALENT_FIRST_NAMES_EN = ['Leonardo', 'Youssef', 'Mateo', 'Enzo', 'Karim', 'Victor', 'Lucas', 'Thiago', 'Rayan', 'Alexander', 'Sofiane', 'Julian'];

const TALENT_LAST_NAMES_AR = ['سيلفا', 'ألميدا', 'فالنتين', 'النجم الصاعد', 'مورينو', 'بينيتيز', 'العطار', 'كامارا', 'فيريرا', 'كارفاليو', 'كوندي', 'دياز'];
const TALENT_LAST_NAMES_EN = ['Silva', 'Almeida', 'Valentin', 'Wonder', 'Moreno', 'Benitez', 'Al-Attar', 'Camara', 'Ferreira', 'Carvalho', 'Conde', 'Diaz'];

const NATIONALITIES = [
  { name: 'Brazil', nameAr: 'البرازيل', flag: '🇧🇷' },
  { name: 'Argentina', nameAr: 'الأرجنتين', flag: '🇦🇷' },
  { name: 'France', nameAr: 'فرنسا', flag: '🇫🇷' },
  { name: 'Spain', nameAr: 'إسبانيا', flag: '🇪🇸' },
  { name: 'Morocco', nameAr: 'المغرب', flag: '🇲🇦' },
  { name: 'Saudi Arabia', nameAr: 'السعودية', flag: '🇸🇦' },
  { name: 'Portugal', nameAr: 'البرتغال', flag: '🇵🇹' },
  { name: 'Netherlands', nameAr: 'هولندا', flag: '🇳🇱' },
  { name: 'Germany', nameAr: 'ألمانيا', flag: '🇩🇪' },
  { name: 'Nigeria', nameAr: 'نيجيريا', flag: '🇳🇬' }
];

const POSITIONS: Position[] = ['CF', 'SS', 'LWF', 'RWF', 'AMF', 'CMF', 'DMF', 'CB', 'LB', 'RB', 'GK'];

export function generateScoutReport(missionId: 'regional' | 'continental' | 'elite'): ScoutReportResult {
  const mission = SCOUT_MISSIONS.find(m => m.id === missionId)!;
  const roll = Math.random() * 100;
  const nat = NATIONALITIES[Math.floor(Math.random() * NATIONALITIES.length)];
  const nameIdx = Math.floor(Math.random() * TALENT_FIRST_NAMES_AR.length);
  const pos = POSITIONS[Math.floor(Math.random() * POSITIONS.length)];
  const age = Math.floor(Math.random() * 6) + 18; // 18 - 23

  let overall = 70;
  let potential = 82;
  let isJackpot = false;
  let isFlop = false;
  let stars = 3;
  let notesAr = '';
  let notesEn = '';
  let traits: string[] = [];

  if (missionId === 'regional') {
    if (roll > 70) {
      // Hidden Gem
      overall = Math.floor(Math.random() * 5) + 75; // 75 - 79
      potential = overall + Math.floor(Math.random() * 8) + 5;
      stars = 4;
      isJackpot = true;
      traits = ['موهبة صاعدة', 'لياقة عالية'];
      notesAr = `كشف كشافنا في إحدى الأكاديميات عن موهبة نادرة بسعر زهيد! يمتلك سرعة مذهلة ورؤية ممتازة تفوق سنه.`;
      notesEn = `Our scout uncovered an unpolished diamond at a grassroots trial! High work-rate and composure.`;
    } else {
      // Solid Prospect
      overall = Math.floor(Math.random() * 7) + 68; // 68 - 74
      potential = overall + Math.floor(Math.random() * 6) + 4;
      stars = 3;
      traits = ['منضبط تكتيكياً'];
      notesAr = `لاعب شاب مجتهد يمكنه إعطاء عمق وتناوب لدكة البدلاء في الدوري بتكلفة اقتصادية ممتازة.`;
      notesEn = `Hard-working depth talent ready to bolster squad rotation at minimal cost.`;
    }
  } else if (missionId === 'continental') {
    if (roll > 55) {
      // Major wonderkid
      overall = Math.floor(Math.random() * 4) + 84; // 84 - 87
      potential = overall + Math.floor(Math.random() * 6) + 5; // 89 - 93
      stars = 5;
      isJackpot = true;
      traits = ['جوهرة ذهبية', 'مهارات لاتينية', 'تسديد بعيد'];
      notesAr = `تقرير ذهبي! الموهبة لفتت أنظار أندية النخبة ولكن شرطه الجزائي الحالي يمنحنا أسبقية تاريخية للتعاقد معه!`;
      notesEn = `Golden dossier! Continental standout drawing elite eyes, but his active release clause gives us priority!`;
    } else {
      overall = Math.floor(Math.random() * 6) + 78; // 78 - 83
      potential = overall + Math.floor(Math.random() * 5) + 3;
      stars = 4;
      traits = ['قوة التحام', 'سرعة'];
      notesAr = `لاعب ناضج فنياً وجاهز للمشاركة الأساسية فوراً مع إمكانية تطور ملحوظة خلال الموسم.`;
      notesEn = `Tactically primed contributor ready for immediate starting minutes with strong upside.`;
    }
  } else {
    // Elite Gold Mission
    if (roll < 20) {
      // Risk materialized: Flop / high wage demand veteran or fragile
      overall = Math.floor(Math.random() * 4) + 74;
      potential = overall + 2;
      stars = 2;
      isFlop = true;
      traits = ['متقلب المستوى'];
      notesAr = `تحذير الكشافة: رهان محفوف بالمخاطر! اللاعب لديه مشاكل انضباطية أو لياقة متراجعة رغم الصيت الإعلامي.`;
      notesEn = `Scout Alert: Risk materialized. High wage appetite and uneven consistency despite initial hype.`;
    } else {
      // Generational Jackpot!
      overall = Math.floor(Math.random() * 6) + 89; // 89 - 94!
      potential = Math.min(99, overall + Math.floor(Math.random() * 4) + 3); // 92 - 98!
      stars = 5;
      isJackpot = true;
      traits = ['أسطورة المستقبل', 'مراوغة سحرية', 'إنهاء قاتل R2', 'روح قيادية'];
      notesAr = `صدمة الميركاتو! الكشاف نجح في التفاوض على شرط جزائي سري مع وكيل أحد أفضل المواهب في العالم! فرصة لن تتكرر!`;
      notesEn = `Market Shock! The scout unlocked an exclusive confidential clause for a world-class generational prodigy!`;
    }
  }

  // Base attributes calculated from overall
  const pace = Math.min(99, Math.max(50, Math.round(overall * (pos === 'CB' || pos === 'GK' ? 0.8 : 1.05) + (Math.random() * 8 - 4))));
  const shooting = Math.min(99, Math.max(35, Math.round(overall * (pos === 'CF' || pos === 'SS' ? 1.08 : pos === 'CB' || pos === 'GK' ? 0.45 : 0.9) + (Math.random() * 8 - 4))));
  const passing = Math.min(99, Math.max(40, Math.round(overall * (pos === 'AMF' || pos === 'CMF' ? 1.06 : 0.9) + (Math.random() * 8 - 4))));
  const dribbling = Math.min(99, Math.max(40, Math.round(overall * (pos === 'LWF' || pos === 'RWF' || pos === 'AMF' ? 1.08 : 0.85) + (Math.random() * 8 - 4))));
  const defending = Math.min(99, Math.max(30, Math.round(overall * (pos === 'CB' || pos === 'DMF' ? 1.08 : pos === 'CF' ? 0.4 : 0.7) + (Math.random() * 8 - 4))));
  const physical = Math.min(99, Math.max(45, Math.round(overall * (pos === 'CB' || pos === 'CF' ? 1.05 : 0.88) + (Math.random() * 8 - 4))));

  // Discounted scout fee (significantly cheaper than regular open market)
  const marketVal = Math.round((overall ** 2.2) / 180);
  const discountedFee = Math.max(0.8, Math.round(marketVal * (isJackpot ? 0.6 : 0.8) * 10) / 10);
  const discountedWage = Math.max(10, Math.round(overall * 1.8));

  const player: Player = {
    id: `scout_player_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    name: `${TALENT_FIRST_NAMES_EN[nameIdx]} ${TALENT_LAST_NAMES_EN[nameIdx]}`,
    nameAr: `${TALENT_FIRST_NAMES_AR[nameIdx]} ${TALENT_LAST_NAMES_AR[nameIdx]}`,
    number: Math.floor(Math.random() * 40) + 11,
    position: pos,
    age,
    nationality: nat.name,
    flag: nat.flag,
    overall,
    pace,
    shooting,
    passing,
    dribbling,
    defending,
    physical,
    stamina: Math.floor(Math.random() * 15) + 75,
    form: isJackpot ? 'excellent' : 'good',
    value: discountedFee,
    wage: discountedWage,
    goals: 0,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
    matchesPlayed: 0,
    morale: 95,
    traits,
    photoSeed: `scout_${Date.now()}`
  };

  return {
    id: `report_${Date.now()}`,
    missionId,
    player,
    potential,
    scoutNotesAr: notesAr,
    scoutNotesEn: notesEn,
    stars,
    discountedFee,
    discountedWage,
    isJackpot,
    isFlop,
    discoveredAt: 'الآن'
  };
}
