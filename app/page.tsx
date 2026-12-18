import Link from 'next/link';

export default function Home() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#f7f5f0' }}>
      <div style={{ textAlign: 'center' }}>
        <h1>Çengel TV</h1>
        <p>Yayın ekranını açın veya yönetim paneline giriş yapın.</p>
        <p><Link href="/yayin/">Yayın ekranı</Link> · <Link href="/giris/">Yönetim paneli</Link></p>
      </div>
    </main>
  );
}
