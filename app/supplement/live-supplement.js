"use client";

import Link from "next/link";
import { useState } from "react";
import { categories, money, rowTitle, toCents, typeLabel } from "../comparison-values";
import { downloadSupplement, generateSupplement, workflowPath } from "../resync-api";
import { useComparison } from "../use-comparison";

const claimFields = [
  ["carrier", "Insurance carrier"],
  ["claim_number", "Claim number"],
  ["insured_name", "Insured name"],
  ["property_address", "Property address"],
  ["date_of_loss", "Date of loss"],
  ["contractor_company", "Contractor company"],
  ["contractor_contact", "Contractor contact"],
];

function initialSelection(row) {
  return { selected: false, note: "", reviewed: false, amount: row.category === "contractor_higher" ? row.gap ?? "" : "" };
}

function DraftForm({ comparison }) {
  const [selections, setSelections] = useState({});
  const [claimInfo, setClaimInfo] = useState({});
  const [draft, setDraft] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const rows = comparison.rows.filter((row) => row.contractor && ["contractor_higher", "needs_review"].includes(row.category));
  const selected = rows.filter((row) => selections[row.id]?.selected);
  const readyCount = selected.filter((row) => {
    const entry = selections[row.id];
    return (toCents(entry.amount) ?? 0) > 0 && (row.category !== "needs_review" || entry.reviewed);
  }).length;

  function clearDraft() {
    setDraft(null);
    setText("");
    setError("");
    setStatus("");
  }

  function update(row, patch) {
    setSelections((previous) => ({
      ...previous,
      [row.id]: { ...(previous[row.id] ?? initialSelection(row)), ...patch },
    }));
    clearDraft();
  }

  function selectConfirmed() {
    setSelections((previous) => {
      const next = { ...previous };
      for (const row of rows) {
        if (row.category === "contractor_higher") next[row.id] = { ...(next[row.id] ?? initialSelection(row)), selected: true };
      }
      return next;
    });
    clearDraft();
  }

  function payload() {
    return {
      selections: selected.map((row) => {
        const { amount, note, reviewed } = selections[row.id];
        return { row_id: row.id, requested_amount: amount, note, reviewed };
      }),
      claim_info: claimInfo,
    };
  }

  async function run(label, action) {
    setBusy(label);
    setError("");
    setStatus("");
    try {
      await action();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy("");
    }
  }

  function generate(event) {
    event.preventDefault();
    if (!selected.length || readyCount !== selected.length) {
      setError("Choose at least one item, enter positive amounts, and confirm any uncertain matches.");
      return;
    }
    run("Generating draft…", async () => {
      const result = await generateSupplement(comparison.comparison_id, payload());
      setDraft(result);
      setText(result.text);
      setStatus("Draft ready to review.");
    });
  }

  function download(format) {
    run("Preparing download…", async () => {
      const data = { ...payload(), text };
      // Revalidate edited text so the user can see any disagreement with the itemized total.
      const validated = await generateSupplement(comparison.comparison_id, data);
      setDraft(validated);
      setText(validated.text);
      await downloadSupplement(comparison.comparison_id, format, { ...data, text: validated.text });
      setStatus("Draft downloaded.");
    });
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Draft copied.");
    } catch {
      setStatus("Clipboard unavailable. Select and copy the draft text directly.");
    }
  }

  return (
    <div className="supplement_grid">
      <article className="supplement_main_card">
        <span className="g_text_pill cc-purple">{comparison.is_sample ? "Sample draft" : "Contractor review"}</span>
        <h1 className="c-title-2">Supplement request draft</h1>
        <p className="c-text-3 supplement_intro">Choose the items you want the insurer to review. Add an amount and supporting notes before generating the draft.</p>
        <form onSubmit={generate}>
          <fieldset className="supplement_fields" disabled={Boolean(busy)}>
            {rows.length > 0 && <button type="button" className="supplement_revision_button" onClick={selectConfirmed}>Select all confirmed differences</button>}
            <ol className="supplement_items">
              {rows.map((row) => {
                const entry = selections[row.id] ?? initialSelection(row);
                const aiNotes = comparison.ai_review?.notes.filter((note) => note.row_id === row.id) ?? [];
                return (
                  <li key={row.id} className="supplement_item">
                    <div className="supplement_item_heading">
                      <label className="supplement_check">
                        <input type="checkbox" checked={entry.selected} onChange={(event) => update(row, { selected: event.target.checked })} />
                        <span className="c-title-5">{rowTitle(row)}</span>
                      </label>
                      <strong>{money(row.gap, true)}</strong>
                    </div>
                    <p className="c-text-4 supplement_intro">{categories[row.category][0]} · {row.discrepancy_types.map(typeLabel).join(" · ")}</p>
                    {entry.selected && (
                      <div className="supplement_row_fields">
                        {row.category === "needs_review" && <>
                          <details className="supplement_original c-text-4">
                            <summary>Review original entries</summary>
                            <p><strong>Contractor, page {row.contractor.page}:</strong> {row.contractor.raw_text}</p>
                            {row.adjuster && <p><strong>Insurance, page {row.adjuster.page}:</strong> {row.adjuster.raw_text}</p>}
                            {row.candidates.map(({ item }) => (
                              <p key={item.id}><strong>Possible insurance match, page {item.page}:</strong> {item.raw_text}</p>
                            ))}
                            {row.reasoning.map((reason, index) => <p key={index}>{reason}</p>)}
                          </details>
                          <label className="supplement_check c-text-4">
                            <input type="checkbox" checked={entry.reviewed} onChange={(event) => update(row, { reviewed: event.target.checked })} />
                            I reviewed the original entries and confirmed this item.
                          </label>
                        </>}
                        <label className="c-text-4">Requested amount for {rowTitle(row)}
                          <input className="supplement_input" inputMode="decimal" value={entry.amount} onChange={(event) => update(row, { amount: event.target.value })} />
                        </label>
                        <label className="c-text-4">Justification for {rowTitle(row)}
                          <textarea className="supplement_input" rows={2} maxLength={2000} value={entry.note} onChange={(event) => update(row, { note: event.target.value })} />
                        </label>
                        {aiNotes.map((note, index) => <p className="c-text-4 supplement_intro" key={index}>AI suggestion to verify: {note.text} Verify with {note.verify_with}.</p>)}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            {rows.length ? <>
              <details className="supplement_claim_fields">
                <summary>Optional claim details</summary>
                <div className="supplement_claim_grid">
                  {claimFields.map(([key, label]) => <label className="c-text-4" key={key}>{label}
                    <input className="supplement_input" maxLength={300} value={claimInfo[key] ?? ""} onChange={(event) => {
                      setClaimInfo({ ...claimInfo, [key]: event.target.value });
                      clearDraft();
                    }} />
                  </label>)}
                </div>
              </details>
              <button type="submit" className="g_btn_wrap cc-orange">
                <span className="g_btn_bg" />
                <span className="g_btn_layout"><span className="c-title-5">Generate draft</span></span>
              </button>
            </> : <p className="c-text-3">No eligible discrepancies were found for this draft.</p>}
          </fieldset>
        </form>
        {draft && (
          <section className="supplement_generated" aria-labelledby="draft-heading">
            <h2 className="c-title-4" id="draft-heading">Editable draft</h2>
            <p className="c-text-3">Requested total: <strong>{money(draft.total)}</strong></p>
            <textarea className="supplement_input" aria-label="Editable draft text" rows={14} maxLength={100000} disabled={Boolean(busy)} value={text} onChange={(event) => setText(event.target.value)} />
            {draft.warnings.map((warning, index) => <p className="c-text-4 supplement_intro" key={index}>{warning}</p>)}
            <div className="supplement_actions">
              <button type="button" className="supplement_revision_button" disabled={Boolean(busy)} onClick={copyText}>Copy text</button>
              <button type="button" className="supplement_revision_button" disabled={Boolean(busy)} onClick={() => download("pdf")}>Download draft PDF</button>
              <button type="button" className="supplement_revision_button" disabled={Boolean(busy)} onClick={() => download("txt")}>Download TXT</button>
            </div>
          </section>
        )}
        <p className="c-text-4 supplement_status" role="status">{busy || status}</p>
        {error && <p className="c-text-4 supplement_error" role="alert">{error}</p>}
      </article>
      <aside className="supplement_progress" aria-label="Draft progress">
        <h2 className="c-title-3">{readyCount} of {selected.length} ready</h2>
        <p className="c-text-3">Only selected items with a valid amount and any required review can go into the draft.</p>
        <Link className="c-text-3 supplement_link" href={workflowPath("compare", comparison.comparison_id)}>← Back to comparison</Link>
        <Link className="c-text-3 supplement_link" href={workflowPath("report", comparison.comparison_id)}>View comparison report →</Link>
      </aside>
    </div>
  );
}

export default function LiveSupplement({ comparisonId }) {
  const { comparison, error } = useComparison(comparisonId);
  if (!comparison) return <p className="supplement_main_card c-text-3" role={error ? "alert" : "status"}>{error || "Loading supplement items…"}</p>;
  return <DraftForm comparison={comparison} />;
}
