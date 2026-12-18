'use client';
import Stage from '@/components/Stage';
import Board, { type BoardData } from '@/components/Board';
import { useNow } from '@/components/useNow';
import type { Db, Playlist } from '@/lib/types';
import { pickPlaylist } from '@/lib/schedule';

export function boardDataFor(db: Db, playlist: Playlist | null): BoardData {
  return { settings: db.settings, playlist, contents: db.contents, dutyCards: db.dutyCards, imams: db.imams, gorevler: db.gorevler, program: db.program, sozler: db.sozler };
}

export function activeFor(db: Db, screenId: string, now: Date) {
  const list = db.playlists.filter((p) => p.status === 'published' && p.screenIds.includes(screenId));
  return pickPlaylist(list, db.settings, now);
}

/** Live 16:9 preview. Either a given playlist, or whatever a screen shows now. */
export default function LivePreview({ db, playlist, screenId, forceNamaz }: { db: Db; playlist?: Playlist | null; screenId?: string; forceNamaz?: boolean }) {
  const now = useNow(1000);
  const pl = playlist !== undefined ? playlist : screenId ? activeFor(db, screenId, now) : null;
  const data = boardDataFor(db, pl);
  if (forceNamaz === false) data.settings = { ...data.settings, namazModeEnabled: false };
  return (
    <div className="tv-frame">
      <Stage><Board data={data} now={now} preview forceNamaz={forceNamaz} /></Stage>
    </div>
  );
}
