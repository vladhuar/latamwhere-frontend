# LatamWhere — Frontend (Astro estático para Cloudflare Workers)

Sitio público de **LatamWhere** (`https://animwhere.top`): cartelera de **conciertos en LATAM** con datos reales de la API (eventos, artistas, ciudades, recintos, precios referenciales, setlists y redes oficiales).

- Repo frontend: <https://github.com/vladhuar/latamwhere-frontend>
- Repo backend (API en Northflank): <https://github.com/vladhuar/latamwhere-backend>

- **Astro 5** con `output: 'static'` y **Tailwind CSS 4**. No hay servidor Node ni SSR en producción: Cloudflare sirve `dist/` como sitio estático (Worker con Static Assets mediante `wrangler.jsonc`).
- **SSG con datos reales**: portada, `/ciudades`, `/eventos/{slug}`, `/artistas/{slug}` y la primera página de `/ciudades/{slug}` se generan en el build consultando la API. Si la API falla, el build falla y Pages conserva el despliegue anterior.
- **Hidratado en el navegador**: `/eventos` (filtros país → ciudad y paginación), `/ciudades/{slug}?page>1`, `/buscar?q=`, `/reportar` y `/admin` consultan la API en cliente.
- Paleta `#121b2e`, `#14457f`, `#20bbd8`, `#20dad9`, `#8be9e7`; Figtree + Bricolage Grotesque autoalojadas en `public/fonts/`.
- SEO base en `src/layouts/Layout.astro`: título, descripción, `keywords` con «conciertos en latam» y variantes, Open Graph y canonical con `SITE_URL`.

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

| Variable | Ejemplo local | Producción (Cloudflare) | Descripción |
|---|---|---|---|
| `PUBLIC_API_BASE_URL` | `http://localhost:8080/api/v1` | `https://<api-northflank>/api/v1` | URL pública de la API. Única base para el build y el navegador; se incrusta al compilar. Si falta, el build falla |
| `SITE_URL` | `http://localhost:4321` | `https://animwhere.top` | URL pública del frontend (sin barra final) para `site`, canonical y Open Graph |
| `NODE_VERSION` | — | `22` | Solo build en Cloudflare (Node no se usa en producción) |

`PUBLIC_API_BASE_URL` y `SITE_URL` se incrustan en el build: si cambian, hay que volver a compilar. No existe `API_BASE_URL` ni servidor Astro en ejecución. El cliente HTTP usa timeout de 15 s y mensajes de error genéricos sin URLs locales.

## Despliegue en Cloudflare Workers (Static Assets)

`wrangler.jsonc` define el Worker `latamwhere` con `assets.directory = "./dist"` y `not_found_handling = "404-page"` (usa el `dist/404.html` de Astro). No hay código de Worker: solo archivos estáticos.

1. En **Cloudflare Dashboard → Workers & Pages → Create → Workers → Connect to Git** (o «Import a repository»), elige `vladhuar/latamwhere-frontend`. El flujo nuevo de Cloudflare conecta los repos solo como Workers Builds.
2. Configuración de build:
   - **Root directory:** `/` (raíz del repo)
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Preview command:** desactiva «Enable Preview builds» (o usa `npx wrangler versions upload`)
   - **Build variables:** `PUBLIC_API_BASE_URL`, `SITE_URL`, `NODE_VERSION=22`
3. El Worker queda en `https://latamwhere.<tu-subdominio>.workers.dev` (el subdominio de la cuenta). En el backend (Northflank) configura `CORS_ALLOWED_ORIGINS` con los orígenes públicos reales: `https://animwhere.top,https://www.animwhere.top` y el `https://latamwhere.<tu-subdominio>.workers.dev`.
4. **Builds automáticas**: Workers Builds compila y despliega en cada push a `main` (y sirve para regenerar las fichas cuando la API cambia). No hay un «Deploy Hook» de Pages en este flujo: si más adelante se necesita que la API dispare rebuilds, se puede exponer un workflow de GitHub (`repository_dispatch`) o una Cloudflare Worker con API token; `CLOUDFLARE_DEPLOY_HOOK_URL` en la API queda opcional y vacío mientras tanto.
5. **Dominio propio (`animwhere.top`)**:
   - El dominio ya usa nameservers de Cloudflare (`reese`/`virginia.ns.cloudflare.com`), así que la zona DNS ya está en Cloudflare.
   - Antes del corte, retira el dominio del hosting anterior (proyecto de Pages/Worker/Vercel/Netlify o el repo que lo publique). El sitio anterior sigue respondiendo desde Cloudflare con cabeceras de AniList; hay que localizar qué proyecto/registro lo sirve y eliminarlo o desactivarlo.
   - En el Worker nuevo ve a **Settings → Domains & Routes → Add → Custom domain** y añade `animwhere.top` y `www.animwhere.top`. Cloudflare crea los registros DNS y el certificado TLS (si queda un registro A/AAAA/CNAME antiguo que compita, hay que eliminarlo antes).
   - Elige un solo canónico (recomendado: apex `https://animwhere.top`), pon `SITE_URL` con ese valor y redirige el otro host con 301 mediante una Redirect Rule de Cloudflare (`www.animwhere.top/*` → `https://animwhere.top/$1`) o Bulk Redirects.
   - No hay correo en el dominio: no hace falta conservar MX/SPF/DKIM/DMARC.
6. Tras el corte, comprueba `/`, `/eventos`, una ficha de evento, `/buscar?q=shakira` y `/admin` en `https://animwhere.top`.

Alternativa: si tu cuenta tiene disponible el flujo clásico de **Pages** (Create → Pages → Connect to Git), también funciona sin cambios: build `npm run build`, output `dist`, sin deploy command.

### Notas de operación

- Cloudflare Workers Free: las peticiones a static assets son gratuitas/ilimitadas y no consumen el límite diario de invocaciones del Worker (aquí no hay código Worker); límites de 20.000 archivos y 25 MiB por archivo. El build actual genera ~316 páginas y 647 archivos en `dist/` y tarda ~1–2 minutos.
- Para regenerar el sitio cuando cambian datos en la API no hay Deploy Hook de Pages: por ahora cada push a `main` (o un «Retry build» manual en Workers Builds) reconstruye el sitio. Un evento nuevo aparece en `/eventos` o `/buscar` al instante (lo consulta el navegador), pero su ficha `/eventos/{slug}` puede dar 404 hasta el siguiente rebuild.
- Trade-off aceptado: un evento nuevo aparece en `/eventos` o `/buscar` en cuanto la API lo devuelve, pero su ficha `/eventos/{slug}` puede dar 404 hasta el siguiente rebuild. Una ficha eliminada puede seguir servida como archivo estático hasta el siguiente rebuild.
- Los anuncios (AdSense u otra red) se añadirán en una fase posterior; hoy no hay scripts de terceros ni CMP.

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

## Estructura

```
astro.config.mjs        output static, site desde SITE_URL, Tailwind como plugin de Vite
public/                 favicon, fuentes woff2 autoalojadas
src/
  pages/                inicio, eventos, artistas, ciudades, buscar, reportar, admin, 404
  components/           Header (sidebar + topbar + nav móvil), Footer, EventCard, Shelf, SeatMap,
                        ArtistLinks, StatusBadge, Pagination, EmptyState
  layouts/Layout.astro  layout base, SEO/Open Graph, keywords y fallback de imágenes
  lib/                  tipos de la API, cliente HTTP con timeout, helpers de build (SSG),
                        render HTML escapado para listados en cliente y utilidades de formato/fechas
  styles/global.css     Tailwind CSS v4 (@theme con la paleta) y componentes
```

El panel `/admin` permite crear/editar eventos y precios, eliminar/restaurar (borrado lógico), gestionar artistas (perfil, redes, setlist, enriquecimiento) y revisar reportes. Todos los cambios se guardan en la API y disparan el Deploy Hook cuando corresponde.
