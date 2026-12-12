"use client";

import { useEffect, useState } from "react";
import { categories, filterRows, money, rowTitle, toCents, typeLabel } from "../comparison-values";
import { getHealth, runAIReview } from "../resync-api";
import ExpandableRow from "./expandable-row";
import ResyncEstimate from "./resync-estimate";

const filters = [
  ["differences", "Differences only"],
  ["all", "All items"],
  ...Object.entries(categories).map(([key, [label]]) => [key, label]),
];
function OriginalEntry({ label, item, isCarrier }) {
  return (
    <section className={`inspector_entry${isCarrier ? " cc-carrier" : ""}`}>
      <h3 className="c-text-4 inspector_entry_label">{label}</h3>
      {item ? <>
        <p className="c-text-2">{item.raw_text || item.description}</p>
        <p className="c-text-4 compare_muted">
          Page {item.page}{item.line_number && ` · Line ${item.line_number}`}
          {item.quantity != null && ` · ${item.quantity} ${item.unit || ""}`}
          {item.unit_price != null && ` · ${money(item.unit_price)} per unit`}
        </p>
        {item.notes?.map((note, index) => <p key={index} className="c-text-4">{note}</p>)}
        {item.code && <p className="c-text-4">Printed code: {item.code}</p>}
        {item.code_references?.length > 0 && (
          <p className="c-text-4 compare_warning">
            Possible code reference (unverified): {item.code_references.join(" · ")}. Check the locally adopted edition before relying on it.
          </p>
        )}
      </> : <p className="c-text-3">No confirmed entry.</p>}
    </section>
  );
}

function AIConsiderations({ comparison }) {
  const [enabled, setEnabled] = useState(Boolean(comparison.ai_review));
  const [review, setReview] = useState(comparison.ai_review);
  const [location, setLocation] = useState(comparison.ai_review?.location || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getHealth(controller.signal).then((health) => setEnabled(health.ai_available)).catch(() => {});
    return () => controller.abort();
  }, []);

  async function reviewItems(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      setReview(await runAIReview(comparison.comparison_id, location.trim()));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  if (!enabled && !review) return null;
  return (
    <section className="inspector_panel">
      <h2 className="c-title-4">AI considerations to verify</h2>
      <p className="c-text-4 compare_pending_copy">An external AI service uses the line items and the location you enter for this review.</p>
      {enabled && (
        <form className="compare_live_controls" onSubmit={reviewItems}>
          <label>Property location <input className="compare_field" value={location} maxLength={200} onChange={(event) => setLocation(event.target.value)} placeholder="City, county, or state" /></label>
          <button className="g_text_pill cc-pink" type="submit" disabled={busy}>{busy ? "Reviewing…" : "Run AI review"}</button>
        </form>
      )}
      {error && <p className="c-text-4 compare_warning" role="alert">{error}</p>}
      {review && <div className="compare_ai_result">
        <p className="c-text-3">{review.summary}</p>
        <ul className="compare_detail_list c-text-4">
          {review.notes.map((note, index) => <li key={index}><strong>{note.row_id} · {typeLabel(note.kind)}</strong> {note.text} Verify with {note.verify_with}.</li>)}
        </ul>
        <p className="c-text-4 compare_muted">{review.disclaimer}</p>
      </div>}
    </section>
  );
}

export default function LiveComparison({ comparison }) {
  const [filter, setFilter] = useState("differences");
  const [query, setQuery] = useState("");
  const rows = filterRows(comparison.rows, query, filter);
  if (comparison.is_sample) rows.sort((left, right) => Math.abs(toCents(right.gap) ?? 0) - Math.abs(toCents(left.gap) ?? 0));
  const summary = comparison.summary;
  const differenceCount = comparison.rows.filter((row) => row.category !== "no_difference").length;

  return (
    <>
      <div className="compare_grid">
        <section className="compare_summary_card" aria-label="Estimate totals">
          <ResyncEstimate rows={comparison.rows} isSample={comparison.is_sample} />
          <div>
            <h2 className="c-title-5">Estimate summary</h2>
            <p className="compare_big_num">{money(summary.net_difference, true)}</p>
            <p className="c-text-4">Difference between estimate totals · {differenceCount} flagged</p>
          </div>
          <dl className="compare_totals_box">
            <div className="compare_total_line"><dt>Contractor</dt><dd>{money(summary.contractor_total)}</dd></div>
            <div className="compare_total_line"><dt>Insurance</dt><dd>{money(summary.adjuster_total)}</dd></div>
            <div className="compare_total_line compare_gap_percent"><dt>Confirmed net gap</dt><dd>{money(summary.confirmed_net_gap, true)}</dd></div>
          </dl>
          {Object.values(comparison.documents).some((doc) => doc.stated_total_matches === false) && (
            <p className="c-text-4">Check the original PDFs. At least one total differs from the printed estimate.</p>
          )}
        </section>
        <section className="compare_table_card" aria-label="Line item comparison">
          <div className="compare_table_toolbar">
            <label className="compare_search"><span className="sr-only">Search line items</span><input className="compare_field" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search item, code, or room" /></label>
            <label><span className="sr-only">Filter line items</span><select className="compare_field" value={filter} onChange={(event) => setFilter(event.target.value)}>
              {filters.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></label>
            <span className="c-text-4 compare_muted" role="status">{rows.length} of {comparison.rows.length} items</span>
          </div>
          <div className="diff_table_wrap" role="region" aria-label="Estimate line items" tabIndex={0}>
            <table className="diff_table">
              <thead><tr><th scope="col">Line item</th><th scope="col">Contractor</th><th scope="col">Insurance</th><th scope="col" className="diff_amount">Difference</th></tr></thead>
              <tbody>
                {rows.map((row) => {
                  const [label, color] = categories[row.category];
                  return (
                    <ExpandableRow key={row.id} title={rowTitle(row)} tag={label} tagClass={color}
                      description={[row.room, ...row.discrepancy_types.map(typeLabel)].filter(Boolean).join(" · ")}
                      details={<>
                        <div className="inspector_grid">
                          <OriginalEntry label="Contractor estimate" item={row.contractor} />
                          <OriginalEntry label="Insurance estimate" item={row.adjuster} isCarrier />
                        </div>
                        {(row.reasoning.length > 0 || row.candidates.length > 0) && <div className="compare_ai_result">
                          <h3 className="c-title-5">Why this was flagged</h3>
                          <ul className="compare_detail_list c-text-4">
                            {row.reasoning.map((reason, index) => <li key={index}>{reason}</li>)}
                            {row.candidates.map(({ item, units_compatible }) => (
                              <li key={item.id}>Possible insurance match on page {item.page}: {item.description} ({units_compatible ? "compatible units" : "different units"})</li>
                            ))}
                          </ul>
                        </div>}
                      </>}>
                      {[["contractor", row.contractor], ["adjuster", row.adjuster]].map(([source, item]) => {
                        const missing = row.discrepancy_types.includes(`missing_from_${source}`);
                        const amount = item?.effective_total;
                        return (
                          <td key={source}>
                            {amount != null ? <strong>{money(amount)}</strong>
                              : <span className="c-text-4 compare_muted">{item ? "Amount unavailable" : missing ? "Not listed" : "No confirmed match"}</span>}
                            {item?.quantity != null && <div className="c-text-4 compare_muted">{item.quantity} {item.unit}</div>}
                          </td>
                        );
                      })}
                      <td className="diff_amount">{money(row.gap, true)}</td>
                    </ExpandableRow>
                  );
                })}
                {!rows.length && <tr><td colSpan={4}>No line items match this filter.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      {!comparison.is_sample && <AIConsiderations comparison={comparison} />}
    </>
  );
}
