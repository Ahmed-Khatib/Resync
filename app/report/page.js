import Link from "next/link";
import "../landing/landing.css";
import "../upload/upload.css";
import "./report.css";
import WorkspaceShell from "../landing/workspace-shell";
import { workflowPath } from "../resync-api";
import LiveReport from "./live-report";
import { carrierTotal, contractorTotal, estimateGap, formatMoney, reportClaim, reportIntro, reportItems, reportTitle, sourceFiles } from "./report-data";

export const metadata = { title: "Download report | Resync" };

export default async function ReportPage({ searchParams }) {
  const { id } = await searchParams;
  const comparisonId = typeof id === "string" ? id : null;
  return (
    <WorkspaceShell screen="report" comparisonId={comparisonId}>
      <main className="app_shell">
        <div className="step_topbar">
          <ol className="step_pills_strip" aria-label="Claim progress">
            <li className="step_chip"><Link href="/upload">1. Upload PDFs</Link></li>
            <li className="step_chip"><Link href={workflowPath("compare", comparisonId)}>2. Compare Estimates</Link></li>
            <li className="step_chip"><Link href={workflowPath("supplement", comparisonId)}>3. Supplement Draft</Link></li>
            <li className="step_chip is-current" aria-current="step">4. Download Report</li>
          </ol>
        </div>
        {comparisonId ? <LiveReport comparisonId={comparisonId} /> : <>
        <header className="report_header">
          <h1 className="c-title-2">Download report</h1>
          <a className="g_btn_wrap cc-orange report_download" href="/report/download" download>
            <span className="g_btn_bg" />
            <span className="g_btn_layout"><span className="c-title-5">Download sample PDF ↓</span></span>
          </a>
        </header>
        <article className="report_sheet" aria-labelledby="report-title">
          <header className="report_sheet_heading">
            <div>
              <div className="report_wordmark">resync.</div>
              <h2 className="c-title-3" id="report-title">{reportTitle}</h2>
            </div>
            <span className="g_text_pill cc-purple">Sample draft</span>
          </header>
          <p className="c-text-4 report_claim">{reportClaim}</p>
          <dl className="report_totals">
            <div><dt>Contractor estimate</dt><dd>{formatMoney(contractorTotal)}</dd></div>
            <div><dt>Insurance estimate</dt><dd>{formatMoney(carrierTotal)}</dd></div>
            <div className="report_total_gap"><dt>Estimate gap</dt><dd>{formatMoney(estimateGap)}</dd></div>
          </dl>
          <h3 className="c-title-4">What to review</h3>
          <p className="c-text-3 report_intro">{reportIntro}</p>
          <ol className="report_items">
            {reportItems.map((item) => (
              <li key={item.id}>
                <div className="report_item_header">
                  <h4 className="c-title-5">{item.name}</h4>
                  <strong className="report_amount">+{formatMoney(item.difference)}</strong>
                </div>
                <p className="c-text-3">{item.reviewNote}</p>
                <p className="c-text-4 report_claim">
                  Contractor {formatMoney(item.contractor.total)} · Insurance {formatMoney(item.carrier.total)}
                </p>
              </li>
            ))}
          </ol>
          <footer className="c-text-4 report_sources">Source estimates: {sourceFiles.join(" · ")}</footer>
        </article>
        </>}
        <Link className="report_back c-text-3" href={workflowPath("compare", comparisonId)}>← Back to comparison</Link>
      </main>
    </WorkspaceShell>
  );
}
