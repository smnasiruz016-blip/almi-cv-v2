#!/usr/bin/env node
// RR-461: prove the AlmiCV gate RED for each injected fault, then restore every file byte-for-byte.
// Run: node scripts/gates/rr461-cv-sabotage.mjs   (never while anything else builds or tests this folder)
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const FAULTS = [
  { rule: "C1 OFFER_LINE", file: "src/lib/billing/plans.ts", from: "3 free CVs (without AI), then ${MONTHLY_PRICE_DISPLAY}", to: "3 free CVs, then ${MONTHLY_PRICE_DISPLAY}" },
  { rule: "C1 free = 3 CVs", file: "src/lib/billing/plans.ts", from: "export const FREE_CV_LIMIT = 3;", to: "export const FREE_CV_LIMIT = 5;" },
  { rule: "C2 real ATS score", file: "src/components/hero-preview.tsx", from: "Your ATS check score", to: "Your real ATS score" },
  { rule: "C2 competitor prices", file: "src/app/page.tsx", from: "No per-download charges and no download paywall.", to: "resume.io runs ~$389/year." },
  { rule: "C2 recruiter-tested", file: "src/app/page.tsx", from: 'body: "Clean layouts that ATS software can read."', to: 'body: "Recruiter-tested and ATS-safe."' },
  { rule: "C2 premium perk", file: "src/app/pricing/pricing-client.tsx", from: '  "Unlimited CVs",', to: '  "Unlimited CVs",\n  "All premium templates",' },
  { rule: "C3 header follows hint", file: "src/components/site-header.tsx", from: "const isLoggedIn = useSignedInHint(serverSignedIn);", to: "const isLoggedIn = serverSignedIn;" },
  { rule: "C3 session clears hint", file: "src/lib/auth.ts", from: "  cookieStore.delete(SIGNED_IN_HINT);\n", to: "" },
  { rule: "C3 layout refreshes hint", file: "src/app/(app)/layout.tsx", from: "        <SignedInHintWriter />\n", to: "" },
  { rule: "C4 sitemap roles", file: "src/lib/cv-sitemap-urls.ts", from: "JOB_ROLES.filter((x) => hasRoleCvContent(x.slug))", to: "JOB_ROLES" },
  { rule: "C4 noindex", file: "src/app/templates/role/[roleSlug]/page.tsx", from: "{ robots: { index: false, follow: true } }", to: "{}" },
  { rule: "C6 build migrates unconditionally", file: "package.json", from: "prisma generate && node scripts/migrate-if-production.mjs && next build", to: "prisma generate && prisma migrate deploy && next build" },
  { rule: "C6 postinstall migrates", file: "package.json", from: '"postinstall": "prisma generate"', to: '"postinstall": "prisma generate && prisma migrate deploy"' },
  { rule: "C6 preview migrates", file: "scripts/migrate-if-production.mjs", from: 'if (env !== "production") {', to: 'if (env === "development") {' },
  { rule: "C7 limit per IP not account", file: "src/lib/pdf-rate-limit.ts", from: "(buckets.get(user.id) ?? [])", to: "(buckets.get(\"all\") ?? [])" },
  { rule: "C7 limits nobody", file: "src/lib/pdf-rate-limit.ts", from: "if (isOwner(user.email) || isProActive(user)) return false;", to: "if (isOwner(user.email) || isProActive(user) || true) return false;" },
  { rule: "C7 CV route unguarded", file: "src/app/api/pdf/[id]/route.ts", from: "if (isPdfRateLimited(user)) {", to: "if (false && isPdfRateLimited(user)) {" },
  { rule: "C7 cover letter route unguarded", file: "src/app/api/cover-letters/[id]/pdf/route.ts", from: "if (isPdfRateLimited(user)) {", to: "if (false && isPdfRateLimited(user)) {" },
  { rule: "C5 production billing", file: null, env: { VERCEL_ENV: "production", NEXT_PUBLIC_BILLING_ENABLED: "false" } },
];

let bad = 0;
for (const f of FAULTS) {
  let orig = null;
  if (f.file) {
    orig = readFileSync(f.file);
    const text = orig.toString("utf8").replace(/\r\n/g, "\n");
    if (!text.includes(f.from)) { console.log(`  [SETUP FAIL] ${f.rule}: anchor not found in ${f.file}`); bad++; continue; }
    const crlf = orig.toString("utf8").includes("\r\n");
    const next = text.replace(f.from, f.to);
    writeFileSync(f.file, crlf ? next.replace(/\n/g, "\r\n") : next);
  }
  try {
    const r = spawnSync(process.execPath, ["scripts/gates/rr461-cv.mjs"], { encoding: "utf8", windowsHide: true, env: { ...process.env, ...(f.env ?? {}) } });
    const red = r.status !== 0;
    console.log(`  [${red ? "RED as expected" : "STILL GREEN — gate missed it"}] ${f.rule}${f.file ? ` (${f.file})` : " (env)"}`);
    if (!red) bad++;
  } finally {
    if (orig) writeFileSync(f.file, orig);
  }
}
console.log(bad ? `\nSABOTAGE FAIL (${bad})` : `\nSABOTAGE PASS — all ${FAULTS.length} faults RED, files restored`);
process.exit(bad ? 1 : 0);
