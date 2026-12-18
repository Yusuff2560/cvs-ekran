'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDb } from '@/components/panel/DbContext';
import { PageHead, Loading, Empty, Seg, confirmDelete } from '@/components/panel/ui';
import Icon from '@/components/panel/Icon';
import MiniLayout from '@/components/panel/playlist/MiniLayout';
import PlIcon from '@/components/panel/playlist/PlIcon';
import { activeFor } from '@/components/panel/LivePreview';
import { fmtDate } from '@/components/panel/util';
import { useNow } from '@/components/useNow';
import { scheduleLabel } from '@/lib/schedule';
import { uid } from '@/lib/id';

export default function Playlists() {
  const { db, update, toast } = useDb();
  const router = useRouter();
  const now = useNow(10000);
  const [tab, setTab] = useState<'all' | 'draft'>('all');
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  if (!db) return <Loading />;
  const tags = Array.from(new Set(db.playlists.flatMap((p) => p.tags)));
  const live = new Map<string, string[]>();
  db.screens.forEach((s) => { const p = activeFor(db, s.id, now); if (p) live.set(p.id, [...(live.get(p.id) || []), s.name]); });
  const list = db.playlists
    .filter((p) => tab === 'all' || p.status === 'draft')
    .filter((p) => !tag || p.tags.includes(tag))
    .filter((p) => !q || p.name.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')))
    .sort((a, b) => (b.publishedAt || b.updatedAt).localeCompare(a.publishedAt || a.updatedAt));
  const drafts = db.playlists.filter((p) => p.status === 'draft').length;

  const publish = (id: string) => { update((d) => { const p = d.playlists.find((x) => x.id === id)!; p.status = 'published'; p.publishedAt = new Date().toISOString(); }); toast('Yayınlandı'); };
  const dup = (id: string) => {
    const src = db.playlists.find((x) => x.id === id)!;
    const n = { ...structuredClone(src), id: uid('pl'), name: src.name + ' (kopya)', status: 'draft' as const, publishedAt: undefined, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    n.items = n.items.map((i) => ({ ...i, id: uid('it') }));
    update((d) => d.playlists.push(n));
    toast('Kopya oluşturuldu (taslak)');
  };
  const remove = (id: string) => { const p = db.playlists.find((x) => x.id === id)!; if (confirmDelete(`“${p.name}” playlisti`)) update((d) => { d.playlists = d.playlists.filter((x) => x.id !== id); }); };

  return (
    <>
      <PageHead title="Playlistler" crumb={`${db.playlists.length} playlist`}>
        <input className="in" style={{ width: 240, height: 34 }} placeholder="Playlist ara" value={q} onChange={(e) => setQ(e.target.value)} />
        <Link className="btn p" href="/panel/playlistler/yeni"><Icon n="plus" size={15} />Yeni Playlist</Link>
      </PageHead>
      <div className="page stack">
        {!db.playlists.length ? (
          <div className="card">
            <Empty icon="list" title="Henüz playlist yok" text="Playlist, ekrandaki kutuların düzenini ve ana içerikte dönecek duyuru, görsel ve videoları belirler. Gün, saat veya namaz vaktine göre zamanlayabilirsiniz."
              action={<Link className="btn p" href="/panel/playlistler/yeni"><Icon n="plus" size={15} />İlk playlisti oluştur</Link>} />
          </div>
        ) : (<>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <Seg value={tab} onChange={setTab} options={[['all', `Tümü ${db.playlists.length}`], ['draft', `Yayınlanmamış ${drafts}`]]} />
            {!!tags.length && <span className="muted" style={{ fontSize: 13 }}>Etiket:</span>}
            {tags.map((t) => <button key={t} className={`chip ${tag === t ? 'on' : ''}`} style={{ height: 26 }} onClick={() => setTag(tag === t ? '' : t)}>{t}</button>)}
          </div>
          <div className="card np" style={{ paddingTop: 12 }}>
            <div className="pl-row pl-head"><span>Playlist</span><span className="hide-md">Son yayın</span><span className="hide-md">Düzen</span><span className="hide-md">Ekranlar</span><span className="hide-md">Zamanlama</span><span style={{ textAlign: 'right' }}>Eylemler</span></div>
            {list.map((p) => {
              const onAir = live.get(p.id);
              const scr = db.screens.filter((s) => p.screenIds.includes(s.id));
              return (
                <div className="pl-row" key={p.id}>
                  <div className="pl-name" style={{ cursor: 'pointer' }} onClick={() => router.push(`/panel/playlistler/duzenle?id=${encodeURIComponent(p.id)}`)}>
                    <PlIcon p={p} />
                    <div style={{ minWidth: 0 }}><b>{p.name}</b><p>{p.description || '—'}</p><div className="chips">{p.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div></div>
                  </div>
                  <div className="hide-md">
                    {onAir ? <><span className="live"><i />Yayında</span><div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>{onAir.join(', ')}’de şu an</div></>
                      : p.status === 'published' ? <><span className="dot"><i />Son yayın: {fmtDate(p.publishedAt).split(' ').slice(0, 3).join(' ')}</span><div className="muted" style={{ fontSize: 12.5 }}>Zamanını bekliyor</div></>
                        : <><span className="dot off"><i />Henüz yayınlanmadı</span><div className="muted" style={{ fontSize: 12.5 }}>Taslak · {fmtDate(p.updatedAt)}</div></>}
                  </div>
                  <div className="hide-md"><MiniLayout pl={p} /></div>
                  <div className="hide-md" style={{ fontSize: 13 }}>{scr.length ? scr.map((s) => s.name).join(', ') : <span className="muted">Bağlı ekran yok</span>}</div>
                  <div className="hide-md" style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><Icon n={p.schedule.mode === 'namaz' ? 'moon' : 'cal'} size={15} />{scheduleLabel(p)}</div>
                  <div className="pl-acts">
                    <Link className="btn sm" href={`/panel/playlistler/duzenle?id=${encodeURIComponent(p.id)}`}><Icon n="edit" size={14} />Düzenle</Link>
                    <button className="btn sm" onClick={() => dup(p.id)}><Icon n="copy" size={14} />Çoğalt</button>
                    <button className="btn sm" disabled={p.status === 'published'} onClick={() => publish(p.id)}><Icon n="send" size={14} />{p.status === 'published' ? 'Yayında' : 'Yayınla'}</button>
                    <button className="btn sm d" onClick={() => remove(p.id)}><Icon n="trash" size={14} />Sil</button>
                  </div>
                </div>
              );
            })}
            {!list.length && <div className="empty">Bu filtrede playlist yok.</div>}
          </div>
          <div className="muted" style={{ fontSize: 12.5, display: 'flex', gap: 6, alignItems: 'center' }}><Icon n="moon" size={14} />Namaz vakti modundaki playlistler ezan vaktinde, o sırada yayında olan playlistin önüne geçer. Aynı anda birden fazla playlist aktifse {db.settings.rotateMinutes} dakikada bir sırayla döner.</div>
        </>)}
      </div>
    </>
  );
}
