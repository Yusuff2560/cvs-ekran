'use client';
import { useState } from 'react';
import { useDb } from '@/components/panel/DbContext';
import { PageHead, Loading, Switch } from '@/components/panel/ui';
import Icon from '@/components/panel/Icon';
import LivePreview from '@/components/panel/LivePreview';
import { useNow } from '@/components/useNow';
import { prayerClock, prayerDateKey, prayerTimes, PRAYER_ORDER, PRAYER_NAMES, validPrayerClock } from '@/lib/prayer';
import type { Settings } from '@/lib/types';
import { CITIES } from '@/lib/cities';
import { uid } from '@/lib/id';

type Calendar = NonNullable<Settings['prayerCalendar']>;

export default function Namaz() {
  const { db, update } = useDb();
  const now = useNow(1000);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [edit, setEdit] = useState<{ calendar: Calendar; day: string; times: Calendar['days'][string] } | null>(null);
  if (!db) return <Loading />;
  const s = db.settings;
  const city = s.cityName;
  const today = prayerDateKey(now);
  const calendar = s.prayerCalendar?.city === city ? s.prayerCalendar : undefined;
  const sourced = !!calendar?.days[today];
  const source = s.programPrayerTimes ? 'Program akışındaki namaz saatleri' : sourced ? calendar?.manual?.[today] ? 'Manuel' : 'Fazilet Takvimi' : 'Konuma göre hesaplanan vakitler';
  const times = prayerTimes(s, now);
  const nextKey = times.find((t) => t.time > now)?.key;
  const preview = db.playlists.find((p) => p.status === 'published') || null;
  const startEdit = (data: Calendar, day: string) =>
    setEdit({ calendar: data, day, times: { ...(data.manual?.[day] ?? data.days[day]) } });

  async function loadFazilet(manual: boolean) {
    setError('');
    setNotice('');
    if (manual && calendar?.days[today]) {
      startEdit(calendar, today);
      return;
    }
    setEdit(null);
    setBusy(true);
    try {
      const response = await fetch('/api/admin/namaz-vakitleri?sehir=' + encodeURIComponent(city), { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Vakitler alınamadı.');
      const daily = prayerDateKey(new Date());
      if (!data.days?.[daily]) throw new Error('Bugünün Fazilet vakitleri alınamadı.');
      if (manual) startEdit({ ...data, manual: calendar?.manual }, daily);
      else {
        update(d => { if (d.settings.cityName === city) { d.settings.prayerCalendar = data; delete d.settings.programPrayerTimes; } });
        setNotice('Fazilet vakitleri yenilendi. Manuel saatlerin yerini Fazilet saatleri aldı.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Vakitler alınamadı.');
    } finally {
      setBusy(false);
    }
  }

  function saveManual() {
    if (!edit || edit.calendar.city !== city) return;
    const values = PRAYER_ORDER.map(key => edit.times[key]);
    if (!values.every((value, index) => validPrayerClock(value) && (index === 0 || value > values[index - 1]))) {
      setError('Altı vakti de doldurun. Saatler imsakla başlayarak artan sırada olmalı.');
      return;
    }
    update(d => {
      if (d.settings.cityName !== city) return;
      delete d.settings.programPrayerTimes;
      d.settings.prayerCalendar = {
        ...edit.calendar,
        manual: { ...edit.calendar.manual, [edit.day]: edit.times },
      };
    });
    setEdit(null);
    setError('');
    setNotice('Manuel vakitler uygulandı.');
  }
  return (
    <>
      <PageHead title="Namaz Vakitleri" crumb={`${city} · ${source}`}>
        <button type="button" className="btn p" disabled={busy} onClick={() => void loadFazilet(false)}>{busy ? 'Vakitler alınıyor…' : 'Faziletten Bilgi Çek'}</button>
        <button type="button" className="btn" disabled={busy} onClick={() => void loadFazilet(true)}>Manuel ayarla</button>
      </PageHead>
      <div className="page grid2">
        <div className="stack">
          <div className="card">
            <div className="ch"><h2>Bugünün vakitleri</h2><span className="sub">{now.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', weekday: 'long' })}</span></div>
            <div className="ptimes">{times.map((t) => <div key={t.key} className={t.key === nextKey ? 'on' : ''}><span>{t.name}</span><b>{prayerClock(t.time)}</b></div>)}</div>
            {!sourced && !s.programPrayerTimes && <p className="muted">Bugün için kayıtlı Fazilet vakti yok. “Faziletten Bilgi Çek” ile takvimi yenileyebilirsiniz.</p>}
            {notice && <p role="status">{notice}</p>}
            {error && <p role="alert">{error}</p>}
            {edit && edit.calendar.city === city && <form className="prayer-editor" onSubmit={e => { e.preventDefault(); saveManual(); }}>
              <div className="ch">
                <h2>Vakitleri düzenle</h2>
                <select className="sel sm" aria-label="Vakit tarihi" value={edit.day} onChange={e => { setError(''); startEdit(edit.calendar, e.target.value); }}>
                  {Object.keys(edit.calendar.days).sort().filter(day => day >= today || day === edit.day).map(day => (
                    <option key={day} value={day}>{day.split('-').reverse().join('.')}</option>
                  ))}
                </select>
              </div>
              <div className="ptimes">{PRAYER_ORDER.map(key => (
                <div key={key}><label>
                  <span>{PRAYER_NAMES[key]}</span>
                  <input required className="in sm" type="time" value={edit.times[key]} onChange={e => {
                    const value = e.target.value;
                    setEdit({ ...edit, times: { ...edit.times, [key]: value } });
                  }} />
                </label></div>
              ))}</div>
              <div className="prayer-editor-actions">
                <button type="button" className="btn" onClick={() => { setEdit(null); setError(''); }}>Vazgeç</button>
                <button type="submit" className="btn p">Vakitleri kaydet</button>
              </div>
            </form>}
          </div>
          <div className="card">
            <div className="ch"><h2>Konum</h2></div>
            <div className="fg">
              <div className="f w"><label>Şehir</label>
                <select className="sel" disabled={busy} value={CITIES.some((c) => c[0] === s.cityName) ? s.cityName : ''} onChange={(e) => { const c = CITIES.find((x) => x[0] === e.target.value); if (c) { setEdit(null); setNotice(''); setError(''); update((d) => { d.settings.cityName = c[0]; d.settings.lat = c[1]; d.settings.lng = c[2]; }); } }}>
                  <option value="">Özel konum</option>
                  {CITIES.map((c) => <option key={c[0]} value={c[0]}>{c[0]}</option>)}
                </select>
              </div>
              <div className="f"><label>Enlem</label><input className="in" type="number" step="0.0001" value={s.lat} onChange={(e) => update((d) => { d.settings.lat = Number(e.target.value); })} /></div>
              <div className="f"><label>Boylam</label><input className="in" type="number" step="0.0001" value={s.lng} onChange={(e) => update((d) => { d.settings.lng = Number(e.target.value); })} /></div>
              <div className="f w"><label>Konum adı (ekranda görünmez)</label><input className="in" disabled={busy} value={s.cityName} onChange={(e) => { setEdit(null); setNotice(''); setError(''); update((d) => { d.settings.cityName = e.target.value; }); }} /></div>
            </div>
            <div className="lab" style={{ margin: '16px 0 8px' }}>Hesaplanan vakitler için dakika düzeltmesi (+/−)</div>
            <div className="ptimes">
              {PRAYER_ORDER.map((k) => (
                <div key={k}><span>{PRAYER_NAMES[k]}</span><input className="in sm" style={{ textAlign: 'center', marginTop: 4 }} type="number" value={s.offsets[k]} onChange={(e) => update((d) => { d.settings.offsets[k] = Number(e.target.value) || 0; })} /></div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="ch"><h2>Namaz vakti modu</h2><div className="r"><Switch on={s.namazModeEnabled} onChange={(v) => update((d) => { d.settings.namazModeEnabled = v; })} label="Namaz vakti modu" /></div></div>
            <p className="muted" style={{ fontSize: 12.5, marginTop: -6 }}>Vakte belirlenen süre kala ekranlar tam ekran geri sayıma geçer. O vakte özel bir playlist yayındaysa playlist gösterilir.</p>
            <div className="fg">
              <div className="f"><label>Vakte kaç dakika kala başlasın?</label><input className="in" type="number" min={1} value={s.namazBefore} onChange={(e) => update((d) => { d.settings.namazBefore = Math.max(1, Number(e.target.value) || 1); })} /></div>
              <div className="f"><label>Vakit girdikten sonra kaç dakika kalsın?</label><input className="in" type="number" min={0} value={s.namazAfter} onChange={(e) => update((d) => { d.settings.namazAfter = Math.max(0, Number(e.target.value) || 0); })} /></div>
              <div className="f w"><label>Alt mesaj</label><input className="in" value={s.namazMessage} onChange={(e) => update((d) => { d.settings.namazMessage = e.target.value; })} /></div>
            </div>
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <div className="ch"><h2>Namaz modu önizlemesi</h2></div>
            <LivePreview db={db} playlist={preview} forceNamaz />
          </div>
          <div className="card">
            <div className="ch"><h2>Günün sözü / hadis</h2>
              <div className="r"><button className="btn sm" onClick={() => update((d) => { d.sozler.push({ id: uid('s'), text: '', source: '' }); })}><Icon n="plus" size={14} />Söz ekle</button></div></div>
            {db.sozler.map((z, i) => (
              <div key={z.id} style={{ borderTop: i ? '1px solid var(--line)' : 0, padding: '10px 0', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 36px', gap: 8 }}>
                <div className="stack" style={{ gap: 6 }}>
                  <textarea className="ta" style={{ minHeight: 60 }} placeholder="Söz veya hadis metni" value={z.text} onChange={(e) => update((d) => { d.sozler[i].text = e.target.value; })} />
                  <input className="in sm" placeholder="Kaynak (ör. Hadis-i Şerif, Buhârî)" value={z.source} onChange={(e) => update((d) => { d.sozler[i].source = e.target.value; })} />
                </div>
                <button className="btn icon d" aria-label="Sil" onClick={() => update((d) => { d.sozler.splice(i, 1); })}><Icon n="trash" size={15} /></button>
              </div>
            ))}
            {!db.sozler.length && <div className="muted">Henüz söz eklenmedi.</div>}
          </div>
        </div>
      </div>
    </>
  );
}
