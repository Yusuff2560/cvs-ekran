import { getDb, getSeen, json, requireAdmin, saveDb } from '../../_lib';
import type { PagesHandler } from '../../_lib';
import type { Db } from '../../../lib/types';

export const onRequestGet: PagesHandler = async ({ request, env }) => {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const [db, seen] = await Promise.all([getDb(env), getSeen(env)]);
  return json({ db, seen, storage: 'D1 (Cloudflare Free)', blob: true, now: Date.now() }, { headers: { 'Cache-Control': 'no-store' } });
};

export const onRequestPut: PagesHandler = async ({ request, env }) => {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const body = await request.json().catch(() => null) as Db | null;
  if (!body || !body.settings || !Array.isArray(body.playlists)) return json({ error: 'Geçersiz veri' }, { status: 400 });
  const saved = await saveDb(env, body);
  return json({ version: saved.version, updatedAt: saved.updatedAt }, { headers: { 'Cache-Control': 'no-store' } });
};
