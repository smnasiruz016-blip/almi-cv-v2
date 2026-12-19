import type Stripe from "stripe";

/**
 * RR-478 · the one-month pass: the same $12 price, for one month, and it ends by itself. No new Stripe product (the account's
 * product limit is full): it is the normal subscription, set to end at the end of its first month as soon as it is paid.
 * Checkout cannot set that itself, so the webhook does (a failure throws, and Stripe sends the event again until it is done).
 * The mark "pass_set" keeps it to one time: a user who later chooses to keep going in the Stripe portal is not cancelled again.
 */
export const PASS = "one-month";
export const PASS_NOTE = "One month of AlmiCV Pro. It does not renew: you pay $12 once and it ends by itself after a month.";

export const needsPassEnd = (s: Pick<Stripe.Subscription, "metadata" | "cancel_at_period_end" | "status">): boolean =>
  s.metadata?.pass === PASS && s.metadata?.pass_set !== "1" && !s.cancel_at_period_end && s.status !== "canceled";

export async function endPassAfterOneMonth(stripe: Pick<Stripe, "subscriptions">, s: Stripe.Subscription): Promise<Stripe.Subscription> {
  if (!needsPassEnd(s)) return s;
  return stripe.subscriptions.update(s.id, { cancel_at_period_end: true, metadata: { ...s.metadata, pass_set: "1" } });
}
