"use client";

import { useFormStatus } from "react-dom";

export function LogoutButton() {
  const { pending } = useFormStatus();
  return <button className="button button-primary logout" type="submit" disabled={pending} aria-busy={pending}>
    <span>{pending ? "Logging out…" : "Log out"}</span><span aria-hidden="true">↗</span>
  </button>;
}
