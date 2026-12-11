import { useState } from 'react';
import { MapPin, Clock, Users, DollarSign, Tag } from 'lucide-react';
import { Event } from '../types';
import { formatDate, formatPrice, isEventPast, categoryColor, categoryEmoji } from '../utils';
import { eventsApi } from '../api/events';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { getApiError } from '../utils';

interface Props {
  event: Event;
  onBooked?: () => void;
}

export function EventCard({ event, onBooked }: Props) {
  const { isAuthenticated } = useAuth();
  const [ticketCount, setTicketCount] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showBooking, setShowBooking] = useState(false);

  const past = isEventPast(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const disabled = past || soldOut || !isAuthenticated;

  const handleBook = async () => {
    setLoading(true);
    try {
      await eventsApi.bookTickets(event.id, ticketCount);
      toast.success(`🎟️ Booked ${ticketCount} ticket${ticketCount > 1 ? 's' : ''}!`);
      setShowBooking(false);
      setTicketCount(1);
      onBooked?.();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card hover:shadow-md transition-shadow duration-200 flex flex-col">
      {/* Header band */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 h-2" />

      <div className="p-5 flex flex-col flex-1">
        {/* Category & status */}
        <div className="flex items-center justify-between mb-3">
          <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${categoryColor(event.category)}`}>
            {categoryEmoji(event.category)} {event.category}
          </span>
          {past ? (
            <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
              Past Event
            </span>
          ) : soldOut ? (
            <span className="text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded-full">
              Sold Out
            </span>
          ) : (
            <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">
              {event.seatsAvailable} seats left
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="text-lg font-bold text-gray-900 mb-1 line-clamp-2">{event.name}</h3>
        <p className="text-xs text-gray-400 font-mono mb-3">{event.eventCode}</p>

        {/* Details */}
        <div className="space-y-2 mb-4 flex-1">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <MapPin className="h-4 w-4 text-gray-400 shrink-0" />
            <span className="line-clamp-1">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Clock className="h-4 w-4 text-gray-400 shrink-0" />
            <span>{formatDate(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Users className="h-4 w-4 text-gray-400 shrink-0" />
            <span>{event.seatsAvailable} seats available</span>
          </div>
        </div>

        {/* Price & booking */}
        <div className="border-t border-gray-100 pt-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1">
              <DollarSign className="h-4 w-4 text-indigo-600" />
              <span className="text-xl font-bold text-indigo-600">
                {formatPrice(event.ticketPrice)}
              </span>
              <span className="text-xs text-gray-400">/ ticket</span>
            </div>
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <Tag className="h-3 w-3" />
              {event.category}
            </span>
          </div>

          {!showBooking ? (
            <button
              onClick={() => setShowBooking(true)}
              disabled={disabled}
              className="btn-primary w-full text-sm"
            >
              {!isAuthenticated
                ? 'Sign in to Book'
                : past
                ? 'Event Ended'
                : soldOut
                ? 'Sold Out'
                : 'Book Tickets'}
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600 font-medium whitespace-nowrap">
                  Tickets:
                </label>
                <input
                  type="number"
                  min={1}
                  max={event.seatsAvailable}
                  value={ticketCount}
                  onChange={(e) => setTicketCount(parseInt(e.target.value) || 1)}
                  className="input-field py-1.5 text-sm"
                />
              </div>
              <div className="text-sm text-gray-600 font-medium">
                Total: <span className="text-indigo-600 font-bold">{formatPrice(event.ticketPrice * ticketCount)}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleBook}
                  disabled={loading}
                  className="btn-primary flex-1 text-sm py-2"
                >
                  {loading ? 'Booking...' : 'Confirm'}
                </button>
                <button
                  onClick={() => { setShowBooking(false); setTicketCount(1); }}
                  className="btn-secondary text-sm py-2 px-3"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
