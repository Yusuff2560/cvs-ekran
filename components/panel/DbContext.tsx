'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Db } from '@/lib/types';

interface Ctx {
  db: Db | null;
  seen: Record<string, number>;
  serverNow: number;
  storage: string;
  blob: boolean;
  saving: 'idle' | 'busy' | 'saved' | 'error';
  update: (fn: (d: Db) => void) => void;
  reload: () => Promise<void>;
  toast: (m: string) => void;
}
const C = createContext<Ctx | null>(null);
export const useDb = () => {
  const c = useContext(C);
  if (!c) throw new Error('DbProvider yok');
  return c;
};

export function DbProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Db | null>(null);
  const [meta, setMeta] = useState({ seen: {} as Record<string, number>, serverNow: Date.now(), storage: 'D1 (Cloudflare Free)', blob: false });
  const [saving, setSaving] = useState<Ctx['saving']>('idle');
  const [msg, setMsg] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<Db | null>(null);

  const reload = useCallback(async () => {
    const r = await fetch('/api/admin/data', { cache: 'no-store' });
    if (r.status === 401) { location.href = '/giris?sonra=' + encodeURIComponent(location.pathname); return; }
    const j = await r.json();
    latest.current = j.db;
    setDb(j.db);
    setMeta({ seen: j.seen, serverNow: j.now, storage: j.storage, blob: j.blob });
  }, []);

  useEffect(() => {
    reload();
    // refresh screen heartbeats every 30 s
    const t = setInterval(async () => {
      if (timer.current) return;
      const r = await fetch('/api/admin/data', { cache: 'no-store' }).catch(() => null);
      if (r?.ok) { const j = await r.json(); setMeta({ seen: j.seen, serverNow: j.now, storage: j.storage, blob: j.blob }); }
    }, 30000);
    return () => clearInterval(t);
  }, [reload]);

  const flush = useCallback(async () => {
    timer.current = null;
    if (!latest.current) return;
    setSaving('busy');
    try {
      const r = await fetch('/api/admin/data', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(latest.current) });
      if (!r.ok) throw new Error();
      const j = await r.json();
      latest.current = { ...latest.current, version: j.version, updatedAt: j.updatedAt };
      setSaving('saved');
    } catch {
      setSaving('error');
    }
  }, []);

  const update = useCallback((fn: (d: Db) => void) => {
    if (!latest.current) return;
    const next: Db = structuredClone(latest.current);
    fn(next);
    latest.current = next;
    setDb(next);
    setSaving('busy');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, 500);
  }, [flush]);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (timer.current) { e.preventDefault(); } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, []);

  const toast = useCallback((m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2600); }, []);

  return (
    <C.Provider value={{ db, ...meta, saving, update, reload, toast }}>
      {children}
      {msg && <div className="toast">{msg}</div>}
    </C.Provider>
  );
}
