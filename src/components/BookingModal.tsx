import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Bookmark, Check, Minus, Plus, ShieldCheck, X } from 'lucide-react';
import type { BookingItem, EventItem, UserProfile } from '../types/api';
import { apiClient, ApiClientError } from '../lib/apiClient';
import {
  formatCategory,
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getCurtainCountdownLabel,
} from '../lib/formatters';
import {
  allocateBestSeats,
  formatAssignedSeatsSummary,
  getOpenSeatIds,
  getSeatDescriptor,
  swapSeatsToAnchor,
  type SeatingZone,
} from '../lib/seating';
import { EventArtwork } from './EventArtwork';
import { TicketPassCard } from './TicketPassCard';
import { VenueSeatingPreview } from './VenueSeatingPreview';

interface BookingModalProps {
  event: EventItem;
  token: string | null;
  user: UserProfile | null;
  isSaved?: boolean;
  onToggleSave?: (eventId: number) => void;
  onClose: () => void;
  onRequireAuth: (event: EventItem) => void;
  onBooked: (updatedEvent: EventItem, booking: BookingItem) => void;
  onViewBookings: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  event,
  token,
  user,
  isSaved = false,
  onToggleSave,
  onClose,
  onRequireAuth,
  onBooked,
  onViewBookings,
}) => {
  const maxSeats = Math.max(0, event.seatsAvailable);
  const openSeatIds = useMemo(() => getOpenSeatIds(maxSeats), [maxSeats]);

  const [tickets, setTickets] = useState<number>(1);
  const [selectedZone, setSelectedZone] = useState<SeatingZone>('Best Available');
  const [assignedSeatIds, setAssignedSeatIds] = useState<string[]>(() =>
    allocateBestSeats('Best Available', 1, openSeatIds)
  );
  const [isCustomPlacement, setIsCustomPlacement] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, submitting]);

  const isPast = new Date(event.dateTime).getTime() <= Date.now();
  const isUnavailable = isPast || maxSeats === 0;
  const totalAmount = Number((event.ticketPrice * tickets).toFixed(2));
  const quickPresets = [1, 2, 4, 6].filter((count) => count <= maxSeats);

  const updateTicketCount = (nextCount: number) => {
    const clamped = Math.max(1, Math.min(maxSeats || 1, nextCount));
    setError(null);
    setTickets(clamped);

    if (isCustomPlacement && assignedSeatIds.length > 0) {
      setAssignedSeatIds(swapSeatsToAnchor(assignedSeatIds[0], clamped, openSeatIds));
    } else {
      setAssignedSeatIds(allocateBestSeats(selectedZone, clamped, openSeatIds));
    }
  };

  const adjustTickets = (delta: number) => {
    updateTicketCount(tickets + delta);
  };

  const handleSelectZone = (zone: SeatingZone) => {
    setSelectedZone(zone);
    setIsCustomPlacement(false);
    setAssignedSeatIds(allocateBestSeats(zone, tickets, openSeatIds));
  };

  const handleSwapSeat = (seatId: string) => {
    setError(null);
    const nextSeats = swapSeatsToAnchor(seatId, tickets, openSeatIds);
    if (nextSeats.length === 0) return;

    setAssignedSeatIds(nextSeats);
    setIsCustomPlacement(true);
    const desc = getSeatDescriptor(seatId);
    if (desc) {
      setSelectedZone(desc.zone);
    }
  };

  const handleResetBestSeats = () => {
    setIsCustomPlacement(false);
    setAssignedSeatIds(allocateBestSeats(selectedZone, tickets, openSeatIds));
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token || !user) {
      onRequireAuth(event);
      return;
    }

    if (!Number.isInteger(tickets) || tickets < 1) {
      setError('Ticket count must be a whole number of at least 1.');
      return;
    }
    if (tickets > maxSeats) {
      setError(`Only ${maxSeats} seat${maxSeats === 1 ? '' : 's'} available.`);
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiClient.bookTickets(token, event.id, tickets);
      setConfirmedBooking(result.booking);
      onBooked(result.event, result.booking);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to complete booking. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const assignedSeatSummary = formatAssignedSeatsSummary(assignedSeatIds, tickets);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <motion.aside
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel-strong w-full max-w-lg h-full flex flex-col shadow-2xl overflow-y-auto border-l border-zinc-950/15"
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 sticky top-0 bg-white/95 backdrop-blur-md z-10">
          <div>
            <p className="text-xs font-medium text-zinc-500">
              <span>{formatCategory(event.category)}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono tabular-nums">{event.eventCode}</span>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{getCurtainCountdownLabel(event.dateTime)}</span>
            </p>
            <h2
              id="booking-drawer-title"
              className="font-display text-lg font-semibold text-zinc-950 mt-0.5"
            >
              {confirmedBooking ? 'Booking Confirmation Pass' : 'Event Details & Seating'}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {onToggleSave && !confirmedBooking && (
              <button
                type="button"
                aria-pressed={isSaved}
                aria-label={isSaved ? 'Remove from watchlist' : 'Save to watchlist'}
                onClick={() => onToggleSave(event.id)}
                className={`p-2 rounded-md border transition-colors cursor-pointer ${
                  isSaved
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : 'bg-white text-zinc-500 border-zinc-300 hover:text-zinc-950 hover:bg-zinc-100'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close event drawer"
              className="p-2 text-zinc-500 hover:text-zinc-950 rounded-md hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {confirmedBooking ? (
          <div className="p-6 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 mb-6">
                <Check className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">
                    Reservation #{confirmedBooking.id} Confirmed
                  </p>
                  <p className="text-xs mt-1 text-emerald-700">
                    Issued to {user?.name ?? 'Patron'} · Seats locked in Meridian Box Office.
                  </p>
                </div>
              </div>

              <TicketPassCard
                bookingId={confirmedBooking.id}
                eventCode={event.eventCode}
                eventName={event.name}
                venue={event.venue}
                category={event.category}
                eventDateTime={event.dateTime}
                bookedAt={confirmedBooking.bookedAt}
                tickets={confirmedBooking.tickets}
                totalPrice={confirmedBooking.totalPrice}
                patronName={user?.name}
                sectionLabel={selectedZone}
                seatAssignmentLabel={assignedSeatSummary}
              />
            </div>

            <div className="mt-8 pt-4 border-t border-zinc-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-zinc-950 bg-white border border-zinc-300 rounded-md hover:bg-zinc-100 cursor-pointer"
              >
                Done
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewBookings();
                }}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer"
              >
                View My Bookings
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="p-6 flex-1 flex flex-col justify-between">
            <div>
              <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-zinc-950 border border-zinc-950/15">
                <EventArtwork
                  imageUrl={event.imageUrl}
                  eventCode={event.eventCode}
                  category={event.category}
                  alt={`${event.name} at ${event.venue}`}
                />
              </div>

              <div className="mt-5 pb-5 border-b border-zinc-200">
                <h3 className="font-display text-2xl font-bold text-zinc-950 leading-tight text-balance">
                  {event.name}
                </h3>
                <p className="text-sm font-medium text-zinc-700 mt-2">{event.venue}</p>
                <p className="text-xs text-zinc-500 mt-1 tabular-nums">
                  {formatEventDate(event.dateTime)} · {formatEventTime(event.dateTime)}
                </p>
                {event.description && (
                  <p className="text-sm text-zinc-600 mt-4 leading-relaxed">
                    {event.description}
                  </p>
                )}
              </div>

              {!isUnavailable ? (
                <>
                  {/* Interactive Venue Seating Preview with Click-to-Swap + Sightline Preview */}
                  <VenueSeatingPreview
                    category={event.category}
                    seatsAvailable={maxSeats}
                    selectedTickets={tickets}
                    selectedZone={selectedZone}
                    openSeatIds={openSeatIds}
                    assignedSeatIds={assignedSeatIds}
                    isCustomPlacement={isCustomPlacement}
                    onSelectZone={handleSelectZone}
                    onSwapSeat={handleSwapSeat}
                    onResetBestSeats={handleResetBestSeats}
                    disabled={submitting}
                  />

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-zinc-950">Number of Tickets</p>
                      <p className="text-xs text-zinc-500 tabular-nums mt-0.5">
                        {maxSeats} seats currently available
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => adjustTickets(-1)}
                        disabled={tickets <= 1 || submitting}
                        aria-label="Decrease ticket quantity"
                        className="w-10 h-10 flex items-center justify-center border border-zinc-300 rounded-md text-zinc-950 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Minus className="w-4 h-4" />
                      </button>

                      <input
                        type="number"
                        min={1}
                        max={maxSeats}
                        step={1}
                        value={tickets}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          if (Number.isNaN(val)) return;
                          updateTicketCount(Math.trunc(val));
                        }}
                        aria-label="Ticket quantity"
                        className="w-16 h-10 text-center font-mono text-sm font-semibold border border-zinc-300 bg-white rounded-md tabular-nums text-zinc-950 focus:outline-none focus:border-blue-600"
                      />

                      <button
                        type="button"
                        onClick={() => adjustTickets(1)}
                        disabled={tickets >= maxSeats || submitting}
                        aria-label="Increase ticket quantity"
                        className="w-10 h-10 flex items-center justify-center border border-zinc-300 rounded-md text-zinc-950 bg-white hover:bg-zinc-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Quantity Presets */}
                  {quickPresets.length > 1 && (
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-xs text-zinc-500">Quick select</span>
                      <div className="flex items-center gap-1.5">
                        {quickPresets.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            disabled={submitting}
                            onClick={() => updateTicketCount(preset)}
                            className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md border transition-colors cursor-pointer ${
                              tickets === preset
                                ? 'bg-zinc-950 text-white border-zinc-950'
                                : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100'
                            }`}
                          >
                            {preset} {preset === 1 ? 'seat' : 'seats'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Order Summary Ledger */}
                  <div className="mt-5 p-4 bg-zinc-50 border border-zinc-950/12 rounded-xl space-y-2 text-sm">
                    <div className="flex justify-between text-zinc-600">
                      <span>Seating Zone</span>
                      <span className="font-medium text-zinc-950">{selectedZone}</span>
                    </div>
                    <div className="flex justify-between text-zinc-600">
                      <span>Assigned Placement</span>
                      <span className="font-mono font-semibold text-blue-700 tabular-nums">
                        {assignedSeatSummary}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-600">
                      <span>Unit Ticket Price</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(event.ticketPrice)}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-600">
                      <span>Quantity</span>
                      <span className="font-mono tabular-nums">{tickets}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-zinc-950 pt-2 border-t border-zinc-200">
                      <span>Total Amount</span>
                      <span className="font-mono text-base tabular-nums">
                        {formatCurrency(totalAmount)}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-zinc-500">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" aria-hidden="true" />
                    <span>Instant seat reservation · Full cancellation permitted until curtain</span>
                  </p>
                </>
              ) : (
                <div className="mt-5 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                  {isPast
                    ? 'This event has already started and is closed for ticket reservations.'
                    : 'All seats for this event are currently sold out.'}
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-4 p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md"
                >
                  {error}
                </p>
              )}
            </div>

            <div className="mt-8 pt-4 pb-4 -mx-6 px-6 border-t border-zinc-200 flex items-center justify-end gap-3 sticky bottom-0 bg-white/95 backdrop-blur-md z-10">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2.5 text-sm font-medium text-zinc-950 bg-white border border-zinc-300 rounded-md hover:bg-zinc-100 cursor-pointer"
              >
                Close
              </button>

              {!token ? (
                <button
                  type="button"
                  disabled={isUnavailable}
                  onClick={() => onRequireAuth(event)}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isUnavailable ? (isPast ? 'Event Started' : 'Sold Out') : 'Sign In to Book'}
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || isUnavailable}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed cursor-pointer"
                >
                  {submitting
                    ? 'Confirming...'
                    : isUnavailable
                    ? isPast
                      ? 'Event Started'
                      : 'Sold Out'
                    : `Confirm Booking · ${formatCurrency(totalAmount)}`}
                </button>
              )}
            </div>
          </form>
        )}
      </motion.aside>
    </div>
  );
};
