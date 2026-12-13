import { BookingRepository } from '../repositories/bookingRepository.js';
import { AppError, type BookingRecord, type BookingWithEvent, type EventRecord } from '../types/domain.js';

export class BookingService {
  constructor(private readonly bookingRepository: BookingRepository) {}

  getUserBookings(userId: number): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async bookTickets(params: {
    userId: number;
    eventId: number;
    tickets: unknown;
  }): Promise<{ booking: BookingRecord; event: EventRecord }> {
    if (typeof params.tickets !== 'number' || !Number.isInteger(params.tickets) || params.tickets < 1) {
      throw new AppError('Number of tickets must be a whole number of at least 1.', 400);
    }

    return this.bookingRepository.bookTicketsAtomic({
      userId: params.userId,
      eventId: params.eventId,
      tickets: params.tickets,
      nowIso: new Date().toISOString(),
    });
  }

  cancelBooking(params: {
    bookingId: number;
    userId: number;
  }): Promise<{ booking: BookingRecord; event: EventRecord }> {
    return this.bookingRepository.cancelBookingAtomic({
      bookingId: params.bookingId,
      userId: params.userId,
      nowIso: new Date().toISOString(),
    });
  }
}
