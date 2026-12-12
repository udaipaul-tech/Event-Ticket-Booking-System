import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import type { UserProfile } from '../types/api';

export type ActiveView = 'events' | 'bookings' | 'admin';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigate,
  user,
  onOpenAuth,
  onSignOut,
}) => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 text-white backdrop-blur-xl border-b transition-all duration-200 ${
        isScrolled
          ? 'bg-[#070B14]/96 border-white/15 shadow-[0_12px_32px_-12px_rgba(2,6,23,0.85)]'
          : 'bg-[#070B14]/92 border-white/10'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-[60px] flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('events')}
          className="font-display text-[1.3rem] sm:text-[1.45rem] font-bold tracking-[-0.03em] text-white hover:text-sky-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500"
        >
          Meridian
        </button>

        {/* Zone 2: Animated Underline Single-Line Navigation */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-4 sm:gap-8 lg:gap-10 text-xs sm:text-sm font-medium h-full overflow-x-auto scrollbar-none"
        >
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className={`relative h-full flex items-center whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 ${
              activeView === 'events'
                ? 'text-white font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>Events</span>
            {activeView === 'events' && (
              <motion.span
                layoutId="header-nav-underline"
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-0 inset-x-0 h-[2px] bg-blue-500"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => (user ? onNavigate('bookings') : onOpenAuth())}
            className={`relative h-full flex items-center whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 ${
              activeView === 'bookings'
                ? 'text-white font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>My Bookings</span>
            {activeView === 'bookings' && (
              <motion.span
                layoutId="header-nav-underline"
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-0 inset-x-0 h-[2px] bg-blue-500"
              />
            )}
          </button>

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`relative h-full flex items-center whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 ${
                activeView === 'admin'
                  ? 'text-white font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>Admin Desk</span>
              {activeView === 'admin' && (
                <motion.span
                  layoutId="header-nav-underline"
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute bottom-0 inset-x-0 h-[2px] bg-blue-500"
                />
              )}
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium text-white bg-white/10 border border-white/15 rounded-md hover:bg-white/20 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-500 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
