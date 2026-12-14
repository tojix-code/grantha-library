"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import ThemeToggle from "./ThemeToggle";
import SearchPalette from "./SearchPalette";

export type HeaderMe = {
  id: string;
  name: string;
  image: string | null;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  points: number;
} | null;

export function BookMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <rect className="mark-a" x="2" y="4" width="10" height="18" rx="2" />
        <rect className="mark-b" x="14" y="4" width="10" height="18" rx="2" />
        <line x1="5" y1="9" x2="9" y2="9" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="5" y1="13" x2="9" y2="13" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="17" y1="9" x2="21" y2="9" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="17" y1="13" x2="21" y2="13" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export default function HeaderClient({ me }: { me: HeaderMe }) {
  const pathname = usePathname();

  async function logout() {
    await authClient.signOut();
    window.location.href = "/login";
  }

  const active = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href))
      ? { background: "rgba(255, 255, 255, 0.14)" }
      : undefined;

  return (
    <header className="site-header">
      <div className="container">
        <Link href="/" className="brand">
          <BookMark />
          Grantha<span> Library</span>
        </Link>
        <nav className="main-nav">
          {me ? (
            <>
              <Link href="/dashboard" style={active("/dashboard")}>Home</Link>
              <Link href="/library" style={active("/library")}>Library</Link>
              <Link href="/videos" style={active("/videos")}>Videos</Link>
              <Link href="/exam-prep" style={active("/exam-prep")}>Exam Prep</Link>
              <Link href="/results" style={active("/results")}>My Results</Link>
              {me.role === "TEACHER" && <Link href="/teacher" style={active("/teacher")}>Teacher</Link>}
              {me.role === "ADMIN" && <Link href="/admin" style={active("/admin")}>Admin</Link>}
            </>
          ) : (
            <>
              <Link href="/library" style={active("/library")}>Library</Link>
              <Link href="/videos" style={active("/videos")}>Videos</Link>
              <Link href="/exam-prep" style={active("/exam-prep")}>Exam Prep</Link>
            </>
          )}
        </nav>
        <div className="header-user">
          <SearchPalette variant="header" />
          <ThemeToggle />
          {me ? (
            <>
              <span className="avatar" aria-hidden="true">
                {me.name.trim().charAt(0).toUpperCase()}
              </span>
              <span>{me.name}</span>
              <span className="points">{me.points} pts</span>
              <button
                className="btn small ghost"
                style={{ color: "#fff", borderColor: "#fff" }}
                onClick={logout}
              >
                Log out
              </button>
            </>
          ) : (
            <Link href="/login" className="btn small amber">
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
