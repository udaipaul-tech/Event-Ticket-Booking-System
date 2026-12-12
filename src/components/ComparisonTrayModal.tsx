import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeftRight, X } from 'lucide-react';
import type { EventItem } from '../types/api';
import {
  formatCategory,
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getCurtainCountdownLabel,
} from '../lib/formatters';
import { EventArtwork } from './EventArtwork';

interface ComparisonTrayProps {
  events: EventItem[];
  onRemove: (eventId: number) => void;
  onClear: () => void;
  onOpenCompare: () => void;
}

export const ComparisonTray: React.FC<ComparisonTrayProps> = ({
  events,
  onRemove,
  onClear,
  onOpenCompare,
}) => {
  if (events.length === 0) return null;

  return (
    <motion.div
      data-no-print="true"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="fixed bottom-3 inset-x-3 sm:inset-x-4 z-40 max-w-5xl mx-auto"
    >
      <div className="glass-panel-strong rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_22px_48px_-14px_rgba(9,9,11,0.28)] flex items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto scrollbar-none min-w-0">
          <span className="text-xs font-semibold text-zinc-500 whitespace-nowrap shrink-0">
            Compare ({events.length}/3)
          </span>

          <div className="flex items-center gap-2 min-w-0">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="inline-flex items-center gap-2 px-2.5 py-1 bg-zinc-100 border border-zinc-200 rounded-md text-xs text-zinc-950 max-w-[190px] shrink-0"
              >
                <span className="font-mono text-[11px] font-semibold text-blue-700 shrink-0">
                  {ev.eventCode}
                </span>
                <span className="truncate">{ev.name}</span>
                <button
                  type="button"
                  onClick={() => onRemove(ev.id)}
                  aria-label={`Remove ${ev.name} from comparison`}
                  className="text-zinc-400 hover:text-zinc-950 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <button
            type="button"
            onClick={onClear}
            className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 rounded-md hover:bg-zinc-100 cursor-pointer whitespace-nowrap"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={events.length < 2}
            onClick={onOpenCompare}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{events.length < 2 ? 'Add 1 more' : `Compare (${events.length})`}</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};

interface ComparisonModalProps {
  events: EventItem[];
  onClose: () => void;
  onRemove: (eventId: number) => void;
  onInspect: (event: EventItem) => void;
  onBook: (event: EventItem) => void;
}

export const ComparisonModal: React.FC<ComparisonModalProps> = ({
  events,
  onClose,
  onRemove,
  onInspect,
  onBook,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel-strong rounded-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 sticky top-0 bg-white/95 backdrop-blur-md z-10">
          <div>
            <p className="text-xs uppercase tracking-wider text-zinc-500">
              Program Side-by-Side
            </p>
            <h2
              id="compare-modal-title"
              className="font-display text-xl font-semibold text-zinc-950 mt-0.5"
            >
              Event Comparison ({events.length})
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison dialog"
            className="p-2 text-zinc-500 hover:text-zinc-950 rounded-md hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div
            className={`grid gap-5 ${
              events.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3'
            }`}
          >
            {events.map((ev) => {
              const isPast = new Date(ev.dateTime).getTime() <= Date.now();
              const isSoldOut = ev.seatsAvailable <= 0;
              const disabled = isPast || isSoldOut;

              return (
                <div
                  key={ev.id}
                  className="bg-white border border-zinc-950/12 rounded-xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[16/10] bg-zinc-950">
                      <EventArtwork
                        imageUrl={ev.imageUrl}
                        eventCode={ev.eventCode}
                        category={ev.category}
                        alt={ev.name}
                      />
                      <button
                        type="button"
                        onClick={() => onRemove(ev.id)}
                        aria-label={`Remove ${ev.name} from comparison`}
                        className="absolute top-2.5 right-2.5 w-7 h-7 flex items-center justify-center rounded-md bg-zinc-950/75 text-white hover:bg-zinc-950 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="p-5">
                      <p className="text-xs text-zinc-500">
                        {formatCategory(ev.category)} ·{' '}
                        <span className="font-mono text-zinc-800">{ev.eventCode}</span>
                      </p>
                      <h3 className="font-display text-lg font-semibold text-zinc-950 mt-1.5 leading-snug">
                        {ev.name}
                      </h3>

                      <dl className="mt-4 divide-y divide-zinc-100 text-xs">
                        <div className="py-2.5 flex justify-between gap-3">
                          <dt className="text-zinc-500">Venue</dt>
                          <dd className="text-zinc-950 font-medium text-right">{ev.venue}</dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-3">
                          <dt className="text-zinc-500">Schedule</dt>
                          <dd className="text-zinc-950 tabular-nums text-right">
                            {formatEventDate(ev.dateTime)} · {formatEventTime(ev.dateTime)}
                          </dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-3">
                          <dt className="text-zinc-500">Curtain</dt>
                          <dd className="text-zinc-700 tabular-nums">
                            {getCurtainCountdownLabel(ev.dateTime)}
                          </dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-3">
                          <dt className="text-zinc-500">Ticket Price</dt>
                          <dd className="font-mono text-sm font-bold text-zinc-950 tabular-nums">
                            {formatCurrency(ev.ticketPrice)}
                          </dd>
                        </div>
                        <div className="py-2.5 flex justify-between gap-3">
                          <dt className="text-zinc-500">Seats Open</dt>
                          <dd
                            className={`font-mono font-semibold tabular-nums ${
                              isSoldOut ? 'text-red-700' : 'text-zinc-950'
                            }`}
                          >
                            {ev.seatsAvailable}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="p-4 pt-3 border-t border-zinc-100 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspect(ev);
                      }}
                      className="flex-1 py-2 text-xs font-semibold text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-md cursor-pointer"
                    >
                      Inspect Seating
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        onClose();
                        onBook(ev);
                      }}
                      className="flex-1 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isPast ? 'Started' : isSoldOut ? 'Sold Out' : 'Book'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
