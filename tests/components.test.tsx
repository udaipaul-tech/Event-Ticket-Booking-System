// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import type { EventItem, UserProfile } from '../src/types/api';
import { EventCard } from '../src/components/EventCard';
import { SearchFilterBar } from '../src/components/SearchFilterBar';
import { BookingModal } from '../src/components/BookingModal';
import { MyBookingsView } from '../src/components/MyBookingsView';
import { apiClient, ApiClientError } from '../src/lib/apiClient';
import { AdminDeskView } from '../src/components/AdminDeskView';
import { HeroSection } from '../src/components/HeroSection';
import { ComparisonModal } from '../src/components/ComparisonTrayModal';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function futureIso(days: number): string {
  return new Date(Date.now() + days * 86400000).toISOString();
}

function pastIso(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString();
}

const sampleEvent: EventItem = {
  id: 1,
  eventCode: 'PHIL-2026',
  name: 'Nocturne for Brass & Acoustic Timber',
  venue: 'Meridian Philharmonic Hall',
  category: 'concert',
  dateTime: futureIso(7),
  ticketPrice: 95,
  seatsAvailable: 12,
  description: 'Chamber brass and cello quartet.',
  imageUrl: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const secondEvent: EventItem = {
  ...sampleEvent,
  id: 2,
  eventCode: 'IDSE-2026',
  name: 'International Design & Software Craft Summit',
  venue: 'Brutalist Forum Auditorium',
  category: 'conference',
  dateTime: futureIso(14),
  ticketPrice: 240,
  seatsAvailable: 45,
};

const sampleUser: UserProfile = {
  id: 10,
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  role: 'user',
  createdAt: new Date().toISOString(),
};

describe('Frontend Component Contracts', () => {
  it('renders EventCard with enabled Book button, watchlist/compare toggles, and disables when sold out or started', () => {
    const onBook = vi.fn();
    const onToggleSave = vi.fn();
    const onToggleCompare = vi.fn();
    const { rerender } = render(
      <EventCard
        event={sampleEvent}
        onBook={onBook}
        onToggleSave={onToggleSave}
        onToggleCompare={onToggleCompare}
      />
    );

    const bookBtn = screen.getByRole('button', { name: 'Book' });
    expect(bookBtn).toBeEnabled();
    fireEvent.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(sampleEvent);

    fireEvent.click(
      screen.getByRole('button', { name: `Save ${sampleEvent.name} to watchlist` })
    );
    expect(onToggleSave).toHaveBeenCalledWith(sampleEvent.id);

    fireEvent.click(screen.getByRole('button', { name: 'Compare' }));
    expect(onToggleCompare).toHaveBeenCalledWith(sampleEvent.id);

    rerender(
      <EventCard event={{ ...sampleEvent, seatsAvailable: 0 }} onBook={onBook} />
    );
    expect(screen.getByRole('button', { name: 'Sold Out' })).toBeDisabled();

    rerender(
      <EventCard event={{ ...sampleEvent, dateTime: pastIso(1) }} onBook={onBook} />
    );
    expect(screen.getByRole('button', { name: 'Started' })).toBeDisabled();
  });

  it('cycles spotlighted events interactively in HeroSection', () => {
    const onInspect = vi.fn();
    render(
      <HeroSection
        featuredEvents={[sampleEvent, secondEvent]}
        totalUpcomingCount={2}
        totalSeatsAvailable={57}
        uniqueVenueCount={2}
        user={null}
        hasAdmin={true}
        onExploreClick={vi.fn()}
        onInspectFeatured={onInspect}
        onBookFeatured={vi.fn()}
        onOpenAdminSetup={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: sampleEvent.name })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next featured event' }));
    expect(screen.getByRole('heading', { name: secondEvent.name })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Inspect Seating' }));
    expect(onInspect).toHaveBeenCalledWith(secondEvent);

    fireEvent.click(
      screen.getByRole('button', { name: `Select featured program ${sampleEvent.name}` })
    );
    expect(screen.getByRole('heading', { name: sampleEvent.name })).toBeInTheDocument();
  });

  it('updates category tabs, sort, saved filter, view mode, and reveals advanced search criteria in SearchFilterBar', () => {
    const onChange = vi.fn();
    const onReset = vi.fn();
    const onSortChange = vi.fn();
    const onViewModeChange = vi.fn();
    const onSavedOnlyChange = vi.fn();

    render(
      <SearchFilterBar
        filters={{
          q: '',
          venue: 'Philharmonic',
          category: 'all',
          startDate: '',
          endDate: '',
          minPrice: '',
          maxPrice: '',
        }}
        onChange={onChange}
        onReset={onReset}
        resultCount={4}
        sortBy="soonest"
        onSortChange={onSortChange}
        viewMode="grid"
        onViewModeChange={onViewModeChange}
        savedOnly={false}
        onSavedOnlyChange={onSavedOnlyChange}
        savedCount={2}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Concerts' }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'concert' })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Saved (2)' }));
    expect(onSavedOnlyChange).toHaveBeenCalledWith(true);

    fireEvent.change(screen.getByLabelText('Sort'), { target: { value: 'price-asc' } });
    expect(onSortChange).toHaveBeenCalledWith('price-asc');

    fireEvent.click(screen.getByRole('button', { name: 'Schedule list view' }));
    expect(onViewModeChange).toHaveBeenCalledWith('schedule');

    const filtersBtn = screen.getByRole('button', { name: /Filters \(1\)/i });
    fireEvent.click(filtersBtn);
    expect(screen.getByLabelText('From Date')).toBeInTheDocument();
    expect(screen.getByLabelText('Max Price ($)')).toBeInTheDocument();
  });

  it('allows selecting a single middle seat without changing ticket quantity and updates sightline preview', async () => {
    render(
      <BookingModal
        event={sampleEvent}
        token="jwt-token"
        user={sampleUser}
        onClose={vi.fn()}
        onRequireAuth={vi.fn()}
        onBooked={vi.fn()}
        onViewBookings={vi.fn()}
      />
    );

    // Defaults to 1 ticket auto-assigned to B4
    expect(screen.getAllByText('Seat B4').length).toBeGreaterThan(0);

    // Click single middle seat C4 -> stays 1 ticket ($95.00), swaps placement to Seat C4
    fireEvent.click(screen.getByRole('button', { name: 'Seat C4 Best Available' }));
    expect(screen.getAllByText('Seat C4').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Confirm Booking · \$95\.00/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Auto-Pick Best' })).toBeInTheDocument();

    // Resetting returns to auto-assigned best seat in Best Available (B4)
    fireEvent.click(screen.getByRole('button', { name: 'Auto-Pick Best' }));
    expect(screen.getAllByText('Seat B4').length).toBeGreaterThan(0);
  });

  it('prompts Sign In for guests, allows zone/seat preview, and renders TicketPassCard in BookingModal', async () => {
    const onRequireAuth = vi.fn();
    const onBooked = vi.fn();
    const onClose = vi.fn();
    const onViewBookings = vi.fn();

    const { rerender } = render(
      <BookingModal
        event={sampleEvent}
        token={null}
        user={null}
        onClose={onClose}
        onRequireAuth={onRequireAuth}
        onBooked={onBooked}
        onViewBookings={onViewBookings}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Sign In to Book' }));
    expect(onRequireAuth).toHaveBeenCalledWith(sampleEvent);

    vi.spyOn(apiClient, 'bookTickets').mockResolvedValueOnce({
      booking: {
        id: 42,
        userId: 10,
        eventId: 1,
        tickets: 2,
        totalPrice: 190,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        eventCode: 'PHIL-2026',
        eventName: sampleEvent.name,
        venue: sampleEvent.venue,
        category: sampleEvent.category,
        eventDateTime: sampleEvent.dateTime,
        ticketPriceAtEvent: 95,
        imageUrl: null,
      },
      event: { ...sampleEvent, seatsAvailable: 10 },
    });

    rerender(
      <BookingModal
        event={sampleEvent}
        token="jwt-token"
        user={sampleUser}
        onClose={onClose}
        onRequireAuth={onRequireAuth}
        onBooked={onBooked}
        onViewBookings={onViewBookings}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Orchestra Center' }));
    fireEvent.click(screen.getByRole('button', { name: 'Increase ticket quantity' }));
    const confirmBtn = screen.getByRole('button', { name: /Confirm Booking · \$190\.00/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(screen.getByText('Reservation #42 Confirmed')).toBeInTheDocument();
    });
    expect(screen.getByText('MERIDIAN-42')).toBeInTheDocument();
    expect(screen.getByText('Orchestra Center')).toBeInTheDocument();
    expect(onBooked).toHaveBeenCalled();

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('disables booking submission inside BookingModal when event is sold out', () => {
    render(
      <BookingModal
        event={{ ...sampleEvent, seatsAvailable: 0 }}
        token="jwt-token"
        user={sampleUser}
        onClose={vi.fn()}
        onRequireAuth={vi.fn()}
        onBooked={vi.fn()}
        onViewBookings={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Sold Out' })).toBeDisabled();
  });

  it('renders side-by-side event metrics and actions in ComparisonModal', () => {
    const onInspect = vi.fn();
    render(
      <ComparisonModal
        events={[sampleEvent, secondEvent]}
        onClose={vi.fn()}
        onRemove={vi.fn()}
        onInspect={onInspect}
        onBook={vi.fn()}
      />
    );

    expect(screen.getByText('Event Comparison (2)')).toBeInTheDocument();
    expect(screen.getByText(sampleEvent.venue)).toBeInTheDocument();
    expect(screen.getByText(secondEvent.venue)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Inspect Seating' })[1]);
    expect(onInspect).toHaveBeenCalledWith(secondEvent);
  });

  it('supports viewing inline digital pass and two-step cancellation in MyBookingsView', async () => {
    const onBookingCancelled = vi.fn();
    vi.spyOn(apiClient, 'getMyBookings').mockResolvedValueOnce({
      bookings: [
        {
          id: 7,
          userId: 10,
          eventId: 1,
          tickets: 2,
          totalPrice: 190,
          bookedAt: new Date().toISOString(),
          status: 'confirmed',
          eventCode: 'PHIL-2026',
          eventName: sampleEvent.name,
          venue: sampleEvent.venue,
          category: sampleEvent.category,
          eventDateTime: futureIso(7),
          ticketPriceAtEvent: 95,
          imageUrl: null,
        },
      ],
    });

    const cancelSpy = vi.spyOn(apiClient, 'cancelBooking').mockResolvedValueOnce({
      booking: {
        id: 7,
        userId: 10,
        eventId: 1,
        tickets: 2,
        totalPrice: 190,
        bookedAt: new Date().toISOString(),
        status: 'cancelled',
        eventCode: 'PHIL-2026',
        eventName: sampleEvent.name,
        venue: sampleEvent.venue,
        category: sampleEvent.category,
        eventDateTime: futureIso(7),
        ticketPriceAtEvent: 95,
        imageUrl: null,
      },
      event: { ...sampleEvent, seatsAvailable: 14 },
    });

    render(
      <MyBookingsView
        token="jwt-token"
        onBackToEvents={vi.fn()}
        onBookingCancelled={onBookingCancelled}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(sampleEvent.name)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'View Pass' }));
    expect(screen.getByText('MERIDIAN-7')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel Booking' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Cancel' }));

    await waitFor(() => {
      expect(cancelSpy).toHaveBeenCalledWith('jwt-token', 7);
    });
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(onBookingCancelled).toHaveBeenCalled();
  });

  it('surfaces 409 deletion conflict and allows seat replenishment in AdminDeskView', async () => {
    const onCatalogChanged = vi.fn();
    vi.spyOn(apiClient, 'listEvents')
      .mockResolvedValueOnce({ events: [sampleEvent] })
      .mockResolvedValueOnce({ events: [{ ...sampleEvent, seatsAvailable: 37 }] });

    vi.spyOn(apiClient, 'deleteEvent').mockRejectedValueOnce(
      new ApiClientError('Cannot delete an event with active confirmed bookings.', 409)
    );
    const addSeatsSpy = vi.spyOn(apiClient, 'addSeats').mockResolvedValueOnce({
      event: { ...sampleEvent, seatsAvailable: 37 },
    });

    render(<AdminDeskView token="admin-jwt" onCatalogChanged={onCatalogChanged} />);

    await waitFor(() => {
      expect(screen.getByText(sampleEvent.name)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: `Delete ${sampleEvent.name}` }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(
        screen.getByText('Cannot delete an event with active confirmed bookings.')
      ).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: 'Keep' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Seats' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add Seats' }));

    await waitFor(() => {
      expect(addSeatsSpy).toHaveBeenCalledWith('admin-jwt', 1, 25);
    });
    expect(onCatalogChanged).toHaveBeenCalled();
  });

  it('preserves extended seeded artwork presets and validates event dates in AdminDeskView', async () => {
    const systemsEvent: EventItem = {
      ...sampleEvent,
      id: 6,
      eventCode: 'SYMP-308',
      name: 'Distributed Systems & Reliability Forum',
      category: 'conference',
      imageUrl: '/src/assets/images/event_systems_forum_1797027652163.jpg',
    };

    vi.spyOn(apiClient, 'listEvents').mockResolvedValueOnce({ events: [systemsEvent] });
    const updateSpy = vi.spyOn(apiClient, 'updateEvent');

    render(<AdminDeskView token="admin-jwt" onCatalogChanged={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(systemsEvent.name)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: `Edit ${systemsEvent.name}` }));

    const artworkSelect = screen.getByLabelText('Event Artwork Preset') as HTMLSelectElement;
    expect(artworkSelect.value).toBe('/src/assets/images/event_systems_forum_1797027652163.jpg');

    fireEvent.change(screen.getByLabelText('Date & Time'), { target: { value: '' } });
    fireEvent.submit(screen.getByLabelText('Date & Time').closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/valid date and time/i)).toBeInTheDocument();
    });
    expect(updateSpy).not.toHaveBeenCalled();
  });
});
