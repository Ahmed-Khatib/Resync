"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import FlowNav from "./flow-nav";
import { clearActiveComparison, workflowPath } from "../resync-api";

export default function WorkspaceShell({ screen, comparisonId, children }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  function navigate(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "mobMenuBtn") {
      setMenuOpen((open) => !open);
      return;
    }
    setMenuOpen(false);
    const target = button.dataset.goScreen || button.dataset.navScreen;
    let destination;
    if (button.id === "topRightCta") clearActiveComparison();
    if (button.id === "topRightCta" || target === "upload") destination = "/upload";
    else if (button.id === "navPricingBtn") destination = "/home#pricingSection";
    else if (target === "landing") destination = "/home";
    else if (["compare", "supplement", "report"].includes(target) && target !== screen) {
      destination = workflowPath(target, comparisonId);
    }
    if (destination) router.push(destination);
  }

  return (
    <div className={`resync-landing resync-${screen}${menuOpen ? " is-menu-open" : ""}`}>
      <div onClick={navigate}><FlowNav screen={screen} menuOpen={menuOpen} /></div>
      {children}
    </div>
  );
}
