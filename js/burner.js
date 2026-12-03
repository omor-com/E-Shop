// Controlled download engine. Counts bytes actually received; enforces target; cancels on pause/stop.
import { ENDPOINTS, LIMITS } from '../config/app-config.js';
import { bps, parseContentRange, progress } from './calc.js';
import { put } from './db.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const fail = code => Object.assign(new Error(code), { code });

export class Burner extends EventTarget {
  constructor() { super(); this.reset(); }
  reset() {
    Object.assign(this, { state: 'idle', target: 0, received: 0, validator: null, ctrl: null, sid: null,
      startedAt: 0, activeMs: 0, lastTick: 0, speed: 0, peak: 0, winBytes: 0, retries: 0, maxRetries: 3,
      retryDelay: 3000, samples: [], timer: null, loop: null, error: '', finalized: false });
  }
  emit(type = 'update') { this.dispatchEvent(new Event(type)); }
  avgBps() { return this.activeMs > 0 ? bps(this.received, this.activeMs) : 0; }
  progressPct() { return progress(this.received, this.target); }

  async start(target, opts = {}) {
    if (!ENDPOINTS.download || !/^https:/.test(ENDPOINTS.download)) throw new Error('notConfigured');
    if (!(target > 0 && target <= LIMITS.maxTargetBytes)) throw new Error('badTarget');
    this.reset();
    Object.assign(this, { target, sid: crypto.randomUUID(), startedAt: Date.now(),
      maxRetries: opts.maxRetries ?? 3, retryDelay: opts.retryDelay ?? 3000 });
    this.begin();
  }
  begin() {
    this.state = 'running';
    this.lastTick = performance.now();
    this.timer ??= setInterval(() => this.tick(), 1000);
    this.loop ??= this.run().finally(() => { this.loop = null; });
    this.emit();
  }
  tick() {
    const now = performance.now(), dt = now - this.lastTick;
    this.lastTick = now;
    if (this.state !== 'running') { this.winBytes = 0; return; }
    this.activeMs += dt;
    this.speed = bps(this.winBytes, dt);
    this.winBytes = 0;
    if (this.speed > this.peak) this.peak = this.speed;
    this.samples.push({ t: Date.now(), dl: this.speed, cum: this.received });
    if (this.samples.length > LIMITS.maxSamples) this.samples.shift();
    put('samples', { sessionId: this.sid, timestamp: Date.now(), downloadBps: this.speed,
      cumulativeDownloadedBytes: this.received }).catch(() => {});
    this.emit();
  }
  async run() {
    while (this.state === 'running' && this.received < this.target) {
      this.ctrl = new AbortController();
      try {
        await this.segment(this.ctrl.signal);
        if (this.state !== 'running') break;
        if (this.received < this.target) throw fail('incomplete');
      } catch (e) {
        if (this.state !== 'running') break; // user paused or stopped: not an error
        if (['rangeUnsupported', 'rangeMismatch', 'resourceChanged', 'noStreaming'].includes(e.code)) {
          return this.finish('failed', e.code);
        }
        if (this.retries >= this.maxRetries) return this.finish('failed', e.code || 'network');
        this.retries++;
        this.state = 'recovering'; this.emit();
        await sleep(this.retryDelay);
        if (this.state !== 'recovering') break;
        this.state = 'running'; this.emit();
      }
    }
    if (this.received >= this.target) this.finish('completed');
  }
  async segment(signal) {
    // Request only the bytes still remaining, using absolute byte positions.
    const headers = { Range: `bytes=${this.received}-${this.target - 1}` };
    if (this.validator) headers['If-Range'] = this.validator;
    const res = await fetch(ENDPOINTS.download, { headers, signal, cache: 'no-store', credentials: 'omit' });
    if (!res.ok) throw fail('http');
    if (res.status === 200 && this.received > 0) throw fail('rangeUnsupported');
    if (res.status === 206) {
      const r = parseContentRange(res.headers.get('Content-Range'));
      if (!r || r.start !== this.received) throw fail('rangeMismatch');
    }
    const etag = res.headers.get('ETag');
    if (this.validator && etag && etag !== this.validator) throw fail('resourceChanged');
    this.validator ??= etag;
    if (!res.body) throw fail('noStreaming');
    const reader = res.body.getReader();
    while (true) {
      if (this.state !== 'running') { await reader.cancel().catch(() => {}); return; }
      const { done, value } = await reader.read();
      if (done) return;
      this.received += value.byteLength;
      this.winBytes += value.byteLength;
      if (this.received >= this.target) { await reader.cancel().catch(() => {}); return; }
    }
  }
  pause() {
    if (!['running', 'recovering'].includes(this.state)) return;
    this.state = 'paused'; this.ctrl?.abort(); this.emit();
  }
  resume() { if (this.state === 'paused') this.begin(); }
  stop() { this.finish('stopped'); }
  finish(status, error = '') {
    if (this.finalized) return;
    this.finalized = true;
    this.state = status;
    this.error = error;
    this.ctrl?.abort();
    clearInterval(this.timer); this.timer = null;
    const endedAt = Date.now();
    put('sessions', { id: this.sid, type: 'burner', targetBytes: this.target, downloadedBytes: this.received,
      uploadedBytes: 0, startedAt: this.startedAt, endedAt, durationMs: endedAt - this.startedAt,
      activeMs: Math.round(this.activeMs), status, endpointId: 'download', peakBps: this.peak,
      avgBps: this.avgBps(), errorSummary: error, settingsSnapshot: { maxRetries: this.maxRetries } }).catch(() => {});
    this.emit('done');
  }
}
