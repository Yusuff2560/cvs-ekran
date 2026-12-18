export function onlineLabel(ts: number | undefined, now: number) {
  if (!ts) return { on: false, t: 'Hiç bağlanmadı' };
  const s = (now - ts) / 1000;
  if (s < 45) return { on: true, t: 'Çevrimiçi' };
  if (s < 3600) return { on: false, t: `${Math.max(1, Math.round(s / 60))} dk önce görüldü` };
  if (s < 86400) return { on: false, t: `${Math.round(s / 3600)} sa önce görüldü` };
  return { on: false, t: `${Math.round(s / 86400)} gün önce görüldü` };
}
export function fmtDate(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}
export function fmtSize(n?: number) {
  if (!n) return '';
  if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB';
  return (n / 1024 / 1024).toFixed(1) + ' MB';
}
