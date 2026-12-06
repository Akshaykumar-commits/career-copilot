"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export function AuthForm() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice(""); setBusy(true);
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName.trim() } } });
        if (authError) throw authError;
        if (data.session) { router.replace("/dashboard"); router.refresh(); }
        else setNotice("Your account is ready. Check your email to confirm your address, then log in.");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
        router.replace("/dashboard"); router.refresh();
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Something went wrong. Please try again.";
      if (message.toLowerCase().includes("supabase url is missing") || message.toLowerCase().includes("supabase url is invalid")) setError(message);
      else if (message.toLowerCase().includes("invalid login credentials")) setError("Email or password is incorrect. Check your details or create an account.");
      else if (message.toLowerCase().includes("already registered")) setError("An account with this email already exists. Try logging in instead.");
      else if (message.toLowerCase().includes("password should be at least")) setError("Please choose a password with at least 6 characters.");
      else setError(message);
    } finally { setBusy(false); }
  }

  return <section className="auth-card"><span className="eyebrow">Your next chapter</span><h1>{mode === "signup" ? "Create your account" : "Welcome back"}</h1><p className="auth-intro">{mode === "signup" ? "Start building a plan for the role you want." : "Log in to pick up where you left off."}</p>
    <div className="tabs" role="tablist" aria-label="Choose sign up or log in"><button className={`tab ${mode === "signup" ? "active" : ""}`} onClick={()=>{setMode("signup");setError("");setNotice("");}} type="button" role="tab" aria-selected={mode === "signup"}>Sign up</button><button className={`tab ${mode === "login" ? "active" : ""}`} onClick={()=>{setMode("login");setError("");setNotice("");}} type="button" role="tab" aria-selected={mode === "login"}>Log in</button></div>
    <form onSubmit={submit}>{mode === "signup" && <label className="field">Full name <input autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name" required maxLength={100}/></label>}<label className="field">Email address <input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></label><label className="field">Password <input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode === "signup" ? "At least 6 characters" : "Your password"} minLength={6} required/></label>
      {error && <p className="alert" role="alert">{error}</p>}{notice && <p className="alert success" role="status">{notice} <Link href="/login" onClick={e=>{e.preventDefault();setMode("login");setNotice("");}}>Log in</Link></p>}<button className="button auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}</button></form>
    <p className="auth-foot">By continuing, you agree to use Career Copilot to support your job search. Your account is secured by Supabase.</p>
  </section>;
}
