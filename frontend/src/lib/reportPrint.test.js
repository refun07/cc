import test from "node:test";
import assert from "node:assert/strict";
import { a4PageCss, collectReportPages, invoicePrintHtml, reportFilters, reportHtml, reportTable, splitReportTable } from "./reportPrint.js";
import { accountingReport, attendanceReport, eventReport, impactReport, paymentReport, settlementReport, wasteDelayReport, CASH_NOTE, LEGACY_NOTE } from "./reportDefinitions.js";
import { refundApplicationHtml } from "./refundApplication.js";

test("all print documents share A4 and one-inch margins", () => {
  assert.match(a4PageCss(), /size: A4 portrait; margin: 25\.4mm/);
  const report = reportHtml({ title: "Summary", sections: [{ title: "Totals", headers: ["Metric", "Amount"], rows: [["Total", 0]] }] });
  assert.match(report, /size: A4 portrait; margin: 25\.4mm/);
  assert.match(invoicePrintHtml("Invoice", "<p>Invoice</p>"), /size: A4 portrait; margin: 25\.4mm/);
  assert.match(refundApplicationHtml({ booking_no: "TEST", paid_amount: 10 }), /size: A4 portrait; margin: 25\.4mm/);
  assert.match(report, /thead \{ display: table-header-group/);
  assert.match(report, /break-inside: avoid/);
  assert.match(report, /class="number">0<\/td>/);
});

test("report fields are escaped and long content wraps instead of clipping", () => {
  const unsafe = '<script>alert("test")</script>';
  const html = reportHtml({ title: unsafe, meta: [[unsafe, unsafe]], notes: [unsafe], sections: [{ title: unsafe, headers: [unsafe], rows: [[unsafe]] }] });
  assert.ok(!html.includes("<script>"));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /overflow-wrap: anywhere/);
  assert.match(reportHtml({ title: "Empty", sections: [{ title: "Records", headers: ["Name"], rows: [] }] }), /No records for the selected filters/);
});

test("Bengali exports translate labels and statuses without changing customer text or money", () => {
  const html = reportHtml({ lang: "bn", title: "Centre reports", sections: [{ title: "Transactions", headers: ["Customer", "Amount", "Status"], rows: [["Morning", "1,234.56", "paid"]] }] });
  assert.match(html, /lang="bn"/);
  assert.match(html, /কেন্দ্রের রিপোর্ট/);
  assert.match(html, /প্রিন্ট \/ পিডিএফ সংরক্ষণ/);
  assert.match(html, /<td>Morning<\/td>/);
  assert.match(html, /1,234\.56/);
  assert.ok(!html.includes('>paid</td>'));
});

test("wide tables use landscape and retain all columns plus the row identifier", () => {
  const headers = Array.from({ length: 15 }, (_, i) => `Column ${i}`);
  const section = { title: "Products", headers, rows: [headers.map((_, i) => `Value ${i}`)] };
  const chunks = splitReportTable(section);
  assert.equal(chunks.length, 2);
  assert.ok(chunks.every((chunk) => chunk.headers.length <= 10 && chunk.rows[0][0] === "Value 0"));
  assert.deepEqual(chunks.flatMap((chunk) => chunk.headers.slice(1)), headers.slice(1));
  assert.match(reportHtml({ title: "Products", sections: [section] }), /size: A4 landscape/);
});

test("pagination exports all pages and rejects incomplete or changed results", async () => {
  const calls = [];
  const result = await collectReportPages(async (page) => {
    calls.push(page);
    return { data: [{ id: page }], meta: { current_page: page, last_page: 3, total: 3 } };
  });
  assert.deepEqual(calls, [1, 2, 3]);
  assert.equal(result.data.length, 3);
  await assert.rejects(collectReportPages(async (page) => ({ data: [{ id: 1 }], meta: { current_page: page, last_page: 2, total: 2 } })), /changed during export/);
  await assert.rejects(collectReportPages(async (page) => ({ data: [{ id: page }], meta: { current_page: page, last_page: 2, total: page } })), /changed during export/);
  const empty = await collectReportPages(async () => ({ data: [], meta: { current_page: 1, last_page: 1, total: 0 } }));
  assert.equal(empty.data.length, 0);
});

test("financial reports preserve cash and legacy warnings without changing amounts", () => {
  const payment = paymentReport({ data: [{ amount: 1234.56, refunded_amount: 100, source: "legacy_aggregate" }], totals: { amount: 1234.56, vat: 1, commission: 2 }, history: { legacy_aggregate_count: 1 } }, { from: "2026-10-01", page: 3 });
  assert.ok(payment.notes.includes(LEGACY_NOTE));
  assert.ok(payment.sections[1].rows[0].includes("1,234.56"));
  assert.deepEqual(payment.meta, [["from", "2026-10-01"]]);
  const data = { data: [{ settlement_no: "TEST", net_amount: 500, contains_centre_cash: true, status: "held" }], summary: {}, centre_cash: {} };
  const settlement = settlementReport(data, "held");
  assert.ok(settlement.notes.includes(CASH_NOTE));
  assert.match(reportHtml(settlement), /reconciliation required/);
  assert.match(reportHtml(accountingReport({ summary: {}, ledger: [], settlements: [], by_category: [], history: { legacy_aggregate_count: 1 } })), /Earlier installment dates/);
});

test("operational reports produce empty and populated tables consistently", () => {
  const reports = [
    attendanceReport({ date: "2026-10-15", summary: { present: 0 }, rows: [], trend: [] }),
    eventReport([], "pending"), wasteDelayReport([], "overdue"), impactReport({ stats: {} }, []),
  ];
  for (const report of reports) assert.match(reportHtml(report), /margin: 25\.4mm/);
  assert.deepEqual(reportFilters({ page: 2, format: "print", from: "", status: "paid" }), [["status", "paid"]]);
  assert.deepEqual(reportTable("Test", [["amount", "Amount"]], [{ amount: 0 }]).rows, [[0]]);
});
