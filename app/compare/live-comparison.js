"use client";

import { useEffect, useState } from "react";
import { categories, filterRows, money, rowTitle, typeLabel } from "../comparison-values";
import { getHealth, runAIReview } from "../resync-api";
import EntryDialog from "./entry-dialog";

const filters = [
  ["differences", "Differences only"],
  ["all", "All items"],
  ...Object.entries(categories).map(([key, [label]]) => [key, label]),
];
const sources = { contractor: "Contractor", adjuster: "Insurance" };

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

function ReadingChecks({ documents }) {
  return (
    <section className="inspector_panel">
      <h2 className="c-title-4">PDF reading checks</h2>
      <div className="inspector_grid">
        {Object.entries(documents).map(([key, doc]) => (
          <div className="inspector_entry" key={key}>
            <h3 className="c-title-5">{sources[key]} estimate</h3>
            <p className="c-text-4">{doc.item_count} items · {doc.page_count} pages · {doc.method === "ai" ? "Read by AI" : "Standard reading"}</p>
            <p className="c-text-4">Read total {money(doc.items_total)} · Printed total {money(doc.stated_total)}</p>
            {doc.stated_total_matches === false && <p className="c-text-4 compare_warning">The read total differs from the printed total.</p>}
            {doc.warnings.map((warning, index) => <p className="c-text-4 compare_warning" key={index}>{warning}</p>)}
            {doc.unparsed_lines.length > 0 && (
              <details>
                <summary className="c-text-4">{doc.unparsed_lines.length} lines not read as items</summary>
                <ul className="compare_detail_list c-text-4">
                  {doc.unparsed_lines.map((line, index) => <li key={index}>Page {line.page}: {line.text}</li>)}
                </ul>
              </details>
            )}
          </div>
        ))}
      </div>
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
  const [selected, setSelected] = useState(null);
  const rows = filterRows(comparison.rows, query, filter);
  const summary = comparison.summary;
  const differenceCount = comparison.rows.filter((row) => row.category !== "no_difference").length;

  return (
    <>
      <div className="compare_grid">
        <section className="compare_summary_card" aria-label="Estimate totals">
          <div>
            <span className="g_text_pill cc-black">{differenceCount} items flagged</span>
            <p className="compare_big_num">{money(summary.net_difference, true)}</p>
            <p className="c-text-2">Difference between read totals</p>
          </div>
          <dl className="compare_totals_box">
            <div className="compare_total_line"><dt>Contractor</dt><dd>{money(summary.contractor_total)}</dd></div>
            <div className="compare_total_line"><dt>Insurance</dt><dd>{money(summary.adjuster_total)}</dd></div>
            <div className="compare_total_line compare_gap_percent"><dt>Confirmed net gap</dt><dd>{money(summary.confirmed_net_gap, true)}</dd></div>
          </dl>
        </section>
        <section className="compare_table_card" aria-label="Line item comparison">
          <div className="compare_live_controls">
            <label>Filter <select className="compare_field" value={filter} onChange={(event) => setFilter(event.target.value)}>
              {filters.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></label>
            <label>Search <input className="compare_field" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Item, code, or room" /></label>
          </div>
          <p className="c-text-4 compare_muted">Select a line item to see both entries. Uncertain matches and duplicates are shown separately from confirmed gaps.</p>
          <div className="diff_table_wrap" role="region" aria-label="Estimate line items" tabIndex={0}>
            <table className="diff_table">
              <thead><tr><th scope="col">Line item</th><th scope="col">Contractor</th><th scope="col">Insurance</th><th scope="col" className="diff_amount">Difference</th></tr></thead>
              <tbody>
                {rows.map((row) => {
                  const [label, color] = categories[row.category];
                  return (
                    <tr className="diff_row" key={row.id} onClick={(event) => {
                      event.currentTarget.querySelector("button").focus({ preventScroll: true });
                      setSelected(row);
                    }}>
                      <th scope="row">
                        <div className="diff_row_label">
                          <button type="button" aria-haspopup="dialog">{rowTitle(row)}</button>
                          <span className={`g_text_pill diff_tag ${color}`}>{label}</span>
                        </div>
                        <p className="c-text-4 compare_muted">{[row.room, ...row.discrepancy_types.map(typeLabel)].filter(Boolean).join(" · ")}</p>
                      </th>
                      {[row.contractor, row.adjuster].map((item, index) => (
                        <td key={index}><strong>{money(item?.effective_total)}</strong><div className="c-text-4 compare_muted">{item?.quantity != null ? `${item.quantity} ${item.unit || ""}` : "—"}</div></td>
                      ))}
                      <td className="diff_amount">{money(row.gap, true)}</td>
                    </tr>
                  );
                })}
                {!rows.length && <tr><td colSpan={4}>No line items match this filter.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <ReadingChecks documents={comparison.documents} />
      {!comparison.is_sample && <AIConsiderations comparison={comparison} />}
      {selected && (
        <EntryDialog title={rowTitle(selected)} tag={categories[selected.category][0]} color={categories[selected.category][1]} onClose={() => setSelected(null)}>
          <div className="inspector_grid">
            <OriginalEntry label="Contractor estimate" item={selected.contractor} />
            <OriginalEntry label="Insurance estimate" item={selected.adjuster} isCarrier />
          </div>
          {(selected.reasoning.length > 0 || selected.candidates.length > 0) && <div className="compare_ai_result">
            <h3 className="c-title-5">Why this was flagged</h3>
            <ul className="compare_detail_list c-text-4">
              {selected.reasoning.map((reason, index) => <li key={index}>{reason}</li>)}
              {selected.candidates.map(({ item, units_compatible }) =>
                <li key={item.id}>Possible match on page {item.page}: {item.description} ({units_compatible ? "compatible units" : "different units"})</li>
              )}
            </ul>
          </div>}
        </EntryDialog>
      )}
    </>
  );
}
