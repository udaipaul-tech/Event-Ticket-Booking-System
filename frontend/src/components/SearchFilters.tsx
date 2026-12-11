import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { SearchFilters as Filters } from '../types';

interface Props {
  onSearch: (filters: Filters) => void;
  loading?: boolean;
}

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export function SearchFilters({ onSearch, loading }: Props) {
  const [filters, setFilters] = useState<Filters>({});
  const [expanded, setExpanded] = useState(false);

  const update = (key: keyof Filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(filters);
  };

  const handleClear = () => {
    setFilters({});
    onSearch({});
  };

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <form onSubmit={handleSearch} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      {/* Main search row */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search events by name..."
            value={filters.name ?? ''}
            onChange={(e) => update('name', e.target.value)}
            className="input-field pl-10"
          />
        </div>
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className={`btn-secondary flex items-center gap-2 ${expanded ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : ''}`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">Filters</span>
          {hasFilters && (
            <span className="bg-indigo-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
              {Object.values(filters).filter(Boolean).length}
            </span>
          )}
        </button>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>

      {/* Expanded filters */}
      {expanded && (
        <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              value={filters.category ?? ''}
              onChange={(e) => update('category', e.target.value)}
              className="input-field"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="capitalize">
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Venue */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Venue</label>
            <input
              type="text"
              placeholder="Search by venue..."
              value={filters.venue ?? ''}
              onChange={(e) => update('venue', e.target.value)}
              className="input-field"
            />
          </div>

          {/* Price range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price Range</label>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min $"
                value={filters.priceMin ?? ''}
                onChange={(e) => update('priceMin', e.target.value)}
                className="input-field"
                min={0}
              />
              <input
                type="number"
                placeholder="Max $"
                value={filters.priceMax ?? ''}
                onChange={(e) => update('priceMax', e.target.value)}
                className="input-field"
                min={0}
              />
            </div>
          </div>

          {/* Date range */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
            <input
              type="datetime-local"
              value={filters.dateFrom ?? ''}
              onChange={(e) => update('dateFrom', e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
            <input
              type="datetime-local"
              value={filters.dateTo ?? ''}
              onChange={(e) => update('dateTo', e.target.value)}
              className="input-field"
            />
          </div>

          {/* Clear */}
          {hasFilters && (
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleClear}
                className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700 font-medium"
              >
                <X className="h-4 w-4" />
                Clear all filters
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
