// Pure calculation helpers. Formulas are documented in README.md.
export const STEP = { dec: 1000, bin: 1024 };
export const sizeOf = (n, prefix, unit) => Math.round(n * (prefix === 'G' ? STEP[unit] ** 3 : STEP[unit] ** 2));
export const bps = (bytes, ms) => (ms > 0 ? (bytes * 8) / (ms / 1000) : 0);
export const progress = (received, target) => (target > 0 ? Math.min(100, (received / target) * 100) : 0);
export const etaSeconds = (remainingBytes, bytesPerSec) => (bytesPerSec > 0 ? remainingBytes / bytesPerSec : null);
export const mean = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
export const median = a => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
// Jitter = mean absolute difference between consecutive latency samples.
export const jitter = a => (a.length < 2 ? null : mean(a.slice(1).map((x, i) => Math.abs(x - a[i]))));
export function parseContentRange(h) {
  const m = /^bytes (\d+)-(\d+)\/(\d+|\*)$/.exec(h || '');
  return m ? { start: +m[1], end: +m[2] } : null;
}
export const isHttps = u => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
export const fmtBps = b => (b == null ? '—' : `${(b / 1e6).toFixed(2)} Mbps`);
export const fmtSecs = s => (s == null ? '—' : new Date(Math.max(0, s) * 1000).toISOString().slice(11, 19));
export function fmtBytes(n, unit = 'dec') {
  const names = unit === 'bin' ? ['B', 'KiB', 'MiB', 'GiB'] : ['B', 'KB', 'MB', 'GB'];
  const step = STEP[unit];
  let v = n, i = 0;
  while (v >= step && i < 3) { v /= step; i++; }
  return `${v.toFixed(i ? 2 : 0)} ${names[i]}`;
}
