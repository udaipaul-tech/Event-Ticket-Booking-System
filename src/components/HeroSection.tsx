import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { EventCategory, EventItem, UserProfile } from '../types/api';
import {
  formatCategory,
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getCurtainCountdownLabel,
} from '../lib/formatters';
import { EventArtwork } from './EventArtwork';

interface HeroSectionProps {
  featuredEvents: EventItem[];
  totalUpcomingCount: number;
  totalSeatsAvailable: number;
  uniqueVenueCount: number;
  user: UserProfile | null;
  hasAdmin: boolean;
  onExploreClick: () => void;
  onInspectFeatured: (event: EventItem) => void;
  onBookFeatured: (event: EventItem) => void;
  onOpenAdminSetup: () => void;
}

function getStageAmbientGlow(category?: EventCategory, x = 75, y = 24): string {
  switch (category) {
    case 'conference':
      return `radial-gradient(660px circle at ${x}% ${y}%, rgba(56, 189, 248, 0.22) 0%, transparent 56%), radial-gradient(circle at 18% 78%, rgba(37, 99, 235, 0.14) 0%, transparent 48%)`;
    case 'sports':
      return `radial-gradient(660px circle at ${x}% ${y}%, rgba(16, 185, 129, 0.22) 0%, transparent 56%), radial-gradient(circle at 18% 78%, rgba(37, 99, 235, 0.14) 0%, transparent 48%)`;
    case 'theatre':
      return `radial-gradient(660px circle at ${x}% ${y}%, rgba(245, 158, 11, 0.20) 0%, transparent 56%), radial-gradient(circle at 18% 78%, rgba(37, 99, 235, 0.14) 0%, transparent 48%)`;
    case 'concert':
    default:
      return `radial-gradient(660px circle at ${x}% ${y}%, rgba(37, 99, 235, 0.28) 0%, transparent 56%), radial-gradient(circle at 18% 78%, rgba(56, 189, 248, 0.14) 0%, transparent 48%)`;
  }
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  featuredEvents,
  totalUpcomingCount,
  totalSeatsAvailable,
  uniqueVenueCount,
  user,
  hasAdmin,
  onExploreClick,
  onInspectFeatured,
  onBookFeatured,
  onOpenAdminSetup,
}) => {
  const spotlightList = featuredEvents.slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [spotlightPos, setSpotlightPos] = useState<{ x: number; y: number }>({ x: 74, y: 26 });

  useEffect(() => {
    if (activeIndex >= spotlightList.length && spotlightList.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, spotlightList.length]);

  useEffect(() => {
    if (!isAutoPlaying || isHoverPaused || spotlightList.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % spotlightList.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, isHoverPaused, spotlightList.length]);

  const activeEvent = spotlightList[activeIndex] ?? spotlightList[0] ?? null;

  const isFeaturedUnavailable =
    !activeEvent ||
    activeEvent.seatsAvailable <= 0 ||
    new Date(activeEvent.dateTime).getTime() <= Date.now();

  const cycleSpotlight = (delta: number) => {
    if (spotlightList.length <= 1) return;
    setActiveIndex((prev) => (prev + delta + spotlightList.length) % spotlightList.length);
  };

  const handleHeroPointerMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setSpotlightPos({ x, y });
  };

  const handleHeroKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      cycleSpotlight(1);
    } else if (e.key === 'ArrowLeft') {
      cycleSpotlight(-1);
    }
  };

  return (
    <section
      aria-label="Featured Season Premiere Showcase"
      onMouseMove={handleHeroPointerMove}
      onKeyDown={handleHeroKeyDown}
      className="relative overflow-hidden bg-[#070B14] text-white border-b border-white/10 transition-colors duration-300"
      style={{
        backgroundImage: getStageAmbientGlow(
          activeEvent?.category,
          spotlightPos.x,
          spotlightPos.y
        ),
      }}
    >
      {/* Subtle Drifting Ambient Stage Backdrop */}
      {activeEvent?.imageUrl && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-22">
          <img
            src={activeEvent.imageUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover blur-2xl scale-105 animate-stage-drift"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070B14]/78 via-[#070B14]/84 to-[#070B14]" />
        </div>
      )}

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-7 sm:pt-6 sm:pb-9 lg:pt-7 lg:pb-10">
        {/* Top Season Context & Account Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 pb-4 sm:pb-5 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-1 text-xs sm:text-[13px] text-slate-300 tabular-nums">
            <span className="font-semibold text-sky-400 text-xs sm:text-sm tracking-tight">
              2026 Season Premiere
            </span>
            <span aria-hidden="true" className="text-slate-600">
              /
            </span>
            <span>
              <strong className="font-semibold text-white">{totalUpcomingCount}</strong> live shows
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>
              <strong className="font-semibold text-white">
                {totalSeatsAvailable.toLocaleString()}
              </strong>{' '}
              seats open across{' '}
              <strong className="font-semibold text-white">{uniqueVenueCount}</strong> venues
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!hasAdmin && !user && (
              <button
                type="button"
                onClick={onOpenAdminSetup}
                className="px-3.5 py-1.5 text-xs font-semibold text-sky-300 bg-blue-950/60 border border-blue-500/40 rounded-lg hover:bg-blue-900/60 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                Initialize Admin Account
              </button>
            )}

            {user && (
              <span className="text-xs text-slate-300">
                Signed in as <strong className="font-semibold text-white">{user.name}</strong> ·{' '}
                <span className="capitalize">{user.role}</span>
              </span>
            )}

            <button
              type="button"
              onClick={onExploreClick}
              className="group/btn inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-white hover:text-sky-400 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Browse All Shows</span>
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform duration-150 group-hover/btn:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Main 12-Column Split Premiere Showcase */}
        <div
          onMouseEnter={() => setIsHoverPaused(true)}
          onMouseLeave={() => setIsHoverPaused(false)}
          className="mt-5 sm:mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center"
        >
          {/* Left Column: Active Premiere Editorial Typography & Architectural Hairline Ledger */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            {activeEvent ? (
              <motion.div
                key={`caption-${activeEvent.id}`}
                initial={{ opacity: 0.55, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <p className="flex flex-wrap items-center gap-2 text-xs sm:text-[13px] text-slate-300">
                  <span className="font-semibold text-sky-400">
                    {formatCategory(activeEvent.category)}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    /
                  </span>
                  <span className="font-mono text-white font-medium tracking-tight">
                    {activeEvent.eventCode}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    /
                  </span>
                  <span className="tabular-nums text-amber-300 font-medium">
                    {getCurtainCountdownLabel(activeEvent.dateTime)}
                  </span>
                </p>

                <h1
                  className="font-display font-bold tracking-[-0.03em] text-white leading-[1.06] mt-2.5 text-balance"
                  style={{ fontSize: 'clamp(1.85rem, 3.4vw, 3.05rem)' }}
                >
                  {activeEvent.name}
                </h1>

                {activeEvent.description && (
                  <p className="text-sm sm:text-base text-slate-300/95 mt-3.5 max-w-[62ch] leading-relaxed line-clamp-3">
                    {activeEvent.description}
                  </p>
                )}

                {/* Clean Architectural Hairline Ledger (Zero Nested Card Clutter) */}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 border-y border-white/12 divide-y sm:divide-y-0 sm:divide-x divide-white/12">
                  <div className="py-3 sm:pr-5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Venue
                    </p>
                    <p className="text-sm font-semibold text-white mt-1 truncate">
                      {activeEvent.venue}
                    </p>
                  </div>

                  <div className="py-3 sm:px-5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Date &amp; Curtain
                    </p>
                    <p className="font-mono text-[13px] font-semibold text-sky-200 mt-1 tabular-nums truncate">
                      {formatEventDate(activeEvent.dateTime)} ·{' '}
                      {formatEventTime(activeEvent.dateTime)}
                    </p>
                  </div>

                  <div className="py-3 sm:pl-5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Box Office
                    </p>
                    <p className="text-sm font-semibold text-white mt-1 tabular-nums">
                      {formatCurrency(activeEvent.ticketPrice)}{' '}
                      <span className="text-slate-400 font-normal">
                        · {activeEvent.seatsAvailable} open
                      </span>
                    </p>
                  </div>
                </div>

                {/* Primary Booking & Seating Actions */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <motion.button
                    type="button"
                    whileHover={isFeaturedUnavailable ? undefined : { y: -1 }}
                    whileTap={isFeaturedUnavailable ? undefined : { scale: 0.98 }}
                    disabled={isFeaturedUnavailable}
                    onClick={() => onBookFeatured(activeEvent)}
                    className="w-full sm:w-auto px-6 py-3 text-sm font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-500 shadow-[0_14px_30px_-10px_rgba(37,99,235,0.65)] disabled:bg-slate-700 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
                  >
                    {isFeaturedUnavailable
                      ? 'Unavailable'
                      : `Book Tickets · ${formatCurrency(activeEvent.ticketPrice)}`}
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onInspectFeatured(activeEvent)}
                    className="w-full sm:w-auto px-5 py-3 text-sm font-semibold text-white bg-white/[0.08] border border-white/20 backdrop-blur-md rounded-xl hover:bg-white hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Inspect Seating
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <div>
                <h1
                  className="font-display font-bold tracking-[-0.03em] text-white leading-[1.06] text-balance"
                  style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)' }}
                >
                  Meridian Box Office
                </h1>
                <p className="text-sm sm:text-base text-slate-300 mt-3 max-w-xl leading-relaxed">
                  Reserve seats for live concerts, architectural summits, theatre productions, and
                  championship sports with instant confirmation.
                </p>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={onExploreClick}
                    className="px-6 py-3 text-sm font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-500 transition-colors cursor-pointer"
                  >
                    Browse Program
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Proportional Framed Premiere Visual Card */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="group/stage relative rounded-2xl overflow-hidden bg-white/[0.03] p-1.5 border border-white/15 shadow-[0_24px_56px_-18px_rgba(2,6,23,0.9)] flex flex-col">
              <div className="relative aspect-[16/10] w-full max-h-[290px] overflow-hidden rounded-xl bg-slate-950">
                {activeEvent ? (
                  <motion.div
                    key={activeEvent.id}
                    initial={{ opacity: 0.55, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0"
                  >
                    <EventArtwork
                      imageUrl={activeEvent.imageUrl}
                      eventCode={activeEvent.eventCode}
                      category={activeEvent.category}
                      alt={`${activeEvent.name} at ${activeEvent.venue}`}
                    />
                  </motion.div>
                ) : (
                  <img
                    src="/src/assets/images/hero_concert_hall_1797021987864.jpg"
                    alt="Meridian Philharmonic Hall interior prior to evening performance"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center"
                  />
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/35" />

                {/* Top Frame Controls: Counter + Play/Pause */}
                <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-3 z-10">
                  <span className="px-2.5 py-1 rounded-md bg-slate-950/85 backdrop-blur-md border border-white/15 text-[11px] font-mono tabular-nums text-slate-100">
                    Premiere {String(activeIndex + 1).padStart(2, '0')} /{' '}
                    {String(Math.max(1, spotlightList.length)).padStart(2, '0')}
                  </span>

                  {spotlightList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setIsAutoPlaying((prev) => !prev)}
                      aria-label={
                        isAutoPlaying ? 'Pause spotlight rotation' : 'Play spotlight rotation'
                      }
                      className="w-8 h-8 flex items-center justify-center rounded-md bg-slate-950/85 backdrop-blur-md border border-white/15 text-white hover:bg-blue-600/80 active:scale-95 transition-all cursor-pointer"
                    >
                      {isAutoPlaying ? (
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>

                {/* Single Responsive Previous / Next Carousel Navigation Pair */}
                {spotlightList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => cycleSpotlight(-1)}
                      aria-label="Previous featured event"
                      className="flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950/85 backdrop-blur-md border border-white/15 text-white hover:bg-blue-600 hover:border-blue-500 active:scale-95 transition-all z-10 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => cycleSpotlight(1)}
                      aria-label="Next featured event"
                      className="flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950/85 backdrop-blur-md border border-white/15 text-white hover:bg-blue-600 hover:border-blue-500 active:scale-95 transition-all z-10 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              {/* Integrated Bottom Frame Bar */}
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-slate-300">
                <span className="truncate">
                  Interactive seat map &amp; stage sightline preview included
                </span>
                {activeEvent && (
                  <button
                    type="button"
                    onClick={() => onInspectFeatured(activeEvent)}
                    className="font-semibold text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    View Map
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Band 3: Responsive Horizontal Swipeable Rail (Mobile) -> 5-Column Strip (Desktop) */}
        {spotlightList.length > 0 && (
          <div className="mt-6 flex lg:grid lg:grid-cols-5 gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-none pb-1">
            {spotlightList.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Select featured program ${item.name}`}
                  className={`group relative flex items-center gap-3 text-left p-2.5 rounded-xl border transition-colors cursor-pointer overflow-hidden snap-start min-w-[235px] sm:min-w-[250px] lg:min-w-0 shrink-0 lg:shrink ${
                    isActive
                      ? 'text-slate-950 border-white shadow-lg'
                      : 'bg-white/[0.06] text-white border-white/10 hover:bg-white/[0.12] hover:border-white/25'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="hero-rail-active"
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      aria-hidden="true"
                      className="absolute inset-0 bg-white z-0"
                    />
                  )}

                  {isActive && (
                    <span
                      key={`progress-${activeEvent?.id}-${isAutoPlaying}-${isHoverPaused}`}
                      aria-hidden="true"
                      className={`absolute top-0 inset-x-0 h-[3px] bg-blue-600 z-20 ${
                        isAutoPlaying && !isHoverPaused && spotlightList.length > 1
                          ? 'animate-stage-progress'
                          : ''
                      }`}
                    />
                  )}

                  <div className="relative z-10 w-11 h-11 rounded-lg overflow-hidden bg-slate-900 shrink-0 border border-black/10">
                    <EventArtwork
                      imageUrl={item.imageUrl}
                      eventCode={item.eventCode}
                      category={item.category}
                      alt={item.name}
                    />
                  </div>

                  <div className="relative z-10 min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5 text-[11px] font-mono tabular-nums">
                      <span className={isActive ? 'text-blue-700 font-semibold' : 'text-sky-400'}>
                        {item.eventCode}
                      </span>
                      <span className={isActive ? 'text-slate-700 font-semibold' : 'text-slate-300'}>
                        {formatCurrency(item.ticketPrice)}
                      </span>
                    </div>

                    <p className="font-display text-[13px] font-semibold truncate mt-0.5 leading-snug">
                      {item.name}
                    </p>

                    <p
                      className={`text-[11px] tabular-nums truncate mt-0.5 ${
                        isActive ? 'text-slate-500' : 'text-slate-400'
                      }`}
                    >
                      {item.seatsAvailable} seats · {formatEventDate(item.dateTime)}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
