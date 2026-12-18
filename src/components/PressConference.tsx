import React, { useState } from 'react';
import { PressQuestion } from '../types/game';
import { soundService } from '../services/sound';
import { MessageSquare, Newspaper, CheckCircle2, X } from 'lucide-react';

interface Props {
  question: PressQuestion;
  managerName: string;
  language: 'ar' | 'en';
  onAnswerChosen: (
    moraleImpact: number,
    fanTrustImpact: number,
    boardTrustImpact: number,
    headlineAr: string,
    headlineEn: string
  ) => void;
  onClose: () => void;
}

export const PressConference: React.FC<Props> = ({
  question,
  managerName,
  language,
  onAnswerChosen,
  onClose
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const handleSelect = (idx: number) => {
    soundService.playSuccess();
    setSelectedIdx(idx);
    const chosen = question.options[idx];
    setTimeout(() => {
      onAnswerChosen(
        chosen.moraleImpact,
        chosen.fanTrustImpact,
        chosen.boardTrustImpact,
        chosen.replyHeadlineAr,
        chosen.replyHeadlineEn
      );
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none font-['Readex_Pro',sans-serif]">
      <div className="bg-[#0b1021] border border-[#1e293b] rounded-3xl max-w-xl w-full p-6 shadow-2xl relative animate-in zoom-in-95">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-1 text-slate-400 hover:text-white bg-slate-800 rounded-full cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">
              {language === 'ar' ? 'المؤتمر الصحفي الرسمي' : 'Official Press Conference'}
            </h3>
            <div className="text-xs text-slate-400 font-mono">
              {language === 'ar' ? `المدرب: ${managerName}` : `Manager: ${managerName}`}
            </div>
          </div>
        </div>

        {/* Question Box */}
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl mb-5">
          <p className="text-sm font-bold text-slate-100 leading-relaxed">
            {language === 'ar' ? question.questionAr : question.questionEn}
          </p>
        </div>

        {/* Answer Options */}
        <div className="space-y-3 mb-4">
          {question.options.map((opt, idx) => {
            const isSelected = selectedIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelect(idx)}
                disabled={selectedIdx !== null}
                className={`w-full p-4 rounded-2xl border text-start transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#152347] border-[#d4ff00] text-white'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                <span className="text-xs font-medium leading-normal">
                  {language === 'ar' ? opt.textAr : opt.textEn}
                </span>
                {isSelected && <CheckCircle2 className="w-5 h-5 text-[#d4ff00] shrink-0" />}
              </button>
            );
          })}
        </div>

        {selectedIdx !== null && (
          <div className="p-3 bg-cyan-950/40 border border-cyan-800/60 rounded-xl text-center text-xs text-cyan-300 font-mono animate-in fade-in">
            {language === 'ar' ? 'جاري نشر تصريحك في الصحف والمواقع العالمية...' : 'Publishing manager quote across sports outlets...'}
          </div>
        )}
      </div>
    </div>
  );
};
