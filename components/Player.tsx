'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Stage from './Stage';
import Board from './Board';
import { useNow } from './useNow';
import { pickPlaylist } from '@/lib/schedule';
import type { ScreenBundle } from '@/lib/types';

const POLL_MS = 30000;

function enterFullscreen() {
  const page = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  if (document.fullscreenElement) return;
  try {
    if (page.requestFullscreen) void page.requestFullscreen().catch(() => {});
    else page.webkitRequestFullscreen?.();
  } catch {
    // Some TV browsers allow fullscreen only from a user gesture.
  }
}

export default function Player({ screenId }: { screenId: string }) {
  const [bundle, setBundle] = useState<ScreenBundle | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound' | 'offline'>('loading');
  const verRef = useRef<number | null>(null);
  const now = useNow(1000);

  const load = useCallback(async () => {
    try {
      const v = verRef.current;
      const r = await fetch(`/api/yayin/${screenId}${v ? `?v=${v}` : ''}`, { cache: 'no-store' });
      if (r.status === 404) { setStatus('notfound'); return; }
      const j = await r.json();
      if (!j.same) { verRef.current = j.version; setBundle(j); try { localStorage.setItem('cengeltv:bundle:' + screenId, JSON.stringify(j)); } catch {} }
      setStatus('ok');
    } catch {
      // Keep showing the last known content when the network drops.
      setStatus((s) => (s === 'loading' ? 'offline' : s));
      if (!verRef.current) {
        try { const c = localStorage.getItem('cengeltv:bundle:' + screenId); if (c) { const j = JSON.parse(c); verRef.current = j.version; setBundle(j); setStatus('ok'); } } catch {}
      }
    }
  }, [screenId]);

  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  // Hide the cursor on the TV, keep the screen awake where supported.
  useEffect(() => {
    document.body.classList.add('tv');
    let lock: any;
    (navigator as any).wakeLock?.request?.('screen').then((l: any) => (lock = l)).catch(() => {});
    return () => { document.body.classList.remove('tv'); lock?.release?.(); };
  }, []);

  const ready = Boolean(bundle) && status !== 'notfound';
  useEffect(() => {
    if (ready) enterFullscreen();
  }, [ready, screenId]);

  if (status === 'notfound') {
    return (
      <div className="pick"><div className="pick-card"><h1>Ekran bulunamadı</h1><p>Bu ekran silinmiş olabilir.</p><Link className="btn p" href="/yayin">Ekran seçimine dön</Link></div></div>
    );
  }
  if (!bundle) {
    return <div className="tv-loading">{status === 'offline' ? 'Bağlantı bekleniyor…' : 'Yükleniyor…'}</div>;
  }

  const playlist = pickPlaylist(bundle.playlists, bundle.settings, now);
  return (
    <div className="tv-root" onClick={event => {
      if (!(event.target as Element).closest('a, button')) enterFullscreen();
    }}>
      <Stage>
        <Board now={now} data={{ ...bundle, playlist }} />
      </Stage>
      <Link href="/yayin" className="tv-exit" title="Ekran seçimine dön">Ekranı değiştir</Link>
    </div>
  );
}
