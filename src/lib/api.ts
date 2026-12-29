import type {
  CitySummary,
  DataResponse,
  EventDetail,
  EventPageRef,
  EventSummary,
  ListResponse,
} from './types';

const API_TIMEOUT_MS = 15_000;
const NETWORK_ERROR_MESSAGE =
  'No se pudo conectar con la API de LatamWhere. Revisa tu conexión e intenta nuevamente.';

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(status: number, message: string, code = 'api_error', fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

// Única base de la API: se usa igual en el build estático y en el navegador.
// Se incrusta al compilar desde PUBLIC_API_BASE_URL.
export function getApiBase(): string {
  const raw = (import.meta.env.PUBLIC_API_BASE_URL || '').trim();
  if (!raw) {
    throw new Error(
      'Falta configurar PUBLIC_API_BASE_URL (URL pública de la API, por ejemplo https://api.tudominio.com/api/v1).',
    );
  }
  return raw.replace(/\/+$/, '');
}

// fetch con timeout para evitar peticiones colgadas en build o navegador.
export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs = API_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: init.signal ?? controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function apiGet<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetchWithTimeout(`${getApiBase()}${path}`, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new ApiError(0, NETWORK_ERROR_MESSAGE, 'network_error');
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    // Respuesta no JSON (por ejemplo, un proxy caído).
  }

  if (!response.ok) {
    const envelope = payload as
      | { error?: { message?: string; code?: string; fields?: Record<string, string> } }
      | null;
    throw new ApiError(
      response.status,
      envelope?.error?.message || `La API respondió con error ${response.status}.`,
      envelope?.error?.code || 'api_error',
      envelope?.error?.fields,
    );
  }

  return payload as T;
}

export interface ListEventsParams {
  country?: string;
  city?: string;
  limit?: number;
  offset?: number;
}

export async function listEvents(params: ListEventsParams = {}): Promise<ListResponse<EventSummary>> {
  const query = new URLSearchParams();
  if (params.country) query.set('country', params.country);
  if (params.city) query.set('city', params.city);
  if (params.limit) query.set('limit', String(params.limit));
  if (params.offset) query.set('offset', String(params.offset));
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return apiGet<ListResponse<EventSummary>>(`/events${suffix}`);
}

export async function searchEvents(q: string, limit = 20): Promise<ListResponse<EventSummary>> {
  const query = new URLSearchParams({ q, limit: String(limit) });
  return apiGet<ListResponse<EventSummary>>(`/events/search?${query.toString()}`);
}

export async function listEventPages(): Promise<EventPageRef[]> {
  const response = await apiGet<ListResponse<EventPageRef>>('/events/pages');
  return response.data;
}

export async function getEvent(slug: string): Promise<EventDetail> {
  const response = await apiGet<DataResponse<EventDetail>>(`/events/${encodeURIComponent(slug)}`);
  return response.data;
}

export async function listCities(): Promise<CitySummary[]> {
  const response = await apiGet<ListResponse<CitySummary>>('/cities');
  return response.data;
}
