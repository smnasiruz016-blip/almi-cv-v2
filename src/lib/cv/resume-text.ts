import mammoth from "mammoth";

// RR-478 · the text of an uploaded CV. Taken over from AlmiJob (lib/parsers/resume-text.ts), so both products read a file
// the same way. Pure memory: the bytes are never written to disk, to a store or to a log.

// pdf-parse v1.1.1 runs a debug test on load that reads ./test/data/*.pdf (fails on Vercel): import the inner library.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse = require("pdf-parse/lib/pdf-parse.js") as (buffer: Buffer) => Promise<{ text: string; numpages: number }>;

export type ResumeFileKind = "pdf" | "docx" | "txt";

/** The kind of file by its first bytes; the name or the browser's type can say anything. */
export function kindOf(bytes: Buffer, name: string): ResumeFileKind | null {
  if (bytes.subarray(0, 1024).includes("%PDF-")) return "pdf";
  if (bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4) return "docx";
  if (/\.txt$/i.test(name) && !bytes.includes(0)) return "txt";
  return null;
}

/** A plain sentence for the user; the message never carries the file's content. */
export class ResumeReadError extends Error {}

export async function extractResumeText(bytes: Buffer, kind: ResumeFileKind): Promise<string> {
  let raw = "";
  try {
    raw = kind === "pdf" ? (await pdfParse(bytes)).text ?? "" : kind === "docx" ? (await mammoth.extractRawText({ buffer: bytes })).value ?? "" : bytes.toString("utf8");
  } catch {
    throw new ResumeReadError(kind === "pdf" ? "We could not read this PDF. Please save it again as a PDF, or upload a Word file." : "We could not read this file. Please save it again as .docx, or upload a PDF.");
  }
  const text = clean(raw);
  if (text.length < 20) throw new ResumeReadError(kind === "pdf" ? "This PDF is a picture with no text in it. Please upload a PDF with real text, or a Word file." : "We found no text in this file.");
  return text;
}

function clean(raw: string): string {
  let out = "";
  for (const ch of raw.replace(/\r\n?/g, "\n")) {
    const c = ch.charCodeAt(0);
    if (c === 9 || c === 10 || (c >= 32 && c !== 127)) out += ch;
  }
  return out.replace(/[ \t\u00A0]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
