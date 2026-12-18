import React, { useState, useEffect, useRef } from 'react';
import { Team, Player, MatchEvent, MatchStatsSummary, InteractiveMoment, CompetitionMatchTheme } from '../types/game';
import { soundService } from '../services/sound';
import { InteractiveMomentOverlay } from './InteractiveMomentOverlay';
import { CrestBadge } from './CrestBadge';
import { PlayerAvatar } from './PlayerAvatar';
import {
  pickKeyMomentAttacker,
  pickKeyMomentDefender,
  pickRealisticGoalScorer,
  pickRealisticShotTaker
} from '../utils/matchScorer';
import { Play, Pause, FastForward, RotateCcw, Volume2, VolumeX, Shield, Award, Users } from 'lucide-react';

interface Props {
  homeTeam: Team;
  awayTeam: Team;
  isUserHome: boolean;
  language: 'ar' | 'en';
  competitionTheme?: CompetitionMatchTheme | null;
  onMatchFinish: (
    homeScore: number,
    awayScore: number,
    events: MatchEvent[],
    stats?: MatchStatsSummary
  ) => void;
  onExit: () => void;
}

interface PitchPlayer {
  id: string;
  name: string;
  team: 'home' | 'away';
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  number: number;
  color: string;
}

export const MatchEngine: React.FC<Props> = ({
  homeTeam,
  awayTeam,
  isUserHome,
  language,
  competitionTheme,
  onMatchFinish,
  onExit
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [matchSpeed, setMatchSpeed] = useState<number>(1);
  const [minute, setMinute] = useState(0);
  const [homeScore, setHomeScore] = useState(0);
  const [awayScore, setAwayScore] = useState(0);
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [activeMoment, setActiveMoment] = useState<InteractiveMoment | null>(null);
  const [isMatchOver, setIsMatchOver] = useState(false);
  const [possessionHome, setPossessionHome] = useState(50);
  const [homeShots, setHomeShots] = useState(0);
  const [awayShots, setAwayShots] = useState(0);
  const [homeXG, setHomeXG] = useState(0.0);
  const [awayXG, setAwayXG] = useState(0.0);
  const [commentary, setCommentary] = useState<string>(
    language === 'ar' ? 'صافرة البداية! انطلقت المباراة الكبرى وسط أجواء مشتعلة!' : 'Kick-off! The match is underway in electric atmosphere!'
  );
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(() => soundService.getMuted());
  const [userTeamRoster] = useState<Player[]>(
    isUserHome ? homeTeam.players : awayTeam.players
  );

  // Ball coordinates & mutable simulation refs
  const minuteRef = useRef(0);
  const ballPosRef = useRef({ x: 400, y: 240, vx: 0, vy: 0 });
  const possessionRef = useRef<'home' | 'away'>('home');
  const playersRef = useRef<PitchPlayer[]>([]);
  const frameIdRef = useRef<number | null>(null);

  // Keep minuteRef synced when instantSimulate sets minute to 90
  useEffect(() => {
    minuteRef.current = minute;
  }, [minute]);

  // Gently duck background music during live match and restore afterward
  useEffect(() => {
    soundService.setMatchDuck(true);
    return () => {
      soundService.setMatchDuck(false);
    };
  }, []);

  // Initialize pitch positions for 22 players
  useEffect(() => {
    soundService.playDoubleWhistle();
    const players: PitchPlayer[] = [];

    // Helper to resolve accurate non-overlapping 2D pitch coordinates per position
    const placeTeamOnPitch = (teamObj: Team, side: 'home' | 'away') => {
      const isHome = side === 'home';
      const mirrorX = (x: number) => (isHome ? x : 800 - x);
      const mirrorY = (y: number) => (isHome ? y : 480 - y);

      const starting = (teamObj.players || []).slice(0, 11);
      const counts: Record<string, number> = {};
      const totals: Record<string, number> = {};
      starting.forEach(p => {
        const r = teamObj.tactics?.customPlayerRoles?.[p.id] || p.position;
        totals[r] = (totals[r] || 0) + 1;
      });

      starting.forEach(p => {
        const role = teamObj.tactics?.customPlayerRoles?.[p.id] || p.position;
        const roleIdx = counts[role] || 0;
        counts[role] = roleIdx + 1;
        const totalInRole = totals[role] || 1;

        let x = 220;
        let y = 240;

        if (role === 'GK') {
          x = 58;
          y = 240;
        } else if (role === 'CB') {
          x = 175;
          if (totalInRole === 3) {
            y = roleIdx === 0 ? 140 : roleIdx === 1 ? 240 : 340;
          } else {
            y = roleIdx % 2 === 0 ? 175 : 305;
          }
        } else if (role === 'LB') {
          x = 195;
          y = 80;
        } else if (role === 'RB') {
          x = 195;
          y = 400;
        } else if (role === 'DMF') {
          x = 265;
          y = totalInRole > 1 ? (roleIdx % 2 === 0 ? 180 : 300) : 240;
        } else if (role === 'CMF') {
          x = 320;
          y = totalInRole > 1 ? (roleIdx % 2 === 0 ? 165 : 315) : 240;
        } else if (role === 'LMF') {
          x = 330;
          y = 85;
        } else if (role === 'RMF') {
          x = 330;
          y = 395;
        } else if (role === 'AMF') {
          x = 375;
          y = totalInRole > 1 ? (roleIdx % 2 === 0 ? 175 : 305) : 240;
        } else if (role === 'LWF') {
          x = 430;
          y = 90;
        } else if (role === 'RWF') {
          x = 430;
          y = 390;
        } else if (role === 'SS') {
          x = 420;
          y = totalInRole > 1 ? (roleIdx % 2 === 0 ? 185 : 295) : 240;
        } else if (role === 'CF') {
          x = 460;
          y = totalInRole > 1 ? (roleIdx % 2 === 0 ? 185 : 295) : 240;
        }

        const finalX = mirrorX(x);
        const finalY = mirrorY(y);

        players.push({
          id: p.id,
          name: p.name,
          team: side,
          x: finalX,
          y: finalY,
          targetX: finalX,
          targetY: finalY,
          number: p.number,
          color: teamObj.color
        });
      });
    };

    placeTeamOnPitch(homeTeam, 'home');
    placeTeamOnPitch(awayTeam, 'away');

    playersRef.current = players;
  }, [homeTeam, awayTeam]);

  // Simulate non-interactive background events safely for rosters of any length
  const simulateAutonomousEvents = (min: number) => {
    const dice = Math.random();

    const possessionShift = (Math.random() - 0.5) * 3;
    setPossessionHome(prev => Math.min(75, Math.max(25, Math.round(prev + possessionShift))));

    const homePool = homeTeam.players && homeTeam.players.length > 0 ? homeTeam.players : [];
    const awayPool = awayTeam.players && awayTeam.players.length > 0 ? awayTeam.players : [];

    if (dice < 0.08 && homePool.length > 0) {
      setHomeShots(s => s + 1);
      setHomeXG(xg => +(xg + 0.12).toFixed(2));
      if (dice < 0.02) {
        const homeScorer = pickRealisticGoalScorer(homeTeam);
        if (homeScorer) {
          setHomeScore(s => s + 1);
          soundService.playGoalCelebration();
          const newEv: MatchEvent = {
            minute: min,
            type: 'goal',
            teamId: homeTeam.id,
            playerName: homeScorer.name,
            playerNameAr: homeScorer.nameAr,
            isHome: true,
            descriptionAr: `جوووووول! هدف رائع لصالح ${homeTeam.nameAr} بتوقيع ${homeScorer.nameAr}!`,
            descriptionEn: `GOAL! Superb finish for ${homeTeam.name} by ${homeScorer.name}!`
          };
          setEvents(prev => [newEv, ...prev]);
          setCommentary(language === 'ar' ? newEv.descriptionAr : newEv.descriptionEn);
        }
      } else {
        const homeShooter = pickRealisticShotTaker(homeTeam) || homePool[homePool.length - 1];
        soundService.playKick();
        setCommentary(
          language === 'ar'
            ? `تسديدة قوية من ${homeShooter.nameAr} لكن تمر بجوار القائم!`
            : `Fierce shot by ${homeShooter.name} flashes just wide!`
        );
      }
    } else if (dice > 0.92 && awayPool.length > 0) {
      setAwayShots(s => s + 1);
      setAwayXG(xg => +(xg + 0.11).toFixed(2));
      if (dice > 0.98) {
        const awayScorer = pickRealisticGoalScorer(awayTeam);
        if (awayScorer) {
          setAwayScore(s => s + 1);
          soundService.playGoalCelebration();
          const newEv: MatchEvent = {
            minute: min,
            type: 'goal',
            teamId: awayTeam.id,
            playerName: awayScorer.name,
            playerNameAr: awayScorer.nameAr,
            isHome: false,
            descriptionAr: `جوووووول! هدف مباغت لصالح ${awayTeam.nameAr} عن طريق ${awayScorer.nameAr}!`,
            descriptionEn: `GOAL! Clinical strike for ${awayTeam.name} by ${awayScorer.name}!`
          };
          setEvents(prev => [newEv, ...prev]);
          setCommentary(language === 'ar' ? newEv.descriptionAr : newEv.descriptionEn);
        }
      } else {
        const awayShooter = pickRealisticShotTaker(awayTeam) || awayPool[awayPool.length - 1];
        soundService.playKick();
        setCommentary(
          language === 'ar'
            ? `محاولة هجومية خطيرة من ${awayShooter.nameAr} يتصدى لها الحارس!`
            : `Dangerous break from ${awayShooter.name} denied by keeper!`
        );
      }
    }
  };

  // Match Simulation Tick (pure event-loop progression, zero nested setState inside updaters)
  useEffect(() => {
    if (!isPlaying || activeMoment || isMatchOver) return;

    const interval = setInterval(() => {
      const nextMin = minuteRef.current + 1;
      minuteRef.current = nextMin;
      setMinute(nextMin);

      if (nextMin === 45) {
        soundService.playWhistle(true);
        setCommentary(language === 'ar' ? 'صافرة نهاية الشوط الأول!' : 'Half-time whistle blows!');
      }

      if (nextMin >= 90) {
        setIsMatchOver(true);
        soundService.playWhistle(true);
        setTimeout(() => soundService.playWhistle(true), 350);
        setCommentary(
          language === 'ar'
            ? 'صافرة نهاية المباراة! انتهت الملحمة الكروية!'
            : 'Full-time! The epic clash comes to an end!'
        );
        clearInterval(interval);
        return;
      }

      const shouldTriggerKeyMoment = nextMin === 25 || nextMin === 58 || nextMin === 78;

      if (shouldTriggerKeyMoment) {
        const userIsAttacking = Math.random() > 0.35;
        const activeUserTeam = isUserHome ? homeTeam : awayTeam;
        const activeOppTeam = isUserHome ? awayTeam : homeTeam;

        const attacker = userIsAttacking
          ? pickKeyMomentAttacker(activeUserTeam)
          : pickKeyMomentAttacker(activeOppTeam);

        const defenderOrKeeper = userIsAttacking
          ? activeOppTeam.players.find(p => p.position === 'GK') || activeOppTeam.players[0]
          : pickKeyMomentDefender(activeUserTeam);

        const momentTypes: InteractiveMoment['type'][] = userIsAttacking
          ? ['one_on_one', 'free_kick', 'penalty']
          : ['defensive_tackle'];

        const chosenType = momentTypes[Math.floor(Math.random() * momentTypes.length)];

        setActiveMoment({
          type: chosenType,
          minute: nextMin,
          attackerName: attacker ? (language === 'ar' ? attacker.nameAr : attacker.name) : 'Striker',
          defenderOrKeeperName: defenderOrKeeper
            ? (language === 'ar' ? defenderOrKeeper.nameAr : defenderOrKeeper.name)
            : 'Keeper',
          isUserAttacking: userIsAttacking,
          distanceYard: chosenType === 'free_kick' ? 24 : 12
        });
        return;
      }

      simulateAutonomousEvents(nextMin);
    }, 1000 / matchSpeed);

    return () => clearInterval(interval);
  }, [isPlaying, activeMoment, isMatchOver, matchSpeed, isUserHome, homeTeam, awayTeam, language]);

  // 60FPS Tactical Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Pitch Grass Texture & Lines
      const grassGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grassGrad.addColorStop(0, '#11421e');
      grassGrad.addColorStop(1, '#0d3618');
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Mowed grass strips
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      for (let i = 0; i < canvas.width; i += 70) {
        if ((i / 70) % 2 === 0) {
          ctx.fillRect(i, 0, 70, canvas.height);
        }
      }

      // Pitch White Lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 2;

      // Outer boundary
      ctx.strokeRect(30, 20, canvas.width - 60, canvas.height - 40);

      // Center Line
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2, 20);
      ctx.lineTo(canvas.width / 2, canvas.height - 20);
      ctx.stroke();

      // Center Circle & Spot
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 60, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 3, 0, Math.PI * 2);
      ctx.fill();

      // Penalty Boxes
      // Left box (Home)
      ctx.strokeRect(30, canvas.height / 2 - 90, 110, 180);
      ctx.strokeRect(30, canvas.height / 2 - 45, 40, 90);
      ctx.beginPath();
      ctx.arc(140, canvas.height / 2, 35, -Math.PI / 2.5, Math.PI / 2.5);
      ctx.stroke();

      // Right box (Away)
      ctx.strokeRect(canvas.width - 140, canvas.height / 2 - 90, 110, 180);
      ctx.strokeRect(canvas.width - 70, canvas.height / 2 - 45, 40, 90);
      ctx.beginPath();
      ctx.arc(canvas.width - 140, canvas.height / 2, 35, Math.PI - Math.PI / 2.5, Math.PI + Math.PI / 2.5);
      ctx.stroke();

      // Animate Ball
      const ball = ballPosRef.current;
      // Wander towards attacking third depending on minute
      const targetBallX = possessionRef.current === 'home' 
        ? canvas.width * 0.65 + Math.sin(Date.now() / 600) * 80
        : canvas.width * 0.35 + Math.cos(Date.now() / 600) * 80;
      const targetBallY = canvas.height / 2 + Math.sin(Date.now() / 900) * 120;

      ball.x += (targetBallX - ball.x) * 0.04;
      ball.y += (targetBallY - ball.y) * 0.04;

      // Draw Ball
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Animate and render players
      playersRef.current.forEach(player => {
        // Move towards ball with tactical bounding
        const dx = ball.x - player.x;
        const dy = ball.y - player.y;
        player.x += (player.targetX + dx * 0.12 - player.x) * 0.05;
        player.y += (player.targetY + dy * 0.12 - player.y) * 0.05;

        // Player shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(player.x, player.y + 4, 8, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Player Circle
        ctx.fillStyle = player.color;
        ctx.beginPath();
        ctx.arc(player.x, player.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Number
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px Chakra Petch, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(player.number), player.x, player.y);
      });

      frameIdRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (frameIdRef.current) cancelAnimationFrame(frameIdRef.current);
    };
  }, []);

  // Handle resolution of interactive key moment
  const handleMomentComplete = (success: boolean, msgAr: string, msgEn: string) => {
    if (!activeMoment) return;

    if (activeMoment.isUserAttacking && success) {
      // User scored!
      if (isUserHome) {
        setHomeScore(s => s + 1);
        setHomeXG(xg => +(xg + 0.75).toFixed(2));
      } else {
        setAwayScore(s => s + 1);
        setAwayXG(xg => +(xg + 0.75).toFixed(2));
      }
      const goalEv: MatchEvent = {
        minute: activeMoment.minute,
        type: 'goal',
        teamId: isUserHome ? homeTeam.id : awayTeam.id,
        playerName: activeMoment.attackerName,
        isHome: isUserHome,
        descriptionAr: msgAr,
        descriptionEn: msgEn
      };
      setEvents(prev => [goalEv, ...prev]);
    } else if (!activeMoment.isUserAttacking && !success) {
      // Opponent scored on failed tackle!
      if (isUserHome) {
        setAwayScore(s => s + 1);
        setAwayXG(xg => +(xg + 0.65).toFixed(2));
      } else {
        setHomeScore(s => s + 1);
        setHomeXG(xg => +(xg + 0.65).toFixed(2));
      }
      const goalEv: MatchEvent = {
        minute: activeMoment.minute,
        type: 'goal',
        teamId: isUserHome ? awayTeam.id : homeTeam.id,
        playerName: activeMoment.attackerName,
        isHome: !isUserHome,
        descriptionAr: msgAr,
        descriptionEn: msgEn
      };
      setEvents(prev => [goalEv, ...prev]);
    }

    setCommentary(language === 'ar' ? msgAr : msgEn);
    setActiveMoment(null);
  };

  // Instant simulate to full-time and immediately return the final match result
  const instantSimulate = () => {
    soundService.playWhistle(true);
    setIsPlaying(false);

    const remainingMins = Math.max(5, 90 - minuteRef.current);
    const remainingFactor = remainingMins / 90;
    const ratingDiff = (homeTeam.rating - awayTeam.rating) * 0.045;
    const homeExpected = Math.max(0.25, (1.35 + ratingDiff) * remainingFactor);
    const awayExpected = Math.max(0.2, (1.1 - ratingDiff) * remainingFactor);

    const additionalHome = Math.min(
      4,
      Math.max(0, Math.round(homeExpected * (0.4 + Math.random() * 1.25)))
    );
    const additionalAway = Math.min(
      4,
      Math.max(0, Math.round(awayExpected * (0.4 + Math.random() * 1.25)))
    );

    const finalHome = homeScore + additionalHome;
    const finalAway = awayScore + additionalAway;
    const simEvents: MatchEvent[] = [...events];

    for (let i = 0; i < additionalHome; i++) {
      const scorer = pickRealisticGoalScorer(homeTeam);
      const goalMin = Math.min(
        89,
        Math.max(minuteRef.current + 1, Math.floor(minuteRef.current + Math.random() * remainingMins))
      );
      if (scorer) {
        simEvents.push({
          minute: goalMin,
          type: 'goal',
          teamId: homeTeam.id,
          playerName: scorer.name,
          playerNameAr: scorer.nameAr,
          isHome: true,
          descriptionAr: `هدف ${homeTeam.nameAr} بتوقيع ${scorer.nameAr}!`,
          descriptionEn: `Goal for ${homeTeam.name} by ${scorer.name}!`
        });
      }
    }

    for (let i = 0; i < additionalAway; i++) {
      const scorer = pickRealisticGoalScorer(awayTeam);
      const goalMin = Math.min(
        89,
        Math.max(minuteRef.current + 1, Math.floor(minuteRef.current + Math.random() * remainingMins))
      );
      if (scorer) {
        simEvents.push({
          minute: goalMin,
          type: 'goal',
          teamId: awayTeam.id,
          playerName: scorer.name,
          playerNameAr: scorer.nameAr,
          isHome: false,
          descriptionAr: `هدف ${awayTeam.nameAr} بتوقيع ${scorer.nameAr}!`,
          descriptionEn: `Goal for ${awayTeam.name} by ${scorer.name}!`
        });
      }
    }

    simEvents.sort((a, b) => a.minute - b.minute);

    const estHomeShots = Math.max(finalHome + 2, homeShots + additionalHome * 2 + Math.floor(Math.random() * 4));
    const estAwayShots = Math.max(finalAway + 2, awayShots + additionalAway * 2 + Math.floor(Math.random() * 4));
    const statsPayload: MatchStatsSummary = {
      homePossession: possessionHome,
      awayPossession: 100 - possessionHome,
      homeShots: estHomeShots,
      awayShots: estAwayShots,
      homeChances: Math.max(finalHome + 1, Math.round(estHomeShots * 0.72)),
      awayChances: Math.max(finalAway + 1, Math.round(estAwayShots * 0.72))
    };

    minuteRef.current = 90;
    setHomeScore(finalHome);
    setAwayScore(finalAway);
    setMinute(90);
    setIsMatchOver(true);
    setEvents(simEvents);

    onMatchFinish(finalHome, finalAway, simEvents, statsPayload);
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#050c20] text-white flex flex-col font-['Readex_Pro',sans-serif] select-none overflow-hidden">
      {/* Dynamic European / Stadium Atmospheric Backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <img
          src={
            competitionTheme?.backdropImage ||
            '/assets/backgrounds/career_bg_orange.jpg'
          }
          alt={competitionTheme?.nameEn || 'Stadium Matchday Backdrop'}
          className="w-full h-full object-cover opacity-55 scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(8,16,42,0.38) 0%, rgba(4,10,26,0.72) 78%, rgba(4,8,20,0.86) 100%)'
          }}
        />
      </div>

      {/* Top Match Scoreboard Header */}
      <div
        className="relative z-10 bg-[#0b1021]/90 backdrop-blur-md border-b px-6 py-3 flex items-center justify-between"
        style={{
          borderBottomColor: competitionTheme ? `${competitionTheme.accentColor}66` : '#1e293b'
        }}
      >
        {/* Home Club */}
        <div className="flex items-center gap-3 w-1/3">
          <CrestBadge value={homeTeam.badge} alt={homeTeam.name} className="w-9 h-9" emojiClassName="text-3xl" />
          <div>
            <div className="font-extrabold text-base md:text-lg flex items-center gap-2">
              <span>{language === 'ar' ? homeTeam.nameAr : homeTeam.name}</span>
              {isUserHome && <span className="text-[10px] bg-[#d4ff00] text-black font-bold px-1.5 py-0.5 rounded">YOU</span>}
            </div>
            <div className="text-xs text-slate-400">
              {language === 'ar' ? `المدرب: ${isUserHome ? 'أنت' : 'الذكاء الاصطناعي'}` : `Mgr: ${isUserHome ? 'You' : 'AI'}`}
            </div>
          </div>
        </div>

        {/* Center Live Score, Competition Pill & Clock */}
        <div className="flex flex-col items-center justify-center">
          {competitionTheme && (
            <div
              className="mb-1 px-3 py-0.5 rounded-full text-[10px] font-black tracking-wide border flex items-center gap-1.5 shadow"
              style={{
                backgroundColor: `${competitionTheme.accentColor}30`,
                borderColor: `${competitionTheme.accentColor}88`,
                color: '#ffffff'
              }}
            >
              <span>{competitionTheme.badge}</span>
              <span>
                {language === 'ar'
                  ? `${competitionTheme.nameAr} · ${competitionTheme.roundNameAr}`
                  : `${competitionTheme.nameEn} · ${competitionTheme.roundNameEn}`}
              </span>
            </div>
          )}
          <div className="flex items-center gap-3">
            <span className="text-3xl md:text-4xl font-black font-['Chakra_Petch',sans-serif] tabular-nums text-white">
              {homeScore}
            </span>
            <span className="text-slate-500 font-bold text-xl">-</span>
            <span className="text-3xl md:text-4xl font-black font-['Chakra_Petch',sans-serif] tabular-nums text-white">
              {awayScore}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span className="text-xs font-mono font-bold text-[#d4ff00] tracking-wider">
              {minute}&apos; {minute > 45 && minute < 50 ? '+1' : ''}
            </span>
          </div>
        </div>

        {/* Away Club */}
        <div className="flex items-center justify-end gap-3 w-1/3">
          <div className="text-right">
            <div className="font-extrabold text-base md:text-lg flex items-center justify-end gap-2">
              {!isUserHome && <span className="text-[10px] bg-[#d4ff00] text-black font-bold px-1.5 py-0.5 rounded">YOU</span>}
              <span>{language === 'ar' ? awayTeam.nameAr : awayTeam.name}</span>
            </div>
            <div className="text-xs text-slate-400">
              {language === 'ar' ? `المدرب: ${!isUserHome ? 'أنت' : 'الذكاء الاصطناعي'}` : `Mgr: ${!isUserHome ? 'You' : 'AI'}`}
            </div>
          </div>
          <CrestBadge value={awayTeam.badge} alt={awayTeam.name} className="w-9 h-9" emojiClassName="text-3xl" />
        </div>
      </div>

      {/* Main Pitch Viewport */}
      <div className="relative z-10 flex-1 overflow-hidden flex items-center justify-center p-3">
        <canvas
          ref={canvasRef}
          width={800}
          height={480}
          className="rounded-xl shadow-2xl border-4 max-h-full max-w-full object-contain"
          style={{
            borderColor: competitionTheme ? `${competitionTheme.accentColor}99` : '#1e293b'
          }}
        />

        {/* Floating Quick Stats on Pitch Perimeter */}
        <div className="absolute top-6 left-6 pointer-events-none bg-black/60 backdrop-blur-md border border-white/10 rounded-lg p-2.5 text-xs font-mono space-y-1">
          <div className="text-slate-300 flex justify-between gap-4">
            <span>{language === 'ar' ? 'الاستحواذ' : 'Possession'}</span>
            <span className="text-[#d4ff00] font-bold">{possessionHome}% - {100 - possessionHome}%</span>
          </div>
          <div className="text-slate-300 flex justify-between gap-4">
            <span>{language === 'ar' ? 'التسديدات' : 'Shots'}</span>
            <span className="font-bold">{homeShots} - {awayShots}</span>
          </div>
          <div className="text-slate-300 flex justify-between gap-4">
            <span>xG</span>
            <span className="font-bold text-cyan-400">{homeXG} - {awayXG}</span>
          </div>
        </div>

        {/* Substitution Trigger Button */}
        <button
          type="button"
          onClick={() => { soundService.playClick(); setIsSubModalOpen(true); }}
          className="absolute top-6 right-6 bg-slate-900/80 hover:bg-slate-800 border border-white/20 text-xs px-3 py-2 rounded-lg font-bold flex items-center gap-1.5 cursor-pointer shadow-lg"
        >
          <Users className="w-4 h-4 text-[#d4ff00]" />
          <span>{language === 'ar' ? 'إجراء تبديل' : 'Substitution'}</span>
        </button>

        {/* Live Commentary Marquee */}
        <div className="absolute bottom-6 left-6 right-6 bg-[#0a0f24]/90 backdrop-blur-md border border-[#3b82f6]/30 rounded-xl px-5 py-2.5 flex items-center justify-between shadow-xl">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 bg-[#d4ff00] text-black font-black text-xs rounded">
              {language === 'ar' ? 'المعلق' : 'LIVE'}
            </span>
            <p className="text-sm font-medium text-slate-100 animate-in fade-in">
              {commentary}
            </p>
          </div>
          <span className="text-xs text-slate-300 font-mono hidden md:inline">
            {competitionTheme
              ? `${competitionTheme.badge} ${
                  language === 'ar' ? competitionTheme.nameAr : competitionTheme.nameEn
                } · ${homeTeam.stadium}`
              : homeTeam.stadium}
          </span>
        </div>
      </div>

      {/* Bottom Match Speed & Controls Bar */}
      <div
        className="relative z-10 bg-[#0b1021]/92 backdrop-blur-md border-t px-6 py-3 flex items-center justify-between"
        style={{
          borderTopColor: competitionTheme ? `${competitionTheme.accentColor}55` : '#1e293b'
        }}
      >
        {/* Speed selectors */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { soundService.playClick(); setIsPlaying(!isPlaying); }}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors cursor-pointer"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => { soundService.playClick(); setMatchSpeed(1); }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
              matchSpeed === 1 ? 'bg-[#d4ff00] text-black border-[#d4ff00]' : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            1x
          </button>
          <button
            type="button"
            onClick={() => { soundService.playClick(); setMatchSpeed(2); }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
              matchSpeed === 2 ? 'bg-[#d4ff00] text-black border-[#d4ff00]' : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            2x
          </button>
          <button
            type="button"
            onClick={() => { soundService.playClick(); setMatchSpeed(4); }}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
              matchSpeed === 4 ? 'bg-[#d4ff00] text-black border-[#d4ff00]' : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            4x
          </button>
          <button
            type="button"
            onClick={instantSimulate}
            disabled={isMatchOver}
            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600/30 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/40 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'تخطي للنهاية' : 'Instant Sim'}</span>
          </button>
        </div>

        {/* Audio Mute toggle */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setIsMuted(soundService.toggleMute());
            }}
            className="p-2 text-slate-400 hover:text-white bg-slate-800/80 rounded-lg cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Finish Button when full-time reached */}
          {isMatchOver && (
            <button
              type="button"
              onClick={() =>
                onMatchFinish(homeScore, awayScore, events, {
                  homePossession: possessionHome,
                  awayPossession: 100 - possessionHome,
                  homeShots: Math.max(homeScore, homeShots),
                  awayShots: Math.max(awayScore, awayShots),
                  homeChances: Math.max(homeScore, Math.round(homeXG * 3.5) + Math.floor(homeShots * 0.4)),
                  awayChances: Math.max(awayScore, Math.round(awayXG * 3.5) + Math.floor(awayShots * 0.4))
                })
              }
              className="px-6 py-2 bg-[#d4ff00] hover:bg-[#b8e600] text-black font-extrabold text-sm rounded-xl shadow-lg transition-transform active:scale-95 cursor-pointer animate-pulse"
            >
              {language === 'ar' ? 'عرض تقرير المباراة' : 'View Match Summary'}
            </button>
          )}
        </div>
      </div>

      {/* Interactive Key Moment Modal Component */}
      {activeMoment && (
        <InteractiveMomentOverlay
          moment={activeMoment}
          language={language}
          onComplete={handleMomentComplete}
        />
      )}

      {/* Quick In-Match Substitution Modal */}
      {isSubModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#0b1021] border border-[#1e293b] rounded-2xl w-full max-w-lg p-5">
            <h3 className="text-lg font-bold mb-3 flex items-center gap-2">
              <Users className="w-5 h-5 text-[#d4ff00]" />
              {language === 'ar' ? 'تبديلات تكتيكية سريعة' : 'Tactical Substitutions'}
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {userTeamRoster.slice(11).map(player => {
                const isInjured = Boolean(player.injury && player.injury.matchesRemaining > 0);
                return (
                  <div
                    key={player.id}
                    className={`p-2.5 rounded-xl flex items-center justify-between gap-2 ${
                      isInjured ? 'bg-rose-950/40 border border-rose-400/35' : 'bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-[#141a24] border border-slate-700/80 overflow-hidden flex items-end justify-center shrink-0">
                        <PlayerAvatar alt={player.name} className="w-9 h-9" />
                      </div>
                      <div>
                        <div className="font-bold text-sm flex items-center gap-1.5">
                          <span>{language === 'ar' ? player.nameAr : player.name}</span>
                          {isInjured && player.injury && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-200 font-bold">
                              {language === 'ar'
                                ? `🚑 مصاب (${player.injury.matchesRemaining} م)`
                                : `🚑 INJ (${player.injury.matchesRemaining}m)`}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">
                          {player.position} · OVR: {player.overall} ·{' '}
                          {language === 'ar' ? 'اللياقة' : 'Stamina'}: {player.stamina}%
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isInjured}
                      onClick={() => {
                        if (isInjured) return;
                        soundService.playSuccess();
                        const outgoing = userTeamRoster.slice(1, 11).find(sp => sp.position === player.position) || userTeamRoster[10];
                        const subEv: MatchEvent = {
                          minute: Math.max(1, minuteRef.current),
                          type: 'sub',
                          teamId: isUserHome ? homeTeam.id : awayTeam.id,
                          isHome: isUserHome,
                          subInName: player.name,
                          subInNameAr: player.nameAr,
                          subOutName: outgoing?.name,
                          subOutNameAr: outgoing?.nameAr,
                          descriptionAr: `تبديل: دخول ${player.nameAr}${outgoing ? ` وخروج ${outgoing.nameAr}` : ''}`,
                          descriptionEn: `Sub: ${player.name} replaces ${outgoing?.name || 'starter'}`
                        };
                        setEvents(prev => [subEv, ...prev]);
                        setIsSubModalOpen(false);
                        setCommentary(
                          language === 'ar'
                            ? `تبديل في صفوف فريقك: دخول ${player.nameAr} لإضفاء الحيوية!`
                            : `Substitution: ${player.name} brought on to energize the squad!`
                        );
                      }}
                      className={`px-3 py-1 text-xs font-bold rounded-lg ${
                        isInjured
                          ? 'bg-rose-900/50 text-rose-300 cursor-not-allowed opacity-65'
                          : 'bg-[#d4ff00] text-black cursor-pointer hover:brightness-110'
                      }`}
                    >
                      {isInjured
                        ? language === 'ar'
                          ? 'مصاب'
                          : 'Injured'
                        : language === 'ar'
                        ? 'إشراك الآن'
                        : 'Bring On'}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setIsSubModalOpen(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer hover:bg-slate-700"
              >
                {language === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
