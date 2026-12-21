"use client";

// RR-495 · static pages cannot read the session. The general "3 free CVs" offer and its "Build 3 CVs free" button are for signed-out
// visitors only; a signed-in visitor (who may be on the full plan, or may have used the free CVs) is sent to the dashboard instead.
import Link from "next/link";
import type { ReactNode } from "react";
import { useSignedInHint } from "@/components/signed-in-hint";

export function OfferForVisitor({ signedOut, signedIn }: { signedOut: ReactNode; signedIn: ReactNode }) {
  return <>{useSignedInHint() ? signedIn : signedOut}</>;
}

export const SIGNED_IN_OFFER_NOTE = "Your plan and any free CVs left are on your Account page.";

export function DashboardLink({ className, children = "Open dashboard →" }: { className?: string; children?: ReactNode }) {
  return (
    <Link href="/dashboard" className={className}>
      {children}
    </Link>
  );
}
