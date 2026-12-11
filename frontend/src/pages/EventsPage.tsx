import { useState, useEffect, useCallback } from 'react';
import { Calendar, Frown } from 'lucide-react';
import { Event, SearchFilters } from '../types';
import { eventsApi } from '../api/events';
import { EventCard } from '../components/EventCard';
import { SearchFilters as SearchFiltersComponent } from '../components/SearchFilters';
import { PageLoader } from '../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

export function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await eventsApi.getAll();
      setEvents(data);
      setHasSearched(false);
    } catch {
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSearch = async (filters: SearchFilters) => {
    const hasFilters = Object.values(filters).some(Boolean);
    if (!hasFilters) {
      fetchAll();
      return;
    }
    setSearching(true);
    setHasSearched(true);
    try {
      const { data } = await eventsApi.search(filters);
      setEvents(data);
    } catch {
      toast.error('Search failed');
    } finally {
      setSearching(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero */}
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold text-gray-900 mb-2">
          Upcoming Events
        </h1>
        <p className="text-lg text-gray-500">
          Discover and book tickets for the best events near you
        </p>
      </div>

      {/* Search */}
      <div className="mb-8">
        <SearchFiltersComponent onSearch={handleSearch} loading={searching} />
      </div>

      {/* Results summary */}
      {hasSearched && (
        <div className="mb-5 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-indigo-600" />
          <p className="text-sm text-gray-600">
            Found <span className="font-semibold text-indigo-600">{events.length}</span>{' '}
            {events.length === 1 ? 'event' : 'events'} matching your search
          </p>
        </div>
      )}

      {/* Events grid */}
      {events.length === 0 ? (
        <div className="text-center py-20">
          <Frown className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No events found</h3>
          <p className="text-gray-400">
            {hasSearched ? 'Try adjusting your search filters.' : 'Check back later for upcoming events.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBooked={fetchAll} />
          ))}
        </div>
      )}
    </div>
  );
}
