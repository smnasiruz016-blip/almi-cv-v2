"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload } from "lucide-react";
import { createResume } from "@/lib/resume-actions";
import { COUNTRY_FORMATS } from "@/lib/cv/country-formats";
import { stripRichText } from "@/lib/rich-text";
import type { CVData } from "@/lib/cv-types";
import type { ParsedCv } from "@/lib/cv/parse-cv";

const input = "mt-1 w-full rounded-md border border-plum/15 bg-cream-soft px-3 py-2 text-sm text-plum focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/20";

/** RR-478 · file → check → save. Nothing is kept until "Create my CV"; leaving the page forgets everything. */
export function ImportClient() {
  const router = useRouter();
  const [busy, setBusy] = useState<"read" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedCv | null>(null);
  const [template, setTemplate] = useState("classic-serif");

  const read = async (file: File | undefined) => {
    if (!file || busy) return;
    setError(null); setParsed(null);
    if (file.size > 4 * 1024 * 1024) return setError("The file is larger than 4 MB.");
    setBusy("read");
    try {
      const form = new FormData(); form.append("file", file);
      const res = await fetch("/api/cv/import", { method: "POST", body: form, credentials: "same-origin" });
      const body = (await res.json().catch(() => null)) as (ParsedCv & { error?: string }) | null;
      if (!res.ok || !body?.data) setError(body?.error ?? "We could not read this file. Please try another one.");
      else setParsed(body);
    } catch {
      setError("We could not reach the server. Please try again.");
    } finally { setBusy(null); }
  };
  const setBasic = (k: "fullName" | "role" | "email" | "phone" | "location", v: string) =>
    setParsed((p) => (p ? { ...p, data: { ...p.data, basics: { ...(p.data.basics as CVData["basics"]), [k]: v } } } : p));
  const save = async () => {
    if (!parsed || busy) return;
    setBusy("save"); setError(null);
    try {
      const name = parsed.data.basics?.fullName?.trim();
      const r = await createResume(template, parsed.data, name ? `${name} - CV` : "Imported CV");
      if (r.ok === false) { setError(r.error); setBusy(null); return; }
      router.push(`/cv/${r.id}/edit`);
    } catch {
      setError("We could not save the CV. Please try again."); setBusy(null);
    }
  };
  const d = parsed?.data;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="text-4xl text-plum">Start from your old CV</h1>
        <p className="mt-3 text-plum-soft">Upload a PDF, a Word file or the PDF of your LinkedIn profile. We fill in the fields, you check them.</p>
      </header>

      <section className="rounded-2xl border-2 border-dashed border-peach bg-white p-8 text-center" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void read(e.dataTransfer.files[0]); }}>
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-pill bg-coral px-6 py-3 text-sm font-semibold text-white hover:bg-coral-deep focus-within:ring-4 focus-within:ring-coral/30">
          {busy === "read" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {busy === "read" ? "Reading…" : "Choose a file"}
          <input type="file" className="sr-only" accept=".pdf,.docx,.txt,application/pdf" disabled={busy !== null} onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <p className="mt-3 text-sm text-plum-soft">PDF, .docx or .txt, up to 4 MB</p>
        <p className="mt-4 text-xs text-plum-soft">On LinkedIn: open your profile, then More (or Resources), then Save to PDF.</p>
        <p className="mt-1 text-xs text-plum-soft">We read the file and forget it. Nothing is saved until you create the CV.</p>
      </section>

      {error && <p role="alert" className="rounded-xl border border-coral/30 bg-coral-soft/40 px-4 py-3 text-sm text-coral-deep">{error}</p>}

      {parsed && d && (
        <section className="space-y-5 rounded-2xl border border-peach/40 bg-white p-6 shadow-warm-card" aria-live="polite">
          <div>
            <h2 className="text-2xl text-plum">Check what we found</h2>
            <p className="mt-1 text-sm text-plum-soft">{parsed.source === "linkedin" ? "Read as a LinkedIn PDF. " : ""}{parsed.found.length ? `Found: ${parsed.found.join(", ")}.` : "We found very little. You can still start from it and add the rest."}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {([["fullName", "Full name"], ["role", "Job title"], ["email", "Email"], ["phone", "Phone"], ["location", "City and country"]] as const).map(([k, label]) => (
              <label key={k} className="block text-xs font-medium text-plum-soft">{label}<input dir="auto" className={input} value={d.basics?.[k] ?? ""} onChange={(e) => setBasic(k, e.target.value)} /></label>
            ))}
          </div>
          {d.basics?.summary && <p dir="auto" className="text-sm text-plum">{stripRichText(d.basics.summary)}</p>}
          {Boolean(d.experience?.length) && (
            <div><h3 className="text-sm font-semibold text-plum">Work experience</h3>
              <ul className="mt-2 space-y-2 text-sm text-plum">{d.experience!.map((e, i) => <li key={i} dir="auto"><strong>{e.role || "Job title missing"}</strong>{e.company ? `, ${e.company}` : ""} <span className="text-plum-soft">({[e.startDate, e.endDate].filter(Boolean).join(" – ")}; {e.bullets.length} {e.bullets.length === 1 ? "line" : "lines"})</span></li>)}</ul></div>
          )}
          {Boolean(d.education?.length) && (
            <div><h3 className="text-sm font-semibold text-plum">Education</h3>
              <ul className="mt-2 space-y-1 text-sm text-plum">{d.education!.map((e, i) => <li key={i} dir="auto"><strong>{e.degree || "Course missing"}</strong>{e.school ? `, ${e.school}` : ""} <span className="text-plum-soft">{e.endDate}</span></li>)}</ul></div>
          )}
          {Boolean(d.skills?.length) && <p dir="auto" className="text-sm text-plum"><strong>Skills:</strong> {d.skills!.join(", ")}</p>}
          {parsed.leftover.length > 0 && (
            <div className="rounded-xl bg-cream-soft p-4"><h3 className="text-sm font-semibold text-plum">We could not place these lines. Copy what you need.</h3>
              <pre dir="auto" className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap font-sans text-sm text-plum-soft">{parsed.leftover.join("\n")}</pre></div>
          )}
          <label className="block text-xs font-medium text-plum-soft">Design
            <select className={input} value={template} onChange={(e) => setTemplate(e.target.value)}>
              <option value="classic-serif">Classic (you can change it later)</option>
              {COUNTRY_FORMATS.map((f) => <option key={f.slug} value={f.slug}>{f.name} ({f.region})</option>)}
            </select>
          </label>
          <button type="button" disabled={busy !== null} onClick={() => void save()} className="inline-flex min-h-[44px] items-center gap-2 rounded-pill bg-coral px-6 py-3 text-sm font-semibold text-white hover:bg-coral-deep focus:outline-none focus:ring-4 focus:ring-coral/30 disabled:opacity-60">
            {busy === "save" && <Loader2 className="h-4 w-4 animate-spin" />}Create my CV
          </button>
          <p className="text-xs text-plum-soft">You can edit every line next. On the free plan this is one of your 3 free CVs.</p>
        </section>
      )}
    </div>
  );
}
