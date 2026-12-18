import { json, requireAdmin, type PagesHandler } from '../../_lib';

const MAX_UPLOAD_BYTES = 100_000_000;

export const onRequestPost: PagesHandler = async ({ request, env }) => {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const size = Number(request.headers.get('content-length') || 0);
  if (size > MAX_UPLOAD_BYTES) return json({ error: 'Ücretsiz Pages yüklemesi dosya başına yaklaşık 100 MB ile sınırlı.' }, { status: 413 });
  if (!request.body) return json({ error: 'Dosya içeriği yok.' }, { status: 400 });

  const rawName = new URL(request.url).searchParams.get('name') || 'dosya';
  const safeName = rawName.normalize('NFKD').replace(/[^\w.\-]+/g, '-').replace(/^-+|-+$/g, '').slice(-100) || 'dosya';
  const key = `${crypto.randomUUID().slice(0, 12)}-${safeName}`;
  const mime = request.headers.get('content-type') || 'application/octet-stream';
  const saved = await env.MEDIA.put(key, request.body, { httpMetadata: { contentType: mime } });
  return json({ url: `/api/media/${encodeURIComponent(key)}`, size: saved.size, mime }, { headers: { 'Cache-Control': 'no-store' } });
};
