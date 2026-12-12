import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type { EventCategory, EventItem } from '../types/api';
import { apiClient, ApiClientError } from '../lib/apiClient';
import {
  formatCategory,
  formatCurrency,
  formatDateTimeFull,
  toLocalDateTimeInputValue,
} from '../lib/formatters';

interface AdminDeskViewProps {
  token: string;
  onCatalogChanged: () => void;
}

const ARTWORK_PRESETS = [
  { label: 'Editorial Monogram (No Photo)', value: '' },
  {
    label: 'Philharmonic Concert Hall',
    value: '/src/assets/images/hero_concert_hall_1797021987864.jpg',
  },
  {
    label: 'Chamber Jazz Ensemble',
    value: '/src/assets/images/event_jazz_symphony_1797021987577.jpg',
  },
  {
    label: 'Design & Tech Summit Auditorium',
    value: '/src/assets/images/event_tech_conference_1797021988382.jpg',
  },
  {
    label: 'Floodlight Tennis Stadium',
    value: '/src/assets/images/event_championship_tennis_1797021987634.jpg',
  },
  {
    label: 'Avant-Garde Theatre Stage',
    value: '/src/assets/images/event_avant_theatre_1797021988926.jpg',
  },
  {
    label: 'Civic Science Lecture Hall',
    value: '/src/assets/images/event_systems_forum_1797027652163.jpg',
  },
  {
    label: 'Candlelight Stone Cloister',
    value: '/src/assets/images/event_chamber_strings_1797027654832.jpg',
  },
  {
    label: 'Hardwood Arena Finals',
    value: '/src/assets/images/event_basketball_finals_1797027655322.jpg',
  },
];

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
  description: string;
  imageUrl: string;
}

const EMPTY_FORM: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '75',
  seatsAvailable: '100',
  description: '',
  imageUrl: '/src/assets/images/hero_concert_hall_1797021987864.jpg',
};

export const AdminDeskView: React.FC<AdminDeskViewProps> = ({
  token,
  onCatalogChanged,
}) => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create / Edit Modal State
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [form, setForm] = useState<EventFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Add Seats Modal State
  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState<string>('25');
  const [seatError, setSeatError] = useState<string | null>(null);
  const [addingSeats, setAddingSeats] = useState(false);

  // Inline Delete Confirmation State
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const loadAdminEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.listEvents(token, true);
      setEvents(data.events);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Failed to load events catalog.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminEvents();
  }, [token]);

  const openCreateModal = () => {
    setEditingEvent(null);
    const defaultDate = new Date(Date.now() + 7 * 86400000);
    defaultDate.setHours(19, 30, 0, 0);
    setForm({
      ...EMPTY_FORM,
      dateTime: toLocalDateTimeInputValue(defaultDate.toISOString()),
    });
    setFormError(null);
    setShowFormModal(true);
  };

  const openEditModal = (ev: EventItem) => {
    setEditingEvent(ev);
    setForm({
      eventCode: ev.eventCode,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      dateTime: toLocalDateTimeInputValue(ev.dateTime),
      ticketPrice: String(ev.ticketPrice),
      seatsAvailable: String(ev.seatsAvailable),
      description: ev.description,
      imageUrl: ev.imageUrl ?? '',
    });
    setFormError(null);
    setShowFormModal(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedDate = form.dateTime ? new Date(form.dateTime) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      setFormError('Please provide a valid date and time for the event.');
      return;
    }

    setSaving(true);

    try {
      const isoDate = parsedDate.toISOString();
      const payload = {
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        dateTime: isoDate,
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim() ? form.imageUrl.trim() : null,
      };

      if (editingEvent) {
        await apiClient.updateEvent(token, editingEvent.id, payload);
        setFeedback(`Updated event "${payload.name}" (${payload.eventCode}).`);
      } else {
        await apiClient.createEvent(token, payload);
        setFeedback(`Published new event "${payload.name}" (${payload.eventCode}).`);
      }

      setShowFormModal(false);
      await loadAdminEvents();
      onCatalogChanged();
    } catch (err) {
      setFormError(
        err instanceof ApiClientError ? err.message : 'Unable to save event.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (id: number) => {
    setError(null);
    setFeedback(null);
    try {
      await apiClient.deleteEvent(token, id);
      setConfirmDeleteId(null);
      setFeedback('Event removed from catalog.');
      await loadAdminEvents();
      onCatalogChanged();
    } catch (err) {
      setConfirmDeleteId(null);
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to delete event.'
      );
    }
  };

  const handleAddSeatsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seatTarget) return;
    setSeatError(null);
    const parsedSeats = Number(seatsToAdd);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      setSeatError('Seats to add must be a whole number of at least 1.');
      return;
    }

    setAddingSeats(true);
    try {
      const res = await apiClient.addSeats(token, seatTarget.id, parsedSeats);
      setFeedback(
        `Added ${parsedSeats} seats to ${res.event.eventCode}. New capacity: ${res.event.seatsAvailable}.`
      );
      setSeatTarget(null);
      await loadAdminEvents();
      onCatalogChanged();
    } catch (err) {
      setSeatError(
        err instanceof ApiClientError ? err.message : 'Unable to add seats.'
      );
    } finally {
      setAddingSeats(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <p className="text-xs uppercase tracking-wider text-zinc-500">
            Administrator Controls
          </p>
          <h1 className="font-display text-3xl font-bold text-zinc-950 mt-1">
            Box Office Admin Desk
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Create events, enforce unique event codes, update schedules, and release additional
            seating inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Event</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-800"
        >
          {feedback}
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

      <div className="mt-6 glass-panel rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-100/80 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Event &amp; Venue</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Date &amp; Time</th>
                <th className="py-3.5 px-4 text-right">Price</th>
                <th className="py-3.5 px-4 text-right">Seats</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-zinc-500">
                    Loading program catalog...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-zinc-500">
                    No events in catalog. Click &ldquo;Add Event&rdquo; to publish your first event.
                  </td>
                </tr>
              ) : (
                events.map((ev) => {
                  const isPast = new Date(ev.dateTime).getTime() <= Date.now();
                  return (
                    <tr key={ev.id} className="hover:bg-zinc-50 transition-colors">
                      <td className="py-4 px-4 font-mono text-xs font-semibold text-zinc-950 whitespace-nowrap">
                        {ev.eventCode}
                      </td>
                      <td className="py-4 px-4">
                        <p className="font-semibold text-zinc-950">{ev.name}</p>
                        <p className="text-xs text-zinc-500 mt-0.5">{ev.venue}</p>
                      </td>
                      <td className="py-4 px-4 text-zinc-600 whitespace-nowrap">
                        {formatCategory(ev.category)}
                      </td>
                      <td className="py-4 px-4 text-xs tabular-nums whitespace-nowrap">
                        <span className={isPast ? 'text-red-700' : 'text-zinc-950'}>
                          {formatDateTimeFull(ev.dateTime)}
                        </span>
                        {isPast && (
                          <span className="block text-[11px] text-red-700">Past event</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right font-mono tabular-nums text-zinc-950 whitespace-nowrap">
                        {formatCurrency(ev.ticketPrice)}
                      </td>
                      <td className="py-4 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={
                            ev.seatsAvailable === 0
                              ? 'text-red-700 font-semibold'
                              : 'text-zinc-950'
                          }
                        >
                          {ev.seatsAvailable}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSeatTarget(ev);
                              setSeatsToAdd('25');
                              setSeatError(null);
                            }}
                            className="px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-white border border-zinc-300 rounded-md hover:bg-blue-50 cursor-pointer"
                          >
                            + Seats
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(ev)}
                            aria-label={`Edit ${ev.name}`}
                            className="p-1.5 text-zinc-500 hover:text-zinc-950 border border-zinc-300 rounded-md hover:bg-zinc-100 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteId === ev.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteEvent(ev.id)}
                                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1.5 text-xs font-medium text-zinc-950 border border-zinc-300 rounded-md hover:bg-zinc-100 cursor-pointer"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ev.id)}
                              aria-label={`Delete ${ev.name}`}
                              className="p-1.5 text-red-700 hover:bg-red-50 border border-red-200 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Event Modal */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-event-modal-title"
        >
          <div className="glass-panel-strong rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2
                id="admin-event-modal-title"
                className="font-display text-xl font-semibold text-zinc-950"
              >
                {editingEvent ? `Edit ${editingEvent.eventCode}` : 'Publish New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                aria-label="Close event form"
                className="p-2 text-zinc-500 hover:text-zinc-950 rounded-md hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ev-code" className="block text-xs font-medium text-zinc-600 mb-1">
                    Unique Event Code
                  </label>
                  <input
                    id="ev-code"
                    type="text"
                    required
                    value={form.eventCode}
                    onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                    placeholder="e.g. SYMP-2026"
                    className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ev-category"
                    className="block text-xs font-medium text-zinc-600 mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="ev-category"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as EventCategory })
                    }
                    className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ev-name" className="block text-xs font-medium text-zinc-600 mb-1">
                  Event Title
                </label>
                <input
                  id="ev-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Autumn Chamber Symphony"
                  className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ev-venue" className="block text-xs font-medium text-zinc-600 mb-1">
                    Venue
                  </label>
                  <input
                    id="ev-venue"
                    type="text"
                    required
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    placeholder="e.g. Meridian Philharmonic Hall"
                    className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="ev-date" className="block text-xs font-medium text-zinc-600 mb-1">
                    Date &amp; Time
                  </label>
                  <input
                    id="ev-date"
                    type="datetime-local"
                    required
                    value={form.dateTime}
                    onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ev-price" className="block text-xs font-medium text-zinc-600 mb-1">
                    Ticket Price (USD)
                  </label>
                  <input
                    id="ev-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.ticketPrice}
                    onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="ev-seats" className="block text-xs font-medium text-zinc-600 mb-1">
                    Seats Available
                  </label>
                  <input
                    id="ev-seats"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.seatsAvailable}
                    onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ev-artwork" className="block text-xs font-medium text-zinc-600 mb-1">
                  Event Artwork Preset
                </label>
                <select
                  id="ev-artwork"
                  value={
                    ARTWORK_PRESETS.some((p) => p.value === form.imageUrl)
                      ? form.imageUrl
                      : 'custom'
                  }
                  onChange={(e) => {
                    if (e.target.value !== 'custom') {
                      setForm({ ...form, imageUrl: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
                >
                  {ARTWORK_PRESETS.map((preset) => (
                    <option key={preset.label} value={preset.value}>
                      {preset.label}
                    </option>
                  ))}
                  {!ARTWORK_PRESETS.some((p) => p.value === form.imageUrl) && (
                    <option value="custom">Custom Artwork Path ({form.imageUrl})</option>
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="ev-desc" className="block text-xs font-medium text-zinc-600 mb-1">
                  Program Notes
                </label>
                <textarea
                  id="ev-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Brief editorial summary of the program..."
                  className="w-full px-3 py-2 text-sm bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md"
                >
                  {formError}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2 text-sm font-medium text-zinc-950 bg-white border border-zinc-300 rounded-md hover:bg-zinc-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-seats-modal-title"
        >
          <div className="glass-panel-strong rounded-xl max-w-md w-full shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2
                id="add-seats-modal-title"
                className="font-display text-lg font-semibold text-zinc-950"
              >
                Release Additional Seats
              </h2>
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                aria-label="Close add seats dialog"
                className="p-2 text-zinc-500 hover:text-zinc-950 rounded-md hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSeatsSubmit} className="p-6 space-y-4">
              <div>
                <p className="text-sm font-semibold text-zinc-950">{seatTarget.name}</p>
                <p className="text-xs text-zinc-600 mt-0.5 tabular-nums">
                  {seatTarget.eventCode} · Current seats available: {seatTarget.seatsAvailable}
                </p>
              </div>

              <div>
                <label htmlFor="seats-to-add" className="block text-xs font-medium text-zinc-600 mb-1">
                  Number of Seats to Add
                </label>
                <input
                  id="seats-to-add"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-zinc-50 border border-zinc-300 rounded-md focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              {seatError && (
                <p
                  role="alert"
                  className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md"
                >
                  {seatError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSeatTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-zinc-950 bg-white border border-zinc-300 rounded-md hover:bg-zinc-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSeats}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {addingSeats ? 'Adding...' : 'Add Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
