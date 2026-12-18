import { clearSessionCookie, json, type PagesHandler } from '../_lib';

export const onRequestPost: PagesHandler = async () =>
  json({ ok: true }, { headers: { 'Set-Cookie': clearSessionCookie() } });
