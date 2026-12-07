import { Brand } from "@/components/brand";
import { AuthForm } from "@/components/auth-form";
import Link from "next/link";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const params = await searchParams;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;
  return <div className="site-shell"><header className="container nav"><Brand/><Link className="nav-link" href="/">Back home</Link></header><main className="auth-wrap"><AuthForm initialError={error ?? ""}/></main></div>;
}
