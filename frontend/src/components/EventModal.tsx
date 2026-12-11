import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Event, EventFormData } from '../types';
import { eventsApi } from '../api/events';
import toast from 'react-hot-toast';
import { getApiError } from '../utils';

interface Props {
  event?: Event | null;
  onClose: () => void;
  onSaved: () => void;
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
const EMPTY: EventFormData = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: 0,
  seatsAvailable: 0,
};

export function EventModal({ event, onClose, onSaved }: Props) {
  const [form, setForm] = useState<EventFormData>(EMPTY);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (event) {
      setForm({
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        category: event.category,
        // Convert to datetime-local format
        dateTime: event.dateTime.slice(0, 16),
        ticketPrice: event.ticketPrice,
        seatsAvailable: event.seatsAvailable,
      });
    } else {
      setForm(EMPTY);
    }
  }, [event]);

  const update = <K extends keyof EventFormData>(key: K, value: EventFormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { ...form, dateTime: new Date(form.dateTime).toISOString() };
      if (event) {
        await eventsApi.update(event.id, payload);
        toast.success('Event updated successfully');
      } else {
        await eventsApi.create(payload);
        toast.success('Event created successfully');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">
            {event ? 'Edit Event' : 'Create New Event'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Event Code *</label>
              <input
                required
                value={form.eventCode}
                onChange={(e) => update('eventCode', e.target.value)}
                placeholder="e.g. ROCK-2027-01"
                className="input-field font-mono uppercase"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Event Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="e.g. Rolling Thunder Tour"
                className="input-field"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Venue *</label>
              <input
                required
                value={form.venue}
                onChange={(e) => update('venue', e.target.value)}
                placeholder="e.g. Madison Square Garden, New York"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => update('category', e.target.value as EventFormData['category'])}
                className="input-field"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="capitalize">
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time *</label>
              <input
                required
                type="datetime-local"
                value={form.dateTime}
                onChange={(e) => update('dateTime', e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ticket Price ($) *</label>
              <input
                required
                type="number"
                min={0}
                step={0.01}
                value={form.ticketPrice}
                onChange={(e) => update('ticketPrice', parseFloat(e.target.value) || 0)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Seats Available *</label>
              <input
                required
                type="number"
                min={0}
                value={form.seatsAvailable}
                onChange={(e) => update('seatsAvailable', parseInt(e.target.value) || 0)}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'Saving...' : event ? 'Update Event' : 'Create Event'}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary px-6">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
