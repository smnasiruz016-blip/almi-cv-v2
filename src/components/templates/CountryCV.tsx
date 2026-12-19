// RR-478 · CountryCV — the six country formats, one component, driven by src/lib/cv/country-formats.ts (what each format
// shows, in which order, and what it must leave out). A US resume or a UK CV never prints the photo or personal details,
// even when the user has filled them in for another format.
//
// RIGHT TO LEFT: only logical CSS here (inline/block start and end, text-align start/end), so the whole sheet mirrors
// under dir="rtl". PRINT: a long CV flows over several A4 pages; `box-decoration-break: clone` repeats the page padding.
"use client";
import React from "react";
import { TemplateProps, BulletsRender, RichTextRender, hasNonEmptyBullets, isRichTextEmpty } from "./types";
import { countryFormat, type CountryFormat, type CountryFormatSlug, type SectionKey } from "@/lib/cv/country-formats";
import { labelsFor, cvDir, type CvLabels } from "@/lib/cv/cv-languages";
import type { CVData } from "@/lib/cv-types";

const SANS = '"Inter","Helvetica Neue",Arial,sans-serif';
const SERIF = 'Georgia,"Times New Roman",serif';
const MUTED = "#4B5563";
type Ctx = { data: CVData; f: CountryFormat; L: CvLabels };

const isSample = (d: CVData) => d.basics?.fullName === "Your Name";
const has = (v?: string | null) => Boolean((v ?? "").trim());

function period(start: string | undefined, end: string | undefined, current: boolean | undefined, L: CvLabels, sep = " – "): string {
  const s = (start ?? "").trim(), raw = (end ?? "").trim();
  const e = current || /^(present|current|now|today)$/i.test(raw) ? L.present : raw || (s ? L.present : "");
  return s && e ? `${s}${sep}${e}` : s || e;
}

function Photo({ data, w = 118, h = 150, round = 0 }: { data: CVData; w?: number; h?: number; round?: number }) {
  const box: React.CSSProperties = { width: w, height: h, flexShrink: 0, borderRadius: round, objectFit: "cover", display: "block" };
  if (data.basics.photoUrl) return <img src={data.basics.photoUrl} alt="" style={box} />;
  if (!isSample(data)) return null;
  return (
    <svg viewBox="0 0 118 150" style={{ ...box, background: "#E5E7EB" }} aria-hidden>
      <circle cx="59" cy="58" r="25" fill="#9CA3AF" />
      <path d="M14 150c0-36 20-54 45-54s45 18 45 54z" fill="#9CA3AF" />
    </svg>
  );
}

/** The personal lines this format shows and the user filled in, in the format's own order. */
function personalRows({ data, f, L }: Ctx): [string, string][] {
  return f.personal.map((k): [string, string] => [L[k], (data.personal?.[k] ?? "").trim()]).filter(([, v]) => v);
}
function contactRows({ data, f, L }: Ctx): [string, string][] {
  const b = data.basics;
  const rows: [string, string | undefined][] = [[L.phone, b.phone], [L.email, b.email], [L.address, f.personal.includes("address") && has(data.personal?.address) ? undefined : b.location], ["LinkedIn", b.linkedIn], ["Web", b.website]];
  return rows.filter((r): r is [string, string] => has(r[1]));
}

const keep: React.CSSProperties = { breakInside: "avoid" };

function Heading({ ctx, children }: { ctx: Ctx; children: React.ReactNode }) {
  const { f } = ctx;
  const base: React.CSSProperties = { margin: "0 0 8px", breakAfter: "avoid", color: f.accent, fontFamily: "inherit" };
  const by: Record<CountryFormatSlug, React.CSSProperties> = {
    "europass-style-cv": { font: `700 13px/1.3 ${SANS}`, textTransform: "uppercase", letterSpacing: ".04em", borderBottom: `1.5px solid ${f.accent}`, paddingBottom: 4 },
    "german-lebenslauf": { font: `700 14px/1.3 ${SANS}`, borderBottom: "1px solid #9CA3AF", paddingBottom: 4 },
    "us-resume-one-page": { font: `700 12.5px/1.3 ${SERIF}`, textTransform: "uppercase", letterSpacing: ".06em", borderBottom: "1px solid #111", paddingBottom: 2 },
    "uk-cv-two-page": { font: `700 14px/1.3 ${SANS}` },
    "gulf-cv-photo": { font: `700 13px/1.3 ${SANS}`, background: "#E6F2EF", borderInlineStart: `4px solid ${f.accent}`, padding: "5px 10px" },
    "pakistan-cv": { font: `700 13px/1.3 ${SANS}`, textTransform: "uppercase", letterSpacing: ".03em", background: f.accent, color: "#fff", padding: "5px 10px" },
  };
  return <h2 style={{ ...base, ...by[f.slug] }}>{children}</h2>;
}

function Section({ ctx, title, children }: { ctx: Ctx; title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginTop: ({ "us-resume-one-page": 12, "german-lebenslauf": 12, "gulf-cv-photo": 14 } as Record<string, number>)[ctx.f.slug] ?? 18 }}>
      <Heading ctx={ctx}>{title}</Heading>
      {children}
    </section>
  );
}

/** One job or course. The date sits where the country puts it: above (Europass), in a left column (Lebenslauf), else at the end of the line. */
function Entry({ ctx, when, where, title, org, children }: { ctx: Ctx; when: string; where?: string; title: string; org?: string; children?: React.ReactNode }) {
  const slug = ctx.f.slug;
  const gap = { marginBottom: 11 };
  if (slug === "german-lebenslauf")
    return (
      <div style={{ ...gap, display: "grid", gridTemplateColumns: "138px 1fr", columnGap: 18 }}>
        <div style={{ color: MUTED }}>{when}</div>
        <div>
          <div style={{ ...keep, fontWeight: 700 }}>{title}</div>
          {(org || where) && <div>{[org, where].filter(has).join(", ")}</div>}
          {children}
        </div>
      </div>
    );
  if (slug === "europass-style-cv")
    return (
      <div style={gap}>
        <div style={{ ...keep, color: MUTED, fontSize: 11 }}>{[when, where].filter(has).join(" · ")}</div>
        <div style={{ ...keep, fontWeight: 700, color: ctx.f.accent }}>{title}</div>
        {has(org) && <div style={{ fontWeight: 600 }}>{org}</div>}
        {children}
      </div>
    );
  const us = slug === "us-resume-one-page";
  return (
    <div style={{ ...gap, marginBottom: us ? 8 : 11 }}>
      <div style={{ ...keep, display: "flex", justifyContent: "space-between", gap: 16 }}>
        <span style={{ fontWeight: 700 }}>{us ? org || title : title}</span>
        <span style={{ whiteSpace: "nowrap", color: us ? "#111" : MUTED }}>{us ? where : when}</span>
      </div>
      <div style={{ ...keep, display: "flex", justifyContent: "space-between", gap: 16 }}>
        <span style={us ? { fontStyle: "italic" } : { fontWeight: 600, color: ctx.f.accent }}>{us ? (org ? title : "") : [org, where].filter(has).join(", ")}</span>
        {us && <span style={{ whiteSpace: "nowrap" }}>{when}</span>}
      </div>
      {children}
    </div>
  );
}

const list: React.CSSProperties = { margin: "3px 0 0", paddingInlineStart: 18, listStyle: "disc" };

function Body({ ctx, k }: { ctx: Ctx; k: SectionKey }) {
  const { data, f, L } = ctx;
  const { experience = [], education = [], skills = [], languages = [], certifications = [], projects = [], awards = [], interests = [] } = data;
  if (k === "profile") {
    if (isRichTextEmpty(data.basics.summary)) return null;
    return (
      <Section ctx={ctx} title={L.profile}>
        <RichTextRender html={data.basics.summary ?? ""} as="div" />
      </Section>
    );
  }
  if (k === "experience") {
    if (!experience.length) return null;
    return (
      <Section ctx={ctx} title={L.experience}>
        {experience.map((e, i) => (
          <Entry key={i} ctx={ctx} when={period(e.startDate, e.endDate, e.current, L)} where={e.location} title={e.role} org={e.company}>
            {hasNonEmptyBullets(e.bullets) && <BulletsRender bullets={e.bullets} style={list} />}
          </Entry>
        ))}
      </Section>
    );
  }
  if (k === "education") {
    if (!education.length) return null;
    return (
      <Section ctx={ctx} title={L.education}>
        {education.map((e, i) => (
          <Entry key={i} ctx={ctx} when={period(e.startDate, e.endDate, false, L)} where={e.location} title={e.degree} org={e.school}>
            {has(e.notes) && <div>{e.notes}</div>}
          </Entry>
        ))}
      </Section>
    );
  }
  if (k === "skills") {
    if (!skills.some(has)) return null;
    const inline = f.slug !== "uk-cv-two-page" && f.slug !== "gulf-cv-photo";
    return (
      <Section ctx={ctx} title={L.skills}>
        {inline ? <div>{skills.filter(has).join(data.language === "ar" || data.language === "ur" ? "، " : ", ")}</div> : (
          <ul style={{ ...list, display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 28 }}>{skills.filter(has).map((s, i) => <li key={i}>{s}</li>)}</ul>
        )}
      </Section>
    );
  }
  if (k === "languages") {
    if (!languages.length) return null;
    return (
      <Section ctx={ctx} title={L.languages}>
        <div style={{ display: "grid", gridTemplateColumns: f.slug === "german-lebenslauf" ? "138px 1fr" : "1fr 1fr", columnGap: f.slug === "german-lebenslauf" ? 18 : 28, rowGap: 3 }}>
          {languages.map((l, i) => f.slug === "german-lebenslauf"
            ? <React.Fragment key={i}><span style={{ color: MUTED }}>{l.name}</span><span>{l.level}</span></React.Fragment>
            : <span key={i}><strong>{l.name}</strong>{has(l.level) ? `: ${l.level}` : ""}</span>)}
        </div>
      </Section>
    );
  }
  if (k === "certifications" || k === "awards") {
    const rows = k === "awards" ? awards.map((a) => ({ name: a.title, issuer: a.issuer, year: a.year })) : certifications;
    if (!rows.length) return null;
    return (
      <Section ctx={ctx} title={L[k]}>
        <ul style={list}>{rows.map((c, i) => <li key={i} style={keep}>{[c.name, c.issuer, c.year].filter(has).join(", ")}</li>)}</ul>
      </Section>
    );
  }
  if (k === "projects") {
    if (!projects.length) return null;
    return (
      <Section ctx={ctx} title={L.projects}>
        {projects.map((p, i) => (
          <div key={i} style={{ ...keep, marginBottom: 6 }}><strong>{p.name}</strong>{has(p.description) ? `: ${p.description}` : ""}{has(p.url) ? ` (${p.url})` : ""}</div>
        ))}
      </Section>
    );
  }
  if (k === "interests") {
    if (!interests.some(has)) return null;
    return <Section ctx={ctx} title={L.interests}><div>{interests.filter(has).join(data.language === "ar" || data.language === "ur" ? "، " : ", ")}</div></Section>;
  }
  return null;
}

function Pairs({ rows, cols = 2, label = 120 }: { rows: [string, string][]; cols?: number; label?: number }) {
  return (
    <dl style={{ margin: 0, display: "grid", gridTemplateColumns: `repeat(${cols}, ${label}px 1fr)`, columnGap: 12, rowGap: 3 }}>
      {rows.map(([k, v], i) => (
        <React.Fragment key={i}>
          <dt style={{ color: MUTED }}>{k}</dt>
          <dd style={{ margin: 0, overflowWrap: "anywhere" }}>{v}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

function Header({ ctx }: { ctx: Ctx }) {
  const { data, f, L } = ctx, b = data.basics, contact = contactRows(ctx), personal = personalRows(ctx);
  const h1 = (size: number, font = SANS, extra: React.CSSProperties = {}) => <h1 style={{ font: `700 ${size}px/1.15 ${font}`, letterSpacing: 0, margin: 0, color: "#111", ...extra }}>{b.fullName}</h1>;
  const role = has(b.role) && <div style={{ fontSize: 13.5, marginTop: 3, color: f.accent, fontWeight: 600 }}>{b.role}</div>;
  const line = contact.map(([, v]) => v).join("  |  ");
  switch (f.slug) {
    case "us-resume-one-page":
      return <header style={{ textAlign: "center" }}>{h1(24, SERIF)}{has(b.role) && <div style={{ marginTop: 2 }}>{b.role}</div>}<div style={{ marginTop: 4 }}>{line}</div></header>;
    case "uk-cv-two-page":
      return <header style={{ borderBottom: `2px solid ${f.accent}`, paddingBottom: 10 }}>{h1(27, SANS, { color: f.accent })}{role}<div style={{ marginTop: 6 }}>{line}</div></header>;
    case "german-lebenslauf":
      return (
        <header>
          <div style={{ font: `700 25px/1.15 ${SANS}`, marginBottom: 14 }}>{L.title}</div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 24 }}>
            <div style={{ flex: 1 }}>
              <Heading ctx={ctx}>{L.personal}</Heading>
              <div style={{ display: "grid", gridTemplateColumns: "138px 1fr", columnGap: 18, rowGap: 3 }}>
                <span style={{ color: MUTED }}>{data.language === "de" || !data.language ? "Name" : L.contact}</span><h1 style={{ font: `700 13px/1.5 ${SANS}`, letterSpacing: 0, margin: 0 }}>{b.fullName}</h1>
                {[...personal, ...contact].map(([k, v], i) => <React.Fragment key={i}><span style={{ color: MUTED }}>{k}</span><span style={{ overflowWrap: "anywhere" }}>{v}</span></React.Fragment>)}
              </div>
            </div>
            <Photo data={data} />
          </div>
        </header>
      );
    case "europass-style-cv":
      return (
        <header style={{ display: "flex", gap: 22, alignItems: "flex-start", background: "#EEF3FB", margin: "-46px -54px 0", padding: "34px 54px 22px" }}>
          <Photo data={data} w={104} h={132} />
          <div style={{ flex: 1 }}>{h1(25, SANS, { color: f.accent })}{role}<div style={{ marginTop: 10 }}><Pairs rows={[...personal, ...contact]} cols={1} label={130} /></div></div>
        </header>
      );
    case "gulf-cv-photo":
      return (
        <header>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 24, alignItems: "flex-start", borderBottom: `3px solid ${f.accent}`, paddingBottom: 14 }}>
            <div style={{ flex: 1 }}>{h1(27)}{role}<div style={{ marginTop: 12 }}><Pairs rows={contact} cols={1} label={90} /></div></div>
            <Photo data={data} w={112} h={140} round={4} />
          </div>
          {personal.length > 0 && <Section ctx={ctx} title={L.personal}><Pairs rows={personal} cols={2} label={118} /></Section>}
        </header>
      );
    default:
      return (
        <header>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 24, alignItems: "flex-start" }}>
            <div style={{ flex: 1 }}><div style={{ color: MUTED, fontSize: 12 }}>{L.title}</div>{h1(26, SANS, { color: f.accent })}{role}<div style={{ marginTop: 10 }}><Pairs rows={contact} cols={1} label={90} /></div></div>
            <Photo data={data} w={108} h={136} />
          </div>
          {personal.length > 0 && <Section ctx={ctx} title={L.personal}><Pairs rows={personal} cols={2} label={118} /></Section>}
        </header>
      );
  }
}

function CountryCV({ data, slug }: { data: CVData; slug: CountryFormatSlug }) {
  const f = countryFormat(slug) as CountryFormat;
  const lang = data.language ?? f.defaultLanguage;
  const ctx: Ctx = { data, f, L: labelsFor(data, f.defaultLanguage) };
  const refs = (data.references ?? []).filter((r) => has(r.name));
  const us = slug === "us-resume-one-page";
  return (
    <article
      lang={lang}
      dir={cvDir(lang)}
      data-country-cv={slug}
      style={{
        width: 794, minHeight: 1123, boxSizing: "border-box", background: "#fff", color: "#1F2937", padding: us ? "44px 58px" : "46px 54px",
        font: `400 12px/1.5 ${us ? SERIF : SANS}`, textAlign: "start", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone",
      }}
    >
      <Header ctx={ctx} />
      {f.order.map((k) => <Body key={k} ctx={ctx} k={k} />)}
      {f.references === "list" && refs.length > 0 && (
        <Section ctx={ctx} title={ctx.L.references}>
          {refs.map((r, i) => <div key={i} style={{ ...keep, marginBottom: 5 }}><strong>{r.name}</strong>{has(r.position) ? `, ${r.position}` : ""}{has(r.contact) ? ` (${r.contact})` : ""}</div>)}
        </Section>
      )}
      {(f.references === "on-request" || (f.references === "list" && !refs.length)) && <p style={{ margin: "18px 0 0", color: MUTED }}>{ctx.L.onRequest}</p>}
      {f.signature && (has(data.personal?.signaturePlace) || has(data.personal?.signatureDate)) && (
        <div style={{ ...keep, marginTop: 20 }}>
          <div>{[data.personal?.signaturePlace, data.personal?.signatureDate].filter(has).join(", ")}</div>
          <div style={{ marginTop: 28, borderTop: "1px solid #6B7280", width: 240, paddingTop: 4, color: MUTED, fontSize: 11 }}>{data.basics.fullName}</div>
        </div>
      )}
    </article>
  );
}

export const EuropassStyleCV = ({ data }: TemplateProps) => <CountryCV data={data} slug="europass-style-cv" />;
export const GermanLebenslauf = ({ data }: TemplateProps) => <CountryCV data={data} slug="german-lebenslauf" />;
export const USResumeOnePage = ({ data }: TemplateProps) => <CountryCV data={data} slug="us-resume-one-page" />;
export const UKCVTwoPage = ({ data }: TemplateProps) => <CountryCV data={data} slug="uk-cv-two-page" />;
export const GulfCVPhoto = ({ data }: TemplateProps) => <CountryCV data={data} slug="gulf-cv-photo" />;
export const PakistanCV = ({ data }: TemplateProps) => <CountryCV data={data} slug="pakistan-cv" />;
