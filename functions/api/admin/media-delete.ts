import { json, requireAdmin, type PagesHandler } from '../../_lib';

export const onRequestPost: PagesHandler = async ({ request, env }) => {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const body = await request.json().catch(() => ({})) as { url?: string };
  if (typeof body.url === 'string') {
    const path = new URL(body.url, request.url).pathname;
    const prefix = '/api/media/';
    if (path.startsWith(prefix)) {
      const key = decodeURIComponent(path.slice(prefix.length));
      if (key && !key.includes('/') && !key.includes('..')) await env.MEDIA.delete(key);
    }
  }
  return json({ ok: true });
};
