import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { LogoutButton } from "@/components/logout-button";
import { createClient } from "@/lib/supabase/server";
import type { InterviewSessionSummary } from "@/lib/questions";
import { logout } from "../dashboard/actions";
import { InterviewFlow } from "./interview-flow";

export default async function InterviewPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("interview_sessions").select("id, role, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(5);

  return <div className="site-shell dashboard-shell"><header className="dashboard-topbar"><div className="container dashboard-topbar-inner"><Brand/><div className="account-actions"><span className="account-email">{user.email}</span><form action={logout}><LogoutButton/></form></div></div></header><main className="container interview-main"><InterviewFlow initialSessions={(data ?? []) as InterviewSessionSummary[]}/></main><footer className="footer"><div className="container">Built for students preparing for placements.</div></footer></div>;
}
