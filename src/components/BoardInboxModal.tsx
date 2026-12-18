import React, { useState } from 'react';
import {
  BoardContract,
  BoardMessage,
  BoardStrictness,
  ClubJobOffer,
  Team
} from '../types/game';
import { soundService } from '../services/sound';
import { CrestBadge } from './CrestBadge';
import {
  X,
  Mail,
  Briefcase,
  ShieldAlert,
  CheckCircle2,
  FileSignature,
  Wallet,
  Trophy,
  AlertTriangle,
  Sparkles,
  RotateCcw
} from 'lucide-react';

interface Props {
  userTeam: Team;
  contract?: BoardContract;
  messages: BoardMessage[];
  jobOffers: ClubJobOffer[];
  boardConfidence: number;
  isSacked: boolean;
  initialTab?: 'messages' | 'offers';
  language: 'ar' | 'en';
  onAcceptOffer: (offerId: string) => void;
  onDeclineOffer: (offerId: string) => void;
  onRefreshOffers: () => void;
  onResetCareer?: () => void;
  onClose: () => void;
}

function getStrictnessBadge(strictness: BoardStrictness, language: 'ar' | 'en') {
  if (strictness === 'strict') {
    return {
      cls: 'bg-rose-500/20 border-rose-500/50 text-rose-300',
      label: language === 'ar' ? 'إدارة متشددة · فسخ فوري عند الفشل' : 'Strict Board · Sack on Failure'
    };
  }
  if (strictness === 'standard') {
    return {
      cls: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
      label: language === 'ar' ? 'إدارة قياسية · تقييم صارم' : 'Standard Board · Performance Review'
    };
  }
  return {
    cls: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300',
    label: language === 'ar' ? 'إدارة متفهمة · دعم مستمر' : 'Lenient Board · Long-Term Support'
  };
}

export const BoardInboxModal: React.FC<Props> = ({
  userTeam,
  contract,
  messages,
  jobOffers,
  boardConfidence,
  isSacked,
  initialTab = 'messages',
  language,
  onAcceptOffer,
  onDeclineOffer,
  onRefreshOffers,
  onResetCareer,
  onClose
}) => {
  const [tab, setTab] = useState<'messages' | 'offers'>(isSacked ? 'offers' : initialTab);
  const strictInfo = getStrictnessBadge(contract?.strictness || 'standard', language);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 font-['Readex_Pro',sans-serif] select-none">
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#0a101d] border border-white/15 rounded-3xl shadow-[0_28px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#111a2e] to-[#0b1220] border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-black/45 border border-white/15 flex items-center justify-center shrink-0">
              <CrestBadge
                value={userTeam.badge}
                alt={userTeam.name}
                className="w-8 h-8"
                emojiClassName="text-2xl"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white truncate">
                {isSacked
                  ? language === 'ar'
                    ? '⚠️ فسخ التعاقد — مكتب وكيل الأعمال'
                    : '⚠️ Contract Terminated — Agent Office'
                  : language === 'ar'
                    ? 'مكتب الإدارة وعروض الأندية'
                    : 'Boardroom & Club Job Offers'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {language === 'ar'
                  ? `${userTeam.nameAr} · ثقة الإدارة ${boardConfidence}%`
                  : `${userTeam.name} · Board Confidence ${boardConfidence}%`}
              </p>
            </div>
          </div>

          {!isSacked && (
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                onClose();
              }}
              className="p-2 rounded-xl bg-white/8 hover:bg-white/20 text-slate-200 cursor-pointer transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sacked Emergency Banner */}
        {isSacked && (
          <div className="mx-6 mt-5 p-4 rounded-2xl bg-rose-950/60 border border-rose-500/60 flex items-start gap-3 shrink-0">
            <ShieldAlert className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm text-rose-100">
              <div className="font-black text-rose-300">
                {language === 'ar'
                  ? `أعلنت إدارة ${userTeam.nameAr} فسخ عقدك رسمياً!`
                  : `${userTeam.name} Board has officially terminated your contract!`}
              </div>
              <p className="opacity-90 leading-relaxed text-xs">
                {language === 'ar'
                  ? `بسبب عدم تحقيق شرط العقد (${contract?.primaryObjective.titleAr || 'نتائج الفريق'}) وتشدّد مجلس الإدارة، انتهت مهمتك مع النادي. اختر أحد العروض أدناه للتوقيع مع نادٍ جديد واستكمال مسيرتك!`
                  : `Due to failing the strict board condition (${contract?.primaryObjective.titleEn || 'results'}), your contract has been terminated. Sign with one of the interested clubs below to continue your career!`}
              </p>
            </div>
          </div>
        )}

        {/* Sub-Tabs */}
        <div className="px-6 pt-4 pb-2 flex items-center gap-2 border-b border-white/10 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setTab('messages');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
              tab === 'messages'
                ? 'bg-white text-black shadow'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'العقد ورسائل الإدارة' : 'Contract & Board'}</span>
            {messages.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-black/15 text-[10px] font-mono">
                {messages.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setTab('offers');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
              tab === 'offers'
                ? 'bg-[#30d158] text-black shadow'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>{language === 'ar' ? 'عروض الأندية للتدريب' : 'Coaching Offers'}</span>
            {jobOffers.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black ${
                  tab === 'offers' ? 'bg-black/20 text-black' : 'bg-[#30d158] text-black'
                }`}
              >
                {jobOffers.length}
              </span>
            )}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {tab === 'messages' && (
            <>
              {/* Pinned Current Contract Box */}
              {contract && (
                <div className="rounded-2xl bg-gradient-to-br from-[#121c33] to-[#0c1324] border border-white/15 p-5 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-black text-white">
                      <FileSignature className="w-4 h-4 text-[#d4ff00]" />
                      <span>
                        {language === 'ar'
                          ? `بنود عقدك الحالي — الموسم ${contract.season}`
                          : `Active Contract Terms — Season ${contract.season}`}
                      </span>
                    </div>
                    <span className={`px-3 py-1 rounded-full border text-[11px] font-bold ${strictInfo.cls}`}>
                      {strictInfo.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl bg-black/35 border border-white/10 p-3.5 space-y-1">
                      <div className="text-[11px] font-bold text-[#d4ff00] flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5" />
                        <span>{language === 'ar' ? 'الشرط الأساسي لاستمرار العقد:' : 'Primary Contract Condition:'}</span>
                      </div>
                      <div className="text-xs sm:text-sm font-black text-white">
                        {language === 'ar'
                          ? contract.primaryObjective.titleAr
                          : contract.primaryObjective.titleEn}
                      </div>
                    </div>

                    {contract.secondaryObjective && (
                      <div className="rounded-xl bg-black/35 border border-white/10 p-3.5 space-y-1">
                        <div className="text-[11px] font-bold text-sky-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{language === 'ar' ? 'هدف إضافي:' : 'Secondary Target:'}</span>
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-slate-200">
                          {language === 'ar'
                            ? contract.secondaryObjective.titleAr
                            : contract.secondaryObjective.titleEn}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Board Messages List */}
              <div className="space-y-3">
                {messages.map(msg => {
                  const tone =
                    msg.type === 'sacked'
                      ? 'border-rose-500/50 bg-rose-950/35'
                      : msg.type === 'warning'
                      ? 'border-amber-500/40 bg-amber-950/25'
                      : msg.type === 'praise'
                      ? 'border-emerald-500/40 bg-emerald-950/25'
                      : 'border-white/12 bg-white/[0.04]';

                  return (
                    <div key={msg.id} className={`rounded-2xl border p-4 space-y-2 ${tone}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-black text-sm text-white">
                          {msg.type === 'sacked' ? (
                            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                          ) : msg.type === 'warning' ? (
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                          ) : msg.type === 'praise' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : (
                            <Mail className="w-4 h-4 text-sky-400 shrink-0" />
                          )}
                          <span>{language === 'ar' ? msg.titleAr : msg.titleEn}</span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">{msg.timestamp}</span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                        {language === 'ar' ? msg.bodyAr : msg.bodyEn}
                      </p>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'offers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-300">
                  {language === 'ar'
                    ? 'الأندية التالية تتابع عملك وترغب في التعاقد معك لتولي تدريب فريقها:'
                    : 'These clubs are tracking your managerial profile and offering you the head coach role:'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    onRefreshOffers();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#d4ff00]" />
                  <span>{language === 'ar' ? 'استكشاف عروض جديدة' : 'Check Agent Offers'}</span>
                </button>
              </div>

              {jobOffers.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center space-y-3">
                  <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs sm:text-sm text-slate-300">
                    {language === 'ar'
                      ? 'لا توجد عروض نشطة حالياً — اضغط «استكشاف عروض جديدة» ليتواصل وكيلك مع الأندية المهتمة.'
                      : 'No active coaching offers yet — click Check Agent Offers to contact interested clubs.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {jobOffers.map(offer => {
                    const offerStrict = getStrictnessBadge(offer.strictness, language);
                    return (
                      <div
                        key={offer.id}
                        className="rounded-2xl bg-[#10182b] border border-white/15 hover:border-[#30d158]/60 overflow-hidden flex flex-col justify-between transition-all"
                      >
                        <div
                          className="h-1.5 w-full"
                          style={{
                            background: `linear-gradient(90deg, ${offer.color}, ${offer.secondaryColor})`
                          }}
                        />
                        <div className="p-4 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-12 h-12 rounded-xl bg-black/45 border border-white/15 flex items-center justify-center shrink-0">
                                <CrestBadge
                                  value={offer.badge}
                                  alt={offer.clubName}
                                  className="w-9 h-9"
                                  emojiClassName="text-2xl"
                                />
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-base font-black text-white truncate">
                                  {language === 'ar' ? offer.clubNameAr : offer.clubName}
                                </h3>
                                <p className="text-xs text-slate-400 truncate">
                                  {language === 'ar' ? offer.leagueNameAr : offer.leagueNameEn}
                                </p>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-white/10 text-[11px] font-mono font-bold text-[#d4ff00]">
                              OVR {offer.clubRating}
                            </span>
                          </div>

                          <p className="text-xs text-slate-300 leading-relaxed">
                            {language === 'ar' ? offer.reasonAr : offer.reasonEn}
                          </p>

                          <div className="rounded-xl bg-black/35 border border-white/10 p-3 space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400 flex items-center gap-1">
                                <Wallet className="w-3.5 h-3.5 text-[#30d158]" />
                                <span>{language === 'ar' ? 'ميزانية الانتقالات:' : 'Budget:'}</span>
                              </span>
                              <span className="font-mono font-black text-[#30d158]">
                                €{offer.offeredBudget}M
                              </span>
                            </div>
                            <div>
                              <span className="text-[11px] text-amber-300 font-bold block mb-0.5">
                                {language === 'ar' ? 'شرط العقد:' : 'Board Condition:'}
                              </span>
                              <span className="text-xs text-white font-semibold">
                                {language === 'ar' ? offer.conditionAr : offer.conditionEn}
                              </span>
                            </div>
                            <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${offerStrict.cls}`}>
                              {offerStrict.label}
                            </span>
                          </div>
                        </div>

                        <div className="px-4 pb-4 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              soundService.playSuccess();
                              onAcceptOffer(offer.id);
                            }}
                            className="flex-1 py-2.5 px-3 rounded-xl bg-[#30d158] hover:brightness-110 text-black font-black text-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all"
                          >
                            <FileSignature className="w-3.5 h-3.5" />
                            <span>{language === 'ar' ? 'توقيع العقد وتدريب النادي' : 'Sign & Manage Club'}</span>
                          </button>

                          {!isSacked && (
                            <button
                              type="button"
                              onClick={() => {
                                soundService.playClick();
                                onDeclineOffer(offer.id);
                              }}
                              className="px-3 py-2.5 rounded-xl bg-white/8 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 text-xs font-bold cursor-pointer transition-colors"
                            >
                              {language === 'ar' ? 'رفض' : 'Decline'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {isSacked && onResetCareer && (
                <div className="pt-3 border-t border-white/10 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      onResetCareer();
                    }}
                    className="px-4 py-2 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-bold text-slate-300 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{language === 'ar' ? 'العودة للقائمة الرئيسية' : 'Return to Main Menu'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
