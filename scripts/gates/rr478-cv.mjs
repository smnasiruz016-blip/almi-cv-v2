#!/usr/bin/env node
// RR-478 AlmiCV gate (prebuild). Reads what the site ships. Fails when:
//   W1 a false or unsourced market claim is back on a page, even split over several lines
//   W2 a competitor's price is shown that is not in the frozen CONFIRMED table, or has no "checked <date>" beside it
//   W3 a number in the copy is typed by hand where the code knows it (translator languages)
//   W4 a signed-in visitor could see "Log in" on a static page
//   W5 the page calls an API address that does not exist (the AI Translator was dead this way for months)
//   W6 a CV is drawn somewhere without its language and direction, or the script fonts are gone
//   W7 an uploaded CV could be stored or logged, or the photo fetch could be pointed at another server
//   W8 a long CV's PDF is cut to the number of <article> elements
// Behaviour (Word file, right-to-left, import, keyword match, one-month pass): scripts/rr478-check.ts
// Sabotage: node scripts/gates/rr478-cv-sabotage.mjs
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const read = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const fails = [];
const ok = (cond, label, detail = "") => { console.log(`  [${cond ? "PASS" : "FAIL"}] ${label}${!cond && detail ? `: ${detail}` : ""}`); if (!cond) fails.push(label); };
const walk = (dir, re, out = []) => { if (!existsSync(dir)) return out; for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p, re, out); else if (re.test(f)) out.push(p.replace(/\\/g, "/")); } return out; };
// the words a visitor reads: comments out, JSX breaks and entities flattened
const copy = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, " ").split("\n").filter((l) => !/^\s*(\/\/|\*)/.test(l)).join(" ").replace(/&apos;|&rsquo;/g, "'").replace(/\{" "\}/g, " ").replace(/<\/?(?:strong|em|b|i|span|br)[^>]*>/g, " ").replace(/"\$\d(?:\$\d)+"/g, " ") /* "$1$2" is a text replacement, not a price */.replace(/\s+/g, " ");
const files = [...walk("src", /\.(tsx?|json|mdx?)$/), ...walk("content", /\.(tsx?|json|mdx?)$/)];
if (files.length < 300) ok(false, "the gate sees the site's files", String(files.length));

// W1
const BANNED = [
  [/most (?:cv |resume |big )?builders charge/i, "most builders charge per download"], [/per[- ]download charges?/i, "per-download charges"],
  [/most (?:large )?(?:employers|companies) (?:run|screen|use|put|filter)/i, "most employers screen with an ATS (unsourced)"],
  [/the way (?:the |company |applicant-tracking |ats )*software (?:does|reads)/i, "scores the way the software does"],
  [/beats? the ats|beating (?:the (?:ats|filter)|tracking systems)/i, "beats the ATS"],
  [/(?:every|each) (?:one|template)(?: is)?,? ATS-safe/i, "every template is ATS-safe"],
];
const text = files.map((f) => [f, copy(f)]), hits = [];
for (const [f, t] of text) for (const [re, name] of BANNED) if (re.test(t)) hits.push(`${name} (${f})`);
ok(!hits.length, "W1 no false or unsourced market claim", hits.slice(0, 5).join("; "));

// W2
const tableText = read("scripts/gates/rr478-competitors.json"), table = JSON.parse(tableText);
ok(createHash("sha256").update(tableText).digest("hex") === "39ce0d04273be11ebcb2b67c56ae996fbc5569ffd3035ec97cdedc7892322222", "W2 the competitor table is the frozen one (a new reading changes the table, its date and this line together)");
const names = [...Object.keys(table.confirmed), ...table.unconfirmed], esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), bad = [];
for (const [f, t] of text) for (const n of names) for (const m of t.matchAll(new RegExp(`(?<![\\w.])${esc(n)}(?!\\w)`, "gi"))) {
  const near = t.slice(Math.max(0, m.index - 60), m.index + 200), prices = near.match(/\$\s?\d+(?:\.\d{2})?/g) ?? []; if (!prices.length) continue;
  const own = table.confirmed[n]; if (!own) { bad.push(`${n} has no confirmed price: ${prices[0]} (${f})`); continue; }
  const wrong = prices.filter((p) => !own.includes(p.replace(/\s/g, "")) && p !== "$15"); if (wrong.length) bad.push(`${n} ${wrong[0]} (${f})`);
  if (!new RegExp(`checked ${table.checked}`, "i").test(t.slice(m.index, m.index + 400).split(/[.!?]["\u0027`)]?\s/)[0])) bad.push(`${n}: price without "checked ${table.checked}" (${f})`);
}
ok(!bad.length, "W2 every competitor price is confirmed and dated", bad.slice(0, 4).join("; "));
const claim = copy("src/app/page.tsx").match(/Many big builders[^"]*?\(checked ([^)]+)\)/);
ok(claim?.[1] === table.checked, "W2 the paid-trial sentence carries the date it was checked", claim?.[1] ?? "no date");

// W3
const typed = text.filter(([f, t]) => /\b(?:\d+|eight|ten|twelve|fourteen) languages\b/i.test(t) && /translat/i.test(t) && !/^src\/lib\/cv\/cv-languages/.test(f) && /^src\/(app|components)/.test(f)).map(([f]) => f);
ok(!typed.length && /TRANSLATOR_LANGUAGE_COUNT\} languages/.test(read("src/app/pricing/pricing-client.tsx")), "W3 the number of translator languages comes from the list", typed.join(", "));

// W4
const header = read("src/components/site-header.tsx"), layout = read("src/app/layout.tsx"), css = read("src/app/globals.css"), hint = read("src/components/signed-in-hint.tsx"), me = read("src/app/api/me/route.ts");
const loginLinks = header.split('href="/login"').length - 1;
ok(loginLinks > 0 && /className="signed-out-only hidden[^"]*"\s*>\s*Log in/.test(header) && /html\[data-signed-in\] \.signed-out-only \{ display: none !important; \}/.test(css) && /setAttribute\("data-signed-in",""\)/.test(layout), "W4 Log in is hidden before the first paint for a signed-in visitor");
ok(/fetch\("\/api\/me"/.test(hint) && /NextResponse\.json\(\{ signedIn: Boolean\(user\) \}/.test(me) && !/email|plan|user\.id/i.test(me.replace(/\/\/.*/g, "")), "W4 without the hint the header asks the server, which says yes or no and nothing else");

// W5
const missing = [];
for (const [f, t] of text.filter(([f]) => /^src\/(app|components|lib)\//.test(f))) for (const m of t.matchAll(/(?:fetch|downloadFromEndpoint)\(\s*["`](\/api\/[^"`?]+)/g)) {
  const parts = m[1].replace(/\$\{[^}]*\}/g, "*").split("/").filter(Boolean); let at = ["src/app"];
  for (const p of parts) at = at.flatMap((d) => readdirSync(d).filter((x) => statSync(join(d, x)).isDirectory() && (p === "*" ? /^\[/.test(x) : x === p || /^\[/.test(x))).map((x) => join(d, x)));
  if (!at.some((d) => existsSync(join(d, "route.ts")) || existsSync(join(d, "route.tsx")))) missing.push(`${m[1]} (${f})`);
}
ok(!missing.length, "W5 every API address the pages call exists", missing.join("; "));
const tr = read("src/lib/ai/translate-cv.ts"); ok(/^"use server";/m.test(tr) && /requireAIAccess/.test(tr) && /createCounted|createTranslatedResume|createResume/.test(tr + read("src/lib/resume-actions.ts")), "W5 the AI Translator is a real server action behind the paid gate");

// W6
for (const [f, re] of [["src/app/(editor)/cv/[id]/print/page.tsx", /localizeForRender\([\s\S]*<CvLocale data=\{cvData\}>/], ["src/app/(editor)/cv/[id]/edit/editor-client.tsx", /localizeForRender\(cvData\)[\s\S]*<FitA4>\s*<CvLocale data=\{cvData\}>/], ["src/components/templates/TemplateThumbnail.tsx", /<CvLocale data=\{data\}>/], ["src/components/dashboard/DashboardCard.tsx", /localizeForRender\(data\)/]]) ok(re.test(read(f)), `W6 ${f} draws the CV in its language and direction`);
ok(/Noto_Naskh_Arabic\(\{[^}]*variable: "--font-cv-arabic"/.test(read("src/lib/cv-fonts.ts")) && /naskh\.variable,/.test(read("src/lib/cv-fonts.ts")) && /\.cv-rtl, \.cv-rtl \* \{ font-family: var\(--font-cv-arabic\)[^}]*letter-spacing: 0 !important/.test(css), "W6 Arabic and Urdu have a web font (the PDF server has none) and unbroken words");

// W7
for (const f of ["src/app/api/cv/import/route.ts", "src/lib/cv/resume-text.ts", "src/lib/cv/parse-cv.ts", "src/app/api/docx/[id]/route.ts"]) {
  const t = read(f), logs = [...t.matchAll(/console\.\w+\(([^;]*)\);/g)].map((m) => m[1]);
  ok(!/writeFile|@vercel\/blob|\bput\(|prisma\.\w+\.(?:create|update|upsert)/.test(t) && logs.every((l) => !/text|data|file\.name|parsed|err\.message|body|\berr\s*\)/.test(l.replace(/err instanceof Error \? err\.name : "unknown"/g, ""))), `W7 ${f} stores and logs nothing of the CV`);
}
ok(/requireUser\(\)/.test(read("src/app/api/cv/import/route.ts")) && /MAX_BYTES = 4 \* 1024 \* 1024/.test(read("src/app/api/cv/import/route.ts")), "W7 import needs a signed-in user and a size limit");
ok(/OUR_STORE\.test\(url\)/.test(read("src/lib/cv/docx-photo.ts")) && /redirect: "error"/.test(read("src/lib/cv/docx-photo.ts")), "W7 the Word photo comes only from our own photo store");
const dx = read("src/app/api/docx/[id]/route.ts"); ok(/where: \{ id, userId: user\.id, NOT: TOMBSTONE \}/.test(dx), "W7 the Word route gives a user only their own CV");

// W8
ok(/Math\.ceil\(\(a\.getBoundingClientRect\(\)\.height - 4\) \/ 1122\.5\)/.test(read("src/lib/pdf-render.ts")) && !/articleCount/.test(read("src/lib/pdf-render.ts")), "W8 the PDF keeps every page of a long CV");

console.log(fails.length ? `\nRR-478 CV GATE FAIL (${fails.length})` : "\nRR-478 CV GATE PASS");
process.exit(fails.length ? 1 : 0);
