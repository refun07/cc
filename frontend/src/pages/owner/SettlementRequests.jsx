import { useCallback, useEffect, useRef, useState } from "react";
import { HandCoins, Send } from "lucide-react";
import { ownerRequestSettlement, ownerSettlementOptions } from "../../services/api";
import { taka } from "../../lib/format";
import { Card, Loading } from "../admin/ui";
import { toast } from "../../store/toastStore";
import { askConfirm } from "../../store/confirmStore";

const apiError = (err) => Object.values(err.response?.data?.errors || {})[0]?.[0]
  || err.response?.data?.message || "Could not load settlement balances. Please try again.";

export default function SettlementRequests({ onRequested }) {
  const [centres, setCentres] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(null);
  const request = useRef(0);
  const load = useCallback(async () => {
    const id = ++request.current;
    setError("");
    setCentres(null);
    try {
      const result = await ownerSettlementOptions();
      if (id === request.current) setCentres(result);
    } catch (err) { if (id === request.current) setError(apiError(err)); }
  }, []);
  useEffect(() => { load(); return () => { request.current += 1; }; }, [load]);

  const submit = async (centre) => {
    if (!(await askConfirm({
      title: "Request settlement?",
      message: `Send ${centre.name}'s available payout of ${taka(centre.available.net_amount)} to admin for approval? All eligible payments through today are included. The final amount is checked again when you submit.`,
      confirmText: "Send request",
    }))) return;
    setBusy(centre.id);
    try {
      const result = await ownerRequestSettlement(centre.id);
      toast.success(result.message);
      await load();
      onRequested();
    } catch (err) { toast.error(apiError(err)); await load(); }
    finally { setBusy(null); }
  };

  return <Card title="Request a settlement">
    <div className="border-b border-slate-100 px-5 py-4">
      <p className="text-sm text-slate-700">1. Send request <span aria-hidden="true">→</span> 2. Admin approves <span aria-hidden="true">→</span> 3. Receive payout</p>
      <p className="mt-1 text-sm text-slate-500">Your available payout is calculated automatically after fees and tax. Cash collected at the centre and payments already requested are excluded.</p>
    </div>
    {error ? <div role="alert" className="p-5 text-sm text-rose-700"><p>{error}</p><button type="button" onClick={load} className="mt-3 min-h-11 rounded-xl border border-rose-200 px-4 font-semibold">Retry</button></div>
      : !centres ? <Loading rows={2} />
      : !centres.length ? <p className="p-5 text-sm text-slate-500">No community centre is assigned to your account.</p>
      : <div className="divide-y divide-slate-100">{centres.map((centre) => <div key={centre.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="min-w-0 flex-1 basis-48">
          <h3 data-no-translate className="break-words font-semibold text-slate-900">{centre.name}</h3>
          <p className="mt-1 text-sm text-slate-500">Available to request</p>
          <p className="text-2xl font-extrabold tabular-nums text-emerald-700">{taka(centre.available.net_amount)}</p>
          {Number(centre.awaiting_approval) > 0 && <p className="mt-1 text-sm text-amber-800">{taka(centre.awaiting_approval)} awaiting admin approval</p>}
          {centre.available.items_count > 0 ? <details className="mt-2 text-sm text-slate-600">
            <summary className="min-h-11 cursor-pointer py-2.5 font-medium">View calculation</summary>
            <dl className="space-y-1 pb-2">
              <div><dt className="inline">Payments received: </dt><dd className="inline">{taka(centre.available.gross_amount)}</dd></div>
              <div><dt className="inline">Platform fee: </dt><dd className="inline">{taka(centre.available.commission_amount)}</dd></div>
              <div><dt className="inline">Tax: </dt><dd className="inline">{taka(centre.available.tax_amount)}</dd></div>
              <div><dt className="inline">Payment period: </dt><dd className="inline">{centre.available.period_start} to {centre.available.period_end}</dd></div>
            </dl>
          </details> : <p className="mt-2 text-sm text-slate-500">No new eligible payments to request.</p>}
        </div>
        <button type="button" disabled={busy !== null || Number(centre.available.net_amount) <= 0}
          onClick={() => submit(centre)} aria-label={`Request settlement for ${centre.name}`}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
          {busy === centre.id ? <HandCoins className="h-4 w-4" /> : <Send className="h-4 w-4" />}{busy === centre.id ? "Sending…" : "Request settlement"}
        </button>
      </div>)}</div>}
  </Card>;
}
