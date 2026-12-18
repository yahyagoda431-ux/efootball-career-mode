import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { SeasonOutcome, Team } from '../types/game';
import { getLeagueMeta } from '../data/leagueRules';
import { EUROPEAN_AND_GLOBAL_TOURNAMENTS } from '../data/tournaments';
import { soundService } from '../services/sound';
import { CrestBadge } from './CrestBadge';
import { Trophy, Award, ChevronRight, RotateCcw, ArrowUpCircle, ArrowDownCircle, ShieldCheck, ShieldAlert, Briefcase, Film } from 'lucide-react';

interface Props {
  championTeam: Team;
  userTeam: Team;
  isUserChampion: boolean;
  seasonOutcome: SeasonOutcome;
  topScorerName: string;
  topScorerGoals: number;
  seasonNumber: number;
  isSackedByBoard?: boolean;
  boardConditionText?: string;
  onReviewClubOffers?: () => void;
  onWatch3DTrophy?: () => void;
  language: 'ar' | 'en';
  onStartNextSeason: () => void;
  onResetCareer: () => void;
}

export const SeasonTrophyModal: React.FC<Props> = ({
  championTeam,
  userTeam,
  isUserChampion,
  seasonOutcome,
  topScorerName,
  topScorerGoals,
  seasonNumber,
  isSackedByBoard = false,
  boardConditionText,
  onReviewClubOffers,
  onWatch3DTrophy,
  language,
  onStartNextSeason,
  onResetCareer
}) => {
  const isPositiveOutcome =
    isUserChampion ||
    seasonOutcome.outcomeType === 'promoted' ||
    Boolean(seasonOutcome.qualifiedTournamentId);

  useEffect(() => {
    soundService.playSuccess();
    if (isPositiveOutcome) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });
      const timer = setTimeout(() => {
        confetti({
          particleCount: 80,
          angle: 60,
          spread: 55,
          origin: { x: 0 }
        });
        confetti({
          particleCount: 80,
          angle: 120,
          spread: 55,
          origin: { x: 1 }
        });
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [isPositiveOutcome]);

  const nextLeagueMeta = getLeagueMeta(seasonOutcome.nextLeagueId);
  const qualifiedCup = seasonOutcome.qualifiedTournamentId
    ? EUROPEAN_AND_GLOBAL_TOURNAMENTS.find(t => t.id === seasonOutcome.qualifiedTournamentId)
    : null;

  const getOutcomeBanner = () => {
    if (seasonOutcome.outcomeType === 'relegated') {
      return {
        tone: 'border-rose-500/50 bg-rose-950/40 text-rose-200',
        icon: <ArrowDownCircle className="w-6 h-6 text-rose-400 shrink-0" />,
        titleAr: `هبوط رسمي إلى ${nextLeagueMeta.nameAr}`,
        titleEn: `Relegated to ${nextLeagueMeta.name}`,
        descAr: `احتل ${userTeam.nameAr} المركز #${seasonOutcome.rank} من ${seasonOutcome.totalTeams}. سينافس الفريق في دوري القسم الثاني الموسم القادم للصعود مجدداً.`,
        descEn: `${userTeam.name} finished #${seasonOutcome.rank} of ${seasonOutcome.totalTeams} and drops to Division 2 next season.`
      };
    }

    if (seasonOutcome.outcomeType === 'promoted') {
      return {
        tone: 'border-emerald-400/50 bg-emerald-950/40 text-emerald-100',
        icon: <ArrowUpCircle className="w-6 h-6 text-emerald-400 shrink-0" />,
        titleAr: `صعود تاريخي إلى ${nextLeagueMeta.nameAr}!`,
        titleEn: `Promoted to ${nextLeagueMeta.name}!`,
        descAr: `بعد احتلال المركز #${seasonOutcome.rank}، تأهل ${userTeam.nameAr} رسمياً للعب في دوري الدرجة الأولى الممتاز الموسم القادم.`,
        descEn: `Finishing #${seasonOutcome.rank}, ${userTeam.name} earns promotion back to the top division next season.`
      };
    }

    if (qualifiedCup) {
      return {
        tone: 'border-[#38bdf8]/50 bg-sky-950/40 text-sky-100',
        icon: <span className="text-2xl shrink-0">{qualifiedCup.badge}</span>,
        titleAr: `تأهلت إلى ${qualifiedCup.nameAr}!`,
        titleEn: `Qualified for ${qualifiedCup.name}!`,
        descAr: `بفضل المركز #${seasonOutcome.rank} في الدوري، سيشارك ${userTeam.nameAr} ويلعب مباريات ${qualifiedCup.nameAr} في الموسم القادم!`,
        descEn: `Finishing #${seasonOutcome.rank} qualifies ${userTeam.name} to play in ${qualifiedCup.name} next season!`
      };
    }

    return {
      tone: 'border-slate-700 bg-slate-900/70 text-slate-200',
      icon: <ShieldCheck className="w-6 h-6 text-slate-300 shrink-0" />,
      titleAr: `البقاء في ${nextLeagueMeta.nameAr}`,
      titleEn: `Remaining in ${nextLeagueMeta.name}`,
      descAr: `أنهى ${userTeam.nameAr} الموسم في المركز #${seasonOutcome.rank} من ${seasonOutcome.totalTeams}. واصل البناء للمنافسة على المقاعد القارية.`,
      descEn: `${userTeam.name} finished #${seasonOutcome.rank} of ${seasonOutcome.totalTeams} and stays in the division.`
    };
  };

  const verdict = getOutcomeBanner();

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 select-none font-['Readex_Pro',sans-serif] overflow-y-auto">
      <div className="bg-[#0b1021] border border-[#1e293b] rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl text-center relative overflow-hidden animate-in zoom-in-95">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-80 bg-[#d4ff00]/10 rounded-full blur-3xl pointer-events-none" />

        {/* Trophy Image Asset */}
        <div className="w-28 h-28 mx-auto mb-4 rounded-3xl overflow-hidden border-2 border-[#d4ff00]/50 shadow-[0_0_30px_rgba(212,255,0,0.3)]">
          <img
            src="/src/assets/images/trophy_championship_1793017224824.jpg"
            alt="Championship Trophy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <h2 className="text-2xl md:text-3xl font-black text-white font-['Chakra_Petch',sans-serif] tracking-wide mb-1">
          {isUserChampion
            ? language === 'ar'
              ? '🎉 أبطال الدوري! تتويج تاريخي!'
              : '🏆 LEAGUE CHAMPIONS!'
            : language === 'ar'
            ? `ختام الموسم ${seasonNumber} · المركز #${seasonOutcome.rank}`
            : `Season ${seasonNumber} Complete · Rank #${seasonOutcome.rank}`}
        </h2>
        <p className="text-xs text-slate-300 mb-4">
          {language === 'ar'
            ? `بطل الدوري: ${championTeam.nameAr}`
            : `League Winner: ${championTeam.name}`}
        </p>

        {isUserChampion && onWatch3DTrophy && (
          <div className="mb-5 flex justify-center">
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                onWatch3DTrophy();
              }}
              className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-extrabold text-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Film className="w-4 h-4 text-amber-300" />
              <span>{language === 'ar' ? 'مشاهدة فيديو التتويج 3D' : 'Watch 3D Trophy Ceremony'}</span>
            </button>
          </div>
        )}

        {/* Qualification / Promotion / Relegation Verdict Banner */}
        <div className={`rounded-2xl border p-4 mb-5 text-start flex items-start gap-3 ${verdict.tone}`}>
          {verdict.icon}
          <div className="space-y-1 min-w-0">
            <div className="text-sm font-black">
              {language === 'ar' ? verdict.titleAr : verdict.titleEn}
            </div>
            <p className="text-xs opacity-90 leading-relaxed">
              {language === 'ar' ? verdict.descAr : verdict.descEn}
            </p>
          </div>
        </div>

        {/* Season Honors Strip */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 mb-6 space-y-2.5 text-start text-xs font-mono">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-[#d4ff00]" />
              {language === 'ar' ? 'بطل الدوري:' : 'Champion:'}
            </span>
            <span className="font-bold text-white flex items-center gap-1">
              <CrestBadge value={championTeam.badge} alt={championTeam.name} className="w-5 h-5" emojiClassName="text-sm" />
              <span>{language === 'ar' ? championTeam.nameAr : championTeam.name}</span>
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              {language === 'ar' ? 'هداف الموسم:' : 'Golden Boot:'}
            </span>
            <span className="font-bold text-[#d4ff00]">
              {topScorerName} ({topScorerGoals} {language === 'ar' ? 'هدف' : 'goals'})
            </span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <span className="text-slate-400">
              {language === 'ar' ? 'مكافأة نهاية الموسم:' : 'End-of-Season Prize:'}
            </span>
            <span className="font-black text-emerald-400 text-sm">
              +€{seasonOutcome.prizeMoney}M
            </span>
          </div>
        </div>

        {/* Strict Board Contract Termination Banner */}
        {isSackedByBoard && (
          <div className="rounded-2xl border border-rose-500/60 bg-rose-950/60 p-4 mb-5 text-start flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs text-rose-100">
              <div className="font-black text-rose-300 text-sm">
                {language === 'ar'
                  ? `⚠️ قرر مجلس إدارة ${userTeam.nameAr} فسخ عقدك!`
                  : `⚠️ ${userTeam.name} Board Terminated Your Contract!`}
              </div>
              <p className="opacity-90 leading-relaxed">
                {language === 'ar'
                  ? `بسبب عدم تحقيق الشرط التعاقدي («${boardConditionText || 'هدف الموسم'}») وتشدد الإدارة، تم إنهاء التعاقد معك. استعرض عروض الأندية الجديدة لبدء محطة تدريبية جديدة!`
                  : `Because the board condition ("${boardConditionText || 'season target'}") was missed, the strict board terminated your contract. Check incoming club offers to continue managing!`}
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          {isSackedByBoard && onReviewClubOffers ? (
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                onReviewClubOffers();
              }}
              className="flex-1 py-3 bg-gradient-to-r from-[#30d158] to-emerald-400 text-black font-extrabold text-sm rounded-xl shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Briefcase className="w-4 h-4 text-black" />
              <span>
                {language === 'ar'
                  ? 'مراجعة عروض الأندية الجديدة'
                  : 'View New Club Offers'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundService.playSuccess();
                onStartNextSeason();
              }}
              className="flex-1 py-3 bg-gradient-to-r from-[#d4ff00] to-[#b8e600] text-black font-extrabold text-sm rounded-xl shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>
                {language === 'ar'
                  ? `بدء الموسم ${seasonNumber + 1}`
                  : `Start Season ${seasonNumber + 1}`}
              </span>
              <ChevronRight className="w-4 h-4 text-black rtl:rotate-180" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              onResetCareer();
            }}
            className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'مسيرة جديدة' : 'New Career'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
