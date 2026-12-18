'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DbProvider, useDb } from '@/components/panel/DbContext';
import Icon from '@/components/panel/Icon';
import CengelAI from '@/components/panel/CengelAI';

function Side({ open, close }: { open: boolean; close: () => void }) {
  const path = usePathname();
  const { db } = useDb();
  const nav: [string, string, string, number | undefined][] = [
    ['/panel', 'home', 'Genel Bakış', undefined],
    ['/panel/ekranlar', 'tv', 'Yayın Ekranları', db?.screens.length],
    ['/panel/playlistler', 'list', 'Playlistler', db?.playlists.length],
    ['/panel/icerikler', 'image', 'İçerikler', db?.contents.length],
    ['/panel/program', 'cal', 'Program Akışı', db?.program.length],
    ['/panel/vazifeler', 'duty', 'Vazifeler', db?.dutyCards.length],
    ['/panel/gorevler', 'check', 'Günün Görevleri', db?.gorevler.filter((g) => g.active).length],
    ['/panel/namaz', 'moon', 'Namaz Vakitleri', undefined],
  ];
  const isOn = (h: string) => (h === '/panel' ? path === h : path.startsWith(h));
  return (
    <aside className={`side ${open ? 'open' : ''}`} onClick={close}>
      <div className="brand"><span className="bm">Ç</span><div><b>{db?.settings.orgName || 'Çengel TV'}</b><small>Yönetim paneli</small></div></div>
      {nav.map(([h, ic, l, c]) => (
        <Link key={h} href={h} className={`nav ${isOn(h) ? 'on' : ''}`}><Icon n={ic} />{l}{c !== undefined && <span className="c">{c}</span>}</Link>
      ))}
      <div className="sec">Ayarlar</div>
      <Link href="/panel/ayarlar" className={`nav ${isOn('/panel/ayarlar') ? 'on' : ''}`}><Icon n="gear" />Genel Ayarlar</Link>
      <a href="/yayin" target="_blank" className="nav"><Icon n="ext" />Yayın ekranını aç</a>
      <div className="user">
        <span className="av">YN</span><div><b>Yönetici</b><small>Yurt idaresi</small></div>
        <button className="btn sm icon ghost" title="Çıkış yap" onClick={async () => { await fetch('/api/cikis', { method: 'POST' }); location.href = '/giris'; }}><Icon n="out" size={16} /></button>
      </div>
    </aside>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <DbProvider>
      <div className="app">
        <Side open={open} close={() => setOpen(false)} />
        <div style={{ minWidth: 0 }}>
          <div className="mobile-top"><button className="btn sm icon" onClick={() => setOpen(true)} aria-label="Menü"><Icon n="menu" size={16} /></button><b className="serif" style={{ fontSize: 20 }}>Çengel TV</b></div>
          <main className="main">{children}</main>
        </div>
      </div>
      <CengelAI />
    </DbProvider>
  );
}
