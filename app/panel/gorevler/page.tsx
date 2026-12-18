'use client';
import { useDb } from '@/components/panel/DbContext';
import { PageHead, Loading, Switch, Empty } from '@/components/panel/ui';
import Icon from '@/components/panel/Icon';
import { uid } from '@/lib/id';
import type { Gorev } from '@/lib/types';

export default function Gorevler() {
  const { db, update } = useDb();
  if (!db) return <Loading />;
  const set = (id: string, fn: (g: Gorev) => void) => update((d) => fn(d.gorevler.find((x) => x.id === id)!));
  const add = () => update((d) => d.gorevler.unshift({ id: uid('g'), label: '', title: '', until: '', active: true }));
  const today = new Date().toISOString().slice(0, 10);
  return (
    <>
      <PageHead title="Günün Görevleri" crumb="Sağ alttaki kart"><button className="btn p" onClick={add}><Icon n="plus" size={15} />Görev ekle</button></PageHead>
      <div className="page stack">
        <div className="banner"><Icon n="check" size={16} />Kutunun başlığını kendiniz belirleyebilir, isterseniz bitiş zamanı girerek ekranda geri sayım gösterebilirsiniz. Açık görevler 10 saniyede bir sırayla döner.</div>
        {!db.gorevler.length ? <div className="card"><Empty icon="check" title="Görev yok" text="ör. “Deneme kitapçıkları dağıtılacak · Cumaya kadar”" action={<button className="btn p" onClick={add}><Icon n="plus" size={15} />Görev ekle</button>} /></div> : (
          <div className="card">
            {db.gorevler.map((g) => {
              const expired = g.endDate && g.endDate < today;
              return (
                <div key={g.id} style={{ padding: '14px 0', borderTop: '1px solid var(--line)' }}>
                  <div className="fg" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))', alignItems: 'end' }}>
                    <div className="f"><label>Kutu adı</label><input className="in" value={g.label || ''} placeholder="Günün görevi" onChange={(e) => set(g.id, (x) => { x.label = e.target.value; })} /></div>
                    <div className="f"><label>Görev</label><input className="in" value={g.title} placeholder="ör. Deneme kitapçıkları dağıtılacak" onChange={(e) => set(g.id, (x) => { x.title = e.target.value; })} /></div>
                    <div className="f"><label>Tarih / süre notu</label><input className="in" value={g.until} placeholder="ör. Perşembeye kadar" onChange={(e) => set(g.id, (x) => { x.until = e.target.value; })} /></div>
                    <div className="f"><label>Zamanlayıcı bitişi</label><input className="in" type="datetime-local" value={g.timerUntil || ''} onChange={(e) => set(g.id, (x) => { x.timerUntil = e.target.value || undefined; })} /></div>
                    <div className="f"><label>Görevi gizleme tarihi {expired && <span className="tag g">süresi doldu</span>}</label><input className="in" type="date" value={g.endDate || ''} onChange={(e) => set(g.id, (x) => { x.endDate = e.target.value || undefined; })} /></div>
                    <div style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', gap: 12 }}><div className="f"><label>Ekranda</label><Switch on={g.active} onChange={(v) => set(g.id, (x) => { x.active = v; })} label="Göster" /></div><button className="btn icon d" aria-label="Sil" onClick={() => update((d) => { d.gorevler = d.gorevler.filter((x) => x.id !== g.id); })}><Icon n="trash" size={15} /></button></div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
