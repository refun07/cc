import { Plus, Trash2 } from 'lucide-react';
import { useT } from '../store/langStore';
import DecoratorEstimate from './DecoratorEstimate';

export default function BillItemsEditor({ value, onChange, estimate = false }) {
  const { lang } = useT(); const bn = lang === 'bn'; const rows = value || [];
  const set = (i, patch) => onChange(rows.map((row, n) => n === i ? { ...row, ...patch } : row));
  return <fieldset className="min-w-0 space-y-3 border-t border-slate-200 pt-4" data-no-translate>
    <legend className="text-sm font-semibold text-slate-800">{estimate ? (bn ? 'আনুমানিক খরচ' : 'Estimated costs') : (bn ? 'বিলের খরচের বিবরণ' : 'Bill cost breakdown')}</legend>
    <p className="text-xs leading-5 text-slate-500">{estimate
      ? (bn ? 'শুধু ধারণা দেওয়ার জন্য। এই খরচ বুকিংয়ের বিলে যোগ হবে না।' : 'For guidance only. These estimates are never added to the booking bill.')
      : (bn ? 'এই খরচগুলো হলভাড়ার সঙ্গে যোগ হবে। ভ্যাট শুধু হলভাড়ার ওপর হিসাব হবে।' : 'These costs are added to hall rent. VAT is calculated on hall rent only.')}</p>
    {rows.map((row, i) => <div key={i} className="min-w-0 space-y-3 border-b border-slate-200 pb-4">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span className="text-sm font-semibold text-slate-700">{bn ? 'খরচ' : 'Item'} {new Intl.NumberFormat(bn ? 'bn-BD' : 'en').format(i + 1)}</span>
        <button type="button" title={bn ? 'এই খরচ সরান' : 'Remove this item'} aria-label={`${bn ? 'খরচ সরান' : 'Remove cost'} ${i + 1}`} onClick={() => onChange(rows.filter((_, n) => n !== i))} className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"><Trash2 className="h-4 w-4" /></button>
      </div>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <label className="min-w-0 text-sm font-medium text-slate-700">{bn ? 'নাম (English)' : 'Name (English)'} <span className="text-rose-600" aria-hidden="true">*</span><input className="input mt-1.5 min-h-11 w-full min-w-0 !rounded-md !px-3 !text-base" required maxLength={100} placeholder="Electricity bill" value={row.label} onChange={e => set(i, { label: e.target.value })} /></label>
        <label className="min-w-0 text-sm font-medium text-slate-700">{bn ? 'নাম (বাংলা)' : 'Name (Bangla)'} <span className="text-xs font-normal text-slate-500">{bn ? 'ঐচ্ছিক' : 'Optional'}</span><input className="input mt-1.5 min-h-11 w-full min-w-0 !rounded-md !px-3 !text-base" maxLength={100} placeholder="বিদ্যুৎ বিল" value={row.label_bn || ''} onChange={e => set(i, { label_bn: e.target.value })} /></label>
      </div>
      <div className="grid min-w-0 grid-cols-3 gap-2 sm:gap-3">
        {[["half_day_morning", bn ? 'সকাল' : 'Morning'], ["half_day_evening", bn ? 'সন্ধ্যা' : 'Evening'], ["full_day", bn ? 'পুরো দিন' : 'Full day']].map(([key, label]) => <label key={key} className="min-w-0 text-xs font-medium leading-5 text-slate-600"><span>{label} (৳)</span><input className="input mt-1.5 min-h-11 w-full min-w-0 !rounded-md !px-2 !text-base tabular-nums sm:!px-3" aria-label={`${row.label || (bn ? 'খরচ' : 'Item')} ${i + 1}: ${label} (৳)`} type="number" inputMode="decimal" min="0" step="0.01" max="9999999999.99" placeholder="0" value={row.amounts?.[key] ?? ''} onChange={e => set(i, { amounts: { ...row.amounts, [key]: e.target.value === '' ? null : Number(e.target.value) } })} /></label>)}
      </div>
    </div>)}
    <button type="button" disabled={rows.length >= 20} onClick={() => onChange([...rows, { label: '', label_bn: '', amounts: {} }])} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-dashed border-brand-300 px-3 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-50"><Plus className="h-4 w-4" />{bn ? 'আরেকটি খরচ যোগ করুন' : 'Add cost item'}<span className="text-xs font-normal text-slate-500">({new Intl.NumberFormat(bn ? 'bn-BD' : 'en').format(rows.length)}/20)</span></button>
    {estimate && <DecoratorEstimate items={rows} summaryOnly />}
  </fieldset>;
}
