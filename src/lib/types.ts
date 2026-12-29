export type EventStatus =
  | 'ANNOUNCED'
  | 'PRESALE'
  | 'ON_SALE'
  | 'SOLD_OUT'
  | 'CANCELLED'
  | 'PAST';

export type ReportType = 'new_event' | 'price_update' | 'sold_out' | 'correction';
export type ReportStatus = 'pending' | 'approved' | 'rejected';

export type ArtistLinkPlatform =
  | 'spotify'
  | 'deezer'
  | 'youtube'
  | 'instagram'
  | 'facebook'
  | 'x'
  | 'tiktok'
  | 'website';

export interface ArtistLink {
  platform: ArtistLinkPlatform;
  url: string;
}

export interface ArtistRef {
  id: number;
  slug: string;
  name: string;
  genre: string | null;
  bio_es: string | null;
  image_url: string | null;
  links: ArtistLink[];
}

export interface CityRef {
  id: number;
  slug: string;
  name: string;
  country_code: string;
  timezone: string;
}

export interface VenueRef {
  id: number;
  slug: string;
  name: string;
  address: string | null;
  capacity: number | null;
  // Imagen del recinto calculada por la API desde el seatmap_image_url más reciente.
  image_url: string | null;
  city: CityRef;
}

export interface PriceFrom {
  amount: string;
  currency: string;
}

export interface EventSummary {
  id: string;
  slug: string;
  title: string;
  tour_name: string | null;
  event_date: string;
  status: EventStatus;
  artist: ArtistRef;
  venue: VenueRef;
  price_from: PriceFrom | null;
}

export interface TicketTier {
  id: number;
  event_id: string;
  sector_name: string;
  price: string;
  currency: string;
  is_presale_price: boolean;
  notes: string | null;
  sort_order: number;
  created_at: string;
}

export interface Song {
  order: number;
  title: string;
  album?: string;
}

export interface EventSetlist {
  id: number;
  event_id: string;
  is_confirmed: boolean;
  songs: Song[];
  updated_at: string;
}

export interface EventDetail extends EventSummary {
  doors_open_time: string | null;
  presale_date: string | null;
  presale_bank: string | null;
  general_sale_date: string | null;
  ticketing_platform: string | null;
  ticket_url: string | null;
  seatmap_image_url: string | null;
  verified_manually: boolean;
  ticket_tiers: TicketTier[];
  setlist: EventSetlist | null;
  created_at: string;
  updated_at: string;
}

export interface AdminEventSummary extends EventSummary {
  tiers_count: number;
  verified_manually: boolean;
  deleted_at: string | null;
  external_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminEventDetail extends EventDetail {
  deleted_at: string | null;
  external_id: string | null;
  // Transitorio: el alta creó un artista nuevo y su enriquecimiento quedó en cola.
  artist_enrich_queued?: boolean;
}

export type ArtistManualField = 'image_url' | 'genre' | 'bio_es' | 'links' | 'setlist';

export interface AdminArtistSummary {
  id: number;
  slug: string;
  name: string;
  mbid: string | null;
  deezer_id: number | null;
  genre: string | null;
  bio_es: string | null;
  image_url: string | null;
  links: ArtistLink[];
  manual_fields: string[];
  missing_fields: string[];
  events_count: number;
  upcoming_events: number;
  created_at: string;
  updated_at: string;
}

export interface AdminArtistDetail extends AdminArtistSummary {
  setlist: EventSetlist | null;
}

export interface CitySummary {
  id: number;
  slug: string;
  name: string;
  country_code: string;
  timezone: string;
  upcoming_events: number;
  next_event_date: string;
}

export interface EventPageRef {
  slug: string;
  updated_at: string;
}

export interface ListMeta {
  limit: number;
  offset: number;
  total: number;
}

export interface ListResponse<T> {
  data: T[];
  meta: ListMeta;
}

export interface DataResponse<T> {
  data: T;
}

export interface EventReport {
  id: string;
  event_id: string | null;
  artist_name: string | null;
  city: string | null;
  country_code: string | null;
  report_type: ReportType;
  details: string;
  source_url: string | null;
  status: ReportStatus;
  created_at: string;
  reviewed_at: string | null;
}

export interface ReportCreated {
  id: string;
  status: ReportStatus;
  created_at: string;
}
