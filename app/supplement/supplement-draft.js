"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatMoney, reportItems } from "../report/report-data";
import { assessSupplement } from "./assessment";
import ApprovalMeter from "./approval-meter";

const storageKey = "resync.sample-supplement-notes";
const notePrompts = {
  baseboard: ["The contractor lists 185 LF of baseboard. The insurer’s estimate omits it.", "Add why it’s required"],
  flooring: ["The contractor lists 420 SF of flooring removal. The insurer lists 310 SF.", "Add measurement note"],
  cabinets: ["The contractor priced replacement. The insurer priced detach and reset.", "Explain why replacement is needed"],
  drywall: ["Both estimates list 210 SF. Unit prices are $4.10 and $3.10 per SF.", "Add unit price support"],
};
const resolvedInRevisionTwo = new Set(["baseboard", "drywall"]);

function readNotes() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    return Object.fromEntries(reportItems.flatMap(({ id }) => typeof saved?.[id] === "string" ? [[id, saved[id]]] : []));
  } catch {
    return {};
  }
}

export default function SupplementDraft() {
  const [notes, setNotes] = useState({});
  const [revision, setRevision] = useState(1);
  const [status, setStatus] = useState("");
  const [copyFallback, setCopyFallback] = useState("");

  useEffect(() => {
    setNotes(readNotes());
  }, []);

  const items = reportItems.filter((item) => revision === 1 || !resolvedInRevisionTwo.has(item.id));
  const completed = items.filter((item) => Boolean(notes[item.id]?.trim())).length;
  const remaining = items.length - completed;
  const total = items.reduce((sum, item) => sum + item.difference, 0);
  const outlook = assessSupplement(items.map((item) => ({
    row: { id: item.id, contractor: { description: item.name }, gap: item.difference, category: item.id === "cabinets" ? "needs_review" : "contractor_higher" },
    cents: Math.round(item.difference * 100), note: notes[item.id],
  })), { is_sample: true });

  function updateNote(id, value) {
    const next = { ...notes, [id]: value };
    setNotes(next);
    setStatus("");
    setCopyFallback("");
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Editing still works if browser storage is unavailable.
    }
  }

  async function copyDraft() {
    const draft = [
      `Supplement request draft | Sample water loss claim | Revision ${revision}`,
      `Estimate difference under review: ${formatMoney(total)}`,
      ...items.map((item, index) => [
        `${index + 1}. ${item.name} (+${formatMoney(item.difference)})`,
        notePrompts[item.id][0],
        `Justification: ${notes[item.id]?.trim() || "[Add justification]"}`,
      ].join("\n")),
    ].join("\n\n");
    try {
      await navigator.clipboard.writeText(draft);
      setCopyFallback("");
      setStatus(remaining ? "Draft copied with placeholders for empty notes." : "Draft copied.");
    } catch {
      setCopyFallback(draft);
      setStatus("Clipboard unavailable. Select and copy the draft below.");
    }
  }

  return (
    <div className="supplement_grid">
      <article className="supplement_main_card">
        <span className="g_text_pill cc-purple">Sample · Revision {revision}</span>
        <h1 className="c-title-2">Supplement request draft</h1>
        <ApprovalMeter outlook={outlook} isSample />
        <p className="c-text-3 supplement_intro">Add a short justification for each difference before sharing the draft.</p>
        <ol className="supplement_items">
          {items.map((item, index) => {
            const [summary, prompt] = notePrompts[item.id];
            const note = notes[item.id] ?? "";
            return (
              <li className="supplement_item" key={item.id}>
                <div className="supplement_item_heading">
                  <h2 className="c-title-5">{index + 1}. {item.name}</h2>
                  <strong>+{formatMoney(item.difference)}</strong>
                </div>
                <p className="c-text-3">{summary}</p>
                <details className="supplement_note">
                  <summary>{note.trim() ? "Edit note" : prompt}</summary>
                  <label className="sr-only" htmlFor={`note-${item.id}`}>Justification for {item.name}</label>
                  <textarea
                    id={`note-${item.id}`}
                    value={note}
                    onChange={(event) => updateNote(item.id, event.target.value)}
                    placeholder={prompt}
                    rows={2}
                    maxLength={1000}
                  />
                </details>
              </li>
            );
          })}
        </ol>
        <div className="supplement_actions">
          <button type="button" className="g_btn_wrap cc-orange" onClick={copyDraft}>
            <span className="g_btn_bg" />
            <span className="g_btn_layout"><span className="c-title-5">Copy text</span></span>
          </button>
          <Link className="c-text-3 supplement_link" href="/report">View comparison report →</Link>
        </div>
        <p className="c-text-4 supplement_status" role="status">{status}</p>
        {copyFallback && <textarea className="supplement_copy_fallback" aria-label="Draft to copy" readOnly rows={8} value={copyFallback} onFocus={(event) => event.currentTarget.select()} />}
      </article>
      <aside className="supplement_progress" aria-label="Draft progress">
        <h2 className="c-title-3" aria-live="polite">
          {remaining ? `${remaining} blank${remaining === 1 ? "" : "s"} left` : "All notes added"}
        </h2>
        <p className="c-text-3">{completed} of {items.length} notes filled</p>
        <progress value={completed} max={items.length} aria-label="Justification notes completed" />
        <div className="supplement_revision">
          <p className="c-text-3">
            {revision === 1
              ? "See what the draft looks like after the insurer accepts two items."
              : "This sample revision includes baseboard and drywall, so only flooring and cabinets remain."}
          </p>
          <button type="button" className="c-text-3 supplement_revision_button" onClick={() => {
            setRevision(revision === 1 ? 2 : 1);
            setStatus("");
            setCopyFallback("");
          }}>
            {revision === 1 ? "View sample revision 2" : "Back to sample revision 1"}
          </button>
        </div>
      </aside>
    </div>
  );
}
