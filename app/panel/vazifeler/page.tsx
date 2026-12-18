'use client';
import { useDb } from '@/components/panel/DbContext';
import { PageHead, Loading, Days, confirmDelete } from '@/components/panel/ui';
import Icon from '@/components/panel/Icon';
import { DAY_NAMES } from '@/lib/defaults';
import { uid } from '@/lib/id';
import type { DutyCard } from '@/lib/types';

export default function Vazifeler() {
  const { db, update } = useDb();
  if (!db) return <Loading />;
  const set = (id: string, fn: (c: DutyCard) => void) => update((d) => fn(d.dutyCards.find((x) => x.id === id)!));
  const add = () => update((d) => d.dutyCards.push({ id: uid('dc'), title: 'Yeni kart', days: [], rows: [{ id: uid('r'), time: '', label: '', names: '' }] }));
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <>
      <PageHead title="Vazifeler" crumb="Sağdaki koyu turkuaz kart"><button className="btn p" onClick={add}><Icon n="plus" size={15} />Kart ekle</button></PageHead>
      <div className="page grid2">
        <div className="stack">
          <div className="banner"><Icon n="duty" size={16} />Her kart ekranda ayrı bir sayfa olarak {db.settings.vazifeRotateSeconds} saniyede bir döner (ör. Nöbet, Yemekhane, Temizlik). Gün seçerseniz kart sadece o günlerde görünür.</div>
          {db.dutyCards.map((c) => (
            <div className="card" key={c.id}>
              <div className="ch">
                <input className="in" style={{ maxWidth: 320, fontWeight: 600, fontSize: 15 }} value={c.title} onChange={(e) => set(c.id, (x) => { x.title = e.target.value; })} />
                <div className="r"><button className="btn sm d" onClick={() => { if (confirmDelete(`“${c.title}” kartı`)) update((d) => { d.dutyCards = d.dutyCards.filter((x) => x.id !== c.id); }); }}><Icon n="trash" size={14} />Kartı sil</button></div>
              </div>
              <div style={{ marginBottom: 14 }}><Days value={c.days} onChange={(v) => set(c.id, (x) => { x.days = v; })} /></div>
              <div className="dutyrow lab"><span>Saat / etiket</span><span className="lb">Vazife</span><span>Kişi(ler)</span><span /></div>
              {c.rows.map((r, i) => (
                <div className="dutyrow" key={r.id}>
                  <input className="in" value={r.time} placeholder="06:30" onChange={(e) => set(c.id, (x) => { x.rows[i].time = e.target.value; })} />
                  <input className="in lb" value={r.label} placeholder="Sabah Nöbeti" onChange={(e) => set(c.id, (x) => { x.rows[i].label = e.target.value; })} />
                  <input className="in" value={r.names} placeholder="Ahmet Yılmaz" onChange={(e) => set(c.id, (x) => { x.rows[i].names = e.target.value; })} />
                  <button className="btn sm icon ghost d" aria-label="Satırı sil" onClick={() => set(c.id, (x) => { x.rows.splice(i, 1); })}><Icon n="x" size={14} /></button>
                </div>
              ))}
              <button className="btn sm" onClick={() => set(c.id, (x) => { x.rows.push({ id: uid('r'), time: '', label: '', names: '' }); })}><Icon n="plus" size={14} />Satır ekle</button>
              {c.rows.length > 6 && <p className="muted" style={{ fontSize: 12.5 }}>Not: kart yüksekliğine göre ilk 5–6 satır gösterilir. Fazlası için ikinci bir kart açın.</p>}
            </div>
          ))}
        </div>
        <div className="stack">
          <div className="card">
            <div className="ch"><h2>İmam ve müezzin</h2><span className="sub">Haftalık</span></div>
            <p className="muted" style={{ fontSize: 12.5, marginTop: -6 }}>Girilen gün için vazifeler kartında ayrı bir sayfa olarak, namaz vakti modunda da sağ tarafta gösterilir.</p>
            <div className="imamrow lab"><span>Gün</span><span>İmam</span><span>Müezzin</span></div>
            {order.map((day) => {
              const r = db.imams.find((x) => x.day === day)!;
              return (
                <div className="imamrow" key={day}>
                  <b style={{ fontSize: 13 }}>{DAY_NAMES[day]}</b>
                  <input className="in" value={r.imam} placeholder="İmam" onChange={(e) => update((d) => { d.imams.find((x) => x.day === day)!.imam = e.target.value; })} />
                  <input className="in" value={r.muezzin} placeholder="Müezzin" onChange={(e) => update((d) => { d.imams.find((x) => x.day === day)!.muezzin = e.target.value; })} />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
