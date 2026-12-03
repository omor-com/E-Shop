import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../js/calc.js';
import { Burner } from '../js/burner.js';

test('unit conversion', () => {
  assert.equal(c.sizeOf(100, 'M', 'dec'), 100_000_000);
  assert.equal(c.sizeOf(1, 'G', 'dec'), 1_000_000_000);
  assert.equal(c.sizeOf(1, 'G', 'bin'), 1_073_741_824);
});
test('throughput', () => {
  assert.equal(c.bps(1_000_000, 1000), 8_000_000);
  assert.equal(c.bps(5, 0), 0);
});
test('progress clamps to 100 and handles zero target', () => {
  assert.equal(c.progress(150, 100), 100);
  assert.equal(c.progress(50, 100), 50);
  assert.equal(c.progress(5, 0), 0);
});
test('mean and median', () => {
  assert.equal(c.mean([1, 2, 3]), 2);
  assert.equal(c.median([1, 4, 2, 3]), 2.5);
});
test('jitter = mean absolute difference of consecutive samples', () => {
  assert.equal(c.jitter([10, 20, 15]), 7.5);
  assert.equal(c.jitter([5]), null);
});
test('Content-Range parsing', () => {
  assert.deepEqual(c.parseContentRange('bytes 100-199/1000'), { start: 100, end: 199 });
  assert.equal(c.parseContentRange('garbage'), null);
});
test('HTTPS validation', () => {
  assert.equal(c.isHttps('https://example.org/x'), true);
  assert.equal(c.isHttps('http://example.org'), false);
  assert.equal(c.isHttps('nope'), false);
});
test('ETA unavailable at zero speed', () => {
  assert.equal(c.etaSeconds(1000, 100), 10);
  assert.equal(c.etaSeconds(1000, 0), null);
});
test('burner refuses to run without a configured endpoint', async () => {
  await assert.rejects(() => new Burner().start(100_000_000), /notConfigured/);
});
