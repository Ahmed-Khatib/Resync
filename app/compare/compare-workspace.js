"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import FlowNav from "../landing/flow-nav";
import { sampleItems } from "./sample-estimates";

const filters = [
  ["diff", "Differences only"],
  ["all", "All items"],
  ["missing", "Missing"],
  ["qty", "Qty differs"],
  ["price", "Unit price"],
];
const formatMoney = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
}).format;

const contractorTotal = sampleItems.reduce((total, item) => total + item.contractor.total, 0);
const carrierTotal = sampleItems.reduce((total, item) => total + item.carrier.total, 0);
const estimateGap = contractorTotal - carrierTotal;
const differenceCount = sampleItems.filter((item) => item.category !== "matched").length;

function EstimateSummary() {
  return (
    <section className="compare_summary_card" aria-label="Estimate totals">
      <div>
        <span className="g_text_pill cc-black">{differenceCount} differences</span>
        <p className="compare_big_num">{formatMoney(estimateGap)}</p>
        <p className="c-text-2">between your estimate and the insurer’s</p>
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

function EntryDialog({ item, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      className="inspector_panel inspector_dialog"
      ref={dialogRef}
      id="original-entries"
      aria-labelledby="inspector-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="inspector_dialog_content">
        <div className="inspector_header">
          <div>
            <p className="c-text-4 compare_muted">Original estimate entries</p>
            <h2 className="c-title-4" id="inspector-title">{item.name}</h2>
          </div>
          <form method="dialog">
            <button type="submit" className="inspector_close" aria-label="Close line item details">×</button>
          </form>
        </div>
        <span className={`g_text_pill inspector_tag ${item.tagClass}`}>{item.tag}</span>
        <div className="inspector_grid">
          <Entry label="Contractor estimate" estimate={item.contractor} />
          <Entry label="Insurance estimate" estimate={item.carrier} isCarrier />
        </div>
      </div>
    </dialog>
  );
}

function SampleComparison() {
  const [filter, setFilter] = useState("diff");
  const [selected, setSelected] = useState(null);
  const rows = sampleItems.filter((item) =>
    filter === "all" || (filter === "diff" ? item.category !== "matched" : item.category === filter)
  );

  return (
    <>
      <div className="compare_grid">
        <EstimateSummary />
        <section className="compare_table_card" aria-label="Line item comparison">
          <div className="filter_row">
            <div className="filter_pills" role="group" aria-label="Filter line items">
              {filters.map(([value, label]) => (
                <button type="button" key={value} className={`filter_btn${filter === value ? " is-active" : ""}`} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                  {label}
                </button>
              ))}
            </div>
            <p className="c-text-4 compare_muted">Select a line item to see both original entries.</p>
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
              </tbody>
            </table>
          </div>
        </section>
      </div>
      {selected && <EntryDialog item={selected} onClose={() => setSelected(null)} />}
    </>
  );
}

export default function CompareWorkspace({ isSample }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleNavigation(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "mobMenuBtn") {
      setMenuOpen((open) => !open);
      return;
    }
    setMenuOpen(false);
    const screen = button.dataset.goScreen || button.dataset.navScreen;
    if (button.id === "topRightCta" || screen === "upload") router.push("/upload");
    else if (button.id === "navPricingBtn") router.push("/home#pricingSection");
    else if (screen === "landing") router.push("/home");
    else if (screen === "supplement" || screen === "report") router.push(`/home#${screen}-preview`);
  }

  return (
    <div className={`resync-landing resync-compare${menuOpen ? " is-menu-open" : ""}`}>
      <div onClick={handleNavigation}><FlowNav screen="compare" menuOpen={menuOpen} /></div>
      <main className="app_shell">
        <div className="step_topbar">
          <ol className="step_pills_strip" aria-label="Claim progress">
            <li className="step_chip"><Link href="/upload">1. Upload PDFs</Link></li>
            <li className="step_chip is-current" aria-current="step">2. Compare Estimates</li>
            <li className="step_chip">3. Review &amp; Supplement</li>
            <li className="step_chip">4. Download Report</li>
          </ol>
        </div>
        <header className="compare_header">
          <h1 className="c-title-2">Compare estimates</h1>
          {isSample && <span className="g_text_pill cc-pink">Sample water loss claim · Rev 1</span>}
        </header>
        {isSample ? <SampleComparison /> : (
          <section className="inspector_panel">
            <h2 className="c-title-4">PDF comparison isn’t available yet</h2>
            <p className="c-text-2 compare_pending_copy">Your files haven’t been analyzed. View the sample to see how differences and original entries will appear.</p>
            <Link className="compare_text_link" href="/compare">View sample comparison</Link>
          </section>
        )}
        <div className="compare_footer">
          <Link className="g_btn_wrap cc-outline" href="/upload">
            <span className="g_btn_bg" />
            <span className="g_btn_layout"><span className="c-title-5">← Back to upload</span></span>
          </Link>
        </div>
      </main>
    </div>
  );
}
