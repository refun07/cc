import { PHRASES_BN } from "../i18n/phrases.js";
import { translateBangla } from "../i18n/translateBangla.js";

export const A4_MARGIN_MM = 25.4;
const printText = (value, lang) => lang === "bn" ? translateBangla(String(value), PHRASES_BN) : String(value);

export const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

export const a4PageCss = (landscape = false) => `@page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: ${A4_MARGIN_MM}mm; }`;

export const reportMoney = (value) => value == null ? "-" : Number(value).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const reportDateTime = (value) => value ? new Date(value).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) : "-";
export const reportFilters = (filters = {}) => Object.entries(filters)
  .filter(([key, value]) => !["page", "format"].includes(key) && value !== "" && value != null)
  .map(([key, value]) => [key.replaceAll("_", " "), String(value).replaceAll("_", " ")]);

export function reportTable(title, columns, records = []) {
  return {
    title,
    headers: columns.map(([, label]) => label),
    rows: records.map((record) => columns.map(([key, , format]) => format ? format(record[key], record) : record[key])),
  };
}

// Retain the identifying column when a table has too many columns for legible A4 output.
export function splitReportTable(section, maxColumns = 10) {
  if (section.headers.length <= maxColumns) return [section];
  const chunks = [];
  for (let offset = 1; offset < section.headers.length; offset += maxColumns - 1) {
    const indexes = [0, ...section.headers.slice(offset, offset + maxColumns - 1).map((_, i) => i + offset)];
    chunks.push({ ...section, headers: indexes.map((i) => section.headers[i]), rows: section.rows.map((row) => indexes.map((i) => row[i])) });
  }
  return chunks.map((chunk, i) => ({ ...chunk, title: `${section.title} (part ${i + 1}/${chunks.length})` }));
}

const toolbar = (lang) => `<nav class="print-toolbar"><button id="print-report" type="button" disabled>${printText("Print / Save as PDF", lang)}</button><span id="print-status" role="status">${printText("Preparing print preview...", lang)}</span></nav>`;
const baseCss = `
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { background: #eef1f4; color: #17212c; font: 10pt/1.45 Arial, "Noto Sans Bengali", sans-serif; letter-spacing: 0; }
  .print-sheet { width: var(--paper-width); max-width: none; margin: 20px auto; padding: 25.4mm; background: white; }
  .print-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 20px; background: white; border-bottom: 1px solid #ccd4dc; }
  .print-toolbar button { background: #047857; color: white; border: 0; border-radius: 4px; padding: 10px 16px; font: 600 14px Arial, sans-serif; cursor: pointer; }
  .print-toolbar button:disabled { opacity: .5; cursor: wait; }
  .print-toolbar span { font-size: 12px; color: #52606d; }
  .report-header { border-bottom: 2px solid #047857; margin-bottom: 4mm; padding-bottom: 3mm; }
  .report-brand { font-size: 10pt; color: #52606d; margin: 0; }
  h1 { font-size: 20pt; line-height: 1.2; margin: 2mm 0; overflow-wrap: anywhere; }
  h2 { font-size: 12pt; margin: 4mm 0 2mm; break-after: avoid; }
  .report-meta { display: flex; flex-wrap: wrap; gap: 2mm 6mm; margin: 3mm 0; font-size: 9pt; }
  .report-meta div { overflow-wrap: anywhere; }
  .report-meta dt, .report-meta dd { display: inline; margin: 0; }
  .report-meta dt { font-weight: bold; text-transform: capitalize; }
  .report-note { border-left: 2px solid #64748b; padding-left: 3mm; font-size: 9pt; white-space: pre-wrap; }
  .report-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: var(--table-font); }
  .report-table th, .report-table td { border: 1px solid #c9d1d9; padding: 1.5mm; text-align: left; vertical-align: top; overflow-wrap: anywhere; white-space: pre-wrap; }
  .report-table th { background: #edf5f1; font-weight: bold; }
  .report-table .number { text-align: right; font-variant-numeric: tabular-nums; }
  .report-table caption { text-align: left; font-size: 9pt; margin-bottom: 2mm; color: #52606d; }
  thead { display: table-header-group; } tfoot { display: table-row-group; }
  tr, .report-header { break-inside: avoid; }
  .report-footer { margin-top: 6mm; border-top: 1px solid #c9d1d9; padding-top: 2mm; font-size: 8pt; color: #52606d; }
  @media screen and (max-width: 800px) { .print-sheet { margin: 0; } }
  @media print {
    html, body { width: auto; background: white; margin: 0 !important; padding: 0 !important; }
    .print-toolbar, .no-print { display: none !important; }
    .print-sheet { width: 100%; max-width: none; margin: 0; padding: 0; border: 0; box-shadow: none; }
    .invoice-content > div { max-width: none; }
    .invoice-content table { width: 100%; table-layout: fixed; }
    .invoice-content td, .invoice-content th { overflow-wrap: anywhere; }
    .invoice-content td:first-child, .invoice-content th:first-child { width: 68%; }
    .invoice-content { overflow-wrap: anywhere; }
  }
`;

export function reportHtml({ title, sections = [], meta = [], notes = [], generatedAt = new Date(), lang = "en" }) {
  const tr = (value) => escapeHtml(printText(value, lang));
  const tables = sections.flatMap((section) => splitReportTable(section));
  const landscape = tables.some((table) => table.headers.length > 5);
  const content = tables.map((section) => `<section><h2>${tr(section.title)}</h2>
    <table class="report-table">${section.showCount === false ? "" : `<caption>${tr(`${section.rows.length} ${section.rows.length === 1 ? "record" : "records"}`)}</caption>`}<thead><tr>${section.headers.map((header) => `<th scope="col">${tr(header)}</th>`).join("")}</tr></thead>
    <tbody>${section.rows.length ? section.rows.map((row) => `<tr>${section.headers.map((header, i) => `<td${typeof row[i] === "number" || /^-?\d[\d,]*\.\d{2}$/.test(row[i]) ? ' class="number"' : ""}>${["Metric", "Status", "Method", "Type", "Session", "History source"].includes(header) ? tr(row[i] ?? "-") : escapeHtml(row[i] ?? "-")}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${section.headers.length}">${tr("No records for the selected filters.")}</td></tr>`}</tbody></table></section>`).join("");
  return `<!doctype html><html lang="${lang === "bn" ? "bn" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${tr(title)} - ICCMS</title>
    <style>${a4PageCss(landscape)}${baseCss}:root { --paper-width: ${landscape ? 297 : 210}mm; --table-font: ${landscape ? 9 : 10}pt; }</style></head><body>${toolbar(lang)}
    <main class="print-sheet"><header class="report-header"><p class="report-brand">ICCMS | ${tr("Dhaka South City Corporation")}</p><h1>${tr(title)}</h1>
    <dl class="report-meta"><div><dt>${tr("Generated")}: </dt><dd>${escapeHtml(reportDateTime(generatedAt))} (Asia/Dhaka)</dd></div>${meta.map(([label, value]) => `<div><dt>${tr(label)}: </dt><dd>${["status", "Status", "type", "Type"].includes(label) ? tr(value) : escapeHtml(value)}</dd></div>`).join("")}</dl></header>
    ${notes.filter(Boolean).map((note) => `<p class="report-note">${tr(note)}</p>`).join("")}${content}<footer class="report-footer">ICCMS | ${tr(title)} | ${tr("Amounts in BDT unless stated otherwise.")}</footer></main></body></html>`;
}

export function invoicePrintHtml(title, content, styles = "", lang = "en") {
  // content/styles come only from the rendered invoice and the app's loaded stylesheets.
  return `<!doctype html><html lang="${lang === "bn" ? "bn" : "en"}"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>${styles}<style>${a4PageCss()}${baseCss}:root { --paper-width: 210mm; }</style></head><body>${toolbar(lang)}<main class="print-sheet invoice-content">${content}</main></body></html>`;
}

async function showPreview(preview, html) {
  if (preview.closed) return;
  preview.document.open();
  const loaded = new Promise((resolve) => preview.addEventListener("load", resolve, { once: true }));
  preview.document.write(html);
  preview.document.close();
  await loaded;
  await preview.document.fonts?.ready;
  if (preview.closed) return;
  const button = preview.document.getElementById("print-report");
  button.disabled = false;
  button.onclick = () => { preview.focus(); preview.print(); };
  preview.document.getElementById("print-status").textContent = printText("A4 | Margins: 25.4 mm (1 inch)", preview.document.documentElement.lang);
}

export async function openReportPreview(getReport) {
  // Reserve the window during the click, before any asynchronous report request (Safari).
  const preview = window.open("", "_blank");
  if (!preview) throw new Error("Allow pop-ups to open the A4 report.");
  preview.opener = null;
  preview.document.title = "Preparing A4 report";
  preview.document.body.textContent = "Preparing A4 report...";
  try {
    const report = await getReport();
    await showPreview(preview, reportHtml(report));
  } catch (error) {
    preview.close();
    throw error;
  }
}

export async function openInvoicePreview(title, content) {
  const preview = window.open("", "_blank");
  if (!preview) throw new Error("Allow pop-ups to open the A4 invoice.");
  preview.opener = null;
  const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')].map((node) => node.outerHTML).join("");
  await showPreview(preview, invoicePrintHtml(title, content, styles, document.documentElement.lang));
}

// Reject changing/incomplete pagination rather than silently exporting a partial report.
export async function collectReportPages(fetchPage) {
  const first = await fetchPage(1);
  const rows = [...first.data];
  for (let page = 2; page <= first.meta.last_page; page++) {
    const next = await fetchPage(page);
    if (next.meta.total !== first.meta.total || next.meta.current_page !== page) throw new Error("Report changed during export. Please retry.");
    rows.push(...next.data);
  }
  if (rows.length !== first.meta.total || new Set(rows.map((row) => row.id)).size !== rows.length) throw new Error("Report changed during export. Please retry.");
  return { ...first, data: rows };
}
