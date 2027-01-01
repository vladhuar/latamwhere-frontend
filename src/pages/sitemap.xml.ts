import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { loadBuildCatalog } from '../lib/build';
import { getVenuesFromEvents } from '../lib/venues';
import { siteOrigin } from '../lib/seo';

// Sitemap estático generado en el build con el mismo catálogo real que las
// páginas: portada, cartelera, ciudades, fichas de eventos, artistas y ciudades.
// Quedan fuera /admin, /buscar, /reportar y la página 404 (noindex o sin valor SEO).

const FALLBACK_SITE = 'https://animwhere.top';

interface SitemapEntry {
  path: string;
  lastmod?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toIsoDate(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function latestDate(values: Array<string | undefined>): string | undefined {
  let best: string | undefined;
  let bestTime = -Infinity;
  for (const value of values) {
    const iso = toIsoDate(value);
    if (!iso) continue;
    const time = new Date(iso).getTime();
    if (time > bestTime) {
      bestTime = time;
      best = iso;
    }
  }
  return best;
}

export const GET: APIRoute = async ({ site }) => {
  const origin = siteOrigin(site, new URL(FALLBACK_SITE));
  const { events, artists, cities } = await loadBuildCatalog();
  const guias = await getCollection('guias');
  const venues = getVenuesFromEvents(events);

  const eventLastmod = latestDate(events.map((event) => event.updated_at));

  const artistLastmod = new Map<string, string | undefined>();
  const cityLastmod = new Map<string, string | undefined>();
  const venueLastmod = new Map<string, string | undefined>();
  for (const event of events) {
    const iso = toIsoDate(event.updated_at);
    if (!iso) continue;
    const currentArtist = artistLastmod.get(event.artist.slug);
    if (!currentArtist || iso > currentArtist) artistLastmod.set(event.artist.slug, iso);
    const currentCity = cityLastmod.get(event.venue.city.slug);
    if (!currentCity || iso > currentCity) cityLastmod.set(event.venue.city.slug, iso);
    const currentVenue = venueLastmod.get(event.venue.slug);
    if (!currentVenue || iso > currentVenue) venueLastmod.set(event.venue.slug, iso);
  }

  const guideLastmod = latestDate(
    guias.map((guide) => (guide.data.updatedAt ?? guide.data.publishedAt).toISOString()),
  );

  const entries: SitemapEntry[] = [
    { path: '/', lastmod: eventLastmod },
    { path: '/eventos/', lastmod: eventLastmod },
    { path: '/ciudades/', lastmod: eventLastmod },
    { path: '/recintos/', lastmod: eventLastmod },
    { path: '/guias/', lastmod: guideLastmod },
    // Páginas informativas y legales (contenido estable, sin lastmod de eventos).
    { path: '/sobre/' },
    { path: '/privacidad/' },
    { path: '/cookies/' },
    { path: '/aviso-legal/' },
    { path: '/terminos/' },
  ];

  for (const guide of guias) {
    entries.push({
      path: `/guias/${guide.id}/`,
      lastmod: toIsoDate((guide.data.updatedAt ?? guide.data.publishedAt).toISOString()),
    });
  }
  for (const { venue } of venues) {
    entries.push({ path: `/recintos/${venue.slug}/`, lastmod: venueLastmod.get(venue.slug) });
  }

  for (const event of events) {
    entries.push({ path: `/eventos/${event.slug}/`, lastmod: toIsoDate(event.updated_at) });
  }
  for (const { artist } of artists) {
    entries.push({ path: `/artistas/${artist.slug}/`, lastmod: artistLastmod.get(artist.slug) });
  }
  for (const city of cities) {
    entries.push({ path: `/ciudades/${city.slug}/`, lastmod: cityLastmod.get(city.slug) });
  }

  const urls = entries
    .map((entry) => {
      const loc = new URL(entry.path, `${origin}/`).href;
      const lastmod = entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmod}\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
