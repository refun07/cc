const DYNAMIC_PHRASES = [
  [/^Confirm & collect (৳.+)$/, (amount) => `নিশ্চিত করুন ও ${amount} সংগ্রহ করুন`],
  [/^(৳[\d,.]+) now$/, (amount) => `এখন ${amount}`],
  [/^Choose booking date (\d+) from availability calendar$/, (day) => `খালি তারিখের ক্যালেন্ডার থেকে ${day} নম্বর বুকিংয়ের তারিখ বাছুন`],
  [/^· collecting (৳.+) now$/, (amount) => `· এখন সংগ্রহযোগ্য ${amount}`],
  [/^· (\d+) dates?$/, (count) => `· ${count}টি তারিখ`],
  [/^Venue capacity: ([\d,]+) guests\.$/, (count) => `ভেন্যুর ধারণক্ষমতা: ${count} অতিথি।`],
  [/^(.+) capacity: ([\d,]+) guests\.$/, (name, count, phrases) => `${lookup(name, phrases) || name}-এর ধারণক্ষমতা: ${count} অতিথি।`],
  [/^Type for (.+)$/, (name) => `${name}-এর কেন্দ্রের ধরন`],
  [/^Edit area and working area for (.+)$/, (name) => `${name}-এর এলাকা ও কাজের অঞ্চল সম্পাদনা করুন`],
  [/^Edit decorator contact for (.+)$/, (name) => `${name}-এর ডেকরেটরের যোগাযোগ সম্পাদনা করুন`],
  [/^(.+) venue (\d+)$/, (name, number) => `${name}-এর ভেন্যুর ছবি ${number}`],
  [/^(\d+)(m|h|d) ago$/, (count, unit) => `${count} ${({m:"মিনিট",h:"ঘণ্টা",d:"দিন"})[unit]} আগে`],
  [/^Max refundable is (৳.+)\.$/, (amount) => `সর্বোচ্চ ফেরতযোগ্য অর্থ ${amount}।`],
  [/^Refund of (৳.+) issued\.$/, (amount) => `${amount} ফেরত দেওয়া হয়েছে।`],
  [/^Payment of (.+) recorded\.$/, (method, phrases) => `${phrases[method] || method} পেমেন্টের তথ্য সংরক্ষিত হয়েছে।`],
  [/^Booking (\S+) created\.$/, (reference) => `বুকিং ${reference} তৈরি হয়েছে।`],
  [/^(\d+)% now$/, (rate) => `এখন ${rate}%`],
  [/^You are now managing (.+)'s account\.$/, (name) => `আপনি এখন ${name}-এর অ্যাকাউন্ট পরিচালনা করছেন।`],
  [/^“(.+)” will no longer show on your listing\.$/, (name) => `“${name}” আপনার তালিকায় আর দেখা যাবে না।`],
  [/^“(.+)” will be removed\. Floors with bookings cannot be deleted — set them inactive instead\.$/, (name) => `“${name}” সরানো হবে। বুকিং থাকা ফ্লোর মুছতে পারবেন না; সেটি নিষ্ক্রিয় করুন।`],
  [/^“(.+)” will be (removed|deleted)\.$/, (name) => `“${name}” মুছে ফেলা হবে।`],
  [/^“(.+)” will be removed\. Products currently using it must be reassigned first\.$/, (name) => `“${name}” সরানো হবে। এটি ব্যবহার করা পণ্যগুলো আগে অন্যটিতে নির্ধারণ করুন।`],
  [/^(\S+) will be marked (cancelled|ordered)\.$/, (reference, status, phrases) => `${reference} ${phrases[status] || status} হিসেবে চিহ্নিত হবে।`],
  [/^(\S+) will be closed without changing stock\.$/, (reference) => `মজুত না বদলিয়ে ${reference} বন্ধ করা হবে।`],
  [/^(\S+) will be permanently removed\. Only draft or cancelled orders with no received stock can be deleted\.$/, (reference) => `${reference} স্থায়ীভাবে মুছে ফেলা হবে। শুধু মজুত গ্রহণ না করা খসড়া বা বাতিল ক্রয়াদেশ মুছতে পারবেন।`],
  [/^Lot (\S+) will be removed and its ([\d,.]+) available units drawn out of product stock\.$/, (lot, quantity) => `লট ${lot} সরানো হবে এবং পণ্যের মজুত থেকে এর ${quantity} একক বাদ যাবে।`],
  [/^(\S+) will be reversed — returned stock is restored — and the record removed\.$/, (reference) => `${reference} উল্টানো হবে, ফেরত দেওয়া মজুত পুনরুদ্ধার হবে এবং রেকর্ডটি সরানো হবে।`],
  [/^(\S+) will be removed\.( The damaged stock will be restored\.)?$/, (reference, restore) => `${reference} সরানো হবে।${restore ? " ক্ষতিগ্রস্ত মজুত পুনরুদ্ধার করা হবে।" : ""}`],
  [/^(\S+) will be permanently removed\.$/, (reference) => `${reference} স্থায়ীভাবে মুছে ফেলা হবে।`],
  [/^(.+) is perishable — set an expiry date\.$/, (name) => `${name} পচনশীল — মেয়াদোত্তীর্ণের তারিখ দিন।`],
  [/^Receive (PO-\S+)$/, (reference) => `${reference}-এর মজুত গ্রহণ করুন`],
  [/^Return against (\S+)$/, (reference) => `${reference}-এর বিপরীতে ফেরত`],
  [/^Lot (\S+)$/, (reference) => `লট ${reference}`],
  [/^([\d,.]+) available$/, (quantity) => `${quantity} উপলব্ধ`],
  [/^Exporting (\d+) files?…$/, (count) => `${count}টি ফাইল রপ্তানি হচ্ছে…`],
  [/^Exported (\d+) rows? across (\d+) reports?\.$/, (rows, reports) => `${reports}টি রিপোর্টে ${rows}টি সারি রপ্তানি হয়েছে।`],
  [/^Read (\d+) products? — review and save\.$/, (count) => `${count}টি পণ্য পড়া হয়েছে — যাচাই করে সংরক্ষণ করুন।`],
  [/^(\d+) products? added\.$/, (count) => `${count}টি পণ্য যোগ হয়েছে।`],
  [/^(\d+) rows? failed\.$/, (count) => `${count}টি সারি ব্যর্থ হয়েছে।`],
  [/^(.+) added\.$/, (label, phrases) => `${phrases[label] || label} যোগ করা হয়েছে।`],
  [/^(FD|AM|PM) on (\d{4}-\d{2}-\d{2}) (blocked|opened)\.$/, (session, date, status) => `${date} তারিখে ${({FD:"পুরো দিন",AM:"সকাল",PM:"সন্ধ্যা"})[session]} ${status === "blocked" ? "বন্ধ" : "খোলা"} হয়েছে।`],
  [/^(\d{4}-\d{2}-\d{2}) (blocked|opened) for all sessions\.$/, (date, status) => `${date} তারিখের সব সেশন ${status === "blocked" ? "বন্ধ" : "খোলা"} হয়েছে।`],
  [/^Settlement (\S+) will move to (pending|approved|held)\.$/, (reference, status, phrases) => `সেটেলমেন্ট ${reference}-এর অবস্থা হবে ${phrases[status] || status}।`],
  [/^([^.!?]+) marked (present|late|absent|leave)\.$/, (name, status, phrases) => `${name}-এর উপস্থিতি ${lookup(status, phrases) || status} হিসেবে সংরক্ষিত হয়েছে।`],
  [/^Login (reset|enabled) for (.+)\.$/, (action, name) => `${name}-এর লগইন ${action === "reset" ? "পুনর্নির্ধারিত" : "চালু"} হয়েছে।`],
  [/^Salary disbursed to (.+)\.$/, (name) => `${name}-এর বেতন বিতরণ হয়েছে।`],
  [/^Opened (.+)'s staff portal\.$/, (name) => `${name}-এর কর্মী পোর্টাল খোলা হয়েছে।`],
  [/^Auto-filled: (.+)\.$/, (fields, phrases) => `স্বয়ংক্রিয়ভাবে পূরণ হয়েছে: ${fields.split(", ").map((field) => phrases[field] || field).join(", ")}।`],
  [/^Blank = global \((.+)\)\. Staff checking in after this are marked late\.$/, (time) => `খালি = সাধারণ নিয়ম (${time})। এর পরে উপস্থিত হলে দেরি হিসেবে গণ্য হবে।`],
  [/^Blank = global \((.+)× per-day salary\)\.$/, (rate) => `খালি = সাধারণ নিয়ম (দৈনিক বেতনের ${rate} গুণ)।`],
  [/^Blank = global \((৳.+) per late day\)\.$/, (amount) => `খালি = সাধারণ নিয়ম (দেরির প্রতি দিনে ${amount})।`],
  [/^([\d,]+) (min|kg|tonnes|tons|hours?|days?|bookings?|entries|staff|centres?|payments?|requests?)$/, (count, unit) => `${count} ${({min:"মিনিট",kg:"কেজি",tonnes:"টন",tons:"টন",hour:"ঘণ্টা",hours:"ঘণ্টা",day:"দিন",days:"দিন",booking:"বুকিং",bookings:"বুকিং",entries:"এন্ট্রি",staff:"কর্মী",centre:"কেন্দ্র",centres:"কেন্দ্র",payment:"পেমেন্ট",payments:"পেমেন্ট",request:"অনুরোধ",requests:"অনুরোধ"})[unit]}`],
  [/^(৳[\d,.]+)\/hr$/, (amount) => `${amount}/ঘণ্টা`],
  [/^Page ([\d,]+) of ([\d,]+)$/, (page, total) => `মোট ${total} পাতার ${page} নম্বর পাতা`],
  [/^Joined (\d{4}-\d{2}-\d{2})$/, (date) => `যোগ দিয়েছেন ${date}`],
  [/^([\d.]+) out of 5 stars$/, (rating) => `৫ তারার মধ্যে ${rating}`],
  [/^Request settlement for (.+)$/, (centre) => `${centre}-এর পাওনা পরিশোধের অনুরোধ পাঠান`],
  [/^Send (.+)'s available payout of (৳.+) to admin for approval\? All eligible payments through today are included\. The final amount is checked again when you submit\.$/, (centre, amount) => `${centre}-এর ${amount} পাওনা পরিশোধের অনুরোধ অ্যাডমিনের অনুমোদনের জন্য পাঠাবেন? আজ পর্যন্ত সব যোগ্য পেমেন্ট অন্তর্ভুক্ত হবে। পাঠানোর সময় চূড়ান্ত পরিমাণ আবার যাচাই করা হবে।`],
  [/^Approve (৳.+) for (.+)\? You can record the payout from the Approved tab once payment is made\.$/, (amount, centre) => `${centre}-এর ${amount} পাওনা অনুমোদন করবেন? অর্থ পরিশোধের পরে অনুমোদিত ট্যাব থেকে পরিশোধের তথ্য দিতে পারবেন।`],
  [/^(\d+) listed$/, (count) => `তালিকায় ${count} জন`],
  [/^Articles \((\d+)\)$/, (count) => `নিবন্ধ (${count})`],
  [/^Working area: (.+)$/, (area) => `কাজের অঞ্চল: ${area}`],
  [/^Centre: (.+)$/, (centre) => `কেন্দ্র: ${centre}`],
  [/^(\d+) verified venues for weddings, corporate & social events\.$/, (count) => `${count}টি যাচাইকৃত ভেন্যু বিয়ে, কর্পোরেট ও সামাজিক অনুষ্ঠানের জন্য।`],
  [/^(\d+)\+ guests$/, (count) => `${count}+ অতিথি`],
  [/^Dates \((\d+)\)$/, (count) => `তারিখ (${count})`],
  [/^Due later: (৳.+)$/, (amount) => `পরে পরিশোধযোগ্য: ${amount}`],
  [/^Outstanding (৳.+)$/, (amount) => `বকেয়া ${amount}`],
  [/^Up to (৳.+) refundable$/, (amount) => `সর্বোচ্চ ${amount} রিফান্ডযোগ্য`],
  [/^Last payment · (.+) · (.+)$/, (method, transaction) => `সর্বশেষ পেমেন্ট · ${method} · ${transaction}`],
  [/^Paying now \((full|advance|later)\)$/, (option) => `এখন পরিশোধ (${({ full: "সম্পূর্ণ", advance: "অগ্রিম", later: "পরে" })[option]})`],
  [/^Confirm & pay (৳.+)$/, (amount) => `নিশ্চিত করুন ও ${amount} পরিশোধ করুন`],
  [/^Review & pay (৳.+)$/, (amount) => `পর্যালোচনা করুন ও ${amount} পরিশোধ করুন`],
  [/^Pay (৳.+)$/, (amount) => `${amount} পরিশোধ করুন`],
  [/^(\d+) dates?$/, (count) => `${count}টি তারিখ`],
  [/^Venue · (\d+) dates$/, (count) => `ভেন্যু · ${count}টি তারিখ`],
  [/^Hi (.+) 👋$/, (name) => `স্বাগতম ${name} 👋`],
  [/^Paid via (.+)$/, (method) => `পরিশোধের মাধ্যম: ${method}`],
  [/^Booking cancelled: (.+)$/, (reason) => `বুকিং বাতিল হয়েছে: ${reason}`],
  [/^Booking cancelled\.$/, () => "বুকিং বাতিল হয়েছে।"],
  [/^(৳.+) refunded\.$/, (amount) => `${amount} ফেরত দেওয়া হয়েছে।`],
  [/^Up to (\d+) guests$/, (count) => `সর্বোচ্চ ${count} অতিথি`],
  [/^(.+) · morning or evening$/, (floor, phrases) => `${phrases[floor] || floor} · সকাল অথবা সন্ধ্যা`],
  [/^(.+) · entire day$/, (floor, phrases) => `${phrases[floor] || floor} · সারাদিন`],
  [/^Show image (\d+)$/, (number) => `ছবি ${number} দেখুন`],
  [/^View image (\d+) enlarged$/, (number) => `ছবি ${number} বড় করে দেখুন`],
  [/^Choose a date for day (\d+)…$/, (day) => `${day} নম্বর দিনের তারিখ বাছুন…`],
  [/^Remove date (\d+)$/, (day) => `${day} নম্বর দিনের তারিখ সরান`],
  [/^Day (\d+)$/, (day) => `দিন ${day}`],
  [/^Venue \((Full Day|Morning|Evening|Half Day · Morning|Half Day · Evening)\)$/, (session) => `ভেন্যু (${phrasesForSession[session]})`],
  [/^([\d,]+) guests?$/, (count) => `${count} অতিথি`],
  [/^([\d,]+) records?$/, (count) => `${count}টি রেকর্ড`],
  [/^([\d,]+) items?$/, (count) => `${count}টি আইটেম`],
  [/^Open 360 degree virtual tour for (.+)$/, (name) => `${name}-এর ৩৬০ ডিগ্রি ভার্চুয়াল ট্যুর খুলুন`],
];

const phrasesForSession = {
  "Full Day": "পুরো দিন",
  "Morning": "সকাল",
  "Evening": "সন্ধ্যা",
  "Half Day · Morning": "অর্ধ দিন · সকাল",
  "Half Day · Evening": "অর্ধ দিন · সন্ধ্যা",
};

export function translateBangla(value, phrases) {
  const trimmed = value.trim();
  if (!trimmed) return value;
  // JSX line breaks, NBSP and typographic punctuation must not bypass known copy.
  const normalized = trimmed.replace(/\s+/g, " ").replace(/\.\.\./g, "…").replace(/[‘’]/g, "'");
  let translated = lookup(trimmed, phrases) ?? lookup(normalized, phrases);
  if (translated === undefined) {
    const part = trimmed.match(/^(.+) \(part (\d+)\/(\d+)\)$/);
    if (part) translated = `${translateBangla(part[1], phrases)} (অংশ ${part[2]}/${part[3]})`;
  }
  if (translated === undefined) {
    const decorated = trimmed.match(/^(.+?)([:…])$/);
    if (decorated && phrases[decorated[1]]) translated = phrases[decorated[1]] + decorated[2];
  }
  if (translated === undefined) {
    for (const [pattern, render] of DYNAMIC_PHRASES) {
      const match = normalized.match(pattern);
      if (match) {
        translated = render(...match.slice(1), phrases);
        break;
      }
    }
  }
  if (translated === undefined) {
    // Compose only explicit UI separators/quantifiers, never replace arbitrary words
    // inside customer names, descriptions, transaction references or OCR output.
    const count = normalized.match(/^(.*?)\s*\(([\d,]+)\)$/);
    if (count) {
      const label = lookup(count[1], phrases);
      if (label !== undefined) translated = `${label} (${count[2]})`;
    }
    const numericLabel = normalized.match(/^([\d,]+) (.+)$/);
    if (translated === undefined && numericLabel) {
      const label = lookup(numericLabel[2], phrases);
      if (label !== undefined) translated = `${numericLabel[1]} ${label}`;
    }
    if (translated === undefined && normalized.includes(" · ")) {
      const parts = normalized.split(" · ");
      const localized = parts.map((part) => translateBangla(part, phrases));
      if (localized.some((part, index) => part !== parts[index])) translated = localized.join(" · ");
    }
  }
  return translated === undefined ? value : value.replace(trimmed, () => translated);
}

function lookup(value, phrases) {
  if (Object.hasOwn(phrases, value)) return phrases[value];
  // Restrict case fallback to complete dictionary entries (e.g. API status badges).
  const title = value.charAt(0).toUpperCase() + value.slice(1);
  return Object.hasOwn(phrases, title) ? phrases[title] : undefined;
}
