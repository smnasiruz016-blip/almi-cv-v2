#!/usr/bin/env node
// RR-461 AlmiCV gate (runs in prebuild). Fails the build when:
//   C1 the offer is not the one line in code: OFFER_LINE, 3 free CVs, no AI on free, $12/month
//   C2 a false or unsourced claim is back on a page: "real ATS score", "scores … the way applicant-tracking software does",
//      "recruiter-tested", competitor prices (resume.io / Zety), "a robot … is deleting your CV", "any language",
//      "Priority support", "All premium templates" as a paid perk (every template is free)
//   C3 a signed-in visitor would see "Log in" on a static page: the header must follow the signed-in hint, the session
//      must set and clear it, the signed-in layout must refresh it, and the role hub CTA must switch with it
//   C4 a role hub without its own role content is indexable or in the sitemap
//   C5 a PRODUCTION build has billing switched off (then AI would be open to every signed-in user, and the offer
//      "3 free CVs (without AI)" would be false). Prints only yes/no, never a value.
//   C6 (RR-462) a preview or local build could migrate the production database (only VERCEL_ENV=production may)
//   C7 (RR-462) a free account could download PDFs without a per-account limit
// Sabotage: node scripts/gates/rr461-cv-sabotage.mjs
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const read = (p) => readFileSync(p, "utf8");
const fails = [];
const ok = (cond, label, detail = "") => {
  console.log(`  [${cond ? "PASS" : "FAIL"}] ${label}${!cond && detail ? ` — ${detail}` : ""}`);
  if (!cond) fails.push(label);
};
function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|mdx?)$/.test(f)) out.push(p);
  }
  return out;
}

// C1
const plans = read("src/lib/billing/plans.ts");
ok(plans.includes("export const OFFER_LINE = `3 free CVs (without AI), then ${MONTHLY_PRICE_DISPLAY}/month for AI and unlimited CVs.`;"), "C1 OFFER_LINE is the owner's line, built from the one price");
ok(/FREE_CV_LIMIT\s*=\s*3\b/.test(plans) && /aiCallsPerMonth:\s*0\b/.test(plans) && /MONTHLY_PRICE_DISPLAY\s*=\s*"\$12"/.test(plans), "C1 free = 3 CVs and 0 AI calls; price $12");

// C2
const BANNED = [
  [/real ATS (score|scoring)/i, "real ATS score"],
  [/the way (applicant-tracking|the) software does/i, "scores the way ATS software does"],
  [/recruiter[- ]tested/i, "recruiter-tested"],
  [/resume\.io|\bzety\b/i, "competitor prices"],
  [/robot[^.]{0,40}is deleting your/i, "a robot is deleting your CV"],
  [/any language/i, "any language"],
  [/priority support/i, "priority support"],
  [/all premium templates/i, "premium templates as a paid perk"],
];
const pages = [...walk("src/app"), ...walk("src/components")];
const hits = [];
for (const f of pages) {
  const t = read(f).split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
  for (const [re, name] of BANNED) if (re.test(t)) hits.push(`${name}: ${f}`);
}
ok(hits.length === 0, "C2 no false or unsourced claim on any page", hits.slice(0, 4).join("; "));

// C3
const header = read("src/components/site-header.tsx");
const auth = read("src/lib/auth.ts");
const appLayout = read("src/app/(app)/layout.tsx");
const hub = read("src/app/templates/role/[roleSlug]/page.tsx");
ok(/const isLoggedIn = useSignedInHint\(serverSignedIn\)/.test(header), "C3 the header follows the signed-in hint");
ok(/cookieStore\.set\(SIGNED_IN_HINT, "1"/.test(auth) && /cookieStore\.delete\(SIGNED_IN_HINT\)/.test(auth), "C3 the session sets and clears the hint");
ok(/<SignedInHintWriter \/>/.test(appLayout), "C3 signed-in pages refresh the hint");
ok(/<TemplateCta\b/.test(hub) && !/Sign up to use this template/.test(hub), "C3 the role hub CTA switches for a signed-in visitor");

// C4
const sm = read("src/lib/cv-sitemap-urls.ts");
ok(/JOB_ROLES\.filter\(\(x\) => hasRoleCvContent\(x\.slug\)\)/.test(sm), "C4 the sitemap lists only role hubs with their own content");
ok(/hasRoleCvContent\(role\.slug\) \? \{\} : \{ robots: \{ index: false/.test(hub), "C4 a role hub without content is noindex");

// C5
if (process.env.VERCEL_ENV === "production") {
  const billing = process.env.NEXT_PUBLIC_BILLING_ENABLED === "true" && Boolean(process.env.STRIPE_PRICE_ID_MONTHLY);
  ok(billing, "C5 production build has billing on (AI is paid-only)", "billing is off: AI would be open to every signed-in user");
} else {
  console.log("  [SKIP] C5 production billing check (not a production build)");
}

// C6 (RR-462) only the production build may migrate: previews share the production database
const pkg = JSON.parse(read("package.json"));
const buildCmds = Object.entries(pkg.scripts).map(([k, v]) => k + ": " + v).join("\n");
ok(!/migrate (deploy|dev|reset)|db push/.test(buildCmds), "C6 no package script migrates unconditionally", buildCmds.split("\n").filter((l) => /migrate|db push/.test(l)).join("; "));
ok(/node scripts\/migrate-if-production\.mjs/.test(pkg.scripts.build ?? ""), "C6 the build migrates only through migrate-if-production");
const mig = read("scripts/migrate-if-production.mjs");
const migStatic = /if \(env !== "production"\) \{[\s\S]{0,200}process\.exit\(0\);/.test(mig) && /const env = process\.env\.VERCEL_ENV;/.test(mig);
ok(migStatic, "C6 migrate-if-production exits before migrating unless VERCEL_ENV is production");
if (migStatic) {
  // Run only once the static check passed, with a dead local database URL: this run must never reach a real database.
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync(process.execPath, ["scripts/migrate-if-production.mjs"], { encoding: "utf8", windowsHide: true, env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, VERCEL_ENV: "preview", DATABASE_URL: "postgresql://nobody@127.0.0.1:1/none", DIRECT_URL: "postgresql://nobody@127.0.0.1:1/none" } });
  ok(r.status === 0 && /skipped/.test(r.stdout) && !/migrate deploy/.test(r.stdout), "C6 a preview build skips the migration (run, not read)");
}

// C7 (RR-462) free accounts have a per-account PDF download limit, checked before any render
const lim = read("src/lib/pdf-rate-limit.ts");
ok(/export const FREE_PDF_LIMIT_PER_HOUR = \d+;/.test(lim) && /buckets\.get\(user\.id\)/.test(lim), "C7 the PDF limit is counted per account");
ok(/if \(isOwner\(user\.email\) \|\| isProActive\(user\)\) return false;/.test(lim), "C7 only free accounts are limited");
ok(/recent\.length >= FREE_PDF_LIMIT_PER_HOUR\) \{\s*buckets\.set\(user\.id, recent\);\s*return true;/.test(lim), "C7 the limit refuses at the cap");
for (const f of ["src/app/api/pdf/[id]/route.ts", "src/app/api/cover-letters/[id]/pdf/route.ts"]) {
  const t = read(f);
  const g = t.indexOf("if (isPdfRateLimited(user)) {");
  const r = t.search(/await render\w*Pdf\(/);
  ok(g > 0 && r > g && /status: 429/.test(t), "C7 " + f + " refuses over-limit free accounts with 429 before rendering");
}

console.log(fails.length ? `\nRR-461 CV GATE FAIL (${fails.length})` : "\nRR-461 CV GATE PASS");
process.exit(fails.length ? 1 : 0);
