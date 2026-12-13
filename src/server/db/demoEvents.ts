import type { EventCategory } from '../types/domain.js';

export interface DemoEvent {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  description: string;
  imageUrl: string;
}

function futureIsoDate(daysFromNow: number, hourUtc: number, now: Date): string {
  const target = new Date(now.getTime() + daysFromNow * 24 * 60 * 60 * 1000);
  target.setUTCHours(hourUtc, 0, 0, 0);
  return target.toISOString();
}

export function getDemoEvents(now = new Date()): DemoEvent[] {
  const future = (days: number, hour: number) => futureIsoDate(days, hour, now);
  return [
    {
      eventCode: 'PHIL-2026',
      name: 'Nocturne for Brass & Acoustic Timber',
      venue: 'Meridian Philharmonic Hall, Wing A',
      category: 'concert',
      dateTime: future(7, 19),
      ticketPrice: 95,
      seatsAvailable: 140,
      description:
        'An evening chamber symphony pairing contemporary brass arrangements with acoustic cello quartets in our flagship cedar concert hall.',
      imageUrl: '/src/assets/images/hero_concert_hall_1797021987864.jpg',
    },
    {
      eventCode: 'JAZZ-104',
      name: 'Midnight Quintet: Blue Note Sessions',
      venue: 'Vault Cabaret Stage, Downtown',
      category: 'concert',
      dateTime: future(11, 21),
      ticketPrice: 68,
      seatsAvailable: 64,
      description:
        'Intimate acoustic quartet featuring tenor saxophone, upright bass, and grand piano performing original compositions and post-bop classics.',
      imageUrl: '/src/assets/images/event_jazz_symphony_1797021987577.jpg',
    },
    {
      eventCode: 'IDSE-2026',
      name: 'International Design & Software Craft Summit',
      venue: 'Brutalist Forum Auditorium',
      category: 'conference',
      dateTime: future(16, 15),
      ticketPrice: 240,
      seatsAvailable: 220,
      description:
        'Two-day architectural systems, distributed engineering, and product typography symposium led by principal engineers and design directors.',
      imageUrl: '/src/assets/images/event_tech_conference_1797021988382.jpg',
    },
    {
      eventCode: 'OPEN-902',
      name: 'Meridian Floodlight Tennis Invitational',
      venue: 'Emerald Centre Court Stadium',
      category: 'sports',
      dateTime: future(22, 20),
      ticketPrice: 135,
      seatsAvailable: 310,
      description:
        'Quarterfinal and championship night session under floodlights featuring top-ranked singles contenders in a three-set exhibition.',
      imageUrl: '/src/assets/images/event_championship_tennis_1797021987634.jpg',
    },
    {
      eventCode: 'THTR-411',
      name: 'The Glass Architecture — Act I & II',
      venue: 'Blackbox Pavilion Stage',
      category: 'theatre',
      dateTime: future(29, 19),
      ticketPrice: 82,
      seatsAvailable: 48,
      description:
        'Contemporary three-act dramatic production exploring memory, brutalist form, and chiaroscuro stagecraft with live percussive score.',
      imageUrl: '/src/assets/images/event_avant_theatre_1797021988926.jpg',
    },
    {
      eventCode: 'SYMP-308',
      name: 'Distributed Systems & Reliability Forum',
      venue: 'Civic Science Lecture Hall',
      category: 'conference',
      dateTime: future(36, 14),
      ticketPrice: 175,
      seatsAvailable: 18,
      description:
        'Focused single-track engineering workshop covering deterministic testing, consensus protocols, and zero-downtime database migrations.',
      imageUrl: '/src/assets/images/event_systems_forum_1797027652163.jpg',
    },
    {
      eventCode: 'CHAM-512',
      name: 'Vivaldi & Glass: Candlelight Strings',
      venue: 'St. Jude Stone Cloister Theatre',
      category: 'theatre',
      dateTime: future(42, 20),
      ticketPrice: 110,
      seatsAvailable: 72,
      description:
        'An intimate evening recital by the Meridian String Quartet illuminated by candlelight inside the historic stone cloister.',
      imageUrl: '/src/assets/images/event_chamber_strings_1797027654832.jpg',
    },
    {
      eventCode: 'HOOP-740',
      name: 'Meridian Arena Invitational Finals',
      venue: 'Northgate Hardwood Arena',
      category: 'sports',
      dateTime: future(48, 19),
      ticketPrice: 148,
      seatsAvailable: 165,
      description:
        'Championship basketball showcase under arena spotlights featuring top regional contenders in a four-quarter title decider.',
      imageUrl: '/src/assets/images/event_basketball_finals_1797027655322.jpg',
    },
  ];
}
