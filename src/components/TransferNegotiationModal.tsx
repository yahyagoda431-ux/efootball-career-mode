import React, { useState, useMemo } from 'react';
import { DifficultyLevel, LoanInfo, OutgoingTransferOffer, Player, Team } from '../types/game';
import { getDifficultyProfile } from '../utils/difficulty';
import { soundService } from '../services/sound';
import { PlayerAvatar } from './PlayerAvatar';
import { PhoneOff, ChevronLeft, ChevronRight, CheckCircle2, Sparkles, Edit3, Users } from 'lucide-react';

interface Props {
  player: Player;
  userTeam: Team;
  approvedOffer?: OutgoingTransferOffer;
  difficulty?: DifficultyLevel;
  language: 'ar' | 'en';
  sellingClubName?: string;
  onCompleteSigning: (
    player: Player,
    paidNowFee: number,
    offeredWage: number,
    exchangePlayerId?: string,
    loanInfo?: LoanInfo
  ) => void;
  onClose: () => void;
}

const MANAGER_DIRECTORY: Record<string, { name: string; club: string; clubAr: string }> = {
  Germany: { name: 'Xabi Alonso', club: 'Leverkusen', clubAr: 'باير ليفركوزن' },
  England: { name: 'Andoni Iraola', club: 'Premier Club', clubAr: 'نادي إنجليزي' },
  Spain: { name: 'Míchel Sánchez', club: 'LaLiga Club', clubAr: 'نادي إسباني' },
  France: { name: 'Luis Enrique', club: 'Ligue 1 Club', clubAr: 'نادي فرنسي' },
  Brazil: { name: 'Abel Ferreira', club: 'Brasileirão Club', clubAr: 'نادي برازيلي' },
  Argentina: { name: 'Marcelo Gallardo', club: 'Primera Club', clubAr: 'نادي أرجنتيني' },
  Italy: { name: 'Simone Inzaghi', club: 'Serie A Club', clubAr: 'نادي إيطالي' },
  Portugal: { name: 'Rúben Amorim', club: 'Primeira Club', clubAr: 'نادي برتغالي' },
  Egypt: { name: 'Marcel Koller', club: 'Egyptian League', clubAr: 'الدوري المصري' },
  'Saudi Arabia': { name: 'Jorge Jesus', club: 'Roshn League', clubAr: 'دوري روشن' }
};

const BONUS_OPTIONS = [
  { id: 'none', labelEn: 'NONE', labelAr: 'لا يوجد', valueM: 0 },
  { id: 'goals', labelEn: '€2.50M (10 GOALS)', labelAr: '€2.50M (10 أهداف)', valueM: 2.5 },
  { id: 'trophy', labelEn: '€5.00M (TROPHY)', labelAr: '€5.00M (بطولة)', valueM: 5.0 },
  { id: 'apps', labelEn: '€8.00M (25 APPS)', labelAr: '€8.00M (25 مباراة)', valueM: 8.0 }
] as const;

const CLAUSE_OPTIONS = [
  { id: 'included', labelEn: 'INCLUDED', labelAr: 'مشمولة' },
  { id: 'sellon', labelEn: '10% SELL-ON CLAUSE', labelAr: '10% نسبة إعادة بيع' },
  { id: 'release', labelEn: 'RELEASE CLAUSE', labelAr: 'شرط جزائي مرن' }
] as const;

export const TransferNegotiationModal: React.FC<Props> = ({
  player,
  userTeam,
  approvedOffer,
  difficulty = 'normal',
  language,
  sellingClubName,
  onCompleteSigning,
  onClose
}) => {
  const dealKind = approvedOffer?.kind || (player.isFreeAgent ? 'free_agent' : 'buy');
  const isFreeAgentDeal = dealKind === 'free_agent';
  const isLoanDeal = dealKind === 'loan';

  const diffProfile = getDifficultyProfile(difficulty);
  const initialFee = isFreeAgentDeal
    ? 0
    : isLoanDeal
    ? approvedOffer?.initialFee ?? Math.max(0.5, Number((player.value * 0.1).toFixed(1)))
    : approvedOffer?.initialFee ?? Math.max(1, Number(player.value.toFixed(1)));
  const askingTarget = isFreeAgentDeal
    ? 0
    : isLoanDeal
    ? Math.max(0.5, Number((player.value * 0.12 * diffProfile.askingPriceMultiplier).toFixed(2)))
    : Math.max(1, Number((player.value * diffProfile.askingPriceMultiplier).toFixed(2)));

  const [activeRow, setActiveRow] = useState<'startDate' | 'fee' | 'instalments' | 'exchange' | 'bonus' | 'clauses' | 'wage'>('fee');
  const [startDate, setStartDate] = useState<'immediate' | 'end_season'>('immediate');
  const [transferFee, setTransferFee] = useState<number>(initialFee);
  const [signingBonus, setSigningBonus] = useState<number>(approvedOffer?.signingBonus ?? (player.overall >= 80 ? 1.5 : 0.5));
  const [contractYears, setContractYears] = useState<number>(approvedOffer?.contractYears ?? 3);
  const [loanDurationMonths, setLoanDurationMonths] = useState<6 | 12>(approvedOffer?.loanDurationMonths ?? 12);
  const [wageSharePct, setWageSharePct] = useState<number>(approvedOffer?.wageSharePct ?? 75);
  const [includeBuyOption, setIncludeBuyOption] = useState<boolean>(Boolean(approvedOffer?.buyOptionFee));
  const [buyOptionFee, setBuyOptionFee] = useState<number>(
    approvedOffer?.buyOptionFee ?? Math.max(2, Number((player.value * 1.1).toFixed(1)))
  );
  const [isEditingFee, setIsEditingFee] = useState<boolean>(false);
  const [instalments, setInstalments] = useState<1 | 2 | 3>(1);
  const [exchangePlayerId, setExchangePlayerId] = useState<string>('');
  const [showExchangePicker, setShowExchangePicker] = useState<boolean>(false);
  const [bonusIdx, setBonusIdx] = useState<number>(0);
  const [clauseIdx, setClauseIdx] = useState<number>(0);
  const [offeredWage, setOfferedWage] = useState<number>(approvedOffer?.offeredWage ?? player.wage);

  const [tension, setTension] = useState<'low' | 'medium' | 'high' | 'agreed' | 'walked'>('low');
  const [attempts, setAttempts] = useState<number>(0);
  const [customDialogue, setCustomDialogue] = useState<{ en: string; ar: string } | null>(null);

  const managerInfo = useMemo(() => {
    if (isFreeAgentDeal) {
      return {
        name: language === 'ar' ? 'وكيل أعمال اللاعب' : 'Player Agent',
        clubLabel: language === 'ar' ? 'لاعب حر (بدون نادي)' : 'Free Agent Representative'
      };
    }
    const entry = MANAGER_DIRECTORY[player.nationality] || {
      name: 'Andoni Iraola',
      club: 'International Club',
      clubAr: 'نادي دولي'
    };
    return {
      name: entry.name,
      clubLabel:
        sellingClubName ||
        (language === 'ar' ? player.clubNameAr || entry.clubAr : player.clubName || entry.club)
    };
  }, [isFreeAgentDeal, player.nationality, player.clubName, player.clubNameAr, sellingClubName, language]);

  const exchangePlayer = useMemo(
    () => userTeam.players.find(p => p.id === exchangePlayerId) || null,
    [userTeam.players, exchangePlayerId]
  );

  // Swap candidates (keep at least 11 players in squad)
  const swapCandidates = useMemo(
    () => (userTeam.players.length > 11 ? userTeam.players.slice(11) : userTeam.players.slice(-4)),
    [userTeam.players]
  );

  const selectedBonus = BONUS_OPTIONS[bonusIdx];
  const selectedClause = CLAUSE_OPTIONS[clauseIdx];

  // Financial Calculations
  const exchangeOffset =
    !isFreeAgentDeal && !isLoanDeal && exchangePlayer
      ? Number((exchangePlayer.value * 0.85).toFixed(2))
      : 0;
  const netCashFee = isFreeAgentDeal
    ? Number(signingBonus.toFixed(2))
    : isLoanDeal
    ? Number(transferFee.toFixed(2))
    : Math.max(0.5, Number((transferFee - exchangeOffset).toFixed(2)));
  const paidNowRatio = isFreeAgentDeal || isLoanDeal ? 1 : instalments === 1 ? 1 : instalments === 2 ? 0.6 : 0.4;
  const paidNow = Number((netCashFee * paidNowRatio).toFixed(2));
  const futurePayments = Number((netCashFee - paidNow).toFixed(2));
  const addOnsValue = selectedBonus.valueM;
  const budgetRemaining = Number((userTeam.transferBudget - paidNow).toFixed(2));
  const totalPackageValue = Number((netCashFee + exchangeOffset + addOnsValue * 0.7).toFixed(2));

  const playerNameParts = (language === 'ar' ? player.nameAr : player.name).trim().split(/\s+/);
  const firstName = playerNameParts.length > 1 ? playerNameParts.slice(0, -1).join(' ') : '';
  const lastName = playerNameParts[playerNameParts.length - 1] || player.name;

  const formatExactMillions = (valM: number) => {
    const exact = Math.round(valM * 1_000_000);
    return `€${exact.toLocaleString('en-US')}`;
  };

  const handleAdjustFee = (delta: number) => {
    soundService.playClick();
    setActiveRow('fee');
    if (isFreeAgentDeal) {
      setSigningBonus(prev => Math.max(0, Number((prev + delta).toFixed(1))));
    } else {
      setTransferFee(prev => Math.max(isLoanDeal ? 0 : 0.5, Number((prev + delta).toFixed(1))));
    }
  };

  const handleResetOffer = () => {
    soundService.playClick();
    setStartDate('immediate');
    setTransferFee(initialFee);
    setSigningBonus(approvedOffer?.signingBonus ?? 0.5);
    setContractYears(approvedOffer?.contractYears ?? 3);
    setLoanDurationMonths(approvedOffer?.loanDurationMonths ?? 12);
    setWageSharePct(approvedOffer?.wageSharePct ?? 75);
    setInstalments(1);
    setExchangePlayerId('');
    setBonusIdx(0);
    setClauseIdx(0);
    setOfferedWage(approvedOffer?.offeredWage ?? player.wage);
    setShowExchangePicker(false);
    setIsEditingFee(false);
    setCustomDialogue(null);
    if (tension === 'agreed') setTension('low');
  };

  const buildLoanPayload = (): LoanInfo | undefined => {
    if (!isLoanDeal) return undefined;
    return {
      direction: 'incoming',
      otherClubId: player.clubId || 'intl_club',
      otherClubName: player.clubName || managerInfo.clubLabel,
      otherClubNameAr: player.clubNameAr || managerInfo.clubLabel,
      durationMonths: loanDurationMonths,
      remainingSeasons: 1,
      loanFee: paidNow,
      wageSharePct,
      buyOptionFee: includeBuyOption ? buyOptionFee : undefined
    };
  };

  const handleMakeOffer = () => {
    if (tension === 'walked') return;

    if (budgetRemaining < 0) {
      soundService.playKick();
      setTension('high');
      setCustomDialogue({
        en: `Your club budget only has €${userTeam.transferBudget.toFixed(2)}M available now. Lower the upfront fee or split payments.`,
        ar: `الميزانية المتاحة الآن €${userTeam.transferBudget.toFixed(2)}M فقط. خفّض المبلغ أو عدّل طريقة الدفع.`
      });
      return;
    }

    const effectiveWage = isLoanDeal
      ? Math.max(10, Math.round(player.wage * (wageSharePct / 100)))
      : offeredWage;

    if (tension === 'agreed') {
      soundService.playSuccess();
      onCompleteSigning(
        {
          ...player,
          isFreeAgent: false,
          contractYears: isLoanDeal ? undefined : contractYears
        },
        paidNow,
        effectiveWage,
        isFreeAgentDeal || isLoanDeal ? undefined : exchangePlayer?.id,
        buildLoanPayload()
      );
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    // 1. Free Agent Negotiation Rules
    if (isFreeAgentDeal) {
      const minWageAccepted = player.wage * (difficulty === 'legend' ? 1.02 : difficulty === 'hard' ? 0.95 : 0.88);
      const minBonus = player.overall >= 81 ? 1.0 : 0.2;
      if (offeredWage >= minWageAccepted && signingBonus >= minBonus) {
        soundService.playSuccess();
        setTension('agreed');
        setCustomDialogue({
          en: `Agreed! ${player.name} signs as a Free Agent for ${contractYears} years at €${offeredWage}K/wk.`,
          ar: `تم الاتفاق! يوقّع ${player.nameAr} مجاناً لمدة ${contractYears} سنوات براتب €${offeredWage}K أسبوعياً.`
        });
        setTimeout(() => {
          onCompleteSigning(
            { ...player, isFreeAgent: false, contractYears },
            paidNow,
            offeredWage,
            undefined,
            undefined
          );
        }, 1050);
      } else if (nextAttempts >= diffProfile.walkoutMaxAttempts && offeredWage < minWageAccepted * 0.82) {
        soundService.playKick();
        setTension('walked');
        setCustomDialogue({
          en: `${player.name}'s agent rejected the contract and will explore other clubs.`,
          ar: `انسحب وكيل ${player.nameAr} من المفاوضات وسينظر في عروض أندية أخرى.`
        });
      } else {
        soundService.playKick();
        setTension('medium');
        setCustomDialogue({
          en: `${player.name} seeks around €${Math.round(minWageAccepted)}K/wk wage and a €${minBonus}M signing bonus.`,
          ar: `يطلب ${player.nameAr} راتباً يقارب €${Math.round(minWageAccepted)}K أسبوعياً ومكافأة توقيع €${minBonus}M.`
        });
      }
      return;
    }

    // 2. Loan Negotiation Rules
    if (isLoanDeal) {
      const minWagePct = difficulty === 'legend' ? 85 : difficulty === 'hard' ? 75 : 50;
      const minLoanFee = Math.max(0.5, Number((player.value * 0.08 * diffProfile.minOfferRatio).toFixed(1)));
      if (wageSharePct >= minWagePct && transferFee >= minLoanFee) {
        soundService.playSuccess();
        setTension('agreed');
        setCustomDialogue({
          en: `Loan agreed! ${player.name} joins on a ${loanDurationMonths}-month loan (${wageSharePct}% wages covered).`,
          ar: `تمت الموافقة على الإعارة! ينضم ${player.nameAr} لمدة ${loanDurationMonths} شهراً بتغطية ${wageSharePct}% من الراتب.`
        });
        setTimeout(() => {
          onCompleteSigning(
            { ...player, isFreeAgent: false },
            paidNow,
            effectiveWage,
            undefined,
            buildLoanPayload()
          );
        }, 1050);
      } else if (nextAttempts >= diffProfile.walkoutMaxAttempts && wageSharePct < 50) {
        soundService.playKick();
        setTension('walked');
        setCustomDialogue({
          en: `We cannot loan ${player.name} if we still pay most of the salary. Talks ended.`,
          ar: `لا يمكننا إعارة ${player.nameAr} مع تحملنا معظم راتبه. انتهت المفاوضات.`
        });
      } else {
        soundService.playKick();
        setTension('medium');
        setCustomDialogue({
          en: `Cover at least ${minWagePct}% of his wages and €${minLoanFee}M loan fee to seal the loan.`,
          ar: `غطِّ على الأقل ${minWagePct}% من راتب اللاعب مع رسوم إعارة €${minLoanFee}M لإتمام الإعارة.`
        });
      }
      return;
    }

    // 3. Permanent Buy Negotiation Rules
    const minFeeAccepted = askingTarget * diffProfile.minOfferRatio;
    const minWageAccepted = player.wage * (difficulty === 'legend' ? 1.0 : difficulty === 'hard' ? 0.95 : 0.9);

    if (totalPackageValue >= minFeeAccepted && offeredWage >= minWageAccepted) {
      soundService.playSuccess();
      setTension('agreed');
      setCustomDialogue({
        en: `Deal agreed! We accept your €${netCashFee.toFixed(2)}M package for ${player.name}. Ready to finalize the transfer immediately.`,
        ar: `تم الاتفاق! نقبل عرضكم بقيمة €${netCashFee.toFixed(2)}M للتخلي عن ${player.nameAr}. اضغط الآن لإتمام التوقيع الرسمي.`
      });
      setTimeout(() => {
        onCompleteSigning(
          { ...player, isFreeAgent: false, contractYears },
          paidNow,
          offeredWage,
          exchangePlayer?.id,
          undefined
        );
      }, 1150);
    } else if (offeredWage < minWageAccepted) {
      soundService.playKick();
      setTension(nextAttempts >= diffProfile.walkoutMaxAttempts ? 'high' : 'medium');
      setCustomDialogue({
        en: `The club is considering the fee, but ${player.name} expects at least €${Math.round(minWageAccepted)}K weekly wage to sign.`,
        ar: `النادي قريب من الموافقة على المبلغ، لكن ${player.nameAr} يطلب راتباً أسبوعياً لا يقل عن €${Math.round(minWageAccepted)}K.`
      });
    } else if (
      nextAttempts >= diffProfile.walkoutMaxAttempts &&
      totalPackageValue < askingTarget * (diffProfile.minOfferRatio - 0.1)
    ) {
      soundService.playKick();
      setTension('walked');
      setCustomDialogue({
        en: `That valuation is far below our expectations. Negotiations are over for now.`,
        ar: `هذا العرض أقل بكثير من تقييمنا للاعب. نعتذر، انتهت المفاوضات الآن.`
      });
    } else {
      soundService.playKick();
      const counterAsk = Number((askingTarget * (nextAttempts >= 2 ? 0.98 : 1.05)).toFixed(2));
      setTension(totalPackageValue >= askingTarget * 0.8 ? 'medium' : 'high');
      setCustomDialogue({
        en: `We value ${player.name} higher. Raise your total package closer to €${counterAsk}M (via fee, bonus, or swap) and we have a deal.`,
        ar: `نقدّر قيمة ${player.nameAr} بأعلى من ذلك. ارفع إجمالي العرض نحو €${counterAsk}M (أو أضف مكافآت/لاعب تبادلي) وسنوافق فوراً.`
      });
    }
  };

  const tensionConfig = {
    low: {
      labelEn: 'Low Tension',
      labelAr: 'توتر منخفض',
      cls: 'bg-white/5 border-white/20 text-slate-200'
    },
    medium: {
      labelEn: 'Moderate Tension',
      labelAr: 'مفاوضات متوازنة',
      cls: 'bg-amber-500/15 border-amber-400/40 text-amber-200'
    },
    high: {
      labelEn: 'High Tension',
      labelAr: 'توتر مرتفع',
      cls: 'bg-rose-500/20 border-rose-400/50 text-rose-200'
    },
    agreed: {
      labelEn: 'Deal Agreed!',
      labelAr: 'تم الاتفاق!',
      cls: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
    },
    walked: {
      labelEn: 'Talks Collapsed',
      labelAr: 'انهارت المفاوضات',
      cls: 'bg-rose-600/30 border-rose-500 text-rose-200'
    }
  }[tension];

  const displayQuote = customDialogue
    ? language === 'ar'
      ? customDialogue.ar
      : customDialogue.en
    : isFreeAgentDeal
    ? language === 'ar'
      ? `يسعدني مناقشة شروط عقد ${player.nameAr} كلاعب حر. رسوم الانتقال مجانية، لنحسم الراتب ومكافأة التوقيع.`
      : `Happy to discuss ${player.name}'s Free Agent contract. Transfer fee is €0M — let's agree on wages and bonus.`
    : isLoanDeal
    ? language === 'ar'
      ? `نرحب بإعارة ${player.nameAr} لمدة ${loanDurationMonths} شهراً. لنتفق على نسبة تحمل الراتب ورسوم الإعارة.`
      : `We're open to loaning ${player.name} for ${loanDurationMonths} months. Let's settle wage split and loan fee.`
    : language === 'ar'
    ? `يسعدنا التفاوض معكم. مستعدون لبيع ${player.nameAr} مقابل صفقة تقارب €${askingTarget.toFixed(2)}M.`
    : `Happy to see you. We would be willing to sell ${player.name} for a deal worth €${askingTarget.toFixed(2)}M.`;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-y-auto font-['Readex_Pro',sans-serif]">
      <div className="w-full max-w-5xl rounded-2xl overflow-hidden border border-white/15 shadow-[0_32px_80px_rgba(0,0,0,0.85)] bg-[#11161e] grid grid-cols-1 lg:grid-cols-12 animate-in zoom-in-95 duration-200">
        {/* LEFT / MAIN PANEL: TRANSFER PLAYER NEGOTIATION CONTROLS */}
        <div className="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-between bg-gradient-to-br from-[#141820] via-[#121720] to-[#0e141c] relative">
          <div>
            {/* Main Title */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg sm:text-xl font-black tracking-wider uppercase text-white font-['Chakra_Petch',sans-serif]">
                {isFreeAgentDeal
                  ? language === 'ar'
                    ? 'عقد لاعب حر · FREE AGENT CONTRACT'
                    : 'FREE AGENT CONTRACT'
                  : isLoanDeal
                  ? language === 'ar'
                    ? 'التفاوض على الإعارة · LOAN NEGOTIATION'
                    : 'LOAN NEGOTIATION'
                  : language === 'ar'
                  ? 'التفاوض على التعاقد · TRANSFER PLAYER'
                  : 'TRANSFER PLAYER'}
              </h2>
              <span className="text-[11px] font-mono text-cyan-300/80 uppercase">
                {language === 'ar' ? 'غرفة المفاوضات' : 'Negotiation Room'}
              </span>
            </div>

            {/* Line Items Table */}
            <div className="space-y-1.5">
              {/* Row 1: Start Date */}
              <div
                onClick={() => {
                  soundService.playClick();
                  setActiveRow('startDate');
                  setStartDate(s => (s === 'immediate' ? 'end_season' : 'immediate'));
                }}
                className={`px-4 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-all border-b border-white/10 ${
                  activeRow === 'startDate'
                    ? 'bg-gradient-to-r from-[#285966]/75 via-[#224a56]/65 to-transparent border border-[#6cc5d6]/60 shadow-[0_0_20px_rgba(72,191,219,0.18)]'
                    : 'hover:bg-white/5'
                }`}
              >
                <span className="text-xs sm:text-sm font-medium text-slate-300">
                  {language === 'ar' ? 'تاريخ الانضمام' : 'Start Date'}
                </span>
                <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-white font-['Chakra_Petch',sans-serif]">
                  {startDate === 'immediate'
                    ? language === 'ar'
                      ? 'فوري (IMMEDIATE)'
                      : 'IMMEDIATE'
                    : language === 'ar'
                    ? 'نهاية الموسم'
                    : 'END OF SEASON'}
                </span>
              </div>

              {/* Row 2: Transfer Fee / Signing Bonus / Loan Fee */}
              <div
                onClick={() => setActiveRow('fee')}
                className={`px-4 py-3 rounded-lg transition-all cursor-pointer ${
                  activeRow === 'fee'
                    ? 'bg-gradient-to-r from-[#2b5e6d]/90 via-[#244c59]/80 to-[#182934]/85 border border-[#7ad2e3]/75 shadow-[0_6px_26px_rgba(56,189,248,0.18)]'
                    : 'bg-[#1a2b36]/40 border border-white/15 hover:border-cyan-400/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-white">
                    {isFreeAgentDeal
                      ? language === 'ar'
                        ? 'مكافأة التوقيع (الانتقال €0M)'
                        : 'Signing Bonus (Free Transfer)'
                      : isLoanDeal
                      ? language === 'ar'
                        ? 'رسوم الإعارة'
                        : 'Loan Fee'
                      : language === 'ar'
                      ? 'قيمة الانتقال'
                      : 'Transfer Fee'}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        handleAdjustFee(isFreeAgentDeal || isLoanDeal ? -0.5 : -Math.max(0.5, Number((player.value * 0.05).toFixed(1))));
                      }}
                      className="w-6 h-6 rounded bg-black/30 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                      aria-label="Decrease fee"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>

                    {isEditingFee && !isFreeAgentDeal ? (
                      <input
                        type="number"
                        min={isLoanDeal ? 0 : 0.5}
                        step={0.5}
                        value={transferFee}
                        onChange={e => setTransferFee(Math.max(isLoanDeal ? 0 : 0.5, Number(e.target.value) || 0))}
                        onBlur={() => setIsEditingFee(false)}
                        autoFocus
                        className="w-28 bg-black/50 border border-cyan-300 rounded px-2 py-0.5 text-end text-sm font-black font-mono text-white focus:outline-none"
                      />
                    ) : (
                      <span className="text-sm sm:text-base font-black tracking-wide text-white font-['Chakra_Petch',sans-serif] tabular-nums">
                        {formatExactMillions(isFreeAgentDeal ? signingBonus : transferFee)}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        handleAdjustFee(isFreeAgentDeal || isLoanDeal ? 0.5 : Math.max(0.5, Number((player.value * 0.05).toFixed(1))));
                      }}
                      className="w-6 h-6 rounded bg-black/30 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                      aria-label="Increase fee"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-1.5">
                  <input
                    type="range"
                    min={isFreeAgentDeal ? 0 : isLoanDeal ? 0 : Math.max(0.5, Number((player.value * 0.4).toFixed(1)))}
                    max={isFreeAgentDeal ? 6 : isLoanDeal ? 8 : Math.max(5, Number((player.value * 1.8).toFixed(1)))}
                    step={0.5}
                    value={isFreeAgentDeal ? signingBonus : transferFee}
                    onChange={e =>
                      isFreeAgentDeal
                        ? setSigningBonus(Number(e.target.value))
                        : setTransferFee(Number(e.target.value))
                    }
                    className="w-40 sm:w-56 accent-[#7ad2e3] h-1 cursor-pointer"
                  />
                  {!isFreeAgentDeal && (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setIsEditingFee(v => !v);
                      }}
                      className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-200 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>{language === 'ar' ? 'تعديل' : 'EDIT'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Row 3: Loan Duration / Contract Years / Instalments */}
              {isLoanDeal ? (
                <div
                  onClick={() => {
                    soundService.playClick();
                    setActiveRow('instalments');
                    setLoanDurationMonths(prev => (prev === 6 ? 12 : 6));
                  }}
                  className="px-4 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-all border-b border-white/10 hover:bg-white/5"
                >
                  <span className="text-xs sm:text-sm font-medium text-slate-300">
                    {language === 'ar' ? 'مدة الإعارة' : 'Loan Duration'}
                  </span>
                  <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-white font-['Chakra_Petch',sans-serif]">
                    {loanDurationMonths === 6
                      ? language === 'ar'
                        ? '6 أشهر (نصف موسم)'
                        : '6 MONTHS'
                      : language === 'ar'
                      ? '12 شهراً (موسم كامل)'
                      : '12 MONTHS'}
                  </span>
                </div>
              ) : isFreeAgentDeal ? (
                <div
                  onClick={() => {
                    soundService.playClick();
                    setActiveRow('instalments');
                    setContractYears(prev => (prev >= 5 ? 1 : prev + 1));
                  }}
                  className="px-4 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-all border-b border-white/10 hover:bg-white/5"
                >
                  <span className="text-xs sm:text-sm font-medium text-slate-300">
                    {language === 'ar' ? 'مدة العقد' : 'Contract Length'}
                  </span>
                  <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-white font-['Chakra_Petch',sans-serif]">
                    {contractYears} {language === 'ar' ? 'سنوات' : 'YEARS'}
                  </span>
                </div>
              ) : (
                <div
                  onClick={() => {
                    soundService.playClick();
                    setActiveRow('instalments');
                    setInstalments(prev => (prev === 1 ? 2 : prev === 2 ? 3 : 1));
                  }}
                  className={`px-4 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-all border-b border-white/10 ${
                    activeRow === 'instalments'
                      ? 'bg-gradient-to-r from-[#285966]/75 via-[#224a56]/65 to-transparent border border-[#6cc5d6]/60'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-medium text-slate-300">
                    {language === 'ar' ? 'نظام الأقساط' : 'Instalments'}
                  </span>
                  <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-white font-['Chakra_Petch',sans-serif]">
                    {instalments} {language === 'ar' ? 'أقساط' : 'INSTALMENTS'}
                  </span>
                </div>
              )}

              {/* Row 4: Wage Split (Loan) OR Exchange Player (Buy) */}
              {isLoanDeal ? (
                <div
                  onClick={() => {
                    soundService.playClick();
                    setWageSharePct(prev => (prev === 50 ? 75 : prev === 75 ? 100 : 50));
                  }}
                  className="px-4 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-all border-b border-white/10 hover:bg-white/5"
                >
                  <span className="text-xs sm:text-sm font-medium text-slate-300">
                    {language === 'ar' ? 'نسبة تحمل الراتب' : 'Wage Split'}
                  </span>
                  <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-[#d4ff00] font-['Chakra_Petch',sans-serif]">
                    {wageSharePct}% (€{Math.max(10, Math.round(player.wage * (wageSharePct / 100)))}K/wk)
                  </span>
                </div>
              ) : !isFreeAgentDeal ? (
                <div className="border-b border-white/10">
                  <div
                    onClick={() => {
                      soundService.playClick();
                      setActiveRow('exchange');
                      setShowExchangePicker(v => !v);
                    }}
                    className={`px-4 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-all ${
                      activeRow === 'exchange'
                        ? 'bg-gradient-to-r from-[#285966]/75 via-[#224a56]/65 to-transparent border border-[#6cc5d6]/60'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-medium text-slate-300 flex items-center gap-1.5">
                      <span>{language === 'ar' ? 'لاعب تبادلي' : 'Exchange Player'}</span>
                    </span>
                    <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-white font-['Chakra_Petch',sans-serif]">
                      {exchangePlayer
                        ? `${language === 'ar' ? exchangePlayer.nameAr : exchangePlayer.name} (-€${exchangeOffset}M)`
                        : language === 'ar'
                        ? 'لا يوجد (NONE)'
                        : 'NONE'}
                    </span>
                  </div>

                  {showExchangePicker && (
                    <div className="px-4 py-2.5 bg-black/35 rounded-b-lg flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setExchangePlayerId('');
                          setShowExchangePicker(false);
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                          !exchangePlayerId ? 'bg-[#7ad2e3] text-black' : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {language === 'ar' ? 'بدون لاعب تبادلي' : 'NONE'}
                      </button>
                      {swapCandidates.slice(0, 6).map(cand => (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            setExchangePlayerId(cand.id);
                            setShowExchangePicker(false);
                          }}
                          className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                            exchangePlayerId === cand.id
                              ? 'bg-[#7ad2e3] text-black'
                              : 'bg-white/10 text-slate-200 hover:bg-white/20'
                          }`}
                        >
                          <Users className="w-3 h-3" />
                          <span>{language === 'ar' ? cand.nameAr : cand.name}</span>
                          <span className="font-mono opacity-80">({cand.overall})</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              {/* Row 5: Buy Option (Loan) OR Achievement Bonus */}
              {isLoanDeal ? (
                <div
                  onClick={() => {
                    soundService.playClick();
                    setIncludeBuyOption(v => !v);
                  }}
                  className="px-4 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-all border-b border-white/10 hover:bg-white/5"
                >
                  <span className="text-xs sm:text-sm font-medium text-slate-300">
                    {language === 'ar' ? 'خيار الشراء بعد الإعارة' : 'Option to Buy Clause'}
                  </span>
                  <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-white font-['Chakra_Petch',sans-serif]">
                    {includeBuyOption
                      ? `€${buyOptionFee.toFixed(1)}M`
                      : language === 'ar'
                      ? 'بدون خيار شراء'
                      : 'NONE'}
                  </span>
                </div>
              ) : (
                <div
                  onClick={() => {
                    soundService.playClick();
                    setActiveRow('bonus');
                    setBonusIdx(prev => (prev + 1) % BONUS_OPTIONS.length);
                  }}
                  className={`px-4 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-all border-b border-white/10 ${
                    activeRow === 'bonus'
                      ? 'bg-gradient-to-r from-[#285966]/75 via-[#224a56]/65 to-transparent border border-[#6cc5d6]/60'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-medium text-slate-300">
                    {language === 'ar' ? 'مكافآت الأداء' : 'Achievement Bonus'}
                  </span>
                  <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-white font-['Chakra_Petch',sans-serif]">
                    {language === 'ar' ? selectedBonus.labelAr : selectedBonus.labelEn}
                  </span>
                </div>
              )}

              {/* Row 6: Other Clauses */}
              {!isLoanDeal && (
                <div
                  onClick={() => {
                    soundService.playClick();
                    setActiveRow('clauses');
                    setClauseIdx(prev => (prev + 1) % CLAUSE_OPTIONS.length);
                  }}
                  className={`px-4 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-all border-b border-white/10 ${
                    activeRow === 'clauses'
                      ? 'bg-gradient-to-r from-[#285966]/75 via-[#224a56]/65 to-transparent border border-[#6cc5d6]/60'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-medium text-slate-300">
                    {language === 'ar' ? 'بنود أخرى' : 'Other Clauses'}
                  </span>
                  <span className="text-xs sm:text-sm font-black tracking-wide uppercase text-white font-['Chakra_Petch',sans-serif]">
                    {language === 'ar' ? selectedClause.labelAr : selectedClause.labelEn}
                  </span>
                </div>
              )}

              {/* Row 7: Weekly Wage Offer */}
              <div
                onClick={() => setActiveRow('wage')}
                className={`px-4 py-2.5 rounded-lg flex items-center justify-between cursor-pointer transition-all border-b border-white/10 ${
                  activeRow === 'wage'
                    ? 'bg-gradient-to-r from-[#285966]/75 via-[#224a56]/65 to-transparent border border-[#6cc5d6]/60'
                    : 'hover:bg-white/5'
                }`}
              >
                <span className="text-xs sm:text-sm font-medium text-slate-300">
                  {language === 'ar' ? 'الراتب الأسبوعي المعروض' : 'Weekly Wage Offer'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      soundService.playClick();
                      setOfferedWage(w => Math.max(10, w - 10));
                    }}
                    className="w-5 h-5 rounded bg-white/10 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <span className="text-xs sm:text-sm font-black text-white font-['Chakra_Petch',sans-serif] tabular-nums">
                    €{offeredWage}K/wk
                  </span>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      soundService.playClick();
                      setOfferedWage(w => w + 10);
                    }}
                    className="w-5 h-5 rounded bg-white/10 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Financial Breakdown & Make Offer CTA */}
          <div className="mt-6 pt-4 border-t border-white/10 space-y-4">
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">
                  {language === 'ar' ? 'المدفوع الآن / الدفعات المؤجلة' : 'Paid Now / Future Payments'}
                </span>
                <span className="font-black font-mono text-white tabular-nums">
                  €{paidNow.toFixed(2)}M / €{futurePayments.toFixed(2)}M
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">
                  {language === 'ar' ? 'إضافات الأداء المحتملة' : 'Potential Add-Ons'}
                </span>
                <span className="font-black font-mono text-slate-200 tabular-nums">
                  {addOnsValue > 0 ? `€${addOnsValue.toFixed(2)}M` : '€0.00K'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">
                  {language === 'ar' ? 'الميزانية المتبقية' : 'Budget Remaining'}
                </span>
                <span
                  className={`font-black font-mono tabular-nums ${
                    budgetRemaining < 0 ? 'text-rose-400' : 'text-white'
                  }`}
                >
                  €{budgetRemaining.toFixed(2)}M
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              <button
                type="button"
                onClick={handleResetOffer}
                className="text-[11px] font-mono font-bold tracking-wider uppercase text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {language === 'ar' ? 'إعادة ضبط العرض' : 'RESET OFFER'}
              </button>

              <button
                type="button"
                disabled={tension === 'walked'}
                onClick={handleMakeOffer}
                className={`px-7 py-2.5 rounded-lg font-black text-xs sm:text-sm tracking-wide transition-all active:scale-95 cursor-pointer flex items-center gap-2 ${
                  tension === 'agreed'
                    ? 'bg-emerald-400 text-black shadow-[0_0_24px_rgba(52,211,153,0.5)]'
                    : tension === 'walked'
                    ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                    : 'bg-gradient-to-b from-white via-[#eef6fa] to-[#cbe4ef] text-[#09111a] shadow-[0_0_26px_rgba(255,255,255,0.42)] hover:brightness-105'
                }`}
              >
                {tension === 'agreed' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{language === 'ar' ? 'إتمام التعاقد الآن' : 'Complete Signing'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'تقديم العرض' : 'Make Offer'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: SCOUT RECOMMENDATION & LIVE MANAGER CALL DOSSIER */}
        <div className="lg:col-span-5 p-5 sm:p-7 bg-gradient-to-b from-[#172f3e] via-[#10222f] to-[#0b1620] border-t lg:border-t-0 lg:border-s border-white/10 flex flex-col justify-between">
          <div>
            <div className="text-center text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-200/80 mb-3">
              {language === 'ar' ? 'توصية الكشاف والمكالمة المباشرة' : 'SCOUT RECOMMENDATION'}
            </div>

            {/* On Call With Manager Card */}
            <div className="bg-white/[0.06] border border-white/15 rounded-xl p-3 flex items-center justify-between gap-3 backdrop-blur-md">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-lg bg-[#0d1822] border border-white/20 overflow-hidden flex items-end justify-center shrink-0">
                  <PlayerAvatar alt={managerInfo.name} className="w-11 h-11" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[#30d158]">
                    {language === 'ar' ? 'في مكالمة مباشرة مع' : 'On call with'}
                  </div>
                  <div className="text-sm font-extrabold text-white truncate">{managerInfo.name}</div>
                  <div className="text-[10px] text-slate-300/80 truncate">
                    {language === 'ar' ? `مدير ${managerInfo.clubLabel}` : `${managerInfo.clubLabel} Manager`}
                  </div>
                </div>
              </div>

              {/* Audio Waveform Indicator */}
              <div className="flex items-center gap-0.5 shrink-0 px-1.5" aria-hidden="true">
                <span className="w-0.5 h-2.5 bg-cyan-200/80 rounded-full animate-pulse" />
                <span className="w-0.5 h-4 bg-cyan-200 rounded-full animate-pulse" />
                <span className="w-0.5 h-3 bg-cyan-200/80 rounded-full animate-pulse" />
                <span className="w-0.5 h-2 bg-cyan-200/60 rounded-full animate-pulse" />
              </div>
            </div>

            {/* Tension Badge */}
            <div className="flex justify-center mt-4 mb-3">
              <span className={`px-4 py-1 rounded-full text-[11px] font-bold border ${tensionConfig.cls}`}>
                {language === 'ar' ? tensionConfig.labelAr : tensionConfig.labelEn}
              </span>
            </div>

            {/* Manager Spoken Quote */}
            <p className="text-center text-xs sm:text-[13px] text-slate-100/95 leading-relaxed px-2 min-h-[44px] flex items-center justify-center">
              {displayQuote}
            </p>

            {/* TransferRoom Style Player Card */}
            <div className="mt-4 rounded-xl bg-gradient-to-br from-[#233a49]/90 via-[#1a2c38]/95 to-[#12202a]/95 border border-white/20 p-4 relative overflow-hidden shadow-xl">
              {/* Giant Position Watermark */}
              <div className="pointer-events-none select-none absolute top-1 end-3 text-4xl font-black font-['Chakra_Petch',sans-serif] text-white/[0.08] tracking-tighter">
                {player.position}
              </div>

              {/* Card Header: Flag + Name + Portrait */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15 relative z-10">
                <div className="min-w-0">
                  {firstName && (
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-300/80 truncate">
                      {firstName}
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-base">{player.flag}</span>
                    <span className="text-base font-black uppercase tracking-wide text-white font-['Chakra_Petch',sans-serif] truncate">
                      {lastName}
                    </span>
                  </div>
                </div>

                <div className="w-11 h-11 rounded-lg bg-[#0d161f] border border-white/20 overflow-hidden flex items-end justify-center shrink-0">
                  <PlayerAvatar alt={player.name} className="w-11 h-11" />
                </div>
              </div>

              {/* Age | POS | OVR strip */}
              <div className="py-2.5 border-b border-white/15 flex items-center justify-between text-xs relative z-10">
                <div>
                  <span className="text-slate-300/80 me-1.5">{language === 'ar' ? 'العمر' : 'Age'}</span>
                  <span className="font-black text-white font-mono">{player.age}</span>
                </div>
                <div>
                  <span className="text-slate-300/80 me-1.5">{language === 'ar' ? 'المركز' : 'POS'}</span>
                  <span className="font-black text-white font-mono">{player.position}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-300/80">OVR</span>
                  <span className="w-6 h-6 rotate-45 rounded-xs border border-white/35 bg-white/10 flex items-center justify-center">
                    <span className="-rotate-45 font-black text-[11px] text-[#d4ff00] font-mono">
                      {player.overall}
                    </span>
                  </span>
                </div>
              </div>

              {/* Value (xTV) & Weekly Wage */}
              <div className="pt-2.5 space-y-2 text-xs relative z-10">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300/80">{language === 'ar' ? 'القيمة السوقية (xTV)' : 'Value (xTV)'}</span>
                  <span className="font-black font-mono text-white">€{player.value.toFixed(2)}M</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300/80">{language === 'ar' ? 'الراتب الأسبوعي' : 'Weekly Wage'}</span>
                  <span className="font-black font-mono text-white">€{player.wage.toFixed(2)}K</span>
                </div>
              </div>

              <div className="mt-2.5 text-end text-[9px] font-mono tracking-wider text-cyan-200/45">
                Enhanced by TransferRoom · eF Scout
              </div>
            </div>
          </div>

          {/* Red End Negotiation Phone Button */}
          <div className="mt-6 flex flex-col items-center">
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                onClose();
              }}
              className="w-12 h-12 rounded-full bg-[#ef4444] hover:bg-rose-500 text-white flex items-center justify-center shadow-[0_0_24px_rgba(239,68,68,0.5)] hover:scale-105 active:scale-95 transition-all cursor-pointer"
              aria-label="End Negotiation"
            >
              <PhoneOff className="w-5 h-5" />
            </button>
            <span className="mt-2 text-[10px] font-mono uppercase tracking-widest text-slate-300/85">
              {language === 'ar' ? 'إنهاء المفاوضة' : 'END NEGOTIATION'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
