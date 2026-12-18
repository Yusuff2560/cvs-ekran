import { json, type PagesHandler } from '../../_lib';

export const onRequestGet: PagesHandler = async ({ request, env, params }) => {
  const key = params.name;
  if (!key || key.includes('/') || key.includes('..')) return new Response('Bulunamadı', { status: 404 });
  const meta = await env.MEDIA.head(key);
  if (!meta) return new Response('Bulunamadı', { status: 404 });
  const type = meta.httpMetadata?.contentType || 'application/octet-stream';
  const headers = new Headers({
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=31536000, immutable',
  });
  const rangeHeader = request.headers.get('range');
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
    if (!match || (!match[1] && !match[2])) {
      headers.set('Content-Range', `bytes */${meta.size}`);
      return new Response(null, { status: 416, headers });
    }
    let start = match[1] ? Number(match[1]) : Math.max(0, meta.size - Number(match[2]));
    let end = match[2] && match[1] ? Number(match[2]) : meta.size - 1;
    if (!match[1] && match[2]) end = meta.size - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= meta.size || end < start) {
      headers.set('Content-Range', `bytes */${meta.size}`);
      return new Response(null, { status: 416, headers });
    }
    end = Math.min(end, meta.size - 1);
    const object = await env.MEDIA.get(key, { range: { offset: start, length: end - start + 1 } });
    if (!object) return new Response('Bulunamadı', { status: 404 });
    headers.set('Content-Range', `bytes ${start}-${end}/${meta.size}`);
    headers.set('Content-Length', String(end - start + 1));
    return new Response(object.body, { status: 206, headers });
  }
  const object = await env.MEDIA.get(key);
  if (!object) return new Response('Bulunamadı', { status: 404 });
  headers.set('Content-Length', String(meta.size));
  return new Response(object.body, { headers });
};
