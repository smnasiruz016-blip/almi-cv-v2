// RR-462: per-account rate limit on PDF downloads for FREE accounts.
//
// Every PDF is a headless-Chromium render (up to 60 s of function time), so an unlimited free download
// route is an open cost. Pro, comped and owner accounts are not limited.
//
// The counter lives in memory, keyed by user id, inside each warm function instance. Vercel reuses warm
// instances, so it holds for normal use; with N instances warm at once a free account could get up to
// N x the limit. A single global counter needs a database table (a migration), which is an owner call.
import type { User } from "@prisma/client";
import { isProActive } from "@/lib/billing/plans";
import { isOwner } from "@/lib/owner";

export const FREE_PDF_LIMIT_PER_HOUR = 10;
export const PDF_WINDOW_MS = 60 * 60 * 1000;

const buckets = new Map<string, number[]>();

export function isPdfRateLimited(user: Pick<User, "id" | "email"> & Parameters<typeof isProActive>[0], now = Date.now()): boolean {
  if (isOwner(user.email) || isProActive(user)) return false;
  const cutoff = now - PDF_WINDOW_MS;
  const recent = (buckets.get(user.id) ?? []).filter((t) => t > cutoff);
  if (recent.length >= FREE_PDF_LIMIT_PER_HOUR) {
    buckets.set(user.id, recent);
    return true;
  }
  recent.push(now);
  buckets.set(user.id, recent);
  return false;
}

export const PDF_RATE_LIMIT_MESSAGE = `Free accounts can download up to ${FREE_PDF_LIMIT_PER_HOUR} PDFs an hour. Please try again later.`;
