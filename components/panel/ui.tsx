'use client';
import type { ReactNode } from 'react';
import Icon from './Icon';
import { useDb } from './DbContext';
import { DAY_SHORT } from '@/lib/defaults';

export function SaveState() {
  const { saving } = useDb();
  if (saving === 'idle') return null;
  const t = saving === 'busy' ? 'Kaydediliyor…' : saving === 'saved' ? 'Kaydedildi · ekranlara 10 sn içinde yansır' : 'Kaydedilemedi, tekrar deneyin';
  return <span className={`save-state ${saving === 'busy' ? 'busy' : saving === 'error' ? 'err' : ''}`}><i />{t}</span>;
}

export function PageHead({ title, crumb, children }: { title: ReactNode; crumb?: ReactNode; children?: ReactNode }) {
  return (
    <div className="tb">
      <h1>{title}</h1>
      {crumb && <span className="crumb">{crumb}</span>}
      <div className="sp" />
      <SaveState />
      {children}
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return <button type="button" aria-label={label} aria-pressed={on} className={`sw ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />;
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map(([v, l]) => <button type="button" key={v} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

export function Days({ value, onChange, allLabel = 'Her gün' }: { value: number[]; onChange: (v: number[]) => void; allLabel?: string }) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const all = value.length === 0 || value.length === 7;
  return (
    <div className="chips">
      <button type="button" className={`chip ${all ? 'on' : ''}`} onClick={() => onChange([])}>{allLabel}</button>
      {order.map((d) => {
        const on = !all && value.includes(d);
        return (
          <button type="button" key={d} className={`chip ${on ? 'on' : ''}`}
            onClick={() => {
              const base = all ? [] : value;
              const next = on ? base.filter((x) => x !== d) : [...base, d];
              onChange(next.length === 7 ? [] : next);
            }}>{DAY_SHORT[d]}</button>
        );
      })}
    </div>
  );
}

export function Modal({ title, sub, onClose, children, footer, wide }: { title: string; sub?: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <div className="ov" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal>
        <div className="mh"><h3>{title}</h3><button className="btn sm icon ghost x" onClick={onClose} aria-label="Kapat"><Icon n="x" size={16} /></button></div>
        {sub && <div className="mp">{sub}</div>}
        <div className="mb">{children}</div>
        {footer && <div className="mf">{footer}</div>}
      </div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="eic"><Icon n={icon} /></div>
      <h3>{title}</h3>
      <p style={{ maxWidth: 460, margin: '0 auto 18px', lineHeight: 1.5 }}>{text}</p>
      {action}
    </div>
  );
}

export function Loading() {
  return <div className="empty">Yükleniyor…</div>;
}

export function confirmDelete(what: string) {
  return window.confirm(`${what} silinsin mi? Bu işlem geri alınamaz.`);
}
