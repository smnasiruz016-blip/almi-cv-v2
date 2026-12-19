import { NextResponse } from "next/server";
import { TOMBSTONE } from "@/lib/billing/plans";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sanitizeFilename } from "@/lib/pdf-render";
import { renderResumeDocx } from "@/lib/cv/docx-export";
import { docxPhoto } from "@/lib/cv/docx-photo";
import type { CVData } from "@/lib/cv-types";

// RR-478 · the user's own CV as a Word file. No browser is started and nothing is paid for, so it is free on every plan.
export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const resume = await prisma.resume.findFirst({
    where: { id, userId: user.id, NOT: TOMBSTONE }, // RR-391
    select: { title: true, templateSlug: true, data: true },
  });
  if (!resume) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    const data = resume.data as unknown as CVData;
    const file = await renderResumeDocx(data, resume.templateSlug, await docxPhoto(data.basics?.photoUrl));
    return new Response(new Uint8Array(file), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${sanitizeFilename(resume.title).replace(/\.pdf$/i, "")}.docx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[docx] failed", { resumeId: id, name: err instanceof Error ? err.name : "unknown" }); // never the CV's text
    return NextResponse.json({ error: "Couldn't make the Word file, please try again" }, { status: 500 });
  }
}
