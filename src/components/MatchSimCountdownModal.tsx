import React, { useEffect, useRef } from 'react';
import { Team, MatchEvent, CompetitionMatchTheme } from '../types/game';
import { soundService } from '../services/sound';

interface Props {
  homeTeam: Team;
  awayTeam: Team;
  finalHomeScore: number;
  finalAwayScore: number;
  events: MatchEvent[];
  language: 'ar' | 'en';
  competitionTheme?: CompetitionMatchTheme | null;
  onComplete: () => void;
}

const MIN_LOAD_DURATION_MS = 10000;
const MAX_LOAD_DURATION_MS = 11000;

export const MatchSimCountdownModal: React.FC<Props> = ({
  language,
  onComplete
}) => {
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const durationMs =
      MIN_LOAD_DURATION_MS +
      Math.floor(Math.random() * (MAX_LOAD_DURATION_MS - MIN_LOAD_DURATION_MS + 1));

    const timer = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        soundService.playWhistle(true);
        onCompleteRef.current();
      }
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-[#03103a]/65 backdrop-blur-sm select-none font-['Readex_Pro',sans-serif]">
      {/* Bottom-center spinning gear loading indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2.5">
        <svg
          viewBox="0 0 64 64"
          className="w-11 h-11 text-white drop-shadow-[0_0_14px_rgba(41,227,255,0.75)] animate-spin"
          style={{ animationDuration: '1.1s' }}
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M27.4 4h9.2l1.6 6.4c1.6.5 3.1 1.1 4.5 1.9l5.7-3.4 6.5 6.5-3.4 5.7c.8 1.4 1.4 2.9 1.9 4.5L60 27.4v9.2l-6.4 1.6c-.5 1.6-1.1 3.1-1.9 4.5l3.4 5.7-6.5 6.5-5.7-3.4c-1.4.8-2.9 1.4-4.5 1.9L36.6 60h-9.2l-1.6-6.4c-1.6-.5-3.1-1.1-4.5-1.9l-5.7 3.4-6.5-6.5 3.4-5.7c-.8-1.4-1.4-2.9-1.9-4.5L4 36.6v-9.2l6.4-1.6c.5-1.6 1.1-3.1 1.9-4.5L8.9 15.6l6.5-6.5 5.7 3.4c1.4-.8 2.9-1.4 4.5-1.9L27.4 4zM32 22a10 10 0 1 0 0 20 10 10 0 0 0 0-20z"
          />
          <circle cx="32" cy="32" r="5" fill="#29e3ff" />
        </svg>

        <span className="text-xs font-bold tracking-wide text-sky-100/90 drop-shadow">
          {language === 'ar' ? 'جارٍ تحميل نتيجة المباراة...' : 'Loading Match Result...'}
        </span>
      </div>
    </div>
  );
};
