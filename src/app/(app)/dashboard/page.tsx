import Link from "next/link";
import {
  ArrowRight,
  FileText,
  MessageCircleQuestion,
  Plus,
  Sparkles,
} from "lucide-react";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { listResumes } from "@/lib/resume-actions";
import { DashboardCard } from "@/components/dashboard/DashboardCard";
import { JobSitesPanel } from "@/components/dashboard/JobSitesPanel";
import { ChatLauncher } from "@/components/chat/ChatLauncher";
import { LimitWatcher } from "@/components/billing/LimitWatcher";
import { ReviewCard } from "@/components/reviews/ReviewCard";
import {
  getUserPlan,
  hasFullAccess,
  PLAN_DISPLAY_NAME,
} from "@/lib/billing/plans";
import {
  extractCountry,
  fetchJobSitesForCountry,
  type JobSite,
} from "@/lib/job-sites";
import { isOwner } from "@/lib/owner";
import type { CVData } from "@/lib/cv-types";

const ISO_TO_NAME: Record<string, string> = {
  IS: "Iceland",
  DK: "Denmark",
  US: "United States",
  GB: "United Kingdom",
  PK: "Pakistan",
};

const RTF = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function relativeTime(date: Date) {
  const diffSec = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 60) return RTF.format(diffSec, "second");
  if (abs < 3600) return RTF.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return RTF.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86400 * 30) return RTF.format(Math.round(diffSec / 86400), "day");
  if (abs < 86400 * 365) return RTF.format(Math.round(diffSec / (86400 * 30)), "month");
  return RTF.format(Math.round(diffSec / (86400 * 365)), "year");
}

export default async function DashboardPage() {
  const user = await requireUser();
  const resumes = await listResumes();
  // GATE: drives the plan pill and the "Upgrade to Pro" CTA. hasFullAccess, so
  // the owner is not shown an upgrade prompt for their own product.
  const isPro = hasFullAccess(user);
  const owner = isOwner(user.email);
  const planLabel = PLAN_DISPLAY_NAME[getUserPlan(user)];

  const mostRecentLocation = (resumes[0]?.data as CVData | undefined)?.basics
    ?.location;
  const countryIso = extractCountry(mostRecentLocation);
  const countryLabel = countryIso ? ISO_TO_NAME[countryIso] : undefined;
  let jobSites: JobSite[] = [];
  if (countryIso) {
    try {
      jobSites = await fetchJobSitesForCountry(countryIso);
    } catch (err) {
      console.warn("[dashboard] job-sites fetch threw:", err);
    }
  }

  return (
    <div className="space-y-8">
      <section>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
              isPro
                ? "bg-coral/15 text-coral-deep"
                : "bg-mint/20 text-[#0F4A42]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {owner ? "Owner — full access" : isPro ? "Pro plan" : "No active plan"}
          </span>
          {!isPro && (
            <Link
              href="/pricing"
              className="inline-flex items-center gap-1.5 rounded-pill bg-coral px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-coral-deep focus:outline-none focus:ring-4 focus:ring-coral/30"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Upgrade to Pro
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
        <h1 className="mt-4 text-4xl text-plum md:text-5xl">
          Welcome back, {user.name.split(" ")[0]}.
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-plum-soft">
          Your CV workspace. Pick a template, fill in your story, and ship something polished.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-peach/40 bg-white p-6 shadow-warm-card">
          <p className="text-xs font-medium uppercase tracking-widest text-coral">Your CVs</p>
          <p className="mt-3 font-display text-4xl font-medium text-plum">{resumes.length}</p>
        </div>
        {isPro ? (
          <div className="rounded-2xl border border-peach/40 bg-white p-6 shadow-warm-card">
            <p className="text-xs font-medium uppercase tracking-widest text-coral">Plan</p>
            <p className="mt-3 font-display text-4xl font-medium text-plum">
              {planLabel}
            </p>
          </div>
        ) : (
          <Link
            href="/pricing"
            className="group flex flex-col rounded-2xl border border-peach/40 bg-white p-6 shadow-warm-card transition-colors hover:border-coral/40"
          >
            <p className="text-xs font-medium uppercase tracking-widest text-coral">Plan</p>
            <p className="mt-3 font-display text-4xl font-medium text-plum">
              Free
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-coral transition-colors group-hover:text-coral-deep">
              Upgrade
              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </p>
          </Link>
        )}
        <Link
          href="/interview-prep"
          className="group flex flex-col rounded-2xl border border-lavender/40 bg-lavender-soft p-6 shadow-warm-card transition-colors hover:border-coral/40"
        >
          <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-widest text-coral">
            <MessageCircleQuestion className="h-3.5 w-3.5" />
            Interview Prep
          </p>
          <p className="mt-3 font-display text-2xl font-medium text-plum">
            12 Qs, tailored
          </p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-plum-soft transition-colors group-hover:text-coral-deep">
            Practice with AI
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </p>
        </Link>
      </section>

      <section className="rounded-2xl border border-peach/40 bg-white p-8 shadow-warm-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl text-plum">Your CVs</h2>
            <p className="mt-2 text-sm text-plum-soft">Start with a brand-quality template.</p>
          </div>
          <Link
            href="/cv/new?template=classic-serif"
            className="inline-flex items-center justify-center gap-2 rounded-pill bg-coral px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-coral-deep focus:outline-none focus:ring-4 focus:ring-coral/30"
          >
            <Plus className="h-4 w-4" />
            New CV
          </Link>
          <Link
            href="/cv/import"
            className="inline-flex items-center justify-center gap-2 rounded-pill border border-plum/15 px-5 py-2.5 text-sm font-medium text-plum transition-colors hover:bg-cream-soft focus:outline-none focus:ring-2 focus:ring-plum/15"
          >
            Import a CV or LinkedIn PDF
          </Link>
        </div>

        {resumes.length === 0 ? (
          <div className="mt-8 rounded-2xl border-2 border-dashed border-peach p-10 text-center sm:p-12">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-coral/10">
              <FileText className="h-6 w-6 text-coral" />
            </div>
            <h3 className="mt-4 text-xl text-plum">No CVs yet</h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-plum-soft">
              Start with Classic Serif — fill in your story, and your CV updates live.
            </p>
            <Link
              href="/cv/new?template=classic-serif"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-pill bg-coral px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-coral-deep focus:outline-none focus:ring-4 focus:ring-coral/30"
            >
              Start your first CV
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {resumes.map((resume) => (
              <DashboardCard
                key={resume.id}
                resumeId={resume.id}
                title={resume.title}
                templateSlug={resume.template ?? "classic-serif"}
                data={(resume.data ?? {}) as CVData}
                editedLabel={`Edited ${relativeTime(resume.updatedAt)}`}
              />
            ))}
          </div>
        )}
      </section>

      <JobSitesPanel sites={jobSites} country={countryLabel} />

      <ReviewCard />

      <ChatLauncher />

      <Suspense fallback={null}>
        <LimitWatcher />
      </Suspense>
    </div>
  );
}
