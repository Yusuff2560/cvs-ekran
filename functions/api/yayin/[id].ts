import { bundleFor } from '../../../lib/bundle';
import { getDb, json, markSeen, type PagesHandler } from '../../_lib';

export const onRequestGet: PagesHandler = async ({ request, env, params }) => {
  const id = params.id;
  const db = await getDb(env);
  const screen = db.screens.find((item) => item.id === id);
  if (!screen) return json({ error: 'Ekran bulunamadı' }, { status: 404 });
  await markSeen(env, id);
  const version = new URL(request.url).searchParams.get('v');
  if (version && Number(version) === db.version) {
    return json({ same: true, version: db.version }, { headers: { 'Cache-Control': 'no-store' } });
  }
  return json(bundleFor(db, screen), { headers: { 'Cache-Control': 'no-store' } });
};
