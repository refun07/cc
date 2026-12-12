import { useRef, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import { openReportPreview } from "../lib/reportPrint";
import { toast } from "../store/toastStore";
import { useT } from "../store/langStore";

export default function ReportExportButton({ getReport, disabled = false, label = "A4 / PDF" }) {
  const { lang, tr } = useT();
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try { await openReportPreview(async () => ({ ...await getReport(), lang })); }
    catch (error) { toast.error(error.response?.data?.message || error.message || "Report export failed."); }
    finally { pending.current = false; setBusy(false); }
  };
  return <button type="button" onClick={run} disabled={disabled || busy} aria-busy={busy} title={tr("A4 print / Save as PDF")} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />} {busy ? tr("Preparing...") : tr(label)}
  </button>;
}
