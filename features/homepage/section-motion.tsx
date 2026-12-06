"use client";

import { useEffect } from "react";

/** Reveal each homepage section once as it enters view; content stays visible without JS or with reduced motion. */
export function SectionMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const root = document.querySelector<HTMLElement>(".home-page");
    if (!root) return;
    const sections = Array.from(root.querySelectorAll<HTMLElement>("[data-home-reveal]"));
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const section = entry.target as HTMLElement;
        section.dataset.homeReveal = "shown";
        observer.unobserve(section);
      }
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.05 });
    const pending: HTMLElement[] = [];
    for (const [index, section] of sections.entries()) {
      if (index === 0) {
        section.dataset.homeReveal = "shown";
      } else {
        section.dataset.homeReveal = "pending";
        pending.push(section);
      }
    }
    root.dataset.homeMotion = "ready";
    // Paint the waiting state before observing sections already near the viewport.
    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => pending.forEach((section) => observer.observe(section)));
    });
    return () => { window.cancelAnimationFrame(firstFrame); window.cancelAnimationFrame(secondFrame); observer.disconnect(); delete root.dataset.homeMotion; };
  }, []);
  return null;
}
