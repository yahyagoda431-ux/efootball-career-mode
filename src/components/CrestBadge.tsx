import React from 'react';

interface CrestBadgeProps {
  value?: string;
  alt?: string;
  className?: string;
  emojiClassName?: string;
}

export const CrestBadge: React.FC<CrestBadgeProps> = ({
  value = '🛡️',
  alt = 'Club Crest',
  className = 'w-6 h-6',
  emojiClassName = 'text-xl leading-none'
}) => {
  const isImage = value.startsWith('/') || value.startsWith('http');

  if (isImage) {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
        <img
          src={value}
          alt={alt}
          className="w-full h-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] select-none"
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center shrink-0 select-none ${emojiClassName}`}>
      {value}
    </span>
  );
};
