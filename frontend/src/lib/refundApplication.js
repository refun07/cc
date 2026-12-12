import { a4PageCss } from './reportPrint.js';

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function canDownloadRefundApplication(booking) {
  return Number(booking?.refundable_amount ?? booking?.paid_amount ?? 0) > 0;
}

export function refundApplicationHtml(value) {
  const booking = value.snapshot || value;
  if (!canDownloadRefundApplication(booking)) throw new Error('No refundable payment on this booking.');
  const date = (v) => v ? esc(String(v).slice(0, 10)) : '________________';
  const cell = (label, val) => `<tr><td>${label}</td><td>${esc(val || '________________')}</td></tr>`;
  return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Refund application - ${esc(booking.booking_no)}</title>
  <style>*{box-sizing:border-box}body{margin:0;color:#162033;font:15px/1.6 system-ui,'Noto Sans Bengali',sans-serif}.sheet{max-width:800px;margin:24px auto;padding:32px}table{width:100%;border-collapse:collapse;margin:20px 0}td{border:1px solid #888;padding:6px 10px;overflow-wrap:anywhere}p{margin:16px 0}.signature{margin-top:64px;border-top:1px solid #333;width:180px}.actions{padding:12px;text-align:center}button{padding:10px 16px}.note{font-size:12px;color:#555}${a4PageCss()}@media print{body{font-size:10pt;line-height:1.3}.sheet{padding:0;margin:0}.actions{display:none}p{margin:2.5mm 0;orphans:3;widows:3}table{margin:3mm 0}td{padding:1mm 2mm}.signature{margin-top:8mm}.note{font-size:8pt}table,.signature{break-inside:avoid}}</style></head><body>
  <div class="actions"><button onclick="window.print()">Print / Save as PDF</button></div><main class="sheet">
  <p>তারিখ: ${date(booking.application_date)}</p><p>বরাবর,<br>মেয়র/প্রশাসক<br>ঢাকা দক্ষিণ সিটি কর্পোরেশন<br>নগর ভবন, ঢাকা-১০০০।<br>iccms.dscc.gov.bd</p>
  <p><strong>বিষয়: বুকিং আইডি #${esc(booking.booking_no)} বাতিলের বিপরীতে প্রযোজ্য রিফান্ড পাওয়ার জন্য আবেদন।</strong></p>
  <p>মহোদয়,</p><p>আমি আপনার iccms.dscc.gov.bd ওয়েবসাইটের একজন নিবন্ধিত গ্রাহক। গত ${date(booking.created_at)} তারিখে আমি আপনার প্ল্যাটফর্মের মাধ্যমে ${esc(booking.centre?.name)} বুকিং করেছিলাম। আমার বুকিং আইডি #${esc(booking.booking_no)}। এর জন্য আমি ${esc(booking.payment_method || booking.payment?.payment_method || 'পেমেন্ট মাধ্যম')} দিয়ে মোট ${esc(booking.paid_amount)} টাকা পরিশোধ করেছি। ব্যক্তিগত ও অনিবার্য কারণে বুকিংটি বাতিল করতে চাই।</p>
  <p>কারণ: ${esc(value.reason || '________________')}</p>
  <p>প্রযোজ্য বাতিলকরণ নীতিমালা ও কর্তৃপক্ষের যাচাই অনুযায়ী নির্ধারিত বাতিলকরণ ফি কেটে অবশিষ্ট ফেরতযোগ্য টাকা ফেরত দেওয়ার জন্য বিনীত অনুরোধ জানাচ্ছি।</p>
  <table>${cell('বুকিং আইডি', booking.booking_no)}${cell('সেন্টার', booking.centre?.name)}${cell('বুকিং বাতিলের তারিখ', booking.cancelled_at?.slice(0,10))}${cell('অনুষ্ঠানের তারিখ', booking.event_date)}${cell('পরিশোধিত মোট টাকা', String(booking.paid_amount))}${cell('ইতিমধ্যে ফেরত', String(booking.refunded_amount || 0))}${cell('রিফান্ড নেওয়ার মাধ্যম',value.refund_method)}${cell('রিফান্ড অ্যাকাউন্ট নম্বর',value.account_number)}${cell('অ্যাকাউন্টের নাম (ব্যাংক হলে)',value.account_name)}</table>
  <p>অতএব, বিষয়টি বিবেচনা করে নীতিমালা অনুযায়ী আমার ফেরতের আবেদন যাচাই ও প্রয়োজনীয় ব্যবস্থা গ্রহণের অনুরোধ করছি।</p>
  <p>বিনীত,<br>${esc(booking.customer_name)}<br>${esc(booking.customer_phone)}</p><p class="signature">আবেদনকারীর স্বাক্ষর</p>
  <p>সংযুক্তি:<br>১. বুকিং বাতিলকরণের কনফার্মেশন স্ক্রিনশট বা ইমেইল।<br>২. মূল পেমেন্টের ট্রানজেকশন আইডির (TxnID) স্ক্রিনশট।</p>
  <p class="note">এই কপি প্রিন্ট ও স্বাক্ষর করে নগর ভবনে জমা দিন। অনলাইনে তৈরি করা মানে আবেদন জমা, বাতিল, অনুমোদন বা টাকা ফেরত দেওয়া নয়। কর্তৃপক্ষ নিজস্ব নিয়মে যাচাই ও নিষ্পত্তি করবেন।</p>
  </main></body></html>`;
}

export function downloadRefundApplication(application) {
  const booking = application.snapshot || application;
  const url = URL.createObjectURL(new Blob([refundApplicationHtml(application)], {type:'text/html;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=`refund-application-${String(booking.booking_no).replace(/[^a-zA-Z0-9-]/g,'-')}.html`;
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
