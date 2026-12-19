// RR-478 · a CV as a Word file (.docx). No browser, no paid service: the document is built from the CV's own fields.
//
// Word is for editing and for recruiters who ask for it, so the file is one clean column of real headings, paragraphs and
// lists (an ATS reads it top to bottom), not a copy of the template's graphics. A country format keeps ITS rules here too:
// the same section order, the same personal details, the photo only where that country shows one, the signature line.
import { AlignmentType, BorderStyle, Document, HorizontalPositionAlign, HorizontalPositionRelativeFrom, ImageRun, LevelFormat, Packer, Paragraph, TabStopType, TextRun, TextWrappingSide, TextWrappingType, VerticalPositionAlign, VerticalPositionRelativeFrom, type IRunOptions, type ParagraphChild } from "docx";
import type { CVData } from "@/lib/cv-types";
import { countryFormat, type SectionKey } from "./country-formats";
import { isLtrValue, isRtlLanguage, labelsFor } from "./cv-languages";

const ALL: readonly SectionKey[] = ["profile", "experience", "education", "skills", "certifications", "languages", "projects", "awards", "interests"];
const has = (v?: string | null) => Boolean((v ?? "").trim());
const decode = (s: string) => s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, "&");

export type DocxPhoto = { data: Buffer; type: "jpg" | "png"; width: number; height: number };

export async function renderResumeDocx(data: CVData, templateSlug: string, photo: DocxPhoto | null = null): Promise<Buffer> {
  const f = countryFormat(templateSlug), L = labelsFor(data, f?.defaultLanguage ?? "en"), lang = data.language ?? f?.defaultLanguage ?? "en", rtl = isRtlLanguage(lang);
  const accent = (f?.accent ?? "#1F2937").slice(1), b = data.basics, us = f?.slug === "us-resume-one-page";
  const font = rtl ? { ascii: "Arial", hAnsi: "Arial", cs: "Arial" } : lang === "zh" ? { ascii: "Calibri", hAnsi: "Calibri", eastAsia: "Microsoft YaHei" } : us ? "Times New Roman" : "Calibri";
  const run = (text: string, o: Partial<IRunOptions> = {}) => new TextRun({ text, font, rightToLeft: rtl, ...(o.bold ? { boldComplexScript: true } : {}), ...(o.size ? { sizeComplexScript: o.size as number } : {}), ...o } as IRunOptions);
  /** a phone, an e-mail, an ID number: its own left-to-right run, or Word reverses its parts */
  const own = (text: string, o: Partial<IRunOptions> = {}) => run(text, { ...o, ...(rtl && isLtrValue(text) ? { rightToLeft: false } : {}) });
  // in a right-to-left paragraph Word's START is the right-hand side
  const p = (children: ParagraphChild[], o: ConstructorParameters<typeof Paragraph>[0] & object = {}) => new Paragraph({ children, bidirectional: rtl, spacing: { after: 40 }, ...o });

  /** Our rich text (strong/b, em/i, u, br, p) → Word runs. */
  const rich = (html: string): ParagraphChild[] => {
    const out: ParagraphChild[] = []; const on = { b: 0, i: 0, u: 0 }; let started = false;
    for (const t of html.split(/(<[^>]+>)/)) {
      if (!t) continue;
      const tag = /^<(\/?)\s*(strong|b|em|i|u|br|p)\b/i.exec(t);
      if (!tag) { if (/^<[^>]*>$/.test(t)) continue; const s = decode(t).replace(/\s+/g, " "); if (s) { out.push(run(s, { bold: on.b > 0, italics: on.i > 0, ...(on.u > 0 ? { underline: {} } : {}) })); started = true; } continue; }
      const n = tag[2].toLowerCase(), d = tag[1] ? -1 : 1;
      if (n === "strong" || n === "b") on.b += d; else if (n === "em" || n === "i") on.i += d; else if (n === "u") on.u += d;
      else if (started && (n === "br" || (n === "p" && d === 1))) out.push(new TextRun({ break: 1 }));
    }
    return out;
  };
  /** the Lebenslauf is a table: dates on the left, everything else 3.9 cm in (tabs and indents, so it stays plain text for an ATS) */
  const col = f?.slug === "german-lebenslauf" && !rtl ? 2200 : 0;
  const heading = (text: string) => p([run(us ? text.toUpperCase() : text, { bold: true, size: 25, color: us ? "111111" : accent })], { heading: "Heading2", keepNext: true, spacing: { before: col ? 180 : 220, after: col ? 60 : 80 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: us ? "111111" : accent, space: 2 } } });
  const bullet = (children: ParagraphChild[], inJob = false) => p(children, { numbering: { reference: "cv", level: 0 }, spacing: { after: 20 }, ...(inJob && col ? { indent: { left: col + 360, hanging: 260 } } : {}) });
  const when = (s?: string, e?: string, cur?: boolean) => { const a = (s ?? "").trim(), raw = (e ?? "").trim(), z = cur || /^(present|current|now|today)$/i.test(raw) ? L.present : raw || (a ? L.present : ""); return a && z ? `${a} – ${z}` : a || z; };
  const comma = rtl ? "، " : ", ";

  const entry = (title: string, org: string, where: string | undefined, date: string, body: Paragraph[]): Paragraph[] => {
    // the date at the end of the line uses a tab stop, which Word mirrors wrongly in right-to-left text: there it gets its own line
    const tab = { tabStops: [{ type: TabStopType.RIGHT, position: us ? 10040 : 9706 }] /* the text's own right edge: page width less both margins */, keepNext: true, spacing: { before: 80, after: 20 } };
    if (col) return [p([run(`${date}\t`, { color: "4B5563" }), run(title, { bold: true })], { indent: { left: col, hanging: col }, keepNext: true, spacing: { before: 80, after: 0 } }), ...(has(org) || has(where) ? [p([run([org, where].filter(has).join(", "))], { indent: { left: col } })] : []), ...body];
    if (rtl || f?.slug === "europass-style-cv" || f?.slug === "german-lebenslauf")
      return [p([run([date, f?.slug === "europass-style-cv" ? where : ""].filter(has).join(" · "), { color: "4B5563", size: 20 })], { keepNext: true, spacing: { before: 100, after: 0 } }), p([run(title, { bold: true })], { keepNext: true, spacing: { after: 0 } }), ...(has(org) || has(where) ? [p([run([org, f?.slug === "europass-style-cv" ? "" : where].filter(has).join(comma))])] : []), ...body];
    const [one, two] = us ? [org || title, org ? title : ""] : [title, [org, where].filter(has).join(", ")];
    return [p([run(one, { bold: true }), run(`\t${us ? where ?? "" : date}`)], tab), ...(two || us ? [p([run(two, us ? { italics: true } : {}), ...(us ? [run(`\t${date}`)] : [])], { ...tab, spacing: { after: 40 } })] : []), ...body];
  };

  const section: Record<SectionKey, () => Paragraph[]> = {
    profile: () => (has(b.summary?.replace(/<[^>]*>/g, "")) ? [heading(L.profile), p(rich(b.summary!))] : []),
    experience: () => (data.experience?.length ? [heading(L.experience), ...data.experience.flatMap((e) => entry(e.role ?? "", e.company ?? "", e.location, when(e.startDate, e.endDate, e.current), (e.bullets ?? []).filter((x) => has(x?.replace(/<[^>]*>/g, ""))).map((x) => bullet(rich(x), true))))] : []),
    education: () => (data.education?.length ? [heading(L.education), ...data.education.flatMap((e) => entry(e.degree ?? "", e.school ?? "", e.location, when(e.startDate, e.endDate), has(e.notes) ? [p([run(e.notes!)], col ? { indent: { left: col } } : {})] : []))] : []),
    skills: () => { const s = (data.skills ?? []).filter(has); return s.length ? [heading(L.skills), p([run(s.join(comma))])] : []; },
    languages: () => (data.languages?.length ? [heading(L.languages), ...data.languages.map((l) => p([run(l.name, { bold: true }), run(has(l.level) ? `: ${l.level}` : "")]))] : []),
    certifications: () => (data.certifications?.length ? [heading(L.certifications), ...data.certifications.map((c) => bullet([run([c.name, c.issuer, c.year].filter(has).join(comma))]))] : []),
    awards: () => (data.awards?.length ? [heading(L.awards), ...data.awards.map((c) => bullet([run([c.title, c.issuer, c.year].filter(has).join(comma))]))] : []),
    projects: () => (data.projects?.length ? [heading(L.projects), ...data.projects.map((x) => p([run(x.name, { bold: true }), run(`${has(x.description) ? `: ${x.description}` : ""}${has(x.url) ? ` (${x.url})` : ""}`)]))] : []),
    interests: () => { const s = (data.interests ?? []).filter(has); return s.length ? [heading(L.interests), p([run(s.join(comma))])] : []; },
    references: () => [],
  };

  const centre = us ? { alignment: AlignmentType.CENTER } : {};
  const personal = (f?.personal ?? []).map((k): [string, string] => [L[k], (data.personal?.[k] ?? "").trim()]).filter(([, v]) => v);
  const contact = [b.phone, b.email, has(data.personal?.address) && f?.personal.includes("address") ? "" : b.location, b.linkedIn, b.website].filter((x): x is string => has(x || ""));
  const refs = (data.references ?? []).filter((r) => has(r.name));
  const photoOk = photo && (f ? f.photo : true);
  // beside the name, at the end of the line, like the sheet: on a line of its own it pushed a one-page CV onto two
  const picture = (x: DocxPhoto) => new ImageRun({ type: x.type, data: x.data, transformation: { width: x.width, height: x.height }, floating: { horizontalPosition: { relative: HorizontalPositionRelativeFrom.MARGIN, align: rtl ? HorizontalPositionAlign.LEFT : HorizontalPositionAlign.RIGHT }, verticalPosition: { relative: VerticalPositionRelativeFrom.MARGIN, align: VerticalPositionAlign.TOP }, wrap: { type: TextWrappingType.SQUARE, side: TextWrappingSide.BOTH_SIDES }, margins: { left: 120000, right: 120000, bottom: 60000 } } });
  const head: Paragraph[] = [
    ...(f?.slug === "german-lebenslauf" || f?.slug === "pakistan-cv" ? [p([run(L.title, { size: 30, bold: true })])] : []),
    p([...(photoOk ? [picture(photo)] : []), run(b.fullName ?? "", { bold: true, size: 44, color: us ? "111111" : accent })], { heading: "Heading1", spacing: { after: 20 }, ...centre }),
    ...(has(b.role) ? [p([run(b.role, { size: 25 })], centre)] : []),
    p(contact.flatMap((c, i) => [...(i ? [run("  |  ", { size: 20 })] : []), own(c, { size: 20 })]), centre),
    ...(personal.length ? [heading(L.personal), ...personal.map(([k, v]) => p([run(`${k}:${col ? "\t" : " "}`, { bold: true }), own(v)], { spacing: { after: 10 }, ...(col ? { indent: { left: col, hanging: col } } : {}) }))] : []),
  ];
  const tail: Paragraph[] = [
    ...(f?.references === "list" && refs.length ? [heading(L.references), ...refs.map((r) => p([run(r.name, { bold: true }), run(`${has(r.position) ? `, ${r.position}` : ""}${has(r.contact) ? ` (${r.contact})` : ""}`)]))] : []),
    ...(f && (f.references === "on-request" || (f.references === "list" && !refs.length)) ? [p([run(L.onRequest)], { spacing: { before: 200 } })] : []),
    ...(f?.signature && (has(data.personal?.signaturePlace) || has(data.personal?.signatureDate)) ? [p([run([data.personal?.signaturePlace, data.personal?.signatureDate].filter(has).join(", "))], { keepNext: true, spacing: { before: 200, after: 260 } }), p([run("_".repeat(34))], { keepNext: true, spacing: { after: 0 } }), p([run(b.fullName ?? "", { size: 20 })])] : []),
  ];

  const doc = new Document({
    creator: "AlmiCV", title: b.fullName ?? "CV", styles: { default: { document: { run: { font, size: us ? 22 : 22, sizeComplexScript: 24 } } } },
    numbering: { config: [{ reference: "cv", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.START, style: { paragraph: { indent: rtl ? { start: 360, hanging: 260 } : { left: 360, hanging: 260 } } } }] }] },
    sections: [{ properties: { page: { size: us ? { width: 12240, height: 15840 } : { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } }, children: [...head, ...(f?.order ?? ALL).flatMap((k) => section[k]()), ...tail] }],
  });
  return Packer.toBuffer(doc);
}
