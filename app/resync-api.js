import { categories, money, rowTitle, toCents, typeLabel } from "./comparison-values";
import { textPdf } from "./pdf";
import { assessSupplement } from "./supplement/assessment";

const api = "/api";
const comparisonKey = "resync.comparison";
let currentComparison;

async function request(path, options) {
  let response;
  try {
    response = await fetch(api + path, { ...options, cache: "no-store" });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error("Could not reach the Resync backend. Please try again.");
  }
  if (response.ok) return response;
  const body = await response.json().catch(() => null);
  const code = body?.detail?.code;
  if (code === "ai_rate_limited") throw new Error("AI processing has reached its usage limit. Please try again later.");
  if (code === "ai_too_long") throw new Error("AI could not finish this request. Try a shorter estimate.");
  if (typeof code === "string" && code.startsWith("ai_")) throw new Error("AI processing is temporarily unavailable. Please try again.");
  if (typeof body?.detail?.message === "string") throw new Error(body.detail.message);
  if (response.status >= 500) throw new Error("The Resync backend is unavailable. Please try again.");
  if (response.status === 413) throw new Error("The selected files are too large for this server.");
  throw new Error(Array.isArray(body?.detail) ? "Some required information is missing or invalid." : "Resync could not complete this request.");
}

function saveComparison(comparison) {
  currentComparison = comparison;
  try {
    sessionStorage.setItem(comparisonKey, JSON.stringify(comparison));
  } catch {
    // Navigation still works in this tab if browser storage is unavailable.
  }
}

export function workflowPath(screen, id) {
  return id && screen !== "supplement" ? `/${screen}?id=${encodeURIComponent(id)}` : `/${screen}`;
}

export async function getHealth(signal) {
  return (await request("/health", { signal })).json();
}

export async function getSampleEstimate(source, signal) {
  const response = await request(`/samples/${source}`, { signal });
  return new File([await response.blob()], `sample_${source}_estimate.pdf`, { type: "application/pdf" });
}

export async function runComparison(contractor, adjuster, signal) {
  const form = new FormData();
  form.set("contractor_pdf", contractor);
  form.set("adjuster_pdf", adjuster);
  const comparison = await (await request("/compare", { method: "POST", body: form, signal })).json();
  signal?.throwIfAborted();
  saveComparison(comparison);
  return comparison;
}

export function getActiveComparison() {
  if (currentComparison) return currentComparison;
  try {
    const saved = JSON.parse(sessionStorage.getItem(comparisonKey));
    if (typeof saved?.comparison_id === "string" && Array.isArray(saved.rows)) return saved;
  } catch {
    // Missing, blocked or invalid storage requires a new comparison.
  }
  return null;
}

export function clearActiveComparison() {
  currentComparison = undefined;
  try {
    sessionStorage.removeItem(comparisonKey);
  } catch {
    // Browser storage may be unavailable.
  }
}

export async function getComparison(id, signal) {
  signal?.throwIfAborted();
  const active = getActiveComparison();
  if (active?.comparison_id === id) return active;
  throw new Error("This comparison is unavailable in this tab. Upload both estimates again.");
}

async function post(path, data) {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function runAIReview(id, location) {
  const comparison = await getComparison(id);
  const rows = comparison.rows.filter((row) => row.category !== "no_difference").slice(0, 30).map((row) => ({
    id: row.id,
    contractor: row.contractor?.raw_text || row.contractor?.description,
    insurance: row.adjuster?.raw_text || row.adjuster?.description,
  }));
  if (!rows.length) throw new Error("No flagged line items to review.");
  const review = await (await post("/review", { location, rows })).json();
  if (currentComparison?.comparison_id === id || !currentComparison) saveComparison({ ...comparison, ai_review: review });
  return review;
}

export async function generateSupplement(id, payload) {
  const comparison = await getComparison(id);
  const seen = new Set();
  const entries = payload.selections.map((selection) => {
    const row = comparison.rows.find(({ id: rowId }) => rowId === selection.row_id);
    const cents = toCents(selection.requested_amount);
    const eligible = row?.contractor && (row.category === "contractor_higher" || (row.category === "needs_review" && selection.reviewed));
    if (!eligible || !(cents > 0) || seen.has(row.id)) throw new Error("Check the selected line items and enter a positive amount for each.");
    seen.add(row.id);
    return { row, cents, note: selection.note.trim(), evidence: selection.evidence?.trim() };
  });
  const total = entries.reduce((sum, { cents }) => sum + cents, 0);
  if (!entries.length || !Number.isSafeInteger(total)) throw new Error("Select at least one item with a valid amount.");
  const draftLines = entries.map(({ row, cents, note, evidence }) => [
    `${rowTitle(row)} — ${money((cents / 100).toFixed(2))}`, note, evidence && `Supporting reference: ${evidence}`,
  ].filter(Boolean).join("\n"));
  const totalValue = (total / 100).toFixed(2);
  const claim = Object.entries(payload.claim_info).filter(([, value]) => value.trim())
    .map(([field, value]) => `${field.replaceAll("_", " ").replace(/^./, (initial) => initial.toUpperCase())}: ${value.trim()}`);
  const totalLine = `Total requested: ${money(totalValue)}`;
  const draft = [...claim, "", "Please review the following supplemental repair items:", "", draftLines.join("\n\n"), "", totalLine].join("\n").trim();
  const prefix = "Sample draft — fictional claim details.\n\n";
  const edited = payload.text ?? draft;
  const text = comparison.is_sample && !edited.startsWith(prefix) ? prefix + edited : edited;
  const warnings = text.split(/\r?\n/).includes(totalLine) ? [] : [`Check that the edited draft reflects the itemized total of ${money(totalValue)}.`];
  return { text, total: totalValue, warnings, outlook: assessSupplement(entries, comparison) };
}

function saveDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadComparison(id) {
  const { summary, documents, rows, is_sample: isSample, ai_review: review } = await getComparison(id);
  const totals = [
    ...(isSample ? ["Sample draft - fictional claim details.", ""] : []),
    `Contractor estimate: ${money(summary.contractor_total)}`, `Insurance estimate: ${money(summary.adjuster_total)}`,
    `Difference between read totals: ${money(summary.net_difference, true)}`, `Confirmed net gap: ${money(summary.confirmed_net_gap, true)}`,
    "", "Check the original estimates before relying on this comparison.", "", "PDF reading checks",
    ...Object.entries(documents).map(([source, doc]) => `${source === "contractor" ? "Contractor" : "Insurance"}: ${doc.item_count} items, ${doc.page_count} pages. Read ${money(doc.items_total)}, printed ${money(doc.stated_total)}.`),
  ];
  const items = rows.map((row) => [
    `${row.id}. ${rowTitle(row)} | ${categories[row.category][0]}`,
    row.discrepancy_types.map(typeLabel).join(", "),
    `Contractor ${money(row.contractor?.effective_total)} / Insurance ${money(row.adjuster?.effective_total)} / Gap ${money(row.gap, true)}`,
    ...[row.contractor, row.adjuster].flatMap((entry, index) => entry ? [`${index ? "Insurance" : "Contractor"} p. ${entry.page}: ${entry.raw_text || entry.description}`] : []),
    ...row.reasoning,
  ].join("\n"));
  const reviews = review ? ["AI considerations to verify", review.summary, ...review.notes.map((note) => `${note.row_id}: ${note.text} Verify with ${note.verify_with}.`), review.disclaimer] : [];
  const blob = textPdf("Estimate comparison draft", [totals.join("\n"), ...items, reviews.join("\n")].join("\n\n"));
  saveDownload(blob, "resync-comparison-report.pdf");
}

export async function downloadSupplement(id, format, payload) {
  const draft = await generateSupplement(id, payload);
  const blob = format === "pdf" ? textPdf("Supplement request draft", draft.text) : new Blob([draft.text], { type: "text/plain;charset=utf-8" });
  saveDownload(blob, `resync-supplement-draft.${format}`);
}
