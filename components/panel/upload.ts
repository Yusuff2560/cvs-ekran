'use client';

export async function uploadFile(file: File): Promise<{ url: string; size: number; mime: string }> {
  const safe = file.name.normalize('NFKD').replace(/[^\w.\-]+/g, '-');
  const r = await fetch(`/api/admin/upload?name=${encodeURIComponent(safe)}`, {
    method: 'POST',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file,
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Yükleme başarısız');
  return r.json();
}
