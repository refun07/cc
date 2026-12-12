import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, History, X } from 'lucide-react';
import { paymentHistory, paymentSlip } from '../services/api';
import { taka } from '../lib/format';
import { useT } from '../store/langStore';
import { toast } from '../store/toastStore';
import { paymentSlipExtension } from '../lib/paymentEvidence';

export function SlipDownload({ receipt }) {
  const { lang } = useT();
  const [busy, setBusy] = useState(false);
  if (!receipt.has_proof) return null;
  const download = async () => {
    setBusy(true);
    try {
      const blob = await paymentSlip(receipt.id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');anchor.href=url;anchor.download=`payment-slip-${receipt.id}.${paymentSlipExtension(blob.type)}`;document.body.appendChild(anchor);anchor.click();anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch { toast.error(lang === 'bn' ? 'স্লিপ ডাউনলোড করা যায়নি। আবার চেষ্টা করুন।' : 'Could not download slip. Please retry.'); }
    finally { setBusy(false); }
  };
  return <button type="button" title={lang === 'bn' ? 'স্লিপ ডাউনলোড' : 'Download slip'} onClick={download} disabled={busy} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-700 disabled:opacity-50"><Download className="h-4 w-4" />{lang === 'bn' ? 'স্লিপ ডাউনলোড' : 'Download slip'}</button>;
}

export default function PaymentHistory({ bookingNo, refreshKey }) {
  const { lang } = useT();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!open) return;
    let active = true;setRows(null);setError(false);
    paymentHistory(bookingNo).then((result) => {if(active)setRows(result);}).catch(() => {if(active)setError(true);});
    return () => {active=false;};
  }, [open, bookingNo, refreshKey, retry]);
  const tr = (en, bn) => lang === 'bn' ? bn : en;
  return <>
    <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 px-2 text-xs font-semibold text-slate-600"><History className="h-4 w-4" />{tr('Payment history', 'পেমেন্টের ইতিহাস')}</button>
    {open && createPortal(<div className="fixed inset-0 z-[1200] grid place-items-center bg-slate-950/60 p-4"><section role="dialog" aria-modal="true" aria-label={tr('Payment history', 'পেমেন্টের ইতিহাস')} className="max-h-[85dvh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 shadow-xl">
      <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900">{tr('Payment history', 'পেমেন্টের ইতিহাস')}</h2><p className="break-all text-sm text-slate-500" data-no-translate>{bookingNo}</p></div><button type="button" onClick={() => setOpen(false)} aria-label={tr('Close', 'বন্ধ করুন')} className="grid h-11 w-11 shrink-0 place-items-center rounded-md border"><X className="h-5 w-5" /></button></div>
      {error ? <div role="alert" className="mt-4 text-sm text-rose-700">{tr('Could not load payments.', 'পেমেন্ট লোড করা যায়নি।')}<button type="button" onClick={() => setRetry((value) => value+1)} className="ml-3 min-h-11 underline">{tr('Retry', 'আবার চেষ্টা করুন')}</button></div> : !rows ? <p className="py-6 text-sm text-slate-500">{tr('Loading…', 'লোড হচ্ছে…')}</p> : rows.length === 0 ? <p className="py-6 text-sm text-slate-500">{tr('No payment records yet.', 'এখনও কোনো পেমেন্ট রেকর্ড নেই।')}</p> : <ol className="mt-4 divide-y divide-slate-200">{rows.map((row) => <li key={row.id} className="space-y-2 py-4 text-sm">
        <div className="flex flex-wrap justify-between gap-2"><strong>{row.payment_method}</strong><strong>{taka(row.amount)}</strong></div>
        <p className="break-all text-slate-700"><span data-no-translate>{row.transaction_id}</span></p>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-slate-600"><dt>{tr('External reference', 'বাহ্যিক রেফারেন্স')}</dt><dd className="break-all" data-no-translate>{row.external_reference || '—'}</dd><dt>{tr('Recorded by', 'রেকর্ড করেছেন')}</dt><dd className="break-words" data-no-translate>{row.recorded_by_name || '—'}</dd><dt>{tr('Paid at', 'পরিশোধের সময়')}</dt><dd>{row.paid_at ? new Date(row.paid_at).toLocaleString(lang==='bn'?'bn-BD':'en-GB',{timeZone:'Asia/Dhaka'}) : '—'}</dd></dl>
        {row.source === 'legacy_aggregate' && <p className="text-xs text-amber-800">{tr('Legacy aggregate', 'পুরোনো সমষ্টিগত হিসাব')}</p>}
        {row.funds_held_by === 'centre' && <p className="text-xs text-slate-500">{tr('Received at centre; excluded from payout.', 'কেন্দ্রে গ্রহণ করা হয়েছে; পুনরায় পাওনা পরিশোধে যুক্ত হবে না।')}</p>}
        <SlipDownload receipt={row} />
      </li>)}</ol>}
    </section></div>,document.body)}
  </>;
}
