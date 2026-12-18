import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CircleUserRound,
  FileText,
  Gift,
  LayoutTemplate,
  LogOut,
} from "lucide-react";
import { destroySession, requireUser } from "@/lib/auth";
import { isOwner } from "@/lib/owner";
import { cvFontVariables } from "@/lib/cv-fonts";
import { AlmiWorldBar } from "@/components/almiworld/AlmiWorldBar";
import { Footer } from "@/components/footer";
import { SignedInHintWriter } from "@/components/signed-in-hint";

async function logoutAction() {
  "use server";
  await destroySession();
  redirect("/");
}

// Signed-in app pages (account/dashboard/interview-prep) are per-user — never index.
export const metadata: Metadata = {
  robots: { index: false },
};

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();
  const showAdmin = isOwner(user.email);

  return (
    <div className={`min-h-screen bg-gradient-to-b from-cream to-cream-soft ${cvFontVariables}`}>
      <header className="sticky top-0 z-50 border-b border-plum/10 bg-cream/80 backdrop-blur-md">
        {/* RR-398: the AlmiWorld family bar (logo + Home to almiworld.com, its menus) on top; AlmiCV's own nav below it. */}
        <AlmiWorldBar />
        <SignedInHintWriter />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-coral">
              <span className="font-display text-lg font-bold text-white">A</span>
            </div>
            <span className="font-display text-xl font-bold text-plum">AlmiCV</span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-4">
            <Link
              href="/dashboard"
              className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-plum-soft transition hover:bg-plum/5 hover:text-coral md:flex"
            >
              <FileText className="h-4 w-4" />
              Dashboard
            </Link>
            <Link
              href="/templates"
              className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-plum-soft transition hover:bg-plum/5 hover:text-coral md:flex"
            >
              <LayoutTemplate className="h-4 w-4" />
              Templates
            </Link>
            <Link
              href="/account"
              className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-plum-soft transition hover:bg-plum/5 hover:text-coral md:flex"
            >
              <CircleUserRound className="h-4 w-4" />
              Account
            </Link>
            {showAdmin && (
              <Link
                href="/admin/comp-accounts"
                className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-coral transition hover:bg-coral/10 md:flex"
              >
                <Gift className="h-4 w-4" />
                Admin
              </Link>
            )}
            <span className="hidden text-sm text-plum-faint lg:inline">{user.email}</span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl border border-plum/15 bg-transparent px-3 py-2 text-sm font-medium text-plum-soft transition hover:border-coral/40 hover:text-coral"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </form>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      <Footer />
    </div>
  );
}
