import Link from "next/link";

const scopes = [
  { name: "Water Mitigation", stat: "Avg. $3,070 gap", desc: "Catches missing baseboards, flood-cut drywall & drying days." },
  { name: "Xactimate PDFs", stat: "Text PDF ready", desc: "Auto-parses room subtotals, unit rates & O&P lines." },
  { name: "Symbility PDFs", stat: "Text PDF ready", desc: "Normalizes differing carrier descriptions side-by-side." },
  { name: "Fire & Smoke", stat: "Avg. $6,420 gap", desc: "Flags omitted odor sealing, thermal fogging & pack-out." },
  { name: "Roof & Storm", stat: "Avg. $4,180 gap", desc: "Surfaces missing starter course, drip edge & steep charges." },
  { name: "Mold Remediation", stat: "Avg. $2,890 gap", desc: "Verifies containment barriers, HEPA vacuuming & air scrubbers." },
  { name: "Flooring & Trim", stat: "Qty diff engine", desc: "Catches square-footage cuts and continuous-run waste." },
  { name: "Cabinetry", stat: "R&R vs D&R", desc: "Flags when carriers downgrade replacement to Detach & Reset." }
];

function TradesList() {
  return (
    <div className="trades_list" id="tradesList">
      {scopes.map(({ name, stat, desc }, index) => (
        <div className="trade_item" key={name}>
          <span className="c-title-1 cc-light" data-underline-link="">{name}</span>
          <div className="trade_hover_badge">
            <div className="c-text-4" style={{ fontWeight: 700, color: "var(--orange)" }}>{stat}</div>
            <div className="c-text-4" style={{ marginTop: "0.25rem" }}>{desc}</div>
          </div>
          {index < scopes.length - 1 && <span className="c-title-1 cc-light">,</span>}
        </div>
      ))}
    </div>
  );
}

export default function LandingContent() {
  return (
    <>
      {/* ========================================================================
           SCREEN 0: LANDING PAGE
           ======================================================================== */}
      <div className="screen_view is-active" id="screen-landing">
        <main>
          {/* Hero Statement */}
          <section className="landing_hero">
            <div className="container">
              <div className="container-medium">
                <div className="container-small">
                  <h1 className="c-title-1 cc-light hero_title">
                    <span>Resync is the space for</span>
                    <span className="g_text_pill cc-pink hero_audience">@Restoration Contractor</span>
                  </h1>
                  <p className="c-text-1 hero_summary">
                    Compare both estimate PDFs, spot missing work and price gaps, and download a supplement report.
                  </p>

                  <div className="hero_cta_row">
                    <Link href="/upload" className="g_btn_wrap cc-orange">
                      <span className="g_btn_bg"></span>
                      <span className="g_btn_layout">
                        <span className="c-title-5">Upload estimates</span>
                        <span className="g_btn_icon_wrap">
                          <svg viewBox="0 0 22 17" fill="none" className="g_btn_icon_svg g_svg"><path d="M12.276 16.92C12.468 16.104 12.72 15.276 13.032 14.436C13.344 13.596 13.74 12.828 14.22 12.132C14.724 11.412 15.312 10.848 15.984 10.44V10.296L0 10.764V6.12L15.984 6.588V6.444C15.288 5.916 14.676 5.316 14.148 4.644C13.62 3.948 13.188 3.204 12.852 2.412C12.54 1.596 12.276 0.792001 12.06 0H17.316C17.484 1.032 17.736 2.016 18.072 2.952C18.432 3.888 18.888 4.716 19.44 5.436C19.992 6.156 20.64 6.708 21.384 7.092V9.792C20.28 10.368 19.392 11.292 18.72 12.564C18.048 13.836 17.58 15.288 17.316 16.92H12.276Z" fill="currentColor"/></svg>
                        </span>
                      </span>
                    </Link>

                    <div className="hero_nudge">
                      <span className="hero_nudge_dot"></span>
                      <span>First claim free · No card, no subscription</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Sticky Stacking Cards Section ("How we close the gap") */}
          <section className="cards-stack_section" id="how-it-works">
            <div className="container">
              <div className="container-medium">
                <div className="cards-stack_layout">
                  {/* Sticky Left Column */}
                  <div className="cards-stack_left_wrap">
                    <div className="cards-stack_left_title c-title-3">How Resync closes the gap</div>
                    <p className="sync_delta_text">+$3,070 uncovered</p>
                    <dl className="sync_estimates">
                      <div className="sync_estimate">
                        <dt>Contractor estimate</dt>
                        <dd className="sync_estimate_lines" aria-hidden="true">
                          <span /><span /><span /><span />
                        </dd>
                        <dd className="sync_estimate_total">$21,530</dd>
                      </div>
                      <div className="sync_estimate cc-insurance">
                        <dt>Insurance estimate</dt>
                        <dd className="sync_estimate_lines" aria-hidden="true">
                          <span /><span /><span /><span />
                        </dd>
                        <dd className="sync_estimate_total">$18,460</dd>
                      </div>
                    </dl>
                  </div>

                  {/* Right Stacking Cards (4 Steps of MVP) */}
                  <div className="cards-stack">
                    <div className="cards-stack__list">
                      {/* Step 1: Blue */}
                      <div className="cards-stack__item" data-stack-card="" id="upload-preview" style={{ top: "108px", zIndex: 1 }}>
                        <div className="cards-stack-card card-blue">
                          <span className="g_text_pill cc-black">01 / Upload</span>
                          <h3 className="c-title-3">Drop both PDFs</h3>
                          <p>Upload your contractor repair estimate alongside the insurance carrier’s PDF. No re-typing line items, no messy spreadsheets, and no formatting headaches.</p>
                          <div className="cards-stack_btn_wrap">
                          </div>
                        </div>
                      </div>

                      {/* Step 2: Orange */}
                      <div className="cards-stack__item" data-stack-card="" id="compare-preview" style={{ top: "126px", zIndex: 2 }}>
                        <div className="cards-stack-card card-orange">
                          <span className="g_text_pill cc-white">02 / Compare</span>
                          <h3 className="c-title-3">Line-by-line diff</h3>
                          <p>Resync compares repair items, square footage quantities, labor rates, and material costs side by side — surfacing every missing item and pricing discrepancy instantly.</p>
                          <div className="cards-stack_btn_wrap">
                          </div>
                        </div>
                      </div>

                      {/* Step 3: Pink */}
                      <div className="cards-stack__item" data-stack-card="" id="supplement-preview" style={{ top: "144px", zIndex: 3 }}>
                        <div className="cards-stack-card card-pink">
                          <span className="g_text_pill cc-black">03 / Supplement</span>
                          <h3 className="c-title-3">Review &amp; justify</h3>
                          <p>Fill in only the blanks that matter. Add field measurements and code notes to each flagged line item — and if the carrier sends Revision 2, only the changes show.</p>
                          <div className="cards-stack_btn_wrap">
                          </div>
                        </div>
                      </div>

                      {/* Step 4: Ocker */}
                      <div className="cards-stack__item" data-stack-card="" id="report-preview" style={{ top: "162px", zIndex: 4 }}>
                        <div className="cards-stack-card card-ocker">
                          <span className="g_text_pill cc-black">04 / Export</span>
                          <h3 className="c-title-3">Download PDF report</h3>
                          <p>Export a clean, adjuster-ready PDF comparison report with every dollar difference documented — ready to attach to your insurance supplement request.</p>
                          <div className="cards-stack_btn_wrap">
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Light Contrast Section ("What we can do for you") */}
          <section className="big-link_section">
            <div className="container">
              <div className="container-medium">
                <div className="container-small" data-reveal="">
                  <div className="g_section-header_wrap">
                    <div className="g_section-header_title_wrap">
                      <div className="g_section-header_icon_wrap">
                        <svg viewBox="0 0 32 32" fill="none" className="g_svg"><path d="M19.606 25.596C19.8207 24.676 20.1427 23.6793 20.572 22.606C21.0013 21.502 21.584 20.4747 22.32 19.524C23.056 18.5427 23.93 17.776 24.942 17.224V17.04L3 17.362V14.188L24.942 14.556V14.372C23.8687 13.6667 22.964 12.854 22.228 11.934C21.5227 10.9833 20.9553 9.98667 20.526 8.944C20.0967 7.90133 19.7747 6.92 19.56 6H23.056C23.24 7.13467 23.5467 8.23867 23.976 9.312C24.4053 10.3547 24.9573 11.336 25.632 12.256C26.3373 13.176 27.1807 14.004 28.162 14.74V16.856C26.7513 17.96 25.6167 19.2173 24.758 20.628C23.8993 22.008 23.332 23.664 23.056 25.596H19.606Z" fill="currentColor"/></svg>
                      </div>
                      <h2 className="c-title-4">Stop leaving money in carrier PDFs</h2>
                    </div>
                  </div>

                  <p className="c-title-2 cc-light"><strong>Every line item. Every dollar.</strong> Don’t spend 3 hours highlighting PDFs by hand — let Resync catch what adjusters cut.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Trades & Formats Section ("We partnered with" Elespacio Pattern) */}
          <section className="trades_section">
            <div className="container">
              <div className="container-medium">
                <div className="container-small" data-reveal="">
                  <div className="g_section-header_wrap">
                    <div className="g_section-header_title_wrap">
                      <div className="g_section-header_icon_wrap">
                        <svg viewBox="0 0 32 32" fill="none" className="g_svg"><path d="M19.606 25.596C19.8207 24.676 20.1427 23.6793 20.572 22.606C21.0013 21.502 21.584 20.4747 22.32 19.524C23.056 18.5427 23.93 17.776 24.942 17.224V17.04L3 17.362V14.188L24.942 14.556V14.372C23.8687 13.6667 22.964 12.854 22.228 11.934C21.5227 10.9833 20.9553 9.98667 20.526 8.944C20.0967 7.90133 19.7747 6.92 19.56 6H23.056C23.24 7.13467 23.5467 8.23867 23.976 9.312C24.4053 10.3547 24.9573 11.336 25.632 12.256C26.3373 13.176 27.1807 14.004 28.162 14.74V16.856C26.7513 17.96 25.6167 19.2173 24.758 20.628C23.8993 22.008 23.332 23.664 23.056 25.596H19.606Z" fill="currentColor"/></svg>
                      </div>
                      <h2 className="c-title-4">Built for restoration scopes</h2>
                    </div>
                  </div>
                  <TradesList />
                </div>
              </div>
            </div>
          </section>

          {/* Pricing Section (Exact Wireframe Tiers in Elespacio Aesthetic) */}
          <section className="pricing_section" id="pricingSection">
            <div className="container">
              <div className="container-medium">
                <div className="container-small" data-reveal="">
                  <div className="g_section-header_wrap">
                    <div className="g_section-header_title_wrap">
                      <div className="g_section-header_icon_wrap">
                        <svg viewBox="0 0 32 32" fill="none" className="g_svg"><path d="M19.606 25.596C19.8207 24.676 20.1427 23.6793 20.572 22.606C21.0013 21.502 21.584 20.4747 22.32 19.524C23.056 18.5427 23.93 17.776 24.942 17.224V17.04L3 17.362V14.188L24.942 14.556V14.372C23.8687 13.6667 22.964 12.854 22.228 11.934C21.5227 10.9833 20.9553 9.98667 20.526 8.944C20.0967 7.90133 19.7747 6.92 19.56 6H23.056C23.24 7.13467 23.5467 8.23867 23.976 9.312C24.4053 10.3547 24.9573 11.336 25.632 12.256C26.3373 13.176 27.1807 14.004 28.162 14.74V16.856C26.7513 17.96 25.6167 19.2173 24.758 20.628C23.8993 22.008 23.332 23.664 23.056 25.596H19.606Z" fill="currentColor"/></svg>
                      </div>
                      <h2 className="c-title-4">Simple pay-per-claim pricing</h2>
                    </div>
                  </div>

                  {/* 3 Pricing Tiers from Wireframe */}
                  <div className="pricing_grid">
                    <div className="pricing_card">
                      <div><span className="g_text_pill">Under $15k</span></div>
                      <div className="pricing_price">$69</div>
                      <p className="c-text-3" style={{ opacity: 0.72 }}>per claim, revisions included</p>
                    </div>

                    <div className="pricing_card cc-featured">
                      <div><span className="g_text_pill cc-black">$15k – $50k</span></div>
                      <div className="pricing_price">$129</div>
                      <p className="c-text-3" style={{ opacity: 0.85 }}>per claim, revisions included</p>
                    </div>

                    <div className="pricing_card">
                      <div><span className="g_text_pill">$50k and up</span></div>
                      <div className="pricing_price">$199</div>
                      <p className="c-text-3" style={{ opacity: 0.72 }}>per claim, revisions included</p>
                    </div>
                  </div>

                  {/* Behavioral Economics Zero-Friction Hook Banner */}
                  <div className="free_claim_banner">
                    <div>
                      <h3 className="c-title-3">Your first claim is free</h3>
                      <p className="c-text-2" style={{ marginTop: "0.45rem", opacity: 0.85 }}>No card, no subscription. Pay only when Resync finds money worth supplementing.</p>
                    </div>
                  </div>

                  {/* What Every Report Shows (from wireframe) */}
                  <div className="report_preview_strip">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                      <span className="c-title-5">What every report shows</span>
                      <span className="c-text-4" style={{ opacity: 0.55, textTransform: "uppercase", letterSpacing: "0.06em" }}>Amount</span>
                    </div>
                    <div className="preview_line_row">
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                        <span className="c-text-2" style={{ fontWeight: 600 }}>Baseboard</span>
                        <span className="g_text_pill cc-orange">Missing</span>
                      </div>
                      <span className="c-title-5">$1,240</span>
                    </div>
                    <div className="preview_line_row">
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                        <span className="c-text-2" style={{ fontWeight: 600 }}>Flooring removal</span>
                        <span className="g_text_pill cc-blue">Qty differs</span>
                      </div>
                      <span className="c-title-5">$980</span>
                    </div>
                    <div className="preview_line_row">
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                        <span className="c-text-2" style={{ fontWeight: 600 }}>Cabinet set, lower run</span>
                        <span className="g_text_pill cc-purple">Described differently</span>
                      </div>
                      <span className="c-title-5">$640</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>

        <footer className="footer_wrap" id="landingFooter">
          <p className="footer_wordmark">resync.</p>
        </footer>
      </div>
    </>
  );
}
