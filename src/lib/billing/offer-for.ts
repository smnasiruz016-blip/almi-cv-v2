// RR-495 · the offer line, true for the person reading it. "3 free CVs" was shown to everyone, including Pro accounts and accounts
// whose 3 free CVs are used. Pages that know the session (home, /pricing) say the visitor's own state; static pages say the general
// offer only to signed-out visitors (src/components/offer-for-visitor.tsx).
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { FREE_CV_LIMIT, freeCvsLeft, hasFullAccess } from "@/lib/billing/plans";

export type OfferState = { kind: "signed-out" } | { kind: "full" } | { kind: "free"; left: number };

/** The general offer, for a visitor who is not signed in. */
export const OFFER_GENERAL = `${FREE_CV_LIMIT} free CVs (without AI), then $12/month for AI and unlimited CVs.`;

/** One short line for this visitor. */
export function offerLine(s: OfferState): string {
  if (s.kind === "signed-out") return OFFER_GENERAL;
  if (s.kind === "full") return "Your plan includes unlimited CVs and AI.";
  if (s.left > 0) return `You have ${s.left} free CV${s.left === 1 ? "" : "s"} left (without AI); $12/month adds AI and unlimited CVs.`;
  return `Your ${FREE_CV_LIMIT} free CVs are used. $12/month adds AI and unlimited CVs.`;
}

/** A heading for the pricing block. */
export function offerHeading(s: OfferState): string {
  if (s.kind === "full") return "You have the full plan.";
  if (s.kind === "free" && s.left === 0) return "Your free CVs are used. One plan: $12/month.";
  if (s.kind === "free") return `${s.left} free CV${s.left === 1 ? "" : "s"} left. Then one plan: $12/month.`;
  return `${FREE_CV_LIMIT} free CVs. Then one plan: $12/month.`;
}

/** The visitor's state, read on the server (the same count the account page and the CV limit use). */
export async function getOfferState(): Promise<OfferState> {
  const user = await getCurrentUser();
  if (!user) return { kind: "signed-out" };
  const db = await prisma.user.findUnique({
    where: { id: user.id },
    select: { email: true, subscriptionStatus: true, subscriptionCurrentPeriodEnd: true, subscriptionPlan: true, compProUntil: true },
  });
  if (db && hasFullAccess(db)) return { kind: "full" };
  const used = await prisma.resume.count({ where: { userId: user.id } });
  return { kind: "free", left: freeCvsLeft({ fullAccess: false, lifetimeCount: used }) ?? 0 };
}
