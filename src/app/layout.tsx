import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import Header from "@/components/Header";
import { BookMark } from "@/components/HeaderClient";
import Sidebar from "@/components/Sidebar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { getCurrentUser } from "@/lib/auth";
import { getQuestionOfTheDay, type Qotd } from "@/lib/qotd";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Grantha Library — Digital Library for Government Schools",
  description:
    "Multilingual e-books, videos and quizzes for Classes 6 to 12, with teacher sharing and admin insights.",
};

function SiteFooter({ loggedIn }: { loggedIn: boolean }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <nav className="footer-links">
          <Link href="/library">Library</Link>
          <Link href="/videos">Videos</Link>
          <Link href="/exam-prep">Exam Prep</Link>
          {loggedIn ? (
            <Link href="/dashboard">Dashboard</Link>
          ) : (
            <Link href="/login">Log in</Link>
          )}
        </nav>
        <p>
          Grantha Library — Digital Library and Knowledge Sharing Platform
          for Government Schools
        </p>
        <p>
          Built with Next.js, Prisma and Supabase · Classes 6 to 12 ·
          Kannada, Hindi and English
        </p>
      </div>
    </footer>
  );
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  const me = user
    ? { id: user.id, name: user.name, role: user.role, points: user.points }
    : null;
  // Question of the Day for the sidebar card (logged-in pages only).
  // A failure here must not break the layout, so it falls back to null.
  let qotd: Qotd | null = null;
  if (me) {
    try {
      qotd = await getQuestionOfTheDay();
    } catch {
      qotd = null;
    }
  }
  return (
    <html lang="en">
      <body className={inter.variable}>
        <ThemeProvider>
          <TooltipProvider>
            {me ? (
              <SidebarProvider>
                <Sidebar me={me} qotd={qotd} />
                <SidebarInset>
                  {/* Sticky top bar: on mobile the trigger opens the nav
                      as a Sheet; on desktop it collapses the sidebar to
                      icons. */}
                  <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b bg-background px-4">
                    <SidebarTrigger />
                    <Link
                      href="/"
                      className="flex items-center gap-2 text-base font-extrabold md:hidden"
                    >
                      <BookMark />
                      Grantha<span className="text-amber-500"> Library</span>
                    </Link>
                  </header>
                  <div className="container">{children}</div>
                  <SiteFooter loggedIn />
                </SidebarInset>
              </SidebarProvider>
            ) : (
              <>
                <Header me={me} />
                <main>
                  <div className="container">{children}</div>
                </main>
                <SiteFooter loggedIn={false} />
              </>
            )}
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
