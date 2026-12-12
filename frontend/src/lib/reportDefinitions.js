import { reportDateTime, reportFilters, reportMoney as money, reportTable } from "./reportPrint.js";

export const CASH_NOTE = "Cash collected at the centre is excluded from payouts. Cash VAT and fees require separate reconciliation.";
export const LEGACY_NOTE = "Legacy payment totals are included. Earlier installment dates are unavailable; these records use the last recorded payment date.";
const metrics = (title, rows) => ({ title, headers: ["Metric", "Value"], rows, showCount: false });
const cash = (data) => metrics("Centre cash - all time, after refunds", [
  ["Cash retained (BDT)", money(data?.net_collected)], ["Fees and tax to reconcile (BDT)", money(data?.fees_tax_to_reconcile)],
]);

export function adminSummaryReport(data, filters) {
  const t = data.totals;
  return { title: "DSCC reports", meta: reportFilters(filters), sections: [
    metrics("Summary", [["GMV", money(t.gmv)], ["Commission", money(t.commission)], ["VAT", money(t.vat)], ["Refunds", money(t.refunds)], ["Bookings", t.bookings], ["Average booking", money(t.avg_booking)]]),
    reportTable("Monthly trend - last six months", [["month", "Month"], ["bookings", "Bookings"], ["gmv", "GMV", money], ["commission", "Commission", money], ["vat", "VAT", money]], data.trend),
    reportTable("Bookings by status", [["status", "Status"], ["count", "Bookings"]], data.by_status),
    reportTable("Top five centres by revenue", [["centre", "Centre"], ["area", "Area"], ["bookings", "Bookings"], ["revenue", "Revenue", money]], data.top_centres),
  ] };
}

export function paymentReport(data, filters) {
  return { title: "Payments and installments", meta: reportFilters(filters), notes: [data.history?.legacy_aggregate_count > 0 && LEGACY_NOTE], sections: [
    metrics("Paid / refunded transactions", [["Amount", money(data.totals.amount)], ["VAT", money(data.totals.vat)], ["Commission", money(data.totals.commission)]]),
    reportTable("Transactions", [["transaction_id", "Transaction"], ["external_reference", "External reference"], ["recorded_by_name", "Recorded by"], ["booking_no", "Booking"], ["centre", "Centre"], ["method", "Method"], ["amount", "Amount", money], ["vat_amount", "VAT", money], ["commission", "Commission", money], ["refunded_amount", "Refunded", money], ["status", "Status"], ["paid_at", "Paid at"], ["source", "History source"]], data.data),
  ] };
}

export const settlementTable = (rows) => reportTable("Settlements", [
  ["settlement_no", "Settlement"], ["centre", "Centre", (value) => value?.name],
  ["period_start", "Period", (value, row) => `${value} to ${row.period_end}`], ["items_count", "Bookings"],
  ["gross_amount", "Gross", money], ["commission_amount", "Fee", money], ["tax_amount", "Tax", money],
  ["adjustment_amount", "Adjustment", money], ["net_amount", "Net amount", money],
  ["status", "Status", (value, row) => `${value}${row.contains_centre_cash ? " - centre cash: reconciliation required" : ""}`],
  ["payment_reference", "Payment reference"],
], rows);

export function settlementReport(data, status) {
  return { title: "Settlements", meta: [["Status", status || "All"]], notes: [CASH_NOTE], sections: [
    metrics("All-time summary (all statuses)", Object.entries({ "Gross": data.summary.gross, "Commission": data.summary.commission, "Tax": data.summary.tax, "Payable": data.summary.payable, "Cash blocked": data.summary.cash_blocked, "Paid": data.summary.paid }).map(([key, value]) => [key, money(value)])),
    cash(data.centre_cash), settlementTable(data.data),
  ] };
}

export function ownerSummaryReport(data) {
  return { title: "Centre reports", sections: [
    metrics("Financial", [["Revenue collected", money(data.revenue)], ["Expenses paid", money(data.expenses_paid)], ["Net (revenue - expenses)", money(data.revenue - data.expenses_paid)], ["Expenses pending", money(data.expenses_pending)]]),
    reportTable("Revenue vs expense - last six months", [["month", "Month"], ["revenue", "Revenue", money], ["expense", "Expense", money]], data.monthly),
    metrics("Staff and inventory", [["Staff", data.staff], ["Monthly payroll", money(data.payroll)], ["Inventory items", data.inventory_items], ["Low-stock items", data.low_stock]]),
    metrics("Zero waste", [["Total waste (kg)", data.waste_total], ["Diverted (kg)", data.waste_diverted], ["Diversion rate", `${data.diversion_rate}%`]]),
  ] };
}

export const ledgerTable = (rows) => reportTable("Ledger", [["date", "Date"], ["ref", "Reference"], ["desc", "Description"], ["category", "Category"], ["type", "Type"], ["amount", "Amount", money], ["source", "History source"]], rows);

export function accountingReport(data) {
  const s = data.summary;
  return { title: "Centre accounting", notes: [CASH_NOTE, data.history?.legacy_aggregate_count > 0 && LEGACY_NOTE], sections: [
    metrics("Summary", [["Income", money(s.income)], ["Expense", money(s.expense)], ["Net profit", money(s.net_profit)], ["Margin", `${s.margin}%`], ["Pending expenses", money(s.expense_pending)], ["Pending payroll", money(s.payroll_pending)], ["Settlement payable", money(s.settlement_payable)], ["Settlements received", money(s.settlement_paid)]]),
    cash(data.centre_cash), reportTable("Expense breakdown", [["category", "Category"], ["amount", "Amount", money]], data.by_category),
    ledgerTable(data.ledger), settlementTable(data.settlements),
  ] };
}

export function attendanceReport(data) {
  return { title: "Daily attendance", meta: [["Date", data.date]], sections: [
    metrics("Summary", Object.entries(data.summary).map(([key, value]) => [key.replaceAll("_", " "), value])),
    reportTable("Employees", [["employee_code", "Employee code"], ["name", "Name"], ["designation", "Designation"], ["status", "Status", (value) => value || "not marked"], ["check_in_at", "Check-in"], ["late_by_minutes", "Late (min)"], ["cutoff", "Cutoff"], ["logged_by", "Marked by"]], data.rows),
    reportTable("Seven-day trend", [["date", "Date"], ["present", "Present"], ["late", "Late"], ["absent", "Absent"], ["leave", "Leave"], ["not_marked", "Not marked"]], data.trend),
  ] };
}

export function eventReport(rows, filter) {
  return { title: "Caretaker event reports", meta: [["Status", filter]], sections: [reportTable("Events", [
    ["booking_no", "Booking"], ["customer_name", "Customer"], ["centre", "Centre"], ["working_area", "Working area"],
    ["last_event_date", "Event date"], ["session_type", "Session"], ["status", "Booking status"],
    ["report", "Caretaker report", (value) => value ? `${value.outcome}\n${value.caretaker || ""}\n${reportDateTime(value.reported_at)}\n${value.notes || ""}` : "Awaiting report"],
  ], rows)] };
}

export function wasteDelayReport(rows, scope) {
  return { title: "Waste pickup delays", meta: [["Status", scope.replaceAll("_", " ")]], sections: [reportTable("Pickups", [
    ["centre", "Centre / area", (value) => [value?.name, value?.area, value?.working_area].filter(Boolean).join("\n")],
    ["partner", "Partner", (value) => [value?.name, value?.phone].filter(Boolean).join("\n")],
    ["waste_type", "Waste", (value, row) => `${value}\n${row.quantity} ${row.unit}`],
    ["pickup_scheduled_for", "Scheduled", reportDateTime], ["collected_at", "Collected", reportDateTime],
    ["delay_minutes", "Delay (minutes)"], ["delay_status", "Status"],
  ], rows)] };
}

export function impactReport(data, rows) {
  return { title: "Verified waste impact", sections: [
    metrics("Summary - all time", [["Diverted (kg)", data.stats.total_diverted], ["Recovered (pcs)", data.stats.items_recovered], ["Completed pickups", data.stats.completed_pickups], ["Centres served", data.stats.centres_served]]),
    reportTable("Processing history", [["waste_type", "Waste"], ["centre", "Centre", (value) => value?.name], ["quantity", "Quantity"], ["unit", "Unit"], ["status", "Outcome"]], rows),
  ] };
}
