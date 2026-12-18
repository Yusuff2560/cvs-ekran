import type { Db, PlaylistItem } from './types';

export function screenSkill(db: Db, message: string) {
  const lower = message.toLocaleLowerCase('tr');
  const screens = db.screens.filter(s => lower.includes(s.name.toLocaleLowerCase('tr')));
  if (screens.length !== 1) return null;
  const screen = screens[0];
  const lists = db.playlists.filter(p => p.status === 'published' && p.screenIds.includes(screen.id));
  const names = (items: PlaylistItem[]) => items.map(i => db.contents.find(c => c.id === i.contentId)?.name).filter(Boolean).join(', ');
  if (/ne (görüyorsun|var)|neler (var|görüyorsun)/u.test(lower) && !/\byaz|ekle|değiştir/u.test(lower)) {
    const sections = lists.map(p => {
      const boxes = p.layout.boxes;
      const zones = ['Ana alan: ' + (names(p.items) || 'boş')];
      if (boxes.vazife || boxes.note) zones.push('Sağ üst: ' + (names(p.sideItems || []) || [boxes.vazife && 'Günün vazifeleri', boxes.note && (p.note || db.settings.defaultNote)].filter(Boolean).join(', ')));
      if (boxes.gorevler) zones.push('Sağ alt: ' + (names(p.bottomItems || []) || 'Günün görevleri'));
      if (boxes.countdown) zones.push('Altta program akışı');
      return [p.name, ...zones].join('\n');
    });
    return { message: screen.name + ' için kayıtlı yayın düzeni:\n' + (sections.join('\n\n') || 'Yayımlanmış liste yok.'), actions: [] };
  }
  const match = message.match(/(?:gün(?:lük|ün)\s+vazife(?:li)?ler[iı]?(?:\s*ne)?|sağ üst(?: kutu(?:ya)?)?)\s+(.+?)\s+yaz(?:ar mısın)?[.!?]*$/iu);
  if (!match) return null;
  if (lists.length !== 1) return {message: lists.length ? 'Hangi listeyi düzenleyelim? ' + lists.map(p => p.name).join(', ') : 'Bu ekrana yayımlanmış liste atanmamış.', actions: []};
  const title = match[1].trim();
  if (!title || title.length > 200) return null;
  const p = lists[0];
  const targets = db.screens.filter(s => p.screenIds.includes(s.id)).map(s => s.name).join(', ');
  return {message: '“' + title + '” metnini ' + p.name + ' listesinin sağ üst kutusuna ekleyeyim mi? Bu listeyi kullanan ekranlar: ' + targets + '.', actions: [{type:'box_text', id:p.id, values:{title}}]};
}
