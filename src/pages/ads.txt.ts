import type { APIRoute } from 'astro';

// ads.txt de Google AdSense: solo declara el editor cuando PUBLIC_ADSENSE_CLIENT
// tiene formato ca-pub-<dígitos>. Sin ese ID el archivo queda vacío (sin vendedores
// autorizados), que es lo correcto mientras no haya anuncios.
export const GET: APIRoute = () => {
  const client = (import.meta.env.PUBLIC_ADSENSE_CLIENT || '').trim();
  const match = /^ca-(pub-\d+)$/.exec(client);
  const body = match ? `google.com, ${match[1]}, DIRECT, f08c47fec0942fa0\n` : '';
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
