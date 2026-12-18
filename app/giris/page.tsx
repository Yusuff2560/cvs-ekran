'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';

function Form() {
  const sp = useSearchParams();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch('/api/giris', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    setBusy(false);
    if (r.ok) location.href = sp.get('sonra') || '/panel';
    else setErr((await r.json()).error || 'Giriş yapılamadı');
  };
  return (
    <div className="pick login">
      <div className="pick-card" style={{ maxWidth: 440 }}>
        <div className="pick-brand"><span className="bm">Ç</span><div><b>Çengel TV</b><small>Yönetim paneli</small></div></div>
        <h1>Giriş</h1>
        <p>Paneli açmak için yönetici şifresini girin.</p>
        <form onSubmit={submit}>
          <input className="in" type="password" autoFocus placeholder="Şifre" value={pw} onChange={(e) => setPw(e.target.value)} />
          {err && <div className="pick-err">{err}</div>}
          <button className="btn p" disabled={busy || !pw} style={{ height: 40 }}>{busy ? 'Kontrol ediliyor…' : 'Giriş yap'}</button>
        </form>
        <p style={{ marginTop: 18, fontSize: 12.5 }}>Yayın ekranı için <a href="/yayin" style={{ color: 'var(--gold-d)', fontWeight: 600 }}>/yayin</a> adresini kullanın; şifre gerekmez.</p>
      </div>
    </div>
  );
}
export default function Login() { return <Suspense><Form /></Suspense>; }
