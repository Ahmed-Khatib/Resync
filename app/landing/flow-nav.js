export default function FlowNav({ screen, menuOpen }) {
  return (
    <>
      <div className="g_nav_logo_wrap" id="fixedLogoWrap">
        <button type="button" className="g_nav_logo_link" id="fixedLogoLink" data-go-screen="landing" aria-label="Resync Home">
          <span>resync</span><span className="logo_sync_dot"></span>
        </button>
      </div>

      <div className="g_nav_bar_tr_wrap">
        <button type="button" className="g_btn_wrap" id="topRightCta">
          <span className="g_btn_bg"></span>
          <span className="g_btn_layout">
            <span className="c-title-5" id="topRightCtaText">{screen === "home" ? "Start free claim" : "New claim"}</span>
          </span>
        </button>
      </div>

      <nav className="g_nav_wrap" aria-label="Resync Flow Navigation">
        <div className="g_nav_bar_wrap">
          <ul className="g_nav_bar_menu_list" id="navMenuList">
            <li className="g_nav_bar_menu_item">
              <button type="button" className={screen === "home" ? "g_nav_bar_menu_link cc-black is-active" : "g_nav_bar_menu_link cc-black"} aria-current={screen === "home" ? "page" : undefined} data-nav-screen="landing">
                <span>Home</span>
              </button>
            </li>
            <li className="g_nav_bar_menu_item">
              <button type="button" className={screen === "upload" ? "g_nav_bar_menu_link cc-ocker is-active" : "g_nav_bar_menu_link cc-ocker"} aria-current={screen === "upload" ? "page" : undefined} data-nav-screen="upload">
                <span>1 Upload</span>
                <svg viewBox="0 0 24 24" fill="none" className="nav_step_check"><path d="M20 7L10 17L5 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </li>
            <li className="g_nav_bar_menu_item">
              <button type="button" className={screen === "compare" ? "g_nav_bar_menu_link cc-blue is-active" : "g_nav_bar_menu_link cc-blue"} aria-current={screen === "compare" ? "page" : undefined} data-nav-screen="compare">
                <span>2 Compare</span>
                <svg viewBox="0 0 24 24" fill="none" className="nav_step_check"><path d="M20 7L10 17L5 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </li>
            <li className="g_nav_bar_menu_item">
              <button type="button" className={screen === "supplement" ? "g_nav_bar_menu_link cc-green is-active" : "g_nav_bar_menu_link cc-green"} aria-current={screen === "supplement" ? "page" : undefined} data-nav-screen="supplement">
                <span>3 Supplement</span>
                <svg viewBox="0 0 24 24" fill="none" className="nav_step_check"><path d="M20 7L10 17L5 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </li>
            <li className="g_nav_bar_menu_item">
              <button type="button" className={screen === "report" ? "g_nav_bar_menu_link cc-purple is-active" : "g_nav_bar_menu_link cc-purple"} aria-current={screen === "report" ? "page" : undefined} data-nav-screen="report">
                <span>4 Report</span>
                <svg viewBox="0 0 24 24" fill="none" className="nav_step_check"><path d="M20 7L10 17L5 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </li>
            <li className="g_nav_bar_menu_item">
              <button type="button" className="g_nav_bar_menu_link cc-orange" id="navPricingBtn">
                <span>Pricing</span>
              </button>
            </li>
          </ul>
        </div>
      </nav>

      <button type="button" className="g_nav_mob_btn" id="mobMenuBtn" aria-label="Toggle Menu" aria-expanded={menuOpen} aria-controls="navMenuList">
        <span id="mobCurrentLabel">{({ upload: "Upload", compare: "Compare", supplement: "Supplement", report: "Report" })[screen] ?? "Home"}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 8H20M4 16H20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg>
      </button>
    </>
  );
}
