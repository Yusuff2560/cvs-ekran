import { useEffect, useState } from 'react';

import { CITIES } from '@/lib/cities';

const [district, lat, lng] = CITIES.find(([name]) => name === 'Üsküdar')!;

function condition(code: number) {
  if (code === 0) return 'Açık';
  if (code <= 2) return 'Parçalı bulutlu';
  if (code === 3) return 'Bulutlu';
  if (code <= 48) return 'Sisli';
  if (code <= 57) return 'Çisenti';
  if (code <= 67) return 'Yağmurlu';
  if (code <= 77 || code === 85 || code === 86) return 'Kar yağışlı';
  if (code <= 82) return 'Sağanak';
  return 'Gök gürültülü sağanak';
}

export default function Weather() {
  const [label, setLabel] = useState('');
  useEffect(() => {
    setLabel('');
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code`;
    let active = true;
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch(url, { signal: controller.signal, referrerPolicy: 'no-referrer' });
        if (!response.ok) throw new Error('Hava durumu alınamadı');
        const { current } = await response.json();
        if (!Number.isFinite(current?.temperature_2m) || !Number.isInteger(current.weather_code)) {
          throw new Error('Eksik hava durumu');
        }
        if (active) setLabel(`${Math.round(current.temperature_2m)}°C · ${condition(current.weather_code)}`);
      } catch {
        if (active) setLabel('');
      }
    }
    refresh();
    const timer = window.setInterval(refresh, 15 * 60 * 1000);
    return () => {
      active = false;
      controller.abort();
      clearInterval(timer);
    };
  }, []);
  return (
    <span className="b-weather">
      İstanbul · {district}
      {label && <a href="https://open-meteo.com/" title="Hava verisi: Open-Meteo" target="_blank" rel="noreferrer">{label}</a>}
    </span>
  );
}
