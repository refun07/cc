import { useT } from '../store/langStore';
import { taka } from '../lib/format';
import { sessionTime, sessionName } from '../lib/sessionTimes';

export default function BillBreakdown({ value }) {
  const { lang } = useT();
  if (!value?.bill_breakdown?.length) return <div><p className="mb-2 text-xs text-slate-500">{value?.event_date} · {sessionTime(value?.session_type, lang)}</p><div className="flex justify-between gap-3 text-sm"><span>{lang === 'bn' ? 'ভেন্যুর ভাড়া (প্রযোজ্য করসহ)' : 'Venue charges (inclusive)'}</span><span>{taka(Number(value?.venue_amount || 0) + Number(value?.service_charge || 0) + Number(value?.vat_amount || 0))}</span></div></div>;
  return <div className="space-y-3" data-no-translate>{value.bill_breakdown.map((day, i) => <section key={i} className="min-w-0">
    <p className="mb-2 text-xs font-semibold text-slate-600">{day.date} · {sessionName(day.session_type, lang)} · {sessionTime(day.session_type, lang)}</p>
    <dl className="space-y-1.5">{day.lines.map((line, n) => <div key={n} className="flex justify-between gap-3 text-sm"><dt className="min-w-0 break-words">{lang === 'bn' ? line.label_bn || line.label : line.label}</dt><dd className="shrink-0 tabular-nums">{taka(line.amount)}</dd></div>)}</dl>
  </section>)}</div>;
}
