import { seedDb } from '../lib/defaults';
import type { Db } from '../lib/types';

export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<unknown>;
}
export interface D1Database { prepare(query: string): D1Statement; }
export interface R2ObjectBody {
  body: ReadableStream<Uint8Array>;
  size: number;
  httpMetadata?: { contentType?: string; cacheControl?: string };
}
export interface R2Bucket {
  put(key: string, value: ReadableStream<Uint8Array> | ArrayBuffer | ArrayBufferView | string, options?: { httpMetadata?: { contentType?: string } }): Promise<{ size: number }>;
  get(key: string, options?: { range?: { offset: number; length: number } }): Promise<R2ObjectBody | null>;
  head(key: string): Promise<{ size: number; httpMetadata?: { contentType?: string } } | null>;
  delete(key: string): Promise<void>;
}
export interface Env {
  AI?: { run(model: string, input: unknown): Promise<unknown> };
  DB: D1Database;
  MEDIA: R2Bucket;
  ADMIN_PASSWORD?: string;
  AUTH_SECRET?: string;
}
export interface PagesContext {
  request: Request;
  env: Env;
  params: Record<string, string>;
  next: () => Promise<Response>;
}
export type PagesHandler = (context: PagesContext) => Response | Promise<Response>;

export const COOKIE = 'ctv_oturum';
const SEEN_WRITE_INTERVAL = 60_000;

export function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  if (!headers.has('content-type')) headers.set('content-type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(data), { ...init, headers });
}

function migrate(db: Db): Db {
  const seed = seedDb();
  db.settings = { ...seed.settings, ...db.settings, offsets: { ...seed.settings.offsets, ...(db.settings?.offsets || {}) } };
  for (const key of ['screens', 'contents', 'playlists', 'dutyCards', 'gorevler', 'program', 'sozler'] as const) {
    if (!Array.isArray(db[key])) (db as any)[key] = [];
  }
  if (!Array.isArray(db.imams) || db.imams.length !== 7) db.imams = seed.imams;
  return db;
}

export async function getDb(env: Env): Promise<Db> {
  const row = await env.DB.prepare('SELECT data FROM app_state WHERE id = 1').first<{ data: string }>();
  if (row?.data) return migrate(JSON.parse(row.data) as Db);
  const seed = seedDb();
  await env.DB.prepare('INSERT OR IGNORE INTO app_state (id, data) VALUES (1, ?)').bind(JSON.stringify(seed)).run();
  return seed;
}

export async function saveDb(env: Env, next: Db): Promise<Db> {
  const current = await getDb(env);
  next.version = (current.version || 0) + 1;
  next.updatedAt = new Date().toISOString();
  await env.DB.prepare('INSERT INTO app_state (id, data) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data')
    .bind(JSON.stringify(next)).run();
  return next;
}

export async function getSeen(env: Env): Promise<Record<string, number>> {
  const result = await env.DB.prepare('SELECT screen_id, seen_at FROM screen_seen').all<{ screen_id: string; seen_at: number }>();
  return Object.fromEntries((result.results || []).map((row) => [row.screen_id, row.seen_at]));
}

export async function markSeen(env: Env, screenId: string): Promise<void> {
  const now = Date.now();
  await env.DB.prepare('INSERT INTO screen_seen (screen_id, seen_at) VALUES (?, ?) ON CONFLICT(screen_id) DO UPDATE SET seen_at = excluded.seen_at WHERE excluded.seen_at - screen_seen.seen_at >= ?')
    .bind(screenId, now, SEEN_WRITE_INTERVAL).run();
}

function cookieValue(request: Request, name: string): string | undefined {
  const cookie = request.headers.get('cookie') || '';
  for (const part of cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return undefined;
}

async function sessionToken(env: Env): Promise<string> {
  const input = new TextEncoder().encode(`${env.ADMIN_PASSWORD || ''}::${env.AUTH_SECRET || ''}`);
  const digest = await crypto.subtle.digest('SHA-256', input);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function isAdmin(request: Request, env: Env): Promise<boolean> {
  if (!env.ADMIN_PASSWORD || !env.AUTH_SECRET) return false;
  const value = cookieValue(request, COOKIE);
  if (!value) return false;
  return value === await sessionToken(env);
}

export async function requireAdmin(request: Request, env: Env): Promise<Response | null> {
  if (await isAdmin(request, env)) return null;
  return json({ error: 'Oturum gerekli' }, { status: 401 });
}

export function setSessionCookie(token: string): string {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=5184000`;
}

export function clearSessionCookie(): string {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function makeSessionToken(env: Env): Promise<string> {
  return sessionToken(env);
}
