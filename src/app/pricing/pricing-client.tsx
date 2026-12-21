"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Loader2, Sparkles } from "lucide-react";
import { TRANSLATOR_LANGUAGE_COUNT } from "@/lib/cv/cv-languages";

type PlanKey = "FREE" | "PRO_MONTHLY" | "PRO_YEARLY";

type Props = {
  isLoggedIn: boolean;
  currentPlan: PlanKey;
  billingEnabled: boolean;
};


const PRO_FEATURES = [
  "Unlimited CVs",
  "Unlimited AI (rewrite, tailor, summary, cover letters, chat)",
  `AI Translator (${TRANSLATOR_LANGUAGE_COUNT} languages)`,
  "Interview Prep generator",
];

function CtaButton({
  loading,
  disabled,
  variant,
  onClick,
  children,
}: {
  loading?: boolean;
  disabled?: boolean;
  variant: "primary" | "secondary";
  onClick: () => void;
  children: React.ReactNode;
}) {
  const base =
    "inline-flex w-full items-center justify-center gap-2 rounded-pill px-5 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60";
  const styles =
    variant === "primary"
      ? "bg-coral-deep text-white hover:bg-coral-ink focus:ring-coral/30"
      : "border border-plum/20 bg-white text-plum hover:bg-cream-soft focus:ring-plum/15";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={`${base} ${styles}`}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  );
}

export function PricingClient({
  isLoggedIn,
  currentPlan,
  billingEnabled,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cancelled = searchParams.get("cancelled") === "true";
  // `return` carries the URL the caller wants Stripe to land on after
  // checkout. Set by the /templates/[slug] paywall CTA. Validated as a
  // same-origin path on the server side; we send it raw.
  const returnTo = searchParams.get("return");

  const [loadingPlan, setLoadingPlan] = useState<"monthly" | "month-pass" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async (plan: "monthly" | "month-pass") => {
    setError(null);
    if (!isLoggedIn) {
      const next = returnTo
        ? `/pricing?return=${encodeURIComponent(returnTo)}`
        : "/pricing";
      router.push(`/signup?next=${encodeURIComponent(next)}`);
      return;
    }
    if (!billingEnabled) return;
    if (currentPlan !== "FREE") {
      // Already Pro: skip the upsell and go straight to whatever they
      // were trying to do before /pricing intercepted them.
      router.push(returnTo ?? "/account");
      return;
    }
    setLoadingPlan(plan);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, returnTo }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Couldn't start checkout — try again");
        setLoadingPlan(null);
        return;
      }
      window.location.href = data.url;
    } catch (err) {
      console.error("[pricing] checkout failed:", err);
      setError("Couldn't reach the checkout service — try again");
      setLoadingPlan(null);
    }
  };

  const isPro = currentPlan === "PRO_MONTHLY" || currentPlan === "PRO_YEARLY";

  return (
    <>
      {cancelled && (
        <div
          role="status"
          className="mx-auto mt-6 max-w-md rounded-xl border border-plum/15 bg-cream-soft px-4 py-3 text-center text-sm text-plum"
        >
          Checkout cancelled. No charge was made.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mx-auto mt-6 max-w-md rounded-xl border border-coral/30 bg-coral-soft/40 px-4 py-3 text-center text-sm text-coral-deep"
        >
          {error}
        </div>
      )}

      {!billingEnabled && (
        <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-gold/40 bg-gold/10 px-5 py-3 text-center text-sm text-plum">
          <span className="font-medium">Coming soon — launching in days, inshaAllah.</span>
          <span className="ml-1 text-plum-soft">
            You can browse plans now; checkout opens when we go live.
          </span>
        </div>
      )}

      <div className="mx-auto mt-10 max-w-sm">
        {/* PRO MONTHLY */}
        <div className="flex flex-col rounded-2xl border border-plum/10 bg-white p-6 shadow-warm-card">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-coral-deep" />
              <h2 className="text-base font-semibold text-plum">AlmiCV Pro</h2>
            </div>
            <p className="mt-1 text-xs text-plum-soft">AI + unlimited CVs · cancel anytime</p>
            <p className="mt-4 font-display text-4xl font-bold text-plum">
              $12
              <span className="ml-1 text-sm font-normal text-plum-soft">
                /month
              </span>
            </p>
          </div>
          <ul className="mt-5 flex-1 space-y-2.5 text-sm text-plum">
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            {isPro && currentPlan === "PRO_MONTHLY" ? (
              <Link
                href="/account"
                className="inline-flex w-full items-center justify-center rounded-pill border border-plum/15 bg-cream-soft px-5 py-2.5 text-sm font-medium text-plum"
              >
                Current plan · Manage
              </Link>
            ) : isPro ? (
              <Link
                href="/account"
                className="inline-flex w-full items-center justify-center gap-2 rounded-pill border border-plum/20 bg-white px-5 py-2.5 text-sm font-semibold text-plum transition-colors hover:bg-cream-soft"
              >
                Manage subscription
              </Link>
            ) : !billingEnabled ? (
              <CtaButton variant="secondary" disabled onClick={() => {}}>
                Coming soon — launching in days
              </CtaButton>
            ) : (
              <div className="space-y-3">
                <CtaButton
                  variant="primary"
                  loading={loadingPlan === "monthly"}
                  disabled={loadingPlan !== null}
                  onClick={() => void handleCheckout("monthly")}
                >
                  Subscribe — $12/month
                </CtaButton>
                {/* RR-478: the same month and price, without the renewal */}
                <CtaButton
                  variant="secondary"
                  loading={loadingPlan === "month-pass"}
                  disabled={loadingPlan !== null}
                  onClick={() => void handleCheckout("month-pass")}
                >
                  One month only — $12 once
                </CtaButton>
                <p className="text-center text-xs text-plum-soft">
                  The one-month pass ends by itself. It does not renew.
                </p>
              </div>
            )}
          </div>
        </div>

      </div>

      <div className="mt-10 text-center">
        <p className="text-xs text-plum-faint">
          Cancel anytime via Stripe Customer Portal · Secure checkout
          {!isLoggedIn && " · 3 free CVs (without AI) before you subscribe"}
        </p>
      </div>
    </>
  );
}
