"use client";
import { useState } from "react";

/** Двокрокове підтвердження без системного confirm(): перший клік — «точно?», другий — дія. */
export default function ConfirmButton({ message, className, children }: { message: string; className?: string; children: React.ReactNode }) {
  const [armed, setArmed] = useState(false);
  if (!armed) return <button type="button" className={className} onClick={() => setArmed(true)}>{children}</button>;
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <span className="text-bad">{message}</span>
      <button type="submit" className="btn-sm rounded-full bg-bad px-3 py-1 text-ivory">✓</button>
      <button type="button" className="btn-sm text-muted" onClick={() => setArmed(false)}>✕</button>
    </span>
  );
}
