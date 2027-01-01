import { countryName, mapsSearchURL } from './format';
import type { EventDetail, VenueRef } from './types';

export interface VenueBuildData {
  venue: VenueRef;
  events: EventDetail[];
}

// Agrupa los eventos del catálogo por recinto. El slug del recinto es único en
// el catálogo público y se usa como identificador de la página /recintos/[slug]/.
export function getVenuesFromEvents(events: EventDetail[]): VenueBuildData[] {
  const map = new Map<string, VenueBuildData>();
  for (const event of events) {
    let entry = map.get(event.venue.slug);
    if (!entry) {
      entry = { venue: event.venue, events: [] };
      map.set(event.venue.slug, entry);
    }
    entry.events.push(event);
  }
  return [...map.values()].sort((a, b) => {
    if (b.events.length !== a.events.length) return b.events.length - a.events.length;
    return a.venue.name.localeCompare(b.venue.name, 'es');
  });
}

export function sortVenuesByDate(events: EventDetail[]): EventDetail[] {
  return [...events].sort(
    (a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime(),
  );
}

export function venueLocationQuery(venue: VenueRef): string {
  return `${venue.name}${venue.address ? `, ${venue.address}` : ''}, ${venue.city.name}, ${countryName(venue.city.country_code)}`;
}

export function venueMapsURL(venue: VenueRef): string {
  return mapsSearchURL(venueLocationQuery(venue));
}

export function venueDirectionsURL(venue: VenueRef): string {
  const destination = venueLocationQuery(venue);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}
