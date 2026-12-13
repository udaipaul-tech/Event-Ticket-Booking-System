import {
  EventRepository,
  type EventSearchFilters,
  type UpdateEventData,
} from '../repositories/eventRepository.js';
import { AppError, type EventCategory, type EventRecord } from '../types/domain.js';

const VALID_CATEGORIES: readonly EventCategory[] = ['concert', 'conference', 'sports', 'theatre'];

function isSafeImageUrl(url: string): boolean {
  if (url.startsWith('/src/assets/') || url.startsWith('/assets/')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  async listEvents(includePast = false): Promise<EventRecord[]> {
    if (includePast) {
      return this.eventRepository.listAll();
    }
    return this.eventRepository.listUpcoming(new Date().toISOString());
  }

  async getEventById(id: number): Promise<EventRecord> {
    const event = await this.eventRepository.findById(id);
    if (!event) {
      throw new AppError('Event not found.', 404);
    }
    return event;
  }

  async searchEvents(
    rawQuery: Record<string, unknown>,
    includePast = false
  ): Promise<EventRecord[]> {
    const filters: EventSearchFilters = { includePast };

    if (typeof rawQuery.q === 'string' && rawQuery.q.trim() !== '') {
      filters.q = rawQuery.q.trim();
    }
    if (typeof rawQuery.name === 'string' && rawQuery.name.trim() !== '') {
      filters.name = rawQuery.name.trim();
    }
    if (typeof rawQuery.venue === 'string' && rawQuery.venue.trim() !== '') {
      filters.venue = rawQuery.venue.trim();
    }
    if (typeof rawQuery.category === 'string' && rawQuery.category.trim() !== '' && rawQuery.category !== 'all') {
      const cat = rawQuery.category.trim().toLowerCase() as EventCategory;
      if (!VALID_CATEGORIES.includes(cat)) {
        throw new AppError(`Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}.`, 400);
      }
      filters.category = cat;
    }

    if (typeof rawQuery.startDate === 'string' && rawQuery.startDate.trim() !== '') {
      const parsed = new Date(rawQuery.startDate.trim());
      if (Number.isNaN(parsed.getTime())) {
        throw new AppError('Invalid startDate parameter.', 400);
      }
      filters.startDate = parsed.toISOString();
    }

    if (typeof rawQuery.endDate === 'string' && rawQuery.endDate.trim() !== '') {
      const rawEnd = rawQuery.endDate.trim();
      const parsed = new Date(rawEnd);
      if (Number.isNaN(parsed.getTime())) {
        throw new AppError('Invalid endDate parameter.', 400);
      }
      // If date-only YYYY-MM-DD is provided, include the entire calendar day
      if (/^\d{4}-\d{2}-\d{2}$/.test(rawEnd)) {
        parsed.setUTCHours(23, 59, 59, 999);
      }
      filters.endDate = parsed.toISOString();
    }

    if (rawQuery.minPrice !== undefined && String(rawQuery.minPrice).trim() !== '') {
      const min = Number(rawQuery.minPrice);
      if (!Number.isFinite(min) || min < 0) {
        throw new AppError('minPrice must be a non-negative number.', 400);
      }
      filters.minPrice = min;
    }

    if (rawQuery.maxPrice !== undefined && String(rawQuery.maxPrice).trim() !== '') {
      const max = Number(rawQuery.maxPrice);
      if (!Number.isFinite(max) || max < 0) {
        throw new AppError('maxPrice must be a non-negative number.', 400);
      }
      filters.maxPrice = max;
    }

    return this.eventRepository.search(filters, new Date().toISOString());
  }

  async createEvent(input: Record<string, unknown>): Promise<EventRecord> {
    const eventCode = this.parseRequiredString(input.eventCode, 'Event code');
    const name = this.parseRequiredString(input.name, 'Event name');
    const venue = this.parseRequiredString(input.venue, 'Venue');
    const category = this.parseCategory(input.category);
    const dateTime = this.parseDateTime(input.dateTime);
    const ticketPrice = this.parsePrice(input.ticketPrice);
    const seatsAvailable = this.parseNonNegativeInteger(input.seatsAvailable, 'Seats available');
    const description = typeof input.description === 'string' ? input.description.trim() : '';
    const imageUrl = this.parseOptionalImageUrl(input.imageUrl);

    const existingWithCode = await this.eventRepository.findByEventCode(eventCode);
    if (existingWithCode) {
      throw new AppError(`An event with event code "${eventCode}" already exists.`, 409);
    }

    return this.eventRepository.create({
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
      description,
      imageUrl,
    });
  }

  async updateEvent(id: number, input: Record<string, unknown>): Promise<EventRecord> {
    const existing = await this.getEventById(id);
    const updateData: UpdateEventData = {};

    if (input.eventCode !== undefined) {
      const normalizedCode = this.parseRequiredString(input.eventCode, 'Event code');
      const codeOwner = await this.eventRepository.findByEventCode(normalizedCode);
      if (codeOwner && codeOwner.id !== existing.id) {
        throw new AppError(`An event with event code "${normalizedCode}" already exists.`, 409);
      }
      updateData.eventCode = normalizedCode;
    }

    if (input.name !== undefined) {
      updateData.name = this.parseRequiredString(input.name, 'Event name');
    }

    if (input.venue !== undefined) {
      updateData.venue = this.parseRequiredString(input.venue, 'Venue');
    }

    if (input.category !== undefined) {
      updateData.category = this.parseCategory(input.category);
    }

    if (input.dateTime !== undefined) {
      updateData.dateTime = this.parseDateTime(input.dateTime);
    }

    if (input.ticketPrice !== undefined) {
      updateData.ticketPrice = this.parsePrice(input.ticketPrice);
    }

    if (input.seatsAvailable !== undefined) {
      updateData.seatsAvailable = this.parseNonNegativeInteger(input.seatsAvailable, 'Seats available');
    }

    if (input.description !== undefined) {
      if (typeof input.description !== 'string') {
        throw new AppError('Description must be text.', 400);
      }
      updateData.description = input.description.trim();
    }

    if (input.imageUrl !== undefined) {
      updateData.imageUrl = this.parseOptionalImageUrl(input.imageUrl);
    }

    const updated = await this.eventRepository.update(id, updateData);
    if (!updated) {
      throw new AppError('Event not found.', 404);
    }
    return updated;
  }

  async addSeats(id: number, seatsInput: unknown): Promise<EventRecord> {
    if (typeof seatsInput !== 'number' || !Number.isInteger(seatsInput) || seatsInput < 1) {
      throw new AppError('Seats to add must be a whole number of at least 1.', 400);
    }
    const seats = seatsInput;

    const updated = await this.eventRepository.addSeats(id, seats);
    if (!updated) {
      throw new AppError('Event not found.', 404);
    }
    return updated;
  }

  async deleteEvent(id: number): Promise<void> {
    const outcome = await this.eventRepository.deleteIfNoConfirmedBookings(id);
    if (outcome === 'not_found') {
      throw new AppError('Event not found.', 404);
    }
    if (outcome === 'has_confirmed_bookings') {
      throw new AppError(
        'Cannot delete an event that has active confirmed bookings.',
        409
      );
    }
  }

  private parseRequiredString(value: unknown, label: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new AppError(`${label} is required.`, 400);
    }
    return value.trim();
  }

  private parseCategory(value: unknown): EventCategory {
    if (typeof value !== 'string') {
      throw new AppError(`Category must be one of: ${VALID_CATEGORIES.join(', ')}.`, 400);
    }
    const normalized = value.trim().toLowerCase() as EventCategory;
    if (!VALID_CATEGORIES.includes(normalized)) {
      throw new AppError(`Category must be one of: ${VALID_CATEGORIES.join(', ')}.`, 400);
    }
    return normalized;
  }

  private parseDateTime(value: unknown): string {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new AppError('Event date and time are required.', 400);
    }
    const parsed = new Date(value.trim());
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError('Invalid event date and time format.', 400);
    }
    return parsed.toISOString();
  }

  private parsePrice(value: unknown): number {
    if (
      value === null ||
      value === undefined ||
      typeof value === 'boolean' ||
      (typeof value === 'string' && value.trim() === '')
    ) {
      throw new AppError('Ticket price must be a non-negative number.', 400);
    }
    const num = Number(value);
    if (!Number.isFinite(num) || num < 0) {
      throw new AppError('Ticket price must be a non-negative number.', 400);
    }
    return Number(num.toFixed(2));
  }

  private parseNonNegativeInteger(value: unknown, label: string): number {
    if (
      value === null ||
      value === undefined ||
      typeof value === 'boolean' ||
      (typeof value === 'string' && value.trim() === '')
    ) {
      throw new AppError(`${label} must be a whole number of 0 or more.`, 400);
    }
    const num = Number(value);
    if (!Number.isInteger(num) || num < 0) {
      throw new AppError(`${label} must be a whole number of 0 or more.`, 400);
    }
    return num;
  }

  private parseOptionalImageUrl(value: unknown): string | null {
    if (value === undefined || value === null || value === '') {
      return null;
    }
    if (typeof value !== 'string' || !isSafeImageUrl(value.trim())) {
      throw new AppError('Image URL must be a valid HTTP(S) URL or local asset path.', 400);
    }
    return value.trim();
  }
}
