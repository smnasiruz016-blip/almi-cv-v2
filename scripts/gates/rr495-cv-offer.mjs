// RR-495 · "3 free CVs" / "Build 3 CVs free" is never said to a signed-in account (a Pro account, or one whose free CVs are used).
// Static pages show it only in <OfferForVisitor signedOut=…>; home and /pricing say the visitor's own state (src/lib/billing/offer-for.ts).
// RR-495b: a sentence after a {"…"} expression keeps its space ("CVs.We charge" was live): written {" "}Word, never "} Word".
// Also: the translator count shown anywhere comes from the language list (it said "8 major languages" while the app offers 14).
// Pure node. RED when a fault comes back.  node scripts/gates/rr495-cv-offer.mjs [--red]
import { readFileSync } from "node:fs";

const F = ["src/app/page.tsx", "src/app/pricing/page.tsx", "src/app/pricing/pricing-client.tsx", "src/app/cv-guide/page.tsx", "src/components/cv-master.tsx", "src/lib/billing/offer-for.ts"];
const fails = [];
const ok = (c, n) => { if (!c) fails.push(n); console.log(`  [${c ? "PASS" : "FAIL"}] ${n}`); };

/** JSX lines that say the general offer outside a signed-out branch */
function loose(src) {
  const lines = src.split(/\r?\n/), bad = [];
  lines.forEach((l, i) => {
    if (!/Build 3 CVs free|>\s*3 free CVs|^\s*3 free CVs/.test(l) || /^\s*(\/\/|\*|\{\s*feature:|const CTA_LABEL)/.test(l)) return;
    const before = lines.slice(Math.max(0, i - 8), i + 1).join("\n");
    const o = before.lastIndexOf("signedOut="), s = before.lastIndexOf("signedIn=");
    if (!(o >= 0 && o > s)) bad.push(`${i + 1}: ${l.trim().slice(0, 80)}`);
  });
  return bad;
}

function run(f) {
  for (const p of ["src/app/cv-guide/page.tsx", "src/components/cv-master.tsx", "src/app/page.tsx", "src/app/pricing/page.tsx"]) {
    const b = loose(f[p]);
    ok(!b.length, `${p}: the general offer is only in a signed-out branch${b.length ? ` (${b.join(" | ")})` : ""}`);
  }
  ok(/\{offerHeading\(offer\)\}/.test(f["src/app/page.tsx"]) && /\{offerLine\(offer\)\} Cancel anytime/.test(f["src/app/page.tsx"]), "home: the pricing heading and footer say the visitor's own state");
  ok(/\{offerLine\(offer\)\} Every template/.test(f["src/app/pricing/page.tsx"]), "/pricing: the line under the heading says the visitor's own state");
  ok(/\{!isLoggedIn && " · 3 free CVs \(without AI\) before you subscribe"\}/.test(f["src/app/pricing/pricing-client.tsx"]), "/pricing footnote: the free CVs only for a signed-out visitor");
  ok(/kind === "full"\) return "Your plan includes unlimited CVs and AI\."/.test(f["src/lib/billing/offer-for.ts"]), "offer-for: a full account is told its plan, not an offer");
  ok(/hasFullAccess\(db\)/.test(f["src/lib/billing/offer-for.ts"]) && /prisma\.resume\.count/.test(f["src/lib/billing/offer-for.ts"]), "offer-for: the state comes from the same access rule and CV count as the CV limit");
  { const g = Object.entries(f).filter(([p]) => p.endsWith(".tsx")).flatMap(([p, s]) => s.split(/\r?\n/).map((l, i) => [p, i + 1, l]).filter(([, , l]) => /["'`]\}[ \t]+[A-Z][a-z]/.test(l)).map(([p, n]) => `${p}:${n}`));
    ok(!g.length, `no sentence glued to a {"…"} expression (a space before it is dropped)${g.length ? ` (${g.join(" ")})` : ""}`); }
  ok(!/\b8 (major )?languages\b/.test(Object.values(f).join("\n").replace(/\/\/.*$/gm, "")) && /TRANSLATOR_LANGUAGE_COUNT\} languages/.test(f["src/components/cv-master.tsx"]), "the translator count comes from the language list");
}

const files = Object.fromEntries(F.map((p) => [p, readFileSync(p, "utf8")]));
if (process.argv.includes("--red")) {
  run(files);
  if (fails.length) { console.log("\nthe clean files are RED, so a planted fault proves nothing"); process.exit(1); }
  const plant = [
    ["src/app/cv-guide/page.tsx", (s) => s.replace("<OfferForVisitor", "<div data-x").replace(/signedOut=\{/, "data-y={")],
    ["src/app/page.tsx", (s) => s.replace("{offerHeading(offer)}", "3 free CVs. Then one plan: $15/month.")],
    ["src/app/pricing/page.tsx", (s) => s.replace("{offerLine(offer)} Every template", "3 free CVs (without AI). Every template")],
    ["src/app/pricing/pricing-client.tsx", (s) => s.replace('{!isLoggedIn && " · 3 free CVs (without AI) before you subscribe"}', " · 3 free CVs (without AI) before you subscribe")],
    ["src/lib/billing/offer-for.ts", (s) => s.replace('return "Your plan includes unlimited CVs and AI."', "return OFFER_GENERAL")],
    ["src/components/cv-master.tsx", (s) => s.replace("`${TRANSLATOR_LANGUAGE_COUNT} languages`", '"8 major languages"')],
    ["src/app/page.tsx", (s) => s.replace('unlimited CVs."}{" "}We charge', 'unlimited CVs."} We charge')],
  ];
  let blind = 0;
  for (const [p, change] of plant) {
    const copy = { ...files, [p]: change(files[p]) };
    if (copy[p] === files[p]) { console.log(`  planted fault in ${p} did not apply`); blind++; continue; }
    fails.length = 0; run(copy);
    if (!fails.length) { console.log(`  BLIND: fault in ${p} stayed GREEN`); blind++; }
  }
  console.log(blind ? `\nRR-495 CV offer --red: ${blind} NOT caught` : `\nRR-495 CV offer --red: all ${plant.length} planted faults caught`);
  process.exit(blind ? 1 : 0);
}
run(files);
console.log(fails.length ? "\nRR-495 CV OFFER GATE FAIL" : "\nRR-495 CV OFFER GATE PASS");
process.exit(fails.length ? 1 : 0);
