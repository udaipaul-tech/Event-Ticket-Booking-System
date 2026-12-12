import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeftRight, ArrowUpRight, Bookmark } from 'lucide-react';
import type { EventItem } from '../types/api';
import {
  formatCategory,
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getCurtainCountdownLabel,
} from '../lib/formatters';
import { EventArtwork } from './EventArtwork';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  onInspect?: (event: EventItem) => void;
  variant?: 'grid' | 'schedule';
  isSaved?: boolean;
  onToggleSave?: (eventId: number) => void;
  isComparing?: boolean;
  onToggleCompare?: (eventId: number) => void;
  compareLimitReached?: boolean;
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  onBook,
  onInspect,
  variant = 'grid',
  isSaved = false,
  onToggleSave,
  isComparing = false,
  onToggleCompare,
  compareLimitReached = false,
}) => {
  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = isPast || isSoldOut;
  const isLowSeats = !isPast && !isSoldOut && event.seatsAvailable <= 10;

  let buttonLabel = 'Book';
  if (isPast) {
    buttonLabel = 'Started';
  } else if (isSoldOut) {
    buttonLabel = 'Sold Out';
  }

  const countdown = getCurtainCountdownLabel(event.dateTime);
  const availabilityRatio = isDisabled
    ? 0
    : Math.max(8, Math.min(100, Math.round((event.seatsAvailable / 120) * 100)));

  if (variant === 'schedule') {
    return (
      <motion.article
        whileHover={{ y: -2 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="group glass-panel rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 transition-all duration-150 hover:border-blue-500/35 hover:shadow-[0_16px_34px_-16px_rgba(37,99,235,0.20)]"
      >
        <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
          <div
            onClick={() => onInspect?.(event)}
            className={`w-20 sm:w-24 aspect-[4/3] rounded-lg overflow-hidden bg-slate-950 shrink-0 ${
              onInspect ? 'cursor-pointer' : ''
            }`}
          >
            <EventArtwork
              imageUrl={event.imageUrl}
              eventCode={event.eventCode}
              category={event.category}
              alt={`${event.name} at ${event.venue}`}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-blue-700">
                {formatCategory(event.category)}
              </span>
              <span aria-hidden="true">/</span>
              <span className="font-mono tabular-nums text-slate-800">{event.eventCode}</span>
              <span aria-hidden="true">/</span>
              <span className="tabular-nums text-slate-600 font-medium">{countdown}</span>
            </div>

            <h3
              onClick={() => onInspect?.(event)}
              className={`font-display text-lg sm:text-xl font-semibold tracking-[-0.02em] text-slate-950 mt-1 leading-snug group-hover:text-blue-600 transition-colors truncate ${
                onInspect ? 'cursor-pointer' : ''
              }`}
            >
              {event.name}
            </h3>

            <p className="text-xs sm:text-sm text-slate-600 mt-1 truncate">
              {event.venue} ·{' '}
              <span className="tabular-nums">
                {formatEventDate(event.dateTime)} at {formatEventTime(event.dateTime)}
              </span>
            </p>
          </div>
        </div>

        {/* Perforated Stub Action Zone */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-4 pt-3.5 lg:pt-0 border-t border-dashed lg:border-t-0 lg:border-l border-slate-200 lg:pl-6 shrink-0">
          <div className="min-w-[125px]">
            <p className="font-mono text-base font-semibold text-slate-950 tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </p>
            <p
              className={`text-xs tabular-nums mt-0.5 ${
                isSoldOut || isPast
                  ? 'text-rose-700 font-medium'
                  : isLowSeats
                  ? 'text-amber-700 font-medium'
                  : 'text-slate-500'
              }`}
            >
              {isPast
                ? 'Event started'
                : isSoldOut
                ? 'Sold out · 0 seats'
                : isLowSeats
                ? `${event.seatsAvailable} seats left · Limited`
                : `${event.seatsAvailable} seats left`}
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            {onToggleSave && (
              <button
                type="button"
                aria-pressed={isSaved}
                aria-label={
                  isSaved ? `Remove ${event.name} from watchlist` : `Save ${event.name} to watchlist`
                }
                onClick={() => onToggleSave(event.id)}
                className={`p-2 rounded-lg border transition-colors active:scale-95 cursor-pointer ${
                  isSaved
                    ? 'bg-blue-50 text-blue-600 border-blue-200'
                    : 'bg-white text-slate-500 border-slate-300 hover:text-slate-950'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}

            {onToggleCompare && (
              <button
                type="button"
                aria-pressed={isComparing}
                disabled={!isComparing && compareLimitReached}
                onClick={() => onToggleCompare(event.id)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors active:scale-95 cursor-pointer disabled:opacity-40 whitespace-nowrap ${
                  isComparing
                    ? 'bg-slate-950 text-white border-slate-950'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {isComparing ? 'Comparing' : 'Compare'}
              </button>
            )}

            {onInspect && (
              <button
                type="button"
                onClick={() => onInspect(event)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
              >
                Seating &amp; Info
              </button>
            )}

            <button
              type="button"
              disabled={isDisabled}
              onClick={() => onBook(event)}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.97] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {buttonLabel}
            </button>
          </div>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="group bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-[0_6px_20px_-10px_rgba(15,23,42,0.10)] hover:border-blue-500/35 hover:shadow-[0_20px_38px_-14px_rgba(37,99,235,0.18)] transition-all duration-200 flex flex-col"
    >
      {/* Adjustable 4:3 Stage Poster Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-950">
        <div
          onClick={() => onInspect?.(event)}
          className={`w-full h-full ${onInspect ? 'cursor-pointer' : ''}`}
        >
          <EventArtwork
            imageUrl={event.imageUrl}
            eventCode={event.eventCode}
            category={event.category}
            alt={`${event.name} at ${event.venue}`}
          />
        </div>

        {/* Top-Right Save & Compare Controls */}
        {(onToggleSave || onToggleCompare) && (
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
            {onToggleCompare && (
              <button
                type="button"
                aria-pressed={isComparing}
                disabled={!isComparing && compareLimitReached}
                onClick={() => onToggleCompare(event.id)}
                title={isComparing ? 'Remove from comparison' : 'Pin to compare side-by-side'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg backdrop-blur-md border transition-all active:scale-95 cursor-pointer disabled:opacity-40 ${
                  isComparing
                    ? 'bg-blue-600 text-white border-blue-500'
                    : 'bg-slate-950/75 text-white border-white/20 hover:bg-slate-950/90'
                }`}
              >
                <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
                <span>{isComparing ? 'Comparing' : 'Compare'}</span>
              </button>
            )}

            {onToggleSave && (
              <button
                type="button"
                aria-pressed={isSaved}
                aria-label={
                  isSaved ? `Remove ${event.name} from watchlist` : `Save ${event.name} to watchlist`
                }
                onClick={() => onToggleSave(event.id)}
                className={`w-8 h-8 flex items-center justify-center rounded-lg backdrop-blur-md border transition-all active:scale-95 cursor-pointer ${
                  isSaved
                    ? 'bg-blue-600 text-white border-blue-500'
                    : 'bg-slate-950/75 text-white border-white/20 hover:bg-slate-950/90'
                }`}
              >
                <Bookmark
                  className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        )}

        {/* Cohesive Bottom Poster Scrim (Date · Availability) */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/92 via-slate-950/60 to-transparent pt-7 pb-2.5 px-3.5 flex items-center justify-between gap-2 text-xs text-white">
          <span className="font-mono tabular-nums text-slate-200 truncate">
            {formatEventDate(event.dateTime)} · {formatEventTime(event.dateTime)}
          </span>
          <span
            className={`font-semibold tabular-nums shrink-0 ${
              isSoldOut || isPast
                ? 'text-rose-300'
                : isLowSeats
                ? 'text-amber-300'
                : 'text-slate-100'
            }`}
          >
            {isPast ? 'Started' : isSoldOut ? 'Sold out' : `${event.seatsAvailable} left`}
          </span>
        </div>

        {/* Hairline Seat Inventory Meter */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10"
        >
          <div
            className={`h-full transition-all duration-300 ${
              isDisabled
                ? 'bg-rose-500/80'
                : isLowSeats
                ? 'bg-amber-400'
                : 'bg-sky-400'
            }`}
            style={{ width: `${availabilityRatio}%` }}
          />
        </div>

        {onInspect && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-200 bg-slate-950/85 backdrop-blur-md text-white text-[11px] font-medium px-2.5 py-1 rounded-md inline-flex items-center gap-1 border border-white/15">
            <span>Inspect seating</span>
            <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Balanced Info & Action Footer */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-blue-700">
              {formatCategory(event.category)}
            </span>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-slate-700">{event.eventCode}</span>
            <span aria-hidden="true">/</span>
            <span className="tabular-nums text-slate-600 font-medium">{countdown}</span>
          </p>

          <h3
            onClick={() => onInspect?.(event)}
            className={`font-display text-[1.08rem] font-semibold tracking-[-0.02em] text-slate-950 mt-1.5 leading-[1.26] text-balance line-clamp-2 min-h-[2.72rem] group-hover:text-blue-600 transition-colors ${
              onInspect ? 'cursor-pointer' : ''
            }`}
          >
            {event.name}
          </h3>

          <p className="text-xs text-slate-600 mt-1 truncate">{event.venue}</p>
        </div>

        <div className="pt-2.5 border-t border-dashed border-slate-200 flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-base font-bold text-slate-950 tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </p>
            <p className="text-[11px] text-slate-500">per ticket</p>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            onClick={() => onBook(event)}
            className="px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.97] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </motion.article>
  );
};
