'use client';
import { useEffect, useRef, useState } from 'react';
import type React from 'react';
import { useDb } from './DbContext';
import { applyAiActions, type AiAction } from '@/lib/ai-actions';
import Icon from './Icon';

type Message = { role: 'user' | 'assistant'; content: string; image?: string };
export default function CengelAI() {
  const { db, update, saving } = useDb();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [proposal, setProposal] = useState<{ actions: AiAction[]; snapshot: string } | null>(null);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [messages, busy, proposal, open]);
  async function attach(file?: File) {
    if (!file) return;
    setImageError('');
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setImageError('En fazla 5 MB JPEG, PNG veya WebP seç.'); return;
    }
    setImageBusy(true);
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
      const context = canvas.getContext('2d');
      if (!context) throw new Error();
      context.fillStyle = '#fff'; context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      const image = canvas.toDataURL('image/jpeg', 0.85);
      if (image.length > 3000000) throw new Error();
      setAttachment(image);
    } catch { setImageError('Görsel okunamadı. Daha küçük bir görsel seç.'); }
    finally { setImageBusy(false); }
  }
  async function send() {
    if ((!input.trim() && !attachment) || imageBusy || busy || !db || saving === 'busy') return;
    const text = input.trim() || 'Bu ekran görüntüsünü inceleyip gördüğün sorunları Türkçe açıkla.';
    if (proposal && /^(evet|onaylıyorum|uygula|tamam|olur|aynen)[.!\s]*$/i.test(text)) { setInput(''); setMessages(m => [...m, { role: 'user', content: text }]); apply(); return; }
    if (proposal && /^(hayır|hayir|vazgeç|vazgec|iptal)[.!\s]*$/i.test(text)) { setInput(''); setProposal(null); setMessages(m => [...m, { role: 'user', content: text }, { role: 'assistant', content: 'Tamam, değişikliği iptal ettim.' }]); return; }
    const image = attachment || undefined;
    const snapshot = JSON.stringify(db);
    setInput(''); setAttachment(null); setBusy(true); setProposal(null);
    setMessages(m => [...m, { role: 'user', content: text, image }]);
    try {
      const response = await fetch('/api/admin/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text, image, history: messages.slice(-6).map(({role,content,image:priorImage}) => ({role,content,image:priorImage})) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Bağlantı kurulamadı.');
      setMessages(m => [...m, { role: 'assistant', content: result.message }]);
      if (result.actions?.length) setProposal({ actions: result.actions, snapshot });
    } catch (error) {
      setMessages(m => [...m, { role: 'assistant', content: error instanceof Error ? error.message : 'Bir hata oluştu.' }]);
    } finally { setBusy(false); }
  }
  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }
  function handlePaste(event: React.ClipboardEvent<HTMLTextAreaElement>) {
    const image = Array.from(event.clipboardData.items).find(item => item.type.startsWith('image/'));
    if (!image) return;
    event.preventDefault();
    void attach(image.getAsFile() || undefined);
  }
  function apply() {
    if (!proposal || !db) return;
    try {
      if (JSON.stringify(db) !== proposal.snapshot) throw new Error('Veriler değişti. İsteğini yeniden gönder.');
      applyAiActions(structuredClone(db), proposal.actions);
      update(d => applyAiActions(d, proposal.actions));
      setProposal(null);
      setMessages(m => [...m, { role: 'assistant', content: 'Değişiklikler panele uygulandı. Kaydetme durumunu aşağıdan takip edebilirsin.' }]);
    } catch (error) { setMessages(m => [...m, { role: 'assistant', content: String(error) }]); }
  }
  return <div className="cengel-ai">
    {open && <section className="ai-chat" aria-label="ÇengelAI sohbeti">
      <header><strong>ÇengelAI</strong><button onClick={() => setOpen(false)} aria-label="Sohbeti kapat">×</button></header>
      <div ref={log} className="ai-messages" role="log" aria-live="polite">
        {!messages.length && <p>Ekranları ve playlistleri düzenleyebilir, görev veya duyuru oluşturabilirim. Ne yapalım?</p>}
        {messages.map((m,i) => <div key={i} className={`ai-message ai-${m.role}`}><span className="ai-sender">{m.role === 'user' ? 'Sen' : 'ÇengelAI'}</span>{m.image && <img className="ai-message-image" src={m.image} alt="Gönderilen ekran görüntüsü" />}<div className="ai-message-text">{m.content}</div></div>)}
        {busy && <p>Hazırlanıyor…</p>}
        {proposal && <p>Değişiklik hazır. Sohbete “evet” yazarak uygulatabilir, “hayır” diyerek iptal edebilirsin.</p>}
      </div>
      {attachment && <div className="ai-attachment"><img src={attachment} alt="Gönderilecek görsel" /><button type="button" onClick={() => setAttachment(null)}>Görseli kaldır</button></div>}
      {imageError && <small role="alert">{imageError}</small>}
      <form onSubmit={e => { e.preventDefault(); void send(); }}><button type="button" className="ai-attach" aria-label="Fotoğraf veya dosya ekle" onClick={() => fileRef.current?.click()} disabled={busy || imageBusy}><Icon n="plus" size={20} /></button><input ref={fileRef} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { void attach(e.target.files?.[0]); e.currentTarget.value = ''; }} /><textarea aria-label="ÇengelAI mesajı" placeholder="Bir mesaj yazın…" maxLength={2000} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown} onPaste={handlePaste} /><button className="ai-send" aria-label="Gönder" disabled={busy || imageBusy || (!input.trim() && !attachment) || !db || saving === 'busy'}>➤</button></form>
      <small>{saving === 'busy' ? 'Kaydediliyor…' : saving === 'error' ? 'Kaydetme başarısız. Paneldeki değişiklikleri kontrol et.' : saving === 'saved' ? 'Kaydedildi · Günlük 40 mesaj' : 'Ücretsiz kota · Günlük 40 mesaj'}</small>
    </section>}
    <button className="ai-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>✦ ÇengelAI</button>
  </div>;
}
