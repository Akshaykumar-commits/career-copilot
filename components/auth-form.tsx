"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

function EyeIcon({ open }: { open: boolean }) {
  return open ? <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.7"/><circle cx="12" cy="12" r="2.8" stroke="currentColor" strokeWidth="1.7"/></svg> : <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M3 3l18 18M10.6 6.2c.5-.1.9-.2 1.4-.2 6.2 0 9.5 6 9.5 6a14.2 14.2 0 0 1-3 3.5M6.2 6.2C3.8 7.7 2.5 12 2.5 12s3.3 6 9.5 6c1.2 0 2.3-.2 3.2-.6M9.9 9.9a3 3 0 0 0 4.2 4.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

export function AuthForm({ initialError = "" }: { initialError?: string }) {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  useEffect(() => { if (initialError) setError(initialError); }, [initialError]);

  async function signInWithProvider(provider: "google" | "github") {
    setError(""); setBusy(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: `${window.location.origin}/auth/callback` } });
      if (authError) throw authError;
    } catch (cause) {
      setError(cause instanceof Error ? `Could not sign in with ${provider === "google" ? "Google" : "GitHub"}. ${cause.message}` : "Could not start sign-in. Please try again.");
      setBusy(false);
    }
  }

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
    <div className="oauth-options"><button type="button" className="oauth-button" disabled={busy} onClick={() => void signInWithProvider("google")}><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.3c1.9-1.8 2.9-4.3 2.9-7.3Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.5l-3.3-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.2H3v2.6A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.8a6 6 0 0 1 0-3.6V7.6H3a10 10 0 0 0 0 8.8l3.4-2.6Z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.7 9.7 0 0 0 12 2a10 10 0 0 0-9 5.6l3.4 2.6C7.2 7.8 9.4 6 12 6Z"/></svg>Continue with Google</button><button type="button" className="oauth-button" disabled={busy} onClick={() => void signInWithProvider("github")}><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="currentColor"><path d="M12 .9a11.1 11.1 0 0 0-3.5 21.6c.6.1.8-.2.8-.6v-2.1c-3.3.7-4-1.4-4-1.4-.5-1.3-1.3-1.7-1.3-1.7-1.1-.8.1-.8.1-.8 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.4-1.3-5.4-5.8 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.5-2.8 5.5-5.4 5.8.4.3.8 1 .8 2v3c0 .4.2.7.8.6A11.1 11.1 0 0 0 12 .9Z"/></svg>Continue with GitHub</button></div><div className="auth-divider"><span>or</span></div>
    <form onSubmit={submit}>{mode === "signup" && <label className="field">Full name <input autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your name" required maxLength={100}/></label>}<label className="field">Email address <input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></label><label className="field">Password <span className="password-control"><input type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode === "signup" ? "At least 6 characters" : "Your password"} minLength={6} required/><button className="password-toggle" type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)}><EyeIcon open={showPassword}/></button></span></label>
      {error && <p className="alert" role="alert">{error}</p>}{notice && <p className="alert success" role="status">{notice} <Link href="/login" onClick={e=>{e.preventDefault();setMode("login");setNotice("");}}>Log in</Link></p>}<button className="button auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}</button></form>
    <p className="auth-foot">By continuing, you agree to use Career Copilot to support your job search. Your account is secured by Supabase.</p>
  </section>;
}
