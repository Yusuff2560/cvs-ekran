'use client';
import { useRef, useState, type ReactNode } from 'react';
import Stage from '@/components/Stage';
import Board, { computeRects } from '@/components/Board';
import { boardDataFor } from '@/components/panel/LivePreview';
import { useNow } from '@/components/useNow';
import { useDb } from '../DbContext';
import Icon from '../Icon';
import { Days, Modal, Seg, Switch } from '../ui';
import ContentThumb, { KIND_LABEL } from '../ContentThumb';
import { uploadFile } from '../upload';
import MiniLayout from './MiniLayout';
import PlIcon from './PlIcon';
import { LAYOUT_PRESETS } from '@/lib/defaults';
import { uid } from '@/lib/id';
import { PRAYER_NAMES, PRAYER_ORDER } from '@/lib/prayer';
import type { Content, Layout, LayoutBoxes, Playlist, PrayerKey } from '@/lib/types';

export type SetPl = (fn: (p: Playlist) => void) => void;
export const STEP_NAMES = ['Temel bilgiler', 'Pencere sayısı', 'Kutular', 'İçerik', 'Zamanlama'];

/* ───────── Live preview with drag handles ───────── */

export function PlaylistPreview({ pl, setPl, handles = false, namaz = false, label }: { pl: Playlist; setPl?: SetPl; handles?: boolean; namaz?: boolean; label?: ReactNode }) {
  const { db } = useDb();
  const now = useNow(1000);
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<'v' | 'h' | null>(null);
  if (!db) return null;
  const data = boardDataFor(db, pl);
  data.settings = namaz ? { ...db.settings, namazModeEnabled: true, namazBefore: 24 * 60 } : { ...db.settings, namazModeEnabled: false };
  const { rects, boxes } = computeRects(pl);

  const toCanvas = (e: React.PointerEvent) => {
    const r = ref.current!.closest('.stage')!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 1920, y: ((e.clientY - r.top) / r.height) * 1080 };
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag || !setPl) return;
    const c = toCanvas(e);
    if (drag === 'v') {
      const mainW = Math.round(Math.min(85, Math.max(40, ((c.x - 40 - 14) / (1840 - 28)) * 100)));
      setPl((p) => { p.layout.mainW = mainW; if (p.layout.preset !== 'ozel') p.layout.preset = 'ozel'; });
    } else {
      const bottomH = Math.round(Math.min(380, Math.max(120, 1040 - c.y - 14)));
      setPl((p) => { p.layout.bottomH = bottomH; if (p.layout.preset !== 'ozel') p.layout.preset = 'ozel'; });
    }
  };
  const showV = handles && rects.main && (rects.side || (rects.gorevler && rects.gorevler.x > 100));
  const showH = handles && (rects.countdown || (rects.gorevler && rects.side));
  const vx = rects.main ? rects.main.x + rects.main.w + 14 : 0;
  const hy = rects.countdown ? rects.countdown.y - 14 : rects.gorevler ? rects.gorevler.y - 14 : 0;

  return (
    <div>
      {label}
      <div className="tv-frame">
        <Stage>
          <Board data={data} now={now} preview />
          {(showV || showH) && (
            <div ref={ref} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} onPointerMove={onMove} onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)}>
              {showV && (
                <div className={`drag-v ${drag === 'v' ? 'dragging' : ''}`} style={{ left: vx, top: rects.main!.y, height: 1040 - rects.main!.y, width: 60, marginLeft: -30 }}
                  onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setDrag('v'); }}>
                  <div className="drag-knob" style={{ transform: 'scale(2.4)' }}><Icon n="move" /></div>
                </div>
              )}
              {showH && (
                <div className={`drag-h ${drag === 'h' ? 'dragging' : ''}`} style={{ top: hy, left: 40, width: 1840, height: 60, marginTop: -30 }}
                  onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setDrag('h'); }}>
                  <div className="drag-knob" style={{ transform: 'scale(2.4) rotate(90deg)' }}><Icon n="move" /></div>
                </div>
              )}
            </div>
          )}
        </Stage>
      </div>
      {handles && (
        <div className="stat" style={{ marginTop: 12 }}>
          <span><b>{Object.values(boxes).filter(Boolean).length}</b> kutu açık</span>
          <span>Ana içerik genişliği <b>%{rects.side || rects.gorevler ? pl.layout.mainW : 100}</b></span>
          <span>Alt şerit <b>{rects.countdown || (rects.gorevler && rects.side) ? pl.layout.bottomH + ' px' : '—'}</b></span>
          <button className="btn sm" style={{ marginLeft: 'auto' }} onClick={() => setPl?.((p) => { p.layout.mainW = 68; p.layout.bottomH = 200; })}>Varsayılana dön</button>
        </div>
      )}
    </div>
  );
}

/* ───────── Step 1: basics ───────── */

const ICONS: Playlist['icon'][] = ['moon', 'hourglass', 'star', 'book', 'megaphone', 'image'];
const COLORS: Playlist['color'][] = ['teal', 'gold', 'ink', 'champ'];

export function StepBasics({ pl, setPl }: { pl: Playlist; setPl: SetPl }) {
  const [tag, setTag] = useState('');
  const addTag = () => { const t = tag.trim(); if (t && !pl.tags.includes(t)) setPl((p) => p.tags.push(t)); setTag(''); };
  return (
    <div className="fg">
      <div className="f w"><label>Playlist adı</label><input className="in" autoFocus value={pl.name} placeholder="ör. Akşam Namazı" onChange={(e) => setPl((p) => { p.name = e.target.value; })} /></div>
      <div className="f w"><label>Açıklama</label><textarea className="ta" style={{ minHeight: 64 }} value={pl.description} placeholder="Bu playlist ne zaman ve ne için gösterilecek?" onChange={(e) => setPl((p) => { p.description = e.target.value; })} /></div>
      <div className="f"><label>Simge</label>
        <div className="chips">{ICONS.map((ic) => <button type="button" key={ic} className={`chip ${pl.icon === ic ? 'on' : ''}`} onClick={() => setPl((p) => { p.icon = ic; })}><Icon n={ic} size={16} /></button>)}</div>
      </div>
      <div className="f"><label>Renk</label>
        <div className="chips">{COLORS.map((c) => <button type="button" key={c} aria-label={c} onClick={() => setPl((p) => { p.color = c; })} className={`c-${c}`} style={{ width: 30, height: 30, borderRadius: 8, border: pl.color === c ? '3px solid #fff' : '0', boxShadow: pl.color === c ? '0 0 0 2px var(--gold)' : 'none', cursor: 'pointer' }} />)}</div>
      </div>
      <div className="f w"><label>Etiketler</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {pl.tags.map((t) => <span key={t} className="tag" style={{ cursor: 'pointer' }} onClick={() => setPl((p) => { p.tags = p.tags.filter((x) => x !== t); })}>{t} ×</span>)}
          <input className="in sm" style={{ width: 180 }} placeholder="Etiket ekle, Enter" value={tag} onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} />
        </div>
      </div>
      <div className="f w" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 }}>
        <PlIcon p={pl} /><div><b>{pl.name || 'Adsız playlist'}</b><div className="muted" style={{ fontSize: 12.5 }}>{pl.description || 'Açıklama yok'}</div></div>
      </div>
    </div>
  );
}

/* ───────── Step 2: window count ───────── */

const PRESETS: [Layout['preset'], string, string][] = [
  ['tek', 'Tek pencere', 'Sadece ana içerik'],
  ['iki', 'İki pencere', 'Ana içerik + vazifeler'],
  ['uc', 'Üç pencere', 'Ana içerik, vazifeler, geri sayım'],
  ['standart', 'Standart', 'Tüm kutular (önerilen)'],
  ['ozel', 'Özel', 'Kutuları kendiniz seçin'],
];

export function StepWindows({ pl, setPl }: { pl: Playlist; setPl: SetPl }) {
  return (
    <div className="preset-grid">
      {PRESETS.map(([k, t, s]) => {
        const demo = { layout: { ...pl.layout, preset: k, boxes: k === 'ozel' ? pl.layout.boxes : { ...LAYOUT_PRESETS[k] } } };
        return (
          <button type="button" key={k} className={`preset ${pl.layout.preset === k ? 'on' : ''}`}
            onClick={() => setPl((p) => { p.layout.preset = k; if (k !== 'ozel') p.layout.boxes = { ...LAYOUT_PRESETS[k] }; })}>
            <MiniLayout pl={demo} width={999} />
            <b>{t}</b><small>{s}</small>
          </button>
        );
      })}
    </div>
  );
}

/* ───────── Step 3: boxes ───────── */

const BOXES: [keyof LayoutBoxes, string, string, string][] = [
  ['topbar', 'Üst bar', 'Kurum adı, tarih, saat ve sıradaki vakit', 'text'],
  ['main', 'Ana içerik', 'Duyuru, görsel, video ve geri sayımlar', 'play'],
  ['vazife', 'Günün vazifeleri', 'Nöbet, yemekhane, imam ve müezzin kartları', 'duty'],
  ['countdown', 'Sıradaki program / geri sayım', 'Programa veya vakte kalan süre', 'clock'],
  ['note', 'Hatırlatma notu', 'Vazifelerin altında kısa not', 'note'],
  ['gorevler', 'Günün görevleri', 'Görev adı, tarih ve süre', 'check'],
];

export function StepBoxes({ pl, setPl }: { pl: Playlist; setPl: SetPl }) {
  const { rects } = computeRects(pl);
  const dim = (k: string) => {
    const r = k === 'main' ? rects.main : k === 'countdown' ? rects.countdown : k === 'gorevler' ? rects.gorevler : k === 'vazife' || k === 'note' ? rects.side : null;
    if (k === 'topbar') return pl.layout.boxes.topbar ? '%100 × %7' : '';
    return r ? `%${Math.round((r.w / 1920) * 100)} × %${Math.round((r.h / 1080) * 100)}` : '';
  };
  return (
    <>
      <div className="box-list">
        {BOXES.map(([k, t, s, ic]) => (
          <div className="box-item" key={k}>
            <span className="bi"><Icon n={ic} size={16} /></span>
            <div><b>{t}</b><small>{s}</small></div>
            <span className="dim">{pl.layout.boxes[k] ? dim(k) : 'Kapalı'}</span>
            <Switch label={t} on={pl.layout.boxes[k]} onChange={(v) => setPl((p) => {
              if (k === 'main' && !v) return; // ana içerik her zaman açık
              p.layout.boxes[k] = v; p.layout.preset = 'ozel';
            })} />
          </div>
        ))}
      </div>
      <p className="muted" style={{ fontSize: 12.5, marginTop: 12 }}>Kapattığınız kutunun yerini kalan kutular doldurur. Sağdaki önizlemede kutular arasındaki tutamaçları sürükleyerek boyutları değiştirebilirsiniz. Ana içerik her zaman açıktır.</p>
    </>
  );
}

/* ───────── Step 4: content ───────── */

export function StepContent({ pl, setPl }: { pl: Playlist; setPl: SetPl }) {
  const [zone, setZone] = useState<'items' | 'sideItems' | 'bottomItems'>('items');
  const selectedPlaylist = { ...pl, items: pl[zone] || [] };
  const setSelected: SetPl = (change) => setPl(current => {
    const draft = { ...current, items: [...(current[zone] || [])] };
    change(draft);
    current[zone] = draft.items;
    current.note = draft.note;
    if (zone === 'sideItems' && draft.items.length) current.layout.boxes.vazife = true;
    if (zone === 'bottomItems' && draft.items.length) current.layout.boxes.gorevler = true;
  });
  return <>
    <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
      {([['items', 'Büyük alan'], ['sideItems', 'Sağ üst kutu'], ['bottomItems', 'Sağ alt kutu']] as const).map(([key, title]) => <button key={key} className={`btn ${zone === key ? 'p' : ''}`} onClick={() => setZone(key)}>{title}</button>)}
    </div>
    <p className="muted">Her kutu kendi içerik sırasını ve sürelerini kullanır. Sağ kutuların listesi boşsa mevcut vazife/görev görünümü kullanılır. Program akışı ayrı çalışmaya devam eder.</p>
    <StepContentList key={zone} pl={selectedPlaylist} setPl={setSelected} side={zone !== 'items'} />
  </>;
}

function StepContentList({ pl, setPl, side }: { pl: Playlist; setPl: SetPl; side: boolean }) {
  const { db } = useDb();
  const [pick, setPick] = useState(false);
  const [dragI, setDragI] = useState<number | null>(null);
  const [overI, setOverI] = useState<number | null>(null);
  if (!db) return null;
  const total = pl.items.reduce((a, i) => a + i.duration, 0);
  const move = (from: number, to: number) => setPl((p) => { const [x] = p.items.splice(from, 1); p.items.splice(to, 0, x); });
  return (
    <>
      <div className="ch" style={{ marginBottom: 6 }}>
        <h2>İçerik sırası</h2><span className="sub">sırayla döner · toplam döngü {Math.floor(total / 60)} dk {total % 60} sn</span>
        <div className="r"><button className="btn sm" onClick={() => setPick(true)}><Icon n="plus" size={14} />İçerik ekle</button></div>
      </div>
      <div className="box-list" style={{ padding: '0 10px' }}>
        {!pl.items.length && <div className="empty" style={{ padding: 26 }}>Henüz içerik eklenmedi. “İçerik ekle” ile kütüphaneden seçin veya yeni dosya yükleyin.</div>}
        <div className="items">
          {pl.items.map((it, i) => {
            const c = db.contents.find((x) => x.id === it.contentId);
            if (!c) return null;
            return (
              <div key={it.id} className={`item ${overI === i && dragI !== i ? 'drag-over' : ''}`} draggable
                onDragStart={() => setDragI(i)} onDragOver={(e) => { e.preventDefault(); setOverI(i); }} onDragEnd={() => { setDragI(null); setOverI(null); }}
                onDrop={(e) => { e.preventDefault(); if (dragI !== null && dragI !== i) move(dragI, i); setDragI(null); setOverI(null); }}>
                <span className="handle" title="Sürükleyerek sırala"><Icon n="grip" size={16} /></span>
                <span className="muted hide-sm" style={{ fontVariantNumeric: 'tabular-nums' }}>{i + 1}</span>
                <ContentThumb c={c} />
                <div className="nm"><b style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</b><small className="muted">{KIND_LABEL[c.kind]}{it.fullscreen ? ' · tam ekran' : ''}</small></div>
                <span className="dur">
                  <input type="number" min={3} value={it.duration} onChange={(e) => setPl((p) => { p.items[i].duration = Math.max(3, Number(e.target.value) || 3); })} /><span>sn</span>
                  <button onClick={() => setPl((p) => { p.items[i].duration = Math.max(3, p.items[i].duration - 5); })}>−</button>
                  <button onClick={() => setPl((p) => { p.items[i].duration += 5; })}>+</button>
                </span>
                <select className="sel hide-sm" style={{ width: 150, height: 32 }} value={it.transition} onChange={(e) => setPl((p) => { p.items[i].transition = e.target.value as any; })}>
                  <option value="fade">Yumuşak geçiş</option><option value="slide">Kaydırma</option><option value="none">Geçişsiz</option>
                </select>
                {!side && <label className="hide-sm" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--ink2)' }} title="Bu içerik oynarken tüm ekranı kaplar">
                  <Switch label="Tam ekran" on={!!it.fullscreen} onChange={(v) => setPl((p) => { p.items[i].fullscreen = v; })} />Tam ekran
                </label>}
                <span style={{ display: 'flex', gap: 2 }}>
                  <button className="btn sm icon ghost" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label="Yukarı"><Icon n="up" size={14} /></button>
                  <button className="btn sm icon ghost" disabled={i === pl.items.length - 1} onClick={() => move(i, i + 1)} aria-label="Aşağı"><Icon n="down" size={14} /></button>
                  <button className="btn sm icon ghost d" onClick={() => setPl((p) => { p.items.splice(i, 1); })} aria-label="Kaldır"><Icon n="trash" size={14} /></button>
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="fg" style={{ marginTop: 20 }}>
        <div className="f w"><label>Hatırlatma notu</label><input className="in" value={pl.note} placeholder={db.settings.defaultNote || 'ör. Çamaşırhane bu akşam 21:00’de kapanacaktır.'} onChange={(e) => setPl((p) => { p.note = e.target.value; })} />
          <span className="hint">Boş bırakılırsa Genel Ayarlar’daki varsayılan not gösterilir. Vazifeler, görevler ve program akışı kendi sekmelerinden otomatik gelir.</span></div>
      </div>
      {pick && <ContentPicker onClose={() => setPick(false)} onPick={(ids) => setPl((p) => { ids.forEach((id) => { const c = db.contents.find((x) => x.id === id); p.items.push({ id: uid('it'), contentId: id, duration: c?.kind === 'video' ? 30 : 15, transition: 'fade' }); }); })} />}
    </>
  );
}

export function ContentPicker({ onClose, onPick }: { onClose: () => void; onPick: (ids: string[]) => void }) {
  const { db, update, toast } = useDb();
  const [sel, setSel] = useState<string[]>([]);
  const [busy, setBusy] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  if (!db) return null;
  const onFiles = async (files: FileList) => {
    const added: string[] = [];
    for (const [i, f] of Array.from(files).entries()) {
      setBusy(`Yükleniyor ${i + 1}/${files.length}`);
      try {
        const r = await uploadFile(f);
        const c: Content = { id: uid('c'), kind: f.type.startsWith('video/') ? 'video' : 'image', name: f.name.replace(/\.[^.]+$/, ''), url: r.url, size: r.size, mime: r.mime, createdAt: new Date().toISOString() };
        update((d) => d.contents.push(c));
        added.push(c.id);
      } catch (e) { toast((e as Error).message); }
    }
    setBusy('');
    setSel((s) => [...s, ...added]);
  };
  const list = [...db.contents].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Modal wide title="İçerik ekle" sub="Kütüphaneden bir veya birden fazla içerik seçin." onClose={onClose}
      footer={<>
        <button className="btn" style={{ marginRight: 'auto' }} onClick={() => fileRef.current?.click()}><Icon n="upload" size={14} />{busy || 'Yeni dosya yükle'}</button>
        <input ref={fileRef} type="file" hidden multiple accept="image/*,video/*" onChange={(e) => { if (e.target.files) onFiles(e.target.files); e.target.value = ''; }} />
        <button className="btn" onClick={onClose}>Vazgeç</button>
        <button className="btn p" disabled={!sel.length} onClick={() => { onPick(sel); onClose(); }}>{sel.length ? `${sel.length} içerik ekle` : 'Ekle'}</button>
      </>}>
      {!list.length && <div className="empty">Kütüphane boş. Dosya yükleyin ya da İçerikler sayfasında duyuru oluşturun.</div>}
      <div className="mgrid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))' }}>
        {list.map((c) => {
          const on = sel.includes(c.id);
          return (
            <div key={c.id} className={`mcard ${on ? 'sel' : ''}`} style={{ cursor: 'pointer' }} onClick={() => setSel((s) => (on ? s.filter((x) => x !== c.id) : [...s, c.id]))}>
              <ContentThumb c={c} className="mt" />
              <div className="mi"><div style={{ minWidth: 0 }}><b>{c.name}</b><small>{KIND_LABEL[c.kind]}</small></div>{on && <span className="tag" style={{ marginLeft: 'auto' }}>{sel.indexOf(c.id) + 1}</span>}</div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/* ───────── Step 5: schedule ───────── */

export function StepSchedule({ pl, setPl }: { pl: Playlist; setPl: SetPl }) {
  const { db } = useDb();
  if (!db) return null;
  const sc = pl.schedule;
  return (
    <div className="fg">
      <div className="f w"><label>Hangi ekranlarda gösterilsin?</label>
        {!db.screens.length && <span className="hint">Önce “Yayın Ekranları” sayfasından ekran ekleyin.</span>}
        <div className="chips">
          {db.screens.map((s) => {
            const on = pl.screenIds.includes(s.id);
            return <button type="button" key={s.id} className={`chip ${on ? 'on' : ''}`} onClick={() => setPl((p) => { p.screenIds = on ? p.screenIds.filter((x) => x !== s.id) : [...p.screenIds, s.id]; })}><Icon n="tv" size={14} /> {s.name}</button>;
          })}
        </div>
      </div>
      <div className="f w"><label>Ne zaman gösterilsin?</label>
        <Seg value={sc.mode} onChange={(v) => setPl((p) => { p.schedule.mode = v; })} options={[['always', 'Sürekli'], ['time', 'Gün ve saat'], ['namaz', 'Namaz vakti modu']]} />
        <span className="hint">
          {sc.mode === 'always' && 'Başka zamanlanmış playlist yokken sürekli gösterilir. Aynı anda birden fazla aktif playlist varsa sırayla döner (Genel Ayarlar’da süre).'}
          {sc.mode === 'time' && 'Seçilen günlerde, belirtilen saat aralığında gösterilir.'}
          {sc.mode === 'namaz' && 'Seçilen vakitlerde ezan vaktinden itibaren gösterilir ve o sırada yayında olan playlistin önüne geçer.'}
        </span>
      </div>
      {sc.mode !== 'always' && <div className="f w"><label>Günler</label><Days value={sc.days.length === 7 ? [] : sc.days} onChange={(v) => setPl((p) => { p.schedule.days = v; })} /></div>}
      {sc.mode === 'time' && (<>
        <div className="f"><label>Başlangıç</label><input className="in" type="time" value={sc.start} onChange={(e) => setPl((p) => { p.schedule.start = e.target.value; })} /></div>
        <div className="f"><label>Bitiş</label><input className="in" type="time" value={sc.end} onChange={(e) => setPl((p) => { p.schedule.end = e.target.value; })} /></div>
      </>)}
      {sc.mode === 'namaz' && (<>
        <div className="f w"><label>Vakitler</label>
          <div className="chips">{PRAYER_ORDER.filter((k) => k !== 'gunes').map((k) => {
            const on = sc.prayers.includes(k);
            return <button type="button" key={k} className={`chip ${on ? 'on' : ''}`} onClick={() => setPl((p) => { p.schedule.prayers = on ? p.schedule.prayers.filter((x) => x !== k) : [...p.schedule.prayers, k as PrayerKey]; })}>{PRAYER_NAMES[k]}</button>;
          })}</div>
        </div>
        <div className="f"><label>Ezandan kaç dakika önce başlasın?</label><input className="in" type="number" min={0} value={sc.before} onChange={(e) => setPl((p) => { p.schedule.before = Math.max(0, Number(e.target.value) || 0); })} /></div>
        <div className="f"><label>Kaç dakika gösterilsin?</label><input className="in" type="number" min={1} value={sc.duration} onChange={(e) => setPl((p) => { p.schedule.duration = Math.max(1, Number(e.target.value) || 1); })} /></div>
      </>)}
    </div>
  );
}

export function validate(pl: Playlist): string | null {
  if (!pl.name.trim()) return 'Playlist adı girin.';
  return null;
}
