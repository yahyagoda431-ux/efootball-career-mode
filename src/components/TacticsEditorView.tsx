import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  RotateCcw,
  Sparkles,
  X
} from 'lucide-react';
import {
  Formation,
  Mentality,
  PlayStyle,
  Player,
  Position,
  Tactics
} from '../types/game';
import { FORMATION_SLOTS, getFormationDefaultCoords } from '../utils/formationSlots';
import { soundService } from '../services/sound';

interface Props {
  tactics: Tactics;
  starting11: Player[];
  onUpdateTactics: (next: Tactics) => void;
  language: 'ar' | 'en';
}

interface TacticalPresetDef {
  id: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  formation: Formation;
  playStyle: PlayStyle;
  mentality: Mentality;
  pressingHigh: boolean;
  tempo: 'slow' | 'standard' | 'fast';
}

const TACTICAL_PRESETS: TacticalPresetDef[] = [
  {
    id: 'gegenpress',
    nameEn: 'GEGENPRESS',
    nameAr: 'الضغط العكسي',
    descEn: 'Aggressive high press immediately after losing possession with rapid vertical breaks.',
    descAr: 'ضغط عالٍ شرس لاستعادة الكرة فوراً والانطلاق بهجمات عمودية سريعة.',
    formation: '4-3-3',
    playStyle: 'quick_counter',
    mentality: 'attacking',
    pressingHigh: true,
    tempo: 'fast'
  },
  {
    id: 'tiki_taka',
    nameEn: 'TIKI-TAKA',
    nameAr: 'تيكي تاكا',
    descEn: 'Short-passing triangles, patient build-up, and midfield control over tempo.',
    descAr: 'تمريرات قصيرة متقنة وسيطرة كاملة على وسط الملعب وإيقاع اللعب.',
    formation: '4-2-3-1',
    playStyle: 'possession',
    mentality: 'balanced',
    pressingHigh: true,
    tempo: 'standard'
  },
  {
    id: 'counter',
    nameEn: 'COUNTER ATTACK',
    nameAr: 'المرتدات السريعة',
    descEn: 'Compact mid-to-low block springing fast direct transitions into space behind defenders.',
    descAr: 'تنظيم دفاعي محكم مع انطلاقات خاطفة نحو المساحات خلف المدافعين.',
    formation: '5-3-2',
    playStyle: 'quick_counter',
    mentality: 'balanced',
    pressingHigh: false,
    tempo: 'fast'
  },
  {
    id: 'wing_play',
    nameEn: 'WING PLAY',
    nameAr: 'اللعب على الأطراف',
    descEn: 'Stretch the pitch with overlapping fullbacks and wide midfielders feeding the box.',
    descAr: 'توسيع عرض الملعب بالأظهرة والأجنحة لإرسال العرضيات الحاسمة داخل المنطقة.',
    formation: '4-4-2',
    playStyle: 'out_wide',
    mentality: 'attacking',
    pressingHigh: false,
    tempo: 'standard'
  },
  {
    id: 'park_bus',
    nameEn: 'LOW BLOCK',
    nameAr: 'الدفاع المتكتل',
    descEn: 'Disciplined back five protecting central lanes with direct long balls to target forwards.',
    descAr: 'تكتل دفاعي بخمسة لاعبين لإغلاق العمق والاعتماد على الكرات الطويلة.',
    formation: '5-3-2',
    playStyle: 'long_ball',
    mentality: 'defensive',
    pressingHigh: false,
    tempo: 'slow'
  }
];

const FORMATIONS: Formation[] = ['5-3-2', '4-3-3', '4-2-3-1', '3-5-2', '4-4-2'];
const PLAY_STYLES: PlayStyle[] = ['quick_counter', 'possession', 'out_wide', 'long_ball'];
const MENTALITIES: Mentality[] = ['defensive', 'balanced', 'attacking', 'ultra_attacking'];
const TEMPOS: Array<'slow' | 'standard' | 'fast'> = ['slow', 'standard', 'fast'];

function getPlayStyleLabel(ps: PlayStyle, language: 'ar' | 'en'): string {
  const map: Record<PlayStyle, { ar: string; en: string }> = {
    quick_counter: { ar: 'المرتدات', en: 'COUNTER' },
    possession: { ar: 'تمرير قصير', en: 'SHORT PASSING' },
    out_wide: { ar: 'الأطراف', en: 'WING PLAY' },
    long_ball: { ar: 'كرات طويلة', en: 'LONG BALL' }
  };
  return language === 'ar' ? map[ps].ar : map[ps].en;
}

function getApproachLabel(m: Mentality, language: 'ar' | 'en'): string {
  const map: Record<Mentality, { ar: string; en: string }> = {
    defensive: { ar: 'دفاعي عميق', en: 'DEEP' },
    balanced: { ar: 'متوازن', en: 'BALANCED' },
    attacking: { ar: 'متقدم', en: 'HIGH' },
    ultra_attacking: { ar: 'هجومي شرس', en: 'AGGRESSIVE' }
  };
  return language === 'ar' ? map[m].ar : map[m].en;
}

function getTempoLabel(t: 'slow' | 'standard' | 'fast', language: 'ar' | 'en'): string {
  const map: Record<'slow' | 'standard' | 'fast', { ar: string; en: string }> = {
    slow: { ar: 'بطيء', en: 'SLOW' },
    standard: { ar: 'قياسي', en: 'STANDARD' },
    fast: { ar: 'سريع', en: 'FAST' }
  };
  return language === 'ar' ? map[t].ar : map[t].en;
}

function getRoleTitle(pos: Position, playStyle: PlayStyle, language: 'ar' | 'en'): string {
  const map: Record<Position, { ar: string; en: string }> = {
    GK: { ar: 'حارس مرمى', en: 'Goalkeeper' },
    CB: { ar: 'قلب دفاع', en: 'Defender' },
    LB: { ar: 'ظهير مهاجم', en: 'Attacking Wingback' },
    RB: { ar: 'ظهير مهاجم', en: 'Attacking Wingback' },
    DMF: { ar: 'محور ارتكاز', en: 'Holding' },
    CMF: {
      ar: playStyle === 'possession' ? 'صانع عميق' : 'محور شامل',
      en: playStyle === 'possession' ? 'Playmaker' : 'Box-to-Box'
    },
    AMF: {
      ar: playStyle === 'quick_counter' ? 'مهاجم متأخر' : 'صانع ألعاب',
      en: playStyle === 'quick_counter' ? 'Shadow Striker' : 'Playmaker'
    },
    LMF: { ar: 'جناح مساند', en: 'Wide Midfielder' },
    RMF: { ar: 'جناح مساند', en: 'Wide Midfielder' },
    LWF: { ar: 'جناح هجومي', en: 'Inside Forward' },
    RWF: { ar: 'جناح هجومي', en: 'Inside Forward' },
    SS: { ar: 'مهاجم ثانٍ', en: 'Advanced Forward' },
    CF: { ar: 'قناص', en: 'Poacher' }
  };
  return language === 'ar' ? map[pos]?.ar || pos : map[pos]?.en || pos;
}

function getRoleDuty(pos: Position, mentality: Mentality, language: 'ar' | 'en'): string {
  let duty: 'Attack' | 'Support' | 'Defend' = 'Support';
  if (pos === 'GK' || pos === 'CB' || pos === 'DMF') {
    duty = 'Defend';
  } else if (pos === 'CF' || pos === 'SS' || pos === 'LWF' || pos === 'RWF') {
    duty = 'Attack';
  } else if (pos === 'AMF') {
    duty = mentality === 'defensive' ? 'Support' : 'Attack';
  } else if (pos === 'LB' || pos === 'RB') {
    duty = mentality === 'attacking' || mentality === 'ultra_attacking' ? 'Support' : 'Defend';
  } else if (pos === 'CMF') {
    duty = mentality === 'attacking' || mentality === 'ultra_attacking' ? 'Attack' : 'Support';
  }

  if (language === 'ar') {
    if (duty === 'Attack') return 'هجوم';
    if (duty === 'Defend') return 'دفاع';
    return 'مساندة';
  }
  return duty;
}

function getDisplaySlotCode(pos: Position, formation: Formation): string {
  if (pos === 'CF') return 'ST';
  if (pos === 'AMF') return 'CAM';
  if (pos === 'CMF') return 'CM';
  if (pos === 'DMF') return 'CDM';
  if (pos === 'LWF') return 'LW';
  if (pos === 'RWF') return 'RW';
  if (pos === 'LMF') return 'LM';
  if (pos === 'RMF') return 'RM';
  if (pos === 'SS' && (formation === '5-3-2' || formation === '4-4-2' || formation === '3-5-2')) return 'ST';
  return pos;
}

function getShortPlayerName(player: Player, language: 'ar' | 'en'): string {
  const full = (language === 'ar' ? player.nameAr : player.name).trim();
  const parts = full.split(/\s+/);
  if (parts.length <= 1) return full;
  if (parts.length === 2 && full.length <= 13) return full;
  return parts[parts.length - 1];
}

function computeRadarStats(tactics: Tactics, starting11: Player[]): {
  ATK: number;
  DEF: number;
  WID: number;
  END: number;
  LEN: number;
  BLD: number;
} {
  const xiCount = Math.max(1, starting11.length);
  const avgAtk = starting11.reduce((s, p) => s + (p.shooting + p.pace) / 2, 0) / xiCount;
  const avgDef = starting11.reduce((s, p) => s + (p.defending + p.physical) / 2, 0) / xiCount;
  const avgBld = starting11.reduce((s, p) => s + (p.passing + p.dribbling) / 2, 0) / xiCount;
  const avgEnd = starting11.reduce((s, p) => s + (p.stamina ?? 82), 0) / xiCount;

  const formMods: Record<Formation, { atk: number; def: number; wid: number; len: number; bld: number }> = {
    '4-3-3': { atk: 12, def: -4, wid: 14, len: 6, bld: 8 },
    '4-2-3-1': { atk: 6, def: 4, wid: 8, len: 4, bld: 14 },
    '3-5-2': { atk: 10, def: 2, wid: 10, len: 8, bld: 10 },
    '4-4-2': { atk: 8, def: 4, wid: 12, len: 2, bld: 4 },
    '5-3-2': { atk: -2, def: 16, wid: 4, len: -4, bld: 2 }
  };

  const styleMods: Record<PlayStyle, { atk: number; def: number; wid: number; end: number; len: number; bld: number }> = {
    possession: { atk: 2, def: 4, wid: 4, end: -4, len: -8, bld: 16 },
    quick_counter: { atk: 14, def: 2, wid: -4, end: 10, len: 16, bld: -4 },
    out_wide: { atk: 8, def: 0, wid: 18, end: 6, len: 6, bld: 4 },
    long_ball: { atk: 6, def: 8, wid: -6, end: -2, len: 18, bld: -10 }
  };

  const mentMods: Record<Mentality, { atk: number; def: number; end: number; len: number }> = {
    defensive: { atk: -12, def: 16, end: -6, len: -10 },
    balanced: { atk: 0, def: 4, end: 0, len: 2 },
    attacking: { atk: 12, def: -8, end: 8, len: 8 },
    ultra_attacking: { atk: 20, def: -16, end: 14, len: 14 }
  };

  const f = formMods[tactics.formation];
  const s = styleMods[tactics.playStyle];
  const m = mentMods[tactics.mentality];
  const pressMod = tactics.pressingHigh ? { def: 6, end: 14, len: -4 } : { def: 0, end: -4, len: 4 };
  const tempoMod = tactics.tempo === 'fast' ? { atk: 6, end: 8, len: 10, bld: -4 } : tactics.tempo === 'slow' ? { atk: -4, end: -8, len: -8, bld: 10 } : { atk: 2, end: 0, len: 2, bld: 4 };

  const clamp = (v: number) => Math.max(24, Math.min(96, Math.round(v)));

  return {
    ATK: clamp(avgAtk * 0.72 + f.atk + s.atk + m.atk + tempoMod.atk),
    DEF: clamp(avgDef * 0.74 + f.def + s.def + m.def + pressMod.def),
    WID: clamp(56 + f.wid + s.wid),
    END: clamp(avgEnd * 0.65 + s.end + m.end + pressMod.end + tempoMod.end),
    LEN: clamp(54 + f.len + s.len + m.len + pressMod.len + tempoMod.len),
    BLD: clamp(avgBld * 0.72 + f.bld + s.bld + tempoMod.bld)
  };
}

function computeProsAndCons(
  tactics: Tactics,
  language: 'ar' | 'en'
): { pros: string[]; cons: string[] } {
  const pros: string[] = [];
  const cons: string[] = [];

  if (tactics.formation === '5-3-2' || tactics.formation === '4-2-3-1') {
    pros.push(language === 'ar' ? 'توزيع متوازن للاعبين في الملعب' : 'Well Distributed Team');
  } else if (tactics.formation === '4-3-3') {
    pros.push(language === 'ar' ? 'ثلاثي هجومي ضاغط على الأطراف' : 'Dangerous Wide Front Three');
  } else {
    pros.push(language === 'ar' ? 'ترابط مثالي بين الوسط والهجوم' : 'Balanced Midfield Link-Up');
  }

  if (tactics.pressingHigh || tactics.mentality === 'attacking' || tactics.mentality === 'ultra_attacking') {
    pros.push(language === 'ar' ? 'استخلاص سريع للكرة في ملعب الخصم' : 'Win the Ball Back Quickly');
  } else {
    pros.push(language === 'ar' ? 'صلابة دفاعية وإغلاق العمق' : 'Compact Defensive Shape');
  }

  if (tactics.playStyle === 'quick_counter' || tactics.tempo === 'fast') {
    pros.push(language === 'ar' ? 'كرة قدم مباشرة وسريعة نحو المرمى' : 'Fast and Direct Football');
  } else if (tactics.playStyle === 'possession') {
    pros.push(language === 'ar' ? 'استحواذ عالٍ وتدرج آمن بالكرة' : 'Composed Possession Control');
  } else if (tactics.playStyle === 'out_wide') {
    pros.push(language === 'ar' ? 'تفوق عددي مستمر على الأطراف' : 'Consistent Wide Overloads');
  } else {
    pros.push(language === 'ar' ? 'كرات طولية تتجاوز خطوط الضغط' : 'Bypass Press with Direct Passes');
  }

  // Cons / trade-offs
  if (tactics.playStyle === 'quick_counter' || tactics.playStyle === 'long_ball') {
    cons.push(language === 'ar' ? 'بناء هجمة مباشر أقل تنوعاً' : 'Unimaginative Build-Up Play');
  } else if (tactics.playStyle === 'possession') {
    cons.push(language === 'ar' ? 'بطء نسبي عند التحول السريع' : 'Slower Transition Speed');
  } else {
    cons.push(language === 'ar' ? 'اعتماد كبير على مجهود الأظهرة' : 'Relies Heavily on Wingbacks');
  }

  if (tactics.formation === '5-3-2' || tactics.formation === '3-5-2') {
    cons.push(language === 'ar' ? 'عمق ضيق نسبياً في الثلث الهجومي' : 'Approach Too Narrow');
  } else if (tactics.mentality === 'ultra_attacking' || tactics.mentality === 'attacking') {
    cons.push(language === 'ar' ? 'مساحات خلف خط الدفاع عند المرتدات' : 'Space Left Behind High Line');
  } else {
    cons.push(language === 'ar' ? 'كثافة هجومية أقل داخل الصندوق' : 'Fewer Numbers Inside the Box');
  }

  if (tactics.pressingHigh || tactics.tempo === 'fast') {
    cons.push(language === 'ar' ? 'يتطلب لياقة بدنية عالية طوال اللقاء' : 'Requires Good Stamina');
  } else {
    cons.push(language === 'ar' ? 'ضغط متأخر قد يمنح الخصم وقتاً للتمرير' : 'Allows Opponent Time on Ball');
  }

  return { pros, cons };
}

export const TacticsEditorView: React.FC<Props> = ({
  tactics,
  starting11,
  onUpdateTactics,
  language
}) => {
  const [innerTab, setInnerTab] = useState<'team_tactics' | 'player_roles'>('team_tactics');
  const [pitchView, setPitchView] = useState<'without_ball' | 'with_ball'>('without_ball');
  const [baselineTactics, setBaselineTactics] = useState<Tactics>(tactics);
  const [showAllPresets, setShowAllPresets] = useState<boolean>(false);
  const [savedToast, setSavedToast] = useState<boolean>(false);
  const [editingPlayer, setEditingPlayer] = useState<{ player: Player; index: number } | null>(null);

  useEffect(() => {
    setBaselineTactics(prev => ({
      ...prev,
      customPitchPositions: tactics.customPitchPositions,
      customPlayerRoles: tactics.customPlayerRoles
    }));
  }, [tactics.customPitchPositions, tactics.customPlayerRoles]);

  const activePreset = useMemo(() => {
    return TACTICAL_PRESETS.find(
      p =>
        p.formation === tactics.formation &&
        p.playStyle === tactics.playStyle &&
        p.mentality === tactics.mentality &&
        p.pressingHigh === tactics.pressingHigh &&
        p.tempo === tactics.tempo
    );
  }, [tactics]);

  const radar = useMemo(() => computeRadarStats(tactics, starting11), [tactics, starting11]);
  const { pros, cons } = useMemo(() => computeProsAndCons(tactics, language), [tactics, language]);

  const formationCode = tactics.formation.replace(/-/g, '');
  const presetDisplayTitle = activePreset
    ? language === 'ar'
      ? activePreset.nameAr
      : activePreset.nameEn
    : language === 'ar'
    ? 'مخصص'
    : 'CUSTOM';

  const presetDisplayDesc = activePreset
    ? language === 'ar'
      ? activePreset.descAr
      : activePreset.descEn
    : language === 'ar'
    ? 'تكتيكات قمت بتخصيصها وفق أسلوب فريقك.'
    : 'Tactics that you have customised.';

  const applyPreset = (preset: TacticalPresetDef) => {
    soundService.playClick();
    onUpdateTactics({
      ...tactics,
      formation: preset.formation,
      playStyle: preset.playStyle,
      mentality: preset.mentality,
      pressingHigh: preset.pressingHigh,
      tempo: preset.tempo,
      isFreeFormMode: false,
      customPitchPositions: undefined
    });
  };

  const cyclePreset = (dir: -1 | 1) => {
    const currentIdx = activePreset
      ? TACTICAL_PRESETS.findIndex(p => p.id === activePreset.id)
      : -1;
    const nextIdx =
      currentIdx === -1
        ? dir > 0
          ? 0
          : TACTICAL_PRESETS.length - 1
        : (currentIdx + dir + TACTICAL_PRESETS.length) % TACTICAL_PRESETS.length;
    applyPreset(TACTICAL_PRESETS[nextIdx]);
  };

  const cycleFormation = (dir: -1 | 1) => {
    soundService.playClick();
    const idx = FORMATIONS.indexOf(tactics.formation);
    const next = FORMATIONS[(idx + dir + FORMATIONS.length) % FORMATIONS.length];
    onUpdateTactics({
      ...tactics,
      formation: next,
      isFreeFormMode: false,
      customPitchPositions: undefined
    });
  };

  const cyclePlayStyle = (dir: -1 | 1) => {
    soundService.playClick();
    const idx = PLAY_STYLES.indexOf(tactics.playStyle);
    const next = PLAY_STYLES[(idx + dir + PLAY_STYLES.length) % PLAY_STYLES.length];
    onUpdateTactics({ ...tactics, playStyle: next });
  };

  const cycleMentality = (dir: -1 | 1) => {
    soundService.playClick();
    const idx = MENTALITIES.indexOf(tactics.mentality);
    const next = MENTALITIES[(idx + dir + MENTALITIES.length) % MENTALITIES.length];
    onUpdateTactics({ ...tactics, mentality: next });
  };

  const cycleTempo = (dir: -1 | 1) => {
    soundService.playClick();
    const idx = TEMPOS.indexOf(tactics.tempo);
    const next = TEMPOS[(idx + dir + TEMPOS.length) % TEMPOS.length];
    onUpdateTactics({ ...tactics, tempo: next });
  };

  const handleSaveChanges = () => {
    soundService.playSuccess();
    setBaselineTactics(tactics);
    onUpdateTactics(tactics);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  const handleDiscardChanges = () => {
    soundService.playClick();
    onUpdateTactics(baselineTactics);
  };

  // Build 6-axis Hexagon Radar SVG geometry
  const radarAxes: Array<{ key: keyof typeof radar; label: string }> = [
    { key: 'ATK', label: 'ATK' },
    { key: 'DEF', label: 'DEF' },
    { key: 'WID', label: 'WID' },
    { key: 'END', label: 'END' },
    { key: 'LEN', label: 'LEN' },
    { key: 'BLD', label: 'BLD' }
  ];

  const cx = 100;
  const cy = 92;
  const maxR = 54;

  const getHexPoint = (axisIdx: number, ratio: number) => {
    const angle = -Math.PI / 2 + (axisIdx * Math.PI * 2) / 6;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio
    };
  };

  const dataPolygonPoints = radarAxes
    .map((ax, i) => {
      const pt = getHexPoint(i, radar[ax.key] / 100);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  const defaultCoords = getFormationDefaultCoords(tactics.formation);
  const slots = FORMATION_SLOTS[tactics.formation] || FORMATION_SLOTS['4-3-3'];

  return (
    <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#131920]/95 via-[#0f161e]/95 to-[#0b1118]/98 p-4 md:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.7)] space-y-5">
      {/* FC 26 Top Sub-Header Bar: Edit Tactic | Team Tactics | Player Roles */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-white fill-current">
                <path d="M4 5h10l-2.5 3.5H7.2l-1 1.5h4.6L9.2 12.8H5.8L4 19H1.8L4 5zm11.2 0H22l-2.2 3.2h-4.4L14.1 10h3.9l-2 2.8h-3.7l-1.9 6.2H8.2l3.8-14h3.2z" />
              </svg>
            </div>
            <span className="text-lg md:text-xl font-black text-white tracking-wide font-['Chakra_Petch',sans-serif]">
              {language === 'ar' ? 'تعديل التكتيك' : 'Edit Tactic'}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-white/[0.04] border border-white/10 rounded-xl p-1">
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setInnerTab('team_tactics');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                innerTab === 'team_tactics'
                  ? 'bg-white text-black shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {language === 'ar' ? 'تكتيكات الفريق' : 'Team Tactics'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setInnerTab('player_roles');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                innerTab === 'player_roles'
                  ? 'bg-white text-black shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {language === 'ar' ? 'أدوار اللاعبين' : 'Player Roles'}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDiscardChanges}
          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{language === 'ar' ? 'تراجع عن التغييرات' : 'Discard Changes'}</span>
        </button>
      </div>

      {/* Main 2-Column FC 26 Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (~35%): Tactic Code, Tactical Preset Card, Settings Rows, Save CTA */}
        <div className="lg:col-span-4 space-y-4">
          {innerTab === 'team_tactics' ? (
            <>
              {/* Formation Code + Active Indicator */}
              <div>
                <div className="text-3xl font-black text-white font-['Chakra_Petch',sans-serif] tracking-wider tabular-nums leading-none">
                  {formationCode}
                </div>
                <div className="flex items-center gap-2.5 mt-1.5 text-xs">
                  <span className="font-mono text-slate-400">
                    FC27-{tactics.formation}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#30d158] font-bold">
                    <span className="w-2 h-2 rounded-full bg-[#30d158] shadow-[0_0_8px_#30d158]" />
                    {language === 'ar' ? 'نشط' : 'Active'}
                  </span>
                </div>
              </div>

              {/* Tactical Preset Bordered Card (matching FC 26 cyan/teal framed card) */}
              <div className="rounded-xl border border-[#2dd4bf]/75 bg-gradient-to-b from-[#11202b]/85 to-[#0b131c]/95 p-4 shadow-[0_0_24px_rgba(45,212,191,0.12)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-black text-white">
                    {language === 'ar' ? 'النمط التكتيكي' : 'Tactical Preset'}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => cyclePreset(-1)}
                      className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                      aria-label="Previous Preset"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-[11px] font-black tracking-wider text-white uppercase min-w-[84px] text-center whitespace-nowrap">
                      {presetDisplayTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => cyclePreset(1)}
                      className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                      aria-label="Next Preset"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-slate-300 leading-relaxed min-h-[32px]">
                  {presetDisplayDesc}
                </p>

                {/* Sliders + Pencil FC Vector Graphic */}
                <div className="py-3 flex items-center justify-center">
                  <svg viewBox="0 0 96 64" className="w-20 h-14 text-white">
                    <line x1="12" y1="20" x2="84" y2="20" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                    <circle cx="52" cy="20" r="8" fill="#0d1620" stroke="currentColor" strokeWidth="4" />
                    <line x1="12" y1="44" x2="46" y2="44" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                    <circle cx="32" cy="44" r="8" fill="#0d1620" stroke="currentColor" strokeWidth="4" />
                    <path
                      d="M52 52 L78 26 L84 32 L58 58 L49 60 Z"
                      fill="currentColor"
                    />
                  </svg>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setShowAllPresets(true);
                  }}
                  className="w-full py-2 rounded-lg bg-white/[0.06] hover:bg-white/12 border border-white/10 text-xs font-bold text-slate-200 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Layers className="w-3.5 h-3.5 text-[#2dd4bf]" />
                  <span>{language === 'ar' ? 'عرض جميع الأنماط' : 'View all Presets'}</span>
                </button>
              </div>

              {/* Hairline-Divided Settings Rows (Formation, Build-Up Style, Defensive Approach, Tempo/Press) */}
              <div className="divide-y divide-white/15 border-y border-white/15">
                {/* Row 1: Formation */}
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-300">
                    {language === 'ar' ? 'التشكيلة' : 'Formation'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => cycleFormation(-1)}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                      aria-label="Previous Formation"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-black font-mono text-white min-w-[66px] text-center tabular-nums">
                      {tactics.formation}
                    </span>
                    <button
                      type="button"
                      onClick={() => cycleFormation(1)}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                      aria-label="Next Formation"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Row 2: Build-Up Style */}
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-300">
                    {language === 'ar' ? 'أسلوب البناء' : 'Build-Up Style'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => cyclePlayStyle(-1)}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                      aria-label="Previous Build-Up Style"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-black text-white min-w-[106px] text-center whitespace-nowrap">
                      {getPlayStyleLabel(tactics.playStyle, language)}
                    </span>
                    <button
                      type="button"
                      onClick={() => cyclePlayStyle(1)}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                      aria-label="Next Build-Up Style"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Row 3: Defensive Approach */}
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-300">
                    {language === 'ar' ? 'النهج الدفاعي' : 'Defensive Approach'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => cycleMentality(-1)}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                      aria-label="Previous Defensive Approach"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-black text-white min-w-[96px] text-center whitespace-nowrap">
                      {getApproachLabel(tactics.mentality, language)}
                    </span>
                    <button
                      type="button"
                      onClick={() => cycleMentality(1)}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                      aria-label="Next Defensive Approach"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Row 4: Build-Up Tempo */}
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-300">
                    {language === 'ar' ? 'إيقاع اللعب' : 'Tempo'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => cycleTempo(-1)}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                      aria-label="Previous Tempo"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-black text-white min-w-[80px] text-center whitespace-nowrap">
                      {getTempoLabel(tactics.tempo, language)}
                    </span>
                    <button
                      type="button"
                      onClick={() => cycleTempo(1)}
                      className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                      aria-label="Next Tempo"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Row 5: High Pressing Toggle */}
                <div className="py-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-300">
                    {language === 'ar' ? 'الضغط العالي' : 'High Pressing'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      onUpdateTactics({ ...tactics, pressingHigh: !tactics.pressingHigh });
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-black border whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                      tactics.pressingHigh
                        ? 'bg-[#30d158]/20 border-[#30d158] text-[#30d158]'
                        : 'bg-white/5 border-white/15 text-slate-400 hover:text-white'
                    }`}
                  >
                    {tactics.pressingHigh
                      ? language === 'ar'
                        ? 'مفعّل · ON'
                        : 'ON'
                      : language === 'ar'
                      ? 'متوقف · OFF'
                      : 'OFF'}
                  </button>
                </div>
              </div>

              {/* Save Changes Glowing Capsule Button (matching FC 26 screenshot) */}
              <div className="pt-2 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveChanges}
                  className="relative group px-8 py-3 rounded-full bg-gradient-to-r from-[#5eead4] via-[#93c5fd] to-[#c4b5fd] text-[#08101c] font-black text-xs sm:text-sm shadow-[0_0_28px_rgba(94,234,212,0.45),0_0_45px_rgba(139,92,246,0.3)] hover:scale-[1.03] active:scale-95 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>
                    {savedToast
                      ? language === 'ar'
                        ? 'تم حفظ التكتيك!'
                        : 'Changes Saved!'
                      : language === 'ar'
                      ? 'حفظ التغييرات'
                      : 'Save Changes'}
                  </span>
                </button>
              </div>
            </>
          ) : (
            /* PLAYER ROLES LEFT PANEL */
            <div className="space-y-3">
              <div>
                <h3 className="text-base font-black text-white">
                  {language === 'ar' ? 'أدوار اللاعبين الأساسيين' : 'Starting XI Player Roles'}
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">
                  {language === 'ar'
                    ? 'اضغط على أي لاعب هنا أو داخل الملعب لتعديل مركزه ودوره التكتيكي.'
                    : 'Tap any player here or on the pitch to customize their tactical role.'}
                </p>
              </div>

              <div className="space-y-1.5 max-h-[430px] overflow-y-auto pe-1">
                {starting11.map((player, idx) => {
                  const slot = slots[idx];
                  const effectiveRole = tactics.customPlayerRoles?.[player.id] || player.position;
                  const exactMatch = slot && effectiveRole === slot.role;
                  const compatMatch = slot && slot.fallbacks.includes(effectiveRole);
                  return (
                    <button
                      key={player.id}
                      type="button"
                      onClick={() => {
                        soundService.playClick();
                        setEditingPlayer({ player, index: idx });
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 hover:border-[#2dd4bf]/60 flex items-center justify-between gap-2 text-start transition-all cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {language === 'ar' ? player.nameAr : player.name}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                          <span>{getRoleTitle(effectiveRole, tactics.playStyle, language)}</span>
                          {exactMatch && <span className="text-[#30d158] font-black">++</span>}
                          {!exactMatch && compatMatch && <span className="text-[#30d158] font-black">+</span>}
                          <span>·</span>
                          <span>{getRoleDuty(effectiveRole, tactics.mentality, language)}</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-black/50 border border-white/15 text-[10px] font-mono font-black text-white shrink-0">
                        {getDisplaySlotCode(effectiveRole, tactics.formation)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (~65%): Switch View Pitch + Dark Role Cards + Pros/Cons + 6-Axis Radar */}
        <div className="lg:col-span-8 space-y-4">
          {/* Pitch Top Header: Without Ball / With Ball + Switch View */}
          <div className="flex flex-col items-center justify-center gap-1.5">
            <h2 className="text-base sm:text-lg font-black text-white tracking-wide">
              {pitchView === 'without_ball'
                ? language === 'ar'
                  ? 'بدون كرة'
                  : 'Without Ball'
                : language === 'ar'
                ? 'مع الكرة'
                : 'With Ball'}
            </h2>
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setPitchView(v => (v === 'without_ball' ? 'with_ball' : 'without_ball'));
              }}
              className="px-3.5 py-1 rounded-full bg-white/[0.06] hover:bg-white/12 border border-white/15 text-[11px] font-bold text-slate-200 flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
              <span>{language === 'ar' ? 'تبديل العرض' : 'Switch View'}</span>
              <span className="w-4 h-4 rounded-full bg-white text-black text-[9px] font-black inline-flex items-center justify-center">
                R
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>

          {/* Perspective Trapezoid Charcoal Pitch with FC 26 Dark Rectangular Role Cards */}
          <div className="relative h-[370px] sm:h-[420px] w-full rounded-2xl overflow-hidden select-none">
            <svg
              viewBox="0 0 800 440"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <defs>
                <linearGradient id="fcTacticPitchBg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1c222a" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#10151b" stopOpacity="0.96" />
                </linearGradient>
              </defs>
              <polygon
                points="92,16 708,16 786,422 14,422"
                fill="url(#fcTacticPitchBg)"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1.75"
              />
              {/* Halfway Line */}
              <line x1="56" y1="205" x2="744" y2="205" stroke="rgba(255,255,255,0.2)" strokeWidth="1.75" />
              {/* Center Circle */}
              <ellipse cx="400" cy="205" rx="84" ry="42" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1.75" />
              <circle cx="400" cy="205" r="3" fill="rgba(255,255,255,0.35)" />
              {/* Top Penalty Area */}
              <polygon
                points="250,16 550,16 564,84 236,84"
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1.75"
              />
              <polygon
                points="332,16 468,16 474,42 326,42"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1.5"
              />
              {/* Bottom Penalty Area */}
              <polygon
                points="212,340 588,340 606,422 194,422"
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1.75"
              />
              <polygon
                points="312,386 488,386 495,422 305,422"
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1.5"
              />
            </svg>

            {starting11.map((player, idx) => {
              const baseCoord =
                (tactics.isFreeFormMode && tactics.customPitchPositions?.[idx]) ||
                defaultCoords[idx] ||
                { top: 50, left: 50 };

              const effectiveRole = tactics.customPlayerRoles?.[player.id] || player.position;
              const slot = slots[idx];
              const exactMatch = slot && effectiveRole === slot.role;
              const compatMatch = slot && slot.fallbacks.includes(effectiveRole);

              // Dynamic With-Ball vs Without-Ball tactical shifting
              let shiftTop = 0;
              let shiftLeft = 0;
              if (idx !== 0) {
                if (pitchView === 'with_ball') {
                  if (effectiveRole === 'LB' || effectiveRole === 'LMF' || effectiveRole === 'LWF') {
                    shiftTop -= 8;
                    shiftLeft -= tactics.playStyle === 'out_wide' ? 3 : 0;
                  } else if (effectiveRole === 'RB' || effectiveRole === 'RMF' || effectiveRole === 'RWF') {
                    shiftTop -= 8;
                    shiftLeft += tactics.playStyle === 'out_wide' ? 3 : 0;
                  } else if (effectiveRole === 'CB') {
                    shiftTop -= tactics.mentality === 'attacking' || tactics.mentality === 'ultra_attacking' ? 7 : 3;
                  } else {
                    shiftTop -= tactics.mentality === 'defensive' ? 2 : 6;
                  }
                } else {
                  if (tactics.mentality === 'defensive') {
                    shiftTop += 4;
                  } else if (tactics.pressingHigh) {
                    shiftTop -= 3;
                  }
                }
              }

              const top = Math.max(9, Math.min(89, baseCoord.top + shiftTop));
              const left = Math.max(9, Math.min(91, baseCoord.left + shiftLeft));

              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setEditingPlayer({ player, index: idx });
                  }}
                  style={{ top: `${top}%`, left: `${left}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-[82px] sm:w-[102px] rounded-md bg-[#181d24]/95 hover:bg-[#202732] border border-white/15 hover:border-[#2dd4bf] px-1.5 py-1 text-center shadow-[0_8px_20px_rgba(0,0,0,0.65)] transition-all duration-300 cursor-pointer group z-10 hover:z-20"
                >
                  <div className="text-[10px] sm:text-[11px] font-extrabold text-white truncate leading-tight">
                    {getShortPlayerName(player, language)}
                  </div>
                  <div className="text-[8.5px] sm:text-[9px] text-slate-300 truncate leading-tight flex items-center justify-center gap-0.5 mt-0.5">
                    <span className="truncate">{getRoleTitle(effectiveRole, tactics.playStyle, language)}</span>
                    {exactMatch && <span className="text-[#30d158] font-black shrink-0">++</span>}
                    {!exactMatch && compatMatch && <span className="text-[#30d158] font-black shrink-0">+</span>}
                  </div>
                  <div className="text-[8.5px] text-slate-400 leading-tight">
                    {getRoleDuty(effectiveRole, tactics.mentality, language)}
                  </div>
                  <div className="text-[9px] sm:text-[10px] font-mono font-black text-white leading-tight mt-0.5 border-t border-white/10 pt-0.5">
                    {getDisplaySlotCode(effectiveRole, tactics.formation)}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom 3-Part Strip: Green Pros + Yellow Cons + 6-Axis Radar Chart */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
            {/* Pros (4 cols) */}
            <div className="md:col-span-4 space-y-2">
              {pros.map(item => (
                <div key={item} className="flex items-start gap-2 text-xs font-medium text-slate-200">
                  <span className="text-[#30d158] font-black shrink-0 mt-0.5">✓</span>
                  <span className="leading-snug">{item}</span>
                </div>
              ))}
            </div>

            {/* Cons / Trade-offs (4 cols) */}
            <div className="md:col-span-4 space-y-2">
              {cons.map(item => (
                <div key={item} className="flex items-start gap-2 text-xs font-medium text-slate-200">
                  <span className="text-amber-400 font-black shrink-0 mt-0.5">!</span>
                  <span className="leading-snug">{item}</span>
                </div>
              ))}
            </div>

            {/* 6-Axis Radar Hexagon Chart (4 cols) */}
            <div className="md:col-span-4 flex items-center justify-center">
              <svg viewBox="0 0 200 184" className="w-44 h-40 overflow-visible">
                {/* Concentric hexagonal grid rings */}
                {[1, 0.68, 0.36].map(scale => {
                  const ringPts = radarAxes
                    .map((_, i) => {
                      const pt = getHexPoint(i, scale);
                      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      key={scale}
                      points={ringPts}
                      fill={scale === 1 ? 'rgba(255,255,255,0.02)' : 'none'}
                      stroke="rgba(255,255,255,0.16)"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Axis spokes */}
                {radarAxes.map((_, i) => {
                  const pt = getHexPoint(i, 1);
                  return (
                    <line
                      key={i}
                      x1={cx}
                      y1={cy}
                      x2={pt.x}
                      y2={pt.y}
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Active Tactic Polygon */}
                <polygon
                  points={dataPolygonPoints}
                  fill="rgba(34, 211, 238, 0.24)"
                  stroke="#22d3ee"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />

                {/* Vertex dots */}
                {radarAxes.map((ax, i) => {
                  const pt = getHexPoint(i, radar[ax.key] / 100);
                  return (
                    <circle
                      key={ax.key}
                      cx={pt.x}
                      cy={pt.y}
                      r="2.6"
                      fill="#67e8f9"
                    />
                  );
                })}

                {/* Axis Labels */}
                {radarAxes.map((ax, i) => {
                  const pt = getHexPoint(i, 1.28);
                  return (
                    <text
                      key={ax.key}
                      x={pt.x}
                      y={pt.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#e2e8f0"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {ax.label}
                    </text>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* All Presets Picker Modal */}
      {showAllPresets && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e141b] border border-[#2dd4bf]/40 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-white font-black text-base">
                <Sparkles className="w-5 h-5 text-[#2dd4bf]" />
                <span>{language === 'ar' ? 'جميع الأنماط التكتيكية' : 'All Tactical Presets'}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAllPresets(false)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[65vh] overflow-y-auto pe-1">
              {TACTICAL_PRESETS.map(preset => {
                const isSelected = activePreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      applyPreset(preset);
                      setShowAllPresets(false);
                    }}
                    className={`p-4 rounded-2xl border text-start transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'bg-[#2dd4bf]/15 border-[#2dd4bf] shadow-[0_0_20px_rgba(45,212,191,0.2)]'
                        : 'bg-white/[0.03] border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-white">
                        {language === 'ar' ? preset.nameAr : preset.nameEn}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-black/50 border border-white/15 text-[11px] font-mono font-bold text-[#2dd4bf]">
                        {preset.formation}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {language === 'ar' ? preset.descAr : preset.descEn}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400">
                      <span>{getPlayStyleLabel(preset.playStyle, language)}</span>
                      <span>·</span>
                      <span>{getApproachLabel(preset.mentality, language)}</span>
                      <span>·</span>
                      <span>{getTempoLabel(preset.tempo, language)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Player Role Assignment Modal directly from Tactics */}
      {editingPlayer && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e141b] border border-white/15 rounded-3xl max-w-sm w-full p-5 shadow-2xl relative space-y-4">
            <button
              type="button"
              onClick={() => setEditingPlayer(null)}
              className="absolute top-4 end-4 p-1 text-slate-400 hover:text-white bg-white/10 rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-sm font-black text-white">
                {language === 'ar' ? 'تحديد الدور التكتيكي' : 'Assign Player Role'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {language === 'ar' ? editingPlayer.player.nameAr : editingPlayer.player.name} · OVR{' '}
                {editingPlayer.player.overall}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(editingPlayer.player.position === 'GK'
                ? (['GK'] as Position[])
                : (['CB', 'LB', 'RB', 'DMF', 'CMF', 'AMF', 'LMF', 'RMF', 'LWF', 'RWF', 'SS', 'CF'] as Position[])
              ).map(role => {
                const currentRole =
                  tactics.customPlayerRoles?.[editingPlayer.player.id] || editingPlayer.player.position;
                const active = currentRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      soundService.playSuccess();
                      onUpdateTactics({
                        ...tactics,
                        customPlayerRoles: {
                          ...(tactics.customPlayerRoles || {}),
                          [editingPlayer.player.id]: role
                        }
                      });
                      setEditingPlayer(null);
                    }}
                    className={`py-2 px-2.5 text-xs font-mono font-bold rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                      active
                        ? 'bg-[#2dd4bf] text-black border-[#2dd4bf] font-black'
                        : 'bg-white/5 text-white border-white/15 hover:border-[#2dd4bf]'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    <span>{getDisplaySlotCode(role, tactics.formation)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
