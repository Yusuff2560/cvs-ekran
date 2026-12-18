export function uid(prefix = ''): string {
  const r = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  return prefix ? `${prefix}_${r}` : r;
}
