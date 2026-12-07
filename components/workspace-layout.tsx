"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  return <div className="site-shell dashboard-shell"><header className="dashboard-topbar"><div className="container dashboard-topbar-inner"><Brand/><div className="account-actions">{email && <span className="account-email">{email}</span>}{email && <form action={logout}><LogoutButton/></form>}</div></div></header><div className="container workspace-frame"><nav className="workspace-sidebar" aria-label="Career Copilot"><span className="workspace-nav-label">Workspace</span>{navigation.map(([label, href]) => { const active = href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`); return <Link key={href} href={href} className={active ? "workspace-nav-active" : undefined} aria-current={active ? "page" : undefined}>{label}</Link>; })}</nav>{children}</div><footer className="footer"><div className="container">Built for students preparing for placements.</div></footer></div>;
}
