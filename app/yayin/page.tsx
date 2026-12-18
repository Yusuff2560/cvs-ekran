'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Player from '@/components/Player';

type S = { id: string; name: string; location: string };
const LAST = 'cengeltv:ekran';

function ScreenPage() {
  const router = useRouter();
  const search = useSearchParams();
  const screenId = search.get('id');
  const [data, setData] = useState<{ orgName: string; screens: S[] } | null>(null);
  const [err, setErr] = useState('');
  const [last, setLast] = useState<string | null>(null);

  useEffect(() => {
    if (screenId) return;
    try { setLast(localStorage.getItem(LAST)); } catch {}
    fetch('/api/yayin', { cache: 'no-store' }).then((r) => r.json()).then(setData).catch(() => setErr('Sunucuya ulaşılamadı.'));
  }, [screenId]);

  const go = (id: string) => {
    try { localStorage.setItem(LAST, id); } catch {}
    router.push(`/yayin/?id=${encodeURIComponent(id)}`);
  };

  if (screenId) return <Player screenId={screenId} />;
  return (
    <div className="pick">
      <div className="pick-card">
        <div className="pick-brand"><span className="bm">Ç</span><div><b>{data?.orgName || 'Çengel TV'}</b><small>Yayın ekranı</small></div></div>
        <h1>Hangi ekrana giriş yapmak istersiniz?</h1>
        <p>Bu cihazda gösterilecek ekranı seçin. Seçiminiz hatırlanır; bir dahaki açılışta aynı ekran listede işaretli olur.</p>
        {err && <div className="pick-err">{err}</div>}
        {!data && !err && <div className="pick-load">Ekranlar yükleniyor…</div>}
        {data && data.screens.length === 0 && <div className="pick-load">Henüz ekran tanımlanmadı. Yönetim panelinden “Yayın Ekranları” bölümünde ekran ekleyin.</div>}
        <div className="pick-list">
          {data?.screens.map((s) => (
            <button key={s.id} className={`pick-item ${last === s.id ? 'last' : ''}`} onClick={() => go(s.id)}>
              <span className="pi-ic"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg></span>
              <span className="pi-t"><b>{s.name}</b><small>{s.location || '—'}</small></span>
              {last === s.id && <span className="pi-last">Son seçilen</span>}
              <svg className="pi-ar" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="tv-loading">Yükleniyor…</div>}><ScreenPage /></Suspense>;
}
