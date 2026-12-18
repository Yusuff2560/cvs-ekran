'use client';
import { useDb } from '@/components/panel/DbContext';
import { PageHead, Loading, Days, Empty } from '@/components/panel/ui';
import Icon from '@/components/panel/Icon';
import { useNow } from '@/components/useNow';
import { nextProgram } from '@/lib/schedule';
import { uid } from '@/lib/id';

export default function Program() {
  const { db, update } = useDb();
  const now = useNow(30000);
  if (!db) return <Loading />;
  const list = [...db.program].sort((a, b) => a.time.localeCompare(b.time));
  const np = nextProgram(db.program, now);
  const add = () => update((d) => d.program.push({ id: uid('p'), time: '20:00', name: '', place: '', desc: '', days: [] }));
  const set = (id: string, fn: (p: (typeof list)[number]) => void) => update((d) => fn(d.program.find((x) => x.id === id)!));
  return (
    <>
      <PageHead title="Program Akışı" crumb="Alt şeritteki “Sıradaki program” ve geri sayım buradan gelir"><button className="btn p" onClick={add}><Icon n="plus" size={15} />Program ekle</button></PageHead>
      <div className="page stack">
        {np && <div className="banner"><Icon n="clock" size={16} />Şu an ekranda sıradaki program: <b>{np.item.name || '(adsız)'}</b> · {np.item.time}</div>}
        {!list.length ? <div className="card"><Empty icon="cal" title="Program yok" text="Günlük akıştaki etkinlikleri (kahvaltı, etüt, sohbet…) saatleriyle ekleyin. Ekran bir sonraki programa kalan süreyi gösterir; program yoksa bir sonraki namaz vaktini gösterir." action={<button className="btn p" onClick={add}><Icon n="plus" size={15} />Program ekle</button>} /></div> : (
          <div className="card">
            {list.map((p) => (
              <div key={p.id} style={{ borderTop: '1px solid var(--line)', padding: '14px 0' }}>
                <div className="fg" style={{ gridTemplateColumns: '110px minmax(0,1.3fr) minmax(0,1fr) minmax(0,1.3fr) 36px', alignItems: 'end' }}>
                  <div className="f"><label>Saat</label><input className="in" type="time" value={p.time} onChange={(e) => set(p.id, (x) => { x.time = e.target.value; })} /></div>
                  <div className="f"><label>Program adı</label><input className="in" value={p.name} placeholder="ör. Kitap Okuma Saati" onChange={(e) => set(p.id, (x) => { x.name = e.target.value; })} /></div>
                  <div className="f"><label>Yer</label><input className="in" value={p.place} placeholder="ör. Mescit" onChange={(e) => set(p.id, (x) => { x.place = e.target.value; })} /></div>
                  <div className="f"><label>Kısa açıklama</label><input className="in" value={p.desc} placeholder="ör. Toplu okuma ve müzakere" onChange={(e) => set(p.id, (x) => { x.desc = e.target.value; })} /></div>
                  <button className="btn icon d" aria-label="Sil" onClick={() => update((d) => { d.program = d.program.filter((x) => x.id !== p.id); })}><Icon n="trash" size={15} /></button>
                </div>
                <div style={{ marginTop: 10 }}><Days value={p.days} onChange={(v) => set(p.id, (x) => { x.days = v; })} /></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
