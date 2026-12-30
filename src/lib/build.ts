// Helpers exclusivos del build estático (getStaticPaths y páginas SSG).
// Si la API falla, el error se propaga y el build termina fallando para que
// Cloudflare Pages conserve el despliegue anterior.
import { getEvent, listCities, listEventPages, listEvents } from './api';
import type { ArtistRef, CitySummary, EventDetail, EventSummary } from './types';

export interface ArtistBuildData {
  artist: ArtistRef;
  events: EventSummary[];
}

export interface BuildCatalog {
  events: EventDetail[];
  artists: ArtistBuildData[];
  cities: CitySummary[];
}

const DETAIL_BATCH_SIZE = 8;

export interface CityFirstPage {
  city: CitySummary;
  events: EventSummary[];
  total: number;
}

// Caché compartida entre rutas (páginas y sitemap) dentro del mismo proceso de
// build; se libera si la carga falla para permitir reintentos.
const globalCache = globalThis as typeof globalThis & {
  __latamwhereBuildCatalog?: Promise<BuildCatalog>;
};

async function fetchBuildCatalog(): Promise<BuildCatalog> {
  const [pages, cities] = await Promise.all([listEventPages(), listCities()]);

  const details: EventDetail[] = [];
  for (let i = 0; i < pages.length; i += DETAIL_BATCH_SIZE) {
    const batch = pages.slice(i, i + DETAIL_BATCH_SIZE);
    const batchDetails = await Promise.all(batch.map((page) => getEvent(page.slug)));
    details.push(...batchDetails);
  }

  const now = Date.now();
  const artistMap = new Map<string, ArtistBuildData>();
  for (const event of details) {
    const artist = event.artist;
    let entry = artistMap.get(artist.slug);
    if (!entry) {
      entry = { artist, events: [] };
      artistMap.set(artist.slug, entry);
    }
    // Las páginas de artista muestran solo fechas vigentes, futuras y no canceladas.
    const startsAt = new Date(event.event_date).getTime();
    if (
      event.status !== 'PAST' &&
      event.status !== 'CANCELLED' &&
      Number.isFinite(startsAt) &&
      startsAt >= now
    ) {
      entry.events.push(event);
    }
  }

  const artists = [...artistMap.values()]
    .map((entry) => ({
      ...entry,
      events: entry.events.sort(
        (a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime(),
      ),
    }))
    .sort((a, b) => a.artist.name.localeCompare(b.artist.name, 'es'));

  return { events: details, artists, cities };
}

// Catálogo compartido por las rutas dinámicas del build: fichas de evento,
// artistas derivados de esas fichas y ciudades activas.
export function loadBuildCatalog(): Promise<BuildCatalog> {
  if (!globalCache.__latamwhereBuildCatalog) {
    globalCache.__latamwhereBuildCatalog = fetchBuildCatalog().catch((error) => {
      globalCache.__latamwhereBuildCatalog = undefined;
      throw error;
    });
  }
  return globalCache.__latamwhereBuildCatalog;
}

export async function loadCityFirstPages(limit: number): Promise<CityFirstPage[]> {
  const { cities } = await loadBuildCatalog();
  const pages: CityFirstPage[] = [];
  for (let i = 0; i < cities.length; i += DETAIL_BATCH_SIZE) {
    const batch = cities.slice(i, i + DETAIL_BATCH_SIZE);
    const responses = await Promise.all(
      batch.map((city) => listEvents({ city: city.slug, limit, offset: 0 })),
    );
    batch.forEach((city, index) => {
      pages.push({
        city,
        events: responses[index].data,
        total: responses[index].meta.total,
      });
    });
  }
  return pages;
}
