'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useDb } from '@/components/panel/DbContext';
import { PageHead, Loading, Modal, Empty, confirmDelete } from '@/components/panel/ui';
import Icon from '@/components/panel/Icon';
import { onlineLabel } from '@/components/panel/util';
import { activeFor } from '@/components/panel/LivePreview';
import { useNow } from '@/components/useNow';
import { uid } from '@/lib/id';
import type { Screen } from '@/lib/types';

export default function Screens() {
  const { db, update, seen, serverNow, toast } = useDb();
  const now = useNow(5000);
  const [edit, setEdit] = useState<Screen | null>(null);
  if (!db) return <Loading />;
  const origin = typeof location !== 'undefined' ? location.origin : '';
  const skew = Date.now() - serverNow;

  const save = () => {
    if (!edit || !edit.name.trim()) return;
    update((d) => {
      const i = d.screens.findIndex((s) => s.id === edit.id);
      if (i >= 0) d.screens[i] = edit; else d.screens.push(edit);
    });
    setEdit(null);
  };
  const remove = (s: Screen) => {
    if (!confirmDelete(`“${s.name}” ekranı`)) return;
    update((d) => {
      d.screens = d.screens.filter((x) => x.id !== s.id);
      d.playlists.forEach((p) => (p.screenIds = p.screenIds.filter((id) => id !== s.id)));
    });
  };

  return (
    <>
      <PageHead title="Yayın Ekranları" crumb={`${db.screens.length} ekran`}>
        <button className="btn p" onClick={() => setEdit({ id: uid('scr'), name: '', location: '', createdAt: new Date().toISOString() })}><Icon n="plus" size={15} />Yeni ekran</button>
      </PageHead>
      <div className="page stack">
        <div className="banner"><Icon n="link" size={16} />Televizyonda <b>{origin}/yayin</b> adresini açın. Sayfa “Hangi ekrana giriş yapmak istersiniz?” diye sorar; buradaki ekranlardan birini seçin.</div>
        {!db.screens.length ? (
          <div className="card"><Empty icon="tv" title="Henüz ekran yok" text="Lobi, yemekhane gibi her televizyon için bir ekran ekleyin. Sonra playlistleri bu ekranlara atayabilirsiniz." action={<button className="btn p" onClick={() => setEdit({ id: uid('scr'), name: '', location: '', createdAt: new Date().toISOString() })}><Icon n="plus" size={15} />İlk ekranı ekle</button>} /></div>
        ) : (
          <div className="card np">
            {db.screens.map((s) => {
              const st = onlineLabel(seen[s.id], Date.now() - skew);
              const pl = activeFor(db, s.id, now);
              const assigned = db.playlists.filter((p) => p.screenIds.includes(s.id));
              return (
                <div className="pl-row" key={s.id} style={{ gridTemplateColumns: 'minmax(200px,1.4fr) minmax(160px,1fr) minmax(200px,1.4fr) auto' }}>
                  <div className="pl-name"><div className="pl-ic c-teal"><Icon n="tv" /></div><div><b>{s.name}</b><p>{s.location || '—'}</p></div></div>
                  <div className="hide-md">{st.on ? <span className="live"><i />Çevrimiçi</span> : <span className="dot off muted"><i />{st.t}</span>}<div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>{pl ? <>Şu an: <b style={{ color: 'var(--ink)' }}>{pl.name}</b></> : 'Aktif playlist yok'}</div></div>
                  <div className="hide-md" style={{ minWidth: 0 }}>
                    <div className="muted" style={{ fontSize: 12, marginBottom: 4 }}>Atanmış playlistler</div>
                    <div className="chips">{assigned.length ? assigned.map((p) => <Link key={p.id} href={`/panel/playlistler/duzenle?id=${encodeURIComponent(p.id)}`} className={`tag ${p.status === 'published' ? 't' : 'g'}`}>{p.name}</Link>) : <span className="muted">—</span>}</div>
                  </div>
                  <div className="pl-acts">
                    <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(`${origin}/yayin/?id=${encodeURIComponent(s.id)}`); toast('Ekran linki kopyalandı'); }}><Icon n="copy" size={14} />Link</button>
                    <a className="btn sm" href={`/yayin/?id=${encodeURIComponent(s.id)}`} target="_blank"><Icon n="ext" size={14} />Aç</a>
                    <button className="btn sm" onClick={() => setEdit({ ...s })}><Icon n="edit" size={14} />Düzenle</button>
                    <button className="btn sm d" onClick={() => remove(s)}><Icon n="trash" size={14} />Sil</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {edit && (
        <Modal title={db.screens.some((s) => s.id === edit.id) ? 'Ekranı düzenle' : 'Yeni ekran'} sub="Ekran adı, televizyonda ekran seçerken görünür." onClose={() => setEdit(null)}
          footer={<><button className="btn" onClick={() => setEdit(null)}>Vazgeç</button><button className="btn p" disabled={!edit.name.trim()} onClick={save}>Kaydet</button></>}>
          <div className="fg">
            <div className="f w"><label>Ekran adı</label><input className="in" autoFocus placeholder="ör. Lobi TV" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
            <div className="f w"><label>Konum</label><input className="in" placeholder="ör. Giriş katı" value={edit.location} onChange={(e) => setEdit({ ...edit, location: e.target.value })} /></div>
          </div>
        </Modal>
      )}
    </>
  );
}
