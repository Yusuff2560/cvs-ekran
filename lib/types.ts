export type ID = string;

export type ContentKind = 'image' | 'video' | 'text' | 'countdown';

export interface Content {
  id: ID;
  kind: ContentKind;
  name: string;
  createdAt: string;
  // media
  url?: string;
  size?: number;
  mime?: string;
  // text slide
  pill?: string;
  title?: string;
  body?: string;
  info?: { label: string; value: string }[];
  // countdown slide
  target?: string; // ISO datetime-local
}

export interface PlaylistItem {
  id: ID;
  contentId: ID;
  duration: number; // seconds
  transition: 'fade' | 'slide' | 'none';
  fullscreen?: boolean;
}

export interface LayoutBoxes {
  topbar: boolean;
  main: boolean;
  vazife: boolean;
  countdown: boolean;
  note: boolean;
  gorevler: boolean;
}

export interface Layout {
  preset: 'tek' | 'iki' | 'uc' | 'standart' | 'ozel';
  boxes: LayoutBoxes;
  mainW: number; // percent of usable width for left column (50..85)
  bottomH: number; // px height of bottom row on 1080 canvas (140..320)
}

export type ScheduleMode = 'always' | 'time' | 'namaz';
export type PrayerKey = 'imsak' | 'gunes' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';

export interface Schedule {
  mode: ScheduleMode;
  days: number[]; // 0=Pazar..6=Cumartesi
  start: string; // HH:MM
  end: string; // HH:MM
  prayers: PrayerKey[];
  before: number; // minutes before prayer to start (namaz mode)
  duration: number; // minutes (namaz mode)
}

export interface Playlist {
  sideItems?: PlaylistItem[];
  bottomItems?: PlaylistItem[];
  id: ID;
  name: string;
  description: string;
  icon: 'moon' | 'hourglass' | 'star' | 'book' | 'megaphone' | 'image';
  color: 'teal' | 'gold' | 'ink' | 'champ';
  tags: string[];
  layout: Layout;
  items: PlaylistItem[];
  note: string; // hatırlatma notu
  schedule: Schedule;
  screenIds: ID[];
  status: 'draft' | 'published';
  publishedAt?: string;
  updatedAt: string;
  createdAt: string;
}

export interface Screen {
  id: ID;
  name: string;
  location: string;
  createdAt: string;
}

export interface DutyRow {
  id: ID;
  time: string;
  label: string;
  names: string;
}

export interface DutyCard {
  id: ID;
  title: string;
  days: number[]; // empty = every day
  rows: DutyRow[];
}

export interface Gorev {
  id: ID;
  label?: string; // ekrandaki kutu başlığı
  title: string;
  until: string; // "Perşembeye kadar" gibi serbest metin
  endDate?: string; // YYYY-MM-DD, bu tarihten sonra gizlenir
  timerUntil?: string; // datetime-local, ekranda geri sayım
  active: boolean;
}

export interface ProgramItem {
  id: ID;
  time: string; // HH:MM
  name: string;
  place: string;
  desc: string;
  days: number[]; // empty = every day
}

export interface ImamRow {
  day: number; // 0..6
  imam: string;
  muezzin: string;
}

export interface Soz {
  id: ID;
  text: string;
  source: string;
}

export interface Settings {
  orgName: string;
  cityName: string;
  lat: number;
  lng: number;
  offsets: Record<PrayerKey, number>;
  programPrayerTimes?: Record<Exclude<PrayerKey, 'gunes'>, string>;
  prayerCalendar?: {
    city: string;
    days: Record<string, Record<PrayerKey, string>>;
    manual?: Record<string, Record<PrayerKey, string>>;
  };
  namazModeEnabled: boolean;
  namazBefore: number; // minutes before prayer, countdown mode
  namazAfter: number; // minutes after prayer start to keep the mode
  namazMessage: string;
  defaultNote: string;
  rotateMinutes: number; // playlist rotation period
  vazifeRotateSeconds: number;
}

export interface Db {
  version: number;
  updatedAt: string;
  settings: Settings;
  screens: Screen[];
  contents: Content[];
  playlists: Playlist[];
  dutyCards: DutyCard[];
  imams: ImamRow[];
  gorevler: Gorev[];
  program: ProgramItem[];
  sozler: Soz[];
}

/** Data sent to one broadcast screen */
export interface ScreenBundle {
  version: number;
  screen: Screen;
  settings: Settings;
  playlists: Playlist[];
  contents: Content[];
  dutyCards: DutyCard[];
  imams: ImamRow[];
  gorevler: Gorev[];
  program: ProgramItem[];
  sozler: Soz[];
}
