// Endpoint configuration. Leave a value empty until you own/authorize a real endpoint.
// All URLs must be HTTPS and must send CORS headers allowing this app's origin.
export const ENDPOINTS = {
  download: '', // Streaming GET. Should support HTTP Range + stable ETag.
  upload: '',   // Accepts generated POST bodies; returns JSON { "bytesAccepted": n } if it can confirm.
  latency: '',  // Lightweight GET, not cached.
};
export const LIMITS = {
  maxTargetBytes: 5e9,       // Hard ceiling for Burner targets
  downloadTestBytes: 20e6,   // Speed test download cap
  uploadTestBytes: 2e6,      // Default upload test size
  maxUploadBytes: 10e6,      // Hard ceiling for upload test
  latencySamples: 10,
  maxSamples: 900,           // Bounded ring buffer (about 15 min at 1 s)
};
