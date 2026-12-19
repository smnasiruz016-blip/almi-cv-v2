// RR-478 · "a CV the way your country expects it", on the home and templates pages. The rules, names and sources come from
// src/lib/cv/country-formats.ts, the same file the designs and the Word export follow, so the card cannot promise something else.
import Link from "next/link";
import { COUNTRY_FORMATS } from "@/lib/cv/country-formats";
import { LazyCVPreview } from "@/components/templates/LazyCVPreview";

export function CountryFormatsSection({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <section aria-labelledby="country-formats" id="country-cv-formats">
      <div className="mx-auto max-w-2xl text-center">
        <h2 id="country-formats" className="text-balance text-3xl text-plum md:text-4xl">A CV the way your country expects it</h2>
        <p className="mt-3 text-plum-soft">Six formats with the right order, photo rule and personal details. Download each one as a PDF or a Word file.</p>
      </div>
      <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {COUNTRY_FORMATS.map((f) => (
          <li key={f.slug} className="flex flex-col overflow-hidden rounded-2xl border border-peach/40 bg-white shadow-warm-card">
            <div className="max-h-72 overflow-hidden border-b border-peach/30 bg-plum/5" aria-hidden>
              <LazyCVPreview slug={f.slug} width={300} className="mx-auto" />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h3 className="text-lg font-semibold text-plum">{f.name}</h3>
              <p className="text-sm text-plum-soft">{f.region}</p>
              <ul className="mt-3 list-disc space-y-1 ps-5 text-sm text-plum">{f.rules.map((r) => <li key={r}>{r}</li>)}</ul>
              <p className="mt-3 text-xs text-plum-soft">
                Source: {f.sources.map((s, i) => <span key={s.url}>{i > 0 && ", "}<a href={s.url} rel="noopener noreferrer" target="_blank" className="underline hover:text-coral-deep">{s.label}</a></span>)}
              </p>
              <Link
                href={isLoggedIn ? `/cv/new?template=${f.slug}` : `/signup?intent=template&template=${f.slug}`}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-pill border border-coral/40 px-5 py-2.5 text-sm font-semibold text-coral-deep transition hover:bg-coral-soft/40 focus:outline-none focus:ring-4 focus:ring-coral/20"
              >
                Use this format
              </Link>
            </div>
          </li>
        ))}
      </ul>
      <p className="mx-auto mt-6 max-w-2xl text-center text-xs text-plum-soft">
        These designs are ours. The Europass-style CV follows the order of the official form; AlmiCV is not part of Europass or the European Union.
      </p>
    </section>
  );
}
