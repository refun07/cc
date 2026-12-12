import test from 'node:test';
import assert from 'node:assert/strict';
import { bookingToday, validBookingDate, restoreBookingSelection, bookingQuoteError } from './bookingQuote.js';
const centre = { capacity: 500, floors: [{id:10,capacity:200},{id:11,capacity:300}] };
test('Bangladesh booking day is stable across browser timezones and midnight',()=>{
  assert.equal(bookingToday(new Date('2026-12-09T18:01:00Z')),'2026-12-10');
  assert.equal(validBookingDate('2026-12-09','2026-12-10'),false);
  assert.equal(validBookingDate('2026-12-10','2026-12-10'),true);
  assert.equal(validBookingDate('2027-02-30','2026-12-10'),false);
});
test('expired draft cannot send an old date/session to the quote endpoint',()=>{
  const saved={floorId:10,guestCount:100,sessionSelectionVersion:1,bookingDates:[{date:'2026-11-30',session_type:'full_day'},{date:'2026-12-17',session_type:'half_day_evening'}]};
  const result=restoreBookingSelection(saved,centre,'2026-12-09');
  assert.deepEqual(result.rows,[{date:'',session_type:''},{date:'2026-12-17',session_type:'half_day_evening'}]);
  assert.equal(result.changed,true);assert.equal(saved.bookingDates[0].date,'2026-11-30');
});
test('changed floor and excessive or invalid guests are reconciled without reusing a stale session',()=>{
  const result=restoreBookingSelection({floorId:99,guestCount:999,sessionSelectionVersion:1,eventDate:'2026-12-17',sessionType:'full_day'},centre,'2026-12-09');
  assert.equal(result.floorId,10);assert.equal(result.guestCount,200);assert.equal(result.rows[0].session_type,'');assert.equal(result.changed,true);
  assert.equal(restoreBookingSelection({guestCount:'bad'},centre,'2026-12-09').guestCount,100);
});
test('valid saved choices survive and sessions are never silently selected for old drafts',()=>{
  const saved={floorId:'11',guestCount:150,sessionSelectionVersion:1,eventDate:'2026-12-17',sessionType:'half_day_morning'};
  assert.deepEqual(restoreBookingSelection(saved,centre,'2026-12-09').rows,[{date:'2026-12-17',session_type:'half_day_morning'}]);
  assert.equal(restoreBookingSelection({...saved,sessionSelectionVersion:undefined},centre,'2026-12-09').rows[0].session_type,'');
});
test('quote errors give corrective field guidance and network retry advice',()=>{
  assert.match(bookingQuoteError({response:{data:{errors:{'booking_dates.0.date':['expired']}}}},'bn'),/তারিখ/);
  assert.match(bookingQuoteError({response:{data:{errors:{guest_count:['invalid']}}}}),/guest count/);
  assert.match(bookingQuoteError({response:{data:{errors:{bill_items:['over total']}}}},'bn'),/কেন্দ্রের সঙ্গে/);
  assert.match(bookingQuoteError(new Error('offline'),'bn'),/সংযোগ/);
});
