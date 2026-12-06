"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Brand, Arrow } from "@/components/brand";

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 20);
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  useEffect(() => {
    const ids = ["services", "how-it-works", "for-colleges", "resources"];
    const elements = ids.map((id) => document.getElementById(id)).filter((element): element is HTMLElement => Boolean(element));
    if (!elements.length) return;
    const observer = new IntersectionObserver((entries) => {
      const current = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (current) setActive((current.target as HTMLElement).id);
    }, { rootMargin: "-18% 0px -58% 0px", threshold: [0, .2, .5] });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return <div className={`nav-float${scrolled ? " nav-scrolled" : ""}`}>
    <nav className="site-nav" aria-label="Main navigation">
      <Brand/>
      <button className="menu-toggle" type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}><span/><span/><span/></button>
      <div className={`nav-links ${open ? "nav-links-open" : ""}`}>
        <a className={active === "services" ? "nav-link-active" : ""} aria-current={active === "services" ? "location" : undefined} href="#services" onClick={() => setOpen(false)}>Services</a>
        <a className={active === "how-it-works" ? "nav-link-active" : ""} aria-current={active === "how-it-works" ? "location" : undefined} href="#how-it-works" onClick={() => setOpen(false)}>How it works</a>
        <a className={active === "for-colleges" ? "nav-link-active" : ""} aria-current={active === "for-colleges" ? "location" : undefined} href="#for-colleges" onClick={() => setOpen(false)}>For colleges <span className="nav-chevron">⌄</span></a>
        <a className={active === "resources" ? "nav-link-active" : ""} aria-current={active === "resources" ? "location" : undefined} href="#resources" onClick={() => setOpen(false)}>Resources <span className="nav-chevron">⌄</span></a>
        <div className="mobile-actions"><Link href="/login" onClick={() => setOpen(false)}>Log in</Link><Link className="button" href="/login" onClick={() => setOpen(false)}>Get started</Link></div>
      </div>
      <div className="nav-actions"><Link className="nav-text-link" href="/login" onClick={() => setOpen(false)}>Log in</Link><Link className="button nav-cta" href="/login" onClick={() => setOpen(false)}>Get started <Arrow/></Link></div>
    </nav>
    <button className="theme-box" type="button" aria-label="Display setting placeholder"><span className="theme-toggle"/></button>
  </div>;
}
