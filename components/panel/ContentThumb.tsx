import type { Content } from '@/lib/types';
export default function ContentThumb({ c, className = 'thumb' }: { c: Content; className?: string }) {
  if (c.kind === 'image' && c.url) return <div className={className}><img src={c.url} alt="" /></div>;
  if (c.kind === 'video' && c.url) return <div className={className}><video src={c.url + '#t=0.5'} muted preload="metadata" /></div>;
  return <div className={className}>{(c.title || c.name).split('\n')[0]}</div>;
}
export const KIND_LABEL: Record<string, string> = { image: 'Görsel', video: 'Video', text: 'Duyuru', countdown: 'Geri sayım' };
