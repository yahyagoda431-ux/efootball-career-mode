import React, { useState, useEffect, useRef } from 'react';
import { InteractiveMoment } from '../types/game';
import { soundService } from '../services/sound';
import { Crosshair, ShieldAlert, Sparkles, Target } from 'lucide-react';

interface Props {
  moment: InteractiveMoment;
  onComplete: (success: boolean, messageAr: string, messageEn: string) => void;
  language: 'ar' | 'en';
}

export const InteractiveMomentOverlay: React.FC<Props> = ({ moment, onComplete, language }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shotPower, setShotPower] = useState(0);
  const [isCharging, setIsCharging] = useState(false);
  const [shotType, setShotType] = useState<'power' | 'finesse' | 'chip'>('power');
  const [curve, setCurve] = useState(0); // -1 to 1
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [tackleTiming, setTackleTiming] = useState(50); // for defensive moment
  const tackleDirectionRef = useRef<'left' | 'right'>('right');
  const tackleTimingRef = useRef(50);

  // Aim coordinates relative to goal (0 to 1)
  const aimRef = useRef({ x: 0.5, y: 0.35 });
  const [aimPos, setAimPos] = useState({ x: 0.5, y: 0.35 });
  const animationStageRef = useRef<'aiming' | 'shooting' | 'finished'>('aiming');
  const targetGoalPosRef = useRef({ x: 400, y: 120 });
  const animFrameRef = useRef<number | null>(null);

  // Power charging loop
  useEffect(() => {
    let chargingInterval: NodeJS.Timeout;
    if (isCharging) {
      chargingInterval = setInterval(() => {
        setShotPower(prev => {
          if (prev >= 100) return 0; // loop or bounce
          return prev + 4;
        });
      }, 25);
    }
    return () => clearInterval(chargingInterval);
  }, [isCharging]);

  // Defensive moment automatic timing slider (pure update, no nested setState)
  useEffect(() => {
    if (moment.type === 'defensive_tackle') {
      const interval = setInterval(() => {
        let next = tackleDirectionRef.current === 'right'
          ? tackleTimingRef.current + 3
          : tackleTimingRef.current - 3;

        if (next >= 95) {
          next = 95;
          tackleDirectionRef.current = 'left';
        } else if (next <= 5) {
          next = 5;
          tackleDirectionRef.current = 'right';
        }

        tackleTimingRef.current = next;
        setTackleTiming(next);
      }, 20);
      return () => clearInterval(interval);
    }
  }, [moment.type]);

  // Canvas visual rendering for goal & trajectory
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let ballX = canvas.width / 2;
    let ballY = canvas.height - 70;
    let ballRadius = 14;
    let keeperX = canvas.width / 2;
    let keeperTargetX = canvas.width / 2;
    let keeperJump = 0;
    let shotProgress = 0;
    let targetGoalX = canvas.width / 2;
    let targetGoalY = canvas.height * 0.35;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Pitch Grass gradient
      const grassGrad = ctx.createLinearGradient(0, canvas.height * 0.3, 0, canvas.height);
      grassGrad.addColorStop(0, '#0f3818');
      grassGrad.addColorStop(1, '#1b5e20');
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, canvas.height * 0.35, canvas.width, canvas.height * 0.65);

      // Stadium Night Sky & Floodlights
      const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.35);
      skyGrad.addColorStop(0, '#060a17');
      skyGrad.addColorStop(1, '#131e3a');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height * 0.35);

      // Floodlights glow
      ctx.fillStyle = 'rgba(212, 255, 0, 0.08)';
      ctx.beginPath();
      ctx.arc(80, 40, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(canvas.width - 80, 40, 90, 0, Math.PI * 2);
      ctx.fill();

      // Penalty box lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 3;
      ctx.strokeRect(canvas.width * 0.12, canvas.height * 0.4, canvas.width * 0.76, canvas.height * 0.58);

      // Goal Frame (Realistic 3D perspective)
      const goalLeft = canvas.width * 0.22;
      const goalRight = canvas.width * 0.78;
      const goalTop = canvas.height * 0.22;
      const goalBottom = canvas.height * 0.46;

      // Net pattern
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1;
      for (let x = goalLeft; x <= goalRight; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, goalTop);
        ctx.lineTo(x + (x - canvas.width / 2) * 0.1, goalBottom);
        ctx.stroke();
      }
      for (let y = goalTop; y <= goalBottom; y += 14) {
        ctx.beginPath();
        ctx.moveTo(goalLeft, y);
        ctx.lineTo(goalRight, y);
        ctx.stroke();
      }

      // Goal Posts (Neon White)
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(goalLeft, goalBottom);
      ctx.lineTo(goalLeft, goalTop);
      ctx.lineTo(goalRight, goalTop);
      ctx.lineTo(goalRight, goalBottom);
      ctx.stroke();

      // Goalkeeper
      if (moment.type !== 'defensive_tackle') {
        // Keeper movements
        if (animationStageRef.current === 'aiming') {
          keeperX += (canvas.width / 2 + Math.sin(Date.now() / 400) * 45 - keeperX) * 0.08;
        } else if (animationStageRef.current === 'shooting') {
          keeperX += (keeperTargetX - keeperX) * 0.15;
        }

        // Keeper shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(keeperX, goalBottom - 4, 20, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Keeper body
        ctx.fillStyle = '#ffcc00'; // Bright keeper jersey
        ctx.beginPath();
        ctx.arc(keeperX, goalBottom - 35 - keeperJump, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#111827'; // shorts
        ctx.fillRect(keeperX - 10, goalBottom - 20 - keeperJump, 20, 18);

        // Keeper arms
        ctx.strokeStyle = '#ffcc00';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(keeperX - 14, goalBottom - 35 - keeperJump);
        ctx.lineTo(keeperX - 28, goalBottom - 45 - keeperJump);
        ctx.moveTo(keeperX + 14, goalBottom - 35 - keeperJump);
        ctx.lineTo(keeperX + 28, goalBottom - 45 - keeperJump);
        ctx.stroke();

        // Keeper name tag
        ctx.font = 'bold 11px Tajawal, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText(moment.defenderOrKeeperName, keeperX, goalBottom - 58 - keeperJump);
      }

      // Free Kick Defensive Wall
      if (moment.type === 'free_kick') {
        const wallX = canvas.width * 0.45;
        const wallY = canvas.height * 0.58;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const wx = wallX + i * 22;
          ctx.fillRect(wx - 8, wallY - 45, 16, 45);
          ctx.strokeRect(wx - 8, wallY - 45, 16, 45);
          ctx.beginPath();
          ctx.arc(wx, wallY - 52, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Ball Trajectory & Motion
      if (animationStageRef.current === 'shooting') {
        shotProgress += 0.05;
        if (shotProgress > 1) shotProgress = 1;

        // Quadratic curve with applied spin
        const startX = canvas.width / 2;
        const startY = canvas.height - 70;
        const curTargetX = targetGoalPosRef.current.x;
        const curTargetY = targetGoalPosRef.current.y;
        const cpX = (startX + curTargetX) / 2 + curve * 90;
        const cpY = Math.min(startY, curTargetY) - 50;

        const t = shotProgress;
        ballX = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * cpX + t * t * curTargetX;
        ballY = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * cpY + t * t * curTargetY;
        ballRadius = Math.max(8, 14 * (1 - t * 0.35));

        // Ball glow trail
        ctx.fillStyle = 'rgba(212, 255, 0, 0.4)';
        ctx.beginPath();
        ctx.arc(ballX, ballY, ballRadius * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ball rendering
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ballX, ballY, ballRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Aim target reticle when aiming
      if (animationStageRef.current === 'aiming' && moment.type !== 'defensive_tackle') {
        const aimPixelX = goalLeft + (goalRight - goalLeft) * aimRef.current.x;
        const aimPixelY = goalTop + (goalBottom - goalTop) * aimRef.current.y;

        ctx.strokeStyle = '#d4ff00';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(aimPixelX, aimPixelY, 18, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(aimPixelX - 24, aimPixelY);
        ctx.lineTo(aimPixelX + 24, aimPixelY);
        ctx.moveTo(aimPixelX, aimPixelY - 24);
        ctx.lineTo(aimPixelX, aimPixelY + 24);
        ctx.stroke();

        // Pulsing inner dot
        ctx.fillStyle = '#d4ff00';
        ctx.beginPath();
        ctx.arc(aimPixelX, aimPixelY, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [moment, curve]);

  // Handle Aiming on Canvas click or drag
  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (moment.type === 'defensive_tackle') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const goalLeft = canvas.width * 0.22;
    const goalRight = canvas.width * 0.78;
    const goalTop = canvas.height * 0.22;
    const goalBottom = canvas.height * 0.46;

    const clampedX = Math.max(0, Math.min(1, (clientX - goalLeft) / (goalRight - goalLeft)));
    const clampedY = Math.max(0, Math.min(1, (clientY - goalTop) / (goalBottom - goalTop)));

    aimRef.current = { x: clampedX, y: clampedY };
    setAimPos({ x: clampedX, y: clampedY });
  };

  // Execute Shoot
  const executeShot = () => {
    setIsCharging(false);
    const canvas = canvasRef.current;
    if (!canvas) return;

    soundService.playKick(shotPower / 60);

    const goalLeft = canvas.width * 0.22;
    const goalRight = canvas.width * 0.78;
    const goalTop = canvas.height * 0.22;
    const goalBottom = canvas.height * 0.46;

    const targetX = goalLeft + (goalRight - goalLeft) * aimRef.current.x;
    const targetY = goalTop + (goalBottom - goalTop) * aimRef.current.y;
    animationStageRef.current = 'shooting';
    targetGoalPosRef.current = { x: targetX, y: targetY };

    // Shot calculations:
    // Ideal power is 50-85%. If > 90% -> risk of skying over bar. If < 30% -> weak shot saved.
    const isOverpowered = shotPower > 92;
    const isWeak = shotPower < 25;
    
    // Corners are harder for keeper:
    const distanceToCenter = Math.abs(aimRef.current.x - 0.5);
    const cornerBonus = distanceToCenter > 0.35 ? 0.3 : 0.05;

    // Keeper dive AI
    const keeperWillDiveRight = Math.random() > 0.45;
    const keeperDiveX = keeperWillDiveRight ? goalRight - 40 : goalLeft + 40;

    const keeperGuessedRight = (aimRef.current.x > 0.5 && keeperWillDiveRight) || 
                               (aimRef.current.x <= 0.5 && !keeperWillDiveRight);

    let isGoal = false;
    let messageAr = '';
    let messageEn = '';

    if (isOverpowered && Math.random() > 0.3) {
      // Woodwork or over bar
      if (Math.random() > 0.5) {
        soundService.playWoodwork();
        messageAr = 'قذيفة صاروخية اصطدمت بالعارضة!';
        messageEn = 'Rocket shot clangs off the crossbar!';
      } else {
        messageAr = 'تسديدة قوية تعلو العارضة بسنتيمترات!';
        messageEn = 'Blasts narrowly over the crossbar!';
      }
    } else if (isWeak) {
      messageAr = `تسديدة ضعيفة يتصدى لها الحارس ${moment.defenderOrKeeperName} بسهولة!`;
      messageEn = `Weak shot saved routinely by ${moment.defenderOrKeeperName}!`;
    } else if (keeperGuessedRight && cornerBonus < 0.2 && Math.random() > 0.35) {
      messageAr = `تصدي إعجازي من ${moment.defenderOrKeeperName} يحرمك من الهدف!`;
      messageEn = `Miracle save by ${moment.defenderOrKeeperName}!`;
    } else {
      isGoal = true;
      soundService.playGoalCelebration();
      if (shotType === 'finesse') {
        messageAr = `هدف عالمي مقوس في زاوية مستحيلة! تسديدة R2 ساحرة من ${moment.attackerName}!`;
        messageEn = `Sensational curling finesse goal in the top corner by ${moment.attackerName}!`;
      } else if (shotType === 'chip') {
        messageAr = `هدف لا يُصدق! ساقطة ذكية من فوق الحارس بنعومة!`;
        messageEn = `Outrageous chip over the goalkeeper into the net!`;
      } else {
        messageAr = `هدف صاروخي مدوٍ في الشباك! قذيفة لا ترد من ${moment.attackerName}!`;
        messageEn = `Thunderbolt strike into the roof of the net by ${moment.attackerName}!`;
      }
    }

    setResultMessage(language === 'ar' ? messageAr : messageEn);
    setTimeout(() => {
      onComplete(isGoal, messageAr, messageEn);
    }, 2400);
  };

  // Execute Defensive Tackle
  const executeDefensiveTackle = () => {
    soundService.playTackle();
    // Sweet spot is 40 - 65%
    const inGreenZone = tackleTiming >= 40 && tackleTiming <= 65;
    let success = false;
    let msgAr = '';
    let msgEn = '';

    if (inGreenZone) {
      success = true;
      soundService.playSuccess();
      msgAr = `افتكاك كروي بطولي ونظيف من ${moment.defenderOrKeeperName} يمنع هدفاً محققاً!`;
      msgEn = `Heroic sliding block by ${moment.defenderOrKeeperName} denies a certain goal!`;
    } else {
      soundService.playGoalCelebration();
      msgAr = `تدخل غير متقن! نجح المهاجم ${moment.attackerName} في المرور وتسجيل الهدف!`;
      msgEn = `Mistimed challenge! Attacker ${moment.attackerName} skips past and scores!`;
    }

    setResultMessage(language === 'ar' ? msgAr : msgEn);
    setTimeout(() => {
      onComplete(success, msgAr, msgEn);
    }, 2200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-[#090d1a] border border-[#1e293b] rounded-2xl overflow-hidden shadow-2xl relative">
        {/* Banner */}
        <div className="bg-gradient-to-r from-[#0038ff]/40 via-[#d4ff00]/20 to-[#00f0ff]/30 px-6 py-3 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-[#d4ff00] animate-ping" />
            <h3 className="text-lg font-black tracking-wide text-white font-['Chakra_Petch',sans-serif] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#d4ff00]" />
              {moment.type === 'one_on_one' && (language === 'ar' ? 'فرصة حاسمة: انفراد 1 ضد 1' : 'Key Moment: 1-on-1 Duel')}
              {moment.type === 'free_kick' && (language === 'ar' ? `ركلة حرة مباشرة (${moment.distanceYard} ياردة)` : `Direct Free Kick (${moment.distanceYard} yds)`)}
              {moment.type === 'penalty' && (language === 'ar' ? 'ركلة جزاء حاسمة' : 'Penalty Kick')}
              {moment.type === 'defensive_tackle' && (language === 'ar' ? 'موقف دفاعي حرج: افتكاك الكرة!' : 'Defensive Clutch: Last-Ditch Tackle!')}
            </h3>
          </div>
          <span className="text-xs font-mono px-3 py-1 bg-black/60 text-[#d4ff00] border border-[#d4ff00]/40 rounded-md">
            {moment.minute}&apos;
          </span>
        </div>

        {/* Canvas Stage */}
        <div className="relative w-full h-[360px] bg-[#050811] flex items-center justify-center cursor-crosshair">
          <canvas
            ref={canvasRef}
            width={800}
            height={360}
            className="w-full h-full object-cover"
            onMouseMove={handleCanvasMouseMove}
            onClick={() => {
              if (moment.type !== 'defensive_tackle' && !resultMessage) {
                if (!isCharging) {
                  setIsCharging(true);
                } else {
                  executeShot();
                }
              }
            }}
          />

          {/* Aim instruction badge */}
          {moment.type !== 'defensive_tackle' && !resultMessage && (
            <div className="absolute top-4 left-4 bg-black/70 backdrop-blur-sm border border-white/10 text-xs px-3 py-1.5 rounded-lg text-slate-200 pointer-events-none flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-[#d4ff00]" />
              <span>{language === 'ar' ? 'حرك الماوس لتوجيه التسديدة نحو الزاوية' : 'Move cursor to aim shot into corners'}</span>
            </div>
          )}

          {/* Result Banner Overlay */}
          {resultMessage && (
            <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
              <div className="text-3xl font-extrabold text-white mb-2 font-['Readex_Pro',sans-serif]">
                {resultMessage}
              </div>
              <div className="text-sm text-[#d4ff00] font-mono">
                {language === 'ar' ? 'جاري العودة للمباراة...' : 'Resuming match...'}
              </div>
            </div>
          )}
        </div>

        {/* Controls Bar */}
        <div className="p-5 bg-[#0b1120] border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          {moment.type !== 'defensive_tackle' ? (
            <>
              {/* Shot Type Selection */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 font-medium">{language === 'ar' ? 'نوع التسديدة:' : 'Shot Style:'}</span>
                <button
                  type="button"
                  onClick={() => { soundService.playClick(); setShotType('power'); }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                    shotType === 'power'
                      ? 'bg-[#d4ff00] text-black border-[#d4ff00]'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {language === 'ar' ? 'قوية صاروخية' : 'Power'}
                </button>
                <button
                  type="button"
                  onClick={() => { soundService.playClick(); setShotType('finesse'); setCurve(0.6); }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                    shotType === 'finesse'
                      ? 'bg-[#00f0ff] text-black border-[#00f0ff]'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {language === 'ar' ? 'مقوسة R2' : 'Finesse'}
                </button>
                <button
                  type="button"
                  onClick={() => { soundService.playClick(); setShotType('chip'); }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                    shotType === 'chip'
                      ? 'bg-purple-400 text-black border-purple-400'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {language === 'ar' ? 'ساقطة لولبية' : 'Chip'}
                </button>
              </div>

              {/* Power Meter */}
              <div className="flex-1 max-w-xs flex flex-col gap-1 w-full">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">{language === 'ar' ? 'مؤشر القوة' : 'Power Gauge'}</span>
                  <span className={`font-bold ${shotPower > 85 ? 'text-rose-500' : 'text-[#d4ff00]'}`}>
                    {shotPower}%
                  </span>
                </div>
                <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-700 relative">
                  <div
                    className={`h-full transition-all duration-75 ${
                      shotPower > 88
                        ? 'bg-rose-500'
                        : shotPower > 60
                        ? 'bg-[#d4ff00]'
                        : 'bg-emerald-400'
                    }`}
                    style={{ width: `${shotPower}%` }}
                  />
                  {/* Ideal zone marker */}
                  <div className="absolute top-0 bottom-0 left-[60%] w-[25%] bg-white/20 border-x border-white/50" />
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onMouseDown={() => setIsCharging(true)}
                onMouseUp={executeShot}
                disabled={Boolean(resultMessage)}
                className="w-full md:w-auto px-6 py-2.5 bg-gradient-to-r from-[#d4ff00] to-[#b8e600] text-black font-black text-sm rounded-xl shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Target className="w-4 h-4 text-black" />
                {isCharging ? (language === 'ar' ? 'أطلق الآن!' : 'Release to Shoot!') : (language === 'ar' ? 'اضغط مطولاً للتسديد' : 'Hold to Charge & Shoot')}
              </button>
            </>
          ) : (
            // Defensive Tackle Timing Bar
            <div className="w-full flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-rose-400 text-sm font-bold">
                <ShieldAlert className="w-5 h-5" />
                <span>{language === 'ar' ? 'انقضاض المهاجم! اضغط الافتكاك في المنطقة الخضراء!' : 'Opponent breaking! Press tackle inside the green zone!'}</span>
              </div>

              {/* Timing Gauge */}
              <div className="w-full md:max-w-md flex flex-col gap-1">
                <div className="h-5 w-full bg-slate-900 rounded-lg overflow-hidden border border-slate-700 relative">
                  {/* Green Sweet Zone */}
                  <div className="absolute top-0 bottom-0 left-[40%] w-[25%] bg-emerald-500/50 border-x border-emerald-400" />
                  {/* Moving Slider Needle */}
                  <div
                    className="absolute top-0 bottom-0 w-2.5 bg-white shadow-[0_0_10px_white] -translate-x-1/2 transition-all duration-20"
                    style={{ left: `${tackleTiming}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={executeDefensiveTackle}
                disabled={Boolean(resultMessage)}
                className="px-8 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-black text-sm rounded-xl shadow-lg active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                {language === 'ar' ? 'افتكاك الكرة الآن!' : 'Slide Tackle Now!'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
