/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EventItem, SearchFilters, UserProfile } from './types/api';
import { apiClient, ApiClientError } from './lib/apiClient';
import { Header, type ActiveView } from './components/Header';
import { HeroSection } from './components/HeroSection';
import {
  SearchFilterBar,
  type CatalogViewMode,
  type SortOption,
} from './components/SearchFilterBar';
import { EventCard } from './components/EventCard';
import { BookingModal } from './components/BookingModal';
import { MyBookingsView } from './components/MyBookingsView';
import { AdminDeskView } from './components/AdminDeskView';
import { AuthModal, type AuthMode } from './components/AuthModal';
import { ComparisonModal, ComparisonTray } from './components/ComparisonTrayModal';

const WATCHLIST_STORAGE_KEY = 'meridian_watchlist_ids';

const INITIAL_FILTERS: SearchFilters = {
  q: '',
  venue: '',
  category: 'all',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

function filtersAreEmpty(filters: SearchFilters): boolean {
  return (
    filters.q.trim() === '' &&
    filters.venue.trim() === '' &&
    filters.category === 'all' &&
    filters.startDate === '' &&
    filters.endDate === '' &&
    filters.minPrice.trim() === '' &&
    filters.maxPrice.trim() === ''
  );
}

function loadSavedWatchlist(): number[] {
  try {
    const raw = window.localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is number => Number.isInteger(id))
      : [];
  } catch {
    return [];
  }
}

export default function App() {
  // Hold JWT token strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [hasAdmin, setHasAdmin] = useState<boolean>(true);

  const [activeView, setActiveView] = useState<ActiveView>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [allUpcomingEvents, setAllUpcomingEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<SearchFilters>(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState<SortOption>('soonest');
  const [viewMode, setViewMode] = useState<CatalogViewMode>('grid');
  const [availableOnly, setAvailableOnly] = useState<boolean>(false);
  const [savedOnly, setSavedOnly] = useState<boolean>(false);
  const [savedEventIds, setSavedEventIds] = useState<number[]>(loadSavedWatchlist);
  const [compareEventIds, setCompareEventIds] = useState<number[]>([]);
  const [showCompareModal, setShowCompareModal] = useState<boolean>(false);
  const [loadingEvents, setLoadingEvents] = useState<boolean>(true);
  const [eventsError, setEventsError] = useState<string | null>(null);

  // Modals / Drawer
  const [authModalMode, setAuthModalMode] = useState<AuthMode | null>(null);
  const [selectedEventForBooking, setSelectedEventForBooking] = useState<EventItem | null>(null);
  const [pendingBookingEvent, setPendingBookingEvent] = useState<EventItem | null>(null);

  const catalogSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(savedEventIds));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [savedEventIds]);

  const refreshAdminStatus = useCallback(async () => {
    try {
      const status = await apiClient.getAdminStatus();
      setHasAdmin(status.hasAdmin);
    } catch {
      // Non-blocking status check
    }
  }, []);

  const fetchEvents = useCallback(
    async (activeToken: string | null, currentFilters: SearchFilters) => {
      setLoadingEvents(true);
      setEventsError(null);
      try {
        const empty = filtersAreEmpty(currentFilters);
        const data = activeToken
          ? empty
            ? await apiClient.listEvents(activeToken, false)
            : await apiClient.searchEvents(activeToken, currentFilters, false)
          : await apiClient.listPublicEvents(empty ? undefined : currentFilters);

        setEvents(data.events);
        if (empty) {
          setAllUpcomingEvents(data.events);
        }
      } catch (err) {
        setEventsError(
          err instanceof ApiClientError ? err.message : 'Unable to load upcoming events.'
        );
      } finally {
        setLoadingEvents(false);
      }
    },
    []
  );

  useEffect(() => {
    refreshAdminStatus();
  }, [refreshAdminStatus]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchEvents(token, filters);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [token, filters, fetchEvents]);

  const handleAuthSuccess = (newToken: string, newUser: UserProfile) => {
    setToken(newToken);
    setUser(newUser);
    setAuthModalMode(null);
    refreshAdminStatus();

    if (pendingBookingEvent) {
      setSelectedEventForBooking(pendingBookingEvent);
      setPendingBookingEvent(null);
    }
  };

  const handleSignOut = () => {
    setToken(null);
    setUser(null);
    setActiveView('events');
    setSelectedEventForBooking(null);
    setPendingBookingEvent(null);
  };

  const handleInspectEvent = (event: EventItem) => {
    setSelectedEventForBooking(event);
  };

  const handleBookClick = (event: EventItem) => {
    if (!token || !user) {
      setPendingBookingEvent(event);
      setAuthModalMode('login');
      return;
    }
    setSelectedEventForBooking(event);
  };

  const handleDrawerRequireAuth = (event: EventItem) => {
    setSelectedEventForBooking(null);
    setPendingBookingEvent(event);
    setAuthModalMode('login');
  };

  const handleBookedSuccess = (updatedEvent: EventItem) => {
    setEvents((prev) => prev.map((ev) => (ev.id === updatedEvent.id ? updatedEvent : ev)));
    setAllUpcomingEvents((prev) =>
      prev.map((ev) => (ev.id === updatedEvent.id ? updatedEvent : ev))
    );
  };

  const toggleSaveEvent = (eventId: number) => {
    setSavedEventIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId]
    );
  };

  const toggleCompareEvent = (eventId: number) => {
    setCompareEventIds((prev) => {
      if (prev.includes(eventId)) {
        return prev.filter((id) => id !== eventId);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, eventId];
    });
  };

  const displayedEvents = useMemo(() => {
    const savedSet = new Set(savedEventIds);
    const filtered = events.filter((ev) => {
      if (availableOnly && ev.seatsAvailable <= 0) return false;
      if (savedOnly && !savedSet.has(ev.id)) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price-asc') return a.ticketPrice - b.ticketPrice;
      if (sortBy === 'price-desc') return b.ticketPrice - a.ticketPrice;
      if (sortBy === 'seats-desc') return b.seatsAvailable - a.seatsAvailable;
      return new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime();
    });
  }, [events, availableOnly, savedOnly, savedEventIds, sortBy]);

  const compareEvents = useMemo(() => {
    const pool = allUpcomingEvents.length > 0 ? allUpcomingEvents : events;
    const byId = new Map(pool.map((ev) => [ev.id, ev]));
    return compareEventIds
      .map((id) => byId.get(id))
      .filter((ev): ev is EventItem => Boolean(ev));
  }, [compareEventIds, allUpcomingEvents, events]);

  const featuredEvents = useMemo(() => {
    return allUpcomingEvents.length > 0 ? allUpcomingEvents : events;
  }, [allUpcomingEvents, events]);

  const totalSeatsAvailable = useMemo(() => {
    return allUpcomingEvents.reduce((sum, ev) => sum + ev.seatsAvailable, 0);
  }, [allUpcomingEvents]);

  const uniqueVenueCount = useMemo(() => {
    return new Set(allUpcomingEvents.map((ev) => ev.venue)).size;
  }, [allUpcomingEvents]);

  const activeSavedCount = useMemo(() => {
    const pool = allUpcomingEvents.length > 0 ? allUpcomingEvents : events;
    const activeIds = new Set(pool.map((ev) => ev.id));
    return savedEventIds.filter((id) => activeIds.has(id)).length;
  }, [savedEventIds, allUpcomingEvents, events]);

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      <Header
        activeView={activeView}
        onNavigate={(view) => setActiveView(view)}
        user={user}
        onOpenAuth={() => setAuthModalMode('login')}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {activeView === 'events' && (
          <>
            <HeroSection
              featuredEvents={featuredEvents}
              totalUpcomingCount={allUpcomingEvents.length}
              totalSeatsAvailable={totalSeatsAvailable}
              uniqueVenueCount={uniqueVenueCount}
              user={user}
              hasAdmin={hasAdmin}
              onExploreClick={() =>
                catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
              }
              onInspectFeatured={handleInspectEvent}
              onBookFeatured={handleBookClick}
              onOpenAdminSetup={() => setAuthModalMode('setup-admin')}
            />

            <section
              ref={catalogSectionRef}
              aria-labelledby="program-catalog-heading"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 lg:py-12"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-blue-600 font-semibold">
                    Recommended Shows
                  </p>
                  <h2
                    id="program-catalog-heading"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-slate-950 mt-1 text-balance"
                  >
                    Upcoming Events &amp; Experiences
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md sm:text-right">
                  Select any poster to inspect live hall sightlines or pin up to three shows side by
                  side.
                </p>
              </div>

              <SearchFilterBar
                filters={filters}
                onChange={setFilters}
                onReset={() => {
                  setFilters(INITIAL_FILTERS);
                  setAvailableOnly(false);
                  setSavedOnly(false);
                }}
                resultCount={displayedEvents.length}
                sortBy={sortBy}
                onSortChange={setSortBy}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                availableOnly={availableOnly}
                onAvailableOnlyChange={setAvailableOnly}
                savedOnly={savedOnly}
                onSavedOnlyChange={setSavedOnly}
                savedCount={activeSavedCount}
              />

              {eventsError && (
                <div
                  role="alert"
                  className="mt-6 p-4 bg-red-50/90 border border-red-200 rounded-xl text-sm text-red-700"
                >
                  {eventsError}
                </div>
              )}

              {loadingEvents ? (
                <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="rounded-xl bg-white border border-slate-200 overflow-hidden animate-pulse"
                    >
                      <div className="aspect-[4/3] bg-slate-200" />
                      <div className="p-4 space-y-2.5">
                        <div className="h-3 w-24 bg-slate-200 rounded" />
                        <div className="h-5 w-full bg-slate-200 rounded" />
                        <div className="h-3 w-36 bg-slate-200 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : displayedEvents.length === 0 ? (
                <div className="mt-8 glass-panel rounded-xl p-12 text-center">
                  <h3 className="font-display text-xl font-semibold text-slate-900">
                    No matching upcoming events
                  </h3>
                  <p className="text-sm text-slate-600 mt-2">
                    Try adjusting your category, venue, date range, watchlist, availability, or
                    price filter criteria.
                  </p>
                  {(!filtersAreEmpty(filters) || availableOnly || savedOnly) && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilters(INITIAL_FILTERS);
                        setAvailableOnly(false);
                        setSavedOnly(false);
                      }}
                      className="mt-5 px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-100 cursor-pointer"
                    >
                      Reset Search Filters
                    </button>
                  )}
                </div>
              ) : viewMode === 'schedule' ? (
                <div className="mt-7 space-y-4">
                  {displayedEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onBook={handleBookClick}
                      onInspect={handleInspectEvent}
                      variant="schedule"
                      isSaved={savedEventIds.includes(event.id)}
                      onToggleSave={toggleSaveEvent}
                      isComparing={compareEventIds.includes(event.id)}
                      onToggleCompare={toggleCompareEvent}
                      compareLimitReached={compareEventIds.length >= 3}
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
                  {displayedEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onBook={handleBookClick}
                      onInspect={handleInspectEvent}
                      variant="grid"
                      isSaved={savedEventIds.includes(event.id)}
                      onToggleSave={toggleSaveEvent}
                      isComparing={compareEventIds.includes(event.id)}
                      onToggleCompare={toggleCompareEvent}
                      compareLimitReached={compareEventIds.length >= 3}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Box Office Venue & Ticketing Assurance */}
            <section
              aria-labelledby="box-office-assurance-heading"
              className="border-t border-slate-200/90 bg-white/85 backdrop-blur-sm"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
                <div className="max-w-2xl">
                  <p className="text-xs uppercase tracking-[0.16em] text-blue-600 font-semibold">
                    Box Office Guarantee
                  </p>
                  <h2
                    id="box-office-assurance-heading"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-slate-950 mt-1 text-balance"
                  >
                    Direct venue seating, instant passes, and clear terms.
                  </h2>
                </div>

                <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
                  <div className="group relative pt-5 border-t border-slate-200 transition-transform duration-200 hover:-translate-y-0.5">
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-0 right-0 h-[2px] bg-blue-600 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"
                    />
                    <p className="font-mono text-xs text-blue-600 font-semibold">01.</p>
                    <h3 className="font-display text-lg font-semibold text-slate-950 mt-1.5">
                      Interactive Seat Placement
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Auto-assigns best center seats or lets you click any open middle or aisle
                      seat with a live stage sightline preview before booking.
                    </p>
                  </div>

                  <div className="group relative pt-5 border-t border-slate-200 transition-transform duration-200 hover:-translate-y-0.5">
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-0 right-0 h-[2px] bg-blue-600 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"
                    />
                    <p className="font-mono text-xs text-blue-600 font-semibold">02.</p>
                    <h3 className="font-display text-lg font-semibold text-slate-950 mt-1.5">
                      Verified Primary Inventory
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Every ticket transaction locks remaining hall capacity atomically and issues a
                      printable digital pass with fixed price snapshots.
                    </p>
                  </div>

                  <div className="group relative pt-5 border-t border-slate-200 transition-transform duration-200 hover:-translate-y-0.5">
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-0 right-0 h-[2px] bg-blue-600 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300"
                    />
                    <p className="font-mono text-xs text-blue-600 font-semibold">03.</p>
                    <h3 className="font-display text-lg font-semibold text-slate-950 mt-1.5">
                      Pre-Curtain Flexibility
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Manage all confirmed passes inside My Bookings and cancel up until curtain
                      time to immediately return seats to the box office.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeView === 'bookings' && token && (
          <MyBookingsView
            token={token}
            onBackToEvents={() => setActiveView('events')}
            onBookingCancelled={() => fetchEvents(token, filters)}
          />
        )}

        {activeView === 'admin' && token && user?.role === 'admin' && (
          <AdminDeskView
            token={token}
            onCatalogChanged={() => fetchEvents(token, filters)}
          />
        )}
      </main>

      <footer className="bg-[#070B14] text-slate-400 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5">
            <p className="font-display text-lg font-bold tracking-tight text-white">
              Meridian Box Office
            </p>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-sm leading-relaxed">
              Primary venue ticketing for philharmonic concerts, engineering conferences, chamber
              theatre, and floodlit championship fixtures.
            </p>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Browse Categories
            </p>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              {(
                [
                  ['all', 'All Shows'],
                  ['concert', 'Concerts'],
                  ['conference', 'Conferences'],
                  ['sports', 'Sports'],
                  ['theatre', 'Theatre'],
                ] as const
              ).map(([categoryValue, label]) => (
                <button
                  key={categoryValue}
                  type="button"
                  onClick={() => {
                    setActiveView('events');
                    setFilters((prev) => ({ ...prev, category: categoryValue }));
                    window.setTimeout(() => {
                      catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                    }, 50);
                  }}
                  className="text-left hover:text-white transition-colors cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Patron Services
            </p>
            <div className="mt-3 flex flex-col items-start gap-2 text-xs">
              <button
                type="button"
                onClick={() => setActiveView('events')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Program Catalog
              </button>
              <button
                type="button"
                onClick={() => (user ? setActiveView('bookings') : setAuthModalMode('login'))}
                className="hover:text-white transition-colors cursor-pointer"
              >
                My Bookings
              </button>
              {!hasAdmin && !user && (
                <button
                  type="button"
                  onClick={() => setAuthModalMode('setup-admin')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Admin Setup
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
            <p>Meridian Box Office · 2026 Season</p>
            <p>Atomic seat reservations · Instant digital ticket passes</p>
          </div>
        </div>
      </footer>

      {activeView === 'events' && (
        <ComparisonTray
          events={compareEvents}
          onRemove={(id) => setCompareEventIds((prev) => prev.filter((item) => item !== id))}
          onClear={() => setCompareEventIds([])}
          onOpenCompare={() => setShowCompareModal(true)}
        />
      )}

      {showCompareModal && compareEvents.length >= 2 && (
        <ComparisonModal
          events={compareEvents}
          onClose={() => setShowCompareModal(false)}
          onRemove={(id) => {
            setCompareEventIds((prev) => prev.filter((item) => item !== id));
            if (compareEvents.length <= 2) {
              setShowCompareModal(false);
            }
          }}
          onInspect={handleInspectEvent}
          onBook={handleBookClick}
        />
      )}

      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          hasAdmin={hasAdmin}
          onClose={() => {
            setAuthModalMode(null);
            setPendingBookingEvent(null);
          }}
          onSuccess={handleAuthSuccess}
        />
      )}

      {selectedEventForBooking && (
        <BookingModal
          event={selectedEventForBooking}
          token={token}
          user={user}
          isSaved={savedEventIds.includes(selectedEventForBooking.id)}
          onToggleSave={toggleSaveEvent}
          onClose={() => setSelectedEventForBooking(null)}
          onRequireAuth={handleDrawerRequireAuth}
          onBooked={handleBookedSuccess}
          onViewBookings={() => setActiveView('bookings')}
        />
      )}
    </div>
  );
}
