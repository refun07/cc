import test from 'node:test';
import assert from 'node:assert/strict';
import { startHomepageRefresh } from './homepageRefresh.js';

function setup(load) {
  const windowTarget = new EventTarget();
  const documentTarget = new EventTarget();
  documentTarget.visibilityState = 'visible';
  let tick, cleared = false;
  windowTarget.setInterval = (fn, delay) => { assert.equal(delay, 30000); tick = fn; return 1; };
  windowTarget.clearInterval = (id) => { assert.equal(id, 1); cleared = true; };
  const values = [];
  const stop = startHomepageRefresh({ load, commit: (data) => values.push(data), windowTarget, documentTarget });
  return { windowTarget, documentTarget, values, stop, tick: () => tick(), cleared: () => cleared };
}
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };

test('loads initially and polls current totals without remounting', async () => {
  let current = { events: 0, recycled: 0 };
  const qa = setup(async () => current);
  await flush();
  current = { events: 1, recycled: 20.25 };
  await qa.tick();
  assert.deepEqual(qa.values, [{ events: 0, recycled: 0 }, { events: 1, recycled: 20.25 }]);
  qa.stop();
  assert.equal(qa.cleared(), true);
});

test('focus, back navigation and network recovery immediately refresh', async () => {
  let reads = 0;
  const qa = setup(async () => ++reads);
  await flush();
  for (const event of ['focus', 'pageshow', 'online']) {
    qa.windowTarget.dispatchEvent(new Event(event));
    await flush();
  }
  assert.deepEqual(qa.values, [1, 2, 3, 4]);
  qa.stop();
  qa.windowTarget.dispatchEvent(new Event('focus'));
  await qa.tick();
  assert.equal(reads, 4);
});

test('hidden tabs do not poll and visibility restoration refreshes', async () => {
  let reads = 0;
  const qa = setup(async () => ++reads);
  await flush();
  qa.documentTarget.visibilityState = 'hidden';
  await qa.tick();
  qa.windowTarget.dispatchEvent(new Event('focus'));
  assert.equal(reads, 1);
  qa.documentTarget.visibilityState = 'visible';
  qa.documentTarget.dispatchEvent(new Event('visibilitychange'));
  await flush();
  assert.deepEqual(qa.values, [1, 2]);
  qa.stop();
});

test('overlapping triggers make one request and unmount ignores pending responses', async () => {
  let resolve, reads = 0;
  const qa = setup(() => { reads++; return new Promise((done) => { resolve = done; }); });
  await qa.tick();
  qa.windowTarget.dispatchEvent(new Event('focus'));
  assert.equal(reads, 1);
  qa.stop();
  resolve({ events: 99 });
  await flush();
  assert.deepEqual(qa.values, []);
});

test('request errors keep last real totals and subsequent polls recover', async () => {
  let fail = false;
  const qa = setup(async () => { if (fail) throw new Error('Offline'); return 7; });
  await flush();
  fail = true;
  await qa.tick();
  assert.deepEqual(qa.values, [7]);
  fail = false;
  await qa.tick();
  assert.deepEqual(qa.values, [7, 7]);
  qa.stop();
});
