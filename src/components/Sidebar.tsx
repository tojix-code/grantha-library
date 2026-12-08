"use client";

// Left sidebar for logged-in pages, modelled on EaseLMS's LeftSidebar:
// logo at the top, nav items in the middle, user + log out + theme toggle
// at the bottom. Fixed on the left on wide screens (lg and up); on smaller
// screens it becomes a sticky top bar with a collapsible menu.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { BookMark } from "./HeaderClient";
import type { HeaderMe } from "./HeaderClient";
import ThemeToggle from "./ThemeToggle";

type NavIconProps = { children: React.ReactNode };

function NavIcon({ children }: NavIconProps) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ICONS = {
  dashboard: (
    <NavIcon>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </NavIcon>
  ),
  library: (
    <NavIcon>
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </NavIcon>
  ),
  videos: (
    <NavIcon>
      <polygon points="23 7 16 12 23 17 23 7" />
      <rect x="1" y="5" width="15" height="14" rx="2" />
    </NavIcon>
  ),
  exam: (
    <NavIcon>
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <line x1="12" y1="11" x2="12" y2="17" />
      <line x1="9" y1="14" x2="15" y2="14" />
    </NavIcon>
  ),
  notes: (
    <NavIcon>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </NavIcon>
  ),
  results: (
    <NavIcon>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </NavIcon>
  ),
  teacher: (
    <NavIcon>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </NavIcon>
  ),
  admin: (
    <NavIcon>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </NavIcon>
  ),
  logout: (
    <NavIcon>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </NavIcon>
  ),
  menu: (
    <NavIcon>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </NavIcon>
  ),
  close: (
    <NavIcon>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </NavIcon>
  ),
};

type NavItem = { href: string; label: string; icon: React.ReactNode };

export default function Sidebar({ me }: { me: Exclude<HeaderMe, null> }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  async function logout() {
    await authClient.signOut();
    window.location.href = "/login";
  }

  const navItems: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: ICONS.dashboard },
    { href: "/library", label: "Library", icon: ICONS.library },
    { href: "/videos", label: "Videos", icon: ICONS.videos },
    { href: "/notes", label: "Study Notes", icon: ICONS.notes },
    { href: "/exam-prep", label: "Exam Prep", icon: ICONS.exam },
    { href: "/results", label: "My Results", icon: ICONS.results },
  ];
  if (me.role === "TEACHER") {
    navItems.push({ href: "/teacher", label: "Teacher", icon: ICONS.teacher });
  }
  if (me.role === "ADMIN") {
    navItems.push({ href: "/admin", label: "Admin", icon: ICONS.admin });
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const links = (onNavigate?: () => void) => (
    <>
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`sidebar-link${isActive(item.href) ? " active" : ""}`}
          onClick={onNavigate}
        >
          {item.icon}
          {item.label}
        </Link>
      ))}
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="app-sidebar" aria-label="Main navigation">
        <Link href="/" className="sidebar-brand">
          <BookMark />
          Grantha<span> Library</span>
        </Link>
        <nav className="sidebar-nav">{links()}</nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <span className="avatar" aria-hidden="true">
              {me.name.trim().charAt(0).toUpperCase()}
            </span>
            <span className="user-meta">
              <span className="user-name">{me.name}</span>
              <br />
              <span className="user-points">{me.points} pts</span>
            </span>
          </div>
          <button type="button" className="sidebar-link" onClick={logout}>
            {ICONS.logout}
            Log Out
          </button>
          <div className="sidebar-theme">
            <ThemeToggle />
          </div>
          <div className="sidebar-copy">© 2026 Grantha Library</div>
        </div>
      </aside>

      {/* Mobile top bar + collapsible menu */}
      <div className="mobile-topbar">
        <Link href="/" className="brand">
          <BookMark />
          Grantha<span> Library</span>
        </Link>
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? ICONS.close : ICONS.menu}
        </button>
      </div>
      {menuOpen && (
        <nav className="mobile-nav" aria-label="Main navigation">
          {links(() => setMenuOpen(false))}
          <button
            type="button"
            className="sidebar-link"
            onClick={logout}
            style={{ width: "100%", textAlign: "left" }}
          >
            {ICONS.logout}
            Log Out
          </button>
          <div className="sidebar-theme">
            <ThemeToggle />
          </div>
        </nav>
      )}
    </>
  );
}
