import React, { useState, useMemo } from 'react';
import {
  Player,
  Team,
  YouthPlayer,
  YouthScoutMission,
  YouthScoutDurationMonths,
  YouthScoutPositionFocus
} from '../types/game';
import {
  WORLD_SCOUTING_COUNTRIES,
  WORLD_REGIONS_META,
  WorldRegion,
  DEVELOPMENT_PLANS,
  SCOUT_MISSION_OPTIONS
} from '../data/youthAcademy';
import { soundService } from '../services/sound';
import { PlayerAvatar } from './PlayerAvatar';
import { CrestBadge } from './CrestBadge';
import {
  Target,
  Sparkles,
  HeartPulse,
  Globe,
  Compass,
  UserPlus,
  Trash2,
  Star,
  Clock,
  Check,
  Search,
  ChevronUp,
  ChevronDown,
  Award
} from 'lucide-react';

interface Props {
  userTeam: Team;
  youthSquad: YouthPlayer[];
  youthScouts: YouthScoutMission[];
  onPromoteYouthPlayer: (youthId: string) => void;
  onReleaseYouthPlayer: (youthId: string) => void;
  onChangeYouthPlan: (youthId: string, planNameEn: string, planNameAr: string) => void;
  onDispatchYouthScout: (
    scoutId: string,
    countryCode: string,
    durationMonths: YouthScoutDurationMonths,
    positionFocus: YouthScoutPositionFocus
  ) => void;
  onSignScoutedYouth: (scoutId: string, youthId: string) => void;
  onDismissScoutedYouth: (scoutId: string, youthId: string) => void;
  language: 'ar' | 'en';
}

type AcademyTab = 'youth_squad' | 'development' | 'scouts';

function getStatColor(val: number): string {
  if (val >= 75) return 'text-[#30d158]';
  if (val >= 60) return 'text-[#d4ff00]';
  if (val >= 48) return 'text-amber-400';
  return 'text-orange-500';
}

export const TrainingHub: React.FC<Props> = ({
  userTeam,
  youthSquad,
  youthScouts,
  onPromoteYouthPlayer,
  onReleaseYouthPlayer,
  onChangeYouthPlan,
  onDispatchYouthScout,
  onSignScoutedYouth,
  onDismissScoutedYouth,
  language
}) => {
  const [academyTab, setAcademyTab] = useState<AcademyTab>('youth_squad');
  const [selectedYouthId, setSelectedYouthId] = useState<string>(
    youthSquad[youthSquad.length - 1]?.id || youthSquad[0]?.id || ''
  );
  const [sortBy, setSortBy] = useState<'ovr' | 'pot' | 'age'>('ovr');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  // Scouting configurator state
  const [selectedScoutId, setSelectedScoutId] = useState<string>(youthScouts[0]?.id || 'scout_slot_1');
  const [selectedRegion, setSelectedRegion] = useState<WorldRegion | 'all'>('all');
  const [countrySearch, setCountrySearch] = useState<string>('');
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>('EG');
  const [selectedDuration, setSelectedDuration] = useState<YouthScoutDurationMonths>(3);
  const [selectedPositionFocus, setSelectedPositionFocus] = useState<YouthScoutPositionFocus>('ANY');

  // Senior training state
  const [selectedSeniorId, setSelectedSeniorId] = useState<string>(userTeam.players[0]?.id || '');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => setFeedbackBanner(null), 3200);
  };

  // Squad breakdown counts for top-right summary widget (matches screenshot)
  const squadCounts = useMemo(() => {
    const players = userTeam?.players || [];
    let att = 0;
    let mid = 0;
    let def = 0;
    let gk = 0;
    players.forEach(p => {
      if (p.position === 'GK') gk++;
      else if (['CB', 'LB', 'RB'].includes(p.position)) def++;
      else if (['DMF', 'CMF', 'AMF', 'LMF', 'RMF'].includes(p.position)) mid++;
      else att++;
    });
    return { att, mid, def, gk, total: players.length };
  }, [userTeam.players]);

  const sortedYouth = useMemo(() => {
    const list = [...youthSquad];
    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'ovr') cmp = b.overall - a.overall;
      else if (sortBy === 'pot') cmp = b.potentialMax - a.potentialMax;
      else cmp = b.age - a.age;
      return sortAsc ? -cmp : cmp;
    });
    return list;
  }, [youthSquad, sortBy, sortAsc]);

  const selectedYouth =
    sortedYouth.find(y => y.id === selectedYouthId) || sortedYouth[0] || null;

  const totalDiscoveredCount = useMemo(
    () => youthScouts.reduce((sum, s) => sum + s.discoveredPlayers.length, 0),
    [youthScouts]
  );

  const activeScoutSlot =
    youthScouts.find(s => s.id === selectedScoutId) || youthScouts[0];

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return WORLD_SCOUTING_COUNTRIES.filter(c => {
      if (selectedRegion !== 'all' && c.region !== selectedRegion) return false;
      if (!q) return true;
      return (
        c.nameEn.toLowerCase().includes(q) ||
        c.nameAr.includes(countrySearch.trim()) ||
        c.code.toLowerCase().includes(q)
      );
    });
  }, [selectedRegion, countrySearch]);

  const selectedCountry =
    WORLD_SCOUTING_COUNTRIES.find(c => c.code === selectedCountryCode) ||
    WORLD_SCOUTING_COUNTRIES[0];

  const durationOption =
    SCOUT_MISSION_OPTIONS.find(o => o.months === selectedDuration) || SCOUT_MISSION_OPTIONS[0];

  const selectedSenior =
    userTeam.players.find(p => p.id === selectedSeniorId) || userTeam.players[0];

  const handleSortClick = (field: 'ovr' | 'pot' | 'age') => {
    if (sortBy === field) {
      setSortAsc(prev => !prev);
    } else {
      setSortBy(field);
      setSortAsc(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-65px)] relative overflow-hidden bg-transparent font-['Readex_Pro',sans-serif] text-white">
      {/* Subtle Geometric Floor Lines over Global Liquid Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 90% 65% at 50% 25%, rgba(56, 189, 248, 0.08) 0%, rgba(8, 18, 44, 0.16) 65%, rgba(4, 10, 26, 0.34) 100%)'
          }}
        />
        <svg
          className="absolute bottom-0 inset-x-0 w-full h-64 opacity-[0.1]"
          viewBox="0 0 1440 260"
          preserveAspectRatio="none"
        >
          <line x1="0" y1="220" x2="520" y2="30" stroke="#7dd3fc" strokeWidth="1" />
          <line x1="280" y1="260" x2="720" y2="10" stroke="#30d158" strokeWidth="1" />
          <line x1="1440" y1="210" x2="900" y2="20" stroke="#7dd3fc" strokeWidth="1" />
          <line x1="1100" y1="260" x2="660" y2="15" stroke="#ffffff" strokeWidth="0.7" />
        </svg>
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-8 pt-5 pb-10 space-y-5">
        {/* TOP ACADEMY HEADER BAR (mirrors screenshot: Academy -> Youth Squad | Development | Youth Scouts + Squad Summary) */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex flex-col leading-none">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {language === 'ar' ? 'الأكاديمية' : 'Academy'}
              </span>
              <span className="text-lg font-black text-white font-['Chakra_Petch',sans-serif]">
                {language === 'ar' ? 'أكاديمية الشباب' : 'Youth Academy'}
              </span>
            </div>

            <div className="h-7 w-[1px] bg-white/15 hidden sm:block" />

            <nav className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setAcademyTab('youth_squad');
                }}
                className={`py-1.5 text-sm sm:text-base transition-colors cursor-pointer relative whitespace-nowrap shrink-0 ${
                  academyTab === 'youth_squad'
                    ? 'font-black text-white'
                    : 'font-medium text-slate-400 hover:text-white'
                }`}
              >
                {language === 'ar' ? 'فريق الشباب' : 'Youth Squad'}
                {academyTab === 'youth_squad' && (
                  <span className="absolute -bottom-1 inset-x-0 h-[2px] bg-[#30d158]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setAcademyTab('development');
                }}
                className={`py-1.5 text-sm sm:text-base transition-colors cursor-pointer relative whitespace-nowrap shrink-0 ${
                  academyTab === 'development'
                    ? 'font-black text-white'
                    : 'font-medium text-slate-400 hover:text-white'
                }`}
              >
                {language === 'ar' ? 'التطور والأداء' : 'Match Growth'}
                {academyTab === 'development' && (
                  <span className="absolute -bottom-1 inset-x-0 h-[2px] bg-[#30d158]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setAcademyTab('scouts');
                }}
                className={`py-1.5 text-sm sm:text-base transition-colors cursor-pointer relative whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  academyTab === 'scouts'
                    ? 'font-black text-white'
                    : 'font-medium text-slate-400 hover:text-white'
                }`}
              >
                <span>{language === 'ar' ? 'كشافو المواهب' : 'Youth Scouts'}</span>
                {totalDiscoveredCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#30d158] text-black text-[10px] font-black tabular-nums">
                    {totalDiscoveredCount}
                  </span>
                )}
                {academyTab === 'scouts' && (
                  <span className="absolute -bottom-1 inset-x-0 h-[2px] bg-[#30d158]" />
                )}
              </button>
            </nav>
          </div>

          {/* Top-Right Compact Club Squad Breakdown (ATT / MID / DEF / GK + Squad Size) */}
          <div className="flex items-center gap-4 bg-[#121829]/90 border border-white/10 rounded-lg px-3.5 py-2">
            <CrestBadge
              value={userTeam.badge}
              alt={userTeam.name}
              className="w-7 h-7"
              emojiClassName="text-xl"
            />
            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] font-mono tabular-nums">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <span className="text-slate-400">ATT</span>
                <span className="font-bold text-white">{squadCounts.att}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span className="text-slate-400">DEF</span>
                <span className="font-bold text-white">{squadCounts.def}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-slate-400">MID</span>
                <span className="font-bold text-white">{squadCounts.mid}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                <span className="text-slate-400">GK</span>
                <span className="font-bold text-white">{squadCounts.gk}</span>
              </div>
            </div>
            <div className="w-9 h-9 rounded-full border-2 border-[#30d158] flex items-center justify-center text-sm font-black font-mono tabular-nums">
              {squadCounts.total}
            </div>
          </div>
        </div>

        {feedbackBanner && (
          <div className="px-4 py-2.5 rounded-xl bg-[#30d158]/15 border border-[#30d158]/50 text-xs font-bold text-[#d4ff00] text-center">
            {feedbackBanner}
          </div>
        )}

        {/* ================================================================
            TAB 1: YOUTH SQUAD (Exact EA FC Screenshot Layout)
        ================================================================ */}
        {academyTab === 'youth_squad' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT (~50%): Youth Roster Table Card */}
            <div className="lg:col-span-6 bg-[#111625]/92 border border-white/10 rounded-xl overflow-hidden shadow-2xl">
              <div className="px-4 py-3 border-b border-white/10 grid grid-cols-12 text-[11px] font-semibold text-slate-400 items-center">
                <div className="col-span-2">{language === 'ar' ? 'المركز' : 'Pos'}</div>
                <div className="col-span-4">{language === 'ar' ? 'الاسم' : 'Name'}</div>
                <button
                  type="button"
                  onClick={() => handleSortClick('age')}
                  className="col-span-1 text-center hover:text-white cursor-pointer flex items-center justify-center gap-0.5"
                >
                  <span>{language === 'ar' ? 'العمر' : 'Age'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSortClick('ovr')}
                  className="col-span-1 text-center hover:text-white cursor-pointer flex items-center justify-center gap-0.5 font-bold text-white"
                >
                  <span>OVR</span>
                  {sortBy === 'ovr' && (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                </button>
                <button
                  type="button"
                  onClick={() => handleSortClick('pot')}
                  className="col-span-2 text-center hover:text-white cursor-pointer"
                >
                  <span>POT</span>
                </button>
                <div className="col-span-2 text-end">{language === 'ar' ? 'الخطة' : 'Plan'}</div>
              </div>

              {sortedYouth.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-slate-400">
                    {language === 'ar'
                      ? 'لا يوجد لاعبون في الأكاديمية حالياً. أرسل الكشافين لاكتشاف مواهب جديدة!'
                      : 'Your Youth Squad is empty. Dispatch scouts across the world to discover wonderkids!'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setAcademyTab('scouts')}
                    className="px-4 py-2 rounded-lg bg-[#30d158] text-black text-xs font-black cursor-pointer"
                  >
                    {language === 'ar' ? 'الذهاب لكشافي المواهب' : 'Go to Youth Scouts'}
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-white/8 max-h-[500px] overflow-y-auto p-2 space-y-1">
                  {sortedYouth.map(yp => {
                    const isSelected = selectedYouth?.id === yp.id;
                    const shortName = `${yp.firstName.charAt(0)}. ${yp.lastName}`;
                    return (
                      <button
                        key={yp.id}
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setSelectedYouthId(yp.id);
                        }}
                        className={`w-full px-3 py-2 rounded-lg grid grid-cols-12 items-center text-start transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#30d158]/16 via-[#38bdf8]/10 to-transparent ring-1 ring-[#30d158] shadow-[0_0_20px_rgba(48,209,88,0.22)]'
                            : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="col-span-2 text-xs font-bold text-slate-200 font-mono">
                          {yp.position}
                        </div>
                        <div className="col-span-4 flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-md bg-[#182034] border border-white/10 overflow-hidden shrink-0 flex items-end justify-center">
                            <PlayerAvatar alt={yp.lastName} className="w-8 h-8" />
                          </div>
                          <span className="text-xs font-bold text-white truncate">
                            {shortName}
                          </span>
                        </div>
                        <div className="col-span-1 text-center text-xs text-slate-200 font-mono tabular-nums">
                          {yp.age}
                        </div>
                        <div className="col-span-1 text-center font-mono tabular-nums flex items-center justify-center gap-0.5">
                          <span className={`text-xs font-black ${getStatColor(yp.overall)}`}>
                            {yp.overall}
                          </span>
                          {(yp.seasonOvrDelta || 0) > 0 && (
                            <span className="text-[9px] font-black text-emerald-300 bg-emerald-500/20 px-1 rounded">
                              +{yp.seasonOvrDelta}
                            </span>
                          )}
                        </div>
                        <div className="col-span-2 text-center text-xs font-bold font-mono tabular-nums">
                          <span className={getStatColor(yp.potentialMin)}>{yp.potentialMin}</span>
                          <span className="text-slate-500 mx-1">-</span>
                          <span className={getStatColor(yp.potentialMax)}>{yp.potentialMax}</span>
                        </div>
                        <div className="col-span-2 text-end text-[11px] text-slate-300 truncate">
                          {language === 'ar' ? yp.developmentPlanAr : yp.developmentPlan}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Bottom Action Bar for Selected Youth Prospect */}
              {selectedYouth && (
                <div className="px-4 py-3 border-t border-white/10 bg-black/25 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onPromoteYouthPlayer(selectedYouth.id);
                        showToast(
                          language === 'ar'
                            ? `تمت ترقية ${selectedYouth.firstName} ${selectedYouth.lastName} إلى الفريق الأول!`
                            : `${selectedYouth.firstName} ${selectedYouth.lastName} promoted to Senior Squad!`
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-[#30d158] hover:bg-[#d4ff00] text-black text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{language === 'ar' ? 'ترقية للفريق الأول' : 'Promote to Senior Team'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAcademyTab('development')}
                      className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      {language === 'ar' ? 'خطة التطوير' : 'Dev Plan'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onReleaseYouthPlayer(selectedYouth.id);
                      showToast(
                        language === 'ar'
                          ? `تم تسريح اللاعب ${selectedYouth.firstName} ${selectedYouth.lastName}`
                          : `Released ${selectedYouth.firstName} ${selectedYouth.lastName}`
                      );
                    }}
                    className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'تسريح' : 'Release'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* MIDDLE (~33%): Selected Youth Detail Card (Exact Screenshot Match) */}
            {selectedYouth && (
              <div className="lg:col-span-4 bg-[#14192a]/95 border border-white/10 rounded-xl p-5 space-y-4 shadow-2xl">
                {/* OVR | POS + Name + Flag */}
                <div>
                  <div className="flex items-center gap-2.5 text-xl font-black font-['Chakra_Petch',sans-serif]">
                    <span className={getStatColor(selectedYouth.overall)}>{selectedYouth.overall}</span>
                    {(selectedYouth.seasonOvrDelta || 0) > 0 && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-mono">
                        +{selectedYouth.seasonOvrDelta}{' '}
                        {language === 'ar' ? 'هذا الموسم' : 'Season'}
                      </span>
                    )}
                    <span className="text-white/25 font-light">|</span>
                    <span className="text-slate-200">{selectedYouth.position}</span>
                  </div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-400 mt-1">
                    {selectedYouth.firstName}
                  </div>
                  <div className="flex items-center gap-2 text-2xl font-black tracking-wide uppercase font-['Chakra_Petch',sans-serif] text-white leading-tight">
                    <span>{selectedYouth.flag}</span>
                    <span>{selectedYouth.lastName}</span>
                  </div>
                </div>

                {/* 4-Column Bio Row */}
                <div className="grid grid-cols-4 gap-2 text-[11px] pt-1">
                  <div>
                    <div className="text-slate-400">{language === 'ar' ? 'الإمكانية' : 'Potential'}</div>
                    <div className="font-bold font-mono tabular-nums mt-0.5">
                      <span className={getStatColor(selectedYouth.potentialMin)}>
                        {selectedYouth.potentialMin}
                      </span>
                      <span className="text-slate-500 mx-0.5">-</span>
                      <span className={getStatColor(selectedYouth.potentialMax)}>
                        {selectedYouth.potentialMax}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">{language === 'ar' ? 'العمر' : 'Age'}</div>
                    <div className="font-bold text-white font-mono tabular-nums mt-0.5">
                      {selectedYouth.age}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 truncate">{language === 'ar' ? 'الطول والوزن' : 'Height & Wt'}</div>
                    <div className="font-bold text-white font-mono tabular-nums mt-0.5 truncate">
                      {selectedYouth.heightWeight}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 truncate">{language === 'ar' ? 'القدم' : 'Pref. Foot'}</div>
                    <div className="font-bold text-white mt-0.5">
                      {language === 'ar'
                        ? selectedYouth.preferredFoot === 'Right'
                          ? 'يمنى'
                          : 'يسرى'
                        : selectedYouth.preferredFoot}
                    </div>
                  </div>
                </div>

                {/* Summary 6-Stats + Roles / Skill Moves / PlayStyles */}
                <div className="border-t border-white/10 pt-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-slate-200">
                    {language === 'ar' ? 'ملخص القدرات' : 'Summary'}
                  </div>

                  <div className="grid grid-cols-12 gap-4">
                    {/* 6 Core Attributes with Gold Growth Arrows */}
                    <div className="col-span-6 space-y-1.5 text-xs">
                      {(
                        [
                          ['pace', 'Pace', 'السرعة'],
                          ['shooting', 'Shooting', 'التسديد'],
                          ['passing', 'Passing', 'التمرير'],
                          ['dribbling', 'Dribbling', 'المراوغة'],
                          ['defending', 'Defending', 'الدفاع'],
                          ['physical', 'Physical', 'البدنية']
                        ] as const
                      ).map(([key, labelEn, labelAr]) => {
                        const val = selectedYouth[key];
                        const arrowCount = selectedYouth.upwardArrows?.[key] || 0;
                        return (
                          <div key={key} className="flex items-center justify-between">
                            <span className="text-slate-300">
                              {language === 'ar' ? labelAr : labelEn}
                            </span>
                            <div className="flex items-center gap-1.5 font-mono tabular-nums font-bold">
                              <span className={getStatColor(val)}>{val}</span>
                              <span className="w-3 text-[10px] text-amber-400 leading-none">
                                {arrowCount === 2 ? '»' : arrowCount === 1 ? '›' : ''}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Roles, Skill Moves, Weak Foot, PlayStyles */}
                    <div className="col-span-6 border-s border-white/10 ps-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-300">{language === 'ar' ? 'الأدوار' : 'Roles'}</span>
                        <span className="font-bold font-mono text-white">
                          {selectedYouth.rolesCount} <span className="text-amber-400">»</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <span className="text-slate-300 truncate">
                          {language === 'ar' ? 'المهارات' : 'Skill Moves'}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star
                              key={s}
                              className={`w-2.5 h-2.5 ${
                                s <= selectedYouth.skillMoves
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <span className="text-slate-300 truncate">
                          {language === 'ar' ? 'القدم الضعيفة' : 'Weak Foot'}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map(s => (
                            <Star
                              key={s}
                              className={`w-2.5 h-2.5 ${
                                s <= selectedYouth.weakFoot
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-slate-300 mb-1.5">
                          {language === 'ar' ? 'أساليب اللعب' : 'PlayStyles'}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(selectedYouth.playStyles || []).slice(0, 4).map(ps => (
                            <span
                              key={ps}
                              className="px-2 py-0.5 rounded bg-white/8 border border-white/15 text-[10px] font-semibold text-sky-300"
                            >
                              ◆ {ps}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Player Development Footer */}
                <div className="border-t border-white/10 pt-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-200">
                      {language === 'ar' ? 'التطوير التلقائي بالأكاديمية' : 'Auto Academy Development'}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[#30d158]">
                      {selectedYouth.progressPct}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">
                      {language === 'ar' ? 'خطة التطوير' : 'Development Plan'}
                    </span>
                    <span className="font-bold text-white">
                      {language === 'ar' ? selectedYouth.developmentPlanAr : selectedYouth.developmentPlan}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-400 shrink-0">
                      {language === 'ar' ? 'التقدّم' : 'Progress'}
                    </span>
                    <div className="flex items-center gap-2 flex-1 max-w-[200px]">
                      <span className="font-mono text-slate-300 tabular-nums">
                        {selectedYouth.overall}
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#30d158] to-[#d4ff00] rounded-full transition-all duration-300"
                          style={{ width: `${selectedYouth.progressPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-white font-bold tabular-nums">
                        {Math.min(selectedYouth.potentialMax, selectedYouth.overall + 1)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">
                      {language === 'ar' ? 'الوقت المتبقي' : 'ETA'}
                    </span>
                    <span className="font-mono text-slate-200 tabular-nums">
                      {selectedYouth.overall >= selectedYouth.potentialMax
                        ? language === 'ar'
                          ? 'بلغ أقصى إمكانية'
                          : 'Max Potential'
                        : language === 'ar'
                          ? `${selectedYouth.etaWeeks} أسابيع`
                          : `${selectedYouth.etaWeeks} weeks`}
                    </span>
                  </div>

                  <div className="px-2.5 py-2 rounded-lg bg-[#30d158]/10 border border-[#30d158]/25 text-[11px] text-emerald-200 leading-relaxed">
                    {language === 'ar'
                      ? selectedYouth.lastGrowthNoteAr ||
                        'يتطور تلقائياً على مدار الموسم وتتسارع الزيادة مع الانتصارات والأهداف والشباك النظيفة.'
                      : selectedYouth.lastGrowthNoteEn ||
                        'Progresses automatically all season — accelerated by wins, goals scored & clean sheets.'}
                  </div>
                </div>
              </div>
            )}

            {/* RIGHT (~17%): Full-Body Club Kit Player Showcase */}
            {selectedYouth && (
              <div className="lg:col-span-2 flex flex-col items-center justify-end min-h-[420px] relative select-none">
                <div className="relative flex flex-col items-center">
                  {/* Spotlight floor glow */}
                  <div
                    className="w-40 h-10 rounded-full blur-xl opacity-50 absolute -bottom-2"
                    style={{ backgroundColor: userTeam.color || '#2563eb' }}
                  />

                  <svg
                    viewBox="0 0 180 390"
                    className="w-44 h-[360px] drop-shadow-[0_24px_30px_rgba(0,0,0,0.75)]"
                  >
                    {/* Head & Neck */}
                    <circle cx="90" cy="48" r="21" fill="#e5b899" />
                    <path d="M70 42 C72 22, 108 22, 110 42 C104 34, 76 34, 70 42 Z" fill="#d4b46a" />
                    <rect x="82" y="66" width="16" height="14" rx="4" fill="#dcb090" />

                    {/* Jersey Torso in Club Colors */}
                    <path
                      d="M52 86 C64 78, 116 78, 128 86 L146 135 L126 144 L118 115 L118 192 L62 192 L62 115 L54 144 L34 135 Z"
                      fill={userTeam.color || '#1d4ed8'}
                    />
                    {/* Collar & Trim */}
                    <path
                      d="M74 82 Q90 96 106 82"
                      fill="none"
                      stroke={userTeam.secondaryColor || '#ffffff'}
                      strokeWidth="4"
                    />
                    {/* Arms */}
                    <path d="M40 137 L34 198 L48 200 L54 142 Z" fill="#e5b899" />
                    <path d="M140 137 L146 198 L132 200 L126 142 Z" fill="#e5b899" />

                    {/* Club Short Name Sponsor / Badge on Chest */}
                    <text
                      x="90"
                      y="142"
                      textAnchor="middle"
                      fill={userTeam.secondaryColor || '#ffffff'}
                      fontSize="16"
                      fontWeight="900"
                      fontFamily="Chakra Petch, sans-serif"
                    >
                      {userTeam.shortName || 'FC'}
                    </text>

                    {/* Shorts */}
                    <path
                      d="M62 192 L118 192 L124 252 L93 252 L90 220 L87 252 L56 252 Z"
                      fill="#f8fafc"
                    />
                    {/* Shirt Number on Shorts */}
                    <text
                      x="69"
                      y="240"
                      textAnchor="middle"
                      fill="#eab308"
                      fontSize="14"
                      fontWeight="900"
                      fontFamily="Chakra Petch, sans-serif"
                    >
                      {selectedYouth.shirtNumber}
                    </text>

                    {/* Legs */}
                    <rect x="64" y="252" width="16" height="44" fill="#e5b899" />
                    <rect x="100" y="252" width="16" height="44" fill="#e5b899" />

                    {/* Socks in Club Color */}
                    <rect x="63" y="294" width="18" height="58" rx="3" fill={userTeam.color || '#1d4ed8'} />
                    <rect x="99" y="294" width="18" height="58" rx="3" fill={userTeam.color || '#1d4ed8'} />

                    {/* Boots */}
                    <path d="M58 352 L85 352 L88 366 L54 366 Z" fill="#e2e8f0" />
                    <path d="M95 352 L124 352 L126 366 L93 366 Z" fill="#e2e8f0" />
                  </svg>

                  <div className="text-center mt-1">
                    <span className="text-[11px] font-bold text-slate-300">
                      #{selectedYouth.shirtNumber} · {selectedYouth.firstName} {selectedYouth.lastName}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            TAB 2: AUTOMATIC MATCH GROWTH & YOUTH PLANS (No Manual Upgrades)
        ================================================================ */}
        {academyTab === 'development' && (
          <div className="space-y-6">
            {/* Youth Player Development Plan Selector (guides passive growth) */}
            {selectedYouth && (
              <div className="bg-[#111625]/92 border border-white/10 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-black text-white flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#30d158]" />
                      <span>
                        {language === 'ar'
                          ? `خطة التطور التلقائي للموهبة: ${selectedYouth.firstName} ${selectedYouth.lastName}`
                          : `Auto-Development Plan: ${selectedYouth.firstName} ${selectedYouth.lastName}`}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {language === 'ar'
                        ? `التقييم الحالي ${selectedYouth.overall} · الإمكانية ${selectedYouth.potentialMin}-${selectedYouth.potentialMax} · تزداد سرعة التطور تلقائياً مع انتصارات الفريق، غزارة الأهداف (+3) والشباك النظيفة`
                        : `Current OVR ${selectedYouth.overall} · Potential ${selectedYouth.potentialMin}-${selectedYouth.potentialMax} · Speeds up automatically with team wins, 3+ goal performances & clean sheets`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {(selectedYouth.seasonOvrDelta || 0) > 0 && (
                      <span className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-black text-emerald-300 font-mono">
                        +{selectedYouth.seasonOvrDelta} OVR
                      </span>
                    )}
                    <span className="px-3 py-1.5 rounded-lg bg-[#30d158]/15 border border-[#30d158]/35 text-[11px] font-bold text-[#30d158]">
                      {language === 'ar' ? `التقدم التلقائي: ${selectedYouth.progressPct}%` : `Auto Progress: ${selectedYouth.progressPct}%`}
                    </span>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#30d158] to-[#d4ff00] rounded-full transition-all duration-300"
                    style={{ width: `${selectedYouth.progressPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(DEVELOPMENT_PLANS[selectedYouth.position] || DEVELOPMENT_PLANS.CMF).map(plan => {
                    const active = selectedYouth.developmentPlan === plan.nameEn;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => {
                          onChangeYouthPlan(selectedYouth.id, plan.nameEn, plan.nameAr);
                          showToast(
                            language === 'ar'
                              ? `تم ضبط التطور التلقائي على ${plan.nameAr}`
                              : `Auto-development focus set to ${plan.nameEn}`
                          );
                        }}
                        className={`p-4 rounded-xl border text-start transition-all cursor-pointer flex items-center justify-between ${
                          active
                            ? 'bg-[#30d158]/15 border-[#30d158] text-white'
                            : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-black">
                            {language === 'ar' ? plan.nameAr : plan.nameEn}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1 uppercase font-mono">
                            Focus: {plan.boosts.join(' · ')}
                          </div>
                        </div>
                        {active && <Check className="w-4 h-4 text-[#30d158]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* First Team Automatic Match-Driven Progression & Natural Recovery Header */}
            <div className="bg-[#111625]/92 border border-white/10 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-black text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#d4ff00]" />
                  <span>
                    {language === 'ar'
                      ? 'تطور لاعبي الفريق الأول والاستشفاء الطبيعي'
                      : 'Match-Driven Progression & Natural Recovery'}
                  </span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {language === 'ar'
                    ? 'يستعيد اللاعبون لياقتهم تلقائياً في فواصل الأيام بين المباريات — أرِح المنهكين على الدكة لتفادي الإصابات!'
                    : 'Players recover stamina naturally between fixtures — rotate tired stars to the bench to avoid injuries!'}
                </p>
              </div>

              {(() => {
                const injuredCount = userTeam.players.filter(
                  p => p.injury && p.injury.matchesRemaining > 0
                ).length;
                return (
                  <div
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 whitespace-nowrap ${
                      injuredCount > 0
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                        : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                    }`}
                  >
                    <HeartPulse className="w-4 h-4 shrink-0" />
                    <span>
                      {injuredCount > 0
                        ? language === 'ar'
                          ? `العيادة: ${injuredCount} ${injuredCount === 1 ? 'لاعب مصاب' : 'لاعبين مصابين'}`
                          : `Medical Room: ${injuredCount} injured`
                        : language === 'ar'
                          ? 'العيادة خالية · استشفاء تلقائي بين المباريات'
                          : 'Squad Healthy · Auto Rest-Day Recovery'}
                    </span>
                  </div>
                );
              })()}
            </div>

            {selectedSenior && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
                {/* Squad Growth List */}
                <div className="bg-[#111625]/92 border border-white/10 rounded-xl p-4 space-y-2 max-h-[420px] overflow-y-auto">
                  {userTeam.players.map(player => {
                    const delta = player.seasonOvrDelta || 0;
                    const isInjured = Boolean(player.injury && player.injury.matchesRemaining > 0);
                    return (
                      <button
                        key={player.id}
                        type="button"
                        onClick={() => setSelectedSeniorId(player.id)}
                        className={`w-full p-2.5 rounded-lg border text-start flex items-center justify-between cursor-pointer transition-colors ${
                          player.id === selectedSenior.id
                            ? 'bg-[#30d158]/15 border-[#30d158]'
                            : isInjured
                              ? 'bg-rose-950/30 border-rose-400/35 hover:bg-rose-950/45'
                              : 'bg-white/[0.02] border-white/10 hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-sm font-black font-mono text-[#d4ff00] w-6">
                            {player.overall}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                              <span>{language === 'ar' ? player.nameAr : player.name}</span>
                              {isInjured && player.injury && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 border border-rose-400/40 shrink-0">
                                  {language === 'ar'
                                    ? `🚑 ${player.injury.matchesRemaining} م`
                                    : `🚑 ${player.injury.matchesRemaining}m`}
                                </span>
                              )}
                              {delta !== 0 && (
                                <span
                                  className={`text-[10px] font-mono px-1 rounded ${
                                    delta > 0
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {delta > 0 ? `+${delta}` : delta}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {player.position} · {player.matchesPlayed || 0}{' '}
                              {language === 'ar' ? 'مباراة' : 'MP'} · {player.stamina}%
                            </div>
                          </div>
                        </div>
                        <span className="text-xs font-mono text-sky-300">
                          {player.lastMatchRating ? player.lastMatchRating.toFixed(1) : '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Player Match Progression Card */}
                <div className="lg:col-span-2 bg-[#111625]/92 border border-white/10 rounded-xl p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[#182034] border border-white/10 overflow-hidden flex items-end justify-center">
                        <PlayerAvatar alt={selectedSenior.name} className="w-12 h-12" />
                      </div>
                      <div>
                        <div className="text-lg font-black text-white flex items-center gap-2">
                          <span>{selectedSenior.flag}</span>
                          <span>{language === 'ar' ? selectedSenior.nameAr : selectedSenior.name}</span>
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          {selectedSenior.position} · {language === 'ar' ? 'العمر' : 'Age'} {selectedSenior.age} · €{selectedSenior.value}M
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-center px-3 py-1.5 rounded-lg bg-black/35 border border-white/10">
                        <div className="text-[10px] text-slate-400">OVR</div>
                        <div className="text-xl font-black font-mono text-[#d4ff00]">
                          {selectedSenior.overall}
                        </div>
                      </div>
                      <div className="text-center px-3 py-1.5 rounded-lg bg-black/35 border border-white/10">
                        <div className="text-[10px] text-slate-400">
                          {language === 'ar' ? 'تغيّر الموسم' : 'Season Δ'}
                        </div>
                        <div
                          className={`text-xl font-black font-mono ${
                            (selectedSenior.seasonOvrDelta || 0) > 0
                              ? 'text-[#30d158]'
                              : (selectedSenior.seasonOvrDelta || 0) < 0
                              ? 'text-rose-400'
                              : 'text-slate-300'
                          }`}
                        >
                          {(selectedSenior.seasonOvrDelta || 0) > 0
                            ? `+${selectedSenior.seasonOvrDelta}`
                            : selectedSenior.seasonOvrDelta || 0}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Match Performance Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-black/30 border border-white/10">
                      <div className="text-[11px] text-slate-400">
                        {language === 'ar' ? 'المشاركات' : 'Matches Played'}
                      </div>
                      <div className="text-lg font-black font-mono text-white mt-0.5">
                        {selectedSenior.matchesPlayed || 0}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-black/30 border border-white/10">
                      <div className="text-[11px] text-slate-400">
                        {language === 'ar' ? 'الأهداف / الصناعة' : 'Goals / Assists'}
                      </div>
                      <div className="text-lg font-black font-mono text-[#30d158] mt-0.5">
                        {selectedSenior.goals || 0} / {selectedSenior.assists || 0}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-black/30 border border-white/10">
                      <div className="text-[11px] text-slate-400">
                        {language === 'ar' ? 'تقييم آخر مباراة' : 'Last Match Rating'}
                      </div>
                      <div className="text-lg font-black font-mono text-sky-400 mt-0.5">
                        {selectedSenior.lastMatchRating ? selectedSenior.lastMatchRating.toFixed(1) : '—'}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-black/30 border border-white/10">
                      <div className="text-[11px] text-slate-400">
                        {language === 'ar' ? 'الحالة البدنية' : 'Match Fitness'}
                      </div>
                      <div
                        className={`text-lg font-black font-mono mt-0.5 ${
                          selectedSenior.injury && selectedSenior.injury.matchesRemaining > 0
                            ? 'text-rose-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {selectedSenior.injury && selectedSenior.injury.matchesRemaining > 0
                          ? language === 'ar'
                            ? `مصاب (${selectedSenior.injury.matchesRemaining} م)`
                            : `INJ (${selectedSenior.injury.matchesRemaining}m)`
                          : `${selectedSenior.stamina}%`}
                      </div>
                    </div>
                  </div>

                  {/* Automatic Next +1 OVR Progress Bar */}
                  <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-200 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-[#30d158]" />
                        <span>
                          {language === 'ar'
                            ? 'تقدّم التطور التلقائي نحو التقييم التالي (+1 OVR)'
                            : 'Automatic Match XP toward next +1 OVR'}
                        </span>
                      </span>
                      <span className="font-mono font-black text-[#d4ff00]">
                        {Math.max(0, Math.min(99, selectedSenior.growthProgress ?? 15))}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#30d158] to-[#d4ff00] transition-all duration-300"
                        style={{ width: `${Math.max(4, Math.min(100, selectedSenior.growthProgress ?? 15))}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {selectedSenior.age <= 23
                        ? language === 'ar'
                          ? 'معدل نمو سريع (لاعب شاب): المشاركة أساسياً وتقديم تقييم +7.0 يرفع قدراته بسرعة.'
                          : 'High Growth Potential (Youngster): Starting matches and rating 7.0+ accelerates attribute gains.'
                        : selectedSenior.age >= 32
                        ? language === 'ar'
                          ? 'لاعب مخضرم: اللعب المستمر يحافظ على مستواه، بينما الغياب المتكرر قد يقلل تقييمه.'
                          : 'Veteran Curve: Regular minutes preserve peak rating; prolonged bench time risks decline.'
                        : language === 'ar'
                        ? 'في أوج عطائه: التألق والأهداف يرفعان طاقاته الأساسية تلقائياً بعد المباريات.'
                        : 'Prime Years: Strong match ratings and goals trigger automatic stat upgrades.'}
                    </p>
                  </div>

                  {/* Core 6 Stats Snapshot */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {(
                      [
                        ['PAC', selectedSenior.pace],
                        ['SHO', selectedSenior.shooting],
                        ['PAS', selectedSenior.passing],
                        ['DRI', selectedSenior.dribbling],
                        ['DEF', selectedSenior.defending],
                        ['PHY', selectedSenior.physical]
                      ] as const
                    ).map(([label, val]) => (
                      <div key={label} className="p-2.5 rounded-lg bg-black/30 border border-white/10 text-center font-mono">
                        <div className="text-[10px] text-slate-400">{label}</div>
                        <div className={`text-base font-black ${getStatColor(val)}`}>{val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            TAB 3: YOUTH SCOUTS (Worldwide Search · 3 / 6 / 9 Months)
        ================================================================ */}
        {academyTab === 'scouts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT (~40%): 3 Scout Slots & Dispatch Configurator */}
            <div className="lg:col-span-5 space-y-4">
              {/* Scout Slots */}
              <div className="bg-[#111625]/92 border border-white/10 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <Compass className="w-4 h-4 text-[#30d158]" />
                    <span>{language === 'ar' ? 'شبكة كشافي المواهب الشابة' : 'Youth Scouting Network'}</span>
                  </h3>
                  <span className="text-xs font-mono text-[#d4ff00]">
                    €{userTeam.transferBudget}M
                  </span>
                </div>

                <div className="space-y-2">
                  {youthScouts.map(scout => {
                    const isSelected = scout.id === activeScoutSlot?.id;
                    const pct =
                      scout.totalDays > 0
                        ? Math.round(((scout.totalDays - scout.remainingDays) / scout.totalDays) * 100)
                        : 0;
                    return (
                      <button
                        key={scout.id}
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setSelectedScoutId(scout.id);
                        }}
                        className={`w-full p-3 rounded-xl border text-start transition-all cursor-pointer space-y-2 ${
                          isSelected
                            ? 'bg-[#30d158]/14 border-[#30d158]'
                            : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-black text-white">
                              {language === 'ar' ? scout.scoutNameAr : scout.scoutName}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                              <span>
                                {language === 'ar' ? 'التقييم' : 'Judgment'}: {'★'.repeat(scout.judgmentStars)}
                              </span>
                            </div>
                          </div>

                          <div className="text-end">
                            {scout.status === 'scouting' ? (
                              <span className="text-[11px] font-bold text-[#d4ff00]">
                                {scout.flag} {language === 'ar' ? scout.countryNameAr : scout.countryNameEn} · {scout.durationMonths}{' '}
                                {language === 'ar' ? 'ش' : 'mo'}
                              </span>
                            ) : scout.status === 'completed' ? (
                              <span className="text-[11px] font-bold text-[#30d158]">
                                {scout.flag} {language === 'ar' ? 'مكتمل' : 'Completed'} ({scout.discoveredPlayers.length})
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400">
                                {language === 'ar' ? 'متاح للإرسال' : 'Ready to Dispatch'}
                              </span>
                            )}
                          </div>
                        </div>

                        {scout.status === 'scouting' && (
                          <div className="space-y-1">
                            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full bg-[#30d158] transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                              <span>
                                {language === 'ar'
                                  ? `متبقي ${scout.remainingDays} أيام (${scout.discoveredPlayers.length} مواهب مرصودة)`
                                  : `${scout.remainingDays}d remaining (${scout.discoveredPlayers.length} found)`}
                              </span>
                              <span>{pct}%</span>
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dispatch Setup Form */}
              <div className="bg-[#111625]/92 border border-white/10 rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-white flex items-center gap-2">
                    <Globe className="w-4 h-4 text-sky-400" />
                    <span>
                      {language === 'ar'
                        ? `إرسال ${activeScoutSlot?.scoutNameAr || 'الكشاف'}`
                        : `Send ${activeScoutSlot?.scoutName || 'Scout'}`}
                    </span>
                  </h4>
                  <span className="text-xs text-slate-300 font-semibold">
                    {selectedCountry.flag}{' '}
                    {language === 'ar' ? selectedCountry.nameAr : selectedCountry.nameEn}
                  </span>
                </div>

                {/* Search + Region Filter for All World Countries */}
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={countrySearch}
                      onChange={e => setCountrySearch(e.target.value)}
                      placeholder={language === 'ar' ? 'ابحث عن أي دولة في العالم...' : 'Search any country worldwide...'}
                      className="w-full ps-8 pe-3 py-2 rounded-lg bg-black/40 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#30d158]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedRegion('all')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                        selectedRegion === 'all'
                          ? 'bg-[#30d158] text-black'
                          : 'bg-white/8 text-slate-300 hover:bg-white/15'
                      }`}
                    >
                      {language === 'ar' ? 'كل العالم' : 'All World'}
                    </button>
                    {WORLD_REGIONS_META.map(reg => (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => setSelectedRegion(reg.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                          selectedRegion === reg.id
                            ? 'bg-[#30d158] text-black'
                            : 'bg-white/8 text-slate-300 hover:bg-white/15'
                        }`}
                      >
                        {language === 'ar' ? reg.nameAr : reg.nameEn}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 max-h-40 overflow-y-auto p-1 bg-black/25 rounded-lg border border-white/10">
                    {filteredCountries.map(country => {
                      const active = country.code === selectedCountryCode;
                      return (
                        <button
                          key={country.code}
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            setSelectedCountryCode(country.code);
                          }}
                          className={`px-2 py-1.5 rounded-md text-start text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors truncate ${
                            active
                              ? 'bg-[#30d158]/25 border border-[#30d158] text-white'
                              : 'hover:bg-white/10 text-slate-300 border border-transparent'
                          }`}
                        >
                          <span className="shrink-0">{country.flag}</span>
                          <span className="truncate">
                            {language === 'ar' ? country.nameAr : country.nameEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dedicated 3 / 6 / 9 Months Duration Picker */}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#d4ff00]" />
                    <span>{language === 'ar' ? 'مدة مهمة الاستكشاف' : 'Scouting Duration'}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {SCOUT_MISSION_OPTIONS.map(opt => {
                      const active = selectedDuration === opt.months;
                      return (
                        <button
                          key={opt.months}
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            setSelectedDuration(opt.months);
                          }}
                          className={`p-2.5 rounded-lg border text-center cursor-pointer transition-all ${
                            active
                              ? 'bg-[#30d158]/20 border-[#30d158] text-white'
                              : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          <div className="text-xs font-black">
                            {language === 'ar' ? opt.labelAr : opt.labelEn}
                          </div>
                          <div className="text-[10px] font-mono text-[#d4ff00] mt-0.5">
                            €{opt.baseCost}M
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Position Focus */}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-200">
                    {language === 'ar' ? 'المركز المطلوب' : 'Position Focus'}
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      [
                        ['ANY', 'الكل', 'Any'],
                        ['GK', 'حارس', 'GK'],
                        ['DEF', 'دفاع', 'DEF'],
                        ['MID', 'وسط', 'MID'],
                        ['ATT', 'هجوم', 'ATT']
                      ] as const
                    ).map(([posKey, ar, en]) => (
                      <button
                        key={posKey}
                        type="button"
                        onClick={() => setSelectedPositionFocus(posKey)}
                        className={`py-1.5 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                          selectedPositionFocus === posKey
                            ? 'bg-sky-400 text-black'
                            : 'bg-white/8 text-slate-300 hover:bg-white/15'
                        }`}
                      >
                        {language === 'ar' ? ar : en}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={userTeam.transferBudget < durationOption.baseCost}
                  onClick={() => {
                    if (!activeScoutSlot) return;
                    onDispatchYouthScout(
                      activeScoutSlot.id,
                      selectedCountryCode,
                      selectedDuration,
                      selectedPositionFocus
                    );
                    showToast(
                      language === 'ar'
                        ? `انطلق ${activeScoutSlot.scoutNameAr} إلى ${selectedCountry.nameAr} لمدة ${durationOption.labelAr}!`
                        : `${activeScoutSlot.scoutName} dispatched to ${selectedCountry.nameEn} for ${durationOption.labelEn}!`
                    );
                  }}
                  className="w-full py-2.5 rounded-lg bg-[#30d158] hover:bg-[#d4ff00] disabled:bg-slate-700 disabled:text-slate-400 text-black text-xs font-black cursor-pointer transition-colors"
                >
                  {language === 'ar'
                    ? `إرسال الكشاف إلى ${selectedCountry.nameAr} (${durationOption.labelAr} · €${durationOption.baseCost}M)`
                    : `Dispatch Scout to ${selectedCountry.nameEn} (${durationOption.labelEn} · €${durationOption.baseCost}M)`}
                </button>
              </div>
            </div>

            {/* RIGHT (~60%): Scout Reports & Discovered Wonderkids */}
            <div className="lg:col-span-7 bg-[#111625]/92 border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-base font-black text-white">
                    {language === 'ar'
                      ? `تقارير الكشاف: ${activeScoutSlot?.scoutNameAr || ''}`
                      : `Scout Reports: ${activeScoutSlot?.scoutName || ''}`}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {activeScoutSlot?.status === 'scouting'
                      ? language === 'ar'
                        ? `يبحث الآن في ${activeScoutSlot.countryNameAr} (${activeScoutSlot.durationMonths} شهور) — تصل المواهب تلقائياً مع تقدّم الأيام`
                        : `Scouting ${activeScoutSlot.countryNameEn} (${activeScoutSlot.durationMonths} months) — new prospects arrive as days advance`
                      : language === 'ar'
                        ? 'ضم أفضل المواهب المكتشفة إلى فريق الشباب الخاص بناديك'
                        : 'Sign discovered prospects directly into your Youth Academy squad'}
                  </p>
                </div>
              </div>

              {(!activeScoutSlot || activeScoutSlot.discoveredPlayers.length === 0) ? (
                <div className="py-16 text-center space-y-2">
                  <Globe className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-sm text-slate-400">
                    {language === 'ar'
                      ? 'اختر دولة ومدة (3 أو 6 أو 9 شهور) وأرسل الكشاف لاكتشاف المواهب الشابة.'
                      : 'Select a country and duration (3, 6, or 9 months), then dispatch a scout to discover young talents.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[580px] overflow-y-auto pe-1">
                  {activeScoutSlot.discoveredPlayers.map(prospect => (
                    <div
                      key={prospect.id}
                      className="p-3.5 rounded-xl bg-white/[0.04] border border-white/12 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-lg bg-[#182034] border border-white/10 overflow-hidden shrink-0 flex items-end justify-center">
                            <PlayerAvatar alt={prospect.lastName} className="w-10 h-10" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-black text-white truncate">
                              {prospect.flag} {prospect.firstName} {prospect.lastName}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              {prospect.position} · {language === 'ar' ? `العمر ${prospect.age}` : `Age ${prospect.age}`}
                            </div>
                          </div>
                        </div>

                        <div className="text-end font-mono tabular-nums">
                          <div className={`text-lg font-black leading-none ${getStatColor(prospect.overall)}`}>
                            {prospect.overall}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-1">
                            POT {prospect.potentialMin}-{prospect.potentialMax}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[10px] font-mono bg-black/30 rounded-lg p-2">
                        <div>PAC {prospect.pace}</div>
                        <div>SHO {prospect.shooting}</div>
                        <div>PAS {prospect.passing}</div>
                        <div>DRI {prospect.dribbling}</div>
                        <div>DEF {prospect.defending}</div>
                        <div>PHY {prospect.physical}</div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSignScoutedYouth(activeScoutSlot.id, prospect.id);
                            setSelectedYouthId(prospect.id);
                            showToast(
                              language === 'ar'
                                ? `تم ضم ${prospect.firstName} ${prospect.lastName} إلى فريق الشباب!`
                                : `Signed ${prospect.firstName} ${prospect.lastName} to Youth Squad!`
                            );
                          }}
                          className="flex-1 py-2 rounded-lg bg-[#30d158] hover:bg-[#d4ff00] text-black text-xs font-black cursor-pointer transition-colors"
                        >
                          {language === 'ar' ? 'ضم للأكاديمية' : 'Sign to Academy'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDismissScoutedYouth(activeScoutSlot.id, prospect.id)}
                          className="px-3 py-2 rounded-lg bg-white/8 hover:bg-rose-500/25 text-slate-300 hover:text-rose-300 text-xs font-bold cursor-pointer transition-colors"
                        >
                          {language === 'ar' ? 'رفض' : 'Dismiss'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
