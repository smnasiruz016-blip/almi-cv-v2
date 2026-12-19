"use client";

// RR-478 · the free check: a CV against a pasted job description. Runs in this browser (src/lib/cv/jd-match.ts): no AI, no
// server, nothing sent or stored. It compares two texts; it never says what an employer will decide.
import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import type { CVData } from "@/lib/cv-types";
import { cvPlainText, matchJobDescription, structureChecks } from "@/lib/cv/jd-match";

const box = "block min-h-[160px] w-full resize-y rounded-xl border border-plum/15 bg-cream-soft px-3.5 py-3 text-sm leading-relaxed text-plum focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20";

export function JobMatch({ cv }: { cv?: CVData }) {
  const [pasted, setPasted] = useState("");
  const [jd, setJd] = useState("");
  const cvText = cv ? cvPlainText(cv) : pasted;
  const ready = jd.trim().length >= 80 && cvText.trim().length >= 40;
  const result = useMemo(() => (ready ? matchJobDescription(cvText, jd) : null), [ready, cvText, jd]);
  const checks = useMemo(() => (cv ? structureChecks(cv) : []), [cv]);
  const total = result ? result.matched.length + result.missing.length : 0;

  return (
    <div className="space-y-5">
      <div className={cv ? "" : "grid gap-4 md:grid-cols-2"}>
        {!cv && (
          <label className="block text-sm font-medium text-plum">
            Your CV, as text
            <textarea dir="auto" value={pasted} onChange={(e) => setPasted(e.target.value)} maxLength={30000} placeholder="Paste the text of your CV" className={`mt-2 ${box}`} />
          </label>
        )}
        <label className="block text-sm font-medium text-plum">
          The job description
          <textarea dir="auto" value={jd} onChange={(e) => setJd(e.target.value)} maxLength={30000} placeholder="Paste the whole job posting" className={`mt-2 ${box}`} />
        </label>
      </div>
      <p className="text-xs text-plum-soft">Free, no AI. The check runs in your browser: your CV and the posting are not sent anywhere.</p>

      {jd.trim().length > 0 && !ready && <p role="status" className="text-sm text-plum-soft">{cvText.trim().length < 40 ? "Add your CV text to compare." : "Paste a little more of the posting."}</p>}

      {result && (
        <div aria-live="polite" className="space-y-4 rounded-2xl border border-plum/10 bg-white p-5" data-testid="jd-match">
          <div>
            <p className="text-lg font-semibold text-plum">{result.matched.length} of {total} key words from the posting are in your CV</p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-pill bg-plum/10"><div className="h-full rounded-pill bg-coral" style={{ width: `${result.score}%` }} /></div>
            <p className="mt-2 text-xs text-plum-soft">Weighted match: {result.score}%. Words in the requirements count double.</p>
          </div>
          {result.title && (
            <p className="flex items-start gap-2 text-sm text-plum">
              {result.title.found ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-mint" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep" />}
              <span>{result.title.found ? "Your CV names the job title" : "Your CV does not name the job title"}: <strong dir="auto">{result.title.term}</strong></span>
            </p>
          )}
          {result.missing.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-plum">Missing from your CV, the most important first</h3>
              <ul className="mt-2 flex flex-wrap gap-2">{result.missing.map((k) => <li key={k.term} dir="auto" className={`rounded-pill border px-3 py-1 text-sm ${k.weight >= 2 ? "border-coral/50 bg-coral-soft/40 font-medium text-coral-deep" : "border-plum/15 text-plum"}`}>{k.term}</li>)}</ul>
              <p className="mt-2 text-xs text-plum-soft">Add a word only if it is true for you. Use the posting&apos;s own spelling.</p>
            </div>
          )}
          {result.matched.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-plum">Already in your CV</h3>
              <ul className="mt-2 flex flex-wrap gap-2">{result.matched.map((k) => <li key={k.term} dir="auto" className="rounded-pill bg-mint/20 px-3 py-1 text-sm text-[#0F4A42]">{k.term}</li>)}</ul>
            </div>
          )}
        </div>
      )}

      {checks.length > 0 && (
        <div className="rounded-2xl border border-plum/10 bg-white p-5">
          <h3 className="text-sm font-semibold text-plum">What ATS software needs to read</h3>
          <ul className="mt-3 space-y-2">
            {checks.map((c) => (
              <li key={c.label} className="flex items-start gap-2 text-sm text-plum">
                {c.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-mint" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep" />}
                <span><strong>{c.label}</strong>{c.ok ? "" : `: ${c.fix}`}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-plum-soft">This compares words. Employers set up their software differently, so no score can promise an interview.</p>
    </div>
  );
}
