import React, { useMemo, useState } from 'react';
import { Check, Copy, Printer } from 'lucide-react';
import {
  formatCategory,
  formatCurrency,
  formatDateTimeFull,
  formatEventDate,
  formatEventTime,
} from '../lib/formatters';
import type { EventCategory } from '../types/api';

interface TicketPassCardProps {
  bookingId: number;
  eventCode: string;
  eventName: string;
  venue: string;
  category: EventCategory;
  eventDateTime: string;
  bookedAt: string;
  tickets: number;
  totalPrice: number;
  patronName?: string;
  sectionLabel?: string;
  seatAssignmentLabel?: string;
}

function buildBarcodePattern(seed: string): number[] {
  const bars: number[] = [];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = 0; i < 34; i += 1) {
    hash ^= i * 374761393;
    hash = Math.imul(hash, 16777619);
    const width = (Math.abs(hash) % 3) + 1;
    bars.push(width);
  }
  return bars;
}

export const TicketPassCard: React.FC<TicketPassCardProps> = ({
  bookingId,
  eventCode,
  eventName,
  venue,
  category,
  eventDateTime,
  bookedAt,
  tickets,
  totalPrice,
  patronName,
  sectionLabel = 'Best Available',
  seatAssignmentLabel,
}) => {
  const [copiedRef, setCopiedRef] = useState(false);
  const reference = `MERIDIAN-${bookingId}`;
  const bars = useMemo(
    () => buildBarcodePattern(`${reference}-${eventCode}`),
    [reference, eventCode]
  );

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(`${reference} (${eventCode})`);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <div className="border border-zinc-950/15 rounded-xl overflow-hidden bg-white shadow-[0_12px_28px_-16px_rgba(9,9,11,0.18)]">
      {/* Top Stub Header */}
      <div className="bg-[#070B14] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-sky-400">
            Confirmation Reference · {formatCategory(category)}
          </p>
          <p className="font-mono text-base font-semibold tabular-nums mt-0.5">{reference}</p>
        </div>

        <div className="flex items-center gap-2" data-no-print="true">
          <button
            type="button"
            onClick={handleCopyRef}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-md transition-colors cursor-pointer"
          >
            {copiedRef ? (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{copiedRef ? 'Copied' : 'Copy Ref'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Print ticket pass"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-950 bg-white hover:bg-zinc-100 rounded-md transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Main Pass Details */}
      <dl className="divide-y divide-zinc-100 text-sm px-5 bg-white">
        <div className="py-3 flex justify-between gap-4">
          <dt className="text-zinc-500">Event</dt>
          <dd className="font-semibold text-zinc-950 text-right">{eventName}</dd>
        </div>
        <div className="py-3 flex justify-between gap-4">
          <dt className="text-zinc-500">Event Code</dt>
          <dd className="font-mono text-zinc-950 tabular-nums">{eventCode}</dd>
        </div>
        <div className="py-3 flex justify-between gap-4">
          <dt className="text-zinc-500">Venue</dt>
          <dd className="text-zinc-950 text-right">{venue}</dd>
        </div>
        <div className="py-3 flex justify-between gap-4">
          <dt className="text-zinc-500">Schedule</dt>
          <dd className="text-zinc-950 tabular-nums text-right">
            {formatEventDate(eventDateTime)} · {formatEventTime(eventDateTime)}
          </dd>
        </div>
        {patronName && (
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-zinc-500">Patron</dt>
            <dd className="font-medium text-zinc-950 text-right">{patronName}</dd>
          </div>
        )}
        <div className="py-3 flex justify-between gap-4">
          <dt className="text-zinc-500">Seating Zone</dt>
          <dd className="text-zinc-950 text-right">{sectionLabel}</dd>
        </div>
        {seatAssignmentLabel && (
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-zinc-500">Assigned Seats</dt>
            <dd className="font-mono font-semibold text-blue-700 tabular-nums text-right">
              {seatAssignmentLabel}
            </dd>
          </div>
        )}
        <div className="py-3 flex justify-between gap-4">
          <dt className="text-zinc-500">Booked On</dt>
          <dd className="text-zinc-500 tabular-nums text-right">{formatDateTimeFull(bookedAt)}</dd>
        </div>
        <div className="py-3 flex justify-between gap-4">
          <dt className="text-zinc-500">Tickets Reserved</dt>
          <dd className="font-mono font-semibold text-zinc-950 tabular-nums">{tickets}</dd>
        </div>
        <div className="py-3.5 flex justify-between gap-4">
          <dt className="font-medium text-zinc-950">Total Paid</dt>
          <dd className="font-mono text-base font-bold text-zinc-950 tabular-nums">
            {formatCurrency(totalPrice)}
          </dd>
        </div>
      </dl>

      {/* Perforated Gate Barcode Strip */}
      <div className="relative border-t border-dashed border-zinc-300 bg-zinc-50 px-5 py-4 flex items-center justify-between gap-4">
        <span
          aria-hidden="true"
          className="absolute -left-2.5 -top-2.5 w-5 h-5 rounded-full bg-white border border-zinc-200"
        />
        <span
          aria-hidden="true"
          className="absolute -right-2.5 -top-2.5 w-5 h-5 rounded-full bg-white border border-zinc-200"
        />
        <div>
          <p className="text-[11px] uppercase tracking-wider text-zinc-500">Admit {tickets}</p>
          <p className="font-mono text-xs font-medium text-zinc-950 tabular-nums mt-0.5">
            {eventCode} · #{bookingId}
            {seatAssignmentLabel ? ` · ${seatAssignmentLabel}` : ''}
          </p>
        </div>

        <svg aria-hidden="true" viewBox="0 0 132 32" className="h-8 w-32 text-zinc-950 shrink-0">
          {bars.reduce<{ x: number; els: React.ReactNode[] }>(
            (acc, width, idx) => {
              const rect =
                idx % 2 === 0 ? (
                  <rect
                    key={idx}
                    x={acc.x}
                    y={2}
                    width={width}
                    height={28}
                    fill="currentColor"
                  />
                ) : null;
              return {
                x: acc.x + width + 2,
                els: rect ? [...acc.els, rect] : acc.els,
              };
            },
            { x: 0, els: [] }
          ).els}
        </svg>
      </div>
    </div>
  );
};
