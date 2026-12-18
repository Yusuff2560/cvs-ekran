import { Coordinates, CalculationMethod, PrayerTimes } from 'adhan';
import type { PrayerKey, Settings } from './types';

export const PRAYER_NAMES: Record<PrayerKey, string> = {
  imsak: 'İmsak', gunes: 'Güneş', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı',
};
export const PRAYER_ORDER: PrayerKey[] = ['imsak', 'gunes', 'ogle', 'ikindi', 'aksam', 'yatsi'];

export interface PrayerTime { key: PrayerKey; name: string; time: Date }

const turkeyDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' });
const turkeyClock = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const prayerDateKey = (date: Date) => turkeyDate.format(date);
export const prayerClock = (date: Date) => turkeyClock.format(date);
export const validPrayerClock = (value: unknown): value is string => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export function prayerTimes(s: Settings, date = new Date()): PrayerTime[] {
  const day = prayerDateKey(date);
  if (s.programPrayerTimes) {
    const scheduled = s.programPrayerTimes;
    return PRAYER_ORDER.filter(key => key !== 'gunes').map(key => ({
      key, name: key === 'imsak' ? 'Sabah' : PRAYER_NAMES[key],
      time: new Date(`${day}T${scheduled[key as Exclude<PrayerKey, 'gunes'>]}:00+03:00`),
    }));
  }
  const calendar = s.prayerCalendar?.city === s.cityName ? s.prayerCalendar : undefined;
  const source = calendar?.manual?.[day] ?? calendar?.days[day];
  if (source && PRAYER_ORDER.every(key => validPrayerClock(source[key]))) {
    return PRAYER_ORDER.map(key => ({
      key, name: PRAYER_NAMES[key], time: new Date(`${day}T${source[key]}:00+03:00`),
    }));
  }
  const [year, month, dayOfMonth] = day.split('-').map(Number);
  const params = CalculationMethod.Turkey();
  const pt = new PrayerTimes(new Coordinates(s.lat, s.lng), new Date(year, month - 1, dayOfMonth), params);
  const raw: Record<PrayerKey, Date> = {
    imsak: pt.fajr, gunes: pt.sunrise, ogle: pt.dhuhr, ikindi: pt.asr, aksam: pt.maghrib, yatsi: pt.isha,
  };
  return PRAYER_ORDER.map((k) => ({
    key: k,
    name: PRAYER_NAMES[k],
    time: new Date(raw[k].getTime() + (s.offsets?.[k] || 0) * 60000),
  }));
}

/** Next prayer from now (looks into tomorrow after yatsı). Güneş is not a namaz but is listed. */
export function nextPrayer(s: Settings, now = new Date(), includeGunes = true): PrayerTime {
  const today = prayerTimes(s, now).filter((p) => includeGunes || p.key !== 'gunes');
  const n = today.find((p) => p.time > now);
  if (n) return n;
  const tm = new Date(now.getTime() + 86_400_000);
  return prayerTimes(s, tm).filter((p) => includeGunes || p.key !== 'gunes')[0];
}

/** Namaz countdown mode: from `before` min before a prayer until `after` min after it. */
export function namazWindow(s: Settings, now = new Date()): { prayer: PrayerTime; phase: 'before' | 'after' } | null {
  if (!s.namazModeEnabled) return null;
  const list = prayerTimes(s, now).filter((p) => p.key !== 'gunes');
  for (const p of list) {
    const diff = (p.time.getTime() - now.getTime()) / 60000;
    if (diff > 0 && diff <= s.namazBefore) return { prayer: p, phase: 'before' };
    if (diff <= 0 && -diff < s.namazAfter) return { prayer: p, phase: 'after' };
  }
  // tomorrow's imsak shortly after midnight case
  const nx = nextPrayer(s, now, false);
  const d = (nx.time.getTime() - now.getTime()) / 60000;
  if (d > 0 && d <= s.namazBefore) return { prayer: nx, phase: 'before' };
  return null;
}

export const hhmm = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
