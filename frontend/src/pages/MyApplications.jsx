import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, FileText, X } from "lucide-react";
import { fetchMyBookings, myRefundApplications, generateRefundApplication } from "../services/api";
import { useAuthStore } from "../store/authStore";
import { useT } from "../store/langStore";
import { canDownloadRefundApplication, downloadRefundApplication } from "../lib/refundApplication";
import { toast } from '../store/toastStore';

export default function MyApplications() {
  const user = useAuthStore((state) => state.user);
  const { lang } = useT();
  const [bookings, setBookings] = useState(null);
  const [applications, setApplications] = useState([]);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [form, setForm] = useState({ reason: '', refund_method: 'bKash', account_number: '', account_name: '' });

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([fetchMyBookings(), myRefundApplications()]).then(([data, records]) => { if (active) { setBookings(data); setApplications(records); } }).catch(() => { if (active) { setBookings([]); setLoadError(true); } });
    return () => { active = false; };
  }, [user]);

  const bn = lang === "bn";
  const eligible = (bookings || []).filter(canDownloadRefundApplication);
  const generate = async (event) => {
    event.preventDefault(); setBusy(true);
    try {
      const record = await generateRefundApplication(selected.booking_no, form);
      setApplications(current => [...current.filter(a => a.id !== record.id), record]);
      downloadRefundApplication(record); setSelected(null);
    } catch (error) { toast.error(Object.values(error.response?.data?.errors || {})[0]?.[0] || error.response?.data?.message || (bn ? 'আবেদনপত্র তৈরি হয়নি। আবার চেষ্টা করুন।' : 'Could not generate application.')); }
    finally { setBusy(false); }
  };

  return <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
    <h1 className="font-display text-3xl font-bold text-slate-900">{bn ? "আমার আবেদনপত্র" : "My applications"}</h1>
    <p className="mt-2 text-sm text-slate-600">{bn
      ? "পরিশোধিত বুকিংয়ের ফেরতের আবেদনপত্র ডাউনলোড করুন। পূরণ করে সংশ্লিষ্ট অফিসে হাতে জমা দিন। ডাউনলোড করলে অনলাইনে আবেদন জমা হয় না।"
      : "Download a refund application for a paid booking. Fill it in and submit it to the relevant office manually. Downloading does not submit a request."}</p>
    {!user ? <p className="mt-8 text-slate-600">{bn ? "আবেদনপত্র দেখতে সাইন ইন করুন।" : "Sign in to see your applications."}</p>
      : bookings === null ? <p className="mt-8 text-slate-600">{bn ? "লোড হচ্ছে…" : "Loading…"}</p>
      : loadError ? <p role="alert" className="mt-8 text-rose-700">{bn ? 'তথ্য লোড হয়নি। পেজটি আবার খুলুন।' : 'Could not load applications. Please reload.'}</p>
      : eligible.length === 0 && applications.length === 0 ? <div className="mt-8 border-t border-slate-200 pt-6 text-slate-600">
        <p>{bn ? "ফেরতের আবেদনপত্রের জন্য কোনো পরিশোধিত বুকিং পাওয়া যায়নি।" : "No paid bookings are available for a refund application."}</p>
        <Link className="mt-3 inline-block font-semibold text-brand-700" to="/my-bookings">{bn ? "আমার বুকিং দেখুন" : "View my bookings"}</Link>
      </div>
      : <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
        {[...eligible, ...applications.filter(a => !eligible.some(b => b.id === a.booking_id)).map(a => ({ ...a.snapshot, id: a.booking_id }))].map((booking) => <div key={booking.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div className="flex min-w-0 items-start gap-3">
            <FileText className="mt-1 h-5 w-5 shrink-0 text-brand-700" />
            <div><Link to={`/booking/${booking.booking_no}`} className="font-semibold text-brand-700 hover:underline">{booking.booking_no}</Link>
              <p className="text-sm text-slate-700">{booking.centre?.name}</p>
              <p className="text-xs text-slate-500">{booking.event_date}</p>
            </div>
          </div>
          <button type="button" onClick={() => { const existing = applications.find(a => a.booking_id === booking.id); if (existing) downloadRefundApplication(existing); else { setSelected(booking); setForm({ reason: '', refund_method: 'bKash', account_number: '', account_name: '' }); } }} className="inline-flex min-h-10 items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            <Download className="h-4 w-4" /> {applications.some(a => a.booking_id === booking.id) ? (bn ? "আবেদনপত্র ডাউনলোড" : "Download application") : (bn ? 'আবেদনপত্র তৈরি করুন' : 'Generate application')}
          </button>
        </div>)}
      </div>}
    {selected && <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={generate} className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-lg bg-white p-5">
      <div className="flex items-center justify-between gap-3"><h2 className="font-bold">{bn ? 'ফেরতের আবেদনপত্র তৈরি' : 'Generate refund application'}</h2><button type="button" disabled={busy} aria-label={bn ? 'বন্ধ করুন' : 'Close'} onClick={() => setSelected(null)}><X className="h-5 w-5" /></button></div>
      <p data-no-translate className="break-words text-sm">{selected.booking_no} · {selected.centre?.name}</p>
      <label className="block text-sm">{bn ? 'বাতিলের কারণ' : 'Cancellation reason'}<textarea required maxLength={2000} className="input mt-1" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} /></label>
      <label className="block text-sm">{bn ? 'ফেরত নেওয়ার মাধ্যম' : 'Refund method'}<select className="input mt-1" value={form.refund_method} onChange={e => setForm(f => ({ ...f, refund_method: e.target.value }))}><option>bKash</option><option>Nagad</option><option value="Bank Transfer">{bn ? 'ব্যাংক' : 'Bank transfer'}</option></select></label>
      <label className="block text-sm">{bn ? 'অ্যাকাউন্ট নম্বর' : 'Account number'}<input required maxLength={100} inputMode="numeric" pattern={form.refund_method === 'Bank Transfer' ? '[0-9]+' : '01[0-9]{9}'} className="input mt-1" value={form.account_number} onChange={e => setForm(f => ({ ...f, account_number: e.target.value }))} /></label>
      {form.refund_method === 'Bank Transfer' && <label className="block text-sm">{bn ? 'অ্যাকাউন্টের নাম' : 'Account name'}<input required maxLength={255} className="input mt-1" value={form.account_name} onChange={e => setForm(f => ({ ...f, account_name: e.target.value }))} /></label>}
      <p className="text-xs leading-5 text-slate-600">{bn ? 'এটি শুধু প্রিন্টযোগ্য আবেদনপত্র তৈরি করে। নগর ভবনে স্বাক্ষরিত কপি জমা দিন। বুকিং বাতিল বা টাকা ফেরত স্বয়ংক্রিয়ভাবে হবে না।' : 'Generates a printable application only. Submit a signed copy to Nagar Bhaban. This does not cancel the booking or issue a refund.'}</p>
      <button disabled={busy} className="min-h-11 w-full rounded-md bg-brand-600 px-4 text-white disabled:opacity-50">{busy ? (bn ? 'তৈরি হচ্ছে…' : 'Generating…') : (bn ? 'তৈরি ও ডাউনলোড করুন' : 'Generate and download')}</button>
    </form></div>}
  </div>;
}
