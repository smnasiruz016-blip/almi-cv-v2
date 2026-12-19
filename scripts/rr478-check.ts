// RR-478 · behaviour, run on the real modules with invented people (scripts/fixtures/rr478-cvs.ts). In prebuild.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRequire } from "node:module";
import { COUNTRY_FORMATS } from "../src/lib/cv/country-formats";
import { TEMPLATES } from "../src/components/templates/template-registry";
import { labelsFor, localizeForRender, CV_LANGUAGES, CV_LABELS, CV_LABEL_KEYS, TRANSLATOR_LANGUAGE_COUNT } from "../src/lib/cv/cv-languages";
import { renderResumeDocx } from "../src/lib/cv/docx-export";
import { extractResumeText, kindOf } from "../src/lib/cv/resume-text";
import { parseCvText } from "../src/lib/cv/parse-cv";
import { cvPlainText, keywordsOf, matchJobDescription } from "../src/lib/cv/jd-match";
import { checkoutSessionParams } from "../src/lib/billing/checkout-params";
import { endPassAfterOneMonth, PASS } from "../src/lib/billing/month-pass";
import { SUPPORTED_LANGUAGES } from "../src/lib/ai/translate-cv-shared";
import { stripRichText } from "../src/lib/rich-text";
import { AR, EN, JD, LINKEDIN, UR } from "./fixtures/rr478-cvs";

const fails: string[] = [];
const ok = (c: unknown, label: string, detail = "") => { console.log(`  [${c ? "PASS" : "FAIL"}] ${label}${!c && detail ? `: ${detail}` : ""}`); if (!c) fails.push(label); };
const JSZip = createRequire(createRequire(`${process.cwd()}/package.json`).resolve("mammoth"))("jszip");
const xmlOf = async (b: Buffer): Promise<string> => (await JSZip.loadAsync(b)).file("word/document.xml").async("string");
const htmlOf = (slug: string, d: typeof EN) => renderToStaticMarkup(createElement(TEMPLATES.find((t) => t.slug === slug)!.component as never, { data: localizeForRender(d) } as never));
const PRIVATE = ["14 May 1996", "Married", "Tariq Malik", "00000-0000000-0", "transferable"];
const FACTS = ["Riverside Example Hospital", "Green Valley Example Clinic", "Infection control", "BSc Nursing", "Basic Life Support", "Nurse of the Month"];
const withPhoto = { ...EN, basics: { ...EN.basics, photoUrl: "https://x.public.blob.vercel-storage.com/p.jpg" } };
const PX = { data: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"), type: "png" as const, width: 100, height: 130 };

async function main() {
// What each country shows, frozen HERE. Read from country-formats.ts it would only prove that the table agrees with itself.
const SHOWS: Record<string, { photo: boolean; personal: string[] }> = {
  "europass-style-cv": { photo: true, personal: ["14 May 1996"] },
  "german-lebenslauf": { photo: true, personal: ["14 May 1996", "Married", "transferable"] },
  "us-resume-one-page": { photo: false, personal: [] },
  "uk-cv-two-page": { photo: false, personal: [] },
  "gulf-cv-photo": { photo: true, personal: ["14 May 1996", "Married", "transferable"] },
  "pakistan-cv": { photo: true, personal: ["14 May 1996", "Married", "Tariq Malik", "00000-0000000-0"] },
};
ok(COUNTRY_FORMATS.length === 6 && COUNTRY_FORMATS.every((f) => SHOWS[f.slug] && TEMPLATES.some((t) => t.slug === f.slug)), "the six country formats are all registered");

// the six formats, as a sheet and as a Word file
for (const f of COUNTRY_FORMATS) {
  const html = htmlOf(f.slug, withPhoto), file = await renderResumeDocx(withPhoto, f.slug, PX), xml = await xmlOf(file), text = await extractResumeText(file, "docx"), L = labelsFor(EN, f.defaultLanguage);
  ok(kindOf(file, "x") === "docx" && [EN.basics.fullName, ...FACTS].every((x) => text.includes(x) && html.replace(/&amp;/g, "&").includes(x)), `${f.slug}: the sheet and the Word file carry the whole CV`);
  ok(EN.experience.flatMap((e) => e.bullets).every((b) => text.replace(/\s+/g, " ").includes(stripRichText(b))), `${f.slug}: every line of every job is in the Word file`);
  const order = f.order.filter((k) => !["projects", "interests"].includes(k)).map((k) => L[k as "profile"]), at = order.map((h) => `\n${text}\n`.toLowerCase().indexOf(`\n${h.toLowerCase()}\n`));
  ok(at.every((x, i) => x >= 0 && (i === 0 || x > at[i - 1])), `${f.slug}: the Word file keeps the country's section order`, order.map((h, i) => `${h}@${at[i]}`).join(" "));
  ok(/<w:numPr>/.test(xml) && /Heading1/.test(xml) && /Heading2/.test(xml) && !/<w:tbl>|<w:txbxContent>/.test(xml), `${f.slug}: real headings and lists, no tables or text boxes`);
  const want = SHOWS[f.slug], inBoth = (has: (x: string) => boolean) => PRIVATE.filter(has).join(), shown = [inBoth((x) => html.includes(x)), inBoth((x) => text.includes(x))], pics = [/<img/.test(html), /<w:drawing>/.test(xml)];
  ok(shown.every((s) => s === want.personal.join()), `${f.slug}: ${want.personal.length ? "shows the personal details it needs" : "never shows age, family or ID details"}`, shown.join(" / "));
  ok(pics.every((p) => p === want.photo), `${f.slug}: ${want.photo ? "photo shown" : "no photo, even when one is saved"}`);
}

// right to left
for (const [name, d, slug] of [["Arabic", AR, "gulf-cv-photo"], ["Urdu", UR, "pakistan-cv"]] as const) {
  const html = htmlOf(slug, d), xml = await xmlOf(await renderResumeDocx(d, slug)), L = labelsFor(d);
  ok(/<article[^>]*dir="rtl"/.test(html) && html.includes(L.experience) && html.includes(L.present) && !/>\s*(Work experience|Education|Skills)\s*</i.test(html) && !/Present/.test(html), `${name}: the sheet reads right to left with ${name} headings and dates`);
  ok(html.includes("\u200E+92 300 0000001\u200E"), `${name}: the phone number keeps its order`);
  const paras = xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) ?? [], latin = (s: string) => (xml.match(/<w:r>(?:(?!<\/w:r>)[\s\S])*<\/w:r>/g) ?? []).filter((r) => r.includes(s));
  ok(paras.length > 15 && paras.every((p) => /<w:bidi\/>/.test(p)) && xml.includes("<w:rtl/>") && xml.includes(L.experience), `${name}: every paragraph of the Word file is right to left`);
  ok(latin("+92 300 0000001").length === 1 && !/<w:rtl\/>/.test(latin("+92 300 0000001")[0]) && (slug !== "pakistan-cv" || !/<w:rtl\/>/.test(latin("00000-0000000-0")[0] ?? "<w:rtl/>")), `${name}: phone and ID number are not reversed in Word`);
}
ok(CV_LANGUAGES.every((l) => CV_LABEL_KEYS.every((k) => (CV_LABELS[l.code]?.[k] ?? "").trim())), "every CV language has every heading");
ok(SUPPORTED_LANGUAGES.filter((l) => l.code !== "en").length === TRANSLATOR_LANGUAGE_COUNT && ["ar", "ur"].every((c) => SUPPORTED_LANGUAGES.some((l) => l.code === c)), "the translator offers exactly the number of languages the pages name");

// import
const li = parseCvText(LINKEDIN), e0 = li.data.experience?.[0];
ok(li.source === "linkedin" && li.data.basics?.fullName === "Omar Example" && li.data.experience?.length === 2 && e0?.role === "Site Engineer" && e0.company === "Example Builders LLC" && e0.current === true && e0.bullets.length === 2 && li.data.education?.length === 1 && li.data.skills?.length === 3 && li.data.basics?.linkedIn === "www.linkedin.com/in/omar-example-eng", "a LinkedIn PDF's text becomes the right fields");
const named = parseCvText(LINKEDIN.replace("Example Builders LLC", "Example Engineer Group")).data.experience?.[0]; ok(named?.company === "Example Engineer Group" && named.role === "Site Engineer", "a LinkedIn employer with a job word in its name is still the employer");
const back = parseCvText(await extractResumeText(await renderResumeDocx(EN, "uk-cv-two-page"), "docx")).data;
ok(back.basics?.fullName === EN.basics.fullName && back.basics?.email === EN.basics.email && back.basics?.location === EN.basics.location && back.experience?.map((e) => [e.role, e.company, e.location, e.bullets.length].join()).join("|") === EN.experience.map((e) => [e.role, e.company, e.location, e.bullets.length].join()).join("|") && back.education?.[0]?.degree === "BSc Nursing" && back.skills?.length === EN.skills.length && back.awards?.length === 1, "our own Word file imports back to the same CV");
const odd = parseCvText("Jane Example\nExperience\nThis line has no dates at all and cannot be placed"); ok(odd.leftover.some((l) => l.includes("cannot be placed")), "a line that cannot be placed is shown, never dropped");
ok(kindOf(Buffer.from("MZ\u0000\u0000"), "cv.pdf") === null, "a file is judged by its bytes, not by its name");

// keyword match
const m = matchJobDescription(cvPlainText(EN), JD), miss = m.missing.map((k) => k.term), hit = m.matched.map((k) => k.term);
ok(["cannulation", "ecg", "acls", "licence", "cardiology"].every((x) => miss.includes(x)) && ["wound care", "infection control", "nurse"].every((x) => hit.includes(x)) && m.title?.found === true, "the match names the posting's missing words and the ones already there", `missing ${miss.join(", ")}`);
ok(!keywordsOf(JD).some((k) => /^(and|the|you|requirements|experience|we|is|friendly|salary)$/.test(k.term)) && miss.indexOf("cannulation") < miss.indexOf("200-bed"), "no filler words; what the job requires comes first");
ok(!cvPlainText(EN).includes("Married") && !cvPlainText(EN).includes("00000"), "personal details are never used as key words");
ok(matchJobDescription("خبرة في العناية بالجروح ومكافحة العدوى", "المتطلبات:\nخبرة في العناية بالجروح ومكافحة العدوى وقراءة تخطيط القلب").missing.length > 0, "the match works in Arabic too");

// one-month pass
const base = { customerId: "c", priceId: "price_x", userId: "u", planLabel: "pro_monthly", successUrl: "https://a/s", cancelUrl: "https://a/c" };
const pass = checkoutSessionParams({ ...base, pass: true }), plain = checkoutSessionParams(base);
ok(pass.subscription_data?.metadata?.pass === PASS && pass.metadata?.product === "almi-cv" && /does not renew/.test(JSON.stringify(pass.custom_text)) && pass.line_items?.[0]?.price === "price_x", "the pass uses the one price, the router's product key, and says it does not renew");
ok(!JSON.stringify(plain).includes(PASS) && !plain.custom_text, "the normal subscription is unchanged");
const calls: unknown[] = [], stripe = { subscriptions: { update: async (id: string, p: Record<string, unknown>) => { calls.push([id, p]); return { id, status: "active", ...p }; } } } as never;
const sub = (o: object) => ({ id: "s", status: "active", cancel_at_period_end: false, metadata: {}, ...o }) as never;
const ended = await endPassAfterOneMonth(stripe, sub({ metadata: { pass: PASS } })); ok(calls.length === 1 && ended.cancel_at_period_end === true, "a paid pass is set to end after its month");
await endPassAfterOneMonth(stripe, sub({ metadata: { pass: PASS, pass_set: "1" } })); await endPassAfterOneMonth(stripe, sub({})); ok(calls.length === 1, "a normal subscriber, or a pass holder who chose to go on, is never cancelled");
const broken = { subscriptions: { update: async () => { throw new Error("stripe down"); } } } as never; ok(await endPassAfterOneMonth(broken, sub({ metadata: { pass: PASS } })).then(() => false, () => true), "if Stripe cannot be told, the webhook fails and Stripe sends it again");

console.log(fails.length ? `\nRR-478 CHECK FAIL (${fails.length})` : "\nRR-478 CHECK PASS");
process.exit(fails.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
