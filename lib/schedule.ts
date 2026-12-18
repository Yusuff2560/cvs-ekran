import type { Playlist, ProgramItem, Settings } from './types';
import { prayerTimes } from './prayer';

const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return (h || 0) * 60 + (m || 0); };

export function isPlaylistActive(p: Playlist, s: Settings, now = new Date()): boolean {
  const sc = p.schedule;
  const day = now.getDay();
  const cur = now.getHours() * 60 + now.getMinutes();
  if (sc.mode === 'always') return true;
  if (sc.mode === 'time') {
    if (sc.days.length && !sc.days.includes(day)) return false;
    const a = toMin(sc.start), b = toMin(sc.end);
    return a <= b ? cur >= a && cur < b : cur >= a || cur < b;
  }
  if (sc.mode === 'namaz') {
    if (sc.days.length && !sc.days.includes(day)) return false;
    const times = prayerTimes(s, now);
    return times.some((t) => {
      if (!sc.prayers.includes(t.key)) return false;
      const start = t.time.getTime() - (sc.before || 0) * 60000;
      const end = start + Math.max(1, sc.duration || 20) * 60000;
      return now.getTime() >= start && now.getTime() < end;
    });
  }
  return false;
}

/**
 * Which playlist a screen shows right now. Namaz-mode playlists win over others;
 * several active ones take turns every `rotateMinutes` (clock-based, so all screens stay in step).
 */
export function pickPlaylist(list: Playlist[], s: Settings, now = new Date()): Playlist | null {
  const active = list.filter((p) => isPlaylistActive(p, s, now));
  const namaz = active.filter((p) => p.schedule.mode === 'namaz');
  const pool = namaz.length ? namaz : active;
  if (!pool.length) return null;
  pool.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const period = Math.max(1, s.rotateMinutes || 10) * 60000;
  return pool[Math.floor(now.getTime() / period) % pool.length];
}

export function nextProgram(items: ProgramItem[], now = new Date()): { item: ProgramItem; at: Date } | null {
  for (let add = 0; add < 8; add++) {
    const d = new Date(now); d.setDate(d.getDate() + add);
    const cands = items
      .filter((i) => !i.days.length || i.days.includes(d.getDay()))
      .map((i) => { const at = new Date(d); const [h, m] = i.time.split(':').map(Number); at.setHours(h || 0, m || 0, 0, 0); return { item: i, at }; })
      .filter((x) => x.at > now)
      .sort((a, b) => a.at.getTime() - b.at.getTime());
    if (cands.length) return cands[0];
  }
  return null;
}

export function scheduleLabel(p: Playlist): string {
  const sc = p.schedule;
  const names: Record<string, string> = { imsak: 'İmsak', gunes: 'Güneş', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı' };
  if (sc.mode === 'always') return 'Sürekli';
  if (sc.mode === 'namaz') return sc.prayers.map((k) => names[k]).join(', ') + ' ezanında';
  const all = sc.days.length === 7 || !sc.days.length;
  const short = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  return `${all ? 'Her gün' : sc.days.map((d) => short[d]).join(', ')} ${sc.start}–${sc.end}`;
}

export function currentProgram(items: ProgramItem[], now: Date, next: ReturnType<typeof nextProgram>) {
  if (!next) return null;
  for (let offset = 0; offset <= 1; offset++) {
    const day = new Date(now);
    day.setDate(day.getDate() - offset);
    const latest = items.filter(item => item.name.trim() && (!item.days.length || item.days.includes(day.getDay()))
      && (offset || toMin(item.time) <= now.getHours() * 60 + now.getMinutes()))
      .sort((a, b) => toMin(b.time) - toMin(a.time))[0];
    if (!latest) continue;
    const start = new Date(day);
    start.setHours(0, toMin(latest.time), 0, 0);
    const end = new Date(next.at);
    const explicit = /^Bitiş (\d{2}:\d{2})/.exec(latest.desc);
    if (explicit) {
      const minutes = toMin(explicit[1]);
      day.setHours(0, minutes + (minutes <= toMin(latest.time) ? 1440 : 0), 0, 0);
      if (day < end) end.setTime(day.getTime());
    } else if (offset || end.toDateString() !== now.toDateString()) {
      return null;
    }
    return end > now ? { name: latest.name, start, end } : null;
  }
  return null;
}
