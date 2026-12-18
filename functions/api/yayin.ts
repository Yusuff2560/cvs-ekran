import { getDb, json, type PagesHandler } from '../_lib';

export const onRequestGet: PagesHandler = async ({ env }) => {
  const db = await getDb(env);
  return json({
    orgName: db.settings.orgName,
    screens: db.screens.map((screen) => ({ id: screen.id, name: screen.name, location: screen.location })),
  }, { headers: { 'Cache-Control': 'no-store' } });
};
