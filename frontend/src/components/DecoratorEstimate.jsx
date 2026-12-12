import { useT } from '../store/langStore';
import { taka } from '../lib/format';
import { sessionName } from '../lib/sessionTimes';
import { decoratorEstimateTotals, ESTIMATE_SESSIONS } from '../lib/decoratorEstimates';

export default function DecoratorEstimate({ items = [], summaryOnly = false }) {
  const { lang } = useT(); const bn = lang === 'bn';
  if (!items.length) return null;
  const totals = decoratorEstimateTotals(items);
  return <div className="min-w-0 space-y-3" data-no-translate>
    {!summaryOnly && <><p className="text-xs font-semibold leading-5 text-amber-800">{bn ? 'আনুমানিক খরচ; বুকিংয়ের বিলের অংশ নয়' : 'Estimated costs; not part of the booking bill'}</p>
      {items.map((item, i) => <div key={i} className="min-w-0 text-sm"><p className="break-words font-medium text-slate-700">{bn ? item.label_bn || item.label : item.label}</p><div className="mt-1 grid grid-cols-3 gap-2 text-xs text-slate-500">{ESTIMATE_SESSIONS.map(session => <span key={session} className="min-w-0">{sessionName(session, lang)}<strong className="mt-0.5 block break-words font-medium tabular-nums text-slate-800">{item.amounts?.[session] != null && item.amounts[session] !== '' ? taka(item.amounts[session]) : '—'}</strong></span>)}</div></div>)}
    </>}
    <div className="border-t border-slate-200 pt-3">
      <p className="text-sm font-semibold text-slate-900">{bn ? 'আনুমানিক মোট' : 'Estimated total'}</p>
      <dl className="mt-2 grid grid-cols-3 gap-2">{ESTIMATE_SESSIONS.map(session => <div key={session} className="min-w-0"><dt className="text-xs text-slate-600">{sessionName(session, lang)}</dt><dd className="mt-1 break-words text-sm font-bold tabular-nums text-brand-800">{totals[session].complete ? taka(totals[session].amount) : '—'}</dd>{!totals[session].complete && <p className="mt-1 text-[11px] leading-4 text-amber-800">{bn ? 'সব খরচ নির্ধারিত হয়নি' : 'Some costs are not set'}</p>}</div>)}</dl>
    </div>
  </div>;
}
