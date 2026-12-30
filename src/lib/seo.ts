// Helpers de SEO y datos estructurados (schema.org) compartidos por el layout,
// las páginas y el sitemap. Todo se resuelve en el build con el dominio final.

export type JsonLdObject = Record<string, unknown>;

export const SITE_NAME = 'LatamWhere';
export const SITE_ALTERNATE_NAME = 'LatamWhere Conciertos';
export const CONTACT_EMAIL = 'soporte@animwhere.top';
export const DEFAULT_OG_IMAGE = '/og-image.png';
export const DEFAULT_OG_IMAGE_ALT =
  'LatamWhere — Conciertos en LATAM: fechas, recintos y precios de música en vivo en Latinoamérica';

// Origen absoluto del sitio (sin barra final) para URLs canónicas y JSON-LD.
export function siteOrigin(site: URL | undefined, fallback: URL): string {
  return (site ?? fallback).origin.replace(/\/+$/, '');
}

// Convierte una ruta relativa o una URL externa en URL absoluta.
export function absoluteUrl(origin: string, value: string): string {
  try {
    return new URL(value).href;
  } catch {
    return new URL(value, `${origin}/`).href;
  }
}

// URL absoluta de una página con barra final (formato directory de Astro).
export function pageUrl(origin: string, pathname: string): string {
  const withSlash = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return new URL(withSlash, `${origin}/`).href;
}

// Serializa JSON-LD de forma segura para incrustarlo dentro de <script>.
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function organizationLd(origin: string): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: SITE_NAME,
    alternateName: SITE_ALTERNATE_NAME,
    url: `${origin}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${origin}/icon-512.png`,
      width: 512,
      height: 512,
    },
    email: CONTACT_EMAIL,
    description:
      'Cartelera de conciertos en Latinoamérica: fechas, recintos, precios referenciales y datos útiles para planear tu próxima noche de música en vivo.',
  };
}

export function websiteLd(origin: string): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    name: SITE_NAME,
    alternateName: SITE_ALTERNATE_NAME,
    url: `${origin}/`,
    inLanguage: 'es',
    publisher: { '@id': `${origin}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${origin}/buscar/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  // Ruta o URL de la página; se omite en el último elemento si no tiene destino.
  path?: string;
}

export function breadcrumbLd(origin: string, items: BreadcrumbItem[]): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      ...(item.path ? { item: pageUrl(origin, item.path) } : {}),
    })),
  };
}
