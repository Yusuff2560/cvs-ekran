import type { Db } from './types';
import { newPlaylist } from './defaults';

export interface AiAction { type: string; id?: string; values: Record<string, unknown> }
const fields: Record<string, Record<string, string>> = {
  duty: { title: 'string', days: 'days', rows: 'rows' },
  program: { time: 'time', name: 'string', place: 'string', desc: 'string', days: 'days' },
  quote: { text: 'string', source: 'string' },
  screen: { name: 'string', location: 'string' },
  playlist: { name: 'string', description: 'string', note: 'string', status: 'status', screenIds: 'screens' },
  task: { title: 'string', label: 'string', until: 'string', endDate: 'date', timerUntil: 'date', active: 'boolean' },
  text: { name: 'string', title: 'string', body: 'string', pill: 'string' },
};
export const actionHelp = 'actions: [{type:"screen"|"playlist"|"task"|"text",id?:existingId,values:{...}}]. Without id creates record. Allowed fields: screen(name,location); playlist(name,description,note,status:"draft"|"published",screenIds:string[]); task(title,label,until,endDate:YYYY-MM-DD,timerUntil:ISO datetime,active:boolean); text(name,title,body,pill). To add a text slide to a screen playlist use type:"text_slide", id:existing playlist ID, values:{name,title,body,duration}. This creates a text content and appends it to the MAIN large area playlist. For a schedule image the body is all visible time/activity rows with line breaks, readable on a 16:9 display. For simple text use exactly requested text; do not invent filler. type:"schedule_slide" is an alias for text_slide. type:"playlist_item", id:playlistId, values:{contentId:string,duration:number} adds existing content. type:"layout", id:playlistId, values:{topbar?:boolean,vazife?:boolean,countdown?:boolean,note?:boolean,gorevler?:boolean}. Additional types: duty(id optional,values:{title,days:number[] Sunday=0,rows:[{id,time,label,names}]}), program(id optional,values:{time:HH:MM,name,place,desc,days:number[]}), quote(id optional,values:{text,source}). Preserve existing rows unless user explicitly asks to replace them. Never invent existing IDs.';

export function applyAiActions(db: Db, actions: AiAction[]) {
  if (!Array.isArray(actions) || actions.length > 8) throw new Error('En fazla 8 işlem uygulanabilir.');
  for (const action of actions) {
    if (!action || typeof action.type !== 'string' || !action.values || Array.isArray(action.values)) throw new Error('Geçersiz işlem.');
    const values = action.values;
    if (action.type === 'box_text') {
      const playlist = db.playlists.find(p => p.id === action.id);
      const title = values.title;
      if (!playlist || typeof title !== 'string' || !title.trim() || title.length > 200) throw new Error('Kutu veya metin geçersiz.');
      const id = crypto.randomUUID();
      db.contents.push({id, kind: 'text', name: title, title, createdAt: new Date().toISOString()});
      (playlist.sideItems ??= []).push({id: crypto.randomUUID(), contentId: id, duration: 15, transition: 'fade'});
      playlist.layout.boxes.vazife = true;
      playlist.updatedAt = new Date().toISOString();
      continue;
    }
    if (action.type === 'layout' || action.type === 'playlist_item' || action.type === 'schedule_slide' || action.type === 'text_slide') {
      const playlist = db.playlists.find(p => p.id === action.id);
      if (!playlist) throw new Error('Playlist bulunamadı.');
      if (action.type === 'layout') {
        for (const [key, value] of Object.entries(values)) {
          if (!['topbar','vazife','countdown','note','gorevler'].includes(key) || typeof value !== 'boolean') throw new Error('Geçersiz kutu ayarı.');
          (playlist.layout.boxes as unknown as Record<string, boolean>)[key] = value;
        }
        playlist.layout.preset = 'ozel';
      } else if (action.type === 'playlist_item') {
        if (!db.contents.some(c => c.id === values.contentId)) throw new Error('İçerik bulunamadı.');
        const duration = values.duration ?? 15;
        if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < 3 || duration > 3600) throw new Error('Süre 3–3600 saniye olmalı.');
        playlist.items.push({ id: crypto.randomUUID(), contentId: values.contentId as string, duration, transition: 'fade' });
      } else {
        const { name, title, body } = values;
        const duration = values.duration ?? 60;
        if (typeof name !== 'string' || !name.trim() || name.length > 120 || typeof title !== 'string' || !title.trim() || title.length > 200 || typeof body !== 'string' || !body.trim() || body.length > 5000) throw new Error('Program başlığı veya metni geçersiz.');
        if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < 10 || duration > 3600) throw new Error('Gösterim süresi 10–3600 saniye olmalı.');
        const contentId = crypto.randomUUID();
        db.contents.push({ id: contentId, kind: 'text', name: name.trim(), title: title.trim(), body: body.trim(), createdAt: new Date().toISOString(), pill: 'Günlük Program' });
        playlist.items.push({ id: crypto.randomUUID(), contentId, duration, transition: 'fade' });
      }
      playlist.updatedAt = new Date().toISOString();
      continue;
    }
    const schema = fields[action.type];
    if (!schema) throw new Error('Bu işlem henüz desteklenmiyor.');
    for (const [key, value] of Object.entries(values)) {
      const kind = schema[key];
      if (!kind) throw new Error('Desteklenmeyen alan.');
      if (kind === 'string' && (typeof value !== 'string' || value.length > 3000)) throw new Error('Metin en fazla 3000 karakter olabilir.');
      if (kind === 'boolean' && typeof value !== 'boolean') throw new Error('Geçersiz durum.');
      if (kind === 'date' && (typeof value !== 'string' || (value && !Number.isFinite(Date.parse(value))))) throw new Error('Geçersiz tarih.');
      if (kind === 'days' && (!Array.isArray(value) || !value.every(day => Number.isInteger(day) && day >= 0 && day <= 6))) throw new Error('Geçersiz günler.');
      if (kind === 'time' && (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value))) throw new Error('Geçersiz saat.');
      if (kind === 'rows' && (!Array.isArray(value) || value.length > 50 || !value.every(row => row && ['id','time','label','names'].every(key => typeof row[key] === 'string' && row[key].length <= 1000) && Object.keys(row).every(key => ['id','time','label','names'].includes(key))))) throw new Error('Geçersiz vazife satırları.');
      if (kind === 'status' && !['draft', 'published'].includes(value as string)) throw new Error('Geçersiz yayın durumu.');
      if (kind === 'screens' && (!Array.isArray(value) || !value.every(id => db.screens.some(s => s.id === id)))) throw new Error('Ekran bulunamadı.');
    }
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const collections = { duty: db.dutyCards, program: db.program, quote: db.sozler, screen: db.screens, playlist: db.playlists, task: db.gorevler, text: db.contents };
    const collection = collections[action.type as keyof typeof collections] as unknown as Record<string, unknown>[];
    if (action.id) {
      const item = collection.find(x => x.id === action.id);
      if (!item || (action.type === 'text' && item.kind !== 'text')) throw new Error('Kayıt bulunamadı.');
      Object.assign(item, values);
      if (action.type === 'playlist') item.updatedAt = now;
    } else {
      const defaults = { duty: { id, title: 'Yeni vazife', days: [], rows: [] }, program: { id, time: '12:00', name: 'Yeni program', place: '', desc: '', days: [] }, quote: { id, text: '', source: '' }, screen: { id, name: 'Yeni ekran', location: '', createdAt: now }, playlist: newPlaylist({ id, name: 'Yeni playlist' }), task: { id, title: 'Yeni görev', until: '', active: true }, text: { id, kind: 'text', name: 'Yeni duyuru', title: '', body: '', createdAt: now } };
      collection.push({ ...defaults[action.type as keyof typeof defaults], ...values });
    }
  }
}
