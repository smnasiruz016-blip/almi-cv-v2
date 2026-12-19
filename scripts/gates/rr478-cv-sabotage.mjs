#!/usr/bin/env node
// RR-478: prove both gates RED, each for its own reason, then put every file back byte for byte.
// Run: node scripts/gates/rr478-cv-sabotage.mjs   (never while anything else builds or tests this folder)
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const G = "gate", C = "check";
const FAULTS = [
  [G, "W1", "src/app/page.tsx", "Match each CV to its posting.", "Most builders charge per download for this."],
  [G, "W1", "src/components/cv-master.tsx", "Many large employers put your CV", "Most large employers\n        put your CV"],
  [G, "W2 every", "src/app/page.tsx", "Match each CV to its posting.", "Resume.io costs $19.95 (checked 18 December 2026)."],
  [G, "W2 every", "src/app/page.tsx", "Match each CV to its posting.", "Rezi costs $29 a month."],
  [G, "W2 every", "src/app/page.tsx", "Match each CV to its posting.", "Zety costs $25.95 (checked 18 December 2026)."],
  [G, "W2 the competitor table", "scripts/gates/rr478-competitors.json", '"$149"', '"$129"'],
  [G, "W2 the paid-trial", "src/app/page.tsx", " (checked 18 December 2026)", ""],
  [G, "W3", "src/app/pricing/pricing-client.tsx", "${TRANSLATOR_LANGUAGE_COUNT} languages", "8 languages"],
  [G, "W4 Log in", "src/app/globals.css", "html[data-signed-in] .signed-out-only { display: none !important; }", ""],
  [G, "W4 without", "src/app/api/me/route.ts", "{ signedIn: Boolean(user) }", "{ signedIn: Boolean(user), email: user?.email }"],
  [G, "W5 every API", "src/lib/download-pdf.ts", "`/api/docx/${resumeId}`", "`/api/word/${resumeId}`"],
  [G, "W5 the AI", "src/lib/ai/translate-cv.ts", '"use server";', ""],
  [G, "W6 src/app/(editor)/cv/[id]/print", "src/app/(editor)/cv/[id]/print/page.tsx", "localizeForRender(resume.data as unknown as CVData)", "(resume.data as unknown as CVData)"],
  [G, "W6 Arabic", "src/lib/cv-fonts.ts", "  naskh.variable,\n", ""],
  [G, "W7 src/app/api/cv/import", "src/app/api/cv/import/route.ts", 'console.error("[cv/import] failed", { kind,', 'console.error("[cv/import] failed", { text: bytes.toString(), kind,'],
  [G, "W7 the Word photo", "src/lib/cv/docx-photo.ts", "if (!url || !OUR_STORE.test(url)) return null;", "if (!url) return null;"],
  [G, "W7 the Word route", "src/app/api/docx/[id]/route.ts", "where: { id, userId: user.id, NOT: TOMBSTONE }", "where: { id, NOT: TOMBSTONE }"],
  [G, "W8", "src/lib/pdf-render.ts", "Math.ceil((a.getBoundingClientRect().height - 4) / 1122.5)", "1"],
  [C, "uk-cv-two-page: never shows", "src/lib/cv/country-formats.ts", 'photo: false, personal: [],\n    order: ["profile", "skills"', 'photo: false, personal: ["dateOfBirth"],\n    order: ["profile", "skills"', ],
  [C, "us-resume-one-page: no photo", "src/lib/cv/docx-export.ts", "const photoOk = photo && (f ? f.photo : true);", "const photoOk = photo;"],
  [C, "pakistan-cv: the Word file keeps", "src/lib/cv/docx-export.ts", "...(f?.order ?? ALL).flatMap", "...ALL.flatMap"],
  [C, "Arabic: every paragraph", "src/lib/cv/docx-export.ts", "new Paragraph({ children, bidirectional: rtl,", "new Paragraph({ children,"],
  [C, "Urdu: phone and ID", "src/lib/cv/docx-export.ts", "{ rightToLeft: false } : {}", "{} : {}"],
  [C, "Arabic: the sheet reads", "src/components/templates/CountryCV.tsx", "dir={cvDir(lang)}", 'dir="ltr"'],
  [C, "a LinkedIn employer", "src/lib/cv/parse-cv.ts", "const swap = linkedin ||", "const swap ="],
  [C, "a line that cannot be placed", "src/lib/cv/parse-cv.ts", "if (!experience.length && S.experience?.length) leftover.push(...S.experience);", ""],
  [C, "the match names", "src/lib/cv/jd-match.ts", "return { score: total", "all.forEach((k) => { k.found = true; });\n  return { score: total"],
  [C, "a paid pass", "src/lib/billing/month-pass.ts", "{ cancel_at_period_end: true, metadata", "{ metadata"],
  [C, "a normal subscriber", "src/lib/billing/month-pass.ts", 's.metadata?.pass === PASS && s.metadata?.pass_set !== "1" &&', ""],
  [C, "if Stripe cannot", "src/lib/billing/month-pass.ts", 'pass_set: "1" } });', 'pass_set: "1" } }).catch(() => s);'],
];
let bad = 0;
for (const [kind, expect, file, from, to] of FAULTS) {
  const orig = readFileSync(file), s = orig.toString("utf8"), lf = s.replace(/\r\n/g, "\n");
  if (lf.split(from).length < 2) { console.log(`  [SETUP FAIL] ${expect}: anchor not found in ${file}`); bad++; continue; }
  const next = lf.replace(from, () => to); writeFileSync(file, s.includes("\r\n") ? next.replace(/\n/g, "\r\n") : next);
  try {
    const r = spawnSync(process.execPath, kind === G ? ["scripts/gates/rr478-cv.mjs"] : ["node_modules/tsx/dist/cli.mjs", "scripts/rr478-check.ts"], { encoding: "utf8", windowsHide: true });
    const red = r.status !== 0 && r.stdout.split("\n").some((l) => l.includes("[FAIL]") && l.includes(expect)); if (!red) bad++;
    console.log(`  [${red ? "RED for its own reason" : `MISSED (exit ${r.status}) ${r.stdout.split("\n").filter((l) => l.includes("[FAIL]")).join(" / ").slice(0, 300)} ${r.stderr.slice(0, 200)}`}] ${expect} (${file})`);
  } finally { writeFileSync(file, orig); }
}
console.log(bad ? `\nSABOTAGE FAIL (${bad})` : `\nSABOTAGE PASS: all ${FAULTS.length} faults RED for their own reason, files restored`);
process.exit(bad ? 1 : 0);
