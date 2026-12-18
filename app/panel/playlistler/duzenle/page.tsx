'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useDb } from '@/components/panel/DbContext';
import Icon from '@/components/panel/Icon';
import { Loading, Seg, SaveState, confirmDelete } from '@/components/panel/ui';
import PlIcon from '@/components/panel/playlist/PlIcon';
import { STEP_NAMES, StepBasics, StepWindows, StepBoxes, StepContent, StepSchedule, PlaylistPreview, validate, type SetPl } from '@/components/panel/playlist/Steps';
import { useNow } from '@/components/useNow';
import { uid } from '@/lib/id';
import type { Db, Playlist } from '@/lib/types';

function EditPlaylistInner() {
  const search = useSearchParams();
  const id = search.get('id') || '';
  const { db, update, toast } = useDb();
  const router = useRouter();
  const [pl, setPlState] = useState<Playlist | null>(null);
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState(3);
  const [mode, setMode] = useState<'normal' | 'namaz'>('normal');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (db && !pl) {
      const p = db.playlists.find((x) => x.id === id);
      if (p) setPlState(structuredClone(p));
    }
  }, [db, id, pl]);

  if (!db) return <Loading />;
  const orig = db.playlists.find((x) => x.id === id);
  if (!orig) return <div className="empty"><h3>Playlist bulunamadı</h3><Link className="btn" href="/panel/playlistler">Listeye dön</Link></div>;
  if (!pl) return <Loading />;

  const setPl: SetPl = (fn) => { setPlState((p) => { const n = structuredClone(p!); fn(n); return n; }); setDirty(true); };
  const save = (publish?: boolean) => {
    const v = validate(pl);
    if (v) { setErr(v); setTab(0); return; }
    setErr('');
    const now = new Date().toISOString();
    const final: Playlist = { ...pl, updatedAt: now, ...(publish ? { status: 'published' as const, publishedAt: now } : {}) };
    update((d) => { const i = d.playlists.findIndex((x) => x.id === id); d.playlists[i] = final; });
    setPlState(final);
    setDirty(false);
    toast(publish ? 'Kaydedildi ve yayınlandı' : 'Kaydedildi');
  };
  const unpublish = () => { setPl((p) => { p.status = 'draft'; }); };
  const dup = () => {
    const n: Playlist = { ...structuredClone(pl), id: uid('pl'), name: pl.name + ' (kopya)', status: 'draft', publishedAt: undefined, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    update((d) => d.playlists.push(n));
    router.push(`/panel/playlistler/duzenle?id=${encodeURIComponent(n.id)}`);
    setPlState(null);
  };
  const remove = () => { if (confirmDelete(`“${pl.name}” playlisti`)) { update((d) => { d.playlists = d.playlists.filter((x) => x.id !== id); }); router.push('/panel/playlistler'); } };
  const Body = [StepBasics, StepWindows, StepBoxes, StepContent, StepSchedule][tab];

  return (
    <>
      <div className="tb">
        <Link href="/panel/playlistler" className="crumb">Playlistler ›</Link>
        <PlIcon p={pl} size={32} />
        <h1>{pl.name || 'Adsız playlist'}</h1>
        <span className={`tag ${pl.status === 'published' ? 't' : 'g'}`}>{pl.status === 'published' ? 'Yayında' : 'Taslak'}</span>
        {dirty ? <span className="muted" style={{ fontSize: 13 }}>Kaydedilmemiş değişiklik var</span> : <SaveState />}
        <div className="sp" />
        <button className="btn" onClick={dup}><Icon n="copy" size={15} />Çoğalt</button>
        <button className="btn d" onClick={remove}><Icon n="trash" size={15} />Sil</button>
        {pl.status === 'published' && <button className="btn" onClick={unpublish}>Yayından kaldır</button>}
        <button className="btn" disabled={!dirty} onClick={() => save(false)}>{pl.status === 'published' ? 'Kaydet' : 'Taslağı kaydet'}</button>
        <button className="btn p" disabled={!dirty && pl.status === 'published'} onClick={() => save(true)}><Icon n="send" size={15} />Kaydet ve yayınla</button>
      </div>
      <div style={{ display: 'flex', gap: 22, borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}>
        {STEP_NAMES.map((n, i) => (
          <button key={n} className="step" onClick={() => setTab(i)} style={{ padding: '12px 0', borderBottom: tab === i ? '2px solid var(--gold)' : '2px solid transparent', color: tab === i ? 'var(--ink)' : undefined, fontWeight: tab === i ? 600 : 500, marginBottom: -1 }}>
            <span className="n" style={{ width: 20, height: 20, fontSize: 11, ...(tab === i ? { background: 'var(--gold)', color: '#fff', borderColor: 'var(--gold)' } : {}) }}>{i + 1}</span>{n}
          </button>
        ))}
      </div>
      <div className="page stack">
        {err && <div className="banner warn">{err}</div>}
        <div className="grid2" style={{ gridTemplateColumns: 'minmax(0,1.25fr) minmax(0,1fr)' }}>
          <div className="card"><Body pl={pl} setPl={setPl} /></div>
          <div className="card" style={{ alignSelf: 'start' }}>
            <div className="ch"><h2>Canlı önizleme</h2><span className="sub">16:9</span>
              <div className="r"><Seg value={mode} onChange={setMode} options={[['normal', 'Normal'], ['namaz', 'Namaz modu']]} /></div>
            </div>
            <PlaylistPreview pl={pl} setPl={setPl} handles={tab === 2 && mode === 'normal'} namaz={mode === 'namaz'} />
            {mode === 'namaz' && <p className="muted" style={{ fontSize: 12.5, marginTop: 10 }}>Ezana {db.settings.namazBefore} dakika kala bütün ekranlar bu görünüme geçer (Namaz Vakitleri sayfasından ayarlanır).</p>}
          </div>
        </div>
        <Timeline pl={pl} db={db} />
      </div>
    </>
  );
}

function Timeline({ pl, db }: { pl: Playlist; db: Db }) {
  const now = useNow(1000);
  const items = pl.items.filter((i) => db.contents.some((c) => c.id === i.contentId));
  const total = items.reduce((a, i) => a + Math.max(3, i.duration), 0);
  if (!total) return null;
  const pos = (Math.floor(now.getTime() / 1000) % total) / total;
  const per = Math.max(5, db.settings.vazifeRotateSeconds || 15);
  const vazifeCount = Math.max(1, Math.ceil(total / per));
  const b = pl.layout.boxes;
  const note = pl.note || db.settings.defaultNote;
  const gorev = db.gorevler.filter((g) => g.active);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => { const s = Math.round(total * f); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; });
  return (
    <div className="card">
      <div className="ch"><h2>Zaman çizelgesi</h2><span className="sub">Sıra ve toplam döngü süresi</span><div className="r muted" style={{ fontSize: 13 }}>Toplam döngü <b style={{ color: 'var(--ink)', fontSize: 15 }}>{Math.floor(total / 60)} dk {String(total % 60).padStart(2, '0')} sn</b></div></div>
      <div className="tl-row" style={{ marginBottom: 2 }}><span /><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink3)' }}>{ticks.map((t, i) => <span key={i}>{t}</span>)}</div></div>
      <div className="timeline">
        <Row label="Ana içerik" icon="play" pos={pos}>
          {items.map((it, i) => { const c = db.contents.find((x) => x.id === it.contentId)!; return <div key={it.id} className={`tl-seg ${i % 2 ? 'light' : 'dark'}`} style={{ flex: Math.max(3, it.duration) }}><b>{c.name}</b><small>{it.duration} sn{it.fullscreen ? ' · tam ekran' : ''}</small></div>; })}
        </Row>
        {b.vazife && <Row label="Günün vazifeleri" icon="duty" pos={pos}>{Array.from({ length: Math.min(vazifeCount, 12) }).map((_, i) => <div key={i} className="tl-seg teal" style={{ flex: 1 }}><b>Vazife kartları</b><small>Otomatik · {per} sn dönüş</small></div>)}</Row>}
        {b.gorevler && <Row label="Günün görevleri" icon="check" pos={pos}><div className="tl-seg cream" style={{ flex: 1 }}><b>{gorev[0]?.title || 'Görev yok'}</b><small>Görevler sekmesinden{gorev.length > 1 ? ` · ${gorev.length} görev, 10 sn dönüş` : ''}</small></div></Row>}
        {b.note && <Row label="Hatırlatma notu" icon="note" pos={pos}><div className="tl-seg cream" style={{ flex: 1 }}><b>{note || '—'}</b><small>Metin · sabit</small></div></Row>}
        {b.countdown && <Row label="Geri sayım" icon="clock" pos={pos}><div className="tl-seg cream" style={{ flex: 1 }}><b>Sıradaki program</b><small>Otomatik · sürekli</small></div></Row>}
      </div>
    </div>
  );
}

function Row({ label, icon, pos, children }: { label: string; icon: string; pos: number; children: React.ReactNode }) {
  return (
    <div className="tl-row">
      <span className="lab" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Icon n={icon} size={15} />{label}</span>
      <div className="tl-track">{children}<span className="tl-cursor" style={{ left: `${pos * 100}%` }} /></div>
    </div>
  );
}

export default function EditPlaylist() {
  return <Suspense fallback={<Loading />}><EditPlaylistInner /></Suspense>;
}
