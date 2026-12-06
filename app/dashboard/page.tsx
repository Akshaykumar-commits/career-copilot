import { redirect } from "next/navigation";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { Icon } from "@/components/icons";
import { LogoutButton } from "@/components/logout-button";
import { createClient } from "@/lib/supabase/server";
import { logout } from "./actions";

const features = [
  { icon: "chat" as const, title: "Mock Interview", detail: "Practice answers and build confidence." },
  { icon: "document" as const, title: "Resume Check", detail: "Make your experience easy to understand." },
  { icon: "target" as const, title: "Skill Gaps", detail: "See what your target role expects." },
  { icon: "route" as const, title: "Roadmap", detail: "Make steady progress each week." },
  { icon: "spark" as const, title: "Progress", detail: "Notice how far your practice has come." },
];

export default async function DashboardPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const supabase = configured ? await createClient() : null;
  const { data: { user } = { user: null } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (configured && !user) redirect("/login");
  const name = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";

  return <div className="site-shell dashboard-shell"><header className="dashboard-topbar"><div className="container dashboard-topbar-inner"><Brand/><div className="account-actions">{user?.email && <span className="account-email">{user.email}</span>}{user && <form action={logout}><LogoutButton/></form>}</div></div></header><main className="container dashboard">
    <div className="dash-heading"><div><span className="section-kicker">Your workspace</span><h1>{name ? `Welcome, ${name.split(" ")[0]}` : "Your next step starts here"}</h1><p>Pick a place to focus. We’ll help you move forward.</p></div></div>
    {!configured && <p className="not-configured">Connect your Supabase project to enable sign in. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code>, then restart the app.</p>}
    <section><div className="section-heading"><span className="section-label">01 / 05</span><h2>Career services</h2><p>Everything you need to prepare for your next opportunity.</p></div><div className="feature-grid">{features.map((item,index)=>{const content=<><div className="card-top"><div className="feature-icon"><Icon name={item.icon}/></div><span className="coming-label">{index===0?"Start practice":"Coming soon"}</span></div><h3>{item.title}</h3><p>{item.detail}</p></>;return index===0?<Link className="feature-card feature-card-link" href="/interview" key={item.title}>{content}</Link>:<article className="feature-card coming" key={item.title}>{content}</article>;})}</div></section>
  </main><footer className="footer"><div className="container">Built for students preparing for placements.</div></footer></div>;
}
