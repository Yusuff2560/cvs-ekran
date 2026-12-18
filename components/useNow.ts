'use client';
import { useEffect, useState } from 'react';

/** Current time, refreshed every `ms` (aligned to the second). Optional offset fixes a wrong device clock. */
export function useNow(ms = 1000, offset = 0): Date {
  const [now, setNow] = useState(() => new Date(Date.now() + offset));
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      setNow(new Date(Date.now() + offset));
      t = setTimeout(tick, ms - (Date.now() % ms) + 5);
    };
    tick();
    return () => clearTimeout(t);
  }, [ms, offset]);
  return now;
}
