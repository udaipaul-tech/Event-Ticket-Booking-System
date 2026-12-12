import { format, isPast, parseISO, formatDistanceToNow, differenceInDays } from 'date-fns';

export function formatDate(dateStr: string): string {
  return format(parseISO(dateStr), 'EEE, MMM d yyyy • h:mm a');
}
export function formatDateShort(dateStr: string): string {
  return format(parseISO(dateStr), 'MMM d, yyyy');
}
export function formatTime(dateStr: string): string {
  return format(parseISO(dateStr), 'h:mm a');
}
export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);
}
export function isEventPast(dateStr: string): boolean {
  return isPast(parseISO(dateStr));
}
export function timeUntilEvent(dateStr: string): string {
  if (isPast(parseISO(dateStr))) return 'Event ended';
  return `In ${formatDistanceToNow(parseISO(dateStr))}`;
}
export function daysUntilEvent(dateStr: string): number {
  return differenceInDays(parseISO(dateStr), new Date());
}
export function isEventSoon(dateStr: string): boolean {
  const days = daysUntilEvent(dateStr);
  return days >= 0 && days <= 7;
}
export function seatsUrgency(seats: number): 'sold-out' | 'critical' | 'low' | 'normal' {
  if (seats === 0) return 'sold-out';
  if (seats <= 10) return 'critical';
  if (seats <= 50) return 'low';
  return 'normal';
}

export function categoryColor(category: string): string {
  const map: Record<string, string> = {
    concert: 'bg-pink-100 text-pink-700 border border-pink-200',
    conference: 'bg-blue-100 text-blue-700 border border-blue-200',
    sports: 'bg-green-100 text-green-700 border border-green-200',
    theatre: 'bg-purple-100 text-purple-700 border border-purple-200',
  };
  return map[category] ?? 'bg-gray-100 text-gray-700 border border-gray-200';
}
export function categoryGradient(category: string): string {
  const map: Record<string, string> = {
    concert: 'cat-concert',
    conference: 'cat-conference',
    sports: 'cat-sports',
    theatre: 'cat-theatre',
  };
  return map[category] ?? 'bg-gradient-to-r from-gray-400 to-gray-600';
}
export function categoryEmoji(category: string): string {
  const map: Record<string, string> = {
    concert: '🎵', conference: '💼', sports: '⚽', theatre: '🎭',
  };
  return map[category] ?? '🎟️';
}
export function categoryBgLight(category: string): string {
  const map: Record<string, string> = {
    concert: 'bg-pink-50',
    conference: 'bg-blue-50',
    sports: 'bg-green-50',
    theatre: 'bg-purple-50',
  };
  return map[category] ?? 'bg-gray-50';
}

export function getApiError(error: unknown): string {
  if (
    error && typeof error === 'object' && 'response' in error &&
    error.response && typeof error.response === 'object' && 'data' in error.response &&
    error.response.data && typeof error.response.data === 'object' && 'error' in error.response.data
  ) {
    return String((error.response.data as { error: string }).error);
  }
  return 'Something went wrong. Please try again.';
}
