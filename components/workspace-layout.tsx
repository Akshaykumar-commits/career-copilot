"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Brand } from "@/components/brand";
import { LogoutButton } from "@/components/logout-button";
import { logout } from "@/app/dashboard/actions";

const navigation = [
  ["Overview", "/dashboard"],
  ["Mock Interview", "/interview"],
  ["Resume Check", "/resume"],
  ["Skill Gaps", "/skills"],
  ["Roadmap", "/roadmap"],
  ["Progress", "/progress"],
] as const;

export function WorkspaceLayout({ email, children }: { email: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accountOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !accountRef.current?.contains(event.target)) setAccountOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountOpen]);

  return <div className="site-shell dashboard-shell"><header className="dashboard-topbar"><div className="container dashboard-topbar-inner"><Brand/><div className="account-actions" ref={accountRef}>{email && <span className="account-email">{email}</span>}{email && <form className="desktop-account-form" action={logout}><LogoutButton/></form>}{email && <button className="mobile-account-toggle" type="button" aria-label="Account menu" aria-expanded={accountOpen} aria-controls="mobile-account-menu" onClick={() => setAccountOpen((open) => !open)}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.25"/><path d="M5.5 20c.4-3.2 2.9-5.25 6.5-5.25s6.1 2.05 6.5 5.25"/></svg></button>}{email && <div className="mobile-account-menu" id="mobile-account-menu" hidden={!accountOpen}><p className="mobile-account-email">{email}</p><form className="mobile-account-form" action={logout}><LogoutButton/></form></div>}</div></div></header><div className="container workspace-frame"><nav className="workspace-sidebar" aria-label="Career Copilot"><span className="workspace-nav-label">Workspace</span>{navigation.map(([label, href]) => { const active = href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`); return <Link key={href} href={href} className={active ? "workspace-nav-active" : undefined} aria-current={active ? "page" : undefined}>{label}</Link>; })}</nav>{children}</div><footer className="footer"><div className="container">Built for students preparing for placements.</div></footer></div>;
}
