// RR-462: exercise the free-account PDF limit (no DB, no network). Run: npx tsx scripts/rr462-pdf-limit-check.ts
import { isPdfRateLimited, FREE_PDF_LIMIT_PER_HOUR, PDF_WINDOW_MS } from "../src/lib/pdf-rate-limit";

const base = { email: "free@example.test", compProUntil: null, subscriptionStatus: null, subscriptionCurrentPeriodEnd: null };
const free = { ...base, id: "free-1" };
const other = { ...base, id: "free-2" };
const pro = { ...base, id: "pro-1", subscriptionStatus: "active", subscriptionCurrentPeriodEnd: new Date(Date.now() + 86_400_000) };
const t0 = Date.now();
const res: boolean[] = [];
for (let i = 0; i <= FREE_PDF_LIMIT_PER_HOUR; i++) res.push(isPdfRateLimited(free as never, t0 + i));
const fails: string[] = [];
if (res.slice(0, FREE_PDF_LIMIT_PER_HOUR).some(Boolean)) fails.push("a free download under the limit was refused");
if (!res[FREE_PDF_LIMIT_PER_HOUR]) fails.push("download over the limit was allowed");
if (isPdfRateLimited(other as never, t0)) fails.push("another free account was refused (limit is not per account)");
for (let i = 0; i < FREE_PDF_LIMIT_PER_HOUR * 3; i++) if (isPdfRateLimited(pro as never, t0 + i)) { fails.push("a Pro account was refused"); break; }
if (isPdfRateLimited(free as never, t0 + PDF_WINDOW_MS + 1)) fails.push("the limit did not reset after the window");
console.log(fails.length ? `PDF LIMIT CHECK FAIL: ${fails.join("; ")}` : `PDF LIMIT CHECK PASS: ${FREE_PDF_LIMIT_PER_HOUR} allowed, #${FREE_PDF_LIMIT_PER_HOUR + 1} refused, per account, Pro unlimited, resets after 1 h`);
process.exit(fails.length ? 1 : 0);
