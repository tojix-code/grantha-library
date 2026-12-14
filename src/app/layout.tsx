import type { Metadata } from "next";
import { Inter, Noto_Sans_Kannada, Noto_Sans_Devanagari, Fraunces } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import Header from "@/components/Header";
import { BookMark } from "@/components/HeaderClient";
import SearchPalette from "@/components/SearchPalette";
import Toaster from "@/components/Toaster";
import Sidebar from "@/components/Sidebar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLeaderboard } from "@/lib/gamification";
import type { SidebarExtras } from "@/components/Sidebar";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Kannada and Hindi (Devanagari) text gets proper fonts instead of
// whatever the device happens to have. Browsers fall back per
// character, so Latin stays Inter and Kannada/Hindi use Noto Sans.
const notoKannada = Noto_Sans_Kannada({
  variable: "--font-noto-kannada",
  subsets: ["kannada"],
  display: "swap",
});
const notoDevanagari = Noto_Sans_Devanagari({
  variable: "--font-noto-devanagari",
  subsets: ["devanagari"],
  display: "swap",
});

// Expressive serif for headings and the brand, paired with Inter body
// text. A bookish face suits a library of granthas (manuscripts).
const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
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
          Free e-books, video lessons and quizzes for Classes 6 to 12 ·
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
    ? { id: user.id, name: user.name, image: user.image, role: user.role, points: user.points }
    : null;

  // Sidebar extras: continue reading, your numbers, top readers.
  // Small parallel queries so the sidebar never looks empty.
  let extras: SidebarExtras | null = null;
  if (user) {
    try {
      const [latestProgress, booksStarted, quizzesDone, savedCount, topReaders, newestBook] =
        await Promise.all([
          prisma.readingProgress.findFirst({
            where: { userId: user.id },
            include: {
              book: {
                select: {
                  slug: true,
                  title: true,
                  _count: { select: { chapters: true } },
                },
              },
            },
            orderBy: { updatedAt: "desc" },
          }),
          prisma.readingProgress.count({ where: { userId: user.id } }),
          prisma.quizAttempt.count({ where: { userId: user.id } }),
          prisma.bookmark.count({ where: { userId: user.id } }),
          getLeaderboard(3),
          prisma.book.findFirst({
            where: { status: "APPROVED" },
            select: { slug: true, title: true, classLabel: true },
            orderBy: { createdAt: "desc" },
          }),
        ]);
      const totalChapters = latestProgress?.book._count.chapters ?? 0;
      const readChapters = latestProgress?.chaptersRead.length ?? 0;
      extras = {
        continueReading:
          latestProgress && readChapters > 0
            ? {
                slug: latestProgress.book.slug,
                title: latestProgress.book.title,
                readChapters,
                totalChapters,
                pct:
                  totalChapters > 0
                    ? Math.round((readChapters / totalChapters) * 100)
                    : 0,
              }
            : null,
        newestBook,
        booksStarted,
        quizzesDone,
        savedCount,
        topReaders: topReaders.map((r) => ({
          id: r.id,
          name: r.name,
          points: r.points,
        })),
      };
    } catch (error) {
      console.error("[layout] Failed to load sidebar extras", error);
    }
  }
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${notoKannada.variable} ${notoDevanagari.variable} ${fraunces.variable}`}>
        {/* Apply the saved theme before first paint, so light-theme
            users do not see a dark flash on every full load. The
            ThemeProvider then reads the class set here. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('grantha-theme');document.documentElement.classList.add(t==='light'?'light':'dark')}catch(e){document.documentElement.classList.add('dark')}",
          }}
        />
        <ThemeProvider>
          <TooltipProvider>
            {me ? (
              <SidebarProvider>
                <Sidebar me={me} extras={extras} />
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
                      Grantha<span style={{ color: "var(--amber)" }}> Library</span>
                    </Link>
                    <SearchPalette variant="topbar" />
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
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
