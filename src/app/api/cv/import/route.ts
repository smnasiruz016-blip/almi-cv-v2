import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { extractResumeText, kindOf, ResumeReadError } from "@/lib/cv/resume-text";
import { parseCvText } from "@/lib/cv/parse-cv";

// RR-478 · read an old CV or a LinkedIn PDF and give its fields back to the same browser. The file is personal data: it stays
// in this request's memory, is never stored, and neither its text nor its name is logged. Saving is a separate step the user takes.
export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

const MAX_BYTES = 4 * 1024 * 1024; // the host refuses bodies over 4.5 MB
const no = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** A .docx is a zip: its parts' unpacked sizes are read from the directory first, so a small file cannot unpack into gigabytes. */
function unpackedSize(b: Buffer): number {
  let sum = 0;
  for (let i = b.indexOf("PK\u0001\u0002", 0, "latin1"); i >= 0 && i + 28 <= b.length; i = b.indexOf("PK\u0001\u0002", i + 4, "latin1")) sum += b.readUInt32LE(i + 24);
  return sum;
}

export async function POST(req: Request) {
  await requireUser();
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES + 20_000) return no("The file is larger than 4 MB.", 413);
  let file: File | null = null;
  try {
    const f = (await req.formData()).get("file");
    file = f instanceof File ? f : null;
  } catch {
    return no("Choose a file first.");
  }
  if (!file || file.size === 0) return no("Choose a file first.");
  if (file.size > MAX_BYTES) return no("The file is larger than 4 MB.", 413);
  const bytes = Buffer.from(await file.arrayBuffer()), kind = kindOf(bytes, file.name);
  if (!kind) return no("Please upload a PDF, a Word file (.docx) or a .txt file.", 415);
  if (kind === "docx" && unpackedSize(bytes) > 60 * 1024 * 1024) return no("This Word file is too large to read.", 413);
  try {
    const parsed = parseCvText((await extractResumeText(bytes, kind)).slice(0, 60_000));
    return NextResponse.json(parsed, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof ResumeReadError) return no(err.message, 422);
    console.error("[cv/import] failed", { kind, name: err instanceof Error ? err.name : "unknown" }); // never the text
    return no("We could not read this file. Please try another one.", 500);
  }
}
