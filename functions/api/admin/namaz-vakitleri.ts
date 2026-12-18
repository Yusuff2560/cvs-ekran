import { json, requireAdmin, type PagesHandler } from '../../_lib';
import { CITIES } from '../../../lib/cities';
import { PRAYER_NAMES, PRAYER_ORDER, prayerDateKey, validPrayerClock } from '../../../lib/prayer';
import type { Settings } from '../../../lib/types';

type Calendar = NonNullable<Settings['prayerCalendar']>;

export function parseFazilet(html: string): Calendar['days'] {
  for (const [table] of html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)) {
    const days: Record<string, Partial<Calendar['days'][string]>> = {};
    for (const [, label, cells] of table.matchAll(/<tr\b[^>]*>\s*<th\b[^>]*>([^<]+)<\/th>([\s\S]*?)<\/tr>/gi)) {
      const key = PRAYER_ORDER.find(key => PRAYER_NAMES[key] === label.trim());
      if (!key) continue;
      for (const [, datetime, time] of cells.matchAll(/<time\b[^>]*\bdatetime="([^"]+)"[^>]*>\s*(\d{2}:\d{2})\s*<\/time>/gi)) {
        const instant = new Date(datetime);
        if (validPrayerClock(time) && Number.isFinite(instant.getTime())) {
          (days[prayerDateKey(instant)] ??= {})[key] = time;
        }
      }
    }
    const complete = Object.entries(days).filter(([, times]) => PRAYER_ORDER.every(key => validPrayerClock(times[key])));
    if (complete.length) return Object.fromEntries(complete) as Calendar['days'];
  }
  return {};
}

export const onRequestGet: PagesHandler = async ({ request, env }) => {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const city = new URL(request.url).searchParams.get('sehir');
  if (!city || !CITIES.some(([name]) => name === city)) {
    return json({ error: 'Fazilet vakitleri için listeden bir şehir seçin.' }, { status: 400 });
  }
  const slug = city.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');
  const locationPath = city === 'Üsküdar' ? 'istanbul/uskudar' : slug;
  try {
    const response = await fetch(`https://www.fazilettakvimi.com/tr/namaz-vakitleri/${locationPath}/`, {
      headers: { Accept: 'text/html' }, cache: 'no-store', signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Fazilet HTTP ${response.status}`);
    const days = parseFazilet(await response.text());
    const now = new Date();
    if (!days[prayerDateKey(now)] || !days[prayerDateKey(new Date(now.getTime() + 86_400_000))]) {
      throw new Error('Fazilet did not return a complete current calendar');
    }
    return json({ city, days }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Fazilet vakitleri', city, error);
    return json({ error: 'Fazilet’ten güncel vakitler alınamadı. Kayıtlı vakitler korunuyor.' }, { status: 502 });
  }
};
