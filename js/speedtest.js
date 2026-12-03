// Speed and latency tests against configured endpoints only.
import { ENDPOINTS, LIMITS } from '../config/app-config.js';
import { bps, jitter, mean, median } from './calc.js';

function randomBytes(n) {
  const b = new Uint8Array(n);
  for (let o = 0; o < n; o += 65536) crypto.getRandomValues(b.subarray(o, Math.min(n, o + 65536)));
  return b;
}
export async function downloadTest(signal) {
  if (!ENDPOINTS.download) throw new Error('notConfigured');
  const res = await fetch(ENDPOINTS.download, { headers: { Range: `bytes=0-${LIMITS.downloadTestBytes - 1}` }, signal, cache: 'no-store' });
  if (!res.ok) throw new Error('http');
  if (!res.body) throw new Error('noStreaming');
  const reader = res.body.getReader();
  let bytes = 0; const t0 = performance.now();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes >= LIMITS.downloadTestBytes) { await reader.cancel().catch(() => {}); break; }
  }
  const ms = performance.now() - t0;
  return { bytes, ms, bps: bps(bytes, ms) };
}
export async function uploadTest(signal, size = LIMITS.uploadTestBytes) {
  if (!ENDPOINTS.upload) throw new Error('notConfigured');
  if (size > LIMITS.maxUploadBytes) throw new Error('tooLarge');
  const body = randomBytes(size);
  const t0 = performance.now();
  const res = await fetch(ENDPOINTS.upload, { method: 'POST', body, signal, cache: 'no-store',
    headers: { 'Content-Type': 'application/octet-stream' } });
  const ms = performance.now() - t0;
  if (!res.ok) throw new Error('http');
  let accepted = null;
  try { accepted = (await res.json()).bytesAccepted ?? null; } catch {}
  return { sent: size, accepted, ms, bps: bps(size, ms), confirmed: accepted != null };
}
export async function latencyTest(signal, n = LIMITS.latencySamples) {
  if (!ENDPOINTS.latency) throw new Error('notConfigured');
  const rtts = []; let failed = 0;
  const sep = ENDPOINTS.latency.includes('?') ? '&' : '?';
  for (let i = 0; i < n && !signal.aborted; i++) {
    const t0 = performance.now();
    try {
      const r = await fetch(`${ENDPOINTS.latency}${sep}_=${Date.now()}${i}`, { cache: 'no-store', signal });
      if (!r.ok) { failed++; continue; }
      await r.arrayBuffer();
      rtts.push(performance.now() - t0);
    } catch (e) { if (signal.aborted) throw e; failed++; }
  }
  return { meanMs: mean(rtts), medianMs: median(rtts), jitterMs: jitter(rtts), samples: rtts.length, failed };
}
