import {
  buildQuery,
  countryName,
  formatMoney,
  getDateParts,
  initialOf,
  statusMeta,
} from './format';
import type { EventStatus, EventSummary } from './types';

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

export function statusBadgeHTML(status: EventStatus, className = ''): string {
  const meta = statusMeta(status);
  const classes = ['badge', meta.className, className].filter(Boolean).join(' ');
  return `<span class="${classes}" title="${escapeHtml(meta.hint)}">${escapeHtml(meta.label)}</span>`;
}

// Tarjeta de evento equivalente a EventCard.astro para listados hidratados.
export function eventCardHTML(event: EventSummary): string {
  const tz = event.venue.city.timezone;
  const parts = getDateParts(event.event_date, tz);
  const city = event.venue.city.name;
  const country = countryName(event.venue.city.country_code);
  const image = event.artist.image_url;
  const initial = initialOf(event.artist.name);
  const href = `/eventos/${event.slug}/`;
  const weekday = parts.weekday.slice(0, 3);
  const title = escapeHtml(event.title);
  const artistName = escapeHtml(event.artist.name);
  const venueName = escapeHtml(event.venue.name);
  const cityName = escapeHtml(city);
  const countryLabel = escapeHtml(country);
  const imageHTML = image
    ? `<img
        class="absolute inset-0 z-10 size-full object-cover transition duration-500 group-hover:scale-[1.06]"
        src="${escapeHtml(image)}"
        alt="Imagen de ${artistName}"
        loading="lazy"
        data-fallback="hide"
      />`
    : '';
  const priceHTML = event.price_from
    ? `<span class="flex min-w-0 flex-col leading-tight">
          <span class="text-[0.58rem] font-bold tracking-[0.14em] text-slate-500 uppercase">Desde</span>
          <strong class="truncate text-[0.88rem] font-extrabold text-white sm:text-[0.94rem]">
            ${escapeHtml(formatMoney(event.price_from.amount, event.price_from.currency))}
          </strong>
        </span>`
    : '<span class="text-xs font-semibold text-slate-500">Precios por confirmar</span>';
  const genreHTML = event.artist.genre
    ? `<span class="hidden shrink-0 text-[0.68rem] font-semibold text-slate-500 sm:inline">${escapeHtml(event.artist.genre)}</span>`
    : '';

  return `<article class="group flex h-full flex-col">
  <a
    class="relative block aspect-square overflow-hidden rounded-2xl bg-gradient-to-br from-brand-navy via-brand-ink to-brand-deep shadow-[0_22px_45px_-28px_rgba(0,0,0,0.95)] ring-1 ring-white/[0.08] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_26px_50px_-22px_rgba(32,218,217,0.4)] group-hover:ring-brand-aqua/45"
    href="${escapeHtml(href)}"
    aria-label="Ver ${title}"
    tabindex="-1"
  >
    ${imageHTML}
    <span class="absolute inset-0 grid place-items-center text-7xl font-black text-brand-mint/60" aria-hidden="true">
      ${escapeHtml(initial)}
    </span>
    <span
      class="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-brand-deep/90 via-brand-deep/15 to-brand-deep/5"
      aria-hidden="true"
    ></span>

    <span class="absolute top-3 left-3 z-30">
      ${statusBadgeHTML(event.status, 'shadow-lg')}
    </span>

    <span
      class="absolute bottom-3 left-3 z-30 flex items-center gap-1.5 rounded-xl bg-brand-deep/80 px-2 py-1.5 leading-none text-white ring-1 ring-white/15 backdrop-blur-md sm:gap-2 sm:px-2.5"
      aria-label="${escapeHtml(parts.fullDate)}, ${escapeHtml(parts.time)} horas"
    >
      <strong class="text-lg font-black tracking-tight sm:text-xl">${escapeHtml(parts.day)}</strong>
      <span class="flex flex-col gap-0.5 text-[0.56rem] font-extrabold tracking-[0.12em] text-brand-mint uppercase sm:text-[0.6rem]">
        <span>${escapeHtml(parts.month)}</span>
        <span class="text-[0.52rem] font-bold tracking-[0.06em] text-slate-300 sm:text-[0.56rem]">
          ${escapeHtml(weekday)} · ${escapeHtml(parts.time)}
        </span>
      </span>
    </span>

    <span
      class="absolute right-3 bottom-3 z-30 grid size-9 translate-y-2 place-items-center rounded-full bg-gradient-to-br from-brand-aqua to-brand-mint text-brand-deep opacity-100 shadow-[0_10px_24px_-8px_rgba(32,218,217,0.75)] transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:size-11 lg:translate-y-2 lg:opacity-0"
      aria-hidden="true"
    >
      <svg class="size-4 sm:size-5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M8 5.5v13l11-6.5-11-6.5Z"></path>
      </svg>
    </span>
  </a>

  <div class="flex flex-1 flex-col px-0.5 pt-3">
    <div class="mb-1 flex items-center justify-between gap-2">
      <span class="truncate text-[0.66rem] font-extrabold tracking-[0.14em] text-brand-aqua uppercase">
        ${artistName}
      </span>
      ${genreHTML}
    </div>

    <h3 class="mb-1 text-[0.95rem] leading-snug font-bold text-white sm:text-base">
      <a class="line-clamp-2 no-underline transition hover:text-brand-mint" href="${escapeHtml(href)}" title="${title}">
        ${title}
      </a>
    </h3>

    <p class="mb-3 flex items-start gap-1.5 text-[0.78rem] leading-snug text-slate-400 sm:text-[0.82rem]">
      <svg class="mt-0.5 size-3.5 shrink-0 text-brand-aqua" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z" stroke="currentColor" stroke-width="2"></path>
        <circle cx="12" cy="10" r="2.5" stroke="currentColor" stroke-width="2"></circle>
      </svg>
      <span class="line-clamp-2">${venueName} · ${cityName}, ${countryLabel}</span>
    </p>

    <div class="mt-auto flex items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
      ${priceHTML}
      <span class="hidden shrink-0 items-center gap-1 text-xs font-bold text-brand-mint transition group-hover:text-brand-aqua sm:inline-flex" aria-hidden="true">
        Ver ficha <span>→</span>
      </span>
    </div>
  </div>
</article>`;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  total: number;
  basePath: string;
  query?: Record<string, string>;
}

export function paginationHTML({ page, limit, total, basePath, query = {} }: PaginationOptions): string {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const from = total === 0 ? 0 : (safePage - 1) * limit + 1;
  const to = Math.min(total, safePage * limit);

  const pages: number[] = [];
  const start = Math.max(1, safePage - 2);
  const end = Math.min(totalPages, safePage + 2);
  for (let i = start; i <= end; i++) pages.push(i);

  const hrefFor = (target: number) =>
    `${basePath}${buildQuery(query, { page: target > 1 ? String(target) : null })}`;

  const btnClass =
    'rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-bold text-slate-100 no-underline transition hover:border-brand-aqua/60 hover:bg-white/10 hover:text-white';
  const disabledClass =
    'rounded-full border border-white/10 px-3.5 py-2 text-sm font-bold text-slate-600';
  const pageClass = 'rounded-full px-3 py-2 text-sm font-bold no-underline transition';
  const inactivePageClass = 'text-slate-300 hover:bg-white/5 hover:text-white';
  const activePageClass =
    'bg-gradient-to-r from-brand-cyan to-brand-aqua text-brand-deep shadow-lg shadow-brand-cyan/20';

  let pagesHTML = '';
  if (start > 1) {
    pagesHTML += `<a class="${pageClass} ${inactivePageClass}" href="${escapeHtml(hrefFor(1))}">1</a>`;
    if (start > 2) pagesHTML += '<span class="px-1 text-slate-500">…</span>';
  }
  for (const p of pages) {
    const isCurrent = p === safePage;
    pagesHTML += `<a href="${escapeHtml(hrefFor(p))}"${isCurrent ? ' aria-current="page"' : ''} class="${pageClass} ${isCurrent ? activePageClass : inactivePageClass}">${p}</a>`;
  }
  if (end < totalPages) {
    if (end < totalPages - 1) pagesHTML += '<span class="px-1 text-slate-500">…</span>';
    pagesHTML += `<a class="${pageClass} ${inactivePageClass}" href="${escapeHtml(hrefFor(totalPages))}">${totalPages}</a>`;
  }

  const prevHTML =
    safePage > 1
      ? `<a class="${btnClass}" href="${escapeHtml(hrefFor(safePage - 1))}" rel="prev">← Anterior</a>`
      : `<span class="${disabledClass}" aria-disabled="true">← Anterior</span>`;
  const nextHTML =
    safePage < totalPages
      ? `<a class="${btnClass}" href="${escapeHtml(hrefFor(safePage + 1))}" rel="next">Siguiente →</a>`
      : `<span class="${disabledClass}" aria-disabled="true">Siguiente →</span>`;

  const navHTML =
    totalPages > 1
      ? `<nav class="flex flex-wrap items-center gap-2" aria-label="Paginación">
      ${prevHTML}
      <span class="inline-flex items-center gap-1">${pagesHTML}</span>
      ${nextHTML}
    </nav>`
      : '';

  return `<div class="mt-9 flex flex-wrap items-center justify-between gap-4">
  <p class="m-0 text-sm text-slate-400">
    Mostrando <strong class="text-white">${from}–${to}</strong> de <strong class="text-white">${total}</strong> conciertos
  </p>
  ${navHTML}
</div>`;
}

export type AlertKind = 'error' | 'success' | 'info';

export function alertHTML(
  kind: AlertKind,
  title: string,
  message = '',
  extraClass = '',
): string {
  const icon = kind === 'error' ? '⚠' : kind === 'success' ? '✓' : 'ℹ';
  const role = kind === 'error' ? 'alert' : 'status';
  const classes = ['alert', `alert--${kind}`, extraClass].filter(Boolean).join(' ');
  const messageHTML = message ? `<p class="mt-1 mb-0">${escapeHtml(message)}</p>` : '';
  return `<div class="${classes}" role="${role}">
  <span aria-hidden="true">${icon}</span>
  <div>
    <strong>${escapeHtml(title)}</strong>
    ${messageHTML}
  </div>
</div>`;
}

export interface EmptyStateOptions {
  title: string;
  message: string;
  actionHref?: string;
  actionLabel?: string;
  icon?: string;
  extraHtml?: string;
}

export function emptyStateHTML({
  title,
  message,
  actionHref,
  actionLabel,
  icon = '♪',
  extraHtml = '',
}: EmptyStateOptions): string {
  const action =
    actionHref && actionLabel
      ? `<a class="btn btn-primary btn-sm" href="${escapeHtml(actionHref)}">${escapeHtml(actionLabel)}</a>`
      : '';
  return `<div class="empty-state">
  <div class="empty-state__icon" aria-hidden="true">${escapeHtml(icon)}</div>
  <h3>${escapeHtml(title)}</h3>
  <p>${escapeHtml(message)}</p>
  ${action}
  ${extraHtml}
</div>`;
}
