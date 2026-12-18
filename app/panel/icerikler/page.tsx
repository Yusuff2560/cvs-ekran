'use client';
import { useEffect, useRef, useState } from 'react';
import { useDb } from '@/components/panel/DbContext';
import { PageHead, Loading, Modal, Empty, Seg, confirmDelete } from '@/components/panel/ui';
import Icon from '@/components/panel/Icon';
import ContentThumb, { KIND_LABEL } from '@/components/panel/ContentThumb';
import { uploadFile } from '@/components/panel/upload';
import { fmtSize } from '@/components/panel/util';
import Stage from '@/components/Stage';
import Board from '@/components/Board';
import { boardDataFor } from '@/components/panel/LivePreview';
import { useNow } from '@/components/useNow';
import { newPlaylist, LAYOUT_PRESETS } from '@/lib/defaults';
import { uid } from '@/lib/id';
import type { Content } from '@/lib/types';

type Filter = 'all' | 'image' | 'video' | 'text' | 'countdown';

export default function Contents() {
  const { db, update, toast } = useDb();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<Content | null>(null);
  const [ctx, setCtx] = useState<{ x: number; y: number; c: Content } | null>(null);
  const [addTo, setAddTo] = useState<Content | null>(null);
  const [busy, setBusy] = useState<string>('');
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const h = () => setCtx(null);
    window.addEventListener('click', h);
    window.addEventListener('scroll', h, true);
    return () => { window.removeEventListener('click', h); window.removeEventListener('scroll', h, true); };
  }, []);

  if (!db) return <Loading />;
  const list = db.contents
    .filter((c) => filter === 'all' || c.kind === filter)
    .filter((c) => !q || c.name.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const onFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'));
    if (!arr.length) { toast('Yalnızca görsel ve video yüklenebilir'); return; }
    for (const [i, f] of arr.entries()) {
      setBusy(`Yükleniyor ${i + 1}/${arr.length}: ${f.name}`);
      try {
        const r = await uploadFile(f);
        update((d) => d.contents.push({ id: uid('c'), kind: f.type.startsWith('video/') ? 'video' : 'image', name: f.name.replace(/\.[^.]+$/, ''), url: r.url, size: r.size, mime: r.mime, createdAt: new Date().toISOString() }));
      } catch (e) {
        toast(`${f.name}: ${(e as Error).message}`);
      }
    }
    setBusy('');
  };

  const remove = (c: Content) => {
    const used = db.playlists.filter((p) => [...p.items, ...(p.sideItems || []), ...(p.bottomItems || [])].some((i) => i.contentId === c.id));
    if (!confirmDelete(`“${c.name}”${used.length ? ` (${used.length} playlistte kullanılıyor)` : ''}`)) return;
    if (c.url) fetch('/api/admin/media-delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: c.url }) });
    update((d) => {
      d.contents = d.contents.filter((x) => x.id !== c.id);
      d.playlists.forEach((p) => {
        p.items = p.items.filter((i) => i.contentId !== c.id);
        if (p.sideItems) p.sideItems = p.sideItems.filter((i) => i.contentId !== c.id);
        if (p.bottomItems) p.bottomItems = p.bottomItems.filter((i) => i.contentId !== c.id);
      });
    });
  };

  const saveEdit = () => {
    if (!edit) return;
    const c = { ...edit, name: edit.name.trim() || (edit.title || '').split('\n')[0] || 'Adsız' };
    update((d) => {
      const i = d.contents.findIndex((x) => x.id === c.id);
      if (i >= 0) d.contents[i] = c; else d.contents.push(c);
    });
    setEdit(null);
  };

  const newText = (): Content => ({ id: uid('c'), kind: 'text', name: '', createdAt: new Date().toISOString(), pill: 'Duyuru', title: '', body: '', info: [{ label: 'Tarih', value: '' }, { label: 'Saat', value: '' }, { label: 'Yer', value: '' }] });
  const newCd = (): Content => { const t = new Date(Date.now() + 7 * 864e5); return { id: uid('c'), kind: 'countdown', name: '', createdAt: new Date().toISOString(), pill: '', title: '', body: '', target: t.toISOString().slice(0, 11) + '09:00' }; };

  return (
    <>
      <PageHead title="İçerikler" crumb={`${db.contents.length} içerik`}>
        <button className="btn" onClick={() => setEdit(newCd())}><Icon n="hourglass" size={15} />Geri sayım</button>
        <button className="btn" onClick={() => setEdit(newText())}><Icon n="megaphone" size={15} />Duyuru</button>
        <button className="btn p" onClick={() => fileRef.current?.click()}><Icon n="upload" size={15} />Medya yükle</button>
        <input ref={fileRef} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => { if (e.target.files) onFiles(e.target.files); e.target.value = ''; }} />
      </PageHead>
      <div className="page stack" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); onFiles(e.dataTransfer.files); }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <Seg<Filter> value={filter} onChange={setFilter} options={[['all', 'Tümü'], ['image', 'Görsel'], ['video', 'Video'], ['text', 'Duyuru'], ['countdown', 'Geri sayım']]} />
          <input className="in" style={{ maxWidth: 260, height: 32 }} placeholder="İçerik ara" value={q} onChange={(e) => setQ(e.target.value)} />
          <span className="muted" style={{ fontSize: 12.5 }}>İpucu: bir içeriğe sağ tıklayarak hızlı menüyü açabilirsiniz.</span>
        </div>
        <div className={`drop ${over ? 'over' : ''}`}>{busy || 'Görsel veya videoları buraya sürükleyip bırakın'}</div>
        {!list.length ? (
          <div className="card"><Empty icon="image" title="İçerik yok" text="Görsel/video yükleyin ya da metin duyurusu ve geri sayım oluşturun. Sonra bunları playlistlere eklersiniz." /></div>
        ) : (
          <div className="mgrid">
            {list.map((c) => {
              const used = db.playlists.filter((p) => [...p.items, ...(p.sideItems || []), ...(p.bottomItems || [])].some((i) => i.contentId === c.id)).length;
              return (
                <div key={c.id} className={`mcard ${ctx?.c.id === c.id ? 'sel' : ''}`}
                  onContextMenu={(e) => { e.preventDefault(); setCtx({ x: Math.min(e.clientX, innerWidth - 230), y: Math.min(e.clientY, innerHeight - 180), c }); }}
                  onDoubleClick={() => setEdit({ ...c })}>
                  <ContentThumb c={c} className="mt" />
                  <div className="mi">
                    <div style={{ minWidth: 0, flex: 1 }}><b>{c.name}</b><small>{KIND_LABEL[c.kind]}{c.size ? ' · ' + fmtSize(c.size) : ''}{used ? ` · ${used} playlist` : ''}</small></div>
                    <button className="btn sm icon ghost" aria-label="Menü" onClick={(e) => { e.stopPropagation(); const r = (e.target as HTMLElement).getBoundingClientRect(); setCtx({ x: Math.min(r.left, innerWidth - 230), y: Math.min(r.bottom, innerHeight - 180), c }); }}>⋯</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {ctx && (
        <div className="ctx" style={{ left: ctx.x, top: ctx.y }} onClick={(e) => e.stopPropagation()}>
          <button onClick={() => { setEdit({ ...ctx.c }); setCtx(null); }}><Icon n="edit" size={15} />Düzenle</button>
          <button onClick={() => { setAddTo(ctx.c); setCtx(null); }}><Icon n="list" size={15} />Playlist’e ekle</button>
          <button onClick={() => { const c = { ...structuredClone(ctx.c), id: uid('c'), name: ctx.c.name + ' (kopya)', createdAt: new Date().toISOString() }; update((d) => d.contents.push(c)); setCtx(null); }}><Icon n="copy" size={15} />Çoğalt</button>
          {ctx.c.url && <button onClick={() => { window.open(ctx.c.url, '_blank'); setCtx(null); }}><Icon n="ext" size={15} />Dosyayı aç</button>}
          <hr />
          <button className="d" onClick={() => { const c = ctx.c; setCtx(null); remove(c); }}><Icon n="trash" size={15} />Sil</button>
        </div>
      )}
      {addTo && <AddToPlaylist c={addTo} onClose={() => setAddTo(null)} />}
      {edit && <ContentEditor c={edit} setC={setEdit} onClose={() => setEdit(null)} onSave={saveEdit} />}
    </>
  );
}

function AddToPlaylist({ c, onClose }: { c: Content; onClose: () => void }) {
  const { db, update, toast } = useDb();
  if (!db) return null;
  return (
    <Modal title="Playlist’e ekle" sub={`“${c.name}” hangi playlistin ana içeriğine eklensin?`} onClose={onClose}>
      {!db.playlists.length && <div className="muted">Henüz playlist yok.</div>}
      {db.playlists.map((p) => (
        <div className="row" key={p.id}>
          <div><div className="n">{p.name}</div><div className="muted" style={{ fontSize: 12.5 }}>{p.items.length} içerik</div></div>
          <div className="r"><button className="btn sm" onClick={() => {
            update((d) => { const pl = d.playlists.find((x) => x.id === p.id)!; pl.items.push({ id: uid('it'), contentId: c.id, duration: c.kind === 'video' ? 30 : 15, transition: 'fade' }); pl.updatedAt = new Date().toISOString(); });
            toast(`${p.name} playlistine eklendi`); onClose();
          }}><Icon n="plus" size={14} />Ekle</button></div>
        </div>
      ))}
      <div style={{ height: 10 }} />
    </Modal>
  );
}

function ContentEditor({ c, setC, onClose, onSave }: { c: Content; setC: (c: Content) => void; onClose: () => void; onSave: () => void }) {
  const { db } = useDb();
  const now = useNow(1000);
  if (!db) return null;
  const pl = newPlaylist({ layout: { preset: 'tek', boxes: { ...LAYOUT_PRESETS.tek, topbar: false }, mainW: 100, bottomH: 200 }, items: [{ id: 'x', contentId: c.id, duration: 999, transition: 'none' }] });
  const data = boardDataFor(db, pl);
  data.contents = [c];
  data.settings = { ...data.settings, namazModeEnabled: false };
  const isNew = !db.contents.some((x) => x.id === c.id);
  const title = c.kind === 'text' ? 'Duyuru' : c.kind === 'countdown' ? 'Geri sayım' : KIND_LABEL[c.kind];
  return (
    <Modal wide title={`${isNew ? 'Yeni' : ''} ${title}`.trim()} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Vazgeç</button><button className="btn p" onClick={onSave}>Kaydet</button></>}>
      <div className="grid2" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)' }}>
        <div className="fg" style={{ alignContent: 'start' }}>
          <div className="f w"><label>İçerik adı (panelde görünür)</label><input className="in" value={c.name} placeholder={c.title?.split('\n')[0] || 'ör. Kitap sohbeti'} onChange={(e) => setC({ ...c, name: e.target.value })} /></div>
          {(c.kind === 'text' || c.kind === 'countdown') && (<>
            <div className="f"><label>Etiket</label><input className="in" value={c.pill || ''} placeholder="Duyuru" onChange={(e) => setC({ ...c, pill: e.target.value })} /></div>
            {c.kind === 'countdown' && <div className="f"><label>Hedef tarih ve saat</label><input className="in" type="datetime-local" value={c.target || ''} onChange={(e) => setC({ ...c, target: e.target.value })} /></div>}
            <div className="f w"><label>Başlık{c.kind === 'text' ? ' (satır atlamak için Enter)' : ''}</label>
              {c.kind === 'text' ? <textarea className="ta" style={{ minHeight: 64 }} value={c.title || ''} onChange={(e) => setC({ ...c, title: e.target.value })} /> : <input className="in" value={c.title || ''} placeholder="Deneme sınavına kalan süre" onChange={(e) => setC({ ...c, title: e.target.value })} />}
            </div>
            <div className="f w"><label>Açıklama</label><textarea className="ta" value={c.body || ''} onChange={(e) => setC({ ...c, body: e.target.value })} /></div>
            {c.kind === 'text' && (c.info || []).map((x, i) => (
              <div className="f" key={i} style={{ gridColumn: 'auto' }}>
                <input className="in sm" style={{ fontWeight: 600, fontSize: 12 }} value={x.label} onChange={(e) => { const info = [...(c.info || [])]; info[i] = { ...x, label: e.target.value }; setC({ ...c, info }); }} />
                <input className="in" value={x.value} placeholder="(boş bırakılırsa gösterilmez)" onChange={(e) => { const info = [...(c.info || [])]; info[i] = { ...x, value: e.target.value }; setC({ ...c, info }); }} />
              </div>
            ))}
          </>)}
          {(c.kind === 'image' || c.kind === 'video') && <div className="f w"><span className="hint">Dosya: {c.url}</span></div>}
        </div>
        <div><div className="lab" style={{ marginBottom: 8 }}>Önizleme</div><div className="tv-frame"><Stage><Board data={data} now={now} preview /></Stage></div></div>
      </div>
    </Modal>
  );
}
