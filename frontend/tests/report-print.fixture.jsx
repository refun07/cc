import React, { useRef } from "react";
import { createRoot } from "react-dom/client";
import AdminReports from "../src/pages/admin/AdminReports";
import AdminPayments from "../src/pages/admin/AdminPayments";
import ReportExportButton from "../src/components/ReportExportButton";
import Invoice from "../src/components/Invoice";
import Toaster from "../src/components/Toaster";
import api from "../src/services/api";
import { openInvoicePreview } from "../src/lib/reportPrint";
import { accountingReport, attendanceReport, eventReport, impactReport, ownerSummaryReport, settlementReport, wasteDelayReport } from "../src/lib/reportDefinitions";
import { downloadRefundApplication } from "../src/lib/refundApplication";
import "../src/index.css";

if (!import.meta.env.DEV) throw new Error("QA fixture is development-only.");
const centre = { id: 1, name: "A4 QA Community Centre", area: "Test area", centre_type: "community_centre" };
const paymentRows = Array.from({ length: 105 }, (_, i) => ({ id: i + 1, transaction_id: `QA-TXN-${String(i + 1).padStart(3, "0")}`, booking_no: `QA-BOOK-${i + 1}`, centre: centre.name, method: "Cash", amount: 1234.56, vat_amount: 86.42, commission: 61.73, refunded_amount: 0, status: "paid", paid_at: "2026-10-15 10:00:00", source: i === 0 ? "legacy_aggregate" : "receipt" }));
const summary = { totals: { gmv: 129628.8, commission: 6481.65, vat: 9074.1, refunds: 0, bookings: 105, avg_booking: 1234.56 }, trend: [{ month: "Oct 2026", bookings: 105, gmv: 129628.8, commission: 6481.65, vat: 9074.1 }], by_status: [{ status: "paid", count: 105 }], top_centres: [{ centre: centre.name, area: centre.area, revenue: 129628.8, bookings: 105 }], booking_growth: [{ month: "Oct 2026", bookings: 105 }] };
const booking = { booking_no: "QA-BOOK-001", centre, customer_name: "A4 QA Customer", customer_phone: "01000000000", event_date: "2026-10-20", session_type: "full_day", guest_count: 200, floor_name: "Ground floor", venue_amount: 10000, food_amount: 2000, service_charge: 600, vat_amount: 945, total_amount: 13545, paid_amount: 13545, due_amount: 0, status: "confirmed", created_at: "2026-10-15", payment: { payment_method: "Cash", transaction_id: "QA-TXN-001" }, items: [] };
const settlements = [{ settlement_no: "QA-SET-001", centre, period_start: "2026-10-01", period_end: "2026-10-15", items_count: 1, gross_amount: 13545, commission_amount: 600, tax_amount: 945, adjustment_amount: 0, net_amount: 12000, status: "held", contains_centre_cash: true, payment_reference: "QA-ONLY" }];

// No requests reach an API or any customer database from this fixture.
api.defaults.adapter = async (config) => {
  let data;
  if (config.url === "/admin/reports") data = summary;
  else if (config.url === "/admin/centres") data = { data: [centre] };
  else if (config.url === "/admin/payments") {
    const page = Number(config.params?.page || 1);
    data = { data: paymentRows.slice((page - 1) * 50, page * 50), meta: { current_page: page, last_page: 3, total: 105 }, totals: { amount: 129628.8, vat: 9074.1, commission: 6481.65 }, history: { legacy_aggregate_count: 1 }, centres: [centre] };
  } else if (config.url.startsWith("/admin/export/")) {
    const isBooking = config.url.endsWith("bookings");
    const headers = isBooking ? ["Booking No", "Customer", "Phone", "Centre", "Centre Type", "Event Date", "Session", "Guests", "Total", "Paid", "Status", "Created"] : ["Transaction", "Booking No", "Centre", "Centre Type", "Method", "Amount", "Refunded", "Status", "Paid At", "History source"];
    const rows = paymentRows.map((p) => isBooking ? [p.booking_no, "পরীক্ষামূলক গ্রাহক", "01000000000", centre.name, centre.centre_type, "2026-10-20", "full_day", 200, p.amount, p.amount, "paid", "2026-10-15"] : [p.transaction_id, p.booking_no, p.centre, centre.centre_type, p.method, p.amount, p.refunded_amount, p.status, p.paid_at, p.source]);
    data = config.params?.format === "print" ? { headers, rows, count: rows.length } : new Blob([headers.join(","), "\n", ...rows.map((row) => row.join(",") + "\n")], { type: "text/csv" });
  } else throw new Error(`Unmocked QA endpoint: ${config.url}`);
  return { data, status: 200, statusText: "OK", headers: { "x-export-count": "105" }, config };
};

const sampleReports = [
  ownerSummaryReport({ revenue: 100, expenses_paid: 20, expenses_pending: 10, staff: 2, payroll: 50, inventory_items: 3, low_stock: 1, waste_total: 10, waste_diverted: 5, diversion_rate: 50, monthly: [{ month: "Oct", revenue: 100, expense: 20 }] }),
  settlementReport({ summary: { gross: 13545, commission: 600, tax: 945, payable: 0, cash_blocked: 12000, paid: 0 }, data: settlements, centre_cash: { net_collected: 13545, fees_tax_to_reconcile: 1545 } }, "held"),
  accountingReport({ summary: { income: 100, expense: 20, net_profit: 80, margin: 80, expense_pending: 5, payroll_pending: 10, settlement_payable: 0, settlement_paid: 0 }, ledger: [{ date: "2026-10-15", ref: "QA", desc: "Long description ".repeat(20), category: "Booking", type: "income", amount: 100, source: "legacy_aggregate" }], settlements, by_category: [{ category: "Operating", amount: 20 }], history: { legacy_aggregate_count: 1 }, centre_cash: { net_collected: 100, fees_tax_to_reconcile: 5 } }),
  attendanceReport({ date: "2026-10-15", summary: { total: 1, present: 1 }, rows: [{ employee_code: "QA-STAFF", name: "Test employee", designation: "Caretaker", status: "present", check_in_at: "09:00", late_by_minutes: 0, cutoff: "09:30", logged_by: "QA" }], trend: [] }),
  eventReport([{ ...booking, centre: centre.name, last_event_date: booking.event_date, working_area: "Zone QA", report: { outcome: "completed", caretaker: "QA staff", reported_at: "2026-10-15T10:00:00Z", notes: "Synthetic report only" } }], "all"),
  wasteDelayReport([{ centre, partner: { name: "QA partner", phone: "01000000000" }, waste_type: "Paper", quantity: 2, unit: "kg", pickup_scheduled_for: "2026-10-15T10:00:00Z", delay_minutes: 90, delay_status: "overdue" }], "overdue"),
  impactReport({ stats: { total_diverted: 2, items_recovered: 0, completed_pickups: 1, centres_served: 1 } }, [{ centre, waste_type: "Paper", quantity: 2, unit: "kg", status: "recycled" }]),
  { title: "Inventory wide table", sections: [{ title: "Products", headers: ["Product", ...Array.from({ length: 14 }, (_, i) => `Attribute ${i + 1}`)], rows: Array.from({ length: 30 }, (_, i) => [`QA-PRODUCT-${i}`, ...Array.from({ length: 14 }, (_, j) => `${i}/${j} ${"long-reference-".repeat(3)}`)]) }] },
  { title: "Empty report", sections: [{ title: "Records", headers: ["Name", "Value"], rows: [] }] },
];

function Fixture() {
  const invoice = useRef(null);
  const view = new URLSearchParams(location.search).get("view");
  return <main className="mx-auto max-w-7xl p-5"><h1 className="mb-4 text-xl">Synthetic A4 QA</h1><nav className="mb-6 flex gap-4"><a href="?view=reports">Admin reports</a><a href="?view=payments">Payments</a><a href="?view=samples">Report samples</a><a href="?view=invoice">Invoice</a></nav>
    {view === "payments" ? <AdminPayments /> : view === "samples" ? <div className="flex flex-wrap gap-3">{sampleReports.map((report) => <ReportExportButton key={report.title} label={report.title} getReport={async () => report} />)}</div> : view === "invoice" ? <><button className="btn-primary" onClick={() => openInvoicePreview("Invoice QA-BOOK-001", invoice.current.innerHTML)}>Invoice A4</button><button className="btn-secondary ml-3" onClick={() => downloadRefundApplication(booking)}>Refund form</button><div className="mt-8" ref={invoice}><Invoice booking={booking} /></div></> : <AdminReports />}
    <Toaster />
  </main>;
}

createRoot(document.getElementById("root")).render(<Fixture />);
