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
  useEffect(() => {
    if (serverSignedIn) return;
    if (readSignedInHint()) return setHinted(true);
    document.documentElement.removeAttribute("data-signed-in"); // signed out since the page loaded: show "Log in" again
    // RR-478: no hint does not prove "signed out". Ask the server once per tab.
    try {
      if (sessionStorage.getItem("almi_me") === "0") return;
    } catch {
      /* storage blocked: ask anyway */
    }
    let live = true;
    fetch("/api/me", { credentials: "same-origin" })
      .then((r) => (r.ok ? (r.json() as Promise<{ signedIn?: boolean }>) : null))
      .then((d) => {
        if (!d) return;
        if (d.signedIn) {
          writeSignedInHint();
          if (live) setHinted(true);
        } else {
          try { sessionStorage.setItem("almi_me", "0"); } catch { /* same */ }
        }
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [serverSignedIn]);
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
