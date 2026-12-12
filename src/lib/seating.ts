import type { EventCategory } from '../types/api';

export type SeatingZone = 'Best Available' | 'Orchestra Center' | 'Mezzanine Balcony';

export interface SeatDescriptor {
  id: string;
  row: string;
  rowIndex: number;
  col: number; // 1-indexed (1..8)
  colIndex: number; // 0-indexed (0..7)
  zone: SeatingZone;
}

export const SEATING_ROWS: Array<{ row: string; zone: SeatingZone }> = [
  { row: 'A', zone: 'Orchestra Center' },
  { row: 'B', zone: 'Orchestra Center' },
  { row: 'C', zone: 'Best Available' },
  { row: 'D', zone: 'Mezzanine Balcony' },
];

export const SEATS_PER_ROW = 8;

export const ALL_MAP_SEATS: SeatDescriptor[] = SEATING_ROWS.flatMap((r, rowIndex) =>
  Array.from({ length: SEATS_PER_ROW }, (_, colIndex) => ({
    id: `${r.row}${colIndex + 1}`,
    row: r.row,
    rowIndex,
    col: colIndex + 1,
    colIndex,
    zone: r.zone,
  }))
);

export function getSeatDescriptor(seatId: string): SeatDescriptor | undefined {
  return ALL_MAP_SEATS.find((s) => s.id === seatId);
}

/**
 * Returns open seats for the interactive 32-seat hall preview.
 * Spreads open inventory from the center rows outward so middle seats remain
 * selectable across tiers whenever seats remain.
 */
export function getOpenSeatIds(seatsAvailable: number): string[] {
  if (seatsAvailable <= 0) return [];
  if (seatsAvailable >= ALL_MAP_SEATS.length) {
    return ALL_MAP_SEATS.map((s) => s.id);
  }

  const rowPriority: Record<string, number> = { B: 0, C: 1, A: 2, D: 3 };
  const ranked = [...ALL_MAP_SEATS].sort((a, b) => {
    const distA = Math.abs(a.colIndex - 3.5);
    const distB = Math.abs(b.colIndex - 3.5);
    if (distA !== distB) return distA - distB;
    return (rowPriority[a.row] ?? 9) - (rowPriority[b.row] ?? 9);
  });

  return ranked.slice(0, seatsAvailable).map((s) => s.id);
}

function getZoneRowOrder(zone: SeatingZone): string[] {
  if (zone === 'Orchestra Center') return ['B', 'A', 'C', 'D'];
  if (zone === 'Mezzanine Balcony') return ['D', 'C', 'B', 'A'];
  return ['B', 'C', 'A', 'D'];
}

/**
 * Auto-assigns the best contiguous center-aligned seats for the requested
 * ticket count within the selected seating zone.
 */
export function allocateBestSeats(
  zone: SeatingZone,
  ticketCount: number,
  openSeatIds: string[]
): string[] {
  const openSet = new Set(openSeatIds);
  const target = Math.min(Math.max(1, ticketCount), openSeatIds.length);
  if (target <= 0) return [];

  const rowOrder = getZoneRowOrder(zone);

  if (target <= SEATS_PER_ROW) {
    for (const row of rowOrder) {
      let bestBlock: string[] | null = null;
      let bestCenterScore = Infinity;

      for (let startCol = 0; startCol <= SEATS_PER_ROW - target; startCol += 1) {
        const candidate: string[] = [];
        let allOpen = true;
        for (let offset = 0; offset < target; offset += 1) {
          const seatId = `${row}${startCol + offset + 1}`;
          if (!openSet.has(seatId)) {
            allOpen = false;
            break;
          }
          candidate.push(seatId);
        }
        if (allOpen) {
          const mid = startCol + (target - 1) / 2;
          const centerScore = Math.abs(mid - 3.5);
          if (centerScore < bestCenterScore) {
            bestCenterScore = centerScore;
            bestBlock = candidate;
          }
        }
      }

      if (bestBlock) {
        return bestBlock;
      }
    }
  }

  // Fallback across rows when requested count exceeds single-row contiguous availability
  const rowRank = Object.fromEntries(rowOrder.map((r, i) => [r, i]));
  return [...openSeatIds]
    .sort((idA, idB) => {
      const a = getSeatDescriptor(idA)!;
      const b = getSeatDescriptor(idB)!;
      const rDiff = (rowRank[a.row] ?? 9) - (rowRank[b.row] ?? 9);
      if (rDiff !== 0) return rDiff;
      return Math.abs(a.colIndex - 3.5) - Math.abs(b.colIndex - 3.5);
    })
    .slice(0, target);
}

/**
 * Swaps the current seat allocation onto a clicked seat anchor without changing
 * the patron's selected ticket count. When ticketCount === 1, selects ONLY that
 * exact clicked seat (e.g. a single middle seat like B4 or C5).
 */
export function swapSeatsToAnchor(
  anchorSeatId: string,
  ticketCount: number,
  openSeatIds: string[]
): string[] {
  const openSet = new Set(openSeatIds);
  if (!openSet.has(anchorSeatId)) return [];

  const target = Math.min(Math.max(1, ticketCount), openSeatIds.length);
  if (target === 1) {
    return [anchorSeatId];
  }

  const anchor = getSeatDescriptor(anchorSeatId);
  if (!anchor) return [];

  // Prefer contiguous seats in the same row containing the clicked anchor seat
  if (target <= SEATS_PER_ROW) {
    let bestBlock: string[] | null = null;
    let bestScore = Infinity;

    for (let startCol = 0; startCol <= SEATS_PER_ROW - target; startCol += 1) {
      const endCol = startCol + target - 1;
      if (anchor.colIndex < startCol || anchor.colIndex > endCol) continue;

      const candidate: string[] = [];
      let allOpen = true;
      for (let c = startCol; c <= endCol; c += 1) {
        const id = `${anchor.row}${c + 1}`;
        if (!openSet.has(id)) {
          allOpen = false;
          break;
        }
        candidate.push(id);
      }
      if (allOpen) {
        const mid = (startCol + endCol) / 2;
        const score = Math.abs(mid - anchor.colIndex) + Math.abs(mid - 3.5) * 0.1;
        if (score < bestScore) {
          bestScore = score;
          bestBlock = candidate;
        }
      }
    }

    if (bestBlock) {
      return bestBlock;
    }
  }

  // Fallback: start with anchorSeatId and fill nearest open seats
  const others = openSeatIds
    .filter((id) => id !== anchorSeatId)
    .sort((idA, idB) => {
      const a = getSeatDescriptor(idA)!;
      const b = getSeatDescriptor(idB)!;
      const distA = Math.abs(a.rowIndex - anchor.rowIndex) * 2 + Math.abs(a.colIndex - anchor.colIndex);
      const distB = Math.abs(b.rowIndex - anchor.rowIndex) * 2 + Math.abs(b.colIndex - anchor.colIndex);
      return distA - distB;
    });

  return [anchorSeatId, ...others.slice(0, target - 1)];
}

export function formatAssignedSeatsSummary(
  seatIds: string[],
  totalTickets: number
): string {
  if (seatIds.length === 0) return 'Unassigned';
  const sorted = [...seatIds].sort((a, b) => {
    const da = getSeatDescriptor(a);
    const db = getSeatDescriptor(b);
    if (!da || !db) return a.localeCompare(b);
    if (da.rowIndex !== db.rowIndex) return da.rowIndex - db.rowIndex;
    return da.colIndex - db.colIndex;
  });

  if (totalTickets > sorted.length) {
    return `${sorted.slice(0, 3).join(', ')} + ${totalTickets - sorted.length} additional`;
  }
  return sorted.length === 1 ? `Seat ${sorted[0]}` : `Seats ${sorted.join(', ')}`;
}

export interface SightlineMetrics {
  focalSeatId: string;
  zoneLabel: SeatingZone;
  angleLabel: string;
  elevationLabel: string;
  distanceMeters: number;
  clarityScore: string;
  stageShiftPercent: number;
  rowDepthPercent: number;
  description: string;
}

export function getSeatSightline(
  seatIds: string[],
  category: EventCategory,
  fallbackZone: SeatingZone
): SightlineMetrics {
  const focalId = seatIds[Math.floor(seatIds.length / 2)] ?? 'B4';
  const desc = getSeatDescriptor(focalId) ?? {
    id: 'B4',
    row: 'B',
    rowIndex: 1,
    col: 4,
    colIndex: 3,
    zone: fallbackZone,
  };

  const offsetFromCenter = desc.colIndex - 3.5; // -3.5 left .. +3.5 right
  const absOffset = Math.abs(offsetFromCenter);

  const angleLabel =
    absOffset <= 1
      ? 'Direct Center Axis'
      : offsetFromCenter < 0
      ? 'Left Acoustic Angle'
      : 'Right Acoustic Angle';

  const elevationLabel =
    desc.row === 'A'
      ? 'Front Floor Level'
      : desc.row === 'B'
      ? 'Prime Acoustic Floor'
      : desc.row === 'C'
      ? 'Raked Mid-Hall'
      : 'Elevated Mezzanine';

  const distanceMeters = 8 + desc.rowIndex * 5 + Math.round(absOffset * 0.8);
  const clarityScore =
    absOffset <= 1.5 && desc.rowIndex <= 2
      ? 'Unobstructed Prime Sightline'
      : desc.rowIndex === 3
      ? 'Wide Panoramic Elevation'
      : 'Clear Angled View';

  const stageSubject =
    category === 'sports'
      ? 'centre court'
      : category === 'conference'
      ? 'keynote podium'
      : 'main stage';

  const description =
    absOffset <= 1
      ? `Aligned squarely with the ${stageSubject} from Row ${desc.row} (${distanceMeters}m sightline).`
      : `Viewing the ${stageSubject} at a gentle ${
          offsetFromCenter < 0 ? 'left-side' : 'right-side'
        } angle from Row ${desc.row} (${distanceMeters}m).`;

  return {
    focalSeatId: desc.id,
    zoneLabel: desc.zone,
    angleLabel,
    elevationLabel,
    distanceMeters,
    clarityScore,
    stageShiftPercent: offsetFromCenter * 8,
    rowDepthPercent: desc.rowIndex * 22,
    description,
  };
}
