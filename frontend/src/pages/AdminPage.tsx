import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, PlusCircle, Shield, Frown } from 'lucide-react';
import { Event } from '../types';
import { eventsApi } from '../api/events';
import { EventModal } from '../components/EventModal';
import { formatDate, formatPrice, categoryColor, categoryEmoji } from '../utils';
import { PageLoader } from '../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';
import { getApiError } from '../utils';

export function AdminPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [addSeatsModal, setAddSeatsModal] = useState<Event | null>(null);
  const [seatCount, setSeatCount] = useState(10);
  const [addingSeats, setAddingSeats] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await eventsApi.getAll();
      setEvents(data);
    } catch {
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleDelete = async (event: Event) => {
    if (!confirm(`Delete "${event.name}"? This cannot be undone.`)) return;
    try {
      await eventsApi.delete(event.id);
      toast.success('Event deleted');
      fetchAll();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleAddSeats = async () => {
    if (!addSeatsModal) return;
    setAddingSeats(true);
    try {
      await eventsApi.addSeats(addSeatsModal.id, seatCount);
      toast.success(`Added ${seatCount} seats to ${addSeatsModal.name}`);
      setAddSeatsModal(null);
      setSeatCount(10);
      fetchAll();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setAddingSeats(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-extrabold text-gray-900 flex items-center gap-3">
            <Shield className="h-8 w-8 text-indigo-600" />
            Admin Dashboard
          </h1>
          <p className="text-gray-500 mt-1">Manage events, seats, and bookings</p>
        </div>
        <button
          onClick={() => { setEditingEvent(null); setShowModal(true); }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          New Event
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {(['concert', 'conference', 'sports', 'theatre'] as const).map((cat) => {
          const count = events.filter((e) => e.category === cat).length;
          return (
            <div key={cat} className="card p-4 text-center">
              <div className="text-2xl mb-1">{categoryEmoji(cat)}</div>
              <p className="text-2xl font-bold text-gray-900">{count}</p>
              <p className="text-sm text-gray-500 capitalize">{cat}s</p>
            </div>
          );
        })}
      </div>

      {/* Events table */}
      {events.length === 0 ? (
        <div className="text-center py-20">
          <Frown className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No events yet. Create the first one!</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">
                    Event
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3 hidden md:table-cell">
                    Date
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3 hidden sm:table-cell">
                    Price
                  </th>
                  <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3 hidden sm:table-cell">
                    Seats
                  </th>
                  <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{categoryEmoji(event.category)}</span>
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">{event.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs font-mono text-gray-400">{event.eventCode}</span>
                            <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${categoryColor(event.category)}`}>
                              {event.category}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 hidden md:table-cell">
                      <p className="text-sm text-gray-600">{formatDate(event.dateTime)}</p>
                    </td>
                    <td className="px-5 py-4 hidden sm:table-cell">
                      <p className="text-sm font-semibold text-indigo-600">{formatPrice(event.ticketPrice)}</p>
                    </td>
                    <td className="px-5 py-4 hidden sm:table-cell">
                      <span
                        className={`text-sm font-semibold ${
                          event.seatsAvailable === 0 ? 'text-red-600' : 'text-green-600'
                        }`}
                      >
                        {event.seatsAvailable}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setAddSeatsModal(event)}
                          title="Add seats"
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        >
                          <PlusCircle className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => { setEditingEvent(event); setShowModal(true); }}
                          title="Edit event"
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(event)}
                          title="Delete event"
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <EventModal
          event={editingEvent}
          onClose={() => { setShowModal(false); setEditingEvent(null); }}
          onSaved={fetchAll}
        />
      )}

      {/* Add seats modal */}
      {addSeatsModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-1">Add Seats</h3>
            <p className="text-sm text-gray-500 mb-4">
              Adding seats to: <span className="font-medium">{addSeatsModal.name}</span>
            </p>
            <p className="text-sm text-gray-600 mb-4">
              Current seats: <span className="font-bold">{addSeatsModal.seatsAvailable}</span>
            </p>
            <label className="block text-sm font-medium text-gray-700 mb-1">Seats to add</label>
            <input
              type="number"
              min={1}
              value={seatCount}
              onChange={(e) => setSeatCount(parseInt(e.target.value) || 1)}
              className="input-field mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={handleAddSeats}
                disabled={addingSeats}
                className="btn-primary flex-1"
              >
                {addingSeats ? 'Adding...' : 'Add Seats'}
              </button>
              <button
                onClick={() => setAddSeatsModal(null)}
                className="btn-secondary px-5"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
