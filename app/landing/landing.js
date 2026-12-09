"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import FlowNav from "./flow-nav";
import LandingContent from "./landing-content";

const previews = {
  compare: "compare-preview",
  supplement: "supplement-preview",
  report: "report-preview",
};

export default function Landing() {
  const router = useRouter();
  const root = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const landing = root.current;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    landing.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));

    const cards = [...landing.querySelectorAll("[data-stack-card]")];
    const footer = landing.querySelector("#landingFooter");
    const nav = landing.querySelector("#navMenuList");
    const logoWrap = landing.querySelector("#fixedLogoWrap");
    let frame = null;

    function updateOnScroll() {
      frame = null;
      if (window.innerWidth > 820) {
        cards.forEach((card, index) => {
          if (index === cards.length - 1) {
            card.style.transform = "scale(1)";
            return;
          }
          const stickyTop = parseFloat(card.style.top) || 108;
          const maxDistance = card.getBoundingClientRect().height || 480;
          const progress = (other, offset) => {
            const distance = other.getBoundingClientRect().top - (stickyTop + 18 * offset);
            return Math.min(1, Math.max(0, 1 - distance / maxDistance));
          };
          const extraScale = cards.slice(index + 2).reduce(
            (sum, later, offset) => sum + progress(later, offset + 2) * 0.046, 0
          );
          const scale = Math.max(0.84, 1 - progress(cards[index + 1], 1) * 0.05 - extraScale);
          card.style.transform = `scale(${scale.toFixed(4)})`;
        });
      } else {
        cards.forEach((card) => { card.style.transform = "none"; });
      }

      const footerTop = footer.getBoundingClientRect().top;
      nav.classList.toggle("is-footer-hidden", footerTop < window.innerHeight * 0.72);
      logoWrap.classList.toggle("is-hidden", footerTop < 90);
    }

    function scheduleScrollUpdate() {
      if (frame === null) frame = requestAnimationFrame(updateOnScroll);
    }

    scheduleScrollUpdate();
    window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
    window.addEventListener("resize", scheduleScrollUpdate);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleScrollUpdate);
      window.removeEventListener("resize", scheduleScrollUpdate);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  function handleClick(event) {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.id === "mobMenuBtn") {
      setMenuOpen((open) => !open);
      return;
    }

    const screen = button.id === "topRightCta"
      ? "upload"
      : button.dataset.goScreen || button.dataset.navScreen;
    setMenuOpen(false);
    if (button.id === "navPricingBtn") {
      root.current.querySelector("#pricingSection").scrollIntoView({ behavior: "smooth" });
    } else if (screen === "upload") {
      router.push("/upload");
    } else if (screen === "landing") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (previews[screen]) {
      const target = root.current.querySelector(`#${previews[screen]}`);
      const top = target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top - (parseFloat(target.style.top) || 0), behavior: "smooth" });
    }
  }

  return (
    <div className={menuOpen ? "resync-landing is-menu-open" : "resync-landing"} ref={root} onClick={handleClick}>
      <FlowNav screen="home" menuOpen={menuOpen} />
      <LandingContent />
    </div>
  );
}
