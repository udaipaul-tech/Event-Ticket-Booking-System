import React, { useEffect, useState } from 'react';
import { CheckCircle2, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../types/api';
import { apiClient, ApiClientError } from '../lib/apiClient';
import {
  formatCategory,
  formatCurrency,
  formatDateTimeFull,
  formatEventDate,
  formatEventTime,
} from '../lib/formatters';
import { TicketPassCard } from './TicketPassCard';

interface MyBookingsViewProps {
  token: string;
  onBackToEvents: () => void;
  onBookingCancelled: () => void;
}

type BookingFilter = 'all' | 'confirmed' | 'cancelled';

export const MyBookingsView: React.FC<MyBookingsViewProps> = ({
  token,
  onBackToEvents,
  onBookingCancelled,
}) => {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<BookingFilter>('all');
  const [expandedPassId, setExpandedPassId] = useState<number | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const loadBookings = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getMyBookings(token);
      setBookings(data.bookings);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to load your bookings.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [token]);

  const handleCancelBooking = async (bookingId: number) => {
    setCancellingId(bookingId);
    setError(null);
    setActionMessage(null);
    try {
      const res = await apiClient.cancelBooking(token, bookingId);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: res.booking.status } : item
        )
      );
      if (expandedPassId === bookingId) {
        setExpandedPassId(null);
      }
      setConfirmCancelId(null);
      setActionMessage(`Booking #${bookingId} cancelled and seats returned to inventory.`);
      onBookingCancelled();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to cancel booking.'
      );
    } finally {
      setCancellingId(null);
    }
  };

  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const cancelledBookings = bookings.filter((b) => b.status === 'cancelled');
  const confirmedCount = confirmedBookings.length;
  const totalTicketsActive = confirmedBookings.reduce((acc, b) => acc + b.tickets, 0);
  const totalConfirmedSpend = confirmedBookings.reduce((acc, b) => acc + b.totalPrice, 0);

  const filteredBookings = bookings.filter((b) => {
    if (statusFilter === 'all') return true;
    return b.status === statusFilter;
  });

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <p className="text-xs uppercase tracking-wider text-zinc-500">Patron Ledger</p>
          <h1 className="font-display text-3xl font-bold text-zinc-950 mt-1">
            My Bookings
          </h1>
          <p className="text-sm text-zinc-600 mt-1 tabular-nums">
            {confirmedCount} active {confirmedCount === 1 ? 'reservation' : 'reservations'} ·{' '}
            {totalTicketsActive} {totalTicketsActive === 1 ? 'ticket' : 'tickets'} confirmed ·{' '}
            {formatCurrency(totalConfirmedSpend)} active value
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToEvents}
          className="px-4 py-2 text-sm font-medium text-zinc-950 bg-white border border-zinc-300 rounded-md hover:bg-zinc-100 self-start sm:self-auto cursor-pointer"
        >
          Browse Upcoming Events
        </button>
      </div>

      {/* Status Filter Tabs */}
      {bookings.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter bookings by status"
            className="inline-flex items-center gap-1 p-1 bg-zinc-100 border border-zinc-950/8 rounded-lg"
          >
            {(
              [
                { value: 'all', label: `All (${bookings.length})` },
                { value: 'confirmed', label: `Confirmed (${confirmedCount})` },
                { value: 'cancelled', label: `Cancelled (${cancelledBookings.length})` },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(tab.value)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    active
                      ? 'bg-zinc-950 text-white font-semibold'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {actionMessage && (
        <div
          role="status"
          className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800"
        >
          {actionMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 glass-panel rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="mt-10 glass-panel rounded-xl p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-zinc-950">
            No reservations yet
          </h2>
          <p className="text-sm text-zinc-600 mt-2 max-w-md mx-auto">
            Your confirmed and cancelled ticket reservations will appear here once you book an
            upcoming event.
          </p>
          <button
            type="button"
            onClick={onBackToEvents}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 cursor-pointer"
          >
            Explore Events
          </button>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="mt-6 glass-panel rounded-xl p-10 text-center">
          <p className="text-sm text-zinc-600">
            No {statusFilter} reservations in your ledger.
          </p>
        </div>
      ) : (
        <div className="mt-6 divide-y divide-zinc-200 glass-panel rounded-xl overflow-hidden">
          {filteredBookings.map((booking) => {
            const eventStarted = new Date(booking.eventDateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;
            const isConfirming = confirmCancelId === booking.id;
            const isPassExpanded = expandedPassId === booking.id;

            return (
              <div key={booking.id} className="p-5 sm:p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                      <span className="font-mono tabular-nums">Ref #{booking.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatCategory(booking.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{booking.eventCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>Booked {formatDateTimeFull(booking.bookedAt)}</span>
                    </div>

                    <h2 className="font-display text-xl font-semibold text-zinc-950">
                      {booking.eventName}
                    </h2>

                    <p className="text-sm text-zinc-600">
                      {booking.venue} ·{' '}
                      <span className="tabular-nums">
                        {formatEventDate(booking.eventDateTime)} at{' '}
                        {formatEventTime(booking.eventDateTime)}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-zinc-200">
                    <div className="flex items-center gap-6">
                      <div>
                        <p className="text-xs text-zinc-500">Tickets</p>
                        <p className="font-mono text-base font-semibold text-zinc-950 tabular-nums">
                          {booking.tickets}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500">Total Paid</p>
                        <p className="font-mono text-base font-semibold text-zinc-950 tabular-nums">
                          {formatCurrency(booking.totalPrice)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500">Status</p>
                        {booking.status === 'confirmed' ? (
                          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 mt-0.5">
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>Confirmed</span>
                          </p>
                        ) : (
                          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700 mt-0.5">
                            <XCircle className="w-4 h-4" aria-hidden="true" />
                            <span>Cancelled</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      {booking.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPassId((prev) =>
                              prev === booking.id ? null : booking.id
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-zinc-950 bg-white border border-zinc-300 rounded-md hover:bg-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Ticket className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isPassExpanded ? 'Hide Pass' : 'View Pass'}</span>
                        </button>
                      )}

                      {canCancel ? (
                        isConfirming ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={cancellingId === booking.id}
                              onClick={() => handleCancelBooking(booking.id)}
                              className="px-3.5 py-2 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                              {cancellingId === booking.id ? 'Cancelling...' : 'Confirm Cancel'}
                            </button>
                            <button
                              type="button"
                              disabled={cancellingId === booking.id}
                              onClick={() => setConfirmCancelId(null)}
                              className="px-3 py-2 text-xs font-medium text-zinc-950 bg-white border border-zinc-300 rounded-md hover:bg-zinc-100 cursor-pointer whitespace-nowrap"
                            >
                              Keep
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(booking.id)}
                            className="px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Cancel Booking
                          </button>
                        )
                      ) : (
                        <span className="text-xs text-zinc-500 whitespace-nowrap">
                          {booking.status === 'cancelled'
                            ? 'Seats returned'
                            : 'Event started'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {isPassExpanded && booking.status === 'confirmed' && (
                  <div className="mt-5 pt-5 border-t border-zinc-200 max-w-xl">
                    <TicketPassCard
                      bookingId={booking.id}
                      eventCode={booking.eventCode}
                      eventName={booking.eventName}
                      venue={booking.venue}
                      category={booking.category}
                      eventDateTime={booking.eventDateTime}
                      bookedAt={booking.bookedAt}
                      tickets={booking.tickets}
                      totalPrice={booking.totalPrice}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
