async function downloadFromEndpoint(
  endpoint: string,
  fallbackName: string,
): Promise<void> {
  const res = await fetch(endpoint, {
    method: "POST",
    credentials: "same-origin",
  });
  if (!res.ok) {
    let message = `The download failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      /* not json */
    }
    throw new Error(message);
  }

  const disposition = res.headers.get("content-disposition") ?? "";
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] ?? fallbackName;

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadCvPdf(resumeId: string): Promise<void> {
  return downloadFromEndpoint(`/api/pdf/${resumeId}`, "cv.pdf");
}

/** RR-478: the same CV as an editable Word file. */
export async function downloadCvDocx(resumeId: string): Promise<void> {
  return downloadFromEndpoint(`/api/docx/${resumeId}`, "cv.docx");
}

export async function downloadCoverLetterPdf(
  coverLetterId: string,
): Promise<void> {
  return downloadFromEndpoint(
    `/api/cover-letters/${coverLetterId}/pdf`,
    "cover-letter.pdf",
  );
}
