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
  // Grantha mark: an open book with a diya flame above the spine,
  // for knowledge that lights the way. Pages follow the text colour
  // so the mark works on the dark header, sidebar and login card.
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <path
          className="mark-flame"
          d="M12 1.6c1 1.2 1.6 2.2 1.6 3.2a1.6 1.6 0 1 1-3.2 0c0-1 .6-2 1.6-3.2Z"
        />
        <path
          className="mark-book"
          d="M12 8.2C9.9 6.7 7.2 6.1 4.2 6.5v12.4c3-.4 5.7.2 7.8 1.7 2.1-1.5 4.8-2.1 7.8-1.7V6.5c-3-.4-5.7.2-7.8 1.7Z"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path className="mark-book" d="M12 8.2v12.4" strokeWidth="1.7" />
        <path
          className="mark-book mark-page-lines"
          d="M6.4 9.6c1.4-.1 2.7.2 3.8.8M6.4 12.6c1.4-.1 2.7.2 3.8.8M17.6 9.6c-1.4-.1-2.7.2-3.8.8M17.6 12.6c-1.4-.1-2.7.2-3.8.8"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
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
