import { computeRects } from '@/components/Board';
import type { Playlist } from '@/lib/types';

/** Small schematic drawing of a playlist layout (1920×1080 viewBox). */
export default function MiniLayout({ pl, width = 132 }: { pl: Pick<Playlist, 'layout'>; width?: number }) {
  const { rects, boxes } = computeRects(pl as Playlist);
  return (
    <svg viewBox="0 0 1920 1080" width={width} style={{ display: 'block', borderRadius: 6, background: '#E8DECD', border: '2px solid #C7A66A', aspectRatio: '16/9', height: 'auto' }}>
      {boxes.topbar && <rect x="40" y="28" width="1840" height="72" rx="20" fill="#A98243" />}
      {rects.main && <rect x={rects.main.x} y={rects.main.y} width={rects.main.w} height={rects.main.h} rx="26" fill="#1E1B18" stroke="#A98243" strokeWidth="14" />}
      {rects.side && (<g>
        <rect x={rects.side.x} y={rects.side.y} width={rects.side.w} height={rects.side.h} rx="24" fill="#F8F3EA" />
        {boxes.vazife && <rect x={rects.side.x} y={rects.side.y} width={rects.side.w} height={Math.min(150, rects.side.h)} rx="24" fill="#1E6B68" />}
        {[0, 1, 2].map((i) => boxes.vazife && <rect key={i} x={rects.side!.x + 40} y={rects.side!.y + 200 + i * 90} width={rects.side!.w * 0.7} height="24" rx="10" fill="#D9CDB8" />)}
      </g>)}
      {rects.countdown && (<g>
        <rect x={rects.countdown.x} y={rects.countdown.y} width={rects.countdown.w} height={rects.countdown.h} rx="24" fill="#F8F3EA" />
        <rect x={rects.countdown.x + 14} y={rects.countdown.y + 14} width={rects.countdown.w * 0.36} height={rects.countdown.h - 28} rx="16" fill="#A98243" />
      </g>)}
      {rects.gorevler && (<g>
        <rect x={rects.gorevler.x} y={rects.gorevler.y} width={rects.gorevler.w} height={rects.gorevler.h} rx="24" fill="#F8F3EA" />
        <rect x={rects.gorevler.x} y={rects.gorevler.y + 20} width="10" height={rects.gorevler.h - 40} fill="#A98243" />
        <rect x={rects.gorevler.x + 40} y={rects.gorevler.y + rects.gorevler.h / 2 - 16} width={rects.gorevler.w * 0.6} height="32" rx="12" fill="#D9CDB8" />
      </g>)}
    </svg>
  );
}
