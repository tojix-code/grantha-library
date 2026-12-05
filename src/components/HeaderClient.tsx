"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export type HeaderMe = {
  id: string;
  name: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  points: number;
  currentStreak: number;
} | null;

function BookMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <rect x="2" y="4" width="10" height="18" rx="2" fill="#4f46e5" />
        <rect x="14" y="4" width="10" height="18" rx="2" fill="#7c3aed" />
        <line x1="5" y1="9" x2="9" y2="9" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="5" y1="13" x2="9" y2="13" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="17" y1="9" x2="21" y2="9" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="17" y1="13" x2="21" y2="13" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export default function HeaderClient({ me }: { me: HeaderMe }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  async function logout() {
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }

  const active = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(href))
      ? { background: "var(--indigo-light)", color: "var(--indigo)" }
      : undefined;

  return (
    <header className="site-header">
      <div className="container">
        <Link href="/" className="brand">
          <BookMark />
          Grantha<span> Library</span>
        </Link>
        <nav
          className="main-nav"
          id="primary-navigation"
          data-open={menuOpen}
          onClick={() => setMenuOpen(false)}
        >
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
            </>
          )}
        </nav>
        <div className="header-user">
          {me ? (
            <>
              <span className="avatar" aria-hidden="true">
                {me.name.trim().charAt(0).toUpperCase()}
              </span>
              <span>{me.name}</span>
              <span className="role-label">{me.role.toLowerCase()}</span>
              <span className="points">{me.points} pts</span>
              <span className="streak-count">{me.currentStreak} day streak</span>
              <button
                className="btn small ghost"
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
        <button
          type="button"
          className="mobile-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span>{menuOpen ? "Close" : "Menu"}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {menuOpen ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>
    </header>
  );
}
