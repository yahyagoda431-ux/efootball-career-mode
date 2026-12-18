import React from 'react';

interface PlayerAvatarProps {
  alt?: string;
  className?: string;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  alt = 'Player Portrait',
  className = 'w-10 h-10'
}) => {
  return (
    <div
      className={`relative overflow-hidden shrink-0 select-none flex items-end justify-center ${className}`}
    >
      <img
        src="/assets/aistudio/43axcjdu59nd1_04450a68.jpeg"
        alt={alt}
        draggable={false}
        className="w-full h-full object-cover object-top scale-[1.22] mix-blend-lighten brightness-110 contrast-110 pointer-events-none"
      />
    </div>
  );
};
