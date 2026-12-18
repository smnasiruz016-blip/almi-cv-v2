import Link from "next/link";
import { TemplateCta } from "@/components/signed-in-hint";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getRoleBySlug, JOB_ROLES } from "@/lib/roles";
import { suggestTemplate, TEMPLATES } from "@/components/templates/template-registry";
import { CVPreview } from "@/components/templates/CVPreview";
import { getRoleCvContent, hasRoleCvContent } from "@/lib/role-cv-content";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/footer";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import {
  CvMasterPriceTrap,
  CvMasterInvisibleGate,
  CvMasterFeatures,
  CvMasterPricing,
  CvMasterFaq,
  CvMasterShamool,
  type FaqItem,
} from "@/components/cv-master";

// PNG sunset: this page used to render PNG screenshots from TemplateImage
// rows. Now it renders a live React preview of the template that
// suggestTemplate() picks for the role. Every JOB_ROLES entry gets a
// real hub (no more thin-content guard — every page has a full A4
// preview + role-tailored copy + CTA), so generateStaticParams returns
// the full 263.

// COST FIX (Oct 2026): fully static. Every JOB_ROLES hub is prerendered at
// build (generateStaticParams below), never revalidated, and an unknown slug is
// a cheap 404 (dynamicParams = false) — no on-demand render, no ISR write.
// This replaces the "bounded on demand" shape described below: each first
// request of a hub used to be an ISR write, and bots asked for all of them.
export const revalidate = false;

// HISTORY — BOUNDED ON DEMAND, NOT PRERENDERED (superseded Oct 2026).
//
// Until the session read was removed above, this route was dynamic, so the
// generateStaticParams below never ran and `revalidate` never took effect.
// Removing the read made both live at once, and the route immediately began
// prerendering all 514 hubs: +87 MB of build artifacts and +8.6s of static
// generation, measured in #99 and rejected.
//
// Returning [] keeps the caching and drops the prerender: each hub renders on
// its first request and is then cached for an hour, the same shape the
// role x country grid uses. dynamicParams must be true for that to be allowed;
// an unknown slug still 404s, just at request time instead of build time —
// getRoleBySlug returns undefined and the component calls notFound().
export async function generateStaticParams() {
  return JOB_ROLES.map((r) => ({ roleSlug: r.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ roleSlug: string }>;
}) {
  const { roleSlug } = await params;
  const role = getRoleBySlug(roleSlug);
  if (!role) return { title: "CV templates · AlmiCV" };
  const title = `${role.name} CV Template — ATS-Ready · AlmiCV`;
  const description = `Start your ${role.name} CV in under a minute with an ATS-ready template. AI writing and an ATS check on the $12 plan. 3 free CVs (without AI), then $12/mo for AI.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
    alternates: { canonical: `https://almicv.almiworld.com/templates/role/${role.slug}` },
    // RR-461: a hub without its own role content is the shared template only, so it is not indexed (and not in the sitemap).
    ...(hasRoleCvContent(role.slug) ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function RoleHubPage({
  params,
}: {
  params: Promise<{ roleSlug: string }>;
}) {
  // COST FIX (26 Aug): this route no longer reads the session.
  //
  // Reading it opted the route out of Next's full route cache, so `revalidate`
  // never took effect and every crawl of every URL here was a fresh render. The
  // #99 measurement put that at 15,362 of 15,858 submitted URLs; after waves 1-3
  // the grid alone is 45,568. /jobs/[country] has always passed isLoggedIn={false}
  // for exactly this reason.
  //
  // The trade-off, accepted deliberately: the header and CTA render their
  // logged-out variant for everyone, including signed-in visitors. A client-side
  // session check to restore personalisation is NOT in this PR.
  const { roleSlug } = await params;
  const role = getRoleBySlug(roleSlug);
  if (!role) notFound();

  const layout = suggestTemplate({ roleSlug });
  const isLoggedIn = false;
  // RR-461: the CTA switches to "Use this template" for a signed-in visitor after mount (TemplateCta).

  // Localized FAQ — REAL sourced role data ahead of the shared master FAQ.
  const roleContent = getRoleCvContent(role.slug);
  const localizedFaq: FaqItem[] = roleContent
    ? [{
        q: `What should a ${role.name} CV include?`,
        a: `${roleContent.include} ${roleContent.length}`,
      }]
    : [];

  return (
    <main>
      <SiteHeader isLoggedIn={isLoggedIn} />

      <Section className="bg-cream-soft py-14">
        <Container>
          <header className="mb-10 max-w-2xl">
            <Link
              href="/templates"
              className="inline-flex items-center gap-1.5 text-sm text-plum-soft transition-colors hover:text-plum"
            >
              <ArrowLeft className="h-4 w-4" />
              All templates
            </Link>
            <h1 className="mt-4 text-balance font-display text-4xl text-plum md:text-5xl">
              {role.name} CV template
            </h1>
            <p className="mt-4 text-lg text-plum-soft">
              Built for {role.name.toLowerCase()} roles in {role.sector}.
              {" "}
              <span className="text-plum">
                {layout.name}
              </span>{" "}
              is the layout we recommend — {layout.description}
            </p>
            <p className="mt-4 text-base text-plum-soft">
              Many employers sort {role.name.toLowerCase()} CVs with applicant-tracking
              software (an ATS) before a person reads them. A clear layout and the words
              from the posting give your CV the best start.
            </p>
          </header>

          <div className="grid items-start gap-10 md:grid-cols-[420px_1fr]">
            <div className="rounded-2xl border border-peach/40 bg-white p-3 shadow-warm-card">
              <CVPreview slug={layout.slug} width={394} />
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl border border-peach/40 bg-white p-6 shadow-warm-card">
                <p className="text-xs font-semibold uppercase tracking-wider text-plum-soft">
                  Recommended layout
                </p>
                <h2 className="mt-1 font-display text-2xl text-plum">
                  {layout.name}
                </h2>
                <p className="mt-3 text-sm text-plum-soft">
                  {layout.description}
                </p>
                <TemplateCta
                  template={layout.slug}
                  className="mt-5 inline-flex items-center gap-2 rounded-pill bg-coral px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-coral-deep"
                />
              </div>

              <div className="rounded-2xl border border-plum/10 bg-white p-6">
                <p className="text-sm font-semibold text-plum">
                  Want a different look?
                </p>
                <p className="mt-1 text-sm text-plum-soft">
                  Browse all {TEMPLATES.length} templates and pick any layout — every one is
                  ATS-safe, A4-print-ready, and included in the subscription.
                </p>
                <Link
                  href="/templates"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-coral hover:text-coral-deep"
                >
                  See all templates →
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {roleContent && (
        <Section className="bg-white py-14">
          <Container>
            <div className="max-w-3xl">
              <h2 className="font-display text-3xl text-plum">What a {role.name} CV needs</h2>
              <p className="mt-4 text-base leading-7 text-plum-soft">{roleContent.include}</p>
              <p className="mt-3 text-base leading-7 text-plum-soft">{roleContent.length}</p>
            </div>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {([
                ["Hard skills to show", roleContent.hardSkills],
                ["Soft skills to show", roleContent.softSkills],
                ["Keywords from postings", roleContent.atsKeywords],
              ] as const).map(([title, items]) => (
                <div key={title} className="rounded-2xl border border-plum/10 bg-cream-soft p-5">
                  <h3 className="text-sm font-semibold text-plum">{title}</h3>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {items.map((x) => (
                      <li key={x} className="rounded-pill border border-plum/10 bg-white px-3 py-1 text-sm text-plum-soft">{x}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-6 max-w-3xl text-base leading-7 text-plum-soft">{roleContent.atsNote}</p>
          </Container>
        </Section>
      )}

      {/* MASTER copy — price trap, gate, features, pricing, FAQ, Shamool */}
      <div className="bg-cream">
        <div className="mx-auto w-full max-w-5xl px-6 py-16">
          <CvMasterPriceTrap />
          <CvMasterInvisibleGate />
          <CvMasterFeatures />
          <CvMasterPricing />
          <CvMasterFaq extra={localizedFaq} />
          <CvMasterShamool />
        </div>
      </div>

      <Footer />
    </main>
  );
}
