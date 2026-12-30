# LatamWhere — Frontend (Astro estático para Cloudflare Pages)

Sitio público de **LatamWhere** (`https://animwhere.top`): cartelera de **conciertos en LATAM** con datos reales de la API (eventos, artistas, ciudades, recintos, precios referenciales, setlists y redes oficiales).

- Repo frontend: <https://github.com/vladhuar/latamwhere-frontend>
- Repo backend (API en Northflank): <https://github.com/vladhuar/latamwhere-backend>

- **Astro 5** con `output: 'static'` y **Tailwind CSS 4**. No hay servidor Node ni SSR en producción: Cloudflare Pages sirve `dist/`.
- **SSG con datos reales**: portada, `/ciudades`, `/eventos/{slug}`, `/artistas/{slug}` y la primera página de `/ciudades/{slug}` se generan en el build consultando la API. Si la API falla, el build falla y Pages conserva el despliegue anterior.
- **Hidratado en el navegador**: `/eventos` (filtros país → ciudad y paginación), `/ciudades/{slug}?page>1`, `/buscar?q=`, `/reportar` y `/admin` consultan la API en cliente.
- Paleta `#121b2e`, `#14457f`, `#20bbd8`, `#20dad9`, `#8be9e7`; Figtree + Bricolage Grotesque autoalojadas en `public/fonts/`.
- SEO en `src/layouts/Layout.astro` + `src/lib/seo.ts`: título, descripción, `keywords` con «conciertos en latam» y variantes, canonical, Open Graph/Twitter, `robots`, JSON-LD, favicon de marca (monograma **LW**), `robots.txt` y `sitemap.xml` generado en el build (ver [SEO y datos estructurados](#seo-y-datos-estructurados)).

## Desarrollo local

```powershell
Copy-Item .env.example .env
npm install
npm run dev        # http://localhost:4321
```

La API debe estar corriendo (por defecto `http://localhost:8080/api/v1`) con su origen permitido en `CORS_ALLOWED_ORIGINS`.

```powershell
npm run check      # astro check (TypeScript + Astro)
npm run build      # SSG con datos reales; falla si la API no responde
npm run preview    # sirve dist/ en http://localhost:4321
```

## Variables de entorno

| Variable | Ejemplo local | Producción (Cloudflare Pages) | Descripción |
|---|---|---|---|
| `PUBLIC_API_BASE_URL` | `http://localhost:8080/api/v1` | `https://<api-northflank>/api/v1` | URL pública de la API. Única base para el build y el navegador; se incrusta al compilar. Si falta, el build falla |
| `SITE_URL` | `http://localhost:4321` | `https://animwhere.top` | URL pública del frontend (sin barra final) para `site`, canonical y Open Graph |
| `NODE_VERSION` | — | `22` | Solo build en Pages (Node no se usa en producción) |

`PUBLIC_API_BASE_URL` y `SITE_URL` se incrustan en el build: si cambian, hay que volver a compilar. No existe `API_BASE_URL` ni servidor Astro en ejecución. El cliente HTTP usa timeout de 15 s y mensajes de error genéricos sin URLs locales.

Variables opcionales (todas se incrustan en el build; si se añaden o cambian en Cloudflare Pages hay que relanzar el build):

| Variable | Ejemplo | Uso |
|---|---|---|
| `PUBLIC_GOOGLE_SITE_VERIFICATION` | `abc123…` | Meta `google-site-verification` de Search Console (alternativa al TXT DNS) |
| `PUBLIC_BING_SITE_VERIFICATION` | `ABC123…` | Meta `msvalidate.01` de Bing Webmaster Tools |
| `PUBLIC_ADSENSE_CLIENT` | `ca-pub-1234567890123456` | Activa AdSense (meta `google-adsense-account`, loader tras consentimiento y `ads.txt`). Vacío = sin anuncios ni scripts |
| `PUBLIC_ADSENSE_SLOT` | `1234567890` | ID de la unidad de anuncio responsive por defecto para `<AdSlot />` |

## SEO y datos estructurados

- **Metadatos** (`src/layouts/Layout.astro`): título, descripción, keywords, canonical y `og:url` con `SITE_URL`; `robots` = `index, follow, max-image-preview:large` en páginas públicas y `noindex, nofollow` en `/admin`, `/buscar`, `/reportar` y 404 (el 404 no declara canónica). Open Graph (`og:image` 1200×630 por defecto `/og-image.png`; en fichas de evento y artistas se usa la foto del artista si existe) y Twitter Card `summary_large_image`.
- **JSON-LD** (`src/lib/seo.ts`):
  - Portada: `Organization` + `WebSite` (con `SearchAction` a `/buscar/?q=`) y correo `soporte@animwhere.top`.
  - Ficha de evento (`/eventos/{slug}`): `MusicEvent` (fecha, recinto, artista, oferta si hay ticketera) + `BreadcrumbList`.
  - Artista (`/artistas/{slug}`): `MusicGroup` (género, imagen, biografía, `sameAs` con sus redes) + `BreadcrumbList`.
  - Ciudades (`/ciudades`, `/ciudades/{slug}`): `CollectionPage` + `ItemList` + `BreadcrumbList`.
  - `/eventos`: `BreadcrumbList`.
- **`/sitemap.xml`** (`src/pages/sitemap.xml.ts`): se genera en el build con el catálogo real (portada, `/eventos/`, `/ciudades/`, fichas de evento, artistas y ciudades; ~312 URLs con `lastmod`). Excluye `/admin`, `/buscar`, `/reportar` y 404.
- **`/robots.txt`** (`public/robots.txt`): permite el sitio público, bloquea `/admin`, `/buscar` y `/reportar` y declara `Sitemap: https://animwhere.top/sitemap.xml`.
- **Cabeceras** (`public/_headers`, sintaxis de Cloudflare Pages): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS y caché larga para `/_astro/*` (inmutable), `/fonts/*`, `/og-image.png` y `/favicon.ico`.
- **Favicon e iconos**: monograma **LW** (cuadrado redondeado con degradado cian→aqua→mint y trazo `#121b2e`) en `favicon.svg`, `favicon.ico` (16/32/48), `favicon-16x16.png`, `favicon-32x32.png`, `favicon-48x48.png`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `site.webmanifest` y `og-image.png`. El mismo monograma se usa en el logo del header y del footer.
- **Regenerar recursos de marca**: `node scripts/generate-brand-assets.mjs` (utilidad local, no forma parte del build; requiere `sharp`, `playwright-core` del helper del backend y Chrome/Chromium local o `CHROME_PATH`).

## Páginas legales, consentimiento y publicidad

- **Páginas legales** (SSG con `src/components/LegalPage.astro`, enlazadas en el footer y en el sitemap):
  - `/sobre/` — qué es LatamWhere, qué ofrece y cómo se curan los datos.
  - `/privacidad/` — responsable, datos tratados (reportes, correos, datos técnicos, almacenamiento local), finalidades, conservación, encargados (Cloudflare, Northflank, Neon, GitHub y Google Maps) y derechos.
  - `/cookies/` — almacenamiento local técnico, cookies de infraestructura de Cloudflare, analítica sin cookies (Cloudflare Web Analytics), mapa de Google Maps solo tras consentimiento, ausencia actual de publicidad y botón **Cambiar preferencias de cookies**.
  - `/aviso-legal/` — titularidad, exactitud de la información, propiedad intelectual, enlaces y legislación aplicable.
  - `/terminos/` — condiciones de uso, reportes de la comunidad, publicidad, responsabilidad y cambios.
  - Titular: **LatamWhere Conciertos** · Contacto: **soporte@animwhere.top** · Última actualización: 30 de diciembre de 2026. Si cambian titular, país o correo, edita las páginas y la fecha.
- **Consentimiento de cookies** (`src/components/CookieConsent.astro`, presente en todas las páginas): aviso inferior con **Aceptar** y **Rechazar** con la misma prominencia; guarda la decisión en `localStorage` (`latamwhere_cookie_consent`) y emite el evento `latamwhere:consent`. El enlace «Cambiar preferencias de cookies» de `/cookies/` borra la decisión y vuelve a mostrar el aviso. Sin JavaScript no se carga ningún script opcional.
- **Mapa de Google Maps condicionado al consentimiento** (`src/pages/eventos/[slug].astro`): el iframe de Google Maps no está en el HTML inicial; solo se inyecta si `latamwhere_cookie_consent === 'accepted'` (o al pulsar **Ver mapa**). Si se rechaza, queda un marcador con el enlace externo «Abrir en Google Maps». Al cambiar la preferencia se añade o retira el iframe.
- **Analítica de Cloudflare**: Cloudflare inyecta en el borde su beacon de **Cloudflare Web Analytics** (sin cookies ni almacenamiento local, `static.cloudflareinsights.com/beacon.min.js`). No forma parte del código del repo; si se desactiva en el panel de Cloudflare, desaparece. Está divulgada en `/privacidad/` y `/cookies/`.
- **AdSense preparado pero inactivo**: sin `PUBLIC_ADSENSE_CLIENT`/`PUBLIC_ADSENSE_SLOT` válidos, `<AdSlot />` no renderiza nada y el loader de AdSense no se incluye en el HTML; hoy no hay anuncios ni scripts de AdSense. Con ambas variables:
  - El loader (`pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=…`) solo se inyecta si `latamwhere_cookie_consent === 'accepted'` (o al aceptar en la misma página).
  - `src/components/AdSlot.astro` pinta un bloque etiquetado «Publicidad» con `<ins class="adsbygoogle">` responsive en: portada (tras el hero), `/eventos/` (tras los filtros), ficha de evento (tras sectores y precios), artistas, `/ciudades/` y fichas de ciudad (al final). Nunca en `/admin`, `/buscar`, `/reportar` ni 404.
  - `/ads.txt` (`src/pages/ads.txt.ts`) publica `google.com, pub-…, DIRECT, f08c47fec0942fa0` cuando hay client ID; si no, queda vacío.
  - Para activarlo cuando AdSense apruebe la cuenta: define `PUBLIC_ADSENSE_CLIENT` y `PUBLIC_ADSENSE_SLOT` en Cloudflare Pages, relanza el build, comprueba `/ads.txt` y, si recibes tráfico de la UE/Reino Unido/Suiza, activa un CMP certificado por Google («Privacidad y mensajes»); el banner propio se mantiene.
- **Verificación de buscadores**: opcionalmente define `PUBLIC_GOOGLE_SITE_VERIFICATION` / `PUBLIC_BING_SITE_VERIFICATION` en Pages (metas en el `<head>`), o verifica el dominio por DNS TXT como se indica abajo.

### Indexación en Google (Search Console)

1. Añade la propiedad de **dominio** `animwhere.top` en [Google Search Console](https://search.google.com/search-console) y verifícala con un registro TXT en Cloudflare DNS (la zona ya está en Cloudflare).
2. Envía `https://animwhere.top/sitemap.xml` en **Sitemaps**.
3. El dominio ya estuvo indexado con otra plataforma (AniList). Google irá sustituyendo las URL antiguas a medida que rastree el sitio nuevo:
   - Usa **Inspección de URL → Solicitar indexación** en la portada, `/eventos/`, `/ciudades/` y algunas fichas representativas para acelerar el rastreo.
   - Las URL antiguas que devuelvan 404 salen del índice solas en las siguientes pasadas; no hace falta hacer nada más.
   - La herramienta **Cambio de dirección** solo aplica si el contenido migrara desde otro dominio con redirecciones 301; aquí no aplica porque el dominio es el mismo.
4. Opcional: **Bing Webmaster Tools** (puede importar la propiedad desde Search Console). **Cloudflare Web Analytics** ya está activo (el beacon se inyecta desde Cloudflare, sin cookies).
5. Cuando exista una cuenta de AdSense aprobada, añade `PUBLIC_ADSENSE_CLIENT` y `PUBLIC_ADSENSE_SLOT` en Cloudflare Pages y relanza el build (ver [Páginas legales, consentimiento y publicidad](#páginas-legales-consentimiento-y-publicidad)); hoy no hay anuncios ni scripts de AdSense.

## Despliegue en Cloudflare Pages

1. Crea el proyecto Pages conectado al repositorio GitHub de este frontend.
2. Configuración de build:
   - **Framework preset:** Astro (o None)
   - **Root directory:** `/` (raíz del repo)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Variables:** `PUBLIC_API_BASE_URL`, `SITE_URL`, `NODE_VERSION=22`
3. En el backend (Northflank) configura `CORS_ALLOWED_ORIGINS` con:
   `https://animwhere.top,https://www.animwhere.top,https://latamwhere.pages.dev`
4. Crea un **Deploy Hook** en Pages y define `CLOUDFLARE_DEPLOY_HOOK_URL` en la API, el worker y `cmd/artist-links` para regenerar las fichas cuando cambian datos públicos.
5. **Dominio propio (`animwhere.top`)**:
   - El dominio ya usa nameservers de Cloudflare (`reese`/`virginia.ns.cloudflare.com`), así que la zona DNS ya está en Cloudflare.
   - El hosting anterior (AniList) ya no sirve `animwhere.top`; el dominio apunta al proyecto de Pages `latamwhere`.
   - En el proyecto Pages están configurados los dominios personalizados `animwhere.top` y `www.animwhere.top`; Cloudflare crea los registros DNS y el certificado TLS.
   - Canónico: apex `https://animwhere.top` (`SITE_URL`). Una Redirect Rule 301 de Cloudflare (`www.animwhere.top/*` → `https://animwhere.top/$1`, query string conservada) y **Always Use HTTPS** redirigen `www` y las peticiones HTTP al canónico; verificado en producción.
   - Si existían registros A/AAAA/CNAME antiguos para `animwhere.top` o `www` que no pertenezcan a Pages, elimínalos para que no compitan con el nuevo proyecto.
   - El correo del dominio usa **Cloudflare Email Routing** (`soporte@animwhere.top`): no borres los registros MX/TXT que gestiona Email Routing al limpiar DNS antiguos.
6. Tras el corte, comprueba `/`, `/eventos/`, una ficha de evento, `/buscar/?q=shakira`, `/cookies/` y `/admin/` en `https://animwhere.top`. Todos los enlaces internos usan barra final para coincidir con la URL canónica y evitar redirecciones 308 de Pages.

### Notas de operación

- Límites de Cloudflare Pages Free: peticiones estáticas gratis e ilimitadas, 500 builds/mes, 1 build concurrente, timeout de 20 min, 20.000 archivos y 25 MiB por archivo. El build actual genera ~321 páginas (219 eventos, 25 artistas, 65 ciudades, páginas base e informativas/legales) y tarda ~1–2 minutos.
- Trade-off aceptado: un evento nuevo aparece en `/eventos` o `/buscar` en cuanto la API lo devuelve, pero su ficha `/eventos/{slug}` puede dar 404 hasta el siguiente rebuild. Una ficha eliminada puede seguir servida como archivo estático hasta el siguiente rebuild.
- Las páginas legales, el banner de consentimiento y el mapa de Google Maps condicionado al consentimiento ya están publicados; la infraestructura de AdSense (`AdSlot`, loader condicionado al consentimiento y `ads.txt`) está lista pero inactiva hasta configurar las variables `PUBLIC_ADSENSE_*`. Los únicos recursos de terceros que pueden cargarse son el beacon sin cookies de Cloudflare Web Analytics (siempre) y el iframe de Google Maps en fichas de evento (solo tras aceptar).
- Tras cada rebuild que añada o quite fichas, el `sitemap.xml` se regenera solo; para forzar a Google a releerlo puedes reenviarlo en Search Console.

## Rutas

| Ruta | Render | Descripción |
|---|---|---|
| `/` | SSG | Portada con hero, chips de países/ciudades, estantes de conciertos y artistas y grillas |
| `/eventos?country=&city=&page=` | Cliente | Shell estático; filtros país → ciudad y paginación contra la API |
| `/eventos/{slug}` | SSG | Ficha del evento: fecha, sectores/precios, mapa de sectores, ubicación del recinto, setlist, panel de artista, JSON-LD y enlaces para reportar. Pasados = «Finalizado»; cancelados con aviso; sin CTA de compra. Solo fichas públicas (no eliminadas y dentro de `EVENT_FINALIZED_DAYS`); el resto 404 |
| `/ciudades` | SSG | Ciudades con conciertos próximos agrupadas por país |
| `/ciudades/{slug}` | SSG + cliente | Primera página estática; `?page>1` se resuelve en el navegador |
| `/buscar?q=` | Cliente | Resultados de búsqueda difusa por artista, ciudad o país (mínimo 2 caracteres, hasta 20 resultados) |
| `/artistas/{slug}` | SSG | Página por artista único del catálogo: próximos conciertos, género, biografía y redes oficiales |
| `/reportar?report_type=&event_id=` | Cliente | Formulario ciudadano de reportes |
| `/admin` | Cliente | Panel de administración (no indexado, sin enlace en la navegación pública). Token en `localStorage` (`latamwhere_admin_token`) y cabecera `X-Admin-Token` |
| `/sobre/` | SSG | Información sobre LatamWhere y cómo se curan los datos |
| `/privacidad/` | SSG | Política de privacidad |
| `/cookies/` | SSG | Política de cookies y botón para cambiar preferencias |
| `/aviso-legal/` | SSG | Aviso legal |
| `/terminos/` | SSG | Términos y condiciones |
| `/sitemap.xml` | Build | Sitemap estático con todas las páginas públicas indexables y `lastmod` |
| `/robots.txt` | Estático | Reglas de rastreo y referencia al sitemap |
| `/ads.txt` | Build | Línea de AdSense cuando `PUBLIC_ADSENSE_CLIENT` está configurado; vacío si no |

## Estructura

```
astro.config.mjs        output static, site desde SITE_URL, Tailwind como plugin de Vite
public/                 favicons/iconos, og-image.png, site.webmanifest, robots.txt, _headers,
                        fuentes woff2 autoalojadas
scripts/                generate-brand-assets.mjs (utilidad local para regenerar iconos y OG)
src/
  pages/                inicio, eventos, artistas, ciudades, buscar, reportar, admin, 404,
                        sobre, privacidad, cookies, aviso-legal, terminos,
                        sitemap.xml.ts, ads.txt.ts
  components/           Header (sidebar + topbar + nav móvil), Footer, EventCard, Shelf, SeatMap,
                        ArtistLinks, StatusBadge, Pagination, EmptyState, LegalPage,
                        CookieConsent, AdSlot
  layouts/Layout.astro  layout base: metas, Open Graph/Twitter, canonical, JSON-LD, favicons
  lib/                  api (cliente HTTP), build (catálogo SSG), seo (schema.org y URLs),
                        format, render, types
  styles/global.css     Tailwind CSS v4 (@theme con la paleta) y componentes
```

El panel `/admin` permite crear/editar eventos y precios, eliminar/restaurar (borrado lógico), gestionar artistas (perfil, redes, setlist, enriquecimiento) y revisar reportes. Todos los cambios se guardan en la API y disparan el Deploy Hook cuando corresponde.
