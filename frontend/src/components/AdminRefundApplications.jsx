import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { adminRefundApplications } from '../services/api';
import { useT } from '../store/langStore';
import { downloadRefundApplication } from '../lib/refundApplication';
import { taka } from '../lib/format';

export default function AdminRefundApplications({ centres }) {
  const { lang } = useT(); const bn = lang === 'bn';
  const [centreId, setCentreId] = useState(''); const [page, setPage] = useState(1);
  const [data, setData] = useState(null); const [error, setError] = useState(false);
  useEffect(() => {
    setData(null); setError(false); if (!centreId) return;
    let active = true;
    adminRefundApplications({ centre_id: centreId, page }).then(d => { if (active) setData(d); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [centreId, page]);
  return <section className="mt-6 border-t border-slate-200 py-5" data-no-translate>
    <h2 className="text-lg font-semibold">{bn ? 'গ্রাহকের তৈরি ফেরতের আবেদনপত্র' : 'Customer-generated refund applications'}</h2>
    <p className="mt-1 text-xs leading-5 text-slate-500">{bn ? 'শুধু তৈরি করা আবেদন দেখাবে। অফিসে জমা, অনুমোদন বা payout হিসেবে গণ্য নয়।' : 'Only generated applications appear. These are not proof of office submission, approval or payout.'}</p>
    <label className="mt-3 block max-w-md text-sm">{bn ? 'কেন্দ্র নির্বাচন করুন' : 'Select centre'}<select className="input mt-1" value={centreId} onChange={e => { setCentreId(e.target.value); setPage(1); }}><option value="">{bn ? 'কেন্দ্র বেছে নিন' : 'Choose a centre'}</option>{centres.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    {centreId && (error ? <p role="alert" className="mt-4 text-rose-700">{bn ? 'আবেদন লোড হয়নি। কেন্দ্র আবার নির্বাচন করুন।' : 'Could not load applications. Reselect the centre.'}</p> : !data ? <p className="mt-4">{bn ? 'লোড হচ্ছে…' : 'Loading…'}</p> : <div className="mt-4 divide-y divide-slate-200">
      {!data.data.length && <p className="py-4 text-sm text-slate-500">{bn ? 'এই কেন্দ্রের জন্য কোনো আবেদন তৈরি করা হয়নি।' : 'No applications generated for this centre.'}</p>}
      {data.data.map(record => <article key={record.id} className="py-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold">{record.snapshot.booking_no}</h3><button onClick={() => downloadRefundApplication(record)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-700"><Download className="h-4 w-4" />{bn ? 'আবেদনপত্র' : 'Application'}</button></div>
        <p className="text-sm">{record.snapshot.customer_name} · {record.snapshot.customer_phone}</p>
        <details className="mt-2 text-sm"><summary className="min-h-11 cursor-pointer py-2 text-brand-700">{bn ? 'বিলের ইতিহাস ও আবেদনের তথ্য' : 'Bill history and application details'}</summary>
          <dl className="space-y-1 break-words"><div>{bn ? 'তৈরি:' : 'Generated:'} {record.snapshot.application_date}</div><div>{bn ? 'কারণ:' : 'Reason:'} {record.reason}</div><div>{record.refund_method} · {record.account_number} · {record.account_name}</div><div>{bn ? 'পরিশোধিত:' : 'Paid:'} {taka(record.snapshot.paid_amount)} · {bn ? 'ফেরত:' : 'Refunded:'} {taka(record.snapshot.refunded_amount)}</div>
            {(record.snapshot.receipts?.length ? record.snapshot.receipts : record.snapshot.bill_history || []).map((r, i) => <div key={i}>{r.transaction_id} · {r.payment_method} · {taka(r.amount)} {r.external_reference ? `· ${r.external_reference}` : ''}</div>)}
          </dl>
        </details>
      </article>)}
      <div className="flex items-center justify-between gap-3 py-3 text-sm"><button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="min-h-11 px-3 disabled:opacity-40">{bn ? 'আগের' : 'Previous'}</button><span>{data.current_page} / {data.last_page}</span><button disabled={page >= data.last_page} onClick={() => setPage(p => p + 1)} className="min-h-11 px-3 disabled:opacity-40">{bn ? 'পরের' : 'Next'}</button></div>
    </div>)}
  </section>;
}
