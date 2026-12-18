import { json, makeSessionToken, setSessionCookie, type PagesHandler } from '../_lib';

export const onRequestPost: PagesHandler = async ({ request, env }) => {
  if (!env.ADMIN_PASSWORD || !env.AUTH_SECRET) {
    return json({ error: 'Cloudflare ayarlarında ADMIN_PASSWORD ve AUTH_SECRET tanımlı değil.' }, { status: 500 });
  }
  const body = await request.json().catch(() => ({ password: '' })) as { password?: string };
  if (body.password !== env.ADMIN_PASSWORD) return json({ error: 'Şifre yanlış.' }, { status: 401 });
  const token = await makeSessionToken(env);
  return json({ ok: true }, { headers: { 'Set-Cookie': setSessionCookie(token) } });
};
