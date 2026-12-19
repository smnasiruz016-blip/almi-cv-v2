import sharp from "sharp";
import type { DocxPhoto } from "./docx-export";

// RR-478 · the CV's photo for the Word file. Only from our own photo store (Vercel Blob), so a crafted photoUrl can never make
// the server fetch something else. Word cannot show WebP, so every picture becomes a small JPEG. No photo is not an error.
const OUR_STORE = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;

export async function docxPhoto(url: string | null | undefined): Promise<DocxPhoto | null> {
  if (!url || !OUR_STORE.test(url)) return null;
  try {
    const res = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8000) });
    if (!res.ok || Number(res.headers.get("content-length") ?? 0) > 8_000_000) return null;
    const { data, info } = await sharp(Buffer.from(await res.arrayBuffer())).rotate().resize({ width: 420, height: 540, fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality: 86 }).toBuffer({ resolveWithObject: true });
    const scale = Math.min(105 / info.width, 135 / info.height);
    return { data, type: "jpg", width: Math.round(info.width * scale), height: Math.round(info.height * scale) };
  } catch {
    return null;
  }
}
