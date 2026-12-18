import React, { useState, useRef, useEffect } from 'react';
import {
  Team,
  Player,
  Formation,
  Mentality,
  PlayStyle,
  Tactics,
  Position,
  PitchCoordinate
} from '../types/game';
import { soundService } from '../services/sound';
import { PlayerAvatar } from './PlayerAvatar';
import { TacticsEditorView } from './TacticsEditorView';
import {
  FORMATION_SLOTS,
  getFormationDefaultCoords
} from '../utils/formationSlots';
import {
  Activity,
  X,
  RotateCcw,
  Check,
  Zap,
  ArrowLeftRight,
  SlidersHorizontal,
  Shield,
  Award,
  Star,
  Crosshair,
  Lock,
  Unlock,
  Move,
  HeartPulse
} from 'lucide-react';

interface Props {
  userTeam: Team;
  onUpdateTactics: (newTactics: Tactics) => void;
  onSwapPlayers: (player1Id: string, player2Id: string) => void;
  onAutoAlignSquad?: (
    pickBestFromFullSquad?: boolean,
    priorityMode?: 'overall' | 'fitness',
    preserveFreeForm?: boolean
  ) => void;
  language: 'ar' | 'en';
}

function getRoleLabel(pos: Position, language: 'ar' | 'en'): string {
  const map: Record<Position, { ar: string; en: string }> = {
    GK: { ar: 'حارس مرمى', en: 'Sweeper Keeper' },
    CB: { ar: 'مدافع قلب', en: 'Defender' },
    LB: { ar: 'ظهير أيسر', en: 'Wingback' },
    RB: { ar: 'ظهير أيمن', en: 'Wingback' },
    DMF: { ar: 'محور ارتكاز', en: 'Holding' },
    CMF: { ar: 'وسط محوري', en: 'Box-to-Box' },
    AMF: { ar: 'صانع ألعاب', en: 'Playmaker' },
    LMF: { ar: 'جناح أيسر', en: 'Wide Mid.' },
    RMF: { ar: 'جناح أيمن', en: 'Wide Mid.' },
    LWF: { ar: 'مهاجم جناح', en: 'Inside Forw.' },
    RWF: { ar: 'مهاجم جناح', en: 'Inside Forw.' },
    SS: { ar: 'مهاجم ثانٍ', en: 'Shadow Striker' },
    CF: { ar: 'رأس حربة', en: 'Poacher' }
  };
  return language === 'ar' ? map[pos]?.ar || pos : map[pos]?.en || pos;
}

function getStatColor(val: number): string {
  if (val >= 82) return 'text-[#30d158]';
  if (val >= 72) return 'text-[#a3e635]';
  if (val >= 60) return 'text-amber-400';
  return 'text-rose-400';
}

export const SquadTactics: React.FC<Props> = ({
  userTeam,
  onUpdateTactics,
  onSwapPlayers,
  onAutoAlignSquad,
  language
}) => {
  const starting11 = (userTeam?.players || []).slice(0, 11);
  const bench = (userTeam?.players || []).slice(11);

  const [subTab, setSubTab] = useState<'squad' | 'tactics' | 'assignments'>('squad');
  const [pitchView, setPitchView] = useState<'with_ball' | 'without_ball'>('without_ball');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    starting11[starting11.length - 1]?.id || starting11[0]?.id || ''
  );
  const [swapSourceId, setSwapSourceId] = useState<string | null>(null);
  const [editingRolePlayer, setEditingRolePlayer] = useState<{ player: Player; index: number } | null>(null);
  const [isEditUnlocked, setIsEditUnlocked] = useState<boolean>(false);
  const [lockNotice, setLockNotice] = useState<boolean>(false);
  const [injuryNotice, setInjuryNotice] = useState<string | null>(null);
  const [lineupNotice, setLineupNotice] = useState<{
    type: 'fitness' | 'best';
    text: string;
  } | null>(null);
  const lineupNoticeTimerRef = useRef<number | null>(null);

  const showLineupNotice = (type: 'fitness' | 'best', text: string) => {
    setLineupNotice({ type, text });
    if (lineupNoticeTimerRef.current) {
      window.clearTimeout(lineupNoticeTimerRef.current);
    }
    lineupNoticeTimerRef.current = window.setTimeout(() => {
      setLineupNotice(null);
    }, 2800);
  };

  const triggerLockNotice = () => {
    soundService.playKick();
    setLockNotice(true);
    window.setTimeout(() => setLockNotice(false), 2400);
  };

  const trySafeSwap = (id1: string, id2: string): boolean => {
    const allPlayers = userTeam?.players || [];
    const idx1 = allPlayers.findIndex(p => p.id === id1);
    const idx2 = allPlayers.findIndex(p => p.id === id2);
    if (idx1 === -1 || idx2 === -1) return false;
    const p1 = allPlayers[idx1];
    const p2 = allPlayers[idx2];
    const p1Inj = Boolean(p1?.injury && p1.injury.matchesRemaining > 0);
    const p2Inj = Boolean(p2?.injury && p2.injury.matchesRemaining > 0);
    if ((p1Inj && idx2 < 11) || (p2Inj && idx1 < 11)) {
      const injPlayer = p1Inj ? p1 : p2;
      const rem = injPlayer.injury?.matchesRemaining || 1;
      soundService.playKick();
      setInjuryNotice(
        language === 'ar'
          ? `🚑 لا يمكن إشراك ${injPlayer.nameAr} في التشكيلة الأساسية — مصاب (${injPlayer.injury?.typeAr || ''} · متبقي ${rem} ${rem === 1 ? 'مباراة' : 'مباريات'})`
          : `🚑 Cannot start ${injPlayer.name} — injured (${injPlayer.injury?.typeEn || ''}, ${rem} ${rem === 1 ? 'match' : 'matches'} left)`
      );
      window.setTimeout(() => setInjuryNotice(null), 3200);
      return false;
    }
    onSwapPlayers(id1, id2);
    soundService.playSuccess();
    return true;
  };

  // Dragging state: tactical coordinate dragging (when unlocked) + direct drag-to-swap (default & bench)
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [currentPositions, setCurrentPositions] = useState<{ [key: number]: PitchCoordinate }>({});
  const [swapDragState, setSwapDragState] = useState<{
    player: Player;
    x: number;
    y: number;
    targetId: string | null;
  } | null>(null);

  const pitchRef = useRef<HTMLDivElement>(null);
  const dragMetaRef = useRef<{ idx: number; startX: number; startY: number; moved: boolean } | null>(null);
  const swapDragMetaRef = useRef<{
    player: Player;
    startX: number;
    startY: number;
    moved: boolean;
    targetId: string | null;
  } | null>(null);
  const justDraggedRef = useRef<boolean>(false);
  const currentPositionsRef = useRef<{ [key: number]: PitchCoordinate }>({});

  const tactics: Tactics = userTeam?.tactics || {
    formation: '4-3-3',
    mentality: 'balanced',
    playStyle: 'possession',
    pressingHigh: false,
    tempo: 'standard'
  };

  useEffect(() => {
    currentPositionsRef.current = currentPositions;
  }, [currentPositions]);

  useEffect(() => {
    const saved = tactics.customPitchPositions;
    const defaults = getFormationDefaultCoords(tactics.formation);
    if (tactics.isFreeFormMode && saved && Object.keys(saved).length >= 11) {
      setCurrentPositions(saved);
      currentPositionsRef.current = saved;
    } else {
      setCurrentPositions(defaults);
      currentPositionsRef.current = defaults;
    }
  }, [tactics.formation, tactics.isFreeFormMode, tactics.customPitchPositions]);

  const activePlayer =
    (userTeam?.players || []).find(p => p.id === selectedPlayerId) ||
    starting11[starting11.length - 1] ||
    starting11[0] ||
    null;

  const getContextualRoles = (top: number, left: number, isGK: boolean): Position[] => {
    if (isGK) return ['GK'];
    if (top > 65) {
      if (left < 30) return ['LB', 'CB'];
      if (left > 70) return ['RB', 'CB'];
      return ['CB', 'DMF'];
    }
    if (top > 45) {
      if (left < 30) return ['LMF', 'LB', 'CMF'];
      if (left > 70) return ['RMF', 'RB', 'CMF'];
      return ['DMF', 'CMF', 'AMF'];
    }
    if (top > 25) {
      if (left < 30) return ['LWF', 'LMF', 'AMF'];
      if (left > 70) return ['RWF', 'RMF', 'AMF'];
      return ['AMF', 'CMF', 'SS'];
    }
    if (left < 30) return ['LWF', 'SS', 'CF'];
    if (left > 70) return ['RWF', 'SS', 'CF'];
    return ['CF', 'SS', 'AMF'];
  };

  const handleAssignRole = (player: Player, newRole: Position) => {
    soundService.playSuccess();
    const updatedRoles = {
      ...(tactics.customPlayerRoles || {}),
      [player.id]: newRole
    };
    onUpdateTactics({
      ...tactics,
      customPlayerRoles: updatedRoles
    });
    setEditingRolePlayer(null);
  };

  const getPointerXY = (e: React.MouseEvent | React.TouchEvent) => {
    if ('touches' in e && e.touches[0]) {
      return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    if ('clientX' in e) {
      return { x: e.clientX, y: e.clientY };
    }
    return { x: 0, y: 0 };
  };

  const findSwapTargetIdAtPoint = (clientX: number, clientY: number, sourceId: string): string | null => {
    const els = document.elementsFromPoint(clientX, clientY);
    for (const el of els) {
      const targetEl = (el as HTMLElement).closest?.('[data-swap-player-id]') as HTMLElement | null;
      const targetId = targetEl?.getAttribute('data-swap-player-id');
      if (targetId && targetId !== sourceId) {
        return targetId;
      }
    }
    return null;
  };

  const handleStartSwapDrag = (e: React.MouseEvent | React.TouchEvent, player: Player) => {
    if (swapSourceId) return;
    if ('button' in e && e.button !== 0) return;
    const { x, y } = getPointerXY(e);
    swapDragMetaRef.current = {
      player,
      startX: x,
      startY: y,
      moved: false,
      targetId: null
    };
  };

  const handleStartDrag = (e: React.MouseEvent | React.TouchEvent, idx: number, player: Player) => {
    if (swapSourceId) return;
    if (!isEditUnlocked) {
      handleStartSwapDrag(e, player);
      return;
    }
    e.stopPropagation();
    const { x, y } = getPointerXY(e);
    dragMetaRef.current = { idx, startX: x, startY: y, moved: false };
  };

  const handlePointerMove = (clientX: number, clientY: number) => {
    const swapMeta = swapDragMetaRef.current;
    if (swapMeta) {
      if (!swapMeta.moved) {
        const dist = Math.hypot(clientX - swapMeta.startX, clientY - swapMeta.startY);
        if (dist < 8) return;
        swapMeta.moved = true;
      }
      const targetId = findSwapTargetIdAtPoint(clientX, clientY, swapMeta.player.id);
      swapMeta.targetId = targetId;
      setSwapDragState({
        player: swapMeta.player,
        x: clientX,
        y: clientY,
        targetId
      });
      return;
    }

    const meta = dragMetaRef.current;
    if (!meta || !pitchRef.current) return;

    if (!meta.moved) {
      const dist = Math.hypot(clientX - meta.startX, clientY - meta.startY);
      if (dist < 8) return;
      meta.moved = true;
      setDraggingIdx(meta.idx);
    }

    const rect = pitchRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    let leftPercent = (x / rect.width) * 100;
    let topPercent = (y / rect.height) * 100;

    leftPercent = Math.max(10, Math.min(90, leftPercent));
    topPercent = Math.max(8, Math.min(91, topPercent));

    setCurrentPositions(prev => {
      const next = {
        ...prev,
        [meta.idx]: {
          top: Math.round(topPercent),
          left: Math.round(leftPercent)
        }
      };
      currentPositionsRef.current = next;
      return next;
    });
  };

  const handleEndDrag = (finalX?: number, finalY?: number) => {
    const swapMeta = swapDragMetaRef.current;
    if (swapMeta) {
      swapDragMetaRef.current = null;
      setSwapDragState(null);

      if (swapMeta.moved) {
        justDraggedRef.current = true;
        setTimeout(() => {
          justDraggedRef.current = false;
        }, 80);

        const resolvedTargetId =
          typeof finalX === 'number' && typeof finalY === 'number'
            ? findSwapTargetIdAtPoint(finalX, finalY, swapMeta.player.id) || swapMeta.targetId
            : swapMeta.targetId;

        if (resolvedTargetId && resolvedTargetId !== swapMeta.player.id) {
          if (trySafeSwap(swapMeta.player.id, resolvedTargetId)) {
            setSelectedPlayerId(swapMeta.player.id);
          }
        }
      }
      return;
    }

    const meta = dragMetaRef.current;
    if (!meta) return;
    dragMetaRef.current = null;
    setDraggingIdx(null);

    if (meta.moved) {
      justDraggedRef.current = true;
      setTimeout(() => {
        justDraggedRef.current = false;
      }, 60);
      soundService.playClick();
      onUpdateTactics({
        ...tactics,
        isFreeFormMode: true,
        customPitchPositions: { ...currentPositionsRef.current }
      });
    }
  };

  useEffect(() => {
    const onWindowMouseMove = (ev: MouseEvent) => {
      if (dragMetaRef.current || swapDragMetaRef.current) {
        handlePointerMove(ev.clientX, ev.clientY);
      }
    };
    const onWindowTouchMove = (ev: TouchEvent) => {
      if ((dragMetaRef.current || swapDragMetaRef.current) && ev.touches[0]) {
        if (swapDragMetaRef.current?.moved || dragMetaRef.current?.moved) {
          ev.preventDefault();
        }
        handlePointerMove(ev.touches[0].clientX, ev.touches[0].clientY);
      }
    };
    const onWindowMouseUp = (ev: MouseEvent) => {
      if (dragMetaRef.current || swapDragMetaRef.current) {
        handleEndDrag(ev.clientX, ev.clientY);
      }
    };
    const onWindowTouchEnd = (ev: TouchEvent) => {
      if (dragMetaRef.current || swapDragMetaRef.current) {
        const touch = ev.changedTouches[0];
        handleEndDrag(touch?.clientX, touch?.clientY);
      }
    };
    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
    window.addEventListener('mouseup', onWindowMouseUp);
    window.addEventListener('touchend', onWindowTouchEnd);
    return () => {
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('touchmove', onWindowTouchMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
      window.removeEventListener('touchend', onWindowTouchEnd);
    };
  });

  const handlePlayerClick = (player: Player) => {
    if (justDraggedRef.current) return;
    soundService.playClick();
    if (swapSourceId) {
      if (swapSourceId !== player.id) {
        trySafeSwap(swapSourceId, player.id);
      }
      setSwapSourceId(null);
      setSelectedPlayerId(player.id);
    } else {
      setSelectedPlayerId(player.id);
    }
  };

  const resetToPresetFormation = (form: Formation) => {
    if (!isEditUnlocked) {
      triggerLockNotice();
      return;
    }
    soundService.playClick();
    const coords = getFormationDefaultCoords(form);
    setCurrentPositions(coords);
    currentPositionsRef.current = coords;
    onUpdateTactics({
      ...tactics,
      formation: form,
      isFreeFormMode: false,
      customPitchPositions: undefined
    });
  };

  // Compute subtle form bonus (+1..+7) for EA FC green bonus indicators
  const formBonus = (player: Player) =>
    player.form === 'excellent' ? 6 : player.form === 'good' ? 3 : 0;

  return (
    <div
      className="min-h-[calc(100vh-80px)] bg-transparent px-4 md:px-7 py-5 font-['Readex_Pro',sans-serif] select-none"
    >
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Top FC Team Management Header & Sub-Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-6">
            <h1 className="text-lg md:text-xl font-black text-white font-['Chakra_Petch',sans-serif] tracking-wide">
              {language === 'ar' ? 'إدارة الفريق' : 'Team Management'}
            </h1>

            <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-xl p-1">
              {[
                { id: 'squad' as const, ar: 'التشكيلة', en: 'Squad' },
                { id: 'tactics' as const, ar: 'التكتيك', en: 'Tactics' },
                { id: 'assignments' as const, ar: 'الأدوار', en: 'Assignments' }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setSubTab(tab.id);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    subTab === tab.id
                      ? 'bg-white text-black shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {language === 'ar' ? tab.ar : tab.en}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Formation Switcher + Free-form Reset (Squad & Assignments) */}
          {subTab !== 'tactics' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(['4-3-3', '4-2-3-1', '3-5-2', '4-4-2', '5-3-2'] as Formation[]).map((form, idx) => {
              const focusBgClass =
                idx === 0
                  ? 'no-glass bg-[#d9d9d9]'
                  : idx === 2
                  ? 'no-glass bg-[#f2e9e9]'
                  : 'no-glass bg-[#ffffff]';
              return (
                <button
                  key={form}
                  type="button"
                  onClick={() => resetToPresetFormation(form)}
                  className={`px-2.5 py-1 text-xs font-mono font-bold rounded-lg border transition-all cursor-pointer ${focusBgClass} ${
                    tactics.formation === form && !tactics.isFreeFormMode
                      ? 'text-black border-[#30d158]'
                      : !isEditUnlocked
                      ? 'text-slate-500 border-white/5'
                      : 'text-slate-300 border-white/10 hover:border-white/30'
                  }`}
                >
                  {form}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setLockNotice(false);
                setIsEditUnlocked(prev => {
                  const next = !prev;
                  if (!next) {
                    dragMetaRef.current = null;
                    setDraggingIdx(null);
                    setEditingRolePlayer(null);
                  }
                  return next;
                });
              }}
              className={`px-3 py-1 text-[11px] font-bold rounded-lg border flex items-center gap-1.5 cursor-pointer transition-all ${
                isEditUnlocked
                  ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                  : lockNotice
                  ? 'bg-amber-500/30 text-amber-200 border-amber-400 animate-pulse'
                  : 'bg-[#121721] text-slate-200 border-white/15 hover:border-amber-400/50'
              }`}
              title={
                isEditUnlocked
                  ? language === 'ar'
                    ? 'قفل أماكن اللاعبين ومنع التحريك'
                    : 'Lock player positions'
                  : language === 'ar'
                    ? 'تفعيل حرية تحريك اللاعبين وتغيير المراكز'
                    : 'Unlock free movement & position changes'
              }
            >
              {isEditUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-amber-400" />}
              <span>
                {isEditUnlocked
                  ? language === 'ar'
                    ? 'حرية التحريك مفعّلة · اضغط للقفل'
                    : 'Free Move ON · Lock'
                  : language === 'ar'
                    ? 'تحريك وتغيير المراكز'
                    : 'Unlock Move & Roles'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => resetToPresetFormation(tactics.formation)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg border border-white/10 bg-[#121721] flex items-center gap-1 cursor-pointer ${
                isEditUnlocked ? 'text-slate-400 hover:text-white' : 'text-slate-600'
              }`}
              title={language === 'ar' ? 'إعادة ضبط التشكيل' : 'Reset formation'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {onAutoAlignSquad && (
              <button
                type="button"
                onClick={() => {
                  if (!isEditUnlocked) {
                    triggerLockNotice();
                    return;
                  }
                  soundService.playSuccess();
                  onAutoAlignSquad(true);
                }}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border flex items-center gap-1 cursor-pointer transition-colors no-glass bg-[#ffffff] ${
                  isEditUnlocked
                    ? 'border-[#30d158]/40 text-[#30d158] hover:bg-[#30d158] hover:text-black'
                    : 'border-white/5 text-slate-500'
                }`}
                title={language === 'ar' ? 'تثبيت كل لاعب في مركزه الأساسي' : 'Auto-fit every player in position'}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>{language === 'ar' ? 'تثبيت المراكز' : 'Auto-Fit'}</span>
              </button>
            )}
          </div>
          )}
        </div>

        {lockNotice && !isEditUnlocked && (
          <div className="bg-amber-400/15 border border-amber-400/50 text-amber-200 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              {language === 'ar'
                ? 'التشكيلة مقفولة لحماية أماكن اللاعبين — اضغط زر «تحريك وتغيير المراكز» لتعديل أماكن اللاعبين أو التشكيل.'
                : 'Formation is locked — tap "Unlock Move & Roles" to move players or edit positions.'}
            </span>
          </div>
        )}

        {injuryNotice && (
          <div className="bg-rose-500/20 border border-rose-400/60 text-rose-100 text-xs font-bold px-4 py-2.5 rounded-xl flex items-center justify-between gap-2 shadow-lg">
            <span>{injuryNotice}</span>
            <button
              type="button"
              onClick={() => setInjuryNotice(null)}
              className="p-1 rounded-lg hover:bg-white/10 text-rose-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* SUB-TAB 1: SQUAD VIEW (Exact FC Team Management Layout) */}
        {subTab === 'squad' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT (~60%): Tactical Pitch + Substitutes Panel */}
            <div className="lg:col-span-7 space-y-4">
              {/* Quick Auto-Lineup Controls: Best Fitness & Best XI */}
              {onAutoAlignSquad && (() => {
                const xiCount = Math.max(1, starting11.length);
                const avgFitness = Math.round(
                  starting11.reduce((sum, p) => sum + (p.stamina ?? 85), 0) / xiCount
                );
                const avgOverall = Math.round(
                  starting11.reduce((sum, p) => sum + p.overall, 0) / xiCount
                );
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
                    <div className="flex items-center gap-2 text-xs text-slate-300 font-mono tabular-nums">
                      <span>
                        {language === 'ar' ? `متوسط الاستشفاء ${avgFitness}%` : `Avg Fitness ${avgFitness}%`}
                      </span>
                      <span aria-hidden="true" className="text-slate-500">·</span>
                      <span>
                        {language === 'ar' ? `متوسط التقييم ${avgOverall}` : `Avg OVR ${avgOverall}`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSwapSourceId(null);
                          soundService.playSuccess();
                          onAutoAlignSquad(true, 'fitness', true);
                          showLineupNotice(
                            'fitness',
                            language === 'ar'
                              ? 'تم تغيير التشكيلة تلقائياً باللاعبين الأعلى استشفاءً وجاهزية في كل مركز.'
                              : 'Swapped lineup automatically to the highest-recovery fit players in each role.'
                          );
                        }}
                        className="min-h-[40px] px-4 py-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 hover:bg-emerald-500 hover:text-black text-emerald-200 text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <HeartPulse className="w-4 h-4 shrink-0" />
                        <span>{language === 'ar' ? 'تغيير بأعلى استشفاء' : 'Best Fitness'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSwapSourceId(null);
                          soundService.playSuccess();
                          onAutoAlignSquad(true, 'overall', true);
                          showLineupNotice(
                            'best',
                            language === 'ar'
                              ? 'تم وضع أفضل تشكيل متاح بأعلى تقييم في كل مركز.'
                              : 'Best XI applied with the highest-rated healthy players in each role.'
                          );
                        }}
                        className="min-h-[40px] px-4 py-2 rounded-xl border border-amber-400/45 bg-amber-400/15 hover:bg-amber-400 hover:text-black text-amber-200 text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <Award className="w-4 h-4 shrink-0" />
                        <span>{language === 'ar' ? 'أفضل تشكيل' : 'Best XI'}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {lineupNotice && (
                <div
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
                    lineupNotice.type === 'fitness'
                      ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
                      : 'bg-amber-400/15 border-amber-400/45 text-amber-200'
                  }`}
                >
                  <span>{lineupNotice.text}</span>
                  <button
                    type="button"
                    onClick={() => setLineupNotice(null)}
                    className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Swap active prompt banner */}
              {swapSourceId && (
                <div className="bg-[#30d158] text-black font-black text-xs px-4 py-2 rounded-xl flex items-center justify-between shadow-lg">
                  <div className="flex items-center gap-2">
                    <ArrowLeftRight className="w-4 h-4" />
                    <span>
                      {language === 'ar'
                        ? 'اختر أي لاعب في الملعب أو دكة البدلاء لإتمام التبديل الفوري'
                        : 'Select any starter or substitute to complete swap'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSwapSourceId(null)}
                    className="px-2 py-0.5 bg-black/15 rounded text-[11px] cursor-pointer"
                  >
                    {language === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              )}

              {/* Charcoal Perspective Tactical Pitch */}
              <div className="relative rounded-2xl border border-white/10 bg-gradient-to-b from-[#171c23] via-[#12171d] to-[#0d1117] p-3 md:p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden">
                {/* Perspective Trapezoid SVG Pitch Lines */}
                <div
                  ref={pitchRef}
                  className="relative h-[430px] sm:h-[470px] w-full touch-none select-none"
                >
                  <svg
                    viewBox="0 0 800 480"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <defs>
                      <linearGradient id="pitchSurface" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1b2128" stopOpacity="0.95" />
                        <stop offset="100%" stopColor="#10151b" stopOpacity="0.98" />
                      </linearGradient>
                    </defs>
                    {/* Trapezoid outer boundary */}
                    <polygon
                      points="70,18 730,18 788,452 12,452"
                      fill="url(#pitchSurface)"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="2"
                    />
                    {/* Subtle horizontal turf stripes */}
                    <line x1="56" y1="110" x2="744" y2="110" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                    <line x1="34" y1="330" x2="766" y2="330" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                    {/* Halfway Line */}
                    <line x1="42" y1="224" x2="758" y2="224" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                    {/* Center Circle (perspective ellipse) */}
                    <ellipse cx="400" cy="224" rx="88" ry="44" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                    <circle cx="400" cy="224" r="3" fill="rgba(255,255,255,0.35)" />
                    {/* Top Penalty Box */}
                    <polygon
                      points="240,18 560,18 575,92 225,92"
                      fill="none"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="2"
                    />
                    <polygon
                      points="325,18 475,18 482,46 318,46"
                      fill="none"
                      stroke="rgba(255,255,255,0.18)"
                      strokeWidth="1.5"
                    />
                    {/* Bottom Penalty Box */}
                    <polygon
                      points="210,366 590,366 610,452 190,452"
                      fill="none"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="2"
                    />
                    <polygon
                      points="310,416 490,416 498,452 302,452"
                      fill="none"
                      stroke="rgba(255,255,255,0.18)"
                      strokeWidth="1.5"
                    />
                  </svg>

                  {/* 11 Starting Players with Portrait + Green Bar + OVR + Name Pill */}
                  {starting11.map((player, idx) => {
                    const defaultCoords = getFormationDefaultCoords(tactics.formation);
                    const coord =
                      currentPositions[idx] ||
                      defaultCoords[idx] ||
                      { top: 50, left: 50 };
                    const slotRole = FORMATION_SLOTS[tactics.formation]?.[idx]?.role;
                    const isDragging = draggingIdx === idx;
                    const isSwapDraggingSource = swapDragState?.player.id === player.id;
                    const isSwapDropTarget = swapDragState?.targetId === player.id;
                    const isSelected = activePlayer?.id === player.id;
                    const isSwapping = swapSourceId === player.id;
                    const effectiveRole = tactics.customPlayerRoles?.[player.id] || player.position;

                    // Keep players squarely at their true tactical coordinates in default view
                    const ballShift =
                      idx === 0 ? 0 : pitchView === 'with_ball' ? -2.5 : 0;
                    const displayTop = Math.max(8, Math.min(91, coord.top + ballShift));
                    void slotRole;

                    return (
                      <div
                        key={player.id}
                        data-swap-player-id={player.id}
                        onMouseDown={e => handleStartDrag(e, idx, player)}
                        onTouchStart={e => handleStartDrag(e, idx, player)}
                        onClick={() => handlePlayerClick(player)}
                        style={{
                          top: `${displayTop}%`,
                          left: `${coord.left}%`,
                          zIndex: isDragging ? 40 : isSwapDropTarget ? 35 : isSelected ? 25 : 10
                        }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing transition-transform flex flex-col items-center group ${
                          isDragging ? 'scale-110' : isSwapDropTarget ? 'scale-115' : 'hover:scale-105'
                        } ${isSwapDraggingSource ? 'opacity-40 scale-95' : ''} ${
                          isSwapDropTarget
                            ? 'ring-2 ring-[#30d158] bg-[#30d158]/25 rounded-2xl p-1 shadow-[0_0_24px_rgba(48,209,88,0.55)]'
                            : isSwapping
                              ? 'ring-2 ring-[#d4ff00] rounded-xl p-0.5'
                              : ''
                        }`}
                      >
                        {/* Top Portrait + OVR */}
                        <div className="relative flex items-end gap-1">
                          <div
                            className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden border ${
                              isSelected
                                ? 'border-white shadow-[0_0_12px_rgba(255,255,255,0.45)] bg-[#1d2533]'
                                : isEditUnlocked
                                  ? 'border-amber-400/70 bg-[#141a24] shadow-[0_0_10px_rgba(251,191,36,0.22)]'
                                  : 'border-white/15 bg-[#141a24]'
                            }`}
                          >
                            <PlayerAvatar
                              alt={player.name}
                              className="w-full h-full"
                            />
                          </div>

                          <span
                            className={`text-[11px] font-mono font-black leading-none mb-0.5 ${
                              isSelected ? 'text-[#30d158]' : 'text-slate-200'
                            }`}
                          >
                            {player.overall}
                          </span>

                          {/* Role badge: editable only when Free Move & Roles is unlocked */}
                          {isEditUnlocked ? (
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                soundService.playClick();
                                setEditingRolePlayer({ player, index: idx });
                              }}
                              className="absolute -top-1 -left-2 px-1 py-[1px] rounded bg-amber-400 border border-amber-200 text-[8px] font-mono font-black text-black hover:bg-[#30d158] transition-colors cursor-pointer shadow"
                              title={language === 'ar' ? 'تغيير المركز' : 'Change role'}
                            >
                              {effectiveRole}
                            </button>
                          ) : (
                            <span className="absolute -top-1 -left-2 px-1 py-[1px] rounded bg-black/80 border border-white/20 text-[8px] font-mono font-bold text-slate-300 pointer-events-none">
                              {effectiveRole}
                            </span>
                          )}
                        </div>

                        {/* Green Stamina / Energy Underline Bar */}
                        <div className="w-12 sm:w-14 h-[3px] bg-black/70 rounded-full overflow-hidden mt-0.5">
                          <div
                            className={`h-full ${
                              player.stamina >= 75
                                ? 'bg-[#30d158]'
                                : player.stamina >= 50
                                ? 'bg-amber-400'
                                : 'bg-rose-500'
                            }`}
                            style={{ width: `${player.stamina}%` }}
                          />
                        </div>

                        {/* Player Name Plate (Bright White Pill when Selected, Clean Label otherwise) */}
                        <div
                          className={`mt-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold truncate max-w-[82px] sm:max-w-[96px] text-center leading-tight transition-all ${
                            isSelected
                              ? 'bg-white text-black shadow-[0_4px_14px_rgba(255,255,255,0.4)]'
                              : 'bg-black/75 text-white/95 border border-white/10'
                          }`}
                        >
                          {language === 'ar' ? player.nameAr : player.name}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Pitch Mode Footer ("Without Ball / With Ball" + Movement Lock status) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      setPitchView(v => (v === 'without_ball' ? 'with_ball' : 'without_ball'));
                    }}
                    className="px-4 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-slate-200 flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#30d158]" />
                    <span>
                      {pitchView === 'without_ball'
                        ? language === 'ar'
                          ? 'بدون كرة · تبديل العرض'
                          : 'Without Ball · Switch View'
                        : language === 'ar'
                        ? 'بالكرة · تبديل العرض'
                        : 'With Ball · Switch View'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      setIsEditUnlocked(prev => {
                        const next = !prev;
                        if (!next) {
                          dragMetaRef.current = null;
                          setDraggingIdx(null);
                          setEditingRolePlayer(null);
                        }
                        return next;
                      });
                    }}
                    className={`px-3 py-1 rounded-full border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                      isEditUnlocked
                        ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300'
                    }`}
                  >
                    {isEditUnlocked ? <Move className="w-3 h-3" /> : <Lock className="w-3 h-3 text-slate-400" />}
                    <span>
                      {isEditUnlocked
                        ? language === 'ar'
                          ? 'اسحب اللاعبين أو اضغط المركز للتعديل · قفل'
                          : 'Drag players or tap role · Lock'
                        : language === 'ar'
                        ? 'اسحب أي لاعب فوق آخر للتبديل · فتح التحريك الحر'
                        : 'Drag to Swap ON · Unlock Movement'}
                    </span>
                  </button>
                </div>
              </div>

              {/* SUBSTITUTES PANEL (Clean 2x4 Grid Directly Below Pitch matching Screenshot) */}
              <div className="rounded-2xl border border-white/10 bg-[#0d1117]/92 p-4 shadow-xl">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-extrabold text-white">
                    {language === 'ar' ? 'البدلاء' : 'Substitutes'}
                  </h2>
                  <span className="text-[11px] font-mono text-[#ffffff] border-none">
                    {bench.length}{' '}
                    {language === 'ar'
                      ? 'لاعبين · اسحب اللاعب فوق آخر للتبديل'
                      : 'Players · Drag onto any player to swap'}
                  </span>
                </div>

                {bench.length === 0 ? (
                  <div className="text-center py-4 text-xs text-slate-500">
                    {language === 'ar'
                      ? 'لا يوجد لاعبون على مقاعد البدلاء حالياً — تعاقد مع لاعبين من سوق الانتقالات'
                      : 'No substitutes available yet — sign players from Transfer Market'}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {bench.map(player => {
                      const isSelected = activePlayer?.id === player.id;
                      const isSwapping = swapSourceId === player.id;
                      const isSwapDraggingSource = swapDragState?.player.id === player.id;
                      const isSwapDropTarget = swapDragState?.targetId === player.id;
                      const isInjured = Boolean(player.injury && player.injury.matchesRemaining > 0);
                      return (
                        <div
                          key={player.id}
                          data-swap-player-id={player.id}
                          onMouseDown={e => handleStartSwapDrag(e, player)}
                          onTouchStart={e => handleStartSwapDrag(e, player)}
                          onClick={() => handlePlayerClick(player)}
                          className={`touch-none rounded-xl border p-2.5 cursor-grab active:cursor-grabbing transition-all flex flex-col items-center relative group ${
                            isSwapDraggingSource ? 'opacity-40 scale-95' : ''
                          } ${
                            isSwapDropTarget
                              ? 'bg-[#30d158]/25 border-[#30d158] ring-2 ring-[#30d158] scale-[1.04] shadow-[0_0_22px_rgba(48,209,88,0.45)]'
                              : isSwapping
                              ? 'bg-[#30d158]/15 border-[#30d158]'
                              : isInjured
                              ? 'bg-rose-950/35 border-rose-400/45'
                              : isSelected
                              ? 'bg-white/10 border-white/60 shadow-lg'
                              : 'bg-[#121720] border-white/10 hover:border-white/25'
                          }`}
                        >
                          {isInjured && player.injury && (
                            <span className="absolute -top-2 inset-x-auto px-1.5 py-[1px] rounded-full bg-rose-500 text-white text-[9px] font-black shadow">
                              {language === 'ar'
                                ? `🚑 ${player.injury.matchesRemaining} م`
                                : `🚑 ${player.injury.matchesRemaining}m`}
                            </span>
                          )}

                          {/* Top Row: Pos left + Portrait center + OVR right */}
                          <div className="w-full flex items-center justify-between gap-1">
                            <span className="text-[10px] font-mono font-bold text-slate-400">
                              {player.position}
                            </span>

                            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#1a2230] border border-white/15">
                              <PlayerAvatar alt={player.name} className="w-full h-full" />
                            </div>

                            <span className="text-xs font-mono font-black text-white">
                              {player.overall}
                            </span>
                          </div>

                          {/* Stamina Line */}
                          <div className="w-14 h-[3px] bg-black/70 rounded-full overflow-hidden mt-1.5">
                            <div
                              className={`h-full ${
                                isInjured
                                  ? 'bg-rose-500'
                                  : player.stamina >= 75
                                  ? 'bg-[#30d158]'
                                  : player.stamina >= 50
                                  ? 'bg-amber-400'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${player.stamina}%` }}
                            />
                          </div>

                          {/* Name + Quick Swap Trigger */}
                          <div className="w-full flex items-center justify-between gap-1 mt-1.5">
                            <span
                              className={`text-[11px] font-bold truncate flex-1 text-center ${
                                isSelected ? 'text-[#d4ff00]' : 'text-white'
                              }`}
                            >
                              {language === 'ar' ? player.nameAr : player.name}
                            </span>
                            <button
                              type="button"
                              onMouseDown={e => e.stopPropagation()}
                              onTouchStart={e => e.stopPropagation()}
                              onClick={e => {
                                e.stopPropagation();
                                soundService.playClick();
                                setSwapSourceId(player.id);
                              }}
                              className="p-1 rounded bg-white/10 hover:bg-[#30d158] hover:text-black text-slate-300 transition-colors cursor-pointer shrink-0"
                              title={language === 'ar' ? 'تبديل مع أساسي' : 'Swap with starter'}
                            >
                              <ArrowLeftRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT (~40%): Persistent EA FC Player Info Panel */}
            <div className="lg:col-span-5">
              {activePlayer && (() => {
                const effectiveRole =
                  tactics.customPlayerRoles?.[activePlayer.id] || activePlayer.position;
                const bonus = formBonus(activePlayer);
                const skillStars =
                  activePlayer.dribbling >= 86
                    ? 5
                    : activePlayer.dribbling >= 76
                    ? 4
                    : activePlayer.dribbling >= 65
                    ? 3
                    : 2;
                const weakFootStars =
                  activePlayer.shooting >= 85
                    ? 4
                    : activePlayer.shooting >= 70
                    ? 3
                    : 2;

                return (
                  <div className="rounded-2xl border border-white/10 bg-[#0d1117]/95 shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden">
                    {/* Top Player Profile Header */}
                    <div className="p-5 border-b border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#161c26] border border-white/15 overflow-hidden shrink-0 shadow-lg">
                          <PlayerAvatar
                            alt={activePlayer.name}
                            className="w-full h-full"
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2">
                            <span className="text-2xl sm:text-3xl font-black font-['Chakra_Petch',sans-serif] text-[#30d158]">
                              {activePlayer.overall}
                            </span>
                            <span className="text-xs font-mono font-bold text-slate-400">
                              | {effectiveRole}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-base">{activePlayer.flag}</span>
                            <h2 className="text-base sm:text-lg font-black text-white uppercase tracking-wide truncate">
                              {language === 'ar' ? activePlayer.nameAr : activePlayer.name}
                            </h2>
                          </div>
                        </div>
                      </div>

                      {/* Quick Action Button: Swap Player */}
                      <button
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setSwapSourceId(activePlayer.id);
                        }}
                        className="px-3 py-2 rounded-xl bg-white/10 hover:bg-[#30d158] hover:text-black text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 border border-white/15"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'تبديل' : 'Swap'}</span>
                      </button>
                    </div>

                    {/* Section Header: Player Info */}
                    <div className="py-2.5 text-center border-b border-white/10 bg-white/[0.02]">
                      <span className="text-xs font-extrabold text-white tracking-wider uppercase">
                        {language === 'ar' ? 'معلومات اللاعب' : 'Player Info'}
                      </span>
                    </div>

                    {activePlayer.injury && activePlayer.injury.matchesRemaining > 0 && (
                      <div className="mx-5 mt-4 p-3 rounded-xl bg-rose-500/18 border border-rose-400/50 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-black text-rose-200">
                            🚑 {language === 'ar' ? activePlayer.injury.typeAr : activePlayer.injury.typeEn}
                          </div>
                          <div className="text-[11px] text-rose-300/90 mt-0.5">
                            {language === 'ar'
                              ? 'لا يمكن إشراكه حتى يكتمل التعافي تلقائياً مع المباريات'
                              : 'Unavailable for selection until match recovery completes'}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-rose-500 text-white font-black text-[11px] shrink-0">
                          {language === 'ar'
                            ? `${activePlayer.injury.matchesRemaining} م`
                            : `${activePlayer.injury.matchesRemaining}m`}
                        </span>
                      </div>
                    )}

                    {/* 2-Column Vertical Divided Info Table matching Screenshot */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-white/10 p-5 gap-y-4 text-xs">
                      {/* Column 1: General Bio & Role Info */}
                      <div className="sm:pe-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'اللياقة' : 'Energy'}
                          </span>
                          <span className="font-mono font-bold text-[#30d158] flex items-center gap-1">
                            <Zap className="w-3 h-3 fill-current" />
                            {activePlayer.stamina}%
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'القدم' : 'Foot'}
                          </span>
                          <span className="font-semibold text-white">
                            {activePlayer.number % 3 === 0
                              ? language === 'ar'
                                ? 'يسرى'
                                : 'Left'
                              : language === 'ar'
                              ? 'يمنى'
                              : 'Right'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'الدور' : 'Role'}
                          </span>
                          <span className="font-semibold text-white truncate max-w-[110px]">
                            {getRoleLabel(effectiveRole, language)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'التركيز' : 'Focus'}
                          </span>
                          <span className="font-semibold text-white">
                            {tactics.mentality === 'attacking' || tactics.mentality === 'ultra_attacking'
                              ? language === 'ar'
                                ? 'هجومي'
                                : 'Attack'
                              : tactics.mentality === 'defensive'
                              ? language === 'ar'
                                ? 'دفاعي'
                                : 'Defend'
                              : language === 'ar'
                              ? 'متوازن'
                              : 'Balanced'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'الرقم' : 'Kit #'}
                          </span>
                          <span className="font-mono font-semibold text-white">
                            #{activePlayer.number}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'العمر' : 'Age'}
                          </span>
                          <span className="font-mono font-semibold text-white">
                            {activePlayer.age}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'القيمة' : 'Value'}
                          </span>
                          <span className="font-mono font-bold text-[#d4ff00]">
                            €{activePlayer.value}M
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'السرعة' : 'Pace'}
                          </span>
                          <span className={`font-mono font-bold ${getStatColor(activePlayer.pace)}`}>
                            {activePlayer.pace}
                            {bonus > 0 && (
                              <span className="text-[#30d158] ms-1">+{bonus}</span>
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Column 2: Core Gameplay Attributes + Stars */}
                      <div className="sm:ps-5 pt-4 sm:pt-0 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'التسديد' : 'Shooting'}
                          </span>
                          <span className={`font-mono font-bold ${getStatColor(activePlayer.shooting)}`}>
                            {activePlayer.shooting}
                            {bonus > 0 && (
                              <span className="text-[#30d158] ms-1">+{bonus}</span>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'التمرير' : 'Passing'}
                          </span>
                          <span className={`font-mono font-bold ${getStatColor(activePlayer.passing)}`}>
                            {activePlayer.passing}
                            {bonus > 1 && (
                              <span className="text-[#30d158] ms-1">+{Math.max(1, bonus - 2)}</span>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'المراوغة' : 'Dribbling'}
                          </span>
                          <span className={`font-mono font-bold ${getStatColor(activePlayer.dribbling)}`}>
                            {activePlayer.dribbling}
                            {bonus > 0 && (
                              <span className="text-[#30d158] ms-1">+{bonus}</span>
                            )}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'الدفاع' : 'Defending'}
                          </span>
                          <span className={`font-mono font-bold ${getStatColor(activePlayer.defending)}`}>
                            {activePlayer.defending}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'البدنية' : 'Physical'}
                          </span>
                          <span className={`font-mono font-bold ${getStatColor(activePlayer.physical)}`}>
                            {activePlayer.physical}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'المهارات' : 'Skill Moves'}
                          </span>
                          <span className="flex items-center gap-0.5 text-amber-400">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${
                                  i < skillStars
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-700'
                                }`}
                              />
                            ))}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">
                            {language === 'ar' ? 'القدم الضعيفة' : 'Weak Foot'}
                          </span>
                          <span className="flex items-center gap-0.5 text-amber-400">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${
                                  i < weakFootStars
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-700'
                                }`}
                              />
                            ))}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* PlayStyles Diamond Badges Strip (matching screenshot bottom) */}
                    <div className="px-5 py-4 border-t border-white/10 bg-black/25 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-400">
                          {language === 'ar' ? 'أساليب اللعب والسمات' : 'PlayStyles'}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          €{activePlayer.wage}K/wk
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {(activePlayer.traits && activePlayer.traits.length > 0
                          ? activePlayer.traits
                          : [
                              language === 'ar' ? 'تحكم بالكرة' : 'First Touch',
                              language === 'ar' ? 'تمريرة سريعة' : 'Quick Pass',
                              language === 'ar' ? 'لياقة عالية' : 'Relentless'
                            ]
                        ).map((trait, idx) => (
                          <div
                            key={trait}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-white"
                          >
                            <span
                              className={`w-2.5 h-2.5 rotate-45 inline-block ${
                                idx === 0
                                  ? 'bg-[#d4ff00] shadow-[0_0_8px_#d4ff00]'
                                  : 'bg-slate-200'
                              }`}
                            />
                            <span>{trait}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* SUB-TAB 2: FC 26 EDIT TACTIC VIEW */}
        {subTab === 'tactics' && (
          <TacticsEditorView
            tactics={tactics}
            starting11={starting11}
            onUpdateTactics={onUpdateTactics}
            language={language}
          />
        )}

        {/* SUB-TAB 3: ASSIGNMENTS / ROLES */}
        {subTab === 'assignments' && (
          <div className="rounded-2xl border border-white/10 bg-[#0d1117]/95 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-[#d4ff00]" />
                <span>
                  {language === 'ar'
                    ? 'تعيين الأدوار التكتيكية للاعبين الأساسيين'
                    : 'Starting XI Role Assignments'}
                </span>
              </h3>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setIsEditUnlocked(prev => !prev);
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  isEditUnlocked
                    ? 'bg-amber-400 text-black border-amber-300'
                    : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/15'
                }`}
              >
                {isEditUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-amber-400" />}
                <span>
                  {isEditUnlocked
                    ? language === 'ar'
                      ? 'تعديل المراكز مفعّل · قفل'
                      : 'Role Edit ON · Lock'
                    : language === 'ar'
                      ? 'فتح تعديل المراكز'
                      : 'Unlock Role Editing'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {starting11.map((player, idx) => {
                const effectiveRole = tactics.customPlayerRoles?.[player.id] || player.position;
                return (
                  <div
                    key={player.id}
                    className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-[#18202c] border border-white/15 shrink-0">
                        <PlayerAvatar alt={player.name} className="w-full h-full" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {language === 'ar' ? player.nameAr : player.name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          OVR {player.overall} · {getRoleLabel(effectiveRole, language)}
                        </div>
                      </div>
                    </div>

                    {isEditUnlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setEditingRolePlayer({ player, index: idx });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400 text-amber-300 hover:text-black border border-amber-400/50 text-xs font-mono font-bold cursor-pointer transition-colors"
                      >
                        {effectiveRole}
                      </button>
                    ) : (
                      <span
                        className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-slate-400 text-xs font-mono font-bold flex items-center gap-1"
                        title={language === 'ar' ? 'اضغط على فتح تعديل المراكز للتغيير' : 'Unlock role editing first'}
                      >
                        <Lock className="w-3 h-3" />
                        <span>{effectiveRole}</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Role Picker Popup Modal */}
      {editingRolePlayer && isEditUnlocked && (() => {
        const contextual = getContextualRoles(
          currentPositions[editingRolePlayer.index]?.top ?? 50,
          currentPositions[editingRolePlayer.index]?.left ?? 50,
          editingRolePlayer.player.position === 'GK'
        );
        const allFieldRoles: Position[] =
          editingRolePlayer.player.position === 'GK'
            ? ['GK']
            : Array.from(
                new Set([
                  ...contextual,
                  'CB',
                  'LB',
                  'RB',
                  'DMF',
                  'CMF',
                  'AMF',
                  'LMF',
                  'RMF',
                  'LWF',
                  'RWF',
                  'SS',
                  'CF'
                ])
              );

        return (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#0d1117] border border-white/15 rounded-3xl max-w-sm w-full p-5 shadow-2xl relative">
              <button
                type="button"
                onClick={() => setEditingRolePlayer(null)}
                className="absolute top-4 right-4 p-1 text-slate-400 hover:text-white bg-white/10 rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-full overflow-hidden bg-[#18202c] border border-white/15">
                  <PlayerAvatar alt={editingRolePlayer.player.name} className="w-full h-full" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">
                    {language === 'ar' ? 'تعديل المركز والدور التكتيكي' : 'Change Position & Role'}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    {language === 'ar'
                      ? editingRolePlayer.player.nameAr
                      : editingRolePlayer.player.name}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {allFieldRoles.map(role => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleAssignRole(editingRolePlayer.player, role)}
                    className={`py-2 px-3 text-xs font-mono font-bold rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                      (tactics.customPlayerRoles?.[editingRolePlayer.player.id] ||
                        editingRolePlayer.player.position) === role
                        ? 'bg-[#30d158] text-black border-[#30d158] font-black'
                        : 'bg-white/5 text-white border-white/15 hover:border-[#30d158]'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                    <span>{role}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Floating Liquid-Glass Player Drag Ghost */}
      {swapDragState && (
        <div
          style={{ left: swapDragState.x, top: swapDragState.y }}
          className={`pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 px-3 py-2 rounded-2xl backdrop-blur-2xl border shadow-[0_20px_50px_rgba(4,10,28,0.55),inset_0_1.5px_1px_rgba(255,255,255,0.65)] flex items-center gap-2.5 transition-transform ${
            swapDragState.targetId
              ? 'bg-[#30d158]/30 border-[#30d158] scale-105'
              : 'bg-white/20 border-white/50'
          }`}
        >
          <div className="w-9 h-9 rounded-full overflow-hidden border border-white/40 shrink-0 bg-[#141a24]">
            <PlayerAvatar alt={swapDragState.player.name} className="w-full h-full" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black text-white whitespace-nowrap">
              {language === 'ar' ? swapDragState.player.nameAr : swapDragState.player.name}
            </div>
            <div className="text-[10px] font-mono font-bold text-[#d4ff00] flex items-center gap-1.5">
              <span>{swapDragState.player.position}</span>
              <span>·</span>
              <span>OVR {swapDragState.player.overall}</span>
              {swapDragState.targetId && (
                <>
                  <span>·</span>
                  <span className="text-[#30d158]">
                    {language === 'ar' ? 'أفلت للتبديل' : 'Drop to Swap'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
