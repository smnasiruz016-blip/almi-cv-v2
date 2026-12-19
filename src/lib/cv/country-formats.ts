// RR-478 · the six country CV formats: what each shows, what it leaves out, and where that convention comes from.
//
// The layouts (src/components/templates/CountryCV.tsx), the Word export and the boxes on the home and templates pages all
// read THIS table, so the page never promises something the document does not do. Conventions are worded "common in",
// never "must": they are the sourced entries of src/lib/cv-conventions.ts, plus the official Europass site.
import type { LanguageCode } from "@/lib/cv-types";

export type CountryFormatSlug = "europass-style-cv" | "german-lebenslauf" | "us-resume-one-page" | "uk-cv-two-page" | "gulf-cv-photo" | "pakistan-cv";
export type PersonalKey = "dateOfBirth" | "nationality" | "maritalStatus" | "visaStatus" | "noticePeriod" | "drivingLicence" | "fatherName" | "idNumber" | "address";
export type SectionKey = "profile" | "experience" | "education" | "skills" | "languages" | "certifications" | "projects" | "awards" | "interests" | "references";

export type CountryFormat = {
  slug: CountryFormatSlug;
  name: string;
  /** Where it is used, for the card. */
  region: string;
  /** Short, plain lines for the card. */
  rules: readonly string[];
  photo: boolean;
  personal: readonly PersonalKey[];
  order: readonly SectionKey[];
  references: "list" | "on-request" | "none";
  signature: boolean;
  /** Headings when the user has not picked a CV language. */
  defaultLanguage: LanguageCode;
  accent: string;
  sources: readonly { label: string; url: string }[];
};

export const COUNTRY_FORMATS: readonly CountryFormat[] = [
  {
    slug: "europass-style-cv", name: "Europass-style CV", region: "EU and EEA",
    rules: ["Personal details first, photo optional", "Dates and place above each job and course", "Languages with their CEFR level (A1 to C2)"],
    photo: true, personal: ["dateOfBirth", "nationality", "address", "drivingLicence"],
    order: ["profile", "experience", "education", "languages", "skills", "certifications", "projects", "awards", "interests"],
    references: "none", signature: false, defaultLanguage: "en", accent: "#1F4E9E",
    sources: [{ label: "Europass (European Union)", url: "https://europass.europa.eu/en/create-europass-cv" }],
  },
  {
    slug: "german-lebenslauf", name: "German Lebenslauf", region: "Germany",
    rules: ["Table layout: dates on the left, newest first", "Photo optional, date of birth common", "Place, date and signature at the end"],
    photo: true, personal: ["dateOfBirth", "nationality", "address", "maritalStatus", "visaStatus", "drivingLicence"],
    order: ["profile", "experience", "education", "certifications", "languages", "skills", "projects", "awards", "interests"],
    references: "none", signature: true, defaultLanguage: "de", accent: "#2B2B2B",
    sources: [{ label: "Bundesagentur für Arbeit", url: "https://www.arbeitsagentur.de/bildung/bewerbung/lebenslauf" }],
  },
  {
    slug: "us-resume-one-page", name: "US resume", region: "United States",
    rules: ["One page for most people", "No photo, age or marital status", "Results in numbers, references left out"],
    photo: false, personal: [],
    order: ["profile", "experience", "education", "skills", "certifications", "projects", "awards", "languages"],
    references: "none", signature: false, defaultLanguage: "en", accent: "#111111",
    sources: [{ label: "MIT Career Advising", url: "https://capd.mit.edu/resources/resumes/" }],
  },
  {
    slug: "uk-cv-two-page", name: "UK CV", region: "United Kingdom",
    rules: ["Two sides of A4 at most", "No photo, date of birth or marital status", "Personal statement first, references on request"],
    photo: false, personal: [],
    order: ["profile", "skills", "experience", "education", "certifications", "projects", "languages", "awards", "interests"],
    references: "on-request", signature: false, defaultLanguage: "en", accent: "#1D3557",
    sources: [{ label: "National Careers Service", url: "https://nationalcareers.service.gov.uk/careers-advice/cv-sections" }, { label: "Prospects", url: "https://www.prospects.ac.uk/careers-advice/cvs-and-cover-letters/how-to-write-a-cv" }],
  },
  {
    slug: "gulf-cv-photo", name: "Gulf CV with photo", region: "UAE, Saudi Arabia, Qatar, Kuwait, Oman, Bahrain",
    rules: ["Photo, nationality and visa status near the top", "Notice period, so they know when you can start", "Two pages, driving licence if the job needs one"],
    photo: true, personal: ["nationality", "visaStatus", "noticePeriod", "dateOfBirth", "maritalStatus", "drivingLicence", "address"],
    order: ["profile", "experience", "education", "certifications", "skills", "languages", "projects", "awards", "interests"],
    references: "on-request", signature: false, defaultLanguage: "en", accent: "#0F6B5C",
    sources: [{ label: "GulfTalent", url: "https://www.gulftalent.com/resources/dubai-jobs-guide/building-your-profile" }, { label: "Bayt", url: "https://www.bayt.com/en/blog/32538/cv-format-for-uae-jobs-the-complete-2026-guide/" }],
  },
  {
    slug: "pakistan-cv", name: "Pakistan CV", region: "Pakistan",
    rules: ["Passport photo and personal details", "Father's name, and CNIC only when the employer asks", "Education with marks or CGPA, then references"],
    photo: true, personal: ["fatherName", "dateOfBirth", "idNumber", "nationality", "maritalStatus", "address"],
    order: ["profile", "education", "experience", "skills", "certifications", "languages", "projects", "awards", "interests"],
    references: "list", signature: false, defaultLanguage: "en", accent: "#14532D",
    sources: [{ label: "Rozee.pk photo policy", url: "https://www.rozee.pk/site/picturePolicy" }, { label: "ilm.com.pk", url: "https://ilm.com.pk/learning-articles/best-cv-format-in-pakistan/" }],
  },
];

const BY_SLUG = new Map<string, CountryFormat>(COUNTRY_FORMATS.map((f) => [f.slug, f]));
export const countryFormat = (slug: string | null | undefined): CountryFormat | null => BY_SLUG.get(slug ?? "") ?? null;

/** Shown in the gallery and in a brand-new CV of a country format, so every field of the design is visible. */
export const SAMPLE_PERSONAL = {
  dateOfBirth: "DD Month YYYY", nationality: "Your nationality", maritalStatus: "Single / Married", visaStatus: "e.g. Visit visa, transferable", noticePeriod: "30 days",
  drivingLicence: "Yes, category B", fatherName: "Father's name", idNumber: "", address: "Street, city, country", signaturePlace: "City", signatureDate: "DD.MM.YYYY",
} as const;
export const SAMPLE_REFERENCES = [{ name: "Reference name", position: "Job title, organisation", contact: "Phone or email" }];
