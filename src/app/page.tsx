import Link from "next/link";
import { ArrowRight, Check, ShieldCheck, Mic, LayoutTemplate, Zap } from "lucide-react";
import { Footer } from "@/components/footer";
import { HeroPreview } from "@/components/hero-preview";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isBillingEnabled, getUserPlan } from "@/lib/billing/plans";
import { getOfferState, offerHeading, offerLine, type OfferState } from "@/lib/billing/offer-for";
// RR-400: the 12 newest templates as plain data (scripts/gen-template-showcase.mts,
// run in prebuild). Importing template-registry here made all ~250 "use client"
// templates client references of the home page and shipped them on every visit.
import SHOWCASE from "@/components/templates/showcase.generated.json";
type ShowcaseTemplate = { slug: string; name: string };
import { LazyCVPreview } from "@/components/templates/LazyCVPreview";
import { SiteHeader } from "@/components/site-header";
import { CountryFormatsSection } from "@/components/country-formats-section";
import { TRANSLATOR_LANGUAGE_COUNT } from "@/lib/cv/cv-languages";
import { PricingClient } from "@/app/pricing/pricing-client";
import type { Metadata } from "next";

// Daily ISR (was hourly; cost fix Oct 2026) — admin upload action revalidates / via revalidatePath()
// for faster cache busting after a new batch lands.
export const revalidate = 86400;

// SEO from AlmiCV_Page_Copy_v1.md. Layout sets a plain `title` (no template),
// so this string fully replaces it — no double-brand suffix.
const HOME_TITLE = "AI Resume Builder with an ATS Check | AlmiCV";
const HOME_DESC =
  "AI resume builder with an ATS check score. 3 free CVs (without AI), then $12/month for AI and unlimited CVs. No download traps, no watermark. Build your CV now.";

export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESC,
  openGraph: { title: HOME_TITLE, description: HOME_DESC, type: "website" },
  twitter: { card: "summary_large_image", title: HOME_TITLE, description: HOME_DESC },
  alternates: { canonical: "https://almicv.almiworld.com" },
};

// One primary CTA, repeated down the page (per the copy spec).
const CTA_LABEL = "Build 3 CVs free";

// Honest trust statements (no invented numbers/reviews) — from the copy.
const TRUST = [
  "An ATS check that shows what to fix",
  "AI that keeps your voice — never robotic filler",
  "$12/mo flat — no download paywall",
  "Unlimited CVs — one tailored for every job",
];

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: "Check your CV against the ATS basics",
    body: "An ATS check score on every CV: keywords, action verbs, format and length, with what to fix first. It checks your document; no tool can promise an employer's decision.",
  },
  {
    icon: Mic,
    title: "AI that sounds like you — only sharper",
    body: "Our AI resume builder rewrites weak lines into strong ones — “Managed a team” becomes “Led a team of 8 to deliver X early” — while keeping your voice. No generic filler that screams “AI wrote this.”",
  },
  {
    icon: LayoutTemplate,
    title: "ATS-friendly resume templates",
    body: "Clean templates that applicant-tracking software can read, and that look good to the person who reads them next. Edit live, see it change instantly."
  },
  {
    icon: Zap,
    title: "Unlimited CVs — one for every job",
    body: "Match each CV to its posting. On Pro, that's unlimited. Many big builders give free users only a plain-text or branded file and put the PDF behind a paid trial that renews by itself (checked 18 December 2026). Here your first 3 CVs download free as PDF and Word, with no watermark.",
  },
];

const STEPS = [
  {
    n: 1,
    title: "Pick a resume template",
    body: "Clean layouts that ATS software can read."
  },
  {
    n: 2,
    title: "Write with AI",
    body: "Every line sharpened, your voice kept. Edit live.",
  },
  {
    n: 3,
    title: "Check your ATS score",
    body: "See what's holding you back, fix it, and export when it says you're ready.",
  },
];

const FAQS = [
  {
    q: "Will AlmiCV get my resume past the ATS?",
    a: "No tool can promise that, because every employer sets up its software differently. AlmiCV's ATS check scores the structure of your CV (keywords, action verbs, format and length) and shows you what to fix, starting with the exact job title from the posting.",
  },
  {
    q: "Is AlmiCV free?",
    a: "Yes, for 3 CVs: every template, PDF and Word downloads with no watermark, the job keyword match, and no card needed. AI writing, scoring and tailoring, and unlimited CVs, are in the $12/month plan. Cancel any time. No download paywall, no weekly-billing trick.",
  },
  {
    q: "What does AlmiCV cost after the free CVs?",
    a: "$12/month, flat, for AI and unlimited CVs. Many big builders put the PDF behind a paid trial that renews by itself; here downloads are never charged. Cancel any time, or take one month only: $12 once, and it ends by itself.",
  },
  {
    q: "Will the AI make my resume sound generic?",
    a: "It works from your own words, and you accept or change every line.",
  },
  {
    q: "Can I make a different CV for each job?",
    a: "Yes. On Pro it is unlimited. The free job match shows which key words from the posting are missing from your CV.",
  },
  {
    q: "Can I import my old CV or my LinkedIn profile?",
    a: "Yes. Upload a PDF, a Word file or the PDF that LinkedIn saves for you. We fill in the fields, you check them. The file is read once and not stored.",
  },
  {
    q: "Can I make a CV in Arabic or Urdu?",
    a: `Yes. Headings and reading direction change with the CV language, and the PDF and Word files read right to left. On Pro, the AI translates your CV into ${TRANSLATOR_LANGUAGE_COUNT} languages; please have a speaker check the result.`,
  },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  const isLoggedIn = Boolean(user);

  const showcaseTemplates: ShowcaseTemplate[] = SHOWCASE;

  let currentPlan: "FREE" | "PRO_MONTHLY" | "PRO_YEARLY" = "FREE";
  if (user) {
    const u = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        subscriptionStatus: true,
        subscriptionCurrentPeriodEnd: true,
        subscriptionPlan: true,
        compProUntil: true,
      },
    });
    if (u) currentPlan = getUserPlan(u);
  }
  // RR-495: the offer lines say this visitor's own state (a Pro account or a used-up free allowance is never offered "3 free CVs")
  const offer = await getOfferState();

  return (
    <main>
      <SiteHeader isLoggedIn={isLoggedIn} />
      <HeroSection isLoggedIn={isLoggedIn} offer={offer} />
      <TrustBar />
      <ProblemSection />
      <BenefitsSection />
      <Section className="bg-cream py-24">
        <Container>
          <CountryFormatsSection isLoggedIn={isLoggedIn} />
        </Container>
      </Section>
      <TemplatesShowcaseSection templates={showcaseTemplates} isLoggedIn={isLoggedIn} />
      <HowItWorksSection />
      <PricingSection
        isLoggedIn={isLoggedIn}
        currentPlan={currentPlan}
        billingEnabled={isBillingEnabled()}
        offer={offer}
      />
      <FAQSection />
      <FinalCTASection isLoggedIn={isLoggedIn} />
      <Footer />
    </main>
  );
}

// The single primary CTA, reused everywhere. Anonymous → signup; logged-in →
// dashboard (the "build" intent still lands them where they create a CV).
function PrimaryCTA({
  isLoggedIn,
  className,
}: {
  isLoggedIn: boolean;
  className?: string;
}) {
  const href = isLoggedIn ? "/dashboard" : "/signup";
  const label = isLoggedIn ? "Open dashboard" : CTA_LABEL;
  return (
    <Link
      href={href}
      className={
        "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-pill bg-coral-deep px-6 py-3 text-sm font-semibold text-white shadow-warm-card transition hover:-translate-y-0.5 hover:bg-coral-ink focus:outline-none focus:ring-4 focus:ring-coral/30 " +
        (className ?? "")
      }
    >
      {label}
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

function HeroSection({ isLoggedIn, offer }: { isLoggedIn: boolean; offer: OfferState }) {
  return (
    <Section className="relative isolate overflow-hidden bg-gradient-to-br from-cream via-cream to-peach pt-20 pb-28 md:min-h-[600px]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-10 -right-10 z-0 h-96 w-96 rounded-full bg-coral/25 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-10 -left-10 z-0 h-80 w-80 rounded-full bg-mint/20 blur-3xl"
      />
      <Container>
        <div className="relative z-10 grid items-center gap-12 md:grid-cols-2">
          <div>
            <h1 className="text-sm font-semibold uppercase tracking-wide text-coral-deep">
              AI Resume Builder with an ATS Check
            </h1>
            <p className="mt-3 max-w-xl text-balance text-5xl font-medium leading-[1.05] text-plum lg:text-6xl xl:text-7xl">
              The CV that helps you get{" "}
              <span className="text-coral-deep">the interview.</span>
            </p>
            <p className="mt-6 max-w-md text-lg text-plum-soft">
              Many employers sort resumes with applicant-tracking software (an
              ATS) before a person reads them, and a CV the software cannot read
              well can be passed over. AlmiCV is the AI
              resume builder that helps: an ATS check score, the exact
              keywords recruiters search for, and AI that sharpens your words
              without erasing your <em>voice</em>.
            </p>
            <div className="mt-10">
              <PrimaryCTA isLoggedIn={isLoggedIn} />
            </div>
            <p className="mt-5 text-sm text-plum-faint">
              {offer.kind === "signed-out"
                ? "3 free CVs without AI first, then $12/month for AI and unlimited CVs; cancel anytime."
                : offerLine(offer)}{" "}
              No download traps. No weekly-billing tricks.
            </p>
          </div>
          <HeroPreview />
        </div>
      </Container>
    </Section>
  );
}

function TrustBar() {
  return (
    <Section className="border-y border-peach/40 bg-cream-soft py-8">
      <Container>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-3 text-sm text-plum-soft sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map((t) => (
            <li key={t} className="flex items-start gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

// PROBLEM — Problem / Agitate / Solve.
function ProblemSection() {
  return (
    <Section className="bg-cream py-24">
      <Container>
        <div className="mx-auto max-w-3xl">
          <h2 className="text-balance text-4xl font-medium leading-tight text-plum">
            A good CV can still be lost if the software cannot read it.
          </h2>
          <p className="mt-6 text-lg leading-8 text-plum-soft">
            What actually happens after you hit “apply” is quieter. An Applicant
            Tracking System (ATS) parses your resume into fields, and a CV that
            parses badly turns into a half-empty profile a recruiter never sees
            the best of. Screening questions filter on your answers alone. And a
            recruiter&apos;s first pass is a skim, not a read. None of it emails
            you the reason.
          </p>
          <p className="mt-4 text-lg leading-8 text-plum-soft">
            The good news is that this part is fixable. Many large employers
            put your CV through ATS software before a person reads it, and a CV
            that the software reads cleanly keeps all of your content in view.
          </p>
          <p className="mt-4 text-lg leading-8 text-plum-soft">
            AlmiCV ends the guessing. Our ATS check looks at the structure and
            the key words of your CV, shows you what is missing, and helps you
            fix it before you apply.
          </p>
        </div>
      </Container>
    </Section>
  );
}

// BENEFITS — 4 cards, benefit + the pain it kills.
function BenefitsSection() {
  return (
    <Section className="bg-gradient-to-b from-cream to-peach/30 py-24">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance text-4xl text-plum">
            Everything your CV needs, in one place.
          </h2>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="rounded-2xl border border-peach/40 bg-white p-7 shadow-warm-card"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-coral/10 text-coral-deep">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-xl font-semibold text-plum">
                  {b.title}
                </h3>
                <p className="mt-2 text-plum-soft">{b.body}</p>
              </div>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}

// Real product imagery (template renders, not stock) — visual proof for the
// "Look the part / premium templates" benefit.
function TemplatesShowcaseSection({
  templates,
  isLoggedIn,
}: {
  templates: ShowcaseTemplate[];
  isLoggedIn: boolean;
}) {
  if (templates.length === 0) return null;
  return (
    <Section className="bg-peach/30 py-24">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-4xl text-plum">ATS-friendly resume templates.</h2>
          <p className="mt-4 text-plum-soft">
            Clean designs that read well — for the ATS software and the
            human.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 lg:gap-4">
          {templates.map((t) => {
            const href = isLoggedIn
              ? `/cv/new?template=${t.slug}`
              : `/signup?intent=template&template=${t.slug}`;
            return (
              <Link
                key={t.slug}
                href={href}
                className="group block overflow-hidden rounded-xl border border-peach/30 bg-white shadow-warm-card transition-transform hover:-translate-y-0.5"
                aria-label={`Use the ${t.name} template`}
              >
                <div className="bg-plum/5">
                  <LazyCVPreview slug={t.slug} width={200} className="mx-auto" />
                </div>
                <div className="border-t border-peach/30 px-2 py-2">
                  <p className="truncate text-xs font-medium text-plum">
                    {t.name}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            href="/templates"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-pill px-5 py-3 text-sm font-semibold text-coral-deep transition hover:text-coral-ink focus:outline-none focus:ring-4 focus:ring-coral/20"
          >
            Browse all templates
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Container>
    </Section>
  );
}

// HOW IT WORKS — 3 steps.
function HowItWorksSection() {
  return (
    <Section className="bg-cream py-24">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-balance text-4xl text-plum">
            Three steps to an ATS-ready resume.
          </h2>
        </div>
        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.n}>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-coral-deep font-display text-xl font-medium text-white">
                {step.n}
              </div>
              <h3 className="mt-5 text-2xl text-plum">{step.title}</h3>
              <p className="mt-3 text-plum-soft">{step.body}</p>
            </div>
          ))}
        </div>
      </Container>
    </Section>
  );
}

function PricingSection({
  isLoggedIn,
  currentPlan,
  billingEnabled,
  offer,
}: {
  isLoggedIn: boolean;
  currentPlan: "FREE" | "PRO_MONTHLY" | "PRO_YEARLY";
  billingEnabled: boolean;
  offer: OfferState;
}) {
  return (
    <Section className="bg-gradient-to-b from-cream to-peach/30 py-24">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance font-display text-4xl text-plum md:text-5xl">
            {offerHeading(offer)}
          </h2>
          <p className="mt-3 text-base leading-7 text-plum-soft">
            {offer.kind === "full"
              ? "Every template, PDF and Word downloads with no watermark, full AI and the ATS check, with unlimited CVs."
              : "The first 3 CVs of an account are free: every template, PDF and Word downloads with no watermark, no card. $12/month adds full AI and the ATS check, with unlimited CVs."}{" "}We charge $12, flat, with no download paywall and no tricks —
            because we&apos;d rather you stayed for being good than for being
            trapped.
          </p>
        </div>
        <div className="mt-10">
          <PricingClient
            isLoggedIn={isLoggedIn}
            currentPlan={currentPlan}
            billingEnabled={billingEnabled}
          />
        </div>
        <p className="mt-8 text-center text-sm text-plum-faint">
          {offerLine(offer)} Cancel anytime. No hidden fees.
        </p>
      </Container>
    </Section>
  );
}

function FAQSection() {
  return (
    <Section className="bg-cream py-24">
      <Container>
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center text-4xl text-plum">Questions, answered.</h2>
          <div className="mt-10 space-y-4">
            {FAQS.map((f) => (
              <div
                key={f.q}
                className="rounded-2xl border border-peach/40 bg-white p-6 shadow-warm-card"
              >
                <h3 className="text-lg font-semibold text-plum">{f.q}</h3>
                <p className="mt-2 text-plum-soft">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}

function FinalCTASection({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <Section className="bg-plum py-28">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-balance text-4xl font-medium leading-tight text-cream md:text-5xl">
            Stop letting a parsing error decide your future.
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-cream/70">
            Build a CV that software can read and people want to read.
          </p>
          <div className="mt-10 flex justify-center">
            <PrimaryCTA isLoggedIn={isLoggedIn} />
          </div>
        </div>
      </Container>
    </Section>
  );
}
