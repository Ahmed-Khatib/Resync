"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import FlowNav from "../landing/flow-nav";

const claimTypes = ["Water loss claim", "Fire & smoke claim", "Roof & storm claim", "Mold remediation"];
const samples = {
  contractor: { name: "contractor-estimate.pdf", summary: "42 line items · Text-based PDF · Total $21,530" },
  carrier: { name: "carrier-estimate-rev1.pdf", summary: "36 line items · Text-based PDF · Total $18,460" },
};
const previews = { compare: "compare-preview", supplement: "supplement-preview", report: "report-preview" };

function EstimateDropzone({ label, color, estimate, onChange }) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  function selectFile(files) {
    if (!files.length) return;
    const [file] = files;
    if (files.length !== 1 || !/\.pdf$/i.test(file.name) || file.size === 0) {
      setError("Choose one non-empty PDF.");
      return;
    }
    setError("");
    onChange({ name: file.name, file, summary: `PDF selected · ${Math.max(1, Math.round(file.size / 1024))} KB` });
  }

  return (
    <section
      aria-label={label}
      className={`dropzone_card${estimate ? " is-loaded" : ""}${dragging ? " is-dragover" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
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
      <div className="dropzone_header">
        <span className="c-text-4 dropzone_label">{label}</span>
        <span className={`g_text_pill${estimate ? " " + color : ""}`}>
          {estimate ? (estimate.file ? "Ready" : "Sample") : "Required"}
        </span>
      </div>
      <div aria-live="polite">
        <div className="c-title-5 dropzone_filename">{estimate?.name ?? "Drop a PDF here"}</div>
        <div className="c-text-4 dropzone_meta">{estimate?.summary ?? "Supports text-based estimate PDFs"}</div>
      </div>
      <div className="dropzone_actions">
        <label className="small_outline_btn">
          {estimate ? "Replace file" : "Choose PDF"}
          <input
            className="sr-only"
            type="file"
            accept=".pdf,application/pdf"
            aria-label={`${estimate ? "Replace" : "Choose"} PDF for ${label.toLowerCase()}`}
            onChange={(event) => {
              selectFile(event.currentTarget.files);
              event.currentTarget.value = "";
            }}
          />
        </label>
        {estimate && (
          <button type="button" className="c-text-4 upload_text_button" aria-label={`Clear ${label.toLowerCase()}`} onClick={() => {
            setError("");
            onChange(null);
          }}>
            Clear
          </button>
        )}
      </div>
      {error && <p className="c-text-4 upload_error" role="alert">{error}</p>}
    </section>
  );
}

export default function UploadWorkspace() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [claimType, setClaimType] = useState(claimTypes[0]);
  const [estimates, setEstimates] = useState(samples);
  const [dropzoneVersion, setDropzoneVersion] = useState(0);
  const [notice, setNotice] = useState("");

  function reset(nextEstimates, message = "") {
    setClaimType(claimTypes[0]);
    setEstimates(nextEstimates);
    setDropzoneVersion((version) => version + 1);
    setNotice(message);
  }

  function updateEstimate(key, estimate) {
    setEstimates((previous) => ({ ...previous, [key]: estimate }));
    setNotice("");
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
    if (button.id === "topRightCta") reset({});
    else if (button.id === "navPricingBtn") router.push("/home#pricingSection");
    else if (screen === "landing") router.push("/home");
    else if (previews[screen]) router.push(`/home#${previews[screen]}`);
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
            <li className="step_chip">3. Review &amp; Supplement</li>
            <li className="step_chip">4. Download Report</li>
          </ol>
          <span className="g_text_pill cc-pink">First claim free</span>
        </div>

        <div className="upload_surface">
          <div className="claim_type_row" role="group" aria-label="Claim type">
            {claimTypes.map((type) => (
              <button
                key={type}
                type="button"
                className={`claim_type_btn${claimType === type ? " is-selected" : ""}`}
                aria-pressed={claimType === type}
                onClick={() => setClaimType(type)}
              >
                {type}
              </button>
            ))}
          </div>

          <h1 className="c-title-2">Every line item. Every dollar.</h1>
          <p className="c-text-2 upload_intro">
            Upload both text-based PDF estimates below. Resync lines up repair items, quantities, labor, and materials — and marks exactly what is missing.
          </p>

          <div className="upload_grid" key={dropzoneVersion}>
            <EstimateDropzone label="Your estimate" color="cc-blue" estimate={estimates.contractor} onChange={(estimate) => updateEstimate("contractor", estimate)} />
            <EstimateDropzone label="Insurance estimate" color="cc-purple" estimate={estimates.carrier} onChange={(estimate) => updateEstimate("carrier", estimate)} />
          </div>

          <div className="upload_footer_bar">
            <div className="upload_primary_actions">
              <button type="button" className="g_btn_wrap cc-orange" onClick={() => setNotice(
                estimates.contractor && estimates.carrier
                  ? "Both estimates are selected. Comparison is coming in a later update."
                  : "Select both estimate PDFs or load the sample estimates."
              )}>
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
            <button type="button" className="c-text-3 upload_text_button" onClick={() => reset(samples, "Sample water-loss estimates loaded.")}>
              Reset to sample water-loss PDFs
            </button>
          </div>
          <div className="c-text-4 upload_notice" role="status">{notice}</div>
        </div>
      </main>
    </div>
  );
}
