"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FlowNav from "../landing/flow-nav";
import { sampleItems } from "./sample-estimates";
import { carrierTotal, contractorTotal, estimateGap, formatMoney, reportItems } from "../report/report-data";
import EntryDialog from "./entry-dialog";
import LiveComparison from "./live-comparison";
import { clearActiveComparison, workflowPath } from "../resync-api";
import { useComparison } from "../use-comparison";

const filters = [
  ["diff", "Differences only"],
  ["all", "All items"],
  ["missing", "Missing"],
  ["qty", "Qty differs"],
  ["price", "Unit price"],
];
const differenceCount = reportItems.length;

function EstimateSummary() {
  return (
    <section className="compare_summary_card" aria-label="Estimate totals">
      <div>
        <h2 className="c-title-5">Estimate summary</h2>
        <p className="compare_big_num">{formatMoney(estimateGap)}</p>
        <p className="c-text-4">Difference between estimate totals · {differenceCount} flagged</p>
      </div>
      <dl className="compare_totals_box">
        <div className="compare_total_line"><dt>Contractor</dt><dd>{formatMoney(contractorTotal)}</dd></div>
        <div className="compare_total_line"><dt>Insurance</dt><dd>{formatMoney(carrierTotal)}</dd></div>
        <div className="compare_total_line compare_gap_percent">
          <dt>Difference vs. insurer</dt><dd>+{(estimateGap / carrierTotal * 100).toFixed(1)}%</dd>
        </div>
      </dl>
    </section>
  );
}

function Entry({ label, estimate, isCarrier = false }) {
  return (
    <section className={`inspector_entry${isCarrier ? " cc-carrier" : ""}`}>
      <h3 className="c-text-4 inspector_entry_label">{label}</h3>
      <p className="c-text-2">{estimate.entry}</p>
      <p className="c-text-4 compare_muted">
        {estimate.quantity} · Labor {formatMoney(estimate.labor)} · Materials {formatMoney(estimate.materials)}
      </p>
    </section>
  );
}

function SampleComparison() {
  const [filter, setFilter] = useState("diff");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const terms = query.trim().toLowerCase().split(/\s+/);
  const rows = sampleItems.filter((item) => {
    const matchesFilter = filter === "all" || (filter === "diff" ? item.category !== "matched" : item.category === filter);
    const searchable = [item.name, item.detail, item.contractor.entry, item.carrier.entry].join(" ").toLowerCase();
    return matchesFilter && terms.every((term) => searchable.includes(term));
  });

  return (
    <>
      <div className="compare_grid">
        <EstimateSummary />
        <section className="compare_table_card" aria-label="Line item comparison">
          <div className="compare_table_toolbar">
            <label className="compare_search"><span className="sr-only">Search line items</span><input className="compare_field" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search line items" /></label>
            <label><span className="sr-only">Filter line items</span><select className="compare_field" value={filter} onChange={(event) => setFilter(event.target.value)}>
              {filters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <span className="c-text-4 compare_muted" role="status">{rows.length} of {sampleItems.length} items</span>
          </div>
          <div className="diff_table_wrap" role="region" aria-label="Estimate line items" tabIndex={0}>
            <table className="diff_table">
              <thead>
                <tr>
                  <th scope="col">Line item</th><th scope="col">Contractor</th>
                  <th scope="col">Insurance</th><th scope="col" className="diff_amount">Difference</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => {
                  const difference = item.contractor.total - item.carrier.total;
                  const active = selected?.id === item.id;
                  return (
                    <tr key={item.id} className={`diff_row${active ? " is-selected" : ""}`} onClick={(event) => {
                      event.currentTarget.querySelector("button").focus({ preventScroll: true });
                      setSelected(item);
                    }}>
                      <th scope="row">
                        <div className="diff_row_label">
                          <button type="button" aria-haspopup="dialog" aria-controls={active ? "original-entries" : undefined}>{item.name}</button>
                          <span className={`g_text_pill diff_tag ${item.tagClass}`}>{item.tag}</span>
                        </div>
                        <p className="c-text-4 compare_muted">{item.detail}</p>
                      </th>
                      {[item.contractor, item.carrier].map((estimate, index) => (
                        <td key={index}><strong>{formatMoney(estimate.total)}</strong><div className="c-text-4 compare_muted">{estimate.quantity}</div></td>
                      ))}
                      <td className={`diff_amount${difference ? " has-difference" : ""}`}>{difference > 0 ? "+" : ""}{formatMoney(difference)}</td>
                    </tr>
                  );
                })}
                {!rows.length && <tr><td colSpan={4}>No line items match this search.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      {selected && (
        <EntryDialog title={selected.name} tag={selected.tag} color={selected.tagClass} onClose={() => setSelected(null)}>
          <div className="inspector_grid">
            <Entry label="Contractor estimate" estimate={selected.contractor} />
            <Entry label="Insurance estimate" estimate={selected.carrier} isCarrier />
          </div>
        </EntryDialog>
      )}
    </>
  );
}

export default function CompareWorkspace({ isSample, comparisonId }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const { comparison, error } = useComparison(comparisonId);
  const canContinue = isSample || Boolean(comparison);
  const supplementPath = workflowPath("supplement", comparisonId);
  const reportPath = workflowPath("report", comparisonId);

  function handleNavigation(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "mobMenuBtn") {
      setMenuOpen((open) => !open);
      return;
    }
    setMenuOpen(false);
    const screen = button.dataset.goScreen || button.dataset.navScreen;
    if (button.id === "topRightCta") clearActiveComparison();
    if (button.id === "topRightCta" || screen === "upload") router.push("/upload");
    else if (button.id === "navPricingBtn") router.push("/home#pricingSection");
    else if (screen === "landing") router.push("/home");
    else if (screen === "report" && canContinue) router.push(reportPath);
    else if (screen === "supplement" && canContinue) router.push(supplementPath);
  }

  return (
    <div className={`resync-landing resync-compare${menuOpen ? " is-menu-open" : ""}`}>
      <div onClick={handleNavigation}><FlowNav screen="compare" menuOpen={menuOpen} /></div>
      <main className="app_shell">
        <div className="step_topbar">
          <ol className="step_pills_strip" aria-label="Claim progress">
            <li className="step_chip"><Link href="/upload">1. Upload PDFs</Link></li>
            <li className="step_chip is-current" aria-current="step">2. Compare Estimates</li>
            <li className="step_chip">{canContinue ? <Link href={supplementPath}>3. Supplement Draft</Link> : "3. Supplement Draft"}</li>
            <li className="step_chip">{canContinue ? <Link href={reportPath}>4. Download Report</Link> : "4. Download Report"}</li>
          </ol>
        </div>
        <header className="compare_header">
          <h1 className="c-title-2">Compare estimates</h1>
          {(isSample || comparison?.is_sample) && <span className="g_text_pill cc-pink">Sample water loss claim · Rev 1</span>}
        </header>
        {comparison ? <LiveComparison key={comparisonId} comparison={comparison} /> : isSample ? <SampleComparison /> : (
          <section className="inspector_panel">
            <p className="c-text-2" role={error ? "alert" : "status"}>{error || (comparisonId ? "Loading comparison…" : "Upload two estimates to begin a comparison.")}</p>
          </section>
        )}
        <div className="compare_footer">
          <Link className="g_btn_wrap cc-outline" href="/upload">
            <span className="g_btn_bg" />
            <span className="g_btn_layout"><span className="c-title-5">← Back to upload</span></span>
          </Link>
          {canContinue && (
            <div className="compare_next_actions">
              <Link className="compare_text_link" href={reportPath}>Review report draft</Link>
              <Link className="g_btn_wrap cc-orange" href={supplementPath}>
                <span className="g_btn_bg" />
                <span className="g_btn_layout"><span className="c-title-5">Draft supplement request →</span></span>
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
