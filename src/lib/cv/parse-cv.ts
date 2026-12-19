// RR-478 · an old CV or a LinkedIn "Save to PDF" file, as plain text → the fields of an AlmiCV CV. No AI, no network.
//
// It only ever copies what the file says: a line it cannot place goes to the nearest job or to the summary, never away, and
// nothing is made up. The user checks every field before anything is saved. Name and phone rules follow AlmiJob's parser
// (lib/parsers/resume-parser.ts); the sections, jobs and courses are read here because AlmiJob only needs keywords.
import type { CVData } from "@/lib/cv-types";
import { CV_LABELS } from "./cv-languages";

type Key = "profile" | "experience" | "education" | "skills" | "languages" | "certifications" | "projects" | "awards" | "interests" | "references" | "contact" | "personal";

const EXTRA: Record<Key, string[]> = {
  profile: ["summary", "professional summary", "career summary", "executive summary", "about", "about me", "objective", "career objective", "personal statement", "personal profile", "professional profile", "profil"],
  experience: ["experience", "work history", "employment", "employment history", "professional experience", "career history", "relevant experience", "berufspraxis", "experiencia", "experience professionnelle"],
  education: ["education and training", "academic background", "academic qualifications", "academic qualification", "qualifications", "educational background", "schulbildung", "studium"],
  skills: ["top skills", "key skills", "core skills", "technical skills", "core competencies", "competencies", "skills and abilities", "professional skills", "it skills", "computer skills"],
  languages: ["language skills", "sprachen"],
  certifications: ["certificates", "licenses & certifications", "licences and certifications", "licenses and certifications", "professional certifications", "courses", "training", "certificates and training"],
  projects: ["key projects", "personal projects"],
  awards: ["honors-awards", "honors & awards", "honours and awards", "honors and awards", "achievements", "awards and achievements"],
  interests: ["hobbies", "hobbies and interests", "interests and hobbies"],
  references: ["referees", "reference"],
  contact: ["contact details", "contact information", "kontakt"],
  personal: ["personal information", "personal data", "personal details", "bio data", "biodata"],
};
const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\s_]+/g, " ").replace(/^[\W_]+|[\s:•|_–-]+$/gu, (m) => (/\p{L}/u.test(m) ? m : "")).trim();
const HEADINGS = new Map<string, Key>();
for (const key of Object.keys(EXTRA) as Key[]) {
  for (const l of Object.values(CV_LABELS)) HEADINGS.set(norm(l[key]), key);
  for (const t of [key, ...EXTRA[key]]) HEADINGS.set(norm(t), key);
}
/** A section heading stands alone on its line. Spaced capitals ("E D U C A T I O N") count too. */
export function headingOf(line: string): Key | null {
  const t = line.trim();
  if (!t || t.length > 45) return null;
  return HEADINGS.get(norm(t)) ?? (/^(\p{Lu}\s){3,}\p{Lu}\s*:?$/u.test(t) ? HEADINGS.get(norm(t.replace(/\s/g, ""))) ?? null : null);
}

const MONTH = "(?:jan(?:uary|uar)?|feb(?:ruary|ruar)?|mar(?:ch|z)?|märz|apr(?:il)?|may|mai|june?|juni|july?|juli|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?|dez(?:ember)?)\\.?";
const DATE = `(?:(?:\\d{1,2}\\s+)?${MONTH},?\\s*(?:19|20)\\d{2}|\\d{1,2}[./-](?:19|20)\\d{2}|\\d{1,2}[./]\\d{1,2}[./](?:19|20)\\d{2}|(?:19|20)\\d{2}(?:[./-]\\d{1,2})?)`;
const NOW = "(?:present|current|currently|now|today|to date|ongoing|till date|heute|aujourd'hui|actualidad|oggi|atual|heden|nu|nå|obecnie|حتى الآن|تا حال|至今)";
const RANGE = new RegExp(`(?:from\\s+)?(${DATE})\\s*(?:-|–|—|to|until|bis|till)\\s*(${DATE}|${NOW})`, "iu");
const SINGLE = new RegExp(`^\\(?(${DATE})\\)?$`, "iu");
const IS_NOW = new RegExp(`^${NOW}$`, "iu");
const BULLET = /^\s*(?:[•·●○◦▪▫■□➢➤►✓✔*–—-]|\uF0B7|\u2022)\s*/u;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,24}/i;

function phoneOf(text: string): string | undefined {
  for (const line of text.split("\n")) {
    if (new RegExp(RANGE.source, "iu").test(line)) continue; // "2018 - 2022" is not a phone number
    const m = line.match(/\+\d[\d\s().-]{6,18}\d/) ?? line.match(/(?:\(?\d{2,5}\)?[\s.-]?){2,5}\d{2,5}/);
    const n = m?.[0].replace(/\D/g, "").length ?? 0;
    if (m && n >= 7 && n <= 15 && !/^\d{5}-?\d{7}-?\d$/.test(m[0].trim())) return m[0].trim(); // not a CNIC either
  }
  return undefined;
}
function isName(t: string): boolean {
  if (t.length < 4 || t.length > 60 || /[@\d/\\]/.test(t) || headingOf(t)) return false;
  if (/^(curriculum vitae|resume|résumé|cv|lebenslauf|السيرة الذاتية)$/i.test(t)) return false;
  return /^\p{Lu}[\p{L}\p{M}'.-]*(?:\s+[\p{L}\p{M}'.-]+){1,4}$/u.test(t) || /^[\p{Script=Arabic}\s]{5,40}$/u.test(t);
}

type Sections = { head: string[] } & Partial<Record<Key, string[]>>;
function split(lines: string[]): Sections {
  const out: Sections = { head: [] }; let at: "head" | Key = "head";
  for (const line of lines) {
    const k = headingOf(line); if (k) { at = k; out[at] ??= []; continue; }
    const inline = /^([\p{L} &]{4,30}):\s*(\S.*)$/u.exec(line), ik = inline ? headingOf(inline[1]) : null;
    if (ik && ["skills", "languages", "interests"].includes(ik)) { (out[ik] ??= []).push(inline![2]); continue; } // "Skills: Excel, SQL"
    (out[at] ??= []).push(line);
  }
  return out;
}

type Dated = { start: string; end: string; current: boolean; head: string[]; body: string[] };
/** Cut a section into entries at its date ranges. The lines that name the job stand just before or beside the date; the rest is the text. */
function entries(lines: string[]): Dated[] {
  const marks = lines.map((l, i) => ({ i, m: RANGE.exec(l) })).filter((x): x is { i: number; m: RegExpExecArray } => Boolean(x.m) && lines[x.i].length < 140);
  if (!marks.length) return [];
  const headStart = marks.map(({ i, m }, n) => {
    const floor = n === 0 ? 0 : marks[n - 1].i + 1, beside = lines[i].replace(m[0], "").replace(/\([^)]*(?:year|month|yr|mo)[^)]*\)/i, "").replace(/[\s|,·()–-]+/g, " ").trim();
    let s = i, room = beside.length > 3 ? 1 : 2;
    while (room-- > 0 && s - 1 >= floor && !BULLET.test(lines[s - 1]) && lines[s - 1].length <= 90 && !/[.;]$/.test(lines[s - 1])) s--;
    return s;
  });
  return marks.map(({ i, m }, n) => {
    const stop = n + 1 < marks.length ? headStart[n + 1] : lines.length;
    const beside = lines[i].replace(m[0], "").replace(/\(?\s*\d+\s*(?:years?|yrs?|months?|mos?)\b[^)]*\)?/gi, "").replace(/^[\s|,·()–-]+|[\s|,·()–-]+$/g, "").trim();
    const head = [...lines.slice(headStart[n], i), ...(beside ? [beside] : [])], body = lines.slice(i + 1, stop);
    // dates first, then the job ("2020 – 2023" / "Staff Nurse" / "City Hospital"): take the names from below
    while (head.length < 2 && body.length && !BULLET.test(body[0]) && body[0].length <= 90 && !/[.;]$/.test(body[0])) head.push(body.shift()!);
    return { start: m[1].trim(), end: IS_NOW.test(m[2].trim()) ? "" : m[2].trim(), current: IS_NOW.test(m[2].trim()), head, body };
  });
}
/** Lines back into bullets: a line with no mark of its own carries on the one before it. */
function bulletsOf(lines: string[]): string[] {
  const marked = lines.some((l) => BULLET.test(l)), out: string[] = [];
  for (const l of lines) {
    const t = l.replace(BULLET, "").trim(); if (!t) continue;
    if (out.length && (marked ? !BULLET.test(l) : !/[.!?:]$/.test(out[out.length - 1]) && /^[\p{Ll}(]/u.test(t))) out[out.length - 1] += ` ${t}`; else out.push(t);
  }
  return out;
}
const items = (lines: string[] | undefined, commas = true) => [...new Set((lines ?? []).flatMap((l) => l.replace(BULLET, "").split(commas ? /[,;•·|●▪،]|\s{3,}/u : /[•●▪]/u)).map((s) => s.trim().replace(/^[-–]\s*|\.$/g, "")).filter((s) => s.length > 1 && s.length <= 80))];
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const JOB_WORD = /\b(manager|engineer|nurse|officer|assistant|developer|teacher|analyst|director|lead|head|consultant|executive|specialist|coordinator|supervisor|technician|designer|accountant|driver|intern|trainee|administrator|representative|agent|doctor|pharmacist|lecturer|professor|chef|cook|waiter|cashier|clerk|operator|worker|architect|founder|owner|associate|advisor|adviser|therapist|physician|editor|writer|editorial|scientist|researcher|mechanic|electrician|plumber|welder|receptionist|secretary|planner|buyer|tutor|carer|ingenieur|pfleger|kaufmann)\b/i;
const SCHOOL_WORD = /\b(university|college|school|institute|academy|polytechnic|universit|hochschule|board of|campus|facult)/i;
const COUNTRY_TAIL = /^[\p{L} .'-]+,\s*[\p{L} .'-]+(?:,\s*[\p{L} .'-]+)?$/u;

export type ParsedCv = { data: Partial<CVData>; source: "linkedin" | "cv"; found: string[]; leftover: string[] };

export function parseCvText(text: string): ParsedCv {
  const linkedin = /linkedin\.com\/in\//i.test(text) && /\bPage \d+ of \d+\b/.test(text);
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l && !/^Page \d+ of \d+$/i.test(l) && !/^references? (?:are )?available (?:up)?on request\.?$/i.test(l));
  const flat = lines.join("\n"), S = split(lines);
  // LinkedIn prints its side column first, so the name stands at the END of the last side block, before Summary or Experience
  let head = S.head;
  if (linkedin) {
    const main = lines.findIndex((l) => ["profile", "experience"].includes(headingOf(l) ?? "")), before = lines.slice(0, main < 0 ? lines.length : main);
    const at = before.map((l, i) => (isName(l) ? i : -1)).filter((i) => i >= 0 && before.length - i <= 5 && before.length - i >= 2)[0] ?? -1;
    if (at >= 0) {
      head = before.slice(at);
      for (const k of ["skills", "languages", "certifications", "awards", "contact"] as const) if (S[k]) S[k] = S[k]!.filter((l) => !head.includes(l));
    }
  }
  const ni = head.findIndex(isName), name = ni >= 0 ? head[ni] : undefined;
  const isContact = (l: string) => EMAIL.test(l) || /https?:|www\.|linkedin|\.com\b/i.test(l) || (phoneOf(l) !== undefined && l.replace(/[^\d]/g, "").length >= 7);
  const after = head.slice(ni + 1).filter((l) => !isContact(l) && !/^(curriculum vitae|resume|cv)$/i.test(l));
  // the city often stands inside the contact line: "phone | e-mail | Lahore, Pakistan"
  const inLine = head.filter((l) => /[|•·]/.test(l)).flatMap((l) => l.split(/\s*[|•·]\s*/)).map((s) => s.trim()).find((s) => COUNTRY_TAIL.test(s) && !JOB_WORD.test(s) && !isContact(s));
  const place = inLine ?? after.find((l) => COUNTRY_TAIL.test(l) && !JOB_WORD.test(l)) ?? (linkedin && after.length > 1 ? after[after.length - 1] : undefined);
  const role = after.find((l) => l !== place && l.length <= 120);
  const extra = after.filter((l) => l !== place && l !== role);
  const li = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\p{L}\p{N}%_-]+/iu.exec(flat.replace(/(linkedin\.com\/in\/[\p{L}\p{N}%_-]*)\n([\p{L}\p{N}%_-]+(?= \(LinkedIn\)))/iu, "$1$2"))?.[0];
  const web = flat.match(/(?:https?:\/\/|www\.)[^\s()]+/gi)?.find((u) => !/linkedin\.com/i.test(u));
  const summary = [...(S.profile ?? []), ...(S.profile ? [] : extra.filter((l) => l.length > 60))].join(" ").trim();

  const leftover: string[] = S.profile ? extra.filter((l) => l.length > 60) : [];
  const experience = entries(S.experience ?? []).map((e): CVData["experience"][number] => {
    let [a = "", b = ""] = e.head; const restHead = e.head.slice(2);
    if (!b) { const cut = a.split(/\s+(?:\||–|—|-|at|@)\s+|,\s+/); if (cut.length > 1) { a = cut[0]; b = cut.slice(1).join(", "); } }
    // LinkedIn names the employer first; elsewhere the line with a job word is the job
    const swap = linkedin || (JOB_WORD.test(b) && !JOB_WORD.test(a));
    const body = [...restHead, ...e.body]; let location: string | undefined;
    if (body.length && COUNTRY_TAIL.test(body[0]) && body[0].length <= 60 && !BULLET.test(e.body[0] ?? "")) location = body.shift();
    let company = swap ? a : b;
    // "City Hospital, Lahore, Pakistan": the last two parts are the place
    const bits = company.split(/,\s*/); if (!location && bits.length >= 3) { location = bits.slice(-2).join(", "); company = bits.slice(0, -2).join(", "); }
    return { role: swap ? b : a, company, location, startDate: e.start, endDate: e.current ? "Present" : e.end, ...(e.current ? { current: true } : {}), bullets: bulletsOf(body).map(esc) };
  });
  if (!experience.length && S.experience?.length) leftover.push(...S.experience);

  let education = entries(S.education ?? []).map((e): CVData["education"][number] => {
    const all = e.head.filter(Boolean), si = all.findIndex((l) => SCHOOL_WORD.test(l)), school = all[si >= 0 ? si : linkedin ? 0 : 1] ?? "";
    const deg = all.filter((l) => l !== school), bits = school.split(/,\s*/), far = bits.length >= 3;
    return { school: far ? bits.slice(0, -2).join(", ") : school || deg[1] || "", ...(far ? { location: bits.slice(-2).join(", ") } : {}), degree: (deg[0] ?? "").replace(/\s*·\s*\(?$/, "").trim(), startDate: e.start, endDate: e.current ? "Present" : e.end, notes: [...deg.slice(1), ...e.body].map((l) => l.replace(BULLET, "").trim()).filter(Boolean).join("; ") || undefined };
  });
  if (!education.length && S.education?.length) {
    // one year only, or none: each school line opens an entry
    for (const l of S.education) {
      const y = /(?:19|20)\d{2}/.exec(l)?.[0], t = l.replace(BULLET, "").replace(/\(?(?:19|20)\d{2}\)?/, "").replace(/[\s,|–-]+$/, "").trim(), last = education[education.length - 1];
      if (!t) { if (last && y) last.endDate ||= y; continue; }
      const school = SCHOOL_WORD.test(t);
      if (!last || (school && last.school) || (!school && last.degree && last.school)) education.push({ school: school ? t : "", degree: school ? "" : t, startDate: "", endDate: y ?? "" });
      else if (school) { last.school = t; last.endDate ||= y ?? ""; } else if (!last.degree) { last.degree = t; last.endDate ||= y ?? ""; } else last.notes = [last.notes, t].filter(Boolean).join("; ");
    }
    education = education.filter((e) => e.school || e.degree);
  }

  const person = [...(S.personal ?? []), ...S.head], pick = (re: RegExp) => person.map((l) => re.exec(l)?.[1]?.trim()).find(Boolean);
  const personal = Object.fromEntries(Object.entries({
    dateOfBirth: pick(/^(?:date of birth|d\.?o\.?b\.?|geburtsdatum|born)\s*[:\-]?\s*(.+)$/i), nationality: pick(/^(?:nationality|staatsangehörigkeit)\s*[:\-]?\s*(.+)$/i), maritalStatus: pick(/^(?:marital status|familienstand)\s*[:\-]?\s*(.+)$/i),
    visaStatus: pick(/^(?:visa status|iqama status)\s*[:\-]?\s*(.+)$/i), noticePeriod: pick(/^notice period\s*[:\-]?\s*(.+)$/i), fatherName: pick(/^father'?s? name\s*[:\-]?\s*(.+)$/i), drivingLicence: pick(/^driving licen[cs]e\s*[:\-]?\s*(.+)$/i), address: pick(/^(?:address|anschrift)\s*[:\-]?\s*(.+)$/i),
  }).filter(([, v]) => v)) as NonNullable<CVData["personal"]>;

  const languages = (S.languages ?? []).flatMap((l) => l.replace(BULLET, "").split(/[,;•|]/)).map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = /^([^(:–-]+?)\s*(?:\(([^)]*)\)?|[:–-]\s*(.+))?$/.exec(l); return { name: (m?.[1] ?? l).trim(), level: (m?.[2] ?? m?.[3] ?? "").trim() };
  }).filter((l) => l.name.length <= 40);
  const yearOf = (l: string) => /(?:19|20)\d{2}/.exec(l)?.[0];
  const rows = (ls?: string[]) => (ls ?? []).map((l) => l.replace(BULLET, "").trim()).filter(Boolean);
  const bare = (l: string, y?: string) => (y ? l.replace(new RegExp(`[\\s,(–-]*${y}\\)?`), "") : l).trim();

  const data: Partial<CVData> = {
    basics: { fullName: name ?? "", role: role ?? "", email: EMAIL.exec(flat)?.[0] ?? "", phone: phoneOf([...(S.contact ?? []), ...S.head, ...lines.slice(0, 25)].join("\n")), location: place, website: web, linkedIn: li, summary: summary ? esc(summary) : undefined },
    experience, education, skills: items(S.skills).slice(0, 40), languages,
    certifications: rows(S.certifications).map((l) => { const y = yearOf(l); return { name: bare(l, y), ...(y ? { year: y } : {}) }; }),
    awards: rows(S.awards).map((l) => { const y = yearOf(l) ?? ""; return { title: bare(l, y), year: y }; }),
    projects: rows(S.projects).map((l) => { const [n, ...d] = l.split(/:\s+|\s+[–—-]\s+/); return { name: n, description: d.join(" – ") }; }),
    interests: items(S.interests).slice(0, 15),
    references: rows(S.references).filter((l) => !/on request/i.test(l)).map((l) => ({ name: l })),
    ...(Object.keys(personal).length ? { personal } : {}),
  };
  const found = [name && "name", data.basics!.email && "email", data.basics!.phone && "phone", summary && "profile", experience.length && `${experience.length} job${experience.length > 1 ? "s" : ""}`, education.length && `${education.length} course${education.length > 1 ? "s" : ""}`, data.skills!.length && `${data.skills!.length} skills`, languages.length && `${languages.length} languages`].filter(Boolean) as string[];
  return { data, source: linkedin ? "linkedin" : "cv", found, leftover };
}
