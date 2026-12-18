import { Player, Position } from '../types/game';
import { alignPlayersToFormation } from '../utils/formationSlots';

export interface SeedStar {
  name: string;
  nameAr: string;
  position: Position;
  overall: number;
  age?: number;
  nationality?: string;
  flag?: string;
  number?: number;
  traits?: string[];
  value?: number;
}

const GENERIC_NAMES: Record<string, { first: string[]; last: string[]; flag: string; nat: string }> = {
  spain: {
    first: [
      'Alejandro', 'Carlos', 'Diego', 'Javier', 'Pablo', 'Hugo', 'Sergio', 'Álvaro', 'Iker', 'Mario',
      'Raúl', 'Óscar', 'Adrián', 'Borja', 'Cristian', 'Darío', 'Eduardo', 'Fernando', 'Gonzalo', 'Héctor',
      'Ignacio', 'Jorge', 'Kiko', 'Luis', 'Manu', 'Nacho', 'Pol', 'Rubén', 'Saúl', 'Unai', 'Víctor', 'Xabi'
    ],
    last: [
      'García', 'Martínez', 'López', 'Sánchez', 'Ruiz', 'Fernández', 'Moreno', 'Navarro', 'Vázquez', 'Alonso',
      'Blanco', 'Castillo', 'Delgado', 'Domínguez', 'Esteban', 'Flores', 'Giménez', 'Guerrero', 'Herrera', 'Iglesias',
      'Jiménez', 'Lozano', 'Marín', 'Méndez', 'Molina', 'Muñoz', 'Núñez', 'Ortega', 'Prieto', 'Reyes', 'Serrano', 'Vidal'
    ],
    flag: '🇪🇸',
    nat: 'Spain'
  },
  germany: {
    first: [
      'Lukas', 'Jonas', 'Felix', 'Julian', 'Tim', 'Niklas', 'Maximilian', 'Leon', 'Jan', 'Moritz',
      'Timo', 'Fabian', 'Arne', 'Bastian', 'Christoph', 'Dominik', 'Erik', 'Florian', 'Gregor', 'Henrik',
      'Jannis', 'Kilian', 'Lennart', 'Marvin', 'Nils', 'Oskar', 'Pascal', 'Robin', 'Stefan', 'Tobias', 'Vincent', 'Yannik'
    ],
    last: [
      'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz', 'Hoffmann', 'Schäfer', 'Koch', 'Richter', 'Klein',
      'Wolf', 'Bauer', 'Braun', 'Fischer', 'Frank', 'Friedrich', 'Hartmann', 'Herrmann', 'Huber', 'Kaiser',
      'Keller', 'König', 'Krause', 'Krüger', 'Lange', 'Lehmann', 'Maier', 'Neumann', 'Peters', 'Schmid', 'Schubert', 'Vogel'
    ],
    flag: '🇩🇪',
    nat: 'Germany'
  },
  england: {
    first: [
      'Jack', 'Oliver', 'Harry', 'George', 'Charlie', 'Liam', 'Callum', 'Sam', 'Josh', 'Ben',
      'Alfie', 'Ryan', 'Adam', 'Bradley', 'Connor', 'Daniel', 'Ethan', 'Finley', 'Gareth', 'Harvey',
      'Isaac', 'Jamie', 'Kieran', 'Lewis', 'Mason', 'Nathan', 'Owen', 'Patrick', 'Reece', 'Scott', 'Toby', 'Zac'
    ],
    last: [
      'Smith', 'Taylor', 'Brown', 'Wilson', 'Evans', 'Thomas', 'Roberts', 'Walker', 'Wright', 'Robinson',
      'Clark', 'Allen', 'Bailey', 'Barker', 'Bennett', 'Carter', 'Cooper', 'Edwards', 'Foster', 'Grant',
      'Green', 'Hall', 'Harrison', 'Hughes', 'Jackson', 'Johnson', 'King', 'Knight', 'Martin', 'Mitchell', 'Morgan', 'Parker'
    ],
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    nat: 'England'
  },
  world: {
    first: [
      'Lucas', 'Gabriel', 'Matheus', 'Rafael', 'Tiago', 'Diogo', 'Bruno', 'Leo', 'Marco', 'Andre',
      'Pedro', 'Nicolas', 'Adriano', 'Bernardo', 'Caio', 'Danilo', 'Eduardo', 'Felipe', 'Gustavo', 'Henrique',
      'Igor', 'João', 'Kauã', 'Leonardo', 'Marcelo', 'Nuno', 'Otávio', 'Paulo', 'Renato', 'Rodrigo', 'Samuel', 'Thiago',
      'Vitor', 'Wesley', 'Yuri', 'Zeca', 'Enzo', 'Breno', 'Murilo', 'Ruan'
    ],
    last: [
      'Santos', 'Costa', 'Oliveira', 'Pereira', 'Almeida', 'Ferreira', 'Ribeiro', 'Martins', 'Gomes', 'Lopes',
      'Sousa', 'Andrade', 'Araújo', 'Barbosa', 'Batista', 'Borges', 'Campos', 'Cardoso', 'Carvalho', 'Castro',
      'Correia', 'Dias', 'Duarte', 'Esteves', 'Fernandes', 'Figueiredo', 'Fonseca', 'Freitas', 'Gonçalves', 'Lima',
      'Machado', 'Medeiros', 'Mendes', 'Monteiro', 'Moraes', 'Moreira', 'Moura', 'Nunes', 'Pinheiro', 'Teixeira',
      'Alves', 'Azevedo', 'Barros', 'Bezerra', 'Brito', 'Cabral', 'Camargo', 'Coelho', 'Cunha', 'Farias'
    ],
    flag: '🇧🇷',
    nat: 'Brazil'
  }
};

const ARABIC_FIRST: Record<string, string> = {
  Alejandro: 'أليخاندرو', Carlos: 'كارلوس', Diego: 'دييغو', Javier: 'خافيير', Pablo: 'بابلو',
  Hugo: 'هوغو', Sergio: 'سيرخيو', 'Álvaro': 'ألفارو', Iker: 'إيكر', Mario: 'ماريو',
  'Raúl': 'راؤول', 'Óscar': 'أوسكار', 'Adrián': 'أدريان', Borja: 'بورخا', Cristian: 'كريستيان',
  'Darío': 'داريو', Eduardo: 'إدواردو', Fernando: 'فرناندو', Gonzalo: 'غونزالو', 'Héctor': 'هيكتور',
  Ignacio: 'إغناسيو', Jorge: 'خورخي', Kiko: 'كيكو', Luis: 'لويس', Manu: 'مانو',
  Nacho: 'ناتشو', Pol: 'بول', 'Rubén': 'روبن', 'Saúl': 'ساؤول', Unai: 'أوناي', 'Víctor': 'فيكتور', Xabi: 'تشابي',
  Lukas: 'لوكاس', Jonas: 'يوناس', Felix: 'فيليكس', Julian: 'جوليان', Tim: 'تيم',
  Niklas: 'نيكلاس', Maximilian: 'ماكسيميليان', Leon: 'ليون', Jan: 'يان', Moritz: 'موريتز',
  Timo: 'تيمو', Fabian: 'فابيان', Arne: 'أرنه', Bastian: 'باستيان', Christoph: 'كريستوف',
  Dominik: 'دومينيك', Erik: 'إريك', Florian: 'فلوريان', Gregor: 'غريغور', Henrik: 'هنريك',
  Jannis: 'يانيس', Kilian: 'كيليان', Lennart: 'لينارت', Marvin: 'مارفين', Nils: 'نيلس',
  Oskar: 'أوسكار', Pascal: 'باسكال', Robin: 'روبن', Stefan: 'شتيفان', Tobias: 'توبياس', Vincent: 'فينسنت', Yannik: 'يانيك',
  Jack: 'جاك', Oliver: 'أوليفر', Harry: 'هاري', George: 'جورج', Charlie: 'تشارلي',
  Liam: 'ليام', Callum: 'كالوم', Sam: 'سام', Josh: 'جوش', Ben: 'بن', Alfie: 'ألفي', Ryan: 'رايان',
  Adam: 'آدم', Bradley: 'برادلي', Connor: 'كونور', Daniel: 'دانيال', Ethan: 'إيثان',
  Finley: 'فينلي', Gareth: 'غاريث', Harvey: 'هارفي', Isaac: 'إسحاق', Jamie: 'جيمي',
  Kieran: 'كيران', Lewis: 'لويس', Mason: 'ميسون', Nathan: 'ناثان', Owen: 'أوين',
  Patrick: 'باتريك', Reece: 'ريس', Scott: 'سكوت', Toby: 'توبي', Zac: 'زاك',
  Lucas: 'لوكاس', Gabriel: 'غابرييل', Matheus: 'ماثيوس', Rafael: 'رافائيل', Tiago: 'تياغو',
  Diogo: 'ديوغو', Bruno: 'برونو', Leo: 'ليو', Marco: 'ماركو', Andre: 'أندريه',
  Pedro: 'بيدرو', Nicolas: 'نيكولاس', Adriano: 'أدريانو', Bernardo: 'برناردو', Caio: 'كايو',
  Danilo: 'دانيلو', Felipe: 'فيليبي', Gustavo: 'غوستافو', Henrique: 'هنريكي', Igor: 'إيغور',
  'João': 'جواو', 'Kauã': 'كاوا', Leonardo: 'ليوناردو', Marcelo: 'مارسيلو', Nuno: 'نونو',
  'Otávio': 'أوتافيو', Paulo: 'باولو', Renato: 'ريناتو', Rodrigo: 'رودريغو', Samuel: 'صامويل',
  Thiago: 'تياغو', Vitor: 'فيتور', Wesley: 'ويسلي', Yuri: 'يوري', Zeca: 'زيكا',
  Enzo: 'إنزو', Breno: 'برينو', Murilo: 'موريلو', Ruan: 'روان'
};

const ARABIC_LAST: Record<string, string> = {
  'García': 'غارسيا', 'Martínez': 'مارتينيز', 'López': 'لوبيز', 'Sánchez': 'سانشيز', Ruiz: 'رويز',
  'Fernández': 'فرنانديز', Moreno: 'مورينو', Navarro: 'نافارو', 'Vázquez': 'فاسكيز', Alonso: 'ألونسو',
  Blanco: 'بلانكو', Castillo: 'كاستيو', Delgado: 'ديلغادو', 'Domínguez': 'دومينغيز', Esteban: 'إستيبان',
  Flores: 'فلوريس', 'Giménez': 'خيمينيز', Guerrero: 'غيريرو', Herrera: 'هيريرا', Iglesias: 'إغليسياس',
  'Jiménez': 'خيمينيث', Lozano: 'لوزانو', 'Marín': 'مارين', 'Méndez': 'مينديز', Molina: 'مولينا',
  'Muñoz': 'مونيوز', 'Núñez': 'نونييز', Ortega: 'أورتيغا', Prieto: 'برييتو', Reyes: 'رييس',
  Serrano: 'سيرانو', Vidal: 'فيدال',
  Weber: 'فيبر', Meyer: 'ماير', Wagner: 'فاغنر', Becker: 'بيكر', Schulz: 'شولتز',
  Hoffmann: 'هوفمان', 'Schäfer': 'شايفر', Koch: 'كوخ', Richter: 'ريختر', Klein: 'كلاين',
  Wolf: 'فولف', Bauer: 'باور', Braun: 'براون', Fischer: 'فيشر', Frank: 'فرانك',
  Friedrich: 'فريدريش', Hartmann: 'هارتمان', Herrmann: 'هيرمان', Huber: 'هوبر', Kaiser: 'كايزر',
  Keller: 'كيلر', 'König': 'كونيغ', Krause: 'كراوزه', 'Krüger': 'كروغر', Lange: 'لانغه',
  Lehmann: 'ليمان', Maier: 'ماير', Neumann: 'نويمان', Peters: 'بيترز', Schmid: 'شميد',
  Schubert: 'شوبرت', Vogel: 'فوغل',
  Smith: 'سميث', Taylor: 'تايلور', Brown: 'براون', Wilson: 'ويلسون', Evans: 'إيفانز',
  Thomas: 'توماس', Roberts: 'روبرتس', Walker: 'وكر', Wright: 'رايت', Robinson: 'روبنسون',
  Clark: 'كلارك', Allen: 'ألين', Bailey: 'بيلي', Barker: 'باركر', Bennett: 'بينيت',
  Carter: 'كارتر', Cooper: 'كوبر', Edwards: 'إدواردز', Foster: 'فوستر', Grant: 'غرانت',
  Green: 'غرين', Hall: 'هول', Harrison: 'هاريسون', Hughes: 'هيوز', Jackson: 'جاكسون',
  Johnson: 'جونسون', King: 'كينغ', Knight: 'نايت', Martin: 'مارتن', Mitchell: 'ميتشل',
  Morgan: 'مورغان', Parker: 'باركر',
  Santos: 'سانتوس', Costa: 'كوستا', Oliveira: 'أوليفيرا', Pereira: 'بيريرا', Almeida: 'ألميدا',
  Ferreira: 'فيريرا', Ribeiro: 'ريبيرو', Martins: 'مارتينز', Gomes: 'غوميز', Lopes: 'لوبيز',
  Sousa: 'سوزا', Andrade: 'أندرادي', 'Araújo': 'أراوخو', Barbosa: 'باربوسا', Batista: 'باتيستا',
  Borges: 'بورغيس', Campos: 'كامبوس', Cardoso: 'كاردوسو', Carvalho: 'كارفاليو', Castro: 'كاسترو',
  Correia: 'كوريا', Dias: 'دياز', Duarte: 'دوارتي', Esteves: 'إستيفيس', Fernandes: 'فرنانديز',
  Figueiredo: 'فيغيريدو', Fonseca: 'فونسيكا', Freitas: 'فريتاس', 'Gonçalves': 'غونسالفيس', Lima: 'ليما',
  Machado: 'ماشادو', Medeiros: 'ميديروس', Mendes: 'مينديز', Monteiro: 'مونتيرو', Moraes: 'مورايس',
  Moreira: 'موريرا', Moura: 'مورا', Nunes: 'نونيز', Pinheiro: 'بينهيرو', Teixeira: 'تيشيرا',
  Alves: 'ألفيش', Azevedo: 'أزيفيدو', Barros: 'باروس', Bezerra: 'بيزيرا', Brito: 'بريتو',
  Cabral: 'كابرال', Camargo: 'كامارغو', Coelho: 'كويلو', Cunha: 'كونيا', Farias: 'فارياس'
};

// Track generated full names globally across clubs so no two clubs share identical filler players
const GLOBAL_USED_NAMES = new Set<string>();
const GLOBAL_STAR_NAMES = new Set<string>();

function normalizeKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\./g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function makePlayer(
  id: string,
  name: string,
  nameAr: string,
  position: Position,
  overall: number,
  number: number,
  age: number,
  nationality: string,
  flag: string,
  traits?: string[],
  valueOverride?: number
): Player {
  const isGk = position === 'GK';
  const isDef = ['CB', 'LB', 'RB', 'DMF'].includes(position);
  const isAtt = ['CF', 'SS', 'LWF', 'RWF', 'AMF'].includes(position);

  const clamp = (n: number) => Math.max(30, Math.min(97, Math.round(n)));
  const pace = isGk ? clamp(48) : clamp(overall + (isAtt ? 4 : -2));
  const shooting = isGk ? clamp(24) : isDef ? clamp(overall - 14) : clamp(overall + (isAtt ? 3 : -4));
  const passing = isGk ? clamp(overall - 12) : clamp(overall + (isDef ? -4 : 2));
  const dribbling = isGk ? clamp(42) : isDef ? clamp(overall - 9) : clamp(overall + (isAtt ? 2 : -1));
  const defending = isGk ? clamp(overall - 20) : isDef ? clamp(overall + 4) : clamp(overall - 28);
  const physical = clamp(overall + (position === 'CB' || position === 'CF' ? 4 : -2));

  const youthPremium = age <= 21 && overall >= 76 ? Math.round((overall - 70) * 2.2) : 0;
  const computedValue = Math.max(
    1,
    Math.round((overall - 55) * (overall >= 82 ? 1.8 : overall >= 75 ? 0.9 : 0.4)) + youthPremium
  );
  const value = valueOverride ?? computedValue;
  const wage = Math.max(10, Math.round((overall - 50) * (overall >= 82 ? 5.5 : 2.2)));

  return {
    id,
    name,
    nameAr,
    number,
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
    stamina: 84 + (overall % 12),
    form: overall >= 80 ? 'excellent' : 'good',
    value,
    wage,
    goals: 0,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
    matchesPlayed: 0,
    morale: 88,
    traits,
    photoSeed: name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 10) || id
  };
}

export function createClubPlayer(
  id: string,
  star: SeedStar & { age: number; nationality: string; flag: string; number: number }
): Player {
  const starNorm = normalizeKey(star.name);
  GLOBAL_USED_NAMES.add(starNorm);
  GLOBAL_STAR_NAMES.add(starNorm);
  return makePlayer(
    id,
    star.name,
    star.nameAr,
    star.position,
    star.overall,
    star.number,
    star.age,
    star.nationality,
    star.flag,
    star.traits,
    star.value
  );
}

const DEFAULT_XI_SLOTS: { position: Position; number: number }[] = [
  { position: 'GK', number: 1 },
  { position: 'RB', number: 2 },
  { position: 'CB', number: 4 },
  { position: 'CB', number: 5 },
  { position: 'LB', number: 3 },
  { position: 'DMF', number: 6 },
  { position: 'CMF', number: 8 },
  { position: 'AMF', number: 10 },
  { position: 'RWF', number: 7 },
  { position: 'LWF', number: 11 },
  { position: 'CF', number: 9 }
];

const RESERVE_BENCH_SLOTS: { position: Position; number: number }[] = [
  { position: 'GK', number: 13 },
  { position: 'CB', number: 15 },
  { position: 'LB', number: 16 },
  { position: 'CMF', number: 14 },
  { position: 'RWF', number: 17 },
  { position: 'CF', number: 19 }
];

function pickUniqueFillerName(
  pool: { first: string[]; last: string[] },
  hash: number,
  seedStep: number
): { name: string; nameAr: string } {
  const totalCombos = pool.first.length * pool.last.length;
  for (let attempt = 0; attempt < totalCombos; attempt++) {
    const fIdx = (hash + seedStep * 3 + attempt) % pool.first.length;
    const lIdx = (hash + seedStep * 7 + Math.floor(attempt / pool.first.length) + attempt * 5) % pool.last.length;
    const f = pool.first[fIdx];
    const l = pool.last[lIdx];
    const fullName = `${f} ${l}`;
    const norm = normalizeKey(fullName);
    const shortNorm = normalizeKey(`${f[0]}. ${l}`);
    if (!GLOBAL_USED_NAMES.has(norm) && !GLOBAL_STAR_NAMES.has(norm) && !GLOBAL_STAR_NAMES.has(shortNorm)) {
      GLOBAL_USED_NAMES.add(norm);
      return {
        name: fullName,
        nameAr: `${ARABIC_FIRST[f] || f} ${ARABIC_LAST[l] || l}`
      };
    }
  }
  const f = pool.first[(hash + seedStep) % pool.first.length];
  const l = pool.last[(hash + seedStep * 3) % pool.last.length];
  let suffix = 2;
  let candidate = `${f} ${l} ${suffix}`;
  while (GLOBAL_USED_NAMES.has(normalizeKey(candidate))) {
    suffix++;
    candidate = `${f} ${l} ${suffix}`;
  }
  GLOBAL_USED_NAMES.add(normalizeKey(candidate));
  return {
    name: candidate,
    nameAr: `${ARABIC_FIRST[f] || f} ${ARABIC_LAST[l] || l}`
  };
}

export function buildClubSquad(
  teamPrefix: string,
  baseRating: number,
  region: 'spain' | 'germany' | 'england' | 'world',
  stars: SeedStar[]
): Player[] {
  const pool = GENERIC_NAMES[region] || GENERIC_NAMES.world;
  const players: Player[] = [];
  const usedSlots = new Set<number>();

  // 1. Place seed stars into matching slots first & reserve their names
  stars.forEach((star, idx) => {
    const slotIdx = DEFAULT_XI_SLOTS.findIndex((s, si) => !usedSlots.has(si) && s.position === star.position);
    const num = star.number ?? (slotIdx !== -1 ? DEFAULT_XI_SLOTS[slotIdx].number : 12 + idx);
    if (slotIdx !== -1) usedSlots.add(slotIdx);

    const starNorm = normalizeKey(star.name);
    GLOBAL_USED_NAMES.add(starNorm);
    GLOBAL_STAR_NAMES.add(starNorm);

    players.push(
      makePlayer(
        `${teamPrefix}_star_${idx + 1}`,
        star.name,
        star.nameAr,
        star.position,
        star.overall,
        num,
        star.age ?? (23 + (idx % 7)),
        star.nationality ?? pool.nat,
        star.flag ?? pool.flag,
        star.traits,
        star.value
      )
    );
  });

  // 2. Fill remaining starting XI slots up to 11 players deterministically
  let hash = 0;
  for (let i = 0; i < teamPrefix.length; i++) {
    hash = (hash * 31 + teamPrefix.charCodeAt(i)) % 10000;
  }

  DEFAULT_XI_SLOTS.forEach((slot, si) => {
    if (usedSlots.has(si)) return;
    const { name, nameAr } = pickUniqueFillerName(pool, hash, si + 1);
    const ovr = Math.max(62, Math.min(84, baseRating - 2 + ((si + hash) % 4)));

    players.push(
      makePlayer(
        `${teamPrefix}_sq_${si + 1}`,
        name,
        nameAr,
        slot.position,
        ovr,
        slot.number,
        21 + ((si + hash) % 9),
        pool.nat,
        pool.flag
      )
    );
  });

  // 3. Ensure realistic bench & reserve depth (at least 17 total players per club)
  const usedNumbers = new Set(players.map(p => p.number));
  for (let ri = 0; ri < RESERVE_BENCH_SLOTS.length && players.length < 17; ri++) {
    const rSlot = RESERVE_BENCH_SLOTS[ri];
    const { name, nameAr } = pickUniqueFillerName(pool, hash, ri + 13);
    const isYoungProspect = ri >= 3;
    const ovr = Math.max(
      60,
      Math.min(81, baseRating - (isYoungProspect ? 6 : 4) + ((ri + hash) % 3))
    );
    let jersey = rSlot.number;
    while (usedNumbers.has(jersey)) jersey++;
    usedNumbers.add(jersey);

    players.push(
      makePlayer(
        `${teamPrefix}_sq_res_${ri + 1}`,
        name,
        nameAr,
        rSlot.position,
        ovr,
        jersey,
        isYoungProspect ? 18 + ((ri + hash) % 4) : 24 + ((ri + hash) % 7),
        pool.nat,
        pool.flag
      )
    );
  }

  // Order starting XI to match canonical tactical pitch slots, keeping reserves on bench
  return alignPlayersToFormation(players, '4-3-3');
}
