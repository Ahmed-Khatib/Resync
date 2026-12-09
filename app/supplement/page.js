import Link from "next/link";
import "../landing/landing.css";
import "../upload/upload.css";
import "./supplement.css";
import WorkspaceShell from "../landing/workspace-shell";
import SupplementDraft from "./supplement-draft";
import LiveSupplement from "./live-supplement";
import { workflowPath } from "../resync-api";

export const metadata = { title: "Supplement request draft | Resync" };

export default async function SupplementPage({ searchParams }) {
  const { id } = await searchParams;
  const comparisonId = typeof id === "string" ? id : null;
  return (
    <WorkspaceShell screen="supplement" comparisonId={comparisonId}>
      <main className="app_shell">
        <div className="step_topbar">
          <ol className="step_pills_strip" aria-label="Claim progress">
            <li className="step_chip"><Link href="/upload">1. Upload PDFs</Link></li>
            <li className="step_chip"><Link href={workflowPath("compare", comparisonId)}>2. Compare Estimates</Link></li>
            <li className="step_chip is-current" aria-current="step">3. Supplement Draft</li>
            <li className="step_chip"><Link href={workflowPath("report", comparisonId)}>4. Download Report</Link></li>
          </ol>
        </div>
        {comparisonId ? <LiveSupplement key={comparisonId} comparisonId={comparisonId} /> : <SupplementDraft />}
      </main>
    </WorkspaceShell>
  );
}
