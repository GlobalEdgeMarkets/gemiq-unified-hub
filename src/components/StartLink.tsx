import type { CSSProperties, ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import type { AccessMode } from "@/lib/access-mode";
import { startSearch } from "@/lib/access-wording";

/** Start button target by access mode: sign-up (trial or free), or the plans for paid-only. */
export function StartLink({ mode, redirect, className, style, children }: {
  mode: AccessMode; redirect?: string; className?: string; style?: CSSProperties; children: ReactNode;
}) {
  const search = startSearch(mode, redirect);
  const rest = { ...(className ? { className } : {}), ...(style ? { style } : {}) };
  if (!search) return <Link to="/" hash="pricing" {...rest}>{children}</Link>;
  return <Link to="/auth" search={search} {...rest}>{children}</Link>;
}
