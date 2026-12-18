import type { Metadata, Viewport } from 'next';
import { Inter, Cormorant_Garamond, Newsreader } from 'next/font/google';
import './globals.css';
import './board.css';

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--f-sans', display: 'swap' });
const serif = Cormorant_Garamond({ subsets: ['latin', 'latin-ext'], weight: ['600', '700'], variable: '--f-serif', display: 'swap' });
const newsreader = Newsreader({ subsets: ['latin', 'latin-ext'], weight: '300', variable: '--f-prayer', display: 'swap' });

export const metadata: Metadata = { title: 'Çengel TV', description: 'Yurt yayın ekranı ve yönetim paneli' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#A98243' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${inter.variable} ${serif.variable} ${newsreader.variable}`}>
      <body>{children}</body>
    </html>
  );
}
