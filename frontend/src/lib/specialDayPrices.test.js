import test from 'node:test';
import assert from 'node:assert/strict';
import { datedSessionPrice } from './specialDayPrices.js';
test('Friday and Saturday overrides use calendar dates with normal weekday fallback', () => {
  const centre = { morning_price: 100, evening_price: 200, full_day_price: 300, special_prices: { friday: { half_day_morning: 150 }, saturday: { full_day: 400 } } };
  assert.equal(datedSessionPrice(centre, null, 'half_day_morning', '2026-11-13'), 150);
  assert.equal(datedSessionPrice(centre, null, 'full_day', '2026-11-14'), 400);
  assert.equal(datedSessionPrice(centre, null, 'half_day_morning', '2026-11-15'), 100);
  assert.equal(datedSessionPrice(centre, null, 'half_day_evening', '2026-11-13'), 200);
  assert.equal(datedSessionPrice(centre, null, 'full_day', ''), 300);
});
test('floor blank values use floor normal rate, and explicit zero is not blank', () => {
  const centre = { morning_price: 100, special_prices: { friday: { half_day_morning: 150 } } };
  const floor = { morning_price: 80, special_prices: { friday: { half_day_morning: null }, saturday: { half_day_morning: 0 } } };
  assert.equal(datedSessionPrice(centre, floor, 'half_day_morning', '2026-11-13'), 80);
  assert.equal(datedSessionPrice(centre, floor, 'half_day_morning', '2026-11-14'), 0);
});
