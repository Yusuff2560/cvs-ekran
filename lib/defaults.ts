import type { Db, Layout, Playlist, Schedule } from './types';

export const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const DAY_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export const LAYOUT_PRESETS: Record<Layout['preset'], Layout['boxes']> = {
  tek: { topbar: true, main: true, vazife: false, countdown: false, note: false, gorevler: false },
  iki: { topbar: true, main: true, vazife: true, countdown: false, note: true, gorevler: false },
  uc: { topbar: true, main: true, vazife: true, countdown: true, note: true, gorevler: false },
  standart: { topbar: true, main: true, vazife: true, countdown: true, note: true, gorevler: true },
  ozel: { topbar: true, main: true, vazife: true, countdown: true, note: true, gorevler: true },
};

export function defaultLayout(): Layout {
  return { preset: 'standart', boxes: { ...LAYOUT_PRESETS.standart }, mainW: 68, bottomH: 200 };
}

export function defaultSchedule(): Schedule {
  return { mode: 'always', days: [0, 1, 2, 3, 4, 5, 6], start: '08:00', end: '23:00', prayers: ['aksam'], before: 0, duration: 20 };
}

export function newPlaylist(partial: Partial<Playlist> = {}): Playlist {
  const now = new Date().toISOString();
  return {
    id: 'pl_' + Math.random().toString(36).slice(2, 9),
    name: '',
    description: '',
    icon: 'star',
    color: 'gold',
    tags: [],
    layout: defaultLayout(),
    items: [],
    note: '',
    schedule: defaultSchedule(),
    screenIds: [],
    status: 'draft',
    updatedAt: now,
    createdAt: now,
    ...partial,
  };
}

export function seedDb(): Db {
  const now = new Date().toISOString();
  const pl = newPlaylist({
    id: 'pl_genel',
    name: 'Genel Akış',
    description: 'Günlük duyurular ve hatırlatmalar',
    icon: 'megaphone',
    color: 'teal',
    tags: ['Genel'],
    items: [
      { id: 'it1', contentId: 'c_kitap', duration: 20, transition: 'fade' },
      { id: 'it2', contentId: 'c_sinav', duration: 15, transition: 'fade' },
    ],
    note: 'Çamaşırhane bu akşam 21:00\'de kapanacaktır.',
    screenIds: ['scr_lobi', 'scr_yemek'],
    status: 'published',
    publishedAt: now,
  });
  const target = new Date();
  target.setDate(target.getDate() + 13);
  target.setHours(9, 0, 0, 0);
  return {
    version: 1,
    updatedAt: now,
    settings: {
      orgName: 'Çengel TV',
      cityName: 'İstanbul',
      lat: 41.0082,
      lng: 28.9784,
      offsets: { imsak: 0, gunes: 0, ogle: 0, ikindi: 0, aksam: 0, yatsi: 0 },
      namazModeEnabled: true,
      namazBefore: 15,
      namazAfter: 5,
      namazMessage: 'Lütfen telefonlarınızı sessize alınız.',
      defaultNote: '',
      rotateMinutes: 10,
      vazifeRotateSeconds: 15,
    },
    screens: [
      { id: 'scr_lobi', name: 'Lobi TV', location: 'Giriş katı', createdAt: now },
      { id: 'scr_yemek', name: 'Yemekhane TV', location: 'Yemekhane', createdAt: now },
    ],
    contents: [
      {
        id: 'c_kitap', kind: 'text', name: 'Cuma Akşamı Kitap Sohbeti', createdAt: now,
        pill: 'Duyuru', title: 'Cuma Akşamı\nKitap Sohbeti',
        body: 'Bu haftaki sohbette seçilmiş eserlerden okumalar yapılacak. Bütün talebeler davetlidir.',
        info: [{ label: 'Tarih', value: 'Cuma' }, { label: 'Saat', value: 'Yatsıdan sonra' }, { label: 'Yer', value: 'Mescit' }],
      },
      {
        id: 'c_sinav', kind: 'countdown', name: 'Deneme Sınavına Kalan Süre', createdAt: now,
        pill: 'Deneme sınavı', title: 'Deneme sınavına kalan süre', body: 'Bu akşam etüt: Matematik deneme çözümü · 20:00 · Etüt Salonu',
        target: target.toISOString().slice(0, 16),
      },
    ],
    playlists: [pl],
    dutyCards: [
      {
        id: 'dc_nobet', title: 'Günün Vazifeleri', days: [],
        rows: [
          { id: 'r1', time: '06:30', label: 'Sabah Nöbeti', names: 'Ahmet Yılmaz' },
          { id: 'r2', time: '12:30', label: 'Yemekhane', names: 'Yusuf Kaya, Ali Demir' },
          { id: 'r3', time: '17:30', label: 'Mescit Düzeni', names: 'Mehmet Arslan' },
          { id: 'r4', time: '20:00', label: 'Etüt Sorumlusu', names: 'Ömer Çelik' },
          { id: 'r5', time: '22:00', label: 'Akşam Nöbeti', names: 'Furkan Şahin' },
        ],
      },
    ],
    imams: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ day: d, imam: '', muezzin: '' })),
    gorevler: [{ id: 'g1', title: 'Deneme kitapçıkları dağıtılacak', until: 'Cumaya kadar', active: true }],
    program: [
      { id: 'p1', time: '07:00', name: 'Kahvaltı', place: 'Yemekhane', desc: '', days: [] },
      { id: 'p2', time: '19:00', name: 'Kitap Okuma Saati', place: 'Mescit', desc: 'Toplu okuma ve müzakere', days: [] },
      { id: 'p3', time: '20:00', name: 'Gece Etüdü', place: 'Etüt Salonu', desc: '', days: [] },
    ],
    sozler: [
      { id: 's1', text: 'Namaz dinin direğidir.', source: 'Hadis-i Şerif' },
    ],
  };
}
