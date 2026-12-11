import { format, isPast, parseISO } from 'date-fns';

export function formatDate(dateStr: string): string {
  return format(parseISO(dateStr), 'EEE, MMM d yyyy • h:mm a');
}

export function formatDateShort(dateStr: string): string {
  return format(parseISO(dateStr), 'MMM d, yyyy');
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(price);
}

export function isEventPast(dateStr: string): boolean {
  return isPast(parseISO(dateStr));
}

export function categoryColor(category: string): string {
  const colors: Record<string, string> = {
    concert: 'bg-pink-100 text-pink-700',
    conference: 'bg-blue-100 text-blue-700',
    sports: 'bg-green-100 text-green-700',
    theatre: 'bg-purple-100 text-purple-700',
  };
  return colors[category] ?? 'bg-gray-100 text-gray-700';
}

export function categoryEmoji(category: string): string {
  const emojis: Record<string, string> = {
    concert: '🎵',
    conference: '💼',
    sports: '⚽',
    theatre: '🎭',
  };
  return emojis[category] ?? '🎟️';
}

export function getApiError(error: unknown): string {
  if (
    error &&
    typeof error === 'object' &&
    'response' in error &&
    error.response &&
    typeof error.response === 'object' &&
    'data' in error.response &&
    error.response.data &&
    typeof error.response.data === 'object' &&
    'error' in error.response.data
  ) {
    return String((error.response.data as { error: string }).error);
  }
  return 'Something went wrong. Please try again.';
}
