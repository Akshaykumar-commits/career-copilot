"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type ToastContextValue = (message: string, tone?: "success" | "error") => void;
const ToastContext = createContext<ToastContextValue>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const showToast = useCallback((message: string, tone: "success" | "error" = "success") => setToast({ message, tone }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  return <ToastContext.Provider value={showToast}>{children}{toast && <div className={`site-toast ${toast.tone === "error" ? "site-toast-error" : "site-toast-success"}`} role={toast.tone === "error" ? "alert" : "status"} aria-live="polite">{toast.message}</div>}</ToastContext.Provider>;
}
