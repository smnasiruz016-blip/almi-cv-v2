"use client";

// RR-478 · the editor's fields for the CV language and for what a country format adds: personal details, references and the
// signature line. Only the fields the chosen format really prints are shown, so nobody types their age into a UK CV.
import { Plus, Trash2 } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import type { CVData, LanguageCode } from "@/lib/cv-types";
import { CV_LANGUAGES } from "@/lib/cv/cv-languages";
import { countryFormat, type PersonalKey } from "@/lib/cv/country-formats";

type Props = { data: CVData; onChange: (d: CVData) => void; inputClass: string };
const LABEL: Record<PersonalKey, string> = {
  dateOfBirth: "Date of birth", nationality: "Nationality", maritalStatus: "Marital status", visaStatus: "Visa status", noticePeriod: "Notice period",
  drivingLicence: "Driving licence", fatherName: "Father's name", idNumber: "CNIC number", address: "Address",
};
const HINT: Partial<Record<PersonalKey, string>> = {
  idNumber: "Fill this in only when the employer asks for it. Never put it in a CV you post online.",
  maritalStatus: "Optional. Leave it empty if you prefer.",
};

function Line({ label, hint, value, onChange, inputClass }: { label: string; hint?: string; value: string; onChange: (v: string) => void; inputClass: string }) {
  return (
    <label className="block text-xs font-medium text-plum-soft">
      {label}
      <input dir="auto" className={`mt-1 ${inputClass}`} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <span className="mt-1 block font-normal text-plum-soft">{hint}</span>}
    </label>
  );
}

export function CvLanguageField({ data, onChange, inputClass }: Props) {
  return (
    <label className="block text-xs font-medium text-plum-soft">
      CV language
      <select className={`mt-1 ${inputClass}`} value={data.language ?? ""} onChange={(e) => onChange({ ...data, language: (e.target.value || undefined) as LanguageCode | undefined })}>
        <option value="">The design&apos;s own headings</option>
        {CV_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
      </select>
      <span className="mt-1 block font-normal text-plum-soft">Changes the headings and the reading direction. Your own text stays as you wrote it.</span>
    </label>
  );
}

export function CountryDetails({ data, onChange, templateSlug, inputClass, addButtonClass, Accordion }: Props & { templateSlug?: string; addButtonClass: string; Accordion: ComponentType<{ title: string; defaultOpen?: boolean; children: ReactNode }> }) {
  const f = countryFormat(templateSlug);
  if (!f) return null;
  const set = (k: keyof NonNullable<CVData["personal"]>, v: string) => onChange({ ...data, personal: { ...data.personal, [k]: v } });
  const refs = data.references ?? [];
  const setRef = (i: number, k: "name" | "position" | "contact", v: string) => onChange({ ...data, references: refs.map((r, n) => (n === i ? { ...r, [k]: v } : r)) });
  return (
    <>
      <div className="border-b border-plum/10 py-3 text-xs leading-5 text-plum-soft">
        <p className="font-medium text-plum">{f.name}</p>
        <ul className="mt-1 list-disc ps-4">{f.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        {!f.photo && <p className="mt-1">This format never prints your photo or personal details.</p>}
      </div>
      {(f.personal.length > 0 || f.signature) && (
        <Accordion title="Personal details" defaultOpen>
          {f.personal.map((k) => <Line key={k} label={LABEL[k]} hint={HINT[k]} inputClass={inputClass} value={data.personal?.[k] ?? ""} onChange={(v) => set(k, v)} />)}
          {f.signature && <Line label="Place (signature)" inputClass={inputClass} value={data.personal?.signaturePlace ?? ""} onChange={(v) => set("signaturePlace", v)} />}
          {f.signature && <Line label="Date (signature)" inputClass={inputClass} value={data.personal?.signatureDate ?? ""} onChange={(v) => set("signatureDate", v)} />}
        </Accordion>
      )}
      {f.references === "list" && (
        <Accordion title="References">
          {refs.map((r, i) => (
            <div key={i} className="space-y-2 rounded-lg border border-plum/10 p-3">
              <Line label="Name" inputClass={inputClass} value={r.name} onChange={(v) => setRef(i, "name", v)} />
              <Line label="Job title and organisation" inputClass={inputClass} value={r.position ?? ""} onChange={(v) => setRef(i, "position", v)} />
              <Line label="Phone or email" inputClass={inputClass} value={r.contact ?? ""} onChange={(v) => setRef(i, "contact", v)} />
              <button type="button" onClick={() => onChange({ ...data, references: refs.filter((_, n) => n !== i) })} className="inline-flex items-center gap-1 text-xs text-coral-deep"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
            </div>
          ))}
          <button type="button" onClick={() => onChange({ ...data, references: [...refs, { name: "" }] })} className={addButtonClass}><Plus className="h-3.5 w-3.5" /> Add reference</button>
          <p className="text-xs text-plum-soft">Ask each person first. With no names here the CV says references are available on request.</p>
        </Accordion>
      )}
    </>
  );
}
