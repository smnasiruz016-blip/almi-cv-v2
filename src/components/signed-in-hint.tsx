"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { readSignedInHint, writeSignedInHint } from "@/lib/signed-in-hint";

// Rendered only inside the signed-in app layout: refreshes the hint for sessions made before RR-461.
export function SignedInHintWriter() {
  useEffect(() => writeSignedInHint(), []);
  return null;
}

// True after mount when the visitor is signed in, so a static page can switch its header and CTAs.
export function useSignedInHint(serverSignedIn = false): boolean {
  const [hinted, setHinted] = useState(false);
  useEffect(() => setHinted(readSignedInHint()), []);
  return serverSignedIn || hinted;
}

// A template CTA for static pages: sign-up for visitors, straight to a new CV for a signed-in user.
export function TemplateCta({ template, className }: { template: string; className?: string }) {
  const signedIn = useSignedInHint();
  return signedIn ? (
    <Link href={`/cv/new?template=${template}`} className={className}>
      Use this template
    </Link>
  ) : (
    <Link href={`/signup?intent=template&template=${template}`} className={className}>
      Sign up to use this template
    </Link>
  );
}
