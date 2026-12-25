import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui/Toast";
import { allFontVariables } from "./fonts";
import { SIGNED_IN_HINT } from "@/lib/signed-in-hint";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://almicv.almiworld.com"),
  title: "AlmiCV — Beautiful CVs, Built Right",
  description:
    "Premium-grade resume templates, live editor, AI writing helper, and ATS scoring. Build a polished CV in minutes.",
  openGraph: {
    title: "AlmiCV — Beautiful CVs, Built Right",
    description:
      "AI-powered CV builder with premium templates, ATS scoring, and tailoring. 3 free CVs (without AI), then $15/month for AI and unlimited CVs.",
    siteName: "AlmiCV",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AlmiCV — Beautiful CVs, Built Right",
    description:
      "AI-powered CV builder with premium templates, ATS scoring, and tailoring. 3 free CVs (without AI), then $15/month for AI and unlimited CVs.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={allFontVariables} suppressHydrationWarning>
      <body className="min-h-screen bg-cream text-plum antialiased">
        {/* RR-478: before anything is drawn, hide "Log in" for a signed-in visitor on the static pages (globals.css). */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(/(^|;\\s*)${SIGNED_IN_HINT}=1/.test(document.cookie))document.documentElement.setAttribute("data-signed-in","")}catch(e){}` }} />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
