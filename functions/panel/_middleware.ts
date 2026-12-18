import { isAdmin, type PagesHandler } from '../_lib';

export const onRequest: PagesHandler = async ({ request, env, next }) => {
  if (await isAdmin(request, env)) return next();
  const current = new URL(request.url);
  const login = new URL('/giris/', current.origin);
  login.searchParams.set('sonra', current.pathname + current.search);
  return Response.redirect(login.toString(), 302);
};
