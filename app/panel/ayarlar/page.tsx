'use client';
import { useDb } from '@/components/panel/DbContext';
import { PageHead, Loading } from '@/components/panel/ui';

export default function Ayarlar() {
  const { db, update, storage, blob } = useDb();
  if (!db) return <Loading />;
  const s = db.settings;
  return (
    <>
      <PageHead title="Genel Ayarlar" />
      <div className="page grid2">
        <div className="card">
          <div className="ch"><h2>Yayın ekranı</h2></div>
          <div className="fg">
            <div className="f w"><label>Kurum / ekran adı</label><input className="in" value={s.orgName} onChange={(e) => update((d) => { d.settings.orgName = e.target.value; })} /><span className="hint">Üst şeritte büyük harflerle görünür.</span></div>
            <div className="f w"><label>Varsayılan hatırlatma notu</label><input className="in" value={s.defaultNote} placeholder="Playlistte not yoksa bu gösterilir" onChange={(e) => update((d) => { d.settings.defaultNote = e.target.value; })} /></div>
            <div className="f"><label>Playlist dönüş süresi (dk)</label><input className="in" type="number" min={1} value={s.rotateMinutes} onChange={(e) => update((d) => { d.settings.rotateMinutes = Math.max(1, Number(e.target.value) || 1); })} /><span className="hint">Aynı anda birden fazla playlist aktifse bu süreyle sırayla döner.</span></div>
            <div className="f"><label>Vazife kartı dönüşü (sn)</label><input className="in" type="number" min={5} value={s.vazifeRotateSeconds} onChange={(e) => update((d) => { d.settings.vazifeRotateSeconds = Math.max(5, Number(e.target.value) || 5); })} /></div>
          </div>
        </div>
        <div className="card">
          <div className="ch"><h2>Sistem</h2></div>
          <div className="kv">
            <div><div className="k">Veri deposu</div><div className="v">{storage}</div></div>
            <div><div className="k">Medya deposu</div><div className="v">{blob ? 'Cloudflare R2' : 'Bağlı değil'}</div></div>
            <div><div className="k">Veri sürümü</div><div className="v">{db.version} · {new Date(db.updatedAt).toLocaleString('tr-TR')}</div></div>
            <div><div className="k">Panel şifresi</div><div className="v" style={{ fontWeight: 500 }}>Cloudflare Pages proje ayarlarındaki <code>ADMIN_PASSWORD</code> değişkeninden değiştirilir.</div></div>
            <div><div className="k">Yedek</div><div className="v"><button className="btn sm" onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' })); a.download = `cengel-tv-yedek-${new Date().toISOString().slice(0, 10)}.json`; a.click(); }}>Verileri JSON olarak indir</button></div></div>
          </div>
        </div>
      </div>
    </>
  );
}
