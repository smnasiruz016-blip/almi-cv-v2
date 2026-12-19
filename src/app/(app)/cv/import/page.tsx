import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ImportClient } from "./import-client";

export const metadata: Metadata = { title: "Import a CV · AlmiCV", robots: { index: false } };

export default async function ImportPage() {
  await requireUser();
  return <ImportClient />;
}
