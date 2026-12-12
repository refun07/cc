import test from 'node:test';
import assert from 'node:assert/strict';
import { decoratorEstimateTotals } from './decoratorEstimates.js';

test('decorator estimates sum each session independently from stored items', () => {
  const items = [15000, 2000, 7200, 10000].map(amount => ({ amounts: { half_day_morning: amount, half_day_evening: amount, full_day: amount * 2 } }));
  const before = JSON.stringify(items), totals = decoratorEstimateTotals(items);
  assert.deepEqual(totals.half_day_morning, { amount: 34200, complete: true });
  assert.deepEqual(totals.half_day_evening, { amount: 34200, complete: true });
  assert.deepEqual(totals.full_day, { amount: 68400, complete: true });
  assert.equal(JSON.stringify(items), before);
});

test('missing estimates are not invented as zero or reported complete', () => {
  const totals = decoratorEstimateTotals([{ amounts: { half_day_morning: 100 } }, { amounts: { half_day_morning: '', half_day_evening: 0 } }]);
  assert.deepEqual(totals.half_day_morning, { amount: 100, complete: false });
  assert.deepEqual(totals.half_day_evening, { amount: 0, complete: false });
  assert.deepEqual(totals.full_day, { amount: null, complete: false });
  assert.deepEqual(decoratorEstimateTotals([]).full_day, { amount: null, complete: false });
});

test('decimal strings reconcile in poisha and zero remains valid', () => {
  const totals = decoratorEstimateTotals([{ amounts: { full_day: '0.10' } }, { amounts: { full_day: '0.20' } }, { amounts: { full_day: 0 } }]);
  assert.deepEqual(totals.full_day, { amount: 0.3, complete: true });
});

test('invalid or negative values never enter estimated totals', () => {
  assert.deepEqual(decoratorEstimateTotals([{ amounts: { full_day: -1 } }, { amounts: { full_day: 'bad' } }]).full_day, { amount: null, complete: false });
});
