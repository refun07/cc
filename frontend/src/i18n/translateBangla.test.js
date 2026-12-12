import { test } from "node:test";
import { strict as assert } from "node:assert";
import { translateBangla } from "./translateBangla.js";
import { PHRASES_BN } from "./phrases.js";

const phrases = { Search: "অনুসন্ধান", "Pay later": "পরে পরিশোধ করুন" };

test("public area controls use clear Bangla while internal zone translation remains available", () => {
  assert.equal(translateBangla("Zero Waste Management", PHRASES_BN), "বর্জ্যের সঠিক ব্যবস্থাপনা");
  assert.equal(translateBangla("Every event leaves less behind", PHRASES_BN), "আপনার আয়োজন, পরিচ্ছন্ন পরিবেশ");
  assert.equal(translateBangla("Zone-5", PHRASES_BN), "অঞ্চল- ৫");
  assert.equal(translateBangla("Composted", PHRASES_BN), "কম্পোস্ট করা হয়েছে");
  assert.equal(translateBangla("Available areas", PHRASES_BN), "কেন্দ্র আছে যেসব এলাকায়");
  assert.equal(translateBangla("Areas served", PHRASES_BN), "সেবার আওতাধীন এলাকা");
  assert.equal(translateBangla("Try a centre name or area.", PHRASES_BN), "কেন্দ্রের নাম বা এলাকা দিয়ে খুঁজুন।");
});

test("admin settlement totals and receipt counts have Bengali labels", () => {
  for (const label of ["Settlement items", "Gross reconciled", "Platform fees", "Tax withheld", "Awaiting payout", "Paid to centres", "approved", "held", "Payment period", "Fees + tax", "Net payout", "No settlements found"]) {
    assert.notEqual(translateBangla(label, PHRASES_BN), label);
  }
});

test("QA report and feedback labels have Bengali translations", () => {
  for (const label of ["Total GMV", "Avg booking value", "Refunds", "Bookings CSV", "Payments CSV", "Feedback", "Please sign in from the header before sending feedback.", "payment_pending", "draft", "paid", "pending", "failed"]) {
    assert.notEqual(translateBangla(label, PHRASES_BN), label);
  }
});

test("translates exact phrases while preserving surrounding whitespace", () => {
  assert.equal(translateBangla(" Search ", phrases), " অনুসন্ধান ");
  assert.equal(translateBangla("Pay later", phrases), "পরে পরিশোধ করুন");
});

test("translates known dynamic UI strings without changing amounts or names", () => {
  assert.equal(translateBangla("Due later: ৳1,500", phrases), "পরে পরিশোধযোগ্য: ৳1,500");
  assert.equal(translateBangla("Hi Rahim 👋", phrases), "স্বাগতম Rahim 👋");
  assert.equal(translateBangla("Paid via ekPay", phrases), "পরিশোধের মাধ্যম: ekPay");
  assert.equal(translateBangla("Choose a date for day 2…", phrases), "2 নম্বর দিনের তারিখ বাছুন…");
  assert.equal(translateBangla("Venue (Full Day)", phrases), "ভেন্যু (পুরো দিন)");
});

test("does not translate user content without a known phrase", () => {
  assert.equal(translateBangla("Grand Hall", phrases), "Grand Hall");
  assert.equal(translateBangla("", phrases), "");
});

test("checkout account notice gives Bengali sign-in and registration instructions", () => {
  assert.equal(
    translateBangla("Create an account with your mobile number to confirm a booking.", PHRASES_BN),
    "একাউন্ট করে অবশ্যই লগইন করতে হবে আর অ্যাকাউন্ট না থাকলে নতুন একাউন্ট রেজিস্টার করে নিবেন"
  );
});

test("checkout gateway status is translated without inventing payment methods", () => {
  assert.equal(translateBangla("Payment gateway", PHRASES_BN), "পেমেন্ট গেটওয়ে");
  assert.equal(translateBangla("Sandbox setup pending", PHRASES_BN), "স্যান্ডবক্স সেটআপ বাকি");
  assert.equal(
    translateBangla("Online payment is not available yet. ekPay will show the enabled sandbox payment methods once the gateway is connected.", PHRASES_BN),
    "অনলাইন পেমেন্ট এখনো চালু হয়নি। গেটওয়ে সংযুক্ত হলে ekPay-তে চালু থাকা স্যান্ডবক্স পেমেন্ট পদ্ধতিগুলো দেখা যাবে।"
  );
});

test("updated booking steps have complete Bengali copy", () => {
  const steps = [
    "Browse centres",
    "Search by area and capacity; compare reviews and decorator contacts.",
    "Sign in by phone",
    "Register with an SMS code or sign in using your mobile number.",
    "Choose your booking",
    "Pick date, floor and session; add guests and organiser details. NID is needed only on your first booking.",
    "Review & reserve",
    "Check charges, choose pay later or online payment when available, then track your booking.",
  ];

  for (const step of steps) {
    assert.notEqual(translateBangla(step, PHRASES_BN), step);
  }
});

test("checkout event contact guidance is clear in Bengali", () => {
  assert.equal(
    translateBangla("Person responsible for the event (optional)", PHRASES_BN),
    "অনুষ্ঠানের দায়িত্বে থাকা ব্যক্তির তথ্য (ঐচ্ছিক)"
  );
  assert.notEqual(
    translateBangla("Who should the centre contact about event arrangements? Add another person's details, use your own, or leave blank if undecided.", PHRASES_BN),
    "Who should the centre contact about event arrangements? Add another person's details, use your own, or leave blank if undecided."
  );
});

test("new guide, decorator and footer controls have Bengali labels", () => {
  for (const label of [
    "Contact options for customers booking your centre.",
    "No decorators listed for this centre.",
    "Manage the public How it works articles and videos.",
    "Title (Bangla)",
    "Link text (English)",
    "Payment channels listed by ekPay",
  ]) {
    assert.notEqual(translateBangla(label, PHRASES_BN), label);
  }
  assert.equal(translateBangla("3 listed", PHRASES_BN), "তালিকায় 3 জন");
  assert.equal(translateBangla("Articles (4)", PHRASES_BN), "নিবন্ধ (4)");
  assert.equal(translateBangla("Working area: zone-1", PHRASES_BN), "কাজের অঞ্চল: zone-1");
});

test("homepage booking and payment copy stays accurate in Bengali", () => {
  assert.equal(
    translateBangla("Find the right venue, review the details and confirm your booking.", PHRASES_BN),
    "উপযুক্ত ভেন্যু খুঁজে বিস্তারিত দেখে বুকিং নিশ্চিত করুন।"
  );
  assert.equal(
    translateBangla("Available online payment methods are shown on the ekPay checkout page.", PHRASES_BN),
    "অনলাইনে কোন পেমেন্ট মাধ্যম পাওয়া যাবে, তা ekPay-এর পেমেন্ট পেজে দেখা যাবে।"
  );
});

test("reviewed workflow dictionary has a Bengali value for every entry", async () => {
  const { WORKFLOW_PHRASES_BN } = await import('./workflowPhrases.js');
  for (const [english, bangla] of Object.entries(WORKFLOW_PHRASES_BN)) {
    assert.match(bangla, /[\u0980-\u09ff]/, english);
    assert.notEqual(translateBangla(english, PHRASES_BN), english, english);
  }
});

test("multiline JSX copy, repeated whitespace and ellipses match known phrases", () => {
  assert.equal(translateBangla('  Could not load centres.\n  Please try again.  ', PHRASES_BN), '  কেন্দ্রগুলো লোড করা যায়নি। আবার চেষ্টা করুন।  ');
  assert.equal(translateBangla('Search products...', PHRASES_BN), 'পণ্য খুঁজুন…');
  assert.equal(translateBangla('Cash\u00a0at\u00a0centre', PHRASES_BN), 'কেন্দ্রে নগদ পরিশোধ');
});

test("API statuses, counts and composed captions are translated", () => {
  for (const text of ['active', 'inactive', 'assigned', 'requested', 'ordered', 'partially received', 'disposed', 'urgent', 'hourly', '5 entries', 'Products (12)', 'Contacts · 5', 'Venue (Morning)', '12 min']) {
    assert.notEqual(translateBangla(text, PHRASES_BN), text, text);
  }
  assert.equal(translateBangla('Bank Transfer · TXN-ABC123', PHRASES_BN), 'ব্যাংক ট্রান্সফার · TXN-ABC123');
});

test("dynamic payroll and settlement text preserves names, references and amounts", () => {
  assert.equal(translateBangla('Settlement STL-123 will move to pending.', PHRASES_BN), 'সেটেলমেন্ট STL-123-এর অবস্থা হবে অপেক্ষমাণ।');
  assert.equal(translateBangla('Salary disbursed to Rahim $&.', PHRASES_BN), 'Rahim $&-এর বেতন বিতরণ হয়েছে।');
  assert.equal(translateBangla('Payment of Cash recorded.', PHRASES_BN), 'নগদ পেমেন্টের তথ্য সংরক্ষিত হয়েছে।');
  assert.equal(translateBangla('Refund of ৳1,200 issued.', PHRASES_BN), '৳1,200 ফেরত দেওয়া হয়েছে।');
  assert.equal(translateBangla('Blank = global (10:00). Staff checking in after this are marked late.', PHRASES_BN), 'খালি = সাধারণ নিয়ম (10:00)। এর পরে উপস্থিত হলে দেরি হিসেবে গণ্য হবে।');
});

test("unknown personal text, OCR, account identifiers and translations remain untouched", () => {
  for (const text of ['Md. Rahim Uddin', 'NID 1234567890', '01797092737', 'STL-2611-ABC123', 'Custom hall description', 'Cashmere Hall', 'নাম সংরক্ষিত আছে']) {
    assert.equal(translateBangla(text, PHRASES_BN), text);
  }
});

test("live admin accessibility labels and API session variants have Bangla copy", () => {
  assert.equal(translateBangla('Type for QA Hall', PHRASES_BN), 'QA Hall-এর কেন্দ্রের ধরন');
  assert.equal(translateBangla('Edit area and working area for QA Hall', PHRASES_BN), 'QA Hall-এর এলাকা ও কাজের অঞ্চল সম্পাদনা করুন');
  assert.equal(translateBangla('Edit decorator contact for QA Hall', PHRASES_BN), 'QA Hall-এর ডেকরেটরের যোগাযোগ সম্পাদনা করুন');
  assert.equal(translateBangla('half day morning', PHRASES_BN), 'সকাল');
  assert.equal(translateBangla('half day evening', PHRASES_BN), 'সন্ধ্যা');
  assert.equal(translateBangla('12m ago', PHRASES_BN), '12 মিনিট আগে');
});

test("booking confirmation captions include amounts and calendar accessibility labels", () => {
  assert.equal(translateBangla('৳0 now', PHRASES_BN), 'এখন ৳0');
  assert.equal(translateBangla('Confirm & collect ৳76,191', PHRASES_BN), 'নিশ্চিত করুন ও ৳76,191 সংগ্রহ করুন');
  assert.equal(translateBangla(' · collecting ৳76,191 now', PHRASES_BN), ' · এখন সংগ্রহযোগ্য ৳76,191');
  assert.equal(translateBangla(' · 1 date', PHRASES_BN), ' · 1টি তারিখ');
  assert.equal(translateBangla('Service fee · 5%', PHRASES_BN), 'সার্ভিস ফি · 5%');
  assert.equal(translateBangla('Choose booking date 1 from availability calendar', PHRASES_BN), 'খালি তারিখের ক্যালেন্ডার থেকে 1 নম্বর বুকিংয়ের তারিখ বাছুন');
  assert.equal(translateBangla('1st Floor capacity: 500 guests.', PHRASES_BN), 'প্রথম তলা-এর ধারণক্ষমতা: 500 অতিথি।');
});
