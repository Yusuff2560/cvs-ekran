'use client';
import Link from 'next/link';
import { useDb } from '@/components/panel/DbContext';
import { PageHead, Loading } from '@/components/panel/ui';
import Icon from '@/components/panel/Icon';
import LivePreview, { activeFor } from '@/components/panel/LivePreview';
import { useNow } from '@/components/useNow';
import { prayerClock, prayerTimes } from '@/lib/prayer';
import { nextProgram, scheduleLabel } from '@/lib/schedule';
import { useState } from 'react';
import { onlineLabel } from '@/components/panel/util';

export default function Overview() {
  const { db, seen, serverNow, toast } = useDb();
  const now = useNow(1000);
  const [sel, setSel] = useState<string | null>(null);
  if (!db) return <Loading />;
  const screen = db.screens.find((s) => s.id === sel) || db.screens[0];
  const times = prayerTimes(db.settings, now);
  const nextKey = times.find((t) => t.time > now)?.key;
  const np = nextProgram(db.program, now);
  const origin = typeof location !== 'undefined' ? location.origin : '';
  const skew = Date.now() - serverNow;

  return (
    <>
      <PageHead title="Genel Bakış" crumb={now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}>
        <a className="btn" href="/yayin" target="_blank"><Icon n="ext" size={15} />Yayın ekranı</a>
        <Link className="btn p" href="/panel/playlistler/yeni"><Icon n="plus" size={15} />Yeni Playlist</Link>
      </PageHead>
      <div className="page grid2">
        <div className="card">
          <div className="ch">
            <h2>Canlı önizleme</h2>
            {screen && <span className="sub">{screen.name}</span>}
            <div className="r">
              {db.screens.length > 1 && (
                <select className="sel" style={{ width: 180, height: 30 }} value={screen?.id} onChange={(e) => setSel(e.target.value)}>
                  {db.screens.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              )}
            </div>
          </div>
          {screen ? <LivePreview db={db} screenId={screen.id} /> : <div className="empty">Önce bir yayın ekranı ekleyin.</div>}
          {screen && (
            <div className="fg" style={{ marginTop: 16 }}>
              <div className="f">
                <label>Bu ekranın yayın linki</label>
                <div className="link"><span>{origin}/yayin/?id={screen.id}</span>
                  <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(`${origin}/yayin/?id=${encodeURIComponent(screen.id)}`); toast('Link kopyalandı'); }}><Icon n="copy" size={14} />Kopyala</button></div>
              </div>
              <div className="f">
                <label>Genel yayın linki (ekran seçtirir)</label>
                <div className="link"><span>{origin}/yayin</span>
                  <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(`${origin}/yayin`); toast('Link kopyalandı'); }}><Icon n="copy" size={14} />Kopyala</button></div>
              </div>
            </div>
          )}
        </div>
        <div className="stack">
          <div className="card">
            <div className="ch"><h2>Yayın ekranları</h2><div className="r"><Link className="btn sm" href="/panel/ekranlar">Yönet</Link></div></div>
            {db.screens.map((s) => {
              const pl = activeFor(db, s.id, now);
              const st = onlineLabel(seen[s.id], Date.now() - skew);
              return (
                <div className="row" key={s.id}>
                  <Icon n="tv" />
                  <div style={{ minWidth: 0 }}><div className="n">{s.name}</div><div className="muted" style={{ fontSize: 12.5 }}>{pl ? <>Yayında: <b style={{ color: 'var(--ink)' }}>{pl.name}</b></> : 'Aktif playlist yok'}</div></div>
                  <div className="r">{st.on ? <span className="live"><i />Çevrimiçi</span> : <span className="dot off muted"><i />{st.t}</span>}</div>
                </div>
              );
            })}
            {!db.screens.length && <div className="muted">Henüz ekran yok.</div>}
          </div>
          <div className="card">
            <div className="ch"><h2>Bugünün namaz vakitleri</h2><span className="sub">{db.settings.cityName}</span><div className="r"><Link className="btn sm" href="/panel/namaz">Ayarla</Link></div></div>
            <div className="ptimes">
              {times.map((t) => <div key={t.key} className={t.key === nextKey ? 'on' : ''}><span>{t.name}</span><b>{prayerClock(t.time)}</b></div>)}
            </div>
          </div>
          <div className="card">
            <div className="ch"><h2>Sıradaki program</h2><div className="r"><Link className="btn sm" href="/panel/program">Program akışı</Link></div></div>
            {np ? (
              <div className="row"><span className="t">{np.item.time}</span><div><div className="n">{np.item.name}</div><div className="muted" style={{ fontSize: 12.5 }}>{np.item.place}</div></div></div>
            ) : <div className="muted">Program eklenmedi.</div>}
          </div>
          <div className="card">
            <div className="ch"><h2>Yayındaki playlistler</h2></div>
            {db.playlists.filter((p) => p.status === 'published').map((p) => (
              <div className="row" key={p.id}>
                <div style={{ minWidth: 0 }}><Link href={`/panel/playlistler/duzenle?id=${encodeURIComponent(p.id)}`} className="n">{p.name}</Link><div className="muted" style={{ fontSize: 12.5 }}>{scheduleLabel(p)} · {p.screenIds.length} ekran</div></div>
              </div>
            ))}
            {!db.playlists.some((p) => p.status === 'published') && <div className="muted">Yayında playlist yok.</div>}
          </div>
        </div>
      </div>
    </>
  );
}
