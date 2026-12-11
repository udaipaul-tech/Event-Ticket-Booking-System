import prisma from '../utils/prisma';

/**
 * Books tickets for an event on behalf of a user.
 *
 * Business rules enforced:
 *   - tickets must be a whole number >= 1.
 *   - tickets must not exceed seatsAvailable.
 *   - The event must not be in the past.
 *   - Booking is atomic: seats decrement and booking record are saved in one transaction.
 */
export async function bookTickets(userId: number, eventId: number, tickets: number) {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new Error('Tickets must be a whole number of at least 1');
  }

  // Use a transaction so seat decrement and booking creation are atomic
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });

    if (!event) {
      throw new Error('Event not found');
    }

    if (new Date(event.dateTime) <= new Date()) {
      throw new Error('Cannot book tickets for a past event');
    }

    if (tickets > event.seatsAvailable) {
      throw new Error(
        `Only ${event.seatsAvailable} seat(s) available; requested ${tickets}`
      );
    }

    // Decrement available seats
    await tx.event.update({
      where: { id: eventId },
      data: { seatsAvailable: event.seatsAvailable - tickets },
    });

    // Create the booking record with locked-in price
    return tx.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice: event.ticketPrice * tickets,
        status: 'confirmed',
      },
      include: { event: true },
    });
  });
}

/**
 * Returns all confirmed and cancelled bookings for the given user.
 */
export async function getUserBookings(userId: number) {
  return prisma.booking.findMany({
    where: { userId },
    include: {
      event: {
        select: {
          id: true,
          name: true,
          venue: true,
          category: true,
          dateTime: true,
          ticketPrice: true,
          eventCode: true,
        },
      },
    },
    orderBy: { bookedAt: 'desc' },
  });
}

/**
 * Cancels a booking.
 *
 * Business rules enforced:
 *   - Only the user who made the booking can cancel it.
 *   - Cancellation is only allowed before the event starts.
 *   - A booking cannot be cancelled twice.
 *   - On cancellation, seats are returned to the event.
 */
export async function cancelBooking(bookingId: number, userId: number) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      throw new Error('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new Error('You can only cancel your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new Error('Booking is already cancelled');
    }

    if (new Date(booking.event.dateTime) <= new Date()) {
      throw new Error('Cannot cancel a booking after the event has started');
    }

    // Return seats to the event
    await tx.event.update({
      where: { id: booking.eventId },
      data: { seatsAvailable: booking.event.seatsAvailable + booking.tickets },
    });

    // Mark booking as cancelled
    return tx.booking.update({
      where: { id: bookingId },
      data: { status: 'cancelled' },
      include: { event: true },
    });
  });
}
