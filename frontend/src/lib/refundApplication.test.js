import test from "node:test";
import assert from "node:assert/strict";
import { canDownloadRefundApplication, refundApplicationHtml } from "./refundApplication.js";

const booking = {
  booking_no: "ICCMS-123",
  centre: { name: "Basabo Community Center" },
  customer_name: "Applicant",
  customer_phone: "01700000000",
  event_date: "2026-10-20",
  paid_amount: 1000,
  refunded_amount: 0,
};

test("refund application is available only with an outstanding paid amount", () => {
  assert.equal(canDownloadRefundApplication(booking), true);
  assert.equal(canDownloadRefundApplication({ ...booking, refundable_amount: 0, refunded_amount: 1000 }), false);
  assert.equal(canDownloadRefundApplication({ ...booking, paid_amount: 400, refunded_amount: 600 }), true);
  assert.equal(canDownloadRefundApplication({ ...booking, paid_amount: 0 }), false);
});

test("downloadable application contains booking details and safely escapes customer data", () => {
  const html = refundApplicationHtml({ ...booking, customer_name: '<img src=x onerror="alert(1)">' });
  assert.match(html, /ICCMS-123/);
  assert.match(html, /Basabo Community Center/);
  assert.match(html, /কারণ:/);
  assert.match(html, /মেয়র\/প্রশাসক/);
  assert.match(html, /নগর ভবন/);
  assert.match(html, /@page/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;img src=x/);
});

test('generated records print their saved snapshot and account details without inventing cancellation', () => {
  const html = refundApplicationHtml({snapshot:{...booking, application_date:'2026-12-09'}, reason:'QA <test>', refund_method:'bKash', account_number:'01900000000'});
  assert.match(html,/01900000000/);assert.match(html,/QA &lt;test&gt;/);assert.match(html,/2026-12-09/);
  assert.match(html,/অনুমোদন বা টাকা ফেরত দেওয়া নয়/);
});
