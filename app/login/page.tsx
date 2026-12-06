import { Brand } from "@/components/brand";
import { AuthForm } from "@/components/auth-form";
import Link from "next/link";

export default function LoginPage() {
  return <div className="site-shell"><header className="container nav"><Brand/><Link className="nav-link" href="/">Back home</Link></header><main className="auth-wrap"><AuthForm/></main></div>;
}
