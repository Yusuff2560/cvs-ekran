import type { Db, Screen, ScreenBundle } from './types';

export function bundleFor(db: Db, screen: Screen): ScreenBundle {
  const playlists = db.playlists.filter((p) => p.status === 'published' && p.screenIds.includes(screen.id));
  const ids = new Set(playlists.flatMap((p) => [...p.items, ...(p.sideItems || []), ...(p.bottomItems || [])].map((i) => i.contentId)));
  return {
    version: db.version,
    screen,
    settings: db.settings,
    playlists,
    contents: db.contents.filter((c) => ids.has(c.id)),
    dutyCards: db.dutyCards,
    imams: db.imams,
    gorevler: db.gorevler,
    program: db.program,
    sozler: db.sozler,
  };
}
