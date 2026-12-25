// AlmiCV MASTER copy — doctrine-clean, Nasir's approved voice (AlmiCV_Perfect_Master.md).
// This module is the single source of the master sales copy so it flows to EVERY
// landing route at once (country hubs, role×country, from-origin, jobs, role
// templates). Each page keeps its own LOCALIZED middle (conventions, language,
// currency/cities, role content) and wraps it with these master sections.
//
// Theme: AlmiCV family cream/coral/plum (NOT black/gold — that's only the global
// footer chrome). No banned verbs, no "guaranteed", no "recruiter-vetted".

import { ldJsonSafe } from "@/lib/ldjson";
import Link from "next/link";
import { OfferForVisitor, SIGNED_IN_OFFER_NOTE } from "@/components/offer-for-visitor";
import { TRANSLATOR_LANGUAGE_COUNT } from "@/lib/cv/cv-languages";

const START_FREE_HREF = "/signup";
const TEMPLATES_HREF = "/templates";

// ── 1. Hook ──────────────────────────────────────────────────────────────────
// `context` localizes the master hook, e.g. "in Germany" or
// "hiring for a Software Engineer role in Germany". `heading` is the page's own
// SEO H1 (kept localized); the hook is the lead paragraph beneath it.
export function CvMasterHook({
  heading,
  context,
  ctaHref = START_FREE_HREF,
}: {
  heading: string;
  context: string;
  ctaHref?: string;
}) {
  return (
    <header className="mb-10">
      <p className="text-xs font-semibold uppercase tracking-wide text-coral mb-3">
        No download traps · no weekly billing
      </p>
      <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-plum mb-4">
        {heading}
      </h1>
      <p className="text-base sm:text-lg text-plum-soft leading-relaxed max-w-3xl">
        Many employers sort CVs with applicant-tracking software (an ATS) before a person {context}{" "}
        reads them. A clear layout and the words from the posting give your CV the best start.
      </p>
      <div className="mt-6">
        <OfferForVisitor
          signedOut={
            <>
              <Link
                href={ctaHref}
                className="inline-block px-7 py-3.5 rounded-md bg-coral text-white text-base font-semibold hover:bg-coral-deep transition-colors"
              >
                Open Dashboard — Build 3 CVs free →
              </Link>
              <p className="text-xs text-plum-soft mt-2">3 free CVs (without AI), then $15/month for AI and unlimited CVs.</p>
            </>
          }
          signedIn={
            <>
              <Link
                href="/dashboard"
                className="inline-block px-7 py-3.5 rounded-md bg-coral text-white text-base font-semibold hover:bg-coral-deep transition-colors"
              >
                Open dashboard →
              </Link>
              <p className="text-xs text-plum-soft mt-2">{SIGNED_IN_OFFER_NOTE}</p>
            </>
          }
        />
      </div>
    </header>
  );
}

// ── 2. Price trap ────────────────────────────────────────────────────────────
export function CvMasterPriceTrap() {
  return (
    <section className="mb-10 rounded-xl border border-peach bg-white p-6 sm:p-8" aria-labelledby="price-trap-title">
      <h2 id="price-trap-title" className="text-xl sm:text-2xl font-semibold tracking-tight text-plum mb-3">
        No download paywall
      </h2>
      <p className="text-base text-plum-soft leading-relaxed max-w-3xl">
        Some CV builders let you write for free and then charge to download what you made.
        AlmiCV tells you the price before you start.
      </p>
      <p className="mt-3 text-base text-plum leading-relaxed max-w-3xl font-medium">
        AlmiCV gives you 3 CVs free (without AI), then charges $15 flat per month for AI and unlimited CVs. No download walls. No tricks. We want you to
        stay because we&apos;re good — not because you&apos;re trapped.
      </p>
    </section>
  );
}

// ── 3. The invisible gate ────────────────────────────────────────────────────
export function CvMasterInvisibleGate() {
  return (
    <section className="mb-10" aria-labelledby="invisible-gate-title">
      <h2 id="invisible-gate-title" className="text-xl sm:text-2xl font-semibold tracking-tight text-plum mb-3">
        The invisible gate
      </h2>
      <p className="text-base text-plum-soft leading-relaxed max-w-3xl">
        Many large employers put your CV through ATS software before a person reads
        it, and a CV that the software reads cleanly keeps all of your content in view.
      </p>
      <p className="mt-3 text-base text-plum-soft leading-relaxed max-w-3xl">
        AlmiCV ends the guessing. Our check looks at the structure and the key words of your
        CV and shows you what is missing, so you can fix it before you apply.
      </p>
    </section>
  );
}

// ── 4. Features ──────────────────────────────────────────────────────────────
const FEATURES: ReadonlyArray<{ title: string; body: string }> = [
  {
    title: "An ATS check that shows what to fix",
    body: "Checks on your document's structure (keywords, action verbs, format and length), so the software can read it. It checks your CV; it cannot predict an employer's decision.",
  },
  {
    title: "AI that sounds like you — only sharper",
    body: "It rewrites weak lines in your own voice. “Managed a team” becomes “Led a team of 8 to deliver features ahead of schedule.” No robotic filler.",
  },
  {
    title: "Unlimited tailoring",
    body: "A CV written for one posting matches it better. Pro gives you unlimited CVs, so you can make one for every job.",
  },
  {
    title: "Built for the systems you'll actually face",
    body: "Clean layouts with real text and plain headings, which ATS software can read.",
  },
];

export function CvMasterFeatures() {
  return (
    <section className="mb-12" aria-labelledby="features-title">
      <h2 id="features-title" className="text-xl sm:text-2xl font-semibold tracking-tight text-plum mb-5">
        What your CV needs for the ATS
      </h2>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {FEATURES.map((f) => (
          <li key={f.title} className="rounded-lg border border-peach bg-white p-5">
            <p className="font-semibold text-plum mb-1.5">{f.title}</p>
            <p className="text-sm text-plum-soft leading-relaxed">{f.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── 6. Pricing ───────────────────────────────────────────────────────────────
const PRICING_ROWS: ReadonlyArray<{ feature: string; pro: string }> = [
  { feature: "CVs you can store", pro: "Unlimited" },
  { feature: "AI assists", pro: "Unlimited" },
  { feature: "Premium layouts", pro: "All layouts open" },
  { feature: "Translation", pro: `${TRANSLATOR_LANGUAGE_COUNT} languages` }, // RR-495: said "8 major languages"; the translator offers every CV language
  { feature: "Interview prep", pro: "Custom question generator" },
  { feature: "Billing", pro: "3 free CVs (without AI), then $15/mo — cancel anytime" },
];

export function CvMasterPricing() {
  return (
    <section className="mb-12" aria-labelledby="pricing-title">
      <h2 id="pricing-title" className="text-xl sm:text-2xl font-semibold tracking-tight text-plum mb-5">
        Simple pricing — one plan, $15/mo
      </h2>
      <div className="overflow-x-auto rounded-xl border border-peach bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-peach text-left">
              <th className="px-4 py-3 font-semibold text-plum">Feature</th>
              <th className="px-4 py-3 font-semibold text-plum">Pro ($15/mo)</th>
            </tr>
          </thead>
          <tbody>
            {PRICING_ROWS.map((row) => (
              <tr key={row.feature} className="border-b border-peach/60 last:border-0">
                <td className="px-4 py-3 text-plum font-medium">{row.feature}</td>
                <td className="px-4 py-3 text-plum-soft">{row.pro}</td>
                              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── 7. FAQ ───────────────────────────────────────────────────────────────────
export type FaqItem = { q: string; a: string };

const MASTER_FAQ: ReadonlyArray<FaqItem> = [
  {
    q: "Will AlmiCV get my CV past company tracking software?",
    a: "It scores your CV the way modern ATS software does and shows you exactly what to fix — starting with the biggest filter: matching your job title to the role.",
  },
  {
    q: "Is there a free plan?",
    a: "Yes: 3 CVs free, with every template and a PDF download with no watermark, no card needed. AI and unlimited CVs are a flat $15/month — no hidden download walls, no weekly renewals. Cancel any time.",
  },
  {
    q: "Will the AI make my CV sound robotic?",
    a: "No. It sharpens your own sentences instead of replacing them with generic blocks. You keep full control of your own voice.",
  },
];

// `extra` lets a page prepend its own LOCALIZED Q&A (e.g. a country-specific
// question) ahead of the shared master questions. The FAQPage JSON-LD covers the
// combined set.
export function CvMasterFaq({ extra = [] }: { extra?: ReadonlyArray<FaqItem> }) {
  const items = [...extra, ...MASTER_FAQ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.q,
      acceptedAnswer: { "@type": "Answer", text: it.a },
    })),
  };
  return (
    <section className="mb-12" aria-labelledby="faq-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJsonSafe(jsonLd) }} />
      <h2 id="faq-title" className="text-xl sm:text-2xl font-semibold tracking-tight text-plum mb-5">
        Questions answered
      </h2>
      <dl className="space-y-4 max-w-3xl">
        {items.map((it) => (
          <div key={it.q} className="rounded-lg border border-peach bg-white p-5">
            <dt className="font-semibold text-plum mb-1.5">{it.q}</dt>
            <dd className="text-sm text-plum-soft leading-relaxed">{it.a}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// ── 8. Shamool pledge line ───────────────────────────────────────────────────
// Master footer line — sits above the global black/gold <Footer/> chrome.
export function CvMasterShamool() {
  return (
    <section className="mb-10 rounded-xl border border-peach bg-cream-soft p-6 sm:p-8 text-center" aria-label="Shamool Foundation pledge">
      <p className="text-sm sm:text-base text-plum leading-relaxed max-w-3xl mx-auto">
        <span className="font-semibold">25% of our sales go to the Shamool Foundation in Lahore</span> —
        funding free education, learning materials, and daily meals for underprivileged
        children. Your immediate action can change the life of a child.
      </p>
    </section>
  );
}
