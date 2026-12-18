import { Player, Position } from '../types/game';

interface MarketSeed {
  id: string;
  name: string;
  nameAr: string;
  position: Position;
  age: number;
  nationality: string;
  flag: string;
  overall: number;
  traits?: string[];
  value?: number;
  wage?: number;
}

function buildMarketPlayer(seed: MarketSeed, idx: number): Player {
  const { id, name, nameAr, position, age, nationality, flag, overall, traits } = seed;
  const isGk = position === 'GK';
  const isAtt = ['CF', 'SS', 'LWF', 'RWF', 'AMF'].includes(position);
  const isWing = ['LWF', 'RWF', 'LMF', 'RMF', 'LB', 'RB'].includes(position);
  const isDef = ['CB', 'LB', 'RB', 'DMF'].includes(position);
  const clamp = (n: number) => Math.max(25, Math.min(98, Math.round(n)));

  const pace = isGk ? clamp(48) : clamp(overall + (isWing ? 6 : isAtt ? 3 : -2));
  const shooting = isGk ? clamp(22) : isDef ? clamp(overall - 15) : clamp(overall + (isAtt ? 3 : -4));
  const passing = isGk ? clamp(overall - 10) : clamp(overall + (position === 'AMF' || position === 'CMF' ? 5 : isDef ? -4 : 1));
  const dribbling = isGk ? clamp(42) : isDef ? clamp(overall - 8) : clamp(overall + (isAtt || isWing ? 4 : 0));
  const defending = isGk ? clamp(overall + 1) : isDef ? clamp(overall + 3) : clamp(overall - 28);
  const physical = clamp(overall + (position === 'CB' || position === 'CF' || position === 'DMF' ? 4 : -3));

  const value =
    seed.value ??
    Math.max(1.8, Number((Math.pow(Math.max(1, overall - 62), 1.62) * 0.78).toFixed(1)));
  const wage = seed.wage ?? Math.max(14, Math.round(value * 2.3 + overall * 0.55));

  return {
    id,
    name,
    nameAr,
    number: ((idx * 7) % 45) + 2,
    position,
    age,
    nationality,
    flag,
    overall,
    pace,
    shooting,
    passing,
    dribbling,
    defending,
    physical,
    stamina: 82 + (idx % 14),
    form: overall >= 84 ? 'excellent' : overall >= 76 ? 'good' : 'normal',
    value,
    wage,
    goals: 0,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
    matchesPlayed: 0,
    morale: 86 + (idx % 10),
    traits: traits ?? (overall >= 85 ? ['نجم عالمي', 'حسم المباريات الكبرى'] : ['لاعب محترف متوازن']),
    photoSeed: id
  };
}

const MORE_MARKET_SEEDS: MarketSeed[] = [
  // === WORLD CLASS STARS (85 - 91 OVR) ===
  { id: 'mkt_x_61', name: 'E. Haaland', nameAr: 'إيرلينغ هالاند', position: 'CF', age: 24, nationality: 'Norway', flag: '🇳🇴', overall: 91, value: 165, wage: 340, traits: ['ماكينة أهداف', 'إنهاء خارق'] },
  { id: 'mkt_x_62', name: 'K. Mbappe', nameAr: 'كيليان مبابي', position: 'CF', age: 26, nationality: 'France', flag: '🇫🇷', overall: 91, value: 170, wage: 350, traits: ['سرعة صاروخية', 'حسم النهائيات'] },
  { id: 'mkt_x_63', name: 'J. Bellingham', nameAr: 'جود بيلينغهام', position: 'AMF', age: 21, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 90, value: 155, wage: 280, traits: ['قائد شاب', 'أهداف حاسمة'] },
  { id: 'mkt_x_64', name: 'Vinicius Jr.', nameAr: 'فينيسيوس جونيور', position: 'LWF', age: 24, nationality: 'Brazil', flag: '🇧🇷', overall: 90, value: 160, wage: 290, traits: ['مراوغات سريعة', 'تألق أوروبي'] },
  { id: 'mkt_x_65', name: 'Rodri', nameAr: 'رودري هيرنانديز', position: 'DMF', age: 28, nationality: 'Spain', flag: '🇪🇸', overall: 91, value: 130, wage: 260, traits: ['المايسترو المتكامل', 'تسديدات بعيدة'] },
  { id: 'mkt_x_66', name: 'B. Saka', nameAr: 'بوكايو ساكا', position: 'RWF', age: 23, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 88, value: 125, wage: 215, traits: ['جناح متكامل', 'صناعة وتسجيل'] },
  { id: 'mkt_x_67', name: 'L. Yamal', nameAr: 'لامين يامال', position: 'RWF', age: 17, nationality: 'Spain', flag: '🇪🇸', overall: 86, value: 145, wage: 120, traits: ['موهبة جيلية', 'ساحر التمرير'] },
  { id: 'mkt_x_68', name: 'Pedri', nameAr: 'بيدري غونزاليس', position: 'CMF', age: 22, nationality: 'Spain', flag: '🇪🇸', overall: 87, value: 115, wage: 185, traits: ['رؤية ملعب نقية'] },
  { id: 'mkt_x_69', name: 'Gavi', nameAr: 'غافي باييز', position: 'CMF', age: 20, nationality: 'Spain', flag: '🇪🇸', overall: 84, value: 85, wage: 130, traits: ['روح قتالية لا تهدأ'] },
  { id: 'mkt_x_70', name: 'F. Valverde', nameAr: 'فيديريكو فالفيردي', position: 'CMF', age: 26, nationality: 'Uruguay', flag: '🇺🇾', overall: 89, value: 125, wage: 220, traits: ['صواريخ بعيدة المدى', 'محرك الفريق'] },
  { id: 'mkt_x_71', name: 'D. Rice', nameAr: 'ديكلان رايس', position: 'DMF', age: 25, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 87, value: 110, wage: 195, traits: ['قاطع كرات قيادي'] },
  { id: 'mkt_x_72', name: 'W. Saliba', nameAr: 'ويليام ساليبا', position: 'CB', age: 23, nationality: 'France', flag: '🇫🇷', overall: 88, value: 112, wage: 190, traits: ['جدار دفاعي صلب'] },
  { id: 'mkt_x_73', name: 'Gabriel', nameAr: 'غابرييل ماغالهايس', position: 'CB', age: 26, nationality: 'Brazil', flag: '🇧🇷', overall: 87, value: 85, wage: 170, traits: ['خطورة في الركنيات'] },
  { id: 'mkt_x_74', name: 'A. Bastoni', nameAr: 'أليساندرو باستوني', position: 'CB', age: 25, nationality: 'Italy', flag: '🇮🇹', overall: 87, value: 90, wage: 175, traits: ['تغطية ذكية'] },
  { id: 'mkt_x_75', name: 'A. Hakimi', nameAr: 'أشرف حكيمي', position: 'RB', age: 26, nationality: 'Morocco', flag: '🇲🇦', overall: 87, value: 88, wage: 185, traits: ['قطار الجهة اليمنى'] },
  { id: 'mkt_x_76', name: 'T. Hernandez', nameAr: 'ثيو هيرنانديز', position: 'LB', age: 27, nationality: 'France', flag: '🇫🇷', overall: 87, value: 82, wage: 175, traits: ['انطلاقات صاروخية'] },
  { id: 'mkt_x_77', name: 'J. Frimpong', nameAr: 'جيريمي فريمبونغ', position: 'RB', age: 24, nationality: 'Netherlands', flag: '🇳🇱', overall: 85, value: 68, wage: 135, traits: ['سرعة قصوى'] },
  { id: 'mkt_x_78', name: 'A. Grimaldo', nameAr: 'أليكس غريمالدو', position: 'LB', age: 29, nationality: 'Spain', flag: '🇪🇸', overall: 86, value: 62, wage: 145, traits: ['متخصص الركلات الحرة'] },
  { id: 'mkt_x_79', name: 'C. Palmer', nameAr: 'كول بالمر', position: 'AMF', age: 22, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 86, value: 105, wage: 165, traits: ['برودة أعصاب قاتلة'] },
  { id: 'mkt_x_80', name: 'P. Foden', nameAr: 'فيل فودين', position: 'AMF', age: 24, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 88, value: 130, wage: 220, traits: ['تحكم مذهل بالكرة'] },
  { id: 'mkt_x_81', name: 'J. Alvarez', nameAr: 'جوليان ألفاريز', position: 'CF', age: 24, nationality: 'Argentina', flag: '🇦🇷', overall: 86, value: 98, wage: 170, traits: ['ضغط عالٍ مستمر'] },
  { id: 'mkt_x_82', name: 'L. Martinez', nameAr: 'لاوتارو مارتينيز', position: 'CF', age: 27, nationality: 'Argentina', flag: '🇦🇷', overall: 89, value: 118, wage: 215, traits: ['قائد هجومي'] },
  { id: 'mkt_x_83', name: 'V. Gyokeres', nameAr: 'فيكتور غيوكيريس', position: 'CF', age: 26, nationality: 'Sweden', flag: '🇸🇪', overall: 86, value: 86, wage: 150, traits: ['قوة بدنية وإنهاء'] },
  { id: 'mkt_x_84', name: 'A. Isak', nameAr: 'ألكسندر إيزاك', position: 'CF', age: 25, nationality: 'Sweden', flag: '🇸🇪', overall: 86, value: 92, wage: 165, traits: ['مهارة وإنهاء رائع'] },
  { id: 'mkt_x_85', name: 'N. Williams', nameAr: 'نيكو ويليامز', position: 'LWF', age: 22, nationality: 'Spain', flag: '🇪🇸', overall: 85, value: 85, wage: 140, traits: ['انطلاقات خطيرة'] },
  { id: 'mkt_x_86', name: 'R. Leao', nameAr: 'رافائيل لياو', position: 'LWF', age: 25, nationality: 'Portugal', flag: '🇵🇹', overall: 86, value: 90, wage: 165, traits: ['مراوغة انسيابية'] },
  { id: 'mkt_x_87', name: 'K. Kvaratskhelia', nameAr: 'خفيتشا كفاراتسخيليا', position: 'LWF', age: 23, nationality: 'Georgia', flag: '🇬🇪', overall: 86, value: 92, wage: 155, traits: ['جناح ساحر'] },
  { id: 'mkt_x_88', name: 'O. Marmoush', nameAr: 'عمر مرموش', position: 'CF', age: 25, nationality: 'Egypt', flag: '🇪🇬', overall: 85, value: 78, wage: 140, traits: ['ركلات حرة ساحرة', 'سرعة فائقة'] },
  { id: 'mkt_x_89', name: 'M. Salah', nameAr: 'محمد صلاح', position: 'RWF', age: 32, nationality: 'Egypt', flag: '🇪🇬', overall: 90, value: 88, wage: 310, traits: ['الملك المصري', 'أهداف أسطورية'] },
  { id: 'mkt_x_90', name: 'H. Kane', nameAr: 'هاري كين', position: 'CF', age: 31, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 90, value: 98, wage: 300, traits: ['إنهاء من كل زاوية'] },
  { id: 'mkt_x_91', name: 'G. Donnarumma', nameAr: 'جانلويجي دوناروما', position: 'GK', age: 25, nationality: 'Italy', flag: '🇮🇹', overall: 88, value: 75, wage: 195, traits: ['حارس عملاق'] },
  { id: 'mkt_x_92', name: 'T. Courtois', nameAr: 'تيبو كورتوا', position: 'GK', age: 32, nationality: 'Belgium', flag: '🇧🇪', overall: 89, value: 65, wage: 225, traits: ['تصديات إعجازية'] },
  { id: 'mkt_x_93', name: 'Alisson', nameAr: 'أليسون بيكر', position: 'GK', age: 32, nationality: 'Brazil', flag: '🇧🇷', overall: 89, value: 62, wage: 215, traits: ['انفرادات 1 ضد 1'] },
  { id: 'mkt_x_94', name: 'D. Costa', nameAr: 'ديوغو كوستا', position: 'GK', age: 25, nationality: 'Portugal', flag: '🇵🇹', overall: 85, value: 58, wage: 120, traits: ['متخصص ركلات الجزاء'] },
  { id: 'mkt_x_95', name: 'G. Kobel', nameAr: 'غريغور كوبيل', position: 'GK', age: 27, nationality: 'Switzerland', flag: '🇨🇭', overall: 87, value: 64, wage: 155 },

  // === TOP CONTENDERS & STARTERS (80 - 84 OVR) ===
  { id: 'mkt_x_96', name: 'B. Brahim', nameAr: 'إبراهيم دياز', position: 'AMF', age: 25, nationality: 'Morocco', flag: '🇲🇦', overall: 83, value: 52, wage: 115, traits: ['مراوغة في المساحات الضيقة'] },
  { id: 'mkt_x_97', name: 'Y. En-Nesyri', nameAr: 'يوسف النصيري', position: 'CF', age: 27, nationality: 'Morocco', flag: '🇲🇦', overall: 82, value: 38, wage: 95, traits: ['ارتقاء خارق'] },
  { id: 'mkt_x_98', name: 'S. Amrabat', nameAr: 'سفيان أمرابط', position: 'DMF', age: 28, nationality: 'Morocco', flag: '🇲🇦', overall: 81, value: 32, wage: 90, traits: ['محور قتالي'] },
  { id: 'mkt_x_99', name: 'N. Mazraoui', nameAr: 'نصير مزراوي', position: 'RB', age: 27, nationality: 'Morocco', flag: '🇲🇦', overall: 82, value: 40, wage: 105 },
  { id: 'mkt_x_100', name: 'R. Mahrez', nameAr: 'رياض محرز', position: 'RWF', age: 33, nationality: 'Algeria', flag: '🇩🇿', overall: 84, value: 30, wage: 165, traits: ['لمسة حريرية'] },
  { id: 'mkt_x_101', name: 'R. Ait-Nouri', nameAr: 'ريان آيت نوري', position: 'LB', age: 23, nationality: 'Algeria', flag: '🇩🇿', overall: 81, value: 44, wage: 88, traits: ['ظهير مهاري'] },
  { id: 'mkt_x_102', name: 'I. Bennacer', nameAr: 'إسماعيل بن ناصر', position: 'DMF', age: 27, nationality: 'Algeria', flag: '🇩🇿', overall: 82, value: 42, wage: 105 },
  { id: 'mkt_x_103', name: 'M. Amoura', nameAr: 'محمد عمورة', position: 'CF', age: 24, nationality: 'Algeria', flag: '🇩🇿', overall: 80, value: 34, wage: 75, traits: ['سرعة هائلة'] },
  { id: 'mkt_x_104', name: 'M. Abdelmonem', nameAr: 'محمد عبد المنعم', position: 'CB', age: 25, nationality: 'Egypt', flag: '🇪🇬', overall: 79, value: 22, wage: 62, traits: ['ثقة في الخروج بالكرة'] },
  { id: 'mkt_x_105', name: 'M. Mohamed', nameAr: 'مصطفى محمد', position: 'CF', age: 27, nationality: 'Egypt', flag: '🇪🇬', overall: 79, value: 24, wage: 68, traits: ['رأس حربة قوي'] },
  { id: 'mkt_x_106', name: 'Trezeguet', nameAr: 'محمود تريزيجيه', position: 'LWF', age: 30, nationality: 'Egypt', flag: '🇪🇬', overall: 78, value: 18, wage: 64 },
  { id: 'mkt_x_107', name: 'E. Ashour', nameAr: 'إمام عاشور', position: 'CMF', age: 26, nationality: 'Egypt', flag: '🇪🇬', overall: 78, value: 19, wage: 58, traits: ['تسديدات صاروخية'] },
  { id: 'mkt_x_108', name: 'A. Zizo', nameAr: 'أحمد سيد زيزو', position: 'RWF', age: 28, nationality: 'Egypt', flag: '🇪🇬', overall: 79, value: 20, wage: 65, traits: ['عرضيات وركلات ثابتة'] },
  { id: 'mkt_x_109', name: 'S. Al-Dawsari', nameAr: 'سالم الدوسري', position: 'LWF', age: 33, nationality: 'Saudi Arabia', flag: '🇸🇦', overall: 80, value: 18, wage: 85, traits: ['جناح قيادي'] },
  { id: 'mkt_x_110', name: 'F. Al-Buraikan', nameAr: 'فراس البريكان', position: 'CF', age: 24, nationality: 'Saudi Arabia', flag: '🇸🇦', overall: 77, value: 16, wage: 54 },
  { id: 'mkt_x_111', name: 'S. Abdulhamid', nameAr: 'سعود عبد الحميد', position: 'RB', age: 25, nationality: 'Saudi Arabia', flag: '🇸🇦', overall: 78, value: 18, wage: 58, traits: ['سرعة ولياقة عالية'] },
  { id: 'mkt_x_112', name: 'M. Kanno', nameAr: 'محمد كنو', position: 'CMF', age: 30, nationality: 'Saudi Arabia', flag: '🇸🇦', overall: 77, value: 15, wage: 55 },
  { id: 'mkt_x_113', name: 'M. Al-Tamari', nameAr: 'موسى التعمري', position: 'RWF', age: 27, nationality: 'Jordan', flag: '🇯🇴', overall: 78, value: 20, wage: 60, traits: ['انطلاقات فردية'] },
  { id: 'mkt_x_114', name: 'A. Afif', nameAr: 'أكرم عفيف', position: 'LWF', age: 28, nationality: 'Qatar', flag: '🇶🇦', overall: 79, value: 22, wage: 75, traits: ['صناعة وتسجيل'] },
  { id: 'mkt_x_115', name: 'A. Ali', nameAr: 'المعز علي', position: 'CF', age: 28, nationality: 'Qatar', flag: '🇶🇦', overall: 77, value: 15, wage: 55 },
  { id: 'mkt_x_116', name: 'E. Skhiri', nameAr: 'إلياس السخيري', position: 'DMF', age: 29, nationality: 'Tunisia', flag: '🇹🇳', overall: 80, value: 26, wage: 78 },
  { id: 'mkt_x_117', name: 'M. Talbi', nameAr: 'منتصر الطالبي', position: 'CB', age: 26, nationality: 'Tunisia', flag: '🇹🇳', overall: 78, value: 20, wage: 58 },
  { id: 'mkt_x_118', name: 'H. Mejbri', nameAr: 'حنبعل المجبري', position: 'CMF', age: 21, nationality: 'Tunisia', flag: '🇹🇳', overall: 75, value: 14, wage: 35 },
  { id: 'mkt_x_119', name: 'A. Lookman', nameAr: 'أديمولا لوكمان', position: 'SS', age: 27, nationality: 'Nigeria', flag: '🇳🇬', overall: 84, value: 62, wage: 135, traits: ['نجم النهائيات'] },
  { id: 'mkt_x_120', name: 'S. Guirassy', nameAr: 'سيرهو غيراسي', position: 'CF', age: 28, nationality: 'Guinea', flag: '🇬🇳', overall: 84, value: 58, wage: 130, traits: ['قناص من الطراز الأول'] },
  { id: 'mkt_x_121', name: 'N. Jackson', nameAr: 'نيكولاس جاكسون', position: 'CF', age: 23, nationality: 'Senegal', flag: '🇸🇳', overall: 81, value: 48, wage: 95 },
  { id: 'mkt_x_122', name: 'M. Kudus', nameAr: 'محمد قدوس', position: 'RWF', age: 24, nationality: 'Ghana', flag: '🇬🇭', overall: 83, value: 58, wage: 118, traits: ['قوة ومراوغة'] },
  { id: 'mkt_x_123', name: 'B. Mbeumo', nameAr: 'بريان مبيومو', position: 'RWF', age: 25, nationality: 'Cameroon', flag: '🇨🇲', overall: 82, value: 48, wage: 100 },
  { id: 'mkt_x_124', name: 'Y. Wissa', nameAr: 'يوان ويسا', position: 'CF', age: 28, nationality: 'DR Congo', flag: '🇨🇩', overall: 80, value: 34, wage: 78 },
  { id: 'mkt_x_125', name: 'C. Baleba', nameAr: 'كارلوس باليبا', position: 'DMF', age: 20, nationality: 'Cameroon', flag: '🇨🇲', overall: 79, value: 38, wage: 55, traits: ['ارتكاز واعد'] },
  { id: 'mkt_x_126', name: 'K. Mitoma', nameAr: 'كاورو ميتوما', position: 'LWF', age: 27, nationality: 'Japan', flag: '🇯🇵', overall: 82, value: 46, wage: 105, traits: ['مراوغة فردية ساحرة'] },
  { id: 'mkt_x_127', name: 'T. Kubo', nameAr: 'تاكيفوسا كوبو', position: 'RWF', age: 23, nationality: 'Japan', flag: '🇯🇵', overall: 82, value: 52, wage: 95 },
  { id: 'mkt_x_128', name: 'K. Lee', nameAr: 'كانغ-إن لي', position: 'AMF', age: 23, nationality: 'South Korea', flag: '🇰🇷', overall: 81, value: 42, wage: 90 },
  { id: 'mkt_x_129', name: 'M. Kim', nameAr: 'كيم مين جاي', position: 'CB', age: 28, nationality: 'South Korea', flag: '🇰🇷', overall: 84, value: 55, wage: 145, traits: ['مدافع سريع وصلب'] },
  { id: 'mkt_x_130', name: 'W. Endo', nameAr: 'واتارو إندو', position: 'DMF', age: 31, nationality: 'Japan', flag: '🇯🇵', overall: 80, value: 20, wage: 80 },

  // === WONDERKIDS & HIGH-POTENTIAL TALENTS (72 - 81 OVR) ===
  { id: 'mkt_x_131', name: 'P. Cubarsi', nameAr: 'باو كوبارسي', position: 'CB', age: 17, nationality: 'Spain', flag: '🇪🇸', overall: 80, value: 56, wage: 55, traits: ['مدافع جيلي'] },
  { id: 'mkt_x_132', name: 'W. Zaire-Emery', nameAr: 'وارن زائير إيمري', position: 'CMF', age: 18, nationality: 'France', flag: '🇫🇷', overall: 82, value: 75, wage: 85, traits: ['نضج تكتيكي مبكر'] },
  { id: 'mkt_x_133', name: 'J. Neves', nameAr: 'جواو نيفيز', position: 'DMF', age: 20, nationality: 'Portugal', flag: '🇵🇹', overall: 83, value: 78, wage: 95, traits: ['محرك الوسط'] },
  { id: 'mkt_x_134', name: 'K. Mainoo', nameAr: 'كوبي ماينو', position: 'CMF', age: 19, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 80, value: 58, wage: 68, traits: ['هدوء تحت الضغط'] },
  { id: 'mkt_x_135', name: 'A. Guler', nameAr: 'أردا غولر', position: 'AMF', age: 19, nationality: 'Turkey', flag: '🇹🇷', overall: 80, value: 54, wage: 65, traits: ['قدم يسرى ساحرة'] },
  { id: 'mkt_x_136', name: 'K. Yildiz', nameAr: 'كينان يلدز', position: 'LWF', age: 19, nationality: 'Turkey', flag: '🇹🇷', overall: 79, value: 48, wage: 55 },
  { id: 'mkt_x_137', name: 'Endrick', nameAr: 'إندريك فيليبي', position: 'CF', age: 18, nationality: 'Brazil', flag: '🇧🇷', overall: 79, value: 58, wage: 62, traits: ['تسديدة متفجرة'] },
  { id: 'mkt_x_138', name: 'Estevao', nameAr: 'إستيفاو ويليان', position: 'RWF', age: 17, nationality: 'Brazil', flag: '🇧🇷', overall: 78, value: 46, wage: 42, traits: ['جوهرة البرازيل'] },
  { id: 'mkt_x_139', name: 'Savinho', nameAr: 'سافينيو موريرا', position: 'RWF', age: 20, nationality: 'Brazil', flag: '🇧🇷', overall: 82, value: 62, wage: 92 },
  { id: 'mkt_x_140', name: 'L. Yoro', nameAr: 'ليني يورو', position: 'CB', age: 19, nationality: 'France', flag: '🇫🇷', overall: 80, value: 58, wage: 78 },
  { id: 'mkt_x_141', name: 'D. Doue', nameAr: 'ديزيري دوي', position: 'AMF', age: 19, nationality: 'France', flag: '🇫🇷', overall: 80, value: 52, wage: 65 },
  { id: 'mkt_x_142', name: 'R. Cherki', nameAr: 'ريان شرقي', position: 'AMF', age: 21, nationality: 'France', flag: '🇫🇷', overall: 80, value: 42, wage: 68, traits: ['مهارات خارقة'] },
  { id: 'mkt_x_143', name: 'E. Nwaneri', nameAr: 'إيثان نوانيري', position: 'AMF', age: 17, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 76, value: 28, wage: 28 },
  { id: 'mkt_x_144', name: 'M. Lewis-Skelly', nameAr: 'مايلز لويس سكيلي', position: 'LB', age: 18, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 76, value: 26, wage: 26 },
  { id: 'mkt_x_145', name: 'A. Gray', nameAr: 'آرتشي غراي', position: 'DMF', age: 18, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 76, value: 28, wage: 34 },
  { id: 'mkt_x_146', name: 'J. Hato', nameAr: 'جوريل هاتو', position: 'LB', age: 18, nationality: 'Netherlands', flag: '🇳🇱', overall: 78, value: 36, wage: 40 },
  { id: 'mkt_x_147', name: 'G. Quenda', nameAr: 'جيوفاني كويندا', position: 'RWF', age: 17, nationality: 'Portugal', flag: '🇵🇹', overall: 77, value: 34, wage: 32 },
  { id: 'mkt_x_148', name: 'R. Mora', nameAr: 'رودريغو مورا', position: 'AMF', age: 17, nationality: 'Portugal', flag: '🇵🇹', overall: 76, value: 28, wage: 25 },
  { id: 'mkt_x_149', name: 'S. Omorodion', nameAr: 'سامو أوموروديون', position: 'CF', age: 20, nationality: 'Spain', flag: '🇪🇸', overall: 80, value: 48, wage: 62, traits: ['قوة وسرعة'] },
  { id: 'mkt_x_150', name: 'D. Huijsen', nameAr: 'دين هاوسن', position: 'CB', age: 19, nationality: 'Spain', flag: '🇪🇸', overall: 79, value: 42, wage: 48 },
  { id: 'mkt_x_151', name: 'J. Bynoe-Gittens', nameAr: 'جيمي جيتنز', position: 'LWF', age: 20, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 80, value: 48, wage: 64 },
  { id: 'mkt_x_152', name: 'K. Adeyemi', nameAr: 'كريم أديمي', position: 'LWF', age: 22, nationality: 'Germany', flag: '🇩🇪', overall: 80, value: 42, wage: 78, traits: ['سرعة خارقة'] },
  { id: 'mkt_x_153', name: 'A. Pavlovic', nameAr: 'ألكسندر بافلوفيتش', position: 'DMF', age: 20, nationality: 'Germany', flag: '🇩🇪', overall: 80, value: 46, wage: 68 },
  { id: 'mkt_x_154', name: 'T. Bischof', nameAr: 'توم بيشوف', position: 'CMF', age: 19, nationality: 'Germany', flag: '🇩🇪', overall: 76, value: 22, wage: 30 },
  { id: 'mkt_x_155', name: 'P. Wanner', nameAr: 'بول فانر', position: 'AMF', age: 18, nationality: 'Germany', flag: '🇩🇪', overall: 75, value: 20, wage: 26 },
  { id: 'mkt_x_156', name: 'C. Echeverri', nameAr: 'كلاوديو إيشيفيري', position: 'AMF', age: 18, nationality: 'Argentina', flag: '🇦🇷', overall: 76, value: 26, wage: 32 },
  { id: 'mkt_x_157', name: 'F. Mastantuono', nameAr: 'فرانكو ماستانتونو', position: 'AMF', age: 17, nationality: 'Argentina', flag: '🇦🇷', overall: 76, value: 28, wage: 28 },
  { id: 'mkt_x_158', name: 'N. Paz', nameAr: 'نيكو باز', position: 'AMF', age: 20, nationality: 'Argentina', flag: '🇦🇷', overall: 78, value: 34, wage: 42 },
  { id: 'mkt_x_159', name: 'A. Garnacho', nameAr: 'أليخاندرو غارناتشو', position: 'LWF', age: 20, nationality: 'Argentina', flag: '🇦🇷', overall: 81, value: 58, wage: 88 },
  { id: 'mkt_x_160', name: 'V. Barco', nameAr: 'فالينتين باركو', position: 'LB', age: 20, nationality: 'Argentina', flag: '🇦🇷', overall: 76, value: 20, wage: 35 },

  // === AFFORDABLE VALUE SIGNINGS & SQUAD BOOSTERS (72 - 81 OVR) ===
  { id: 'mkt_x_161', name: 'M. Di Gregorio', nameAr: 'ميكيلي دي غريغوريو', position: 'GK', age: 27, nationality: 'Italy', flag: '🇮🇹', overall: 82, value: 28, wage: 74 },
  { id: 'mkt_x_162', name: 'G. Mamardashvili', nameAr: 'جيورجي مامارداشفيلي', position: 'GK', age: 24, nationality: 'Georgia', flag: '🇬🇪', overall: 84, value: 44, wage: 85, traits: ['عملاق بين الخشبات'] },
  { id: 'mkt_x_163', name: 'L. Chevalier', nameAr: 'لوكاس شوفالييه', position: 'GK', age: 23, nationality: 'France', flag: '🇫🇷', overall: 82, value: 36, wage: 68 },
  { id: 'mkt_x_164', name: 'B. Verbruggen', nameAr: 'بارت فيربروغن', position: 'GK', age: 22, nationality: 'Netherlands', flag: '🇳🇱', overall: 80, value: 28, wage: 55 },
  { id: 'mkt_x_165', name: 'F. Jorgensen', nameAr: 'فيليب يورغنسن', position: 'GK', age: 22, nationality: 'Denmark', flag: '🇩🇰', overall: 78, value: 20, wage: 45 },
  { id: 'mkt_x_166', name: 'J. Trafford', nameAr: 'جيمس ترافورد', position: 'GK', age: 22, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 77, value: 18, wage: 40 },
  { id: 'mkt_x_167', name: 'M. Guehi', nameAr: 'مارك غيهي', position: 'CB', age: 24, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 83, value: 58, wage: 105 },
  { id: 'mkt_x_168', name: 'J. Branthwaite', nameAr: 'جاراد برانثويت', position: 'CB', age: 22, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 81, value: 48, wage: 82 },
  { id: 'mkt_x_169', name: 'M. Murillo', nameAr: 'موريلو دوس سانتوس', position: 'CB', age: 22, nationality: 'Brazil', flag: '🇧🇷', overall: 81, value: 46, wage: 75 },
  { id: 'mkt_x_170', name: 'I. Zabarnyi', nameAr: 'إيليا زابارني', position: 'CB', age: 22, nationality: 'Ukraine', flag: '🇺🇦', overall: 80, value: 38, wage: 68 },
  { id: 'mkt_x_171', name: 'P. Hincapie', nameAr: 'بييرو هينكابي', position: 'CB', age: 22, nationality: 'Ecuador', flag: '🇪🇨', overall: 82, value: 48, wage: 85 },
  { id: 'mkt_x_172', name: 'O. Diomande', nameAr: 'عثمان ديوماندي', position: 'CB', age: 21, nationality: 'Ivory Coast', flag: '🇨🇮', overall: 80, value: 42, wage: 58 },
  { id: 'mkt_x_173', name: 'C. Lukeba', nameAr: 'كاستيلو لوكيبا', position: 'CB', age: 22, nationality: 'France', flag: '🇫🇷', overall: 81, value: 45, wage: 72 },
  { id: 'mkt_x_174', name: 'M. Kerkez', nameAr: 'ميلوس كيركيز', position: 'LB', age: 21, nationality: 'Hungary', flag: '🇭🇺', overall: 80, value: 36, wage: 58 },
  { id: 'mkt_x_175', name: 'A. Robinson', nameAr: 'أنطوني روبنسون', position: 'LB', age: 27, nationality: 'USA', flag: '🇺🇸', overall: 82, value: 38, wage: 88 },
  { id: 'mkt_x_176', name: 'M. Gusto', nameAr: 'مالو غوستو', position: 'RB', age: 21, nationality: 'France', flag: '🇫🇷', overall: 81, value: 42, wage: 78 },
  { id: 'mkt_x_177', name: 'T. Livramento', nameAr: 'تينو ليفرامينتو', position: 'RB', age: 22, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 79, value: 34, wage: 62 },
  { id: 'mkt_x_178', name: 'O. Aina', nameAr: 'أولا أينا', position: 'RB', age: 28, nationality: 'Nigeria', flag: '🇳🇬', overall: 79, value: 24, wage: 66 },
  { id: 'mkt_x_179', name: 'M. Ugarte', nameAr: 'مانويل أوغارتي', position: 'DMF', age: 23, nationality: 'Uruguay', flag: '🇺🇾', overall: 82, value: 48, wage: 105 },
  { id: 'mkt_x_180', name: 'Ederson', nameAr: 'إيدرسون لوينسو', position: 'CMF', age: 25, nationality: 'Brazil', flag: '🇧🇷', overall: 83, value: 56, wage: 112 },
  { id: 'mkt_x_181', name: 'T. Reijnders', nameAr: 'تيجاني رايندرز', position: 'CMF', age: 26, nationality: 'Netherlands', flag: '🇳🇱', overall: 84, value: 60, wage: 120 },
  { id: 'mkt_x_182', name: 'Q. Timber', nameAr: 'كوينتن تيمبر', position: 'CMF', age: 23, nationality: 'Netherlands', flag: '🇳🇱', overall: 80, value: 34, wage: 60 },
  { id: 'mkt_x_183', name: 'A. Stiller', nameAr: 'أنجيلو شتيلر', position: 'DMF', age: 23, nationality: 'Germany', flag: '🇩🇪', overall: 81, value: 38, wage: 68 },
  { id: 'mkt_x_184', name: 'J. Cardoso', nameAr: 'جوني كاردوسو', position: 'DMF', age: 23, nationality: 'USA', flag: '🇺🇸', overall: 79, value: 28, wage: 54 },
  { id: 'mkt_x_185', name: 'A. Baena', nameAr: 'أليكس باينا', position: 'LMF', age: 23, nationality: 'Spain', flag: '🇪🇸', overall: 83, value: 52, wage: 92 },
  { id: 'mkt_x_186', name: 'O. Sancet', nameAr: 'أويهان سانسيت', position: 'AMF', age: 24, nationality: 'Spain', flag: '🇪🇸', overall: 82, value: 48, wage: 88 },
  { id: 'mkt_x_187', name: 'M. Rogers', nameAr: 'مورغان روجرز', position: 'AMF', age: 22, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 80, value: 40, wage: 65 },
  { id: 'mkt_x_188', name: 'E. Eze', nameAr: 'إيبيريشي إيزي', position: 'AMF', age: 26, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 82, value: 50, wage: 105 },
  { id: 'mkt_x_189', name: 'M. Olise', nameAr: 'مايكل أوليس', position: 'RWF', age: 23, nationality: 'France', flag: '🇫🇷', overall: 85, value: 78, wage: 145, traits: ['يسرى ساحرة'] },
  { id: 'mkt_x_190', name: 'A. Semenyo', nameAr: 'أنطوان سيمينيو', position: 'RWF', age: 24, nationality: 'Ghana', flag: '🇬🇭', overall: 80, value: 36, wage: 70 },
  { id: 'mkt_x_191', name: 'M. Cunha', nameAr: 'ماتيوس كونيا', position: 'SS', age: 25, nationality: 'Brazil', flag: '🇧🇷', overall: 83, value: 54, wage: 112 },
  { id: 'mkt_x_192', name: 'J. Pedro', nameAr: 'جواو بيدرو', position: 'CF', age: 23, nationality: 'Brazil', flag: '🇧🇷', overall: 81, value: 48, wage: 86 },
  { id: 'mkt_x_193', name: 'L. Delap', nameAr: 'ليام ديلاب', position: 'CF', age: 21, nationality: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', overall: 78, value: 32, wage: 48 },
  { id: 'mkt_x_194', name: 'B. Sesko', nameAr: 'بنيامين سيسكو', position: 'CF', age: 21, nationality: 'Slovenia', flag: '🇸🇮', overall: 82, value: 62, wage: 95, traits: ['قوة وطول فارق'] },
  { id: 'mkt_x_195', name: 'H. Ekitike', nameAr: 'هوغو إيكيتيكي', position: 'CF', age: 22, nationality: 'France', flag: '🇫🇷', overall: 80, value: 42, wage: 72 },
  { id: 'mkt_x_196', name: 'M. Retegui', nameAr: 'ماتيو ريتيغي', position: 'CF', age: 25, nationality: 'Italy', flag: '🇮🇹', overall: 81, value: 40, wage: 76 },
  { id: 'mkt_x_197', name: 'M. Kean', nameAr: 'مويس كين', position: 'CF', age: 24, nationality: 'Italy', flag: '🇮🇹', overall: 80, value: 34, wage: 72 },
  { id: 'mkt_x_198', name: 'Y. Akcicek', nameAr: 'باريش ألبير يلماز', position: 'RMF', age: 24, nationality: 'Turkey', flag: '🇹🇷', overall: 79, value: 26, wage: 55 },
  { id: 'mkt_x_199', name: 'S. Gimenez', nameAr: 'سانتياغو خيمينيز', position: 'CF', age: 23, nationality: 'Mexico', flag: '🇲🇽', overall: 81, value: 42, wage: 78 },
  { id: 'mkt_x_200', name: 'J. David', nameAr: 'جوناثان ديفيد', position: 'CF', age: 24, nationality: 'Canada', flag: '🇨🇦', overall: 83, value: 54, wage: 108, traits: ['هداف منتظم'] }
];

export const MORE_MARKET_PLAYERS: Player[] = MORE_MARKET_SEEDS.map((s, idx) =>
  buildMarketPlayer(s, idx)
);
