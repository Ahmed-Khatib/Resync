"use client";

import { useState } from "react";
import { categories, money, rowTitle, typeLabel } from "../comparison-values";
import { downloadComparison } from "../resync-api";
import { useComparison } from "../use-comparison";

export default function LiveReport({ comparisonId }) {
  const { comparison, error } = useComparison(comparisonId);
  const [busy, setBusy] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  async function download() {
    setBusy(true);
    setDownloadError("");
    try {
      await downloadComparison(comparisonId);
    } catch (failure) {
      setDownloadError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  if (!comparison) return <p className="report_sheet c-text-3" role={error ? "alert" : "status"}>{error || "Loading report…"}</p>;
  const { summary } = comparison;
  const items = comparison.rows.filter((row) => row.category !== "no_difference");

  return (
    <>
      <header className="report_header">
        <h1 className="c-title-2">Download report</h1>
        <button type="button" className="g_btn_wrap cc-orange report_download" disabled={busy} onClick={download}>
          <span className="g_btn_bg" />
          <span className="g_btn_layout"><span className="c-title-5">{busy ? "Preparing PDF…" : "Download comparison PDF ↓"}</span></span>
        </button>
        {downloadError && <p role="alert" className="c-text-4">{downloadError}</p>}
      </header>
      <article className="report_sheet" aria-labelledby="report-title">
        <header className="report_sheet_heading">
          <div>
            <div className="report_wordmark">resync.</div>
            <h2 className="c-title-3" id="report-title">Estimate comparison draft</h2>
          </div>
          <span className="g_text_pill cc-purple">{comparison.is_sample ? "Sample draft" : "For review"}</span>
        </header>
        <dl className="report_totals">
          <div><dt>Contractor estimate</dt><dd>{money(summary.contractor_total)}</dd></div>
          <div><dt>Insurance estimate</dt><dd>{money(summary.adjuster_total)}</dd></div>
          <div className="report_total_gap"><dt>Confirmed net gap</dt><dd>{money(summary.confirmed_net_gap, true)}</dd></div>
        </dl>
        <h3 className="c-title-4">What to review</h3>
        <p className="c-text-3 report_intro">Check flagged items against the original estimates before using them in a supplement request.</p>
        <ol className="report_items">
          {items.map((row) => (
            <li key={row.id}>
              <div className="report_item_header">
                <h4 className="c-title-5">{rowTitle(row)}</h4>
                <strong className="report_amount">{row.gap == null ? categories[row.category][0] : money(row.gap, true)}</strong>
              </div>
              <p className="c-text-3">{row.discrepancy_types.map(typeLabel).join(" · ")}</p>
              <p className="c-text-4 report_claim">Contractor {money(row.contractor?.effective_total)} · Insurance {money(row.adjuster?.effective_total)}</p>
            </li>
          ))}
        </ol>
        {!items.length && <p className="c-text-3">No discrepancies were flagged.</p>}
        <footer className="c-text-4 report_sources">The PDF includes the full itemized comparison and PDF reading checks.</footer>
      </article>
    </>
  );
}
