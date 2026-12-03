# Data Burner 1.0.0 (core build)

A bilingual (English / বাংলা), account-free PWA for controlled data transfers, speed tests, and a live monitor. Static files only; deploy to GitHub Pages.

## Status
Included: navigation (five-item bottom bar, desktop sidebar), dark / light / system themes, EN/BN UI, Burner (presets, custom target, pause and resume via verified Range requests, stop, bounded retry, streaming byte accounting), speed test (download, upload, HTTP latency, jitter), live monitor graph, IndexedDB history with CSV export, retention limit, delete-all, service-worker offline shell with update prompt, unit tests.

Not included yet: in-app scheduler, session replay, PDF export, diagnostics page, alert thresholds, multi-connection tests, comparison analytics, a native install button (install guidance is in About), and a dedicated locales/ folder (strings live in js/i18n.js).

## Endpoints (required before any test or transfer runs)
Edit `config/app-config.js`. Until these are set, the app shows "Endpoint not configured" and never contacts a substitute server.

- **Download**: HTTPS, streaming GET; CORS allowing your Pages origin; `Access-Control-Expose-Headers: Content-Range, ETag`; `Accept-Ranges: bytes`; stable `ETag`; size cap.
- **Upload**: HTTPS POST; CORS preflight allowed; accepts only generated payloads; enforces max body size; discards data; returns `{"bytesAccepted": n}` if it can confirm.
- **Latency**: HTTPS GET; lightweight; `Cache-Control: no-store`; CORS enabled.

Use only endpoints you own or are authorized to use, and rate-limit them.

## Measurement definitions
- Throughput (bps) = bytes × 8 ÷ seconds (monotonic `performance.now()`). Mbps = bps ÷ 1,000,000.
- Burner progress = received bytes ÷ target × 100, clamped for display. The raw count is kept.
- Average (active) = received bytes × 8 ÷ active transfer time. Pauses are excluded.
- Latency = median of application-level HTTP round-trip times. This is **not** ICMP ping.
- Jitter = mean absolute difference between consecutive latency samples.

## Limits
Carrier counters, protocol overhead, retries, other tabs, and OS traffic can differ from the app's count. The app does not measure all device traffic. Transfers cannot continue after the page closes or the device locks. Network-type detection is missing in many browsers, so the app asks for confirmation instead of guessing.

## Deploy to GitHub Pages
1. Create a repo named `data-burner` and upload all files, keeping `.nojekyll`.
2. Settings → Pages → deploy from branch `main`, folder `/`.
3. Open the HTTPS URL. All paths are relative, so project subpaths work.
4. Add endpoint URLs to `config/app-config.js`, commit, then test CORS and limits.
5. Test install and offline mode on Android Chrome.

Optional icon regeneration: `python3 -c` with the generator in the build notes, or replace `assets/icons/*.png` with your own 192 and 512 px artwork.

## Tests
`node --test tests/calc.test.js`

## Privacy
No accounts, trackers, or ads. Sessions are kept in IndexedDB on the device. Endpoint operators receive normal request metadata (IP address, request time).
