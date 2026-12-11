import { useState, useEffect, useCallback } from 'react';
import { Ticket, MapPin, Clock, XCircle, CheckCircle, Frown, DollarSign } from 'lucide-react';
import { Booking } from '../types';
import { bookingsApi } from '../api/bookings';
import { formatDate, formatPrice, isEventPast, categoryColor, categoryEmoji } from '../utils';
import { PageLoader } from '../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';
import { getApiError } from '../utils';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<number | null>(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await bookingsApi.getMyBookings();
      setBookings(data);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancel = async (booking: Booking) => {
    if (!confirm(`Cancel ${booking.tickets} ticket(s) for "${booking.event.name}"?`)) return;
    setCancelling(booking.id);
    try {
      await bookingsApi.cancel(booking.id);
      toast.success('Booking cancelled. Seats returned.');
      fetchBookings();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setCancelling(null);
    }
  };

  const canCancel = (booking: Booking) =>
    booking.status === 'confirmed' && !isEventPast(booking.event.dateTime);

  if (loading) return <PageLoader />;

  const confirmed = bookings.filter((b) => b.status === 'confirmed');
  const cancelled = bookings.filter((b) => b.status === 'cancelled');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-2">My Bookings</h1>
        <p className="text-gray-500">
          {bookings.length === 0
            ? 'No bookings yet'
            : `${confirmed.length} active, ${cancelled.length} cancelled`}
        </p>
      </div>

      {bookings.length === 0 ? (
        <div className="text-center py-20">
          <Frown className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No bookings yet</h3>
          <p className="text-gray-400 mb-6">Browse events and book your first tickets!</p>
          <a href="/" className="btn-primary inline-block">
            Browse Events
          </a>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className={`card p-5 flex gap-4 ${
                booking.status === 'cancelled' ? 'opacity-60' : ''
              }`}
            >
              {/* Category icon */}
              <div className="flex-shrink-0 w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center text-2xl">
                {categoryEmoji(booking.event.category)}
              </div>

              {/* Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg leading-tight">
                      {booking.event.name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full mt-1 ${categoryColor(booking.event.category)}`}
                    >
                      {booking.event.category}
                    </span>
                  </div>

                  {/* Status badge */}
                  {booking.status === 'confirmed' ? (
                    <span className="flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-100 px-2.5 py-1 rounded-full whitespace-nowrap">
                      <CheckCircle className="h-3.5 w-3.5" />
                      Confirmed
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-semibold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full whitespace-nowrap">
                      <XCircle className="h-3.5 w-3.5" />
                      Cancelled
                    </span>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    {booking.event.venue}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-gray-400" />
                    {formatDate(booking.event.dateTime)}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Ticket className="h-4 w-4 text-gray-400" />
                    {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <DollarSign className="h-4 w-4 text-gray-400" />
                    <span className="font-semibold text-indigo-600">
                      {formatPrice(booking.totalPrice)}
                    </span>
                    <span className="text-gray-400 text-xs">
                      ({formatPrice(booking.event.ticketPrice)} × {booking.tickets})
                    </span>
                  </div>
                </div>

                {/* Actions */}
                {canCancel(booking) && (
                  <div className="mt-4">
                    <button
                      onClick={() => handleCancel(booking)}
                      disabled={cancelling === booking.id}
                      className="btn-danger text-sm py-1.5 px-4"
                    >
                      {cancelling === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  </div>
                )}
                {booking.status === 'confirmed' && isEventPast(booking.event.dateTime) && (
                  <p className="mt-3 text-xs text-gray-400 italic">Event has passed — cannot cancel</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
