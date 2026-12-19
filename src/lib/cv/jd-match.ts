// RR-478 · the free ATS check: a CV against a pasted job description, in the browser. No AI, no server, nothing sent.
//
// It says which words of the posting are missing from the CV, the most important first, and checks the basics an
// applicant-tracking system needs to read a CV. It is a comparison of two texts: it never predicts an employer's decision.
import { stripRichText } from "@/lib/rich-text";
import type { CVData } from "@/lib/cv-types";

export type JdKeyword = { term: string; weight: number; found: boolean };
export type CvCheck = { label: string; ok: boolean; fix: string };
export type JdMatch = { score: number; matched: JdKeyword[]; missing: JdKeyword[]; title: { term: string; found: boolean } | null };

const STOP = new Set((
  "a about above across after again all also always am an and any are as at be because been before being below best between both but by can could day days did do does done down during each either else etc even ever every few first for from full further get give given good great had has have having he help her here high him his how however i if in include included includes including into is it its itself join just keep know large last least less like long look looking made make makes making many may me might more most much must my need needed needs new next no non nor not now of off offer offers on once one only onto open or other others our out over own part per please plus provide provided provides put right same see seek seeking set she should since so some such take team teams than that the their them then there these they this those three through time to together too two under until up upon us use used user using via want was way we well were what when where whether which while who whom whose why will with within without work worked worker working works would year years yes yet you your yours " +
  "ability able about applicant applicants application applications apply based benefit benefits candidate candidates career closing company competitive contact contract cv date deadline department description details duties email employee employees employer employment environment equal essential excellent expected experience experienced feel free friendly growth hours ideal ideally immediately individual industry information interview job jobs knowledge level location looking month monthly months motivated opportunities opportunity organisation organization package passionate pay permanent person plan position preferred previous proven qualification qualifications qualified range relevant requirement requirements required requires responsibilities responsibility responsible resume role roles salary send skill skills start strong successful suitable support tasks temporary understanding vacancy valid value weekly welcome willing world"
).split(" "));

/** Phrases that mean one thing: matched whole, and never broken into their words. */
const PHRASES = [
  "project management", "customer service", "customer support", "data analysis", "data entry", "machine learning", "risk assessment", "quality control", "quality assurance", "supply chain",
  "human resources", "account management", "stakeholder management", "financial reporting", "financial analysis", "business development", "digital marketing", "social media", "content marketing",
  "search engine optimisation", "search engine optimization", "patient care", "infection control", "wound care", "vital signs", "care plans", "medication administration", "health and safety", "first aid",
  "food safety", "food hygiene", "software development", "web development", "unit testing", "version control", "continuous integration", "cloud computing", "network security", "information security",
  "technical support", "problem solving", "time management", "attention to detail", "driving licence", "driving license", "driver's license", "power bi", "microsoft office", "microsoft excel", "google analytics",
  "google ads", "adobe photoshop", "adobe illustrator", "adobe creative suite", "autocad", "node.js", "ci/cd", "rest api", "rest apis", "sql server", "object oriented", "lesson planning", "classroom management",
  "special needs", "early years", "payroll processing", "accounts payable", "accounts receivable", "bank reconciliation", "month end", "cost control", "inventory management", "stock control", "forklift licence",
  "civil engineering", "mechanical engineering", "electrical engineering", "site supervision", "quantity surveying", "preventive maintenance", "public speaking", "team leadership", "change management", "process improvement",
];

const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u2010-\u2015]/g, "-");
/** One form for small spelling differences: plural, -ing/-ed, UK/US -ise/-ize. Latin words only; short words stay whole. */
export function stem(w: string): string {
  if (!/^[a-z'-]+$/.test(w) || w.length < 5) return w.replace(/'s$/, "");
  let s = w.replace(/'s$/, "").replace(/is(e|ed|es|ing|ation|ations)$/, "iz$1");
  if (/ies$/.test(s)) s = s.slice(0, -3) + "y";
  else if (/(sses|shes|ches|xes)$/.test(s)) s = s.slice(0, -2);
  else if (/[^su]s$/.test(s)) s = s.slice(0, -1);
  for (const end of ["ing", "ed"]) if (s.endsWith(end) && s.length - end.length >= 4) { s = s.slice(0, -end.length); if (/([^aeiouls])\1$/.test(s)) s = s.slice(0, -1); break; }
  return s.replace(/e$/, "");
}
// letters of any script, with the signs that live inside skill names (c++, c#, node.js, ci/cd)
const WORD = /[\p{L}\p{N}][\p{L}\p{M}\p{N}'+#./-]*/gu;
export const words = (text: string): string[] => [...norm(text).matchAll(WORD)].map((m) => m[0].replace(/[.'/-]+$/, "")).filter(Boolean);

function index(text: string) {
  const list = words(text.replace(/([\p{L}])\/([\p{L}])/gu, (m, a, b, i, all: string) => (/ci\/cd/i.test(all.slice(Math.max(0, i - 2), i + 4)) ? m : `${a} / ${b}`)));
  return { set: new Set(list.map(stem)), joined: ` ${list.map(stem).join(" ")} ` };
}
const hasPhrase = (ix: ReturnType<typeof index>, p: string) => ix.joined.includes(` ${words(p).map(stem).join(" ")} `);

const REQUIREMENT = /require|must|essential|qualif|you (will )?(have|bring|need)|skills?\b|proficien|experience (with|in|of)|knowledge of|certif|licen[cs]e|degree/i;

/** The terms of a posting, the most important first: what is asked for in a requirement line counts double, and so does repetition (capped). */
export function keywordsOf(jd: string, max = 40): { term: string; weight: number }[] {
  const seen = new Map<string, { term: string; weight: number; first: number }>();
  let at = 0, heading = false;
  for (const raw of jd.split(/\n|(?<=[.;!?])\s+/)) {
    const line = raw.trim(); if (!line) continue;
    if (/^[^.]{3,60}:?$/.test(line) && REQUIREMENT.test(line) && words(line).length <= 6) { heading = true; continue; }
    if (/:$/.test(line)) heading = REQUIREMENT.test(line);
    const boost = heading || REQUIREMENT.test(line) ? 2 : 1;
    let rest = ` ${words(line).join(" ")} `;
    const add = (term: string, w: number) => { const k = words(term).map(stem).join(" "); const x = seen.get(k); if (x) x.weight = Math.min(x.weight + w, 8); else seen.set(k, { term, weight: w, first: at++ }); };
    for (const p of PHRASES) { const q = ` ${words(p).join(" ")} `; if (rest.includes(q)) { add(p, boost * 1.5); rest = rest.split(q).join(" "); } }
    for (const w of rest.trim().split(/\s+/)) {
      if (!w || STOP.has(w) || STOP.has(stem(w)) || /^[\d.,/+-]+$/.test(w)) continue;
      const latin = /^[a-z]/.test(w), short = [...w].length;
      // short Latin words are noise unless the posting wrote them as a name (SQL, AWS, C++)
      if (latin && short < 4 && !new RegExp(`(^|[^\\p{L}])${w.toUpperCase().replace(/[+#.]/g, "\\$&")}($|[^\\p{L}])`, "u").test(line)) continue;
      if (!latin && short < 2) continue;
      add(w, boost);
    }
  }
  return [...seen.values()].sort((a, b) => b.weight - a.weight || a.first - b.first).slice(0, max).map(({ term, weight }) => ({ term, weight }));
}

/** The job title, when the posting states one plainly. */
export function titleOf(jd: string): string | null {
  const named = /(?:job title|position|role|post)\s*[:\-–]\s*([^\n,.(]{3,60})/i.exec(jd);
  if (named) return named[1].trim();
  const first = jd.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  return first.length >= 3 && first.length <= 60 && !/[.!?:]$/.test(first) && words(first).length <= 7 && words(first).some((w) => !STOP.has(w)) ? first.replace(/\s*(?:[(|,]|\s[–-]\s).*$/, "").trim() : null;
}

/** Everything written in the CV, as plain text. Personal details (age, ID numbers…) are left out on purpose: they are never keywords. */
export function cvPlainText(cv: CVData): string {
  const b = cv.basics ?? ({} as CVData["basics"]);
  return [
    b.role, b.location, stripRichText(b.summary ?? ""), ...(cv.skills ?? []),
    ...(cv.experience ?? []).flatMap((e) => [e.role, e.company, e.location, ...(e.bullets ?? []).map((x) => stripRichText(x ?? ""))]),
    ...(cv.education ?? []).flatMap((e) => [e.degree, e.school, e.notes]),
    ...(cv.certifications ?? []).flatMap((c) => [c.name, c.issuer]), ...(cv.projects ?? []).flatMap((p) => [p.name, p.description]),
    ...(cv.awards ?? []).flatMap((a) => [a.title, a.issuer]), ...(cv.languages ?? []).flatMap((l) => [l.name, l.level]), ...(cv.interests ?? []), stripRichText(cv.achievements ?? ""),
  ].filter(Boolean).join("\n");
}

export function matchJobDescription(cvText: string, jd: string): JdMatch {
  const ix = index(cvText), all = keywordsOf(jd).map((k): JdKeyword => ({ ...k, found: hasPhrase(ix, k.term) || (words(k.term).length === 1 && ix.set.has(stem(words(k.term)[0]))) }));
  const total = all.reduce((t, k) => t + k.weight, 0), got = all.filter((k) => k.found).reduce((t, k) => t + k.weight, 0);
  const title = titleOf(jd);
  return { score: total ? Math.round((got / total) * 100) : 0, matched: all.filter((k) => k.found), missing: all.filter((k) => !k.found), title: title ? { term: title, found: hasPhrase(ix, title) } : null };
}

/** The structure an ATS needs, read from the CV's own fields. */
export function structureChecks(cv: CVData): CvCheck[] {
  const b = cv.basics ?? ({} as CVData["basics"]), exp = cv.experience ?? [], bullets = exp.flatMap((e) => e.bullets ?? []).map((x) => stripRichText(x ?? "").trim()).filter(Boolean), n = words(cvPlainText(cv)).length;
  return [
    { label: "Email and phone", ok: /\S+@\S+\.\S+/.test(b.email ?? "") && (b.phone ?? "").replace(/\D/g, "").length >= 7, fix: "Add an email address and a phone number in Basics." },
    { label: "Job title under your name", ok: Boolean(b.role?.trim()), fix: "Write the job title you are applying for in Basics." },
    { label: "Dates on every job", ok: exp.length > 0 && exp.every((e) => (e.startDate ?? "").trim()), fix: exp.length ? "Give every job a start date." : "Add your work experience." },
    { label: "Results in numbers", ok: bullets.filter((x) => /\p{N}/u.test(x)).length >= Math.max(1, Math.ceil(bullets.length / 4)), fix: "Put a number in at least one line in four: how many, how much, how fast." },
    { label: "Skills listed", ok: (cv.skills ?? []).filter((s) => s.trim()).length >= 5, fix: "List at least five skills, in the posting's own words." },
    { label: "Length", ok: n >= 180 && n <= 1000, fix: n < 180 ? "Your CV is short. Say more about what you did in each job." : "Your CV is long. Cut what this job does not ask for." },
  ];
}
