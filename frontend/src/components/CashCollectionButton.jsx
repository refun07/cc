import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Banknote, X } from 'lucide-react';
import { recordOperationalCash, recordOperationalOffline } from '../services/api';
import { toast } from '../store/toastStore';
import { taka } from '../lib/format';
import { useT } from '../store/langStore';
import { offlinePaymentPayload, paymentEvidenceError } from '../lib/paymentEvidence';
import PaymentEvidenceFields from './PaymentEvidenceFields';
import PaymentHistory from './PaymentHistory';

export default function CashCollectionButton({ booking, onRecorded }) {
  const { lang } = useT();
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[method,setMethod]=useState('Cash'),[reference,setReference]=useState(''),[proof,setProof]=useState(null);
  const key=useRef(null);
  const [preparing,setPreparing]=useState(false);
  const tr=(en,bn)=>lang==='bn'?bn:en;
  const eligible=Number(booking.due_amount)>0&&!['cancelled','completed','refunded'].includes(booking.status);
  const submit=async(event)=>{
    event.preventDefault();if(busy||preparing)return;setBusy(true);
    try {
      key.current ||= crypto.randomUUID();
      const fields={booking_no:booking.booking_no,request_key:key.current,external_reference:reference.trim(),payment_method:method};
      await (method==='Cash'?recordOperationalCash:recordOperationalOffline)(offlinePaymentPayload(fields,proof));
      setOpen(false);setReference('');setProof(null);key.current=null;
      toast.success(tr('Payment recorded.','পেমেন্ট রেকর্ড হয়েছে।'));onRecorded();
    } catch(error){toast.error(paymentEvidenceError(error));}
    finally{setBusy(false);}
  };
  return <div className="flex flex-wrap items-center gap-2">
    {eligible&&<button type="button" onClick={()=>setOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800"><Banknote className="h-4 w-4 shrink-0" />{tr('Record payment','পেমেন্ট রেকর্ড করুন')}</button>}
    <PaymentHistory bookingNo={booking.booking_no} refreshKey={booking.paid_amount} />
    {open&&createPortal(<div className="fixed inset-0 z-[1100] grid place-items-center bg-slate-950/60 p-4"><form onSubmit={submit} role="dialog" aria-modal="true" aria-label={tr('Record payment','পেমেন্ট রেকর্ড করুন')} className="max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-lg bg-white p-5 shadow-xl">
      <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-900">{tr('Record payment','পেমেন্ট রেকর্ড করুন')}</h2><p className="break-all text-sm text-slate-500" data-no-translate>{booking.booking_no}</p><p className="mt-1 font-bold text-brand-700">{taka(booking.due_amount)}</p></div><button type="button" disabled={busy} onClick={()=>setOpen(false)} aria-label={tr('Close','বন্ধ করুন')} className="grid h-11 w-11 shrink-0 place-items-center rounded-md border"><X className="h-5 w-5" /></button></div>
      <label className="block text-sm font-medium text-slate-700">{tr('Payment method','পেমেন্ট পদ্ধতি')}<select value={method} disabled={busy} onChange={(event)=>setMethod(event.target.value)} className="input mt-1 w-full"><option value="Cash">{tr('Cash','নগদ')}</option><option value="Bank Transfer">{tr('Bank Transfer','ব্যাংক ট্রান্সফার')}</option><option value="bKash">bKash</option></select></label>
      <PaymentEvidenceFields method={method} reference={reference} onReference={setReference} proof={proof} onProof={setProof} disabled={busy} onPreparing={setPreparing} />
      <label className="flex items-start gap-3 text-sm text-slate-700"><input required type="checkbox" disabled={busy} className="mt-1 h-5 w-5 shrink-0" />{tr('I verified that the full outstanding payment was received at the centre.','কেন্দ্রে সম্পূর্ণ বকেয়া অর্থ গ্রহণ করা হয়েছে, আমি যাচাই করেছি।')}</label>
      <button type="submit" disabled={busy||preparing} className="min-h-11 w-full rounded-lg bg-brand-600 px-4 font-semibold text-white disabled:opacity-50">{busy?tr('Recording…','রেকর্ড হচ্ছে…'):tr('Record payment','পেমেন্ট রেকর্ড করুন')}</button>
    </form></div>,document.body)}
  </div>;
}
