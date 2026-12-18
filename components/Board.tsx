'use client';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Content, DutyCard, Gorev, ImamRow, Playlist, ProgramItem, Settings, Soz } from '@/lib/types';
import { DAY_NAMES } from '@/lib/defaults';
import { hhmm, prayerClock, prayerDateKey, namazWindow, nextPrayer, prayerTimes } from '@/lib/prayer';
import AutoFitImage from './AutoFitImage';
import Weather from './Weather';
import { currentProgram, nextProgram } from '@/lib/schedule';

export interface BoardData {
  settings: Settings;
  playlist: Playlist | null;
  contents: Content[];
  dutyCards: DutyCard[];
  imams: ImamRow[];
  gorevler: Gorev[];
  program: ProgramItem[];
  sozler: Soz[];
}

const W = 1920, H = 1080, PAD = 40, GAP = 28;
const pad2 = (n: number) => String(Math.max(0, n)).padStart(2, '0');

function dateLabel(now: Date) {
  return now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + DAY_NAMES[now.getDay()];
}

type Rect = { x: number; y: number; w: number; h: number };
const pos = (r: Rect): CSSProperties => ({ left: r.x, top: r.y, width: r.w, height: r.h });

export function computeRects(pl: Playlist | null) {
  const layout = pl?.layout;
  const b = layout?.boxes ?? { topbar: true, main: true, vazife: true, countdown: true, note: true, gorevler: true };
  const mainW = layout?.mainW ?? 68;
  const bottomH = layout?.bottomH ?? 200;
  const top = b.topbar ? 124 : PAD;
  const bottom = H - PAD;
  const rightOn = b.vazife || b.note || b.gorevler;
  const inner = W - PAD * 2;
  const leftW = rightOn ? Math.round((inner - GAP) * mainW / 100) : inner;
  const rx = PAD + leftW + GAP, rw = inner - leftW - GAP;
  const rects: Partial<Record<'main' | 'countdown' | 'side' | 'gorevler', Rect>> = {};
  rects.main = { x: PAD, y: top, w: leftW, h: (b.countdown ? bottom - bottomH - GAP : bottom) - top };
  if (b.countdown) rects.countdown = { x: PAD, y: bottom - bottomH, w: leftW, h: bottomH };
  const sideOn = b.vazife || b.note;
  if (sideOn) rects.side = { x: rx, y: top, w: rw, h: (b.gorevler ? bottom - bottomH - GAP : bottom) - top };
  if (b.gorevler) rects.gorevler = sideOn ? { x: rx, y: bottom - bottomH, w: rw, h: bottomH } : { x: rx, y: top, w: rw, h: bottom - top };
  return { rects, boxes: b };
}

/* ───────────── Board ───────────── */

export default function Board({ data, now, preview = false, forceNamaz = false }: {
  data: BoardData; now: Date; preview?: boolean; forceNamaz?: boolean;
}) {
  const { settings } = data;
  const nw = useMemo(() => namazWindow(settings, now), [settings, now]);
  if (forceNamaz) {
    const prayer = nw?.prayer ?? nextPrayer(settings, now, false);
    return <NamazBoard settings={settings} imams={data.imams} now={now} prayerName={prayer.name} at={prayer.time} phase={nw?.phase ?? 'before'} />;
  }
  if (nw && !(data.playlist && data.playlist.schedule.mode === 'namaz')) {
    return <NamazBoard settings={settings} imams={data.imams} now={now} prayerName={nw.prayer.name} at={nw.prayer.time} phase={nw.phase} />;
  }
  return <NormalBoard data={data} now={now} preview={preview} />;
}

function TopBar({ settings, now, extra }: { settings: Settings; now: Date; extra?: React.ReactNode }) {
  const np = nextPrayer(settings, now);
  return (
    <div className="b-top">
      <div className="b-identity">
        <div className="b-brand">{settings.orgName.toLocaleUpperCase('tr-TR')}</div>
        <Weather />
      </div>
      <img className="b-top-emblem" src="/valide-sultan-amblem.svg" alt="Valide Sultan" />
      {extra}
      <div className="b-meta">
        <span>{dateLabel(now)}</span>
        <span className="sep" />
        <span>{np.name} {prayerClock(np.time)}</span>
        <span className="sep" />
        <span className="clock">{hhmm(now)}</span>
      </div>
    </div>
  );
}

function NormalBoard({ data, now, preview }: { data: BoardData; now: Date; preview: boolean }) {
  const { settings, playlist } = data;
  const { rects, boxes } = computeRects(playlist);
  const items = (playlist?.items ?? []).filter((i) => data.contents.some((c) => c.id === i.contentId));
  const total = items.reduce((a, i) => a + Math.max(3, i.duration), 0);
  let cur = -1;
  if (total > 0) {
    let t = Math.floor(now.getTime() / 1000) % total;
    for (let i = 0; i < items.length; i++) {
      const d = Math.max(3, items[i].duration);
      if (t < d) { cur = i; break; }
      t -= d;
    }
  }
  const item = cur >= 0 ? items[cur] : null;
  const content = item ? data.contents.find((c) => c.id === item.contentId)! : null;

  if (item?.fullscreen && content) {
    return (
      <div className="board">
        <div className="b-full"><Slide slideId={item.id + ':' + cur} content={content} now={now} transition={item.transition} w={W} h={H} full /></div>
      </div>
    );
  }

  const note = (playlist?.note || settings.defaultNote || '').trim();
  return (
    <div className="board">
      {boxes.topbar && <TopBar settings={settings} now={now} />}
      {rects.main && (
        <section className="b-tvw" style={pos(rects.main)}>
          <div className="b-tvi">
            {items.length > 1 && (
              <div className="b-dots">{items.map((it, i) => <span key={it.id} className={i === cur ? 'on' : ''} />)}</div>
            )}
            {content && item ? (
              <Slide slideId={item.id + ':' + cur} content={content} now={now} transition={item.transition} autoFit w={rects.main.w - 28} h={rects.main.h - 28} />
            ) : (
              <div className="b-empty"><div className="b-empty-t">{settings.orgName}</div>{preview && <p>Ana içeriğe henüz içerik eklenmedi</p>}</div>
            )}
          </div>
        </section>
      )}
      {rects.side && (playlist?.sideItems?.length ? <BoxSequence items={playlist.sideItems} data={data} now={now} rect={rects.side} duties={boxes.vazife} note={boxes.note ? note : ''} /> : <SideCard data={data} now={now} rect={rects.side} showVazife={boxes.vazife} note={boxes.note ? note : ''} />)}
      {rects.countdown && <CountdownBar data={data} now={now} rect={rects.countdown} />}
      {rects.gorevler && (playlist?.bottomItems?.length ? <BoxSequence items={playlist.bottomItems} data={data} now={now} rect={rects.gorevler} compactCountdown /> : <GorevCard gorevler={data.gorevler} now={now} rect={rects.gorevler} />)}
    </div>
  );
}

/* ───────────── Main slides ───────────── */

function BoxSequence({ items, data, now, rect, duties = false, note = '', compactCountdown = false }: {
  items: NonNullable<Playlist['sideItems']>; data: BoardData; now: Date; rect: Rect; duties?: boolean; note?: string; compactCountdown?: boolean;
}) {
  const available = items.filter(item => data.contents.some(content => content.id === item.contentId));
  const duration = (value: number) => Number.isFinite(value) ? Math.max(3, value) : 15;
  const total = available.reduce((sum, item) => sum + duration(item.duration), 0);
  const pages = duties ? sidePages(data, now) : [];
  const per = Math.max(5, data.settings.vazifeRotateSeconds || 15);
  const dutySlots = duties ? Math.max(1, pages.length) : 0;
  const cycle = total + dutySlots * per;
  let elapsed = cycle ? Math.floor(now.getTime() / 1000) % cycle : 0;
  if (duties && elapsed >= total) {
    const index = Math.floor((elapsed - total) / per);
    return <SideCard data={data} now={now} rect={rect} showVazife note={note} pageIndex={index} />;
  }
  if (!available.length && !compactCountdown) {
    return <SideCard data={data} now={now} rect={rect} showVazife={duties} note={note} />;
  }
  let selected = available[0];
  for (const item of available) {
    selected = item;
    if (elapsed < duration(item.duration)) break;
    elapsed -= duration(item.duration);
  }
  const content = data.contents.find(item => item.id === selected?.contentId);
  const target = content?.target ? new Date(content.target).getTime() : NaN;
  if (compactCountdown && content?.kind === 'countdown' && Number.isFinite(target)) {
    return <CompactCountdown key={selected.id} rect={rect} title={content.title || content.name}
      detail={[content.pill, content.body].filter(Boolean).join(' · ')} seconds={Math.ceil((target - now.getTime()) / 1000)}
      transition={selected.transition} />;
  }
  return <section className="b-tvw" style={pos(rect)}><div className="b-tvi">
    {content && selected ? <Slide slideId={selected.id} content={content} now={now} transition={selected.transition} w={rect.w - 28} h={rect.h - 28} full={content.kind !== 'image'} /> : <div className="b-empty">İçerik ekleyin</div>}
  </div></section>;
}

type SlideProps = { content: Content; now: Date; transition: string; w: number; h: number; autoFit?: boolean; full?: boolean };

function Slide({ slideId, ...props }: SlideProps & { slideId: string }) {
  const [layers, setLayers] = useState({ id: slideId, content: props.content, previous: null as { id: string; content: Content } | null });
  if (layers.id !== slideId) {
    const previous = props.transition === 'fade' ? { id: layers.id, content: layers.content } : null;
    setLayers({ id: slideId, content: props.content, previous });
  }
  useEffect(() => {
    if (!layers.previous) return;
    const timer = window.setTimeout(() => setLayers(state => ({ ...state, previous: null })), 950);
    return () => clearTimeout(timer);
  }, [layers.previous]);
  return <>
    {layers.previous && <SlideContent key={layers.previous.id} {...props} content={layers.previous.content} transition="none" />}
    <SlideContent key={slideId} {...props} />
  </>;
}

function SlideContent({ content, now, transition, w, h, full, autoFit }: SlideProps) {
  const cls = `b-slide tr-${transition || 'fade'}`;
  const f = Math.min(w / 1208, h / 672);
  if (content.kind === 'image' && content.url) {
    if (autoFit) {
      return <div className={cls}><AutoFitImage key={content.url} src={content.url} width={w} height={h} /></div>;
    }
    return <div className={cls}><img className={full ? 'b-media contain' : 'b-media'} src={content.url} alt="" /></div>;
  }
  if (content.kind === 'video' && content.url) {
    return <div className={cls}><video className={full ? 'b-media contain' : 'b-media'} src={content.url} autoPlay muted loop playsInline /></div>;
  }
  if (content.kind === 'countdown') {
    const target = content.target ? new Date(content.target) : now;
    let s = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const hh = Math.floor(s / 3600); s -= hh * 3600;
    const mm = Math.floor(s / 60); const ss = s % 60;
    const parts = d > 0 ? [[d, 'gün'], [hh, 'saat'], [mm, 'dakika']] : [[hh, 'saat'], [mm, 'dakika'], [ss, 'saniye']];
    return (
      <div className={cls}>
        <div className="b-text" style={{ ['--f' as string]: f } as CSSProperties}>
          {content.pill && <span className="b-pill">{content.pill}</span>}
          {content.title && <h3 className="b-cd-title">{content.title}</h3>}
          <div className="b-cd">
            {parts.map(([v, l]) => (
              <div key={l as string}><b>{pad2(v as number)}</b><small>{l}</small></div>
            ))}
          </div>
          {content.body && <p>{content.body}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className={cls}>
      <div className="b-text" style={{ ['--f' as string]: f } as CSSProperties}>
        {content.pill && <span className="b-pill">{content.pill}</span>}
        <h2>{(content.title || content.name).split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}</h2>
        {content.body && <p>{content.body}</p>}
        {!!content.info?.filter((x) => x.value).length && (
          <div className="b-info">
            {content.info!.filter((x) => x.value).map((x, i) => <div key={i}><b>{x.label}</b>{x.value}</div>)}
          </div>
        )}
      </div>
    </div>
  );
}

/* ───────────── Side: duty cards + note ───────────── */

interface SidePage { title: string; rows: { time: string; label: string; names: string }[] }

function sidePages(data: BoardData, now: Date): SidePage[] {
  const day = now.getDay();
  const pages: SidePage[] = data.dutyCards
    .filter((c) => !c.days.length || c.days.includes(day))
    .filter((c) => c.rows.length)
    .map((c) => ({ title: c.title, rows: c.rows }));
  const im = data.imams.find((r) => r.day === day);
  if (im && (im.imam || im.muezzin)) {
    pages.push({ title: 'İmam ve Müezzin', rows: [
      ...(im.imam ? [{ time: 'İmam', label: 'Günün imamı', names: im.imam }] : []),
      ...(im.muezzin ? [{ time: 'Müezzin', label: 'Günün müezzini', names: im.muezzin }] : []),
    ] });
  }
  return pages;
}

function SideCard({ data, now, rect, showVazife, note, pageIndex }: { data: BoardData; now: Date; rect: Rect; showVazife: boolean; note: string; pageIndex?: number }) {
  const pages = showVazife ? sidePages(data, now) : [];
  const per = Math.max(5, data.settings.vazifeRotateSeconds || 15);
  const idx = pageIndex ?? (pages.length ? Math.floor(now.getTime() / 1000 / per) % pages.length : 0);
  const page = pages[idx];
  const dayLabel = DAY_NAMES[now.getDay()] + ', ' + now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  if (!showVazife) {
    return (
      <aside className="b-card b-noteonly" style={pos(rect)}>
        <div className="b-note big"><b>Hatırlatma</b>{note || '—'}</div>
      </aside>
    );
  }
  const maxRows = Math.max(1, Math.floor((rect.h - 120 - (note ? 110 : 20)) / 78));
  return (
    <aside className="b-card b-side" style={pos(rect)}>
      <div className="b-th">
        <div><small>{dayLabel}</small><h3>{page?.title || 'Günün Vazifeleri'}</h3></div>
        {pages.length > 1 && <div className="b-pg">{pages.map((_, i) => <span key={i} className={i === idx ? 'on' : ''} />)}</div>}
      </div>
      <div className="b-rows" key={idx}>
        {page ? page.rows.slice(0, maxRows).map((r, i) => (
          <div className="b-row" key={i}>
            <div className={`b-tm ${r.time.length > 5 ? 'wide' : ''}`}>{r.time}</div>
            <div><div className="t">{r.label}</div><div className="n">{r.names}</div></div>
          </div>
        )) : <div className="b-row-empty">Bugün için vazife girilmedi</div>}
      </div>
      {note && <div className="b-note"><b>Hatırlatma</b>{note}</div>}
    </aside>
  );
}

/* ───────────── Countdown bar ───────────── */

function ProgramHeading({ name, current = false }: { name: string; current?: boolean }) {
  const viewport = useRef<HTMLHeadingElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = viewport.current;
    const text = label.current;
    if (!box || !text) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animation: Animation | undefined;
    let activeDistance = -1;
    const measure = () => {
      // Fit small overruns before starting a continuous scroll.
      text.style.fontSize = '';
      if (text.offsetWidth > box.clientWidth) {
        const fit = (box.clientWidth - 4) / text.offsetWidth;
        const minimum = current ? 0.58 : 0.82;
        text.style.fontSize = `${fit >= minimum ? fit : 0.84}em`;
      }
      const distance = !motion.matches && text.offsetWidth > box.clientWidth ? text.offsetWidth + 96 : 0;
      if (distance === activeDistance) return;
      activeDistance = distance;
      animation?.cancel();
      box.toggleAttribute('data-scrolling', distance > 0);
      if (!distance) return;
      animation = text.animate([
        { transform: 'translateX(0)' },
        { transform: 'translateX(calc(-100% - 96px))' },
      ], { duration: distance / 54 * 1000, iterations: Infinity, easing: 'linear' });
    };
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(box);
    observer?.observe(text);
    window.addEventListener('resize', measure);
    motion.addListener(measure);
    document.fonts?.addEventListener('loadingdone', measure);
    return () => {
      animation?.cancel();
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      motion.removeListener(measure);
      document.fonts?.removeEventListener('loadingdone', measure);
    };
  }, [current, name]);

  const title = name.split(/([ğĞ])/u).map((part, index) =>
    index % 2 ? <span className="b-next-lift" key={index}>{part}</span> : part
  );
  return <h4 ref={viewport}><span className="b-next-title" ref={label}>{title}<span
    aria-hidden="true" className="b-next-repeat">{title}</span></span></h4>;
}

function CountdownBar({ data, now, rect }: { data: BoardData; now: Date; rect: Rect }) {
  const np = nextProgram(data.program, now);
  const current = currentProgram(data.program, now, np);
  const pr = nextPrayer(data.settings, now, false);
  const upcoming = np && np.at <= pr.time ? np : null;
  const name = upcoming ? upcoming.item.name : pr.name + ' Namazı';
  const at = upcoming?.at ?? pr.time;
  const place = upcoming ? upcoming.item.place : 'Mescit';
  const description = upcoming?.item.desc || '';
  const range = /^Bitiş (\d{2}:\d{2})(?: · (.*))?$/.exec(description);
  const details = [place, range ? range[2] : description].filter(Boolean).join(' · ');

  const remaining = Math.max(0, Math.floor((at.getTime() - now.getTime()) / 1000));
  const clock = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60].map(pad2).join(':');
  const sameEnd = current?.end.getTime() === at.getTime();
  const minutesLeft = current ? Math.ceil((current.end.getTime() - now.getTime()) / 60000) : 0;
  const progress = current
    ? (now.getTime() - current.start.getTime()) / (at.getTime() - current.start.getTime())
    : null;
  const scale = Math.min(1, rect.h / 200, rect.w / 1232);
  return (
    <section className="b-card b-bar" style={{ ...pos(rect), '--f': scale } as CSSProperties}>
      {current && (
        <div className="b-current">
          <div className="b-program-label">Şimdi</div>
          <ProgramHeading current key={current.name} name={current.name} />
          <div className="b-program-meta">
            <time>{hhmm(current.start)} – {hhmm(current.end)}</time>
            {!sameEnd && <span>· {minutesLeft} dk kaldı</span>}
          </div>
        </div>
      )}
      <div className="b-cdbox">
        <div className="b-program-label">{sameEnd ? 'Kalan süre' : 'Sıradakine kalan'}</div>
        <div className="b-nums" role="timer">{clock}</div>
        {progress !== null && (
          <div className="b-program-progress" aria-hidden="true">
            <div style={{ transform: `scaleX(${progress})` }} />
          </div>
        )}
      </div>
      <div className="b-next">
        <div className="b-program-label">Sıradaki program</div>
        <ProgramHeading key={name} name={name} />
        <div className="b-program-meta">
          <time>{hhmm(at)}{range && ` – ${range[1]}`}</time>
          {details && <span>· {details}</span>}
        </div>
      </div>
    </section>
  );
}

/* ───────────── Günün görevleri ───────────── */

function activeGorevler(list: Gorev[], now: Date) {
  const today = now.toISOString().slice(0, 10);
  return list.filter((g) => g.active && g.title && (!g.endDate || g.endDate >= today));
}

function GorevCard({ gorevler, now, rect }: { gorevler: Gorev[]; now: Date; rect: Rect }) {
  const list = activeGorevler(gorevler, now);
  const idx = list.length ? Math.floor(now.getTime() / 1000 / 10) % list.length : 0;
  const g = list[idx];
  const timerTarget = g?.timerUntil ? new Date(g.timerUntil).getTime() : NaN;
  if (g && Number.isFinite(timerTarget)) {
    const detail = [g.label?.trim(), g.until, list.length > 1 ? `${idx + 1}/${list.length}` : ''].filter(Boolean).join(' · ');
    return <CompactCountdown key={g.id} rect={rect} title={g.title} detail={detail}
      seconds={Math.ceil((timerTarget - now.getTime()) / 1000)} transition="fade" />;
  }
  return (
    <aside className="b-card b-gorev" style={pos(rect)}>
      <div className="lbl">{g?.label?.trim() || 'Günün görevi'}{list.length > 1 ? ` · ${idx + 1}/${list.length}` : ''}</div>
      {g ? (
        <div key={g.id} className="b-gorev-in">
          <h4>{g.title}</h4>
          {g.until && <span className="b-until">{g.until}</span>}
        </div>
      ) : <h4 className="muted">Bugün için görev yok</h4>}
    </aside>
  );
}

function CompactCountdown({ rect, title, detail, seconds, transition }: {
  rect: Rect; title: string; detail?: string; seconds: number; transition?: string;
}) {
  const left = Math.max(0, seconds);
  const units = [
    { label: 'Gün', value: Math.floor(left / 86400) },
    { label: 'Saat', value: Math.floor(left % 86400 / 3600) },
    { label: 'Dakika', value: Math.floor(left % 3600 / 60) },
    { label: 'Saniye', value: left % 60 },
  ];
  const scale = Math.min(rect.w / 570, rect.h / 200, 1.5);
  return (
    <aside className={`b-card b-timer-card tr-${transition || 'fade'}`}
      style={{ ...pos(rect), '--timer-unit': `${scale}px` } as CSSProperties}>
      <h4>{title}</h4>
      <div className="b-timer-units" role="timer" aria-label={units.map(({ value, label }) => `${value} ${label}`).join(', ')}>
        {units.map(({ label, value }) => <div className="b-timer-tile" key={label}>
          <FlipNumber value={pad2(value)} />
          <span className="b-timer-label">{label}</span>
        </div>)}
      </div>
      {(left === 0 || detail) && <p>{left === 0 ? 'Süre doldu' : detail}</p>}
    </aside>
  );
}

function FlipNumber({ value }: { value: string }) {
  const [frame, setFrame] = useState({ current: value, previous: value });
  if (frame.current !== value) setFrame({ current: value, previous: frame.current });
  return (
    <span className="b-timer-number" aria-hidden="true">
      <span>{value}</span>
      {frame.previous !== value && <span className="b-timer-flip" key={value}>
        <span className="b-timer-out"><span>{frame.previous}</span></span>
        <span className="b-timer-hold"><span>{frame.previous}</span></span>
        <span className="b-timer-in"><span>{value}</span></span>
      </span>}
    </span>
  );
}

/* ───────────── Namaz modu ───────────── */

const namazClock = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

function NamazBoard({ settings, imams, now, prayerName, at, phase }: {
  settings: Settings; imams: ImamRow[]; now: Date; prayerName: string; at: Date; phase: 'before' | 'after';
}) {
  const remaining = phase === 'before' ? Math.max(0, Math.ceil((at.getTime() - now.getTime()) / 1000)) : 0;
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor(remaining / 60) % 60;
  const seconds = remaining % 60;
  const timer = [hours > 0 ? String(hours) : '', pad2(minutes), pad2(seconds)].filter(Boolean).join(':');
  const progress = Math.min(100, remaining / (Math.max(1, settings.namazBefore) * 60) * 100);
  const entered = phase === 'after';
  const finalMinute = !entered && remaining <= 60;
  const weekday = new Date(prayerDateKey(at) + 'T00:00:00Z').getUTCDay();
  const assignment = imams.find(row => row.day === weekday);
  const roles = [
    { label: 'İmam', name: assignment?.imam?.trim() },
    { label: 'Müezzin', name: assignment?.muezzin?.trim() },
  ].filter(role => role.name);
  return (
    <div className={`board namaz-countdown${roles.length ? ' has-assignments' : ''}`}>
      <header className="namaz-countdown-top">
        <div>
          <div className="namaz-countdown-label">{entered ? 'Şimdi' : 'Namaz vaktine'}</div>
          <h2>{prayerName} Namazı</h2>
        </div>
        <div className="namaz-countdown-at">
          <div className="namaz-countdown-label">Vakit</div>
          <time dateTime={at.toISOString()}>{prayerClock(at)}</time>
        </div>
      </header>
      <div className="namaz-countdown-middle">
        {entered ? <div className="namaz-countdown-done">Vakit girdi</div> : (
          <div role="timer" className={['namaz-countdown-time', hours > 0 && 'long', finalMinute && 'final'].filter(Boolean).join(' ')}>{timer}</div>
        )}
        {roles.length > 0 && <aside className="namaz-countdown-assignments" aria-label="Namaz görevlileri">
          <dl>
            {roles.map(({ label, name }) => <div key={label}>
              <dt>{label}</dt>
              <dd>{name}</dd>
            </div>)}
          </dl>
        </aside>}
      </div>
      <footer className="namaz-countdown-footer">
        <div className="namaz-countdown-bar" aria-hidden="true"><i style={{ width: progress + '%' }} /></div>
        <div className="namaz-countdown-meta">
          <span>{settings.namazMessage}</span>
          <time dateTime={now.toISOString()}>{namazClock.format(now)}</time>
        </div>
      </footer>
    </div>
  );
}
