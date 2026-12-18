'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Renders a fixed 1920×1080 canvas scaled to fit its container. */
export default function Stage({ children, className = '', rounded = false }: { children: ReactNode; className?: string; rounded?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setScale(Math.min(el.clientWidth / 1920, el.clientHeight / 1080));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className={`stage-wrap ${className}`}>
      <div
        className={`stage ${rounded ? 'stage-rounded' : ''}`}
        style={{ transform: `translate(-50%, -50%) scale(${scale})`, visibility: scale ? 'visible' : 'hidden' }}
      >
        {children}
      </div>
    </div>
  );
}
