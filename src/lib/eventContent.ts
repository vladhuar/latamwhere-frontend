import {
  countryName,
  formatDateTimeWithZone,
  formatMoney,
  getDateParts,
  safeTimezone,
} from './format';
import type { EventDetail } from './types';

export interface PriceRange {
  min: { amount: string; currency: string };
  max: { amount: string; currency: string } | null;
  hasRange: boolean;
}

// Calcula el rango de precios referenciales a partir de los sectores reales.
// Si solo hay un precio (o un único sector), max queda en null.
export function getPriceRange(event: EventDetail): PriceRange | null {
  const tiers = [...event.ticket_tiers]
    .map((tier) => ({
      amount: Number(tier.price),
      currency: tier.currency,
      raw: tier.price,
    }))
    .filter((tier) => Number.isFinite(tier.amount));

  if (tiers.length > 0) {
    const sorted = [...tiers].sort((a, b) => a.amount - b.amount);
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const hasRange = max.amount > min.amount;
    return {
      min: { amount: min.raw, currency: min.currency },
      max: hasRange ? { amount: max.raw, currency: max.currency } : null,
      hasRange,
    };
  }

  if (event.price_from) {
    return {
      min: { amount: event.price_from.amount, currency: event.price_from.currency },
      max: null,
      hasRange: false,
    };
  }

  return null;
}

export function formatPriceRange(range: PriceRange | null): string {
  if (!range) return 'Por confirmar';
  const min = formatMoney(range.min.amount, range.min.currency);
  if (!range.max) return min;
  return `${min} – ${formatMoney(range.max.amount, range.max.currency)}`;
}

// Limpia títulos de canciones del setlist referencial (quita "feat.", versiones,
// remasterizados y sufijos de bandas sonoras) para citarlos en texto corrido.
function cleanSongTitle(title: string): string {
  return title
    .replace(/\s*\(feat\.[^)]*\)/gi, '')
    .replace(/\s*\[[^\]]*\]/gi, '')
    .replace(/\s*-\s*(remaster(ed)?|vivo|en vivo|live|version|versión).*$/gi, '')
    .replace(/\s*\([^)]*(vivo|live|remaster|version|versión|from)[^)]*\)/gi, '')
    .trim();
}

function songExcerpt(event: EventDetail): string[] {
  const songs = event.setlist?.songs ?? [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const song of songs) {
    const cleaned = cleanSongTitle(song.title);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length === 3) break;
  }
  return result;
}

export interface EventFaqItem {
  question: string;
  answer: string;
}

export function buildEventFaq(event: EventDetail): EventFaqItem[] {
  const tz = event.venue.city.timezone;
  const city = event.venue.city.name;
  const country = countryName(event.venue.city.country_code);
  const parts = getDateParts(event.event_date, tz);
  const tzLabel = safeTimezone(tz).replace('_', ' ');
  const range = getPriceRange(event);
  const items: EventFaqItem[] = [];

  items.push({
    question: `¿Cuándo es ${event.title}?`,
    answer: `${event.title} está programado para el ${parts.fullDate} a las ${parts.time} hrs (${tzLabel}). ${
      event.doors_open_time
        ? `La apertura de puertas está prevista para las ${event.doors_open_time} hrs. `
        : ''
    }Confirma el horario final en la ticketera oficial antes de salir.`,
  });

  items.push({
    question: '¿Dónde se realiza el concierto?',
    answer: `En ${event.venue.name}, ${city}, ${country}${
      event.venue.address ? ` (${event.venue.address})` : ''
    }. En esta ficha tienes el mapa, los botones de ubicación y la guía para llegar al recinto.`,
  });

  if (range) {
    const min = formatMoney(range.min.amount, range.min.currency);
    if (range.max) {
      const max = formatMoney(range.max.amount, range.max.currency);
      const sectorCount = event.ticket_tiers.length;
      items.push({
        question: '¿Cuánto cuestan las entradas?',
        answer: `Los precios referenciales publicados van de ${min} a ${max} (${range.min.currency}), según el sector. Hay ${sectorCount} ${
          sectorCount === 1 ? 'sector cargado' : 'sectores cargados'
        } en la ficha; no incluyen cargos por servicio y pueden cambiar sin previo aviso.`,
      });
    } else {
      items.push({
        question: '¿Cuánto cuestan las entradas?',
        answer: `El precio referencial publicado es de ${min} (${range.min.currency}), sin incluir cargos por servicio. Puede variar según la ticketera y la fecha de compra.`,
      });
    }
  } else {
    items.push({
      question: '¿Cuánto cuestan las entradas?',
      answer: `Todavía no hay precios referenciales cargados para este evento. Consulta la ticketera oficial${
        event.ticketing_platform ? ` (${event.ticketing_platform})` : ''
      } para conocer los precios vigentes por sector.`,
    });
  }

  if (event.status === 'ANNOUNCED') {
    items.push({
      question: '¿Ya están a la venta los boletos?',
      answer:
        'La fecha está confirmada, pero los boletos aún no están a la venta. La ficha enlaza a la ticketera oficial para que puedas revisar la preventa o la venta general cuando se abran.',
    });
  } else if (event.status === 'CANCELLED') {
    items.push({
      question: '¿El concierto fue cancelado?',
      answer:
        'Sí, este concierto figura como cancelado. No hay boletos disponibles; revisa la ticketera oficial o el canal de venta donde compraste para conocer el proceso de reembolso.',
    });
  } else if (event.status === 'PAST') {
    items.push({
      question: '¿Todavía se puede asistir?',
      answer:
        'No. El concierto ya finalizó y la ficha se conserva como archivo informativo durante unos días.',
    });
  } else if (event.ticket_url) {
    items.push({
      question: '¿Dónde puedo comprar los boletos?',
      answer: `Esta ficha enlaza a ${event.ticketing_platform || 'la ticketera oficial'} para consultar disponibilidad y comprar. LatamWhere no vende boletos: sirve como referencia de fechas, recintos y precios, así que verifica siempre el canal oficial antes de pagar.`,
    });
  } else {
    items.push({
      question: '¿Dónde puedo comprar los boletos?',
      answer:
        'Aún no hay un enlace oficial de boletos para este evento. Consulta los canales del artista o del recinto y desconfía de revendedores no autorizados.',
    });
  }

  if (songExcerpt(event).length > 0) {
    const songs = songExcerpt(event);
    const list =
      songs.length === 1
        ? songs[0]
        : `${songs.slice(0, -1).join(', ')} y ${songs[songs.length - 1]}`;
    const statusLabel = event.setlist?.is_confirmed
      ? 'repertorio confirmado para esta fecha'
      : 'repertorio referencial basado en sus canciones más escuchadas';
    items.push({
      question: `¿Qué canciones podría tocar ${event.artist.name}?`,
      answer: `El setlist publicado en esta ficha es un ${statusLabel} e incluye temas como ${list}. El orden y la selección final pueden variar en cada concierto.`,
    });
  }

  items.push({
    question: '¿Cómo llegar al recinto?',
    answer: event.venue.address
      ? `La dirección de ${event.venue.name} es ${event.venue.address}, ${city}. Abre la ruta en Google Maps desde el botón «Cómo llegar» de esta ficha y consulta la guía del recinto para recomendaciones de llegada.`
      : `La dirección exacta de ${event.venue.name} no está publicada en la ficha. Usa el botón de ubicación para buscar el recinto en Google Maps o revisa la guía del recinto para más indicaciones.`,
  });

  return items;
}

// Resumen editorial automático cuando el evento aún no tiene una nota curada.
// Se construye solo con datos verificables de la ficha (fecha, recinto,
// precios, ticketera y setlist) y se identifica como resumen de datos.
export function buildAutoEventSummary(event: EventDetail): string[] {
  const tz = event.venue.city.timezone;
  const city = event.venue.city.name;
  const country = countryName(event.venue.city.country_code);
  const parts = getDateParts(event.event_date, tz);
  const range = getPriceRange(event);
  const paragraphs: string[] = [];

  const venueLine = event.venue.address
    ? `${event.venue.name}, ubicado en ${event.venue.address} (${city}, ${country})`
    : `${event.venue.name}, en ${city}, ${country}`;

  const statusLine =
    event.status === 'CANCELLED'
      ? 'El evento figura como cancelado, por lo que no hay boletos a la venta y conviene revisar la ticketera oficial para el proceso de reembolso.'
      : event.status === 'PAST'
        ? 'El concierto ya finalizó y esta ficha se conserva como archivo informativo.'
        : event.status === 'SOLD_OUT'
          ? 'Las entradas figuran como agotadas; puede haber disponibilidad en reventa oficial.'
          : event.status === 'ANNOUNCED'
            ? 'La fecha está confirmada, aunque los boletos aún no se ponen a la venta.'
            : 'Las entradas se muestran como disponibles en la ticketera oficial.';

  paragraphs.push(
    `${event.title} está programado para el ${parts.fullDate} a las ${parts.time} hrs (hora de ${tz.replace('_', ' ')}). El concierto se celebra en ${venueLine}. ${statusLine}`,
  );

  const genre = event.artist.genre ? ` de ${event.artist.genre}` : '';
  const songs = songExcerpt(event);
  const setlistLine =
    songs.length > 0
      ? ` Entre sus temas más escuchados —y que sirven como referencia para el repertorio— aparecen ${songs.slice(0, -1).join(', ')}${songs.length > 1 ? ` y ${songs[songs.length - 1]}` : songs[0]}.`
      : '';

  paragraphs.push(
    `${event.artist.name} llega a ${city} con su propuesta${genre}.${
      event.tour_name ? ` La gira se presenta bajo el nombre «${event.tour_name}».` : ''
    }${setlistLine} El setlist completo está disponible más abajo en esta ficha y se actualiza cuando hay cambios.`,
  );

  if (range) {
    const min = formatMoney(range.min.amount, range.min.currency);
    const priceLine = range.max
      ? `Los precios referenciales publicados van desde ${min} hasta ${formatMoney(range.max.amount, range.max.currency)}, según el sector elegido.`
      : `El precio referencial publicado es de ${min}.`;
    paragraphs.push(
      `${priceLine} La compra se realiza a través de ${
        event.ticketing_platform || 'la ticketera oficial'
      }${
        event.presale_date
          ? `, con preventa prevista para el ${formatDateTimeWithZone(event.presale_date, tz)}`
          : ''
      }. Los importes no incluyen cargos por servicio y pueden cambiar sin previo aviso, así que confirma el precio final antes de pagar.`,
    );
  } else {
    paragraphs.push(
      `Aún no hay precios referenciales cargados para esta fecha. La ticketera oficial${
        event.ticketing_platform ? ` (${event.ticketing_platform})` : ''
      } es el canal indicado para consultar disponibilidad, sectores y cargos vigentes. LatamWhere no vende boletos y no añade cargos: reúne la información pública del evento para que puedas planear con anticipación.`,
    );
  }

  return paragraphs;
}
