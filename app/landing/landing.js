"use client";

import { useEffect, useRef } from "react";
import LandingContent from "./landing-content";

export default function Landing() {
  const root = useRef(null);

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

  return (
    <div className="resync-landing resync-marketing" ref={root}>
      <header className="g_nav_logo_wrap" id="fixedLogoWrap">
        <span className="g_nav_logo_link">resync<span className="logo_sync_dot" aria-hidden="true" /></span>
      </header>
      <LandingContent />
    </div>
  );
}
