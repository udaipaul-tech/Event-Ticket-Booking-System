import React, { useState } from 'react';
import type { EventCategory } from '../types/api';
import { formatCategory } from '../lib/formatters';

interface EventArtworkProps {
  imageUrl: string | null;
  eventCode: string;
  category: EventCategory;
  alt: string;
  className?: string;
}

export const EventArtwork: React.FC<EventArtworkProps> = ({
  imageUrl,
  eventCode,
  category,
  alt,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <div className="relative w-full h-full overflow-hidden bg-slate-950">
        <img
          src={imageUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover object-[50%_24%] transition-transform duration-300 ease-out group-hover:scale-[1.03] ${className}`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-slate-950/10 opacity-60 group-hover:opacity-35 transition-opacity duration-200"
        />
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full bg-[#070B14] text-white flex flex-col justify-between p-5 sm:p-6 relative overflow-hidden ${className}`}
      style={{
        backgroundImage:
          'radial-gradient(circle at 82% 20%, rgba(37, 99, 235, 0.34) 0%, transparent 56%), radial-gradient(circle at 18% 85%, rgba(56, 189, 248, 0.16) 0%, transparent 52%)',
      }}
      aria-label={alt}
    >
      <svg
        className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={`grid-${eventCode}`}
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 28 0 L 0 0 0 28"
              fill="none"
              stroke="#60A5FA"
              strokeWidth="0.65"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grid-${eventCode})`} />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-xs tracking-wider text-sky-300/90 uppercase">
        <span>{formatCategory(category)}</span>
        <span className="font-mono tabular-nums text-slate-300">{eventCode}</span>
      </div>

      <div className="relative z-10 pt-3.5 border-t border-white/15">
        <p className="font-display text-2xl font-bold tracking-tight text-white">
          {eventCode}
        </p>
        <p className="text-xs text-slate-400 mt-1">Meridian Box Office Program</p>
      </div>
    </div>
  );
};
