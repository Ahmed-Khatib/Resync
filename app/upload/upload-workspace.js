"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import FlowNav from "../landing/flow-nav";
import { getHealth, getSampleEstimate, runComparison, workflowPath } from "../resync-api";

const maxFileBytes = 15 * 1024 * 1024;

function selectedFile(file) {
  return { name: file.name, file, summary: `PDF selected · ${Math.max(1, Math.round(file.size / 1024))} KB` };
}

function EstimateDropzone({ label, color, estimate, onChange, busy }) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  function selectFile(files) {
    if (busy || !files.length) return;
    const [file] = files;
    if (files.length !== 1 || !/\.pdf$/i.test(file.name) || file.size === 0) {
      setError("Choose one non-empty PDF.");
      return;
    }
    if (file.size > maxFileBytes) {
      setError("Choose a PDF under 15 MB.");
      return;
    }
    setError("");
    onChange(selectedFile(file));
  }

  return (
    <section
      aria-label={label}
      className={`dropzone${dragging ? " is-dragover" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        if (!busy) setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        selectFile(event.dataTransfer.files);
      }}
    >
      <svg className={`dropzone_icon ${color}`} viewBox="0 0 64 76" fill="none" aria-hidden="true">
        <path d="M12 2h26l24 24v38a10 10 0 0 1-10 10H12A10 10 0 0 1 2 64V12A10 10 0 0 1 12 2Z" fill="currentColor" />
        <path d="M38 2v17a7 7 0 0 0 7 7h17" fill="var(--off-white)" opacity=".55" />
        <path d="M16 40h31M16 49h24M16 58h28" stroke="var(--off-black)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <h2 className="c-title-5">{label}</h2>
      <div className="dropzone_actions">
        <label className="small_outline_btn">
          {estimate ? "Replace file" : "Choose file"}
          <input
            className="sr-only"
            type="file"
            disabled={busy}
            accept=".pdf,application/pdf"
            aria-label={`${estimate ? "Replace" : "Choose"} PDF for ${label.toLowerCase()}`}
            onChange={(event) => {
              selectFile(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
          />
        </label>
        {estimate && (
          <button type="button" disabled={busy} className="c-text-4 upload_text_button" aria-label={`Clear ${label.toLowerCase()}`} onClick={() => {
            setError("");
            onChange(null);
          }}>
            Clear
          </button>
        )}
      </div>
      <div className="c-text-4 dropzone_meta" aria-live="polite">
        {estimate ? (
          <>
            <span className="dropzone_filename" title={estimate.name}>{estimate.name}</span>
            <span>{estimate.isSample ? "Sample PDF" : estimate.summary}</span>
          </>
        ) : "or drop a PDF here"}
      </div>
      {error && <p className="c-text-4 upload_error" role="alert">{error}</p>}
    </section>
  );
}

export default function UploadWorkspace() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [estimates, setEstimates] = useState({});
  const [dropzoneVersion, setDropzoneVersion] = useState(0);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const [aiAvailable, setAIAvailable] = useState(false);
  const [mode, setMode] = useState("standard");
  const active = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    getHealth(controller.signal).then((health) => setAIAvailable(health.ai_available)).catch(() => {});
    return () => {
      controller.abort();
      active.current?.abort();
    };
  }, []);

  function reset() {
    active.current?.abort();
    active.current = null;
    setBusy("");
    setMode("standard");
    setEstimates({});
    setDropzoneVersion((version) => version + 1);
    setNotice("");
  }

  async function runTask(label, task) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(label);
    setNotice("");
    try {
      const result = await task(controller.signal);
      return controller.signal.aborted ? undefined : result;
    } catch (error) {
      if (!controller.signal.aborted) setNotice(error.message);
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy("");
      }
    }
  }

  async function loadSamples() {
    const files = await runTask("Loading sample PDFs…", (signal) => Promise.all([
      getSampleEstimate("contractor", signal), getSampleEstimate("adjuster", signal),
    ]));
    if (!files) return;
    setMode("standard");
    setEstimates({
      contractor: { ...selectedFile(files[0]), isSample: true },
      carrier: { ...selectedFile(files[1]), isSample: true },
    });
    setDropzoneVersion((version) => version + 1);
  }

  function updateEstimate(key, estimate) {
    setEstimates((previous) => ({ ...previous, [key]: estimate }));
    setNotice("");
  }

  async function compareEstimates() {
    const { contractor, carrier } = estimates;
    if (!contractor || !carrier) {
      setNotice("Select both estimate PDFs or load the sample estimates.");
      return;
    }
    if (Boolean(contractor.isSample) !== Boolean(carrier.isSample)) {
      setNotice("Choose two of your own PDFs or load both sample estimates.");
      return;
    }
    const result = await runTask("Comparing estimates…", (signal) => runComparison(contractor.file, carrier.file, mode, signal));
    if (result) router.push(workflowPath("compare", result.comparison_id));
  }

  function handleNavigation(event) {
    const button = event.target.closest("button");
    if (!button) return;
    const screen = button.dataset.goScreen || button.dataset.navScreen;
    if (button.id === "mobMenuBtn") {
      setMenuOpen((open) => !open);
      return;
    }
    setMenuOpen(false);
    if (button.id === "topRightCta") reset();
    else if (button.id === "navPricingBtn") router.push("/home#pricingSection");
    else if (screen === "landing") router.push("/home");
    else if (screen === "compare") compareEstimates();
    else if (screen === "report") router.push("/report");
    else if (screen === "supplement") router.push("/supplement");
  }

  return (
    <div className={`resync-landing resync-upload${menuOpen ? " is-menu-open" : ""}`}>
      <div onClick={handleNavigation}>
        <FlowNav screen="upload" menuOpen={menuOpen} />
      </div>
      <main className="app_shell">
        <div className="step_topbar">
          <ol className="step_pills_strip" aria-label="Claim progress">
            <li className="step_chip is-current" aria-current="step">1. Upload PDFs</li>
            <li className="step_chip">2. Compare Estimates</li>
            <li className="step_chip">3. Supplement Draft</li>
            <li className="step_chip">4. Download Report</li>
          </ol>
        </div>

        <h1 className="c-title-2">Every line item. Every dollar.</h1>
        <p className="c-text-2 upload_intro">
          Choose your estimate and the insurer’s estimate as text-based PDFs.
        </p>

        <div className="upload_grid" key={dropzoneVersion}>
          <EstimateDropzone label="Contractor" color="cc-blue" busy={Boolean(busy)} estimate={estimates.contractor} onChange={(estimate) => updateEstimate("contractor", estimate)} />
          <EstimateDropzone label="Insurance" color="cc-purple" busy={Boolean(busy)} estimate={estimates.carrier} onChange={(estimate) => updateEstimate("carrier", estimate)} />
        </div>
        {aiAvailable && (
          <div className="upload_reading">
            <label htmlFor="reading-mode">PDF reading</label>
            <select id="reading-mode" value={mode} disabled={Boolean(busy)} onChange={(event) => setMode(event.target.value)}>
              <option value="standard">Standard text PDFs</option>
              <option value="auto">Standard with AI fallback</option>
              <option value="ai">AI reading</option>
            </select>
            {mode !== "standard" && <p className="c-text-4">Files read with AI are sent to Google Gemini for extraction.</p>}
          </div>
        )}

        <div className="upload_footer_bar">
          <div className="upload_primary_actions">
            <button type="button" disabled={Boolean(busy)} className="g_btn_wrap cc-orange" onClick={compareEstimates}>
              <span className="g_btn_bg" />
              <span className="g_btn_layout">
                <span className="c-title-5">Compare estimates</span>
                <span className="g_btn_icon_wrap" aria-hidden="true">
                  <svg viewBox="0 0 22 17" fill="none" className="g_btn_icon_svg g_svg"><path d="M12.276 16.92C12.468 16.104 12.72 15.276 13.032 14.436C13.344 13.596 13.74 12.828 14.22 12.132C14.724 11.412 15.312 10.848 15.984 10.44V10.296L0 10.764V6.12L15.984 6.588V6.444C15.288 5.916 14.676 5.316 14.148 4.644C13.62 3.948 13.188 3.204 12.852 2.412C12.54 1.596 12.276 0.792001 12.06 0H17.316C17.484 1.032 17.736 2.016 18.072 2.952C18.432 3.888 18.888 4.716 19.44 5.436C19.992 6.156 20.64 6.708 21.384 7.092V9.792C20.28 10.368 19.392 11.292 18.72 12.564C18.048 13.836 17.58 15.288 17.316 16.92H12.276Z" fill="currentColor"/></svg>
                </span>
              </span>
            </button>
            <span className="c-text-4 upload_meta">First claim free · Revisions included</span>
          </div>
          <button type="button" disabled={Boolean(busy)} className="c-text-3 upload_text_button" onClick={loadSamples}>
            Load sample water-loss PDFs
          </button>
        </div>
        <div className="c-text-4 upload_notice" role="status">{busy || notice}</div>
      </main>
    </div>
  );
}
