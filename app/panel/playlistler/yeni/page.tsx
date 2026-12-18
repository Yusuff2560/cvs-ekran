'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDb } from '@/components/panel/DbContext';
import Icon from '@/components/panel/Icon';
import { Loading } from '@/components/panel/ui';
import { STEP_NAMES, StepBasics, StepWindows, StepBoxes, StepContent, StepSchedule, PlaylistPreview, validate, type SetPl } from '@/components/panel/playlist/Steps';
import { newPlaylist } from '@/lib/defaults';
import type { Playlist } from '@/lib/types';

const TITLES = ['Playlistin adı ne olsun?', 'Kaç pencere olsun?', 'Hangi kutular görünsün?', 'Ana içerikte neler dönsün?', 'Ne zaman ve nerede yayınlansın?'];
const LEADS = [
  'Ad ve açıklama playlist listesinde görünür. Etiketler filtrelemeyi kolaylaştırır.',
  'Hazır bir yerleşim seçin. Sonraki adımda kutuları tek tek açıp kapatabilirsiniz.',
  'Kapattığınız kutunun yerini kalan kutular doldurur. Kutular arasındaki tutamacı sağdaki önizlemede sürükleyerek boyutları değiştirebilirsiniz.',
  'İçerikler sırayla, belirlediğiniz sürelerle döner. Satırları sürükleyerek sıralayın.',
  'Ekranları seçin ve playlistin hangi zamanlarda devreye gireceğini belirleyin.',
];

export default function NewPlaylist() {
  const { db, update } = useDb();
  const router = useRouter();
  const [pl, setPlState] = useState<Playlist>(() => newPlaylist());
  const [step, setStep] = useState(0);
  const [err, setErr] = useState('');
  if (!db) return <Loading />;
  const setPl: SetPl = (fn) => setPlState((p) => { const n = structuredClone(p); fn(n); return n; });

  const finish = (publish: boolean) => {
    const v = validate(pl);
    if (v) { setErr(v); setStep(0); return; }
    const now = new Date().toISOString();
    const final: Playlist = { ...pl, status: publish ? 'published' : 'draft', publishedAt: publish ? now : undefined, updatedAt: now, screenIds: pl.screenIds.length || !publish ? pl.screenIds : pl.screenIds };
    update((d) => d.playlists.push(final));
    router.push(publish ? '/panel/playlistler' : `/panel/playlistler/duzenle?id=${encodeURIComponent(final.id)}`);
  };
  const next = () => {
    if (step === 0) { const v = validate(pl); if (v) { setErr(v); return; } }
    setErr('');
    setStep((s) => Math.min(4, s + 1));
  };
  const Body = [StepBasics, StepWindows, StepBoxes, StepContent, StepSchedule][step];

  return (
    <div className="wiz">
      <div className="wiz-win">
        <div className="wiz-h">
          <span className="bm" style={{ width: 38, height: 38, fontSize: 18 }}><Icon n="list" /></span>
          <div className="ttl"><b>Yeni Playlist</b><small>Adım {step + 1} / 5 · {STEP_NAMES[step]}</small></div>
          <div className="steps">
            {STEP_NAMES.map((n, i) => (
              <span key={n} style={{ display: 'contents' }}>
                {i > 0 && <span className="step-sep" />}
                <button className={`step ${i === step ? 'on' : i < step ? 'done' : ''}`} onClick={() => { if (i === 0 || pl.name.trim()) setStep(i); }}>
                  <span className="n">{i < step ? '✓' : i + 1}</span><span className="l">{n}</span>
                </button>
              </span>
            ))}
          </div>
          <button className="btn sm icon ghost" aria-label="Kapat" onClick={() => router.push('/panel/playlistler')}><Icon n="x" size={16} /></button>
          <span className="prog" style={{ width: `${((step + 1) / 5) * 100}%` }} />
        </div>
        <div className="wiz-b">
          <div className="wiz-l">
            <h2>{TITLES[step]}</h2>
            <p className="lead">{LEADS[step]}</p>
            {err && <div className="banner warn" style={{ marginBottom: 14 }}>{err}</div>}
            <Body pl={pl} setPl={setPl} />
          </div>
          <div className="wiz-r">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: 'var(--ink2)' }}><Icon n="eye" size={16} />Canlı önizleme<span style={{ marginLeft: 'auto', fontWeight: 500 }}>16:9</span></div>
            <PlaylistPreview pl={pl} setPl={setPl} handles={step === 2} />
          </div>
        </div>
        <div className="wiz-f">
          <button className="btn" disabled={step === 0} onClick={() => setStep((s) => s - 1)}><Icon n="back" size={15} />Geri</button>
          <div className="sp" />
          <button className="btn ghost" onClick={() => finish(false)}>Taslak olarak kaydet</button>
          {step < 4 ? <button className="btn p" onClick={next}>Devam<Icon n="arrow" size={15} /></button>
            : <button className="btn p" onClick={() => finish(true)}><Icon n="send" size={15} />Yayınla</button>}
        </div>
      </div>
    </div>
  );
}
