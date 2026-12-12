import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sessionTime } from './sessionTimes.js';
import { taka } from './format.js';

test('bill display preserves poisha so itemized amounts reconcile with the total',()=>{
  assert.equal(taka(1028.75),'৳1,028.75');assert.equal(taka(1128.75),'৳1,128.75');assert.equal(taka(100),'৳100');
});

test('session windows match the supplied day/evening schedule',()=>{
  assert.match(sessionTime('half_day_morning','bn'),/সকাল ৮টা থেকে বিকেল ৪টা/);
  assert.match(sessionTime('half_day_evening','bn'),/বিকেল ৪টা থেকে রাত ১২টা/);
  assert.match(sessionTime('full_day'),/8:00 AM/);
});
test('discovery cards and live search no longer render starting prices',()=>{
  for(const file of ['../components/CentreCard.jsx','../components/SearchPanel.jsx','../pages/Home.jsx']){
    assert.doesNotMatch(readFileSync(new URL(file,import.meta.url),'utf8'),/taka\((?:centre|c|heroCentre)\.starting_price\)/);
  }
});
test('public non-booking detail does not display starting-price widgets',()=>{
  const source=readFileSync(new URL('../pages/CentreDetail.jsx',import.meta.url),'utf8');
  assert.match(source,/bookingMode && <Section title="Session packages"/);
  const nonBooking=source.slice(source.indexOf('Choose a date and session to view pricing'));
  assert.doesNotMatch(nonBooking,/taka\(centre\.starting_price\)/);
});
