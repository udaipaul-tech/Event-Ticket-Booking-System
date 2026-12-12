import prisma from '../utils/prisma';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchQuery {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  priceMin?: number;
  priceMax?: number;
}

const VALID_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

/**
 * Creates a new event.
 * Business rules enforced:
 *   - eventCode must be unique.
 *   - category must be one of the valid values.
 *   - seatsAvailable must be >= 0.
 *   - ticketPrice must be >= 0.
 */
export async function createEvent(input: CreateEventInput) {
  const { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable } = input;

  if (!eventCode || !name || !venue || !category || !dateTime) {
    throw new Error('All fields are required: eventCode, name, venue, category, dateTime');
  }

  if (!VALID_CATEGORIES.includes(category)) {
    throw new Error(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`);
  }

  if (typeof ticketPrice !== 'number' || ticketPrice < 0) {
    throw new Error('Ticket price must be a non-negative number');
  }

  if (typeof seatsAvailable !== 'number' || !Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
    throw new Error('Seats available must be a non-negative integer');
  }

  const existing = await prisma.event.findUnique({ where: { eventCode } });
  if (existing) {
    throw new Error(`Event code '${eventCode}' is already in use`);
  }

  return prisma.event.create({
    data: {
      eventCode,
      name,
      venue,
      category,
      dateTime: new Date(dateTime),
      ticketPrice,
      seatsAvailable,
    },
  });
}

/**
 * Returns events sorted by date ascending.
 * @param all - if true, returns ALL events including past ones (for admin use)
 */
export async function getAllEvents(all = false) {
  return prisma.event.findMany({
    where: all ? undefined : { dateTime: { gte: new Date() } },
    orderBy: { dateTime: 'asc' },
  });
}

/**
 * Returns a single event by ID.
 */
export async function getEventById(id: number) {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    throw new Error('Event not found');
  }
  return event;
}

/**
 * Searches events by optional filters: name, venue, category, date range, price range.
 */
export async function searchEvents(query: EventSearchQuery) {
  const { name, venue, category, dateFrom, dateTo, priceMin, priceMax } = query;

  return prisma.event.findMany({
    where: {
      ...(name && { name: { contains: name } }),
      ...(venue && { venue: { contains: venue } }),
      ...(category && { category }),
      ...(dateFrom || dateTo
        ? {
            dateTime: {
              ...(dateFrom && { gte: new Date(dateFrom) }),
              ...(dateTo && { lte: new Date(dateTo) }),
            },
          }
        : {}),
      ...(priceMin !== undefined || priceMax !== undefined
        ? {
            ticketPrice: {
              ...(priceMin !== undefined && { gte: priceMin }),
              ...(priceMax !== undefined && { lte: priceMax }),
            },
          }
        : {}),
    },
    orderBy: { dateTime: 'asc' },
  });
}

/**
 * Updates an event's details.
 * Business rule: if eventCode is changed, the new code must not already exist.
 */
export async function updateEvent(id: number, input: UpdateEventInput) {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    throw new Error('Event not found');
  }

  if (input.eventCode && input.eventCode !== event.eventCode) {
    const conflict = await prisma.event.findUnique({ where: { eventCode: input.eventCode } });
    if (conflict) {
      throw new Error(`Event code '${input.eventCode}' is already in use`);
    }
  }

  if (input.category && !VALID_CATEGORIES.includes(input.category)) {
    throw new Error(`Category must be one of: ${VALID_CATEGORIES.join(', ')}`);
  }

  return prisma.event.update({
    where: { id },
    data: {
      ...(input.eventCode && { eventCode: input.eventCode }),
      ...(input.name && { name: input.name }),
      ...(input.venue && { venue: input.venue }),
      ...(input.category && { category: input.category }),
      ...(input.dateTime && { dateTime: new Date(input.dateTime) }),
      ...(input.ticketPrice !== undefined && { ticketPrice: input.ticketPrice }),
      ...(input.seatsAvailable !== undefined && { seatsAvailable: input.seatsAvailable }),
    },
  });
}

/**
 * Deletes an event by ID.
 */
export async function deleteEvent(id: number) {
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    throw new Error('Event not found');
  }
  return prisma.event.delete({ where: { id } });
}

/**
 * Adds seats to an existing event (Admin only).
 */
export async function addSeats(id: number, seats: number) {
  if (!Number.isInteger(seats) || seats <= 0) {
    throw new Error('Seats must be a positive integer');
  }

  const event = await prisma.event.findUnique({ where: { id } });
  if (!event) {
    throw new Error('Event not found');
  }

  return prisma.event.update({
    where: { id },
    data: { seatsAvailable: event.seatsAvailable + seats },
  });
}
