"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Me = {
  id: string;
  name: string;
  role: "STUDENT" | "TEACHER" | "ADMIN";
  points: number;
} | null;

export default function Header() {
  const [me, setMe] = useState<Me>(null);
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled) setMe(d?.user ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <header className="site-header">
      <div className="container">
        <Link href="/" className="brand">
          Grantha<span> Library</span>
        </Link>
        <nav className="main-nav">
          {me ? (
            <>
              <Link href="/dashboard">Home</Link>
              <Link href="/library">Library</Link>
              <Link href="/videos">Videos</Link>
              <Link href="/exam-prep">Exam Prep</Link>
              <Link href="/results">My Results</Link>
              {me.role === "TEACHER" && <Link href="/teacher">Teacher</Link>}
              {me.role === "ADMIN" && <Link href="/admin">Admin</Link>}
            </>
          ) : (
            <>
              <Link href="/library">Library</Link>
              <Link href="/videos">Videos</Link>
            </>
          )}
        </nav>
        <div className="header-user">
          {me ? (
            <>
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
