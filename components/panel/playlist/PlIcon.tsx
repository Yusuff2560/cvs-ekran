import Icon from '../Icon';
import type { Playlist } from '@/lib/types';
export default function PlIcon({ p, size = 46 }: { p: Pick<Playlist, 'icon' | 'color'>; size?: number }) {
  return <div className={`pl-ic c-${p.color}`} style={{ width: size, height: size }}><Icon n={p.icon} size={Math.round(size / 2)} /></div>;
}
