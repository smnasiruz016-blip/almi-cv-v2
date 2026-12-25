import type { Metadata } from "next";
import { ScoreClient } from "./score-client";
import { JobMatch } from "@/components/ats/JobMatch";
import { SiteHeader } from "@/components/site-header";
import { Footer } from "@/components/footer";

export const metadata: Metadata = {
  title: "Resume Score Checker · AlmiCV",
  description:
    "Free: compare your CV with a job description and see the missing key words. An AI score from 0 to 100 is in the $15/month plan. Cancel anytime.",
  openGraph: {
    title: "Resume Score Checker · AlmiCV",
    description:
      "Paste your CV and a job description, and see which key words are missing. Free, in your browser.",
    type: "website",
  },
  alternates: { canonical: "https://almicv.almiworld.com/resume-score" },
};

export default function ResumeScorePage() {
  // RR-398: the site header (AlmiWorld bar with Home + AlmiCV's own nav) and the AlmiWorld footer, as on every page.
  return (
    <>
    <SiteHeader isLoggedIn={false} />
    <main className="min-h-screen bg-cream-soft">
      <section className="mx-auto w-full max-w-2xl px-6 pb-20 pt-14 md:pt-20">
        <header className="text-center">
          <h1 className="text-4xl font-semibold tracking-tight text-plum md:text-5xl">
            Resume Score Checker
          </h1>
        </header>

        <section aria-labelledby="free-match" className="mt-10">
          <h2 id="free-match" className="text-2xl font-semibold text-plum">Free: match your CV to a job</h2>
          <p className="mb-4 mt-2 text-base leading-7 text-plum-soft">See which key words from the posting are missing from your CV.</p>
          <JobMatch />
        </section>

        <header className="mt-16 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-coral-soft/50 px-3 py-1 text-xs font-medium text-coral-deep">
            ✨ Included in the $15/month plan
          </span>
          <h2 className="mt-4 text-2xl font-semibold text-plum">
            AI score from 0 to 100
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-base leading-7 text-plum-soft">
            Get an instant 0-100 score with personalized improvement tips.
            Paste your resume below — we&apos;ll analyze keywords, action
            verbs, format, and length.
          </p>
        </header>

        <ScoreClient />
      </section>
    </main>
    <Footer />
    </>
  );
}
