import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { getCurrentUser } from "@/lib/auth";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Grantha Library — Digital Library for Government Schools",
  description:
    "Multilingual e-books, videos and quizzes for Classes 6 to 12, with teacher sharing and admin insights.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  const me = user
    ? { id: user.id, name: user.name, role: user.role, points: user.points }
    : null;
  return (
    <html lang="en">
      <body className={inter.variable}>
        <ThemeProvider>
          {me ? <Sidebar me={me} /> : <Header me={me} />}
          <div className={me ? "app-with-sidebar" : undefined}>
            <main>
              <div className="container">{children}</div>
            </main>
            <footer className="site-footer">
              <div className="container">
                <nav className="footer-links">
                  <Link href="/library">Library</Link>
                  <Link href="/videos">Videos</Link>
                  <Link href="/exam-prep">Exam Prep</Link>
                  {me ? (
                    <Link href="/dashboard">Dashboard</Link>
                  ) : (
                    <Link href="/login">Log in</Link>
                  )}
                </nav>
                <p>
                  Grantha Library — Digital Library and Knowledge Sharing
                  Platform for Government Schools
                </p>
                <p>
                  Built with Next.js, Prisma and Supabase · Classes 6 to 12 ·
                  Kannada, Hindi and English
                </p>
              </div>
            </footer>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
