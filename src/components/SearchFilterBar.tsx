import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bookmark, LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import type { EventCategory, SearchFilters } from '../types/api';

export type SortOption = 'soonest' | 'price-asc' | 'price-desc' | 'seats-desc';
export type CatalogViewMode = 'grid' | 'schedule';

interface SearchFilterBarProps {
  filters: SearchFilters;
  onChange: (next: SearchFilters) => void;
  onReset: () => void;
  resultCount: number;
  sortBy?: SortOption;
  onSortChange?: (next: SortOption) => void;
  viewMode?: CatalogViewMode;
  onViewModeChange?: (next: CatalogViewMode) => void;
  availableOnly?: boolean;
  onAvailableOnlyChange?: (next: boolean) => void;
  savedOnly?: boolean;
  onSavedOnlyChange?: (next: boolean) => void;
  savedCount?: number;
}

const CATEGORIES: Array<{ value: EventCategory | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'concert', label: 'Concerts' },
  { value: 'conference', label: 'Conferences' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
];

export const SearchFilterBar: React.FC<SearchFilterBarProps> = ({
  filters,
  onChange,
  onReset,
  resultCount,
  sortBy = 'soonest',
  onSortChange,
  viewMode = 'grid',
  onViewModeChange,
  availableOnly = false,
  onAvailableOnlyChange,
  savedOnly = false,
  onSavedOnlyChange,
  savedCount = 0,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const advancedFilterCount = [
    filters.venue.trim() !== '',
    filters.startDate !== '',
    filters.endDate !== '',
    filters.minPrice.trim() !== '',
    filters.maxPrice.trim() !== '',
  ].filter(Boolean).length;

  const hasActiveFilters =
    filters.q.trim() !== '' ||
    filters.category !== 'all' ||
    advancedFilterCount > 0 ||
    availableOnly ||
    savedOnly;

  const updateField = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="glass-panel rounded-xl p-4 sm:p-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Category Segmented Controls */}
        <div
          role="tablist"
          aria-label="Filter events by category"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-950/8 overflow-x-auto scrollbar-none max-w-full"
        >
          {CATEGORIES.map((cat) => {
            const active = filters.category === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => updateField('category', cat.value)}
                className={`relative px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  active
                    ? 'text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="category-active-bg"
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 bg-slate-950 rounded-md"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search Input + Advanced Toggle */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 flex-1 lg:max-w-xl">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => updateField('q', e.target.value)}
              placeholder="Search by event name, venue, or code..."
              aria-label="Search events by name, venue, or event code"
              className="w-full pl-10 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-950 placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:border-blue-600 focus:bg-white"
            />
          </div>

          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border rounded-md transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              showAdvanced || advancedFilterCount > 0
                ? 'bg-slate-950 text-white border-slate-950'
                : 'bg-white text-slate-950 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">
              {advancedFilterCount > 0 ? `Filters (${advancedFilterCount})` : 'Filters'}
            </span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable Multi-Criteria Filter Row */}
      <AnimatePresence initial={false}>
        {showAdvanced && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
          >
            <div>
              <label
                htmlFor="filter-venue"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                Venue
              </label>
              <input
                id="filter-venue"
                type="text"
                value={filters.venue}
                onChange={(e) => updateField('venue', e.target.value)}
                placeholder="e.g. Philharmonic"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-950 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="filter-start-date"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                From Date
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={filters.startDate}
                onChange={(e) => updateField('startDate', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-950 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="filter-end-date"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                To Date
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={filters.endDate}
                onChange={(e) => updateField('endDate', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-950 focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="filter-min-price"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                Min Price ($)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min="0"
                step="1"
                value={filters.minPrice}
                onChange={(e) => updateField('minPrice', e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-950 tabular-nums focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="filter-max-price"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                Max Price ($)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min="0"
                step="1"
                value={filters.maxPrice}
                onChange={(e) => updateField('maxPrice', e.target.value)}
                placeholder="500"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-950 tabular-nums focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Results, Watchlist, Availability, Sort, and View Mode Toolbar */}
      <div className="mt-4 pt-3.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <span className="tabular-nums">
          Showing <strong className="font-semibold text-slate-950">{resultCount}</strong> upcoming{' '}
          {resultCount === 1 ? 'event' : 'events'}
        </span>

        <div className="flex flex-wrap items-center gap-2.5">
          {onSavedOnlyChange && (
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => onSavedOnlyChange(!savedOnly)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  savedOnly
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${savedOnly ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
              <span className="tabular-nums">Saved ({savedCount})</span>
            </button>
          )}

          {onAvailableOnlyChange && (
            <button
              type="button"
              aria-pressed={availableOnly}
              onClick={() => onAvailableOnlyChange(!availableOnly)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                availableOnly
                  ? 'bg-slate-950 text-white border-slate-950'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              Available Seats Only
            </button>
          )}

          {onSortChange && (
            <div className="flex items-center gap-2">
              <label htmlFor="catalog-sort" className="text-xs text-slate-500 whitespace-nowrap">
                Sort
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-950 focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="soonest">Soonest Curtain</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="seats-desc">Most Seats Open</option>
              </select>
            </div>
          )}

          {onViewModeChange && (
            <div
              role="group"
              aria-label="Program layout mode"
              className="flex items-center gap-1 p-0.5 bg-slate-100 border border-slate-950/8 rounded-md"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                aria-label="Grid view"
                onClick={() => onViewModeChange('grid')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'schedule'}
                aria-label="Schedule list view"
                onClick={() => onViewModeChange('schedule')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'schedule'
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Schedule</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
