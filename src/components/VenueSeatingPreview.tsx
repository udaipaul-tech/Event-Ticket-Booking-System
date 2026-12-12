import React, { useState } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import type { EventCategory } from '../types/api';
import {
  formatAssignedSeatsSummary,
  getSeatSightline,
  SEATING_ROWS,
  SEATS_PER_ROW,
  type SeatingZone,
} from '../lib/seating';

export type { SeatingZone };

interface VenueSeatingPreviewProps {
  category: EventCategory;
  seatsAvailable: number;
  selectedTickets: number;
  selectedZone: SeatingZone;
  openSeatIds: string[];
  assignedSeatIds: string[];
  isCustomPlacement: boolean;
  onSelectZone: (zone: SeatingZone) => void;
  onSwapSeat: (seatId: string) => void;
  onResetBestSeats: () => void;
  disabled?: boolean;
}

export const VenueSeatingPreview: React.FC<VenueSeatingPreviewProps> = ({
  category,
  seatsAvailable,
  selectedTickets,
  selectedZone,
  openSeatIds,
  assignedSeatIds,
  isCustomPlacement,
  onSelectZone,
  onSwapSeat,
  onResetBestSeats,
  disabled = false,
}) => {
  const [hoveredSeatId, setHoveredSeatId] = useState<string | null>(null);

  const stageLabel =
    category === 'sports'
      ? 'CENTRE COURT'
      : category === 'conference'
      ? 'KEYNOTE PODIUM'
      : 'MAIN STAGE';

  const openSet = new Set(openSeatIds);
  const selectedSet = new Set(disabled || seatsAvailable <= 0 ? [] : assignedSeatIds);

  const previewTargetSeats =
    hoveredSeatId && openSet.has(hoveredSeatId) ? [hoveredSeatId] : assignedSeatIds;
  const sightline = getSeatSightline(previewTargetSeats, category, selectedZone);

  const zoneOptions: SeatingZone[] = [
    'Best Available',
    'Orchestra Center',
    'Mezzanine Balcony',
  ];

  // Calculate SVG stage perspective shift based on inspected seat
  const stageCenterX = 140 - sightline.stageShiftPercent * 1.4;
  const stageScale = Math.max(0.68, 1 - sightline.rowDepthPercent * 0.0026);
  const stageWidth = 146 * stageScale;
  const stageY = 26 + sightline.rowDepthPercent * 0.14;

  return (
    <div className="mt-5 p-4 bg-zinc-50 border border-zinc-950/12 rounded-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-zinc-950">
            Interactive Seat Map ·{' '}
            <span className="font-mono text-blue-700 tabular-nums">
              {formatAssignedSeatsSummary(assignedSeatIds, selectedTickets)}
            </span>
          </p>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            {isCustomPlacement
              ? 'Custom seat placement active · click any open seat to swap'
              : 'Auto-assigned best adjacent seats · click any seat to swap'}
          </p>
        </div>

        {isCustomPlacement && !disabled && (
          <button
            type="button"
            onClick={onResetBestSeats}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Auto-Pick Best</span>
          </button>
        )}
      </div>

      {/* Zone Preference Tabs */}
      <div
        role="group"
        aria-label="Seating zone preference"
        className="grid grid-cols-3 gap-1 p-1 bg-zinc-200/70 rounded-lg"
      >
        {zoneOptions.map((zone) => {
          const active = selectedZone === zone;
          return (
            <button
              key={zone}
              type="button"
              disabled={disabled}
              onClick={() => onSelectZone(zone)}
              className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors truncate cursor-pointer disabled:opacity-50 ${
                active
                  ? 'bg-zinc-950 text-white font-semibold'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {zone}
            </button>
          );
        })}
      </div>

      {/* Illuminated Curved Stage Proscenium Arc */}
      <div className="flex flex-col items-center pt-1">
        <div className="w-4/5 h-2 rounded-t-full bg-[#070B14] shadow-[0_6px_14px_-2px_rgba(37,99,235,0.35)]" />
        <span className="text-[10px] font-mono tracking-widest text-zinc-500 mt-1.5">
          {stageLabel}
        </span>
      </div>

      {/* Architectural Auditorium Seat Matrix with Center Aisle & Mezzanine Break */}
      <div className="space-y-1.5 overflow-x-auto scrollbar-none py-0.5" onMouseLeave={() => setHoveredSeatId(null)}>
        {SEATING_ROWS.map((rowMeta, rowIdx) => (
          <React.Fragment key={rowMeta.row}>
            {rowIdx === 3 && (
              <div className="flex items-center gap-2 py-1 px-4" aria-hidden="true">
                <span className="h-px flex-1 bg-zinc-200" />
                <span className="text-[9px] font-mono uppercase tracking-widest text-zinc-400">
                  Mezzanine Terrace
                </span>
                <span className="h-px flex-1 bg-zinc-200" />
              </div>
            )}
            <div className="flex items-center justify-center gap-1.5 sm:gap-2 min-w-max mx-auto">
              <span className="w-4 text-[10px] font-mono text-zinc-500 text-right shrink-0">
                {rowMeta.row}
              </span>

              <div className="flex items-center gap-1 sm:gap-1.5">
                {Array.from({ length: SEATS_PER_ROW }).map((_, colIdx) => {
                  const seatNumber = `${rowMeta.row}${colIdx + 1}`;
                  const isSelected = selectedSet.has(seatNumber);
                  const isOpen = openSet.has(seatNumber);
                  const isAisleEdge = colIdx === 3;

                  return (
                    <button
                      key={seatNumber}
                      type="button"
                      disabled={disabled || !isOpen}
                      aria-pressed={isSelected}
                      aria-label={`Seat ${seatNumber} ${rowMeta.zone}`}
                      onMouseEnter={() => {
                        if (isOpen) setHoveredSeatId(seatNumber);
                      }}
                      onClick={() => onSwapSeat(seatNumber)}
                      title={
                        isOpen
                          ? `Seat ${seatNumber} (${rowMeta.zone}) — Click to swap seat here`
                          : `Seat ${seatNumber} unavailable`
                      }
                      className={`w-7 h-6 sm:w-8 sm:h-6 rounded-t-md text-[10px] font-mono transition-all duration-150 ${
                        isAisleEdge ? 'mr-2 sm:mr-3' : ''
                      } ${
                        isSelected
                          ? 'bg-blue-600 text-white font-semibold scale-105 shadow-sm ring-2 ring-blue-300 cursor-pointer'
                          : isOpen
                          ? 'bg-white border border-zinc-300 text-zinc-600 hover:border-blue-600 hover:text-blue-700 cursor-pointer'
                          : 'bg-zinc-200 text-transparent cursor-not-allowed'
                      }`}
                    >
                      {isSelected ? colIdx + 1 : isOpen ? seatNumber : ''}
                    </button>
                  );
                })}
              </div>

              <span className="w-4 text-[10px] font-mono text-zinc-500 shrink-0">
                {rowMeta.row}
              </span>
            </div>
          </React.Fragment>
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-zinc-600 pt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
          Selected ({disabled ? 0 : selectedTickets})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-white border border-zinc-300 inline-block" />
          Open
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-zinc-200 inline-block" />
          Held
        </span>
      </div>

      {/* Live Stage Sightline Preview */}
      <div className="bg-white border border-zinc-950/12 rounded-xl p-3.5">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-950">
            <Eye className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
            <span>
              Stage Sightline Preview · Seat{' '}
              <span className="font-mono text-blue-700">{sightline.focalSeatId}</span>
            </span>
          </div>
          <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
            {sightline.distanceMeters}m · {sightline.elevationLabel}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-5 rounded-lg bg-[#070B14] p-2 overflow-hidden">
            <svg
              aria-hidden="true"
              viewBox="0 0 280 96"
              className="w-full h-20"
            >
              <defs>
                <linearGradient id="stage-glow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.08" />
                </linearGradient>
              </defs>
              {/* Acoustic sightline cone */}
              <polygon
                points={`${stageCenterX - stageWidth / 2},${stageY + 26} ${
                  stageCenterX + stageWidth / 2
                },${stageY + 26} 210,94 70,94`}
                fill="url(#stage-glow)"
              />
              {/* Stage Proscenium */}
              <rect
                x={stageCenterX - stageWidth / 2}
                y={stageY}
                width={stageWidth}
                height={26}
                rx={3}
                fill="#FFFFFF"
                fillOpacity="0.95"
              />
              <rect
                x={stageCenterX - stageWidth / 2 + 12}
                y={stageY + 7}
                width={Math.max(18, stageWidth - 24)}
                height={4}
                rx={2}
                fill="#2563EB"
              />
              <text
                x={stageCenterX}
                y={stageY + 21}
                textAnchor="middle"
                fill="#09090B"
                fontSize="8"
                fontFamily="monospace"
                fontWeight="700"
              >
                {stageLabel}
              </text>
              {/* Patron foreground silhouette */}
              <circle cx="140" cy="86" r="4" fill="#38BDF8" />
            </svg>
          </div>

          <div className="sm:col-span-7 space-y-1">
            <p className="text-xs font-semibold text-zinc-950">
              {sightline.clarityScore} · {sightline.angleLabel}
            </p>
            <p className="text-[11px] text-zinc-600 leading-relaxed">
              {sightline.description}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
