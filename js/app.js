import { ENDPOINTS, LIMITS } from '../config/app-config.js';
import { t, setLang, applyI18n } from './i18n.js';
import { Burner } from './burner.js';
import { downloadTest, uploadTest, latencyTest } from './speedtest.js';
import { sizeOf, fmtBytes, fmtBps, fmtSecs, progress, etaSeconds, isHttps } from './calc.js';
import * as db from './db.js';

const $ = id => document.getElementById(id);
const MORE = new Set(['history', 'settings', 'about']);
const VIEWS = new Set(['home', 'burner', 'speed', 'monitor', 'more', ...MORE]);
const PRESETS = [['100', 'M'], ['500', 'M'], ['1', 'G'], ['2', 'G'], ['5', 'G']];
const KEY = 'db.prefs';
const prefs = { theme: 'dark', unit: 'dec', lang: 'en', retries: 3, retention: 50, lastTest: null,
  ...(() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })() };
const savePrefs = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} };
const burner = new Burner();
let speedCtl = null, chartPaused = false, chartRange = 60;

const say = (el, msg) => { el.textContent = msg; };
const errText = code => { const c = String(code || 'network'); return t('err_' + (c.startsWith('http') ? 'http' : c)); };
const isBurnerActive = () => ['running', 'recovering', 'paused'].includes(burner.state);
const monitorVisible = () => !$('main').querySelector('[data-view="monitor"]').hidden;
function updateEstop() { $('estop').hidden = !(speedCtl || isBurnerActive()); }
function applyTheme() {
  const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
function showBanner(msg, actionLabel, onAction) {
  const b = $('banner'); b.hidden = false; b.textContent = msg;
  if (actionLabel) {
    const btn = Object.assign(document.createElement('button'), { className: 'btn', textContent: actionLabel });
    btn.onclick = onAction; b.append(' ', btn);
  }
}
function hideBanner() { $('banner').hidden = true; $('banner').textContent = ''; }

// Router
function route() {
  const v = location.hash.replace(/^#\//, '') || 'home';
  const view = VIEWS.has(v) ? v : 'home';
  document.querySelectorAll('[data-view]').forEach(s => { s.hidden = s.dataset.view !== view; });
  const navKey = MORE.has(view) ? 'more' : view;
  document.querySelectorAll('[data-nav]').forEach(a => a.setAttribute('aria-current', a.dataset.nav === navKey ? 'page' : 'false'));
  if (view === 'history') renderHistory();
  if (view === 'settings') renderSettings();
  if (view === 'monitor') drawChart();
  $('main').focus({ preventScroll: true });
}

// Dashboard
const card = (label, val, status) =>
  `<article class="card"><h2>${label}</h2><p class="val">${val}</p><span class="tag ${status}">${t('status_' + status)}</span></article>`;
function renderHome() {
  const L = prefs.lastTest || {}, cfg = !!ENDPOINTS.download;
  const st = v => (!cfg ? 'unavail' : v == null ? 'none' : 'last');
  const v = (x, f) => (x == null ? '—' : f(x));
  const live = burner.state === 'running' || burner.state === 'recovering';
  $('cards').innerHTML = [
    card(t('download'), v(L.downloadBps, fmtBps), st(L.downloadBps)),
    card(t('upload'), v(L.uploadBps, fmtBps), st(L.uploadBps)),
    card(t('latency'), v(L.latencyMs, x => `${x.toFixed(1)} ms`), st(L.latencyMs)),
    card(t('jitter'), v(L.jitterMs, x => `${x.toFixed(1)} ms`), st(L.jitterMs)),
    card(t('session_rx'), fmtBytes(burner.received, prefs.unit), !cfg ? 'unavail' : live ? 'live' : burner.received ? 'last' : 'none'),
  ].join('');
  if (!cfg) showBanner(t('no_config')); else if (!navigator.onLine) showBanner(t('offline')); else hideBanner();
}

// Burner
const PRESET = $('preset');
function fillPresets() {
  const u = prefs.unit === 'bin', sel = PRESET.value;
  PRESET.innerHTML = PRESETS.map(([n, p]) => {
    const label = p === 'G' ? `${n} ${u ? 'GiB' : 'GB'}` : `${n} ${u ? 'MiB' : 'MB'}`;
    return `<option value="${n}${p}">${label}</option>`;
  }).join('') + `<option value="custom">${t('custom')}</option>`;
  PRESET.value = [...PRESET.options].some(o => o.value === sel) ? sel : '100M';
  $('custom').hidden = PRESET.value !== 'custom';
  $('unitNote').textContent = t(u ? 'unit_note_bin' : 'unit_note_dec');
}
function targetBytes() {
  let b;
  if (PRESET.value === 'custom') b = sizeOf(Number($('custom').value), 'M', prefs.unit);
  else { const m = /^(\d+)([MG])$/.exec(PRESET.value); b = sizeOf(Number(m[1]), m[2], prefs.unit); }
  return b > 0 && b <= LIMITS.maxTargetBytes ? Math.round(b) : null;
}
function renderBurner() {
  const b = burner, pct = b.progressPct(), rem = Math.max(0, b.target - b.received);
  const eta = etaSeconds(rem, b.speed / 8);
  $('bBar').style.width = `${pct}%`;
  $('bBar').parentElement.setAttribute('aria-valuenow', String(Math.round(pct)));
  const host = ENDPOINTS.download ? new URL(ENDPOINTS.download).host : '—';
  $('bStats').innerHTML = [
    [t('received'), fmtBytes(b.received, prefs.unit)], [t('remaining'), fmtBytes(rem, prefs.unit)],
    [t('progress'), `${pct.toFixed(1)}%`], [t('speed'), fmtBps(b.speed)], [t('avg'), fmtBps(b.avgBps())],
    [t('peak'), fmtBps(b.peak)], [t('elapsed'), fmtSecs(b.activeMs / 1000)],
    [t('eta'), eta == null ? t('calculating') : fmtSecs(eta)], [t('endpoint'), host], [t('state'), t('state_' + b.state)],
  ].map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('');
  const active = ['running', 'recovering'].includes(b.state), paused = b.state === 'paused';
  $('bStart').hidden = active || paused;
  $('bPause').hidden = !active;
  $('bResume').hidden = !paused;
  $('bStop').hidden = !(active || paused);
  updateEstop();
}
PRESET.onchange = () => { $('custom').hidden = PRESET.value !== 'custom'; };
$('bStart').onclick = async () => {
  const target = targetBytes();
  if (!target) return say($('bMsg'), t('err_badTarget'));
  if (!ENDPOINTS.download || !isHttps(ENDPOINTS.download)) return say($('bMsg'), t('err_notConfigured'));
  const ct = navigator.connection?.type, warn = [];
  if (!ct || ct === 'cellular') warn.push(ct ? t('net_cell') : t('net_unknown'));
  if (target >= 1e9) warn.push(t('confirm_large'));
  if (warn.length && !confirm(`${warn.join('\n')}\n${t('confirm_go')}`)) return;
  say($('bMsg'), '');
  burner.start(target, { maxRetries: prefs.retries, retryDelay: 3000 })
    .catch(e => say($('bMsg'), errText(e.message)));
};
$('bPause').onclick = () => burner.pause();
$('bResume').onclick = () => burner.resume();
$('bStop').onclick = () => burner.stop();
burner.addEventListener('update', () => { renderBurner(); renderHome(); if (!chartPaused && monitorVisible()) drawChart(); });
burner.addEventListener('done', () => {
  renderBurner(); renderHome();
  say($('bMsg'), burner.state === 'completed' ? t('msg_done') : burner.state === 'failed' ? errText(burner.error) : t('cancelled'));
  db.trimHistory(prefs.retention).catch(() => {});
});

// Speed test
document.querySelectorAll('[data-test]').forEach(btn => { btn.onclick = () => runSpeed(btn.dataset.test); });
function renderSpeed() {
  const L = prefs.lastTest;
  if (!L) { $('sResults').innerHTML = ''; return; }
  const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  $('sResults').innerHTML = [
    row(t('download'), fmtBps(L.downloadBps)), row(t('upload'), fmtBps(L.uploadBps)),
    row(t('latency'), L.latencyMs == null ? '—' : `${L.latencyMs.toFixed(1)} ms`),
    row(t('jitter'), L.jitterMs == null ? '—' : `${L.jitterMs.toFixed(1)} ms`),
    row(t('status_last'), new Date(L.at).toLocaleString(document.documentElement.lang)),
  ].join('');
}
async function runSpeed(mode) {
  if (speedCtl || isBurnerActive()) return;
  speedCtl = new AbortController();
  const sig = speedCtl.signal, r = {}, startedAt = Date.now();
  let status = 'completed', err = '';
  say($('sMsg'), t('running')); updateEstop();
  try {
    if (mode === 'quick' || mode === 'down') {
      const d = await downloadTest(sig); r.downloadBps = d.bps; r.downloadedBytes = d.bytes;
    }
    if (mode === 'quick' || mode === 'up') {
      const u = await uploadTest(sig); r.uploadBps = u.bps; r.uploadedBytes = u.accepted ?? u.sent;
    }
    if (mode === 'quick' || mode === 'lat') {
      const l = await latencyTest(sig); r.latencyMs = l.medianMs; r.jitterMs = l.jitterMs;
    }
    say($('sMsg'), '');
  } catch (e) {
    if (sig.aborted) { status = 'stopped'; say($('sMsg'), t('cancelled')); }
    else { status = 'failed'; err = e instanceof TypeError ? 'network' : e.message; say($('sMsg'), errText(err)); }
  } finally {
    speedCtl = null; updateEstop();
  }
  const endedAt = Date.now();
  if (Object.keys(r).length) { prefs.lastTest = { ...prefs.lastTest, ...r, at: endedAt }; savePrefs(); }
  renderSpeed(); renderHome();
  db.put('sessions', { id: crypto.randomUUID(), type: 'speedtest', targetBytes: 0,
    downloadedBytes: r.downloadedBytes ?? 0, uploadedBytes: r.uploadedBytes ?? 0, startedAt, endedAt,
    durationMs: endedAt - startedAt, status, endpointId: mode, errorSummary: err,
    downloadBps: r.downloadBps ?? null, uploadBps: r.uploadBps ?? null,
    latencyMs: r.latencyMs ?? null, jitterMs: r.jitterMs ?? null })
    .then(() => db.trimHistory(prefs.retention)).catch(() => {});
}

// Monitor
function drawChart() {
  const c = $('chart'), ctx = c.getContext('2d'), dpr = devicePixelRatio || 1;
  const w = c.clientWidth, h = c.clientHeight;
  if (!w) return;
  c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  ctx.clearRect(0, 0, w, h);
  const data = burner.samples.slice(-chartRange);
  const max = Math.max(1e6, ...data.map(s => s.dl));
  if (data.length > 1) {
    ctx.strokeStyle = css('--down'); ctx.lineWidth = 2; ctx.beginPath();
    data.forEach((s, i) => {
      const x = (i / (data.length - 1)) * w, y = h - (s.dl / max) * (h - 16) - 8;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
  }
  ctx.fillStyle = css('--muted'); ctx.font = '12px system-ui';
  ctx.fillText(fmtBps(max), 8, 14);
  if (!data.length) ctx.fillText('—', w / 2, h / 2);
}
document.querySelectorAll('[data-range]').forEach(b => { b.onclick = () => { chartRange = +b.dataset.range; drawChart(); }; });
$('mPause').onclick = () => {
  chartPaused = !chartPaused;
  $('mPause').textContent = t(chartPaused ? 'mon_resume' : 'mon_pause');
  if (!chartPaused) drawChart();
};
$('mExport').onclick = () => downloadCsv('samples.csv', ['timestamp', 'downloadBps', 'cumulativeBytes'],
  burner.samples.map(s => [new Date(s.t).toISOString(), Math.round(s.dl), s.cum]));
const connState = () => say($('mConn'), t(navigator.onLine ? 'conn_online' : 'conn_offline'));
addEventListener('online', () => { connState(); hideBanner(); });
addEventListener('offline', () => { connState(); showBanner(t('offline')); });
addEventListener('resize', () => { if (monitorVisible()) drawChart(); });

// History and CSV
async function renderHistory() {
  const rows = (await db.getAll('sessions')).sort((a, b) => b.startedAt - a.startedAt);
  $('hList').innerHTML = rows.length ? rows.map(r => {
    const type = r.type === 'burner' ? t('type_burner') : t('type_speedtest');
    const amount = r.type === 'burner' ? `${fmtBytes(r.downloadedBytes, prefs.unit)} / ${fmtBytes(r.targetBytes, prefs.unit)}`
      : `${fmtBps(r.downloadBps)} ↓ · ${fmtBps(r.uploadBps)} ↑`;
    return `<li><strong>${type} · ${t('state_' + r.status)}</strong><br><span class="muted">${new Date(r.startedAt).toLocaleString(document.documentElement.lang)} · ${amount}</span></li>`;
  }).join('') : `<li class="muted">${t('no_history')}</li>`;
}
async function exportCsv() {
  const rows = await db.getAll('sessions');
  const cols = ['id', 'type', 'status', 'startedAt', 'endedAt', 'durationMs', 'targetBytes', 'downloadedBytes', 'uploadedBytes', 'downloadBps', 'uploadBps', 'latencyMs', 'jitterMs', 'errorSummary'];
  const cell = (r, c) => {
    const v = r[c];
    if (v == null) return '';
    return c.endsWith('At') ? new Date(v).toISOString() : v;
  };
  downloadCsv('data-burner-sessions.csv', cols, rows.map(r => cols.map(c => cell(r, c))));
}
function downloadCsv(name, cols, rows) {
  const esc = v => `"${String(v).replace(/"/g, '""')}"`;
  const text = [cols, ...rows].map(r => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('hExport').onclick = exportCsv;
$('hDelete').onclick = async () => {
  if (!confirm(t('delete_confirm'))) return;
  await db.clearAll().catch(() => {});
  try { localStorage.removeItem(KEY); } catch {}
  Object.keys(prefs).forEach(k => { delete prefs[k]; });
  Object.assign(prefs, { theme: 'dark', unit: 'dec', lang: 'en', retries: 3, retention: 50, lastTest: null });
  setLang('en'); renderAll();
};

// Settings
function renderSettings() {
  $('sLang').value = prefs.lang; $('sTheme').value = prefs.theme; $('sUnit').value = prefs.unit;
  $('sRetry').value = prefs.retries; $('sRetention').value = prefs.retention;
  $('sEp').textContent = Object.values(ENDPOINTS).every(Boolean) ? t('ep_ok') : t('ep_missing');
}
$('sLang').onchange = e => { prefs.lang = e.target.value; savePrefs(); setLang(prefs.lang); renderAll(); };
$('sTheme').onchange = e => { prefs.theme = e.target.value; savePrefs(); applyTheme(); };
$('sUnit').onchange = e => { prefs.unit = e.target.value; savePrefs(); fillPresets(); renderAll(); };
$('sRetry').onchange = e => { prefs.retries = Math.min(5, Math.max(0, +e.target.value || 0)); savePrefs(); };
$('sRetention').onchange = e => { prefs.retention = Math.min(500, Math.max(10, +e.target.value || 50)); savePrefs(); };

// PWA update prompt
function promptUpdate(reg) {
  showBanner(t('update_text'), t('update_btn'), () => reg.waiting?.postMessage('skip-waiting'));
}

// Re-render everything after language, unit, or reset changes
function renderAll() {
  applyI18n(); fillPresets(); renderHome(); renderBurner(); renderSpeed(); renderSettings();
  connState(); if (monitorVisible()) drawChart();
  route();
}

// Init
setLang(prefs.lang);
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
addEventListener('hashchange', route);
$('estop').onclick = () => { burner.stop(); speedCtl?.abort(); updateEstop(); };
if (!('ReadableStream' in self)) showBanner(t('unsupported_stream'));
else if (!('indexedDB' in self)) showBanner(t('unsupported_idb'));
renderAll();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    if (reg.waiting && navigator.serviceWorker.controller) promptUpdate(reg);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) promptUpdate(reg); });
    });
  }).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}
